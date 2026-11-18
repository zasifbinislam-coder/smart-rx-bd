import { describe, expect, it } from 'vitest';
import { issuedBeforeJoining, parseVerify, verifyUrl } from './verifyLink';

describe('verify link', () => {
  it('round-trips and carries no patient name', () => {
    const url = verifyUrl('https://smartrx.example', { bmdc: 'A-12345', id: '1001', date: '2026-11-19' });
    expect(url).toBe('https://smartrx.example/?verify=A-12345&id=1001&d=2026-11-19');
    expect(parseVerify(new URL(url).search)).toEqual({ bmdc: 'A-12345', id: '1001', date: '2026-11-19' });
  });
  it('drops a malformed date and rejects a missing BMDC', () => {
    expect(parseVerify('?verify=A-1&d=yesterday')?.date).toBe('');
    expect(parseVerify('?id=1')).toBeNull();
    expect(parseVerify('?verify=')).toBeNull();
  });
  it('flags a prescription dated before the doctor joined', () => {
    const joined = Date.parse('2026-11-01T10:00:00');
    expect(issuedBeforeJoining('2026-10-01', joined)).toBe(true);
    expect(issuedBeforeJoining('2026-11-01', joined)).toBe(false);
    expect(issuedBeforeJoining('', joined)).toBe(false);
  });
});
