import { db, getSetting, noteUsedPid, putSetting } from '../db';
import { WrongPasswordError, decryptText, encryptText, isEncryptedBackup } from './backupCrypto';
import type { DoctorProfile, Medicine, RxTemplate, SavedPrescription } from '../types';

/**
 * Everything the doctor would lose with the computer: saved prescriptions, custom medicines and the pad settings.
 * The medicine and disease databases are not included — they ship with the app.
 */
export interface BackupFile {
  app: 'smart-rx-bd';
  format: 1;
  createdAt: string;
  doctor?: DoctorProfile;
  prescriptions: SavedPrescription[];
  customMedicines: Medicine[];
  templates?: RxTemplate[];
}

export const BACKUP_DUE_DAYS = 7;

export async function downloadBackup(password?: string) {
  const [prescriptions, customMedicines, doctor, templates] = await Promise.all([
    db.prescriptions.orderBy('createdAt').toArray(),
    db.medicines.where('source').equals('custom').toArray(),
    getSetting<DoctorProfile>('doctor'),
    db.templates.toArray(),
  ]);
  const file: BackupFile = { app: 'smart-rx-bd', format: 1, createdAt: new Date().toISOString(), doctor, prescriptions, customMedicines, templates };
  const body = password ? JSON.stringify(await encryptText(JSON.stringify(file), password)) : JSON.stringify(file);
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `smart-rx-backup-${file.createdAt.slice(0, 10)}${password ? '-locked' : ''}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  await putSetting('lastBackupAt', Date.now());
  return { prescriptions: prescriptions.length, customMedicines: customMedicines.length, locked: !!password };
}

/**
 * Merges a backup into this computer: prescriptions already present (same time + patient) are skipped, so
 * restoring the same file twice changes nothing. Custom medicines and the pad settings are taken from the file.
 */
export class PasswordNeededError extends Error {
  constructor() { super('This backup is locked. Type its password and choose the file again. (পাসওয়ার্ড দিন)'); }
}

export async function restoreBackup(file: File, password?: string) {
  let data: BackupFile;
  try {
    let parsed = JSON.parse(await file.text());
    if (isEncryptedBackup(parsed)) {
      if (!password) throw new PasswordNeededError();
      parsed = JSON.parse(await decryptText(parsed, password));
    }
    data = parsed;
  } catch (e) {
    if (e instanceof PasswordNeededError || e instanceof WrongPasswordError) throw e;
    throw new Error('This is not a Smart Rx backup file.');
  }
  if (data?.app !== 'smart-rx-bd' || data.format !== 1 || !Array.isArray(data.prescriptions)) {
    throw new Error('This is not a Smart Rx backup file (or it was made by a newer version).');
  }
  const existing = new Set((await db.prescriptions.toArray()).map((p) => `${p.createdAt}|${p.patientName}`));
  const fresh = data.prescriptions
    .filter((p) => p && typeof p.createdAt === 'number' && Array.isArray(p.items) && p.patient && typeof p.patient === 'object' && !existing.has(`${p.createdAt}|${p.patientName}`))
    .map(({ id: _id, ...p }) => p);
  const custom = (data.customMedicines ?? []).filter((m) => m?.source === 'custom' && typeof m.id === 'string');
  const haveNames = new Set((await db.templates.toArray()).map((t) => t.name.toLowerCase()));
  const tpls = (data.templates ?? []).filter((t) => t && typeof t.name === 'string' && Array.isArray(t.items) && !haveNames.has(t.name.toLowerCase())).map(({ id: _id, ...t }) => t);
  await db.transaction('rw', [db.prescriptions, db.medicines, db.settings, db.templates], async () => {
    await db.templates.bulkAdd(tpls as RxTemplate[]);
    await db.prescriptions.bulkAdd(fresh as SavedPrescription[]);
    await db.medicines.bulkPut(custom);
    if (data.doctor) await db.settings.put({ key: 'doctor', value: data.doctor });
  });
  // keep new patient IDs ahead of the ones just restored
  for (const p of fresh as SavedPrescription[]) await noteUsedPid(p.patient.pid ?? '');
  return { added: fresh.length, skipped: data.prescriptions.length - fresh.length, customMedicines: custom.length, from: data.createdAt };
}
