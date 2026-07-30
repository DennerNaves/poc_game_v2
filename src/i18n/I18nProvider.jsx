import React, { createContext, useContext, useMemo, useState } from "react";

import { languages, translations } from "./translations";

const detectLanguage = () => {
  if (typeof navigator === "undefined") {
    return "pt";
  }

  const browserLanguage = navigator.language.slice(0, 2).toLowerCase();
  return languages.includes(browserLanguage) ? browserLanguage : "pt";
};

const I18nContext = createContext({
  language: "pt",
  setLanguage: () => {},
  t: translations.pt,
});

export const I18nProvider = ({ children }) => {
  const [language, setLanguage] = useState(detectLanguage);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: translations[language] ?? translations.pt,
    }),
    [language],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
