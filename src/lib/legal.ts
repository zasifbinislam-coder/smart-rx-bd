/**
 * Terms, privacy and disclaimer text shown in the app. This is a working draft written from how the app behaves
 * today — have a lawyer review it before the app is sold, and bump LEGAL_VERSION whenever the wording changes
 * (the registration records which version the doctor accepted).
 */
export const LEGAL_VERSION = '2026-10-27';

/** Shown at the bottom of the legal pages when not empty */
export const SUPPORT_CONTACT = '01805625151 / rxmedical48@gmail.com';

export interface LegalSection {
  heading: string;
  /** English paragraphs */
  body: string[];
  /** One-line Bangla summary (বাংলা সারাংশ) */
  bn?: string;
}

export const LEGAL: Record<'terms' | 'privacy' | 'disclaimer', { title: string; sections: LegalSection[] }> = {
  disclaimer: {
    title: 'Clinical disclaimer',
    sections: [
      {
        heading: 'The doctor decides',
        body: [
          'Smart Rx BD helps a registered doctor write and print a prescription. It does not diagnose, and it does not treat. Every diagnosis, medicine, dose, duration and instruction on the prescription is chosen, checked and signed by the prescribing doctor, who remains fully responsible for it.',
          'Default doses are typical adult regimens that save typing. They are not recommendations for any particular patient and must be individualised (age, weight, kidney and liver function, pregnancy, other medicines, local guidelines).',
        ],
        bn: 'ডাক্তারই সিদ্ধান্ত নেন। ডোজ, ওষুধ ও পরামর্শের পূর্ণ দায়িত্ব প্রেসক্রিপশন প্রদানকারী ডাক্তারের।',
      },
      {
        heading: 'Alerts are an aid',
        body: [
          'Interaction, duplicate-therapy, allergy, pregnancy and age alerts are built-in checks. They are not exhaustive: the absence of an alert does not mean a combination is safe, and an alert is not a ban. Always check a current reference (e.g. the product leaflet, BNF) for anything you are unsure of.',
        ],
        bn: 'সতর্কবার্তা সহায়ক মাত্র। কোনো সতর্কবার্তা না থাকলে তা নিরাপদ বোঝায় না।',
      },
      {
        heading: 'Medicine and diagnosis data',
        body: [
          'Brand names, strengths and manufacturers come from a published market list (September 2024) and the DGDA drug registry. A medicine tagged "registered" is registered but may not be on sale. Prices are not shown. The links between medicines and conditions are a curated reference and can be incomplete or out of date.',
          'Diagnosis codes and titles are from the WHO ICD-11 and are shown unmodified.',
        ],
        bn: 'ওষুধের তালিকা ও ইন্ডিকেশন তথ্য সম্পূর্ণ বা হালনাগাদ নাও হতে পারে; ব্যবহারের আগে যাচাই করুন।',
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      {
        heading: 'Who may use it',
        body: [
          'Smart Rx BD is for registered medical practitioners (BMDC registration) and for staff working under their direction. By continuing you confirm that you will use it in that way.',
        ],
        bn: 'শুধুমাত্র নিবন্ধিত চিকিৎসক (বিএমডিসি) ও তাঁর নির্দেশে কর্মরতদের জন্য।',
      },
      {
        heading: 'Your responsibility',
        body: [
          'You are responsible for the prescriptions you print, for entering your own name and BMDC number on the pad, and for the accuracy of the patient details you enter. Do not print a prescription that still shows the sample doctor details.',
        ],
      },
      {
        heading: 'No warranty',
        body: [
          'The software and its data are provided "as is", without warranty of any kind, including accuracy, completeness, availability or fitness for a particular purpose. To the extent the law allows, the publisher is not liable for loss or harm that results from using, or being unable to use, the app or relying on its data or alerts.',
        ],
      },
      {
        heading: 'Third-party data and licences',
        body: [
          'The app includes data and software from others — the Bangladesh market brand list (CC BY 4.0), DGDA registered products published by DGHS, WHO ICD-11 (CC BY-ND 3.0 IGO) and open-source libraries and fonts. Their notices are listed under "Licences" in the app footer and remain with their owners.',
        ],
      },
      {
        heading: 'Changes',
        body: [
          'The app and these terms may change. The current version is always available from the app footer; continuing to use the app after a change means you accept it.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy',
    sections: [
      {
        heading: 'Patient data stays on your device',
        body: [
          'Patient details, prescriptions, custom medicines and pad settings are stored only in this browser (IndexedDB) on this computer. They are not sent to the publisher or to any server, and the app has no analytics or advertising trackers.',
          'The website host serves the app files and, like any web server, can see technical details of the request (such as IP address and time). It receives no patient data.',
        ],
        bn: 'রোগীর তথ্য শুধু এই কম্পিউটারের ব্রাউজারে থাকে; কোনো সার্ভারে পাঠানো হয় না।',
      },
      {
        heading: 'You are responsible for the data you hold',
        body: [
          'Because the data lives only on your computer, clearing browser data, a disk failure or losing the computer deletes it. Use "Backup to file" in History regularly and keep the file safe (it contains patient data), for example on an encrypted drive.',
          'A prescription you print or save as PDF is a patient record: store and share it in line with your professional duty of confidentiality and the applicable law in Bangladesh.',
          'Use a computer account that only you can open. Anyone who can use this browser profile can open the saved prescriptions.',
        ],
        bn: 'ব্যাকআপ নিয়মিত নিন এবং ফাইলটি নিরাপদে রাখুন — এতে রোগীর তথ্য আছে।',
      },
    ],
  },
};
