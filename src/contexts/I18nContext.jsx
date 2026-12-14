import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TRANSLATIONS } from '../constants/translations';
import { auth } from '../firebase/config';

const I18nContext = createContext(null);

export function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'es';
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() =>
    normalizeLang(localStorage.getItem('todo-lang'))
  );

  const setLang = useCallback((nextLang) => {
    const safe = normalizeLang(nextLang);
    setLangState(safe);
    localStorage.setItem('todo-lang', safe);
    document.documentElement.lang = safe;
    auth.languageCode = safe;
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    auth.languageCode = lang;
  }, [lang]);

  const t = useCallback(
    (key, params = {}) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.es;
      let val = dict[key] ?? TRANSLATIONS.es[key] ?? key;
      if (typeof val === 'string') {
        Object.entries(params).forEach(([k, v]) => {
          val = val.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        });
      }
      return val;
    },
    [lang]
  );

  const locale = lang === 'en' ? 'en-US' : 'es-AR';

  return (
    <I18nContext.Provider value={{ lang, setLang, t, locale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
