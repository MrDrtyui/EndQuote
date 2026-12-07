import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { formatMoney } from './money'

export type Language = 'ru' | 'en'
export type RegionalPlan = { key: 'month' | 'quarter' | 'year'; months: number; total: number }
export type VisitorLocale = {
  language: Language
  country: string
  currency: string
  plans: RegionalPlan[]
}

const offlineLocale: VisitorLocale = { language: 'ru', country: '', currency: 'KZT', plans: [] }

export async function loadVisitorLocale(): Promise<VisitorLocale> {
  try {
    const response = await fetch('/api/locale', { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (response.ok) {
      const locale: VisitorLocale = await response.json()
      if ((locale.language === 'ru' || locale.language === 'en') && locale.currency && Array.isArray(locale.plans)) return locale
    }
  } catch {
    // The standalone demo can run without the API. Never guess paid regional rates.
  }
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
  const preferred = languages.map(value => value?.toLowerCase().split('-')[0]).find(value => value === 'ru' || value === 'en')
  return { ...offlineLocale, language: preferred === 'ru' ? 'ru' : 'en' }
}

function translations(locale: VisitorLocale) {
  return {
    ...locale,
    t: (ru: string, en: string) => locale.language === 'ru' ? ru : en,
    money: (amount: number, currency = locale.currency) => formatMoney(amount, currency, locale.language),
  }
}

const LocaleContext = createContext(translations(offlineLocale))

export function LocaleProvider({ locale, children }: { locale: VisitorLocale; children: ReactNode }) {
  const value = useMemo(() => translations(locale), [locale])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export const useLocale = () => useContext(LocaleContext)
