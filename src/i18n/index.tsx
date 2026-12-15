import React, { createContext, useContext, useState } from 'react';
import gu from './gu.json';
import en from './en.json';

export type Language = 'gu' | 'en';
type Dict = typeof gu;

const dictionaries: Record<Language, Dict> = { gu, en };

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: keyof Dict) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('harvi_lang');
    return saved === 'en' ? 'en' : 'gu';
  });

  const setLang = (next: Language) => {
    setLangState(next);
    localStorage.setItem('harvi_lang', next);
  };

  const t = (key: keyof Dict) => dictionaries[lang][key] || dictionaries.en[key] || key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
