import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const origin = new URL(process.env.TEST_BASE_URL || process.env.APP_ORIGIN || 'http://127.0.0.1:3000')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname), 'Run against a local EndQuote server')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] })
const markets = [
  // Visitor country and language, storefront currency, expected subscription currency and monthly price.
  ['KZ', 'ru', 'GBP', 'KZT', 4999],
  ['RU', 'ru', 'RUB', 'RUB', 799],
  ['GB', 'en', 'GBP', 'GBP', 7.99],
  ['GB', 'ru', 'KZT', 'GBP', 7.99],
]
const slug = 'ui-regional-test'
const base = 123
const timeZones = { KZT: 'Asia/Almaty', RUB: 'Europe/Moscow', GBP: 'Europe/London' }
const modelId = 'sofa-2-seater'
const labels = {
  ru: { hero: 'Ваши услуги. Ваши цены. Одна ссылка.', name: 'Ваше имя', sent: 'Заявка отправлена' },
  en: { hero: 'Your services. Your prices. One link.', name: 'Your name', sent: 'Request sent' },
}
function money(amount, currency, language) {
  return new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : 'en-GB', {
    style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2,
  }).format(amount)
}

try {
  for (const [country, language, storeCurrency, planCurrency, monthlyPrice] of markets) {
    const accept = language === 'ru' ? 'ru-RU,ru;q=0.9,en;q=0.5' : 'en-GB,en;q=0.9,ru;q=0.5'
    const context = await browser.newContext({
      locale: language === 'ru' ? 'ru-RU' : 'en-GB',
      extraHTTPHeaders: { 'Accept-Language': accept, 'CF-IPCountry': country },
    })
    try {
      const page = await context.newPage()
      const profile = { slug, name: 'Clean Studio', city: 'London', area: '', phone: '+442079460000', description: '', social: {}, logo: null }
      const catalog = {
        models: [{ id: modelId, name: 'Двухместный диван', category: 'sofa', base, enabled: true }],
        categories: [{ id: 'sofa', name: 'Диваны', enabled: true }],
        upholstery: { standard: 0, natural: 1500, delicate: 2500 },
        contamination: { light: 0, normal: 0, heavy: 2000 },
        extras: { odor: 2, protection: 3, 'pet-hair': 4 },
      }
      // Scope fixtures to one storefront. The app, manifest, localized pricing and locale endpoint are real.
      await page.route('**/api/auth/session', route => route.fulfill({ json: { owner: null, onboarded: false } }))
      await page.route('**/' + slug, async route => {
        if (route.request().resourceType() !== 'document') return route.fallback()
        const shell = await route.fetch({ url: origin.origin + '/' })
        await route.fulfill({ response: shell })
      })
      const publicApi = origin.origin + '/api/public/' + slug
      await page.route(publicApi, route => route.fulfill({ json: {
        profile, catalog, currency: storeCurrency, timeZone: timeZones[storeCurrency], revision: 1,
        consentVersion: 'test', csrf: 'test', proof: 'test', attempt: 'test',
      } }))
      await page.route(publicApi + '/quote', route => route.fulfill({ json: { total: base, currency: storeCurrency } }))
      let submitted
      await page.route(publicApi + '/orders', async route => {
        submitted = route.request().postDataJSON()
        await route.fulfill({ status: 201, json: { reference: 'test-receipt', total: base, currency: storeCurrency } })
      })

      await page.goto(origin.origin)
      const localeResponse = await context.request.get(origin.origin + '/api/locale')
      assert.equal(localeResponse.status(), 200)
      const locale = await localeResponse.json()
      assert.deepEqual([locale.country, locale.language, locale.currency], [country, language, planCurrency])
      assert.equal(locale.plans.find(plan => plan.key === 'month')?.total, monthlyPrice)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page.locator('h1')).toHaveText(labels[language].hero)
      const cards = page.locator('#pricing .eq-plan-card:not(.eq-plan-card--trial)')
      await expect(cards).toHaveCount(locale.plans.length)
      for (const [index, plan] of locale.plans.entries()) {
        await expect(cards.nth(index).locator('.eq-plan-payment')).toContainText(money(plan.total, planCurrency, language))
      }

      await page.goto(origin.origin + '/' + slug)
      const card = page.getByTestId('booking-card-' + modelId)
      const servicePrice = money(base, storeCurrency, language)
      await expect(card.locator('.sf-product-bottom b')).toHaveText(servicePrice)
      if (language === 'en') await expect(card.locator('.sf-product-name')).not.toContainText(/[А-Яа-яЁё]/u)
      await card.click()
      await expect(page.getByTestId('config-total')).toHaveText(servicePrice)
      await page.locator('.sf-studio-footer button.sf-primary').click()
      await page.locator('.sf-dock button.sf-primary').click()
      await expect(page.getByTestId('cart-total')).toHaveText(servicePrice)
      await page.locator('.sf-dock button.sf-primary').click()
      const form = page.locator('#booking-contact')
      await expect(form.locator('label[for="contact-name"]')).toContainText(labels[language].name)
      const send = page.locator('button[form="booking-contact"]')
      await form.getByRole('checkbox').check()
      await send.click()
      await expect(form.locator('#error-name')).toBeVisible()
      if (language === 'en') await expect(form).not.toContainText(/[А-Яа-яЁё]/u)
      await form.locator('#contact-name').fill('Test Customer')
      await form.locator('#contact-phone').fill(country === 'GB' ? '+447700900123' : country === 'RU' ? '+79161234567' : '+77001234567')
      await form.locator('#contact-address').fill('123 Street Road')
      await form.locator('.sf-date-choices button').nth(1).click()
      await send.click()
      await expect(page.locator('.sf-confirm h1')).toHaveText(labels[language].sent)
      await expect(page.locator('.sf-confirm')).toContainText(servicePrice)
      assert.equal(submitted.contact.name, 'Test Customer')
      assert.equal(submitted.items[0].modelId, modelId)
      console.log('PASS', country, language, 'subscription', planCurrency, 'store', storeCurrency)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
