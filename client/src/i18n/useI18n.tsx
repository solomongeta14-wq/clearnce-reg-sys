import React, { createContext, useContext, useState } from 'react';
import { en } from './en';
import { am } from './am';
import type { Language } from '../types';
import { apiRequest, getAuthToken } from '../api/client';

type Dictionary = typeof en | typeof am;

interface I18nContextValue {
  lang: Language;
  t: Dictionary;
  setLanguage: (lang: Language) => Promise<void>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('eu_lang');
    return saved === 'am' ? 'am' : 'en';
  });

  const setLanguage = async (nextLang: Language) => {
    setLang(nextLang);
    localStorage.setItem('eu_lang', nextLang);
    if (getAuthToken()) {
      try {
        await apiRequest('/api/auth/language', {
          method: 'PATCH',
          body: JSON.stringify({ language: nextLang })
        });
      } catch {
        // Non-blocking if session not yet active
      }
    }
  };

  const t = lang === 'am' ? am : en;

  return (
    <I18nContext.Provider value={{ lang, t, setLanguage }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
