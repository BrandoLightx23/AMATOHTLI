import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { translations as base } from "./translations.js";
import app from "./translations.app.js";
import games from "./translations.games.js";

export const LANGS = ["es", "en"];
const STORAGE_KEY = "amatohtli-lang";

// Las claves de la app tienen prioridad sobre las del diccionario base.
const dict = Object.fromEntries(LANGS.map((l) => [l, { ...base[l], ...app[l], ...games[l] }]));

const initialLang = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  return "es"; // Español por defecto; el idioma elegido se recuerda.
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  const setLang = useCallback((l) => LANGS.includes(l) && setLangState(l), []);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
  }, [lang]);
  const t = useCallback(
    (key, vars) => {
      let s = dict[lang][key] ?? dict.es[key] ?? key;
      if (vars) for (const k in vars) s = s.split(`{${k}}`).join(vars[k]);
      return s;
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export const dictionaries = dict;
