import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import kh from './locales/kh.json';

const resources = {
  kh: { translation: kh },
  en: { translation: en },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'kh',
    lng: localStorage.getItem('istad_lang') || 'kh',
    interpolation: {
      escapeValue: false, // React handles XSS safely
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
