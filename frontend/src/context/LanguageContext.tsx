import { useEffect, useState, type ReactNode } from 'react'
import {
  EN_BUNDLE,
  LANG_ISO_MAP,
  LanguageContext,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type AppLanguage,
} from './useLanguage'

function loadSavedLanguage(): AppLanguage {
  try {
    const direct = window.localStorage.getItem('docutools_lang')
    if (direct && SUPPORTED_LANGUAGES.includes(direct as AppLanguage)) {
      return direct as AppLanguage
    }
    const rawPrefs = window.localStorage.getItem('docutools_user_prefs')
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs) as { language?: string }
      if (parsed.language && SUPPORTED_LANGUAGES.includes(parsed.language as AppLanguage)) {
        return parsed.language as AppLanguage
      }
    }
  } catch {
    // Ignore storage errors
  }
  return 'English'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => loadSavedLanguage())

  useEffect(() => {
    document.documentElement.lang = LANG_ISO_MAP[language] || 'en'
  }, [language])

  const setLanguage = (nextLang: AppLanguage) => {
    const validLang: AppLanguage = SUPPORTED_LANGUAGES.includes(nextLang) ? nextLang : 'English'
    setLanguageState(validLang)
    try {
      window.localStorage.setItem('docutools_lang', validLang)
      const rawPrefs = window.localStorage.getItem('docutools_user_prefs')
      const prefs = rawPrefs ? (JSON.parse(rawPrefs) as Record<string, unknown>) : {}
      window.localStorage.setItem('docutools_user_prefs', JSON.stringify({ ...prefs, language: validLang }))
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language] || EN_BUNDLE,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}
