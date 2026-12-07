type Language = 'ru' | 'en'

const formatters = new Map<string, Intl.NumberFormat>()

function formatter(currency: string, language: Language, fractionDigits: number) {
  const key = [language, currency, fractionDigits].join(':')
  const cached = formatters.get(key)
  if (cached) return cached
  const result = new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
  formatters.set(key, result)
  return result
}

export function formatMoney(amount: number, currency: string, language: Language) {
  return formatter(currency, language, Number.isInteger(amount) ? 0 : 2).format(amount)
}

export function currencySymbol(currency: string, language: Language) {
  return formatter(currency, language, 0).formatToParts(0).find(part => part.type === 'currency')?.value ?? currency
}
