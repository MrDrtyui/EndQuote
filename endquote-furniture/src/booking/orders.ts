import type { Translate } from './pricing.ts'
import type { CartItem, CustomerDetails, DemoOrder } from './domain.ts'
import { calculateCartTotal, calculateItemPrice, DEMO_PRICING } from './pricing.ts'

export const ORDER_STORAGE_KEY = 'endquote.demo.orders.v1'
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function serviceDate(timeZone: string, date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}
export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T12:00:00')
  return Number.isFinite(date.getTime()) && localDate(date) === value
}
export const normalizePhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  return !phone.trim().startsWith('+') && digits.length === 11 && digits.startsWith('8') ? '7' + digits.slice(1) : digits
}
const russian: Translate = (ru) => ru
export function validateCustomer(customer: CustomerDetails, t = russian, today = localDate()): Partial<Record<keyof CustomerDetails, string>> {
  const errors: Partial<Record<keyof CustomerDetails, string>> = {}
  if (customer.name.trim().length < 2 || customer.name.trim().length > 80) errors.name = t('Укажите имя: от 2 до 80 символов.', 'Enter a name between 2 and 80 characters.')
  if (!/^\+?[0-9 ()-]{8,24}$/.test(customer.phone) || !/^[1-9]\d{7,14}$/.test(normalizePhone(customer.phone))) errors.phone = t('Укажите номер с кодом страны.', 'Enter a phone number with its country code.')
  if (customer.address.trim().length < 8 || customer.address.trim().length > 240) errors.address = t('Укажите улицу, номер дома и квартиру.', 'Enter your street and house or flat number.')
  const date = customer.preferredDate
  if (!isCalendarDate(date) || date < today) errors.preferredDate = t('Выберите сегодняшнюю или будущую дату.', 'Choose today or a later date.')
  if (customer.comment.length > 1000) errors.comment = t('Комментарий должен быть не длиннее 1 000 символов.', 'Use no more than 1,000 characters for your notes.')
  if (customer.photos.length > 3 || customer.photos.some((photo) => !/^data:image\/(jpeg|png|webp);base64,/.test(photo.dataUrl) || photo.dataUrl.length > 650_000)) errors.photos = t('Можно прикрепить до трёх небольших фотографий.', 'Attach up to three small photos.')
  return errors
}

function isOrder(value: unknown): value is DemoOrder {
  if (!value || typeof value !== 'object') return false
  const order = value as DemoOrder
  if (order.demo !== true || typeof order.id !== 'string' || typeof order.number !== 'string'
    || typeof order.createdAt !== 'string' || !Number.isFinite(Date.parse(order.createdAt)) || typeof order.total !== 'number' || !Number.isFinite(order.total) || order.total <= 0
    || !order.customer || !Array.isArray(order.customer.photos) || !Array.isArray(order.items) || !order.items.length) return false
  try {
    return order.items.every((item) => typeof item.id === 'string' && calculateItemPrice(item.configuration).total > 0
      && (item.quotedTotal === undefined || (Number.isFinite(item.quotedTotal) && item.quotedTotal > 0)))
      && ['name', 'phone', 'address', 'preferredDate', 'comment'].every((key) => typeof order.customer[key as keyof CustomerDetails] === 'string')
      && isCalendarDate(order.customer.preferredDate)
      && order.customer.photos.length <= 3
      && order.customer.photos.every((photo) => photo && typeof photo.id === 'string' && typeof photo.name === 'string' && typeof photo.dataUrl === 'string' && photo.dataUrl.length <= 650_000 && /^data:image\/(jpeg|png|webp);base64,/.test(photo.dataUrl))
  } catch { return false }
}

export function readDemoOrders(): DemoOrder[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter(isOrder).map(order => ({...order, currency: 'KZT' as const})) : []
  } catch { return [] }
}
export const getDemoOrder = (id: string) => readDemoOrders().find((order) => order.id === id) ?? null

/** Browser-only repository. A future API adapter can implement this contract. */
export function submitDemoOrder(customer: CustomerDetails, items: CartItem[], t = russian): DemoOrder {
  if (Object.keys(validateCustomer(customer)).length) throw new Error(t('Проверьте контактные данные.', 'Check your contact details.'))
  if (!items.length) throw new Error(t('Добавьте хотя бы один предмет мебели.', 'Add at least one item of furniture.'))
  const id = crypto.randomUUID()
  const order: DemoOrder = {
    id, number: `EQ-${localDate().replaceAll('-', '').slice(2)}-${id.slice(0, 4).toUpperCase()}`,
    createdAt: new Date().toISOString(), customer: structuredClone(customer), items: structuredClone(items).map((item) => {
      const price = calculateItemPrice(item.configuration)
      return { ...item, quotedUnitPrice: price.unitPrice, quotedTotal: price.total }
    }),
    total: calculateCartTotal(items), currency: 'KZT', pricingVersion: DEMO_PRICING.version, demo: true,
  }
  try {
    const orders = [...readDemoOrders(), order]
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders))
  } catch {
    throw new Error(t('Не удалось сохранить демо-заявку в браузере. Попробуйте убрать фотографии или освободить место и повторить.', 'The demo request could not be saved in your browser. Remove some photos or free up space and try again.'))
  }
  return order
}
