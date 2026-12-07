import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Camera, Home, Info, LoaderCircle, Plus, X } from 'lucide-react'
import type { CustomerDetails } from './domain'
import { localDate, serviceDate, validateCustomer } from './orders'
import { useStore } from './live/LiveStore'
import { preparePhoto } from './photos'

export default function ContactForm({ customer, onChange, onSubmit, submitError, onPreparing, shop = false,live=false,consent,onConsent }: {
  live?:boolean;consent?:boolean;onConsent?:(value:boolean)=>void
  customer: CustomerDetails; onChange: (update: (current: CustomerDetails) => CustomerDetails) => void
  onSubmit: () => void; submitError: string; onPreparing: (value: boolean) => void; shop?: boolean
}) {
  const { timeZone, pricing, t } = useStore()
  const today = live ? serviceDate(timeZone) : localDate()
  const phoneExample = pricing.currency === 'GBP' ? '+44 7700 900123' : pricing.currency === 'RUB' ? '+7 912 345-67-89' : '+7 701 123-45-67'
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerDetails, string>>>({})
  const [preparing, setPreparing] = useState(false)
  function change<K extends keyof CustomerDetails>(key: K, value: CustomerDetails[K]) {
    onChange((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    const next = validateCustomer(customer, t, today)
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(`contact-${Object.keys(next)[0]}`)?.focus()
    } else if (!preparing) onSubmit()
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return
    if (customer.photos.length + files.length > 3) { setErrors((current) => ({ ...current, photos: t('Можно прикрепить не больше трёх фотографий.', 'You can attach up to three photos.') })); return }
    setPreparing(true); onPreparing(true)
    try {
      const photos = await Promise.all(files.map(async file=>({...await preparePhoto(file, t),...live&&{file}})))
      onChange((current) => ({ ...current, photos: [...current.photos, ...photos] }))
      setErrors((current) => ({ ...current, photos: undefined }))
    } catch (error) { setErrors((current) => ({ ...current, photos: error instanceof Error ? error.message : t('Не удалось прикрепить фотографию.', 'The photo could not be attached.') })) }
    finally { setPreparing(false); onPreparing(false) }
  }
  return <form id="booking-contact" noValidate onSubmit={submit} className="booking-contact-form">
    <section className="booking-form-card"><h2><Home size={18} />{t('Контакты и адрес', 'Contact details and address')}</h2>
      <label className="booking-field" htmlFor="contact-name">{t('Ваше имя', 'Your name')}<span className="booking-required">*</span><input id="contact-name" name="name" autoComplete="given-name" value={customer.name} onChange={(event) => change('name', event.target.value)} placeholder={t('Например, Алия', 'For example, Alex')} maxLength={80} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'error-name' : undefined} />{errors.name && <small id="error-name" className="booking-field-error">{errors.name}</small>}</label>
      <label className="booking-field" htmlFor="contact-phone">{t('Номер телефона', 'Phone number')}<span className="booking-required">*</span><input id="contact-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={customer.phone} onChange={(event) => change('phone', event.target.value)} placeholder={phoneExample} maxLength={24} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'error-phone' : 'phone-hint'} /><small id="phone-hint">{t('Укажите номер с кодом страны.', 'Include the international dialling code.')}</small>{errors.phone && <small id="error-phone" className="booking-field-error">{errors.phone}</small>}</label>
      <label className="booking-field" htmlFor="contact-address">{t('Адрес', 'Address')}<span className="booking-required">*</span><textarea id="contact-address" name="address" autoComplete="street-address" value={customer.address} onChange={(event) => change('address', event.target.value)} placeholder={t('Город, улица, дом, квартира', 'Town or city, street, house or flat number')} rows={2} maxLength={240} aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'error-address' : undefined} />{errors.address && <small id="error-address" className="booking-field-error">{errors.address}</small>}</label>
      <label className="booking-field" htmlFor="contact-preferredDate">{t('Желаемая дата', 'Preferred date')}<span className="booking-required">*</span><input id="contact-preferredDate" name="date" type="date" min={today} value={customer.preferredDate} onChange={(event) => change('preferredDate', event.target.value)} aria-invalid={Boolean(errors.preferredDate)} aria-describedby={errors.preferredDate ? 'error-date' : 'date-hint'} /><small id="date-hint">{t('Это пожелание. Дату и время нужно согласовать отдельно.', 'Your cleaner will confirm the date and time separately.')}</small>{errors.preferredDate && <small id="error-date" className="booking-field-error">{errors.preferredDate}</small>}</label>
      {shop && <div className="sf-date-choices" role="group" aria-label={t('Быстрый выбор даты', 'Quick date selection')}>{[t('Сегодня', 'Today'), t('Завтра', 'Tomorrow'), t('Послезавтра', 'In two days')].map((title, i) => {
        const day = new Date(today + 'T12:00:00')
        day.setDate(day.getDate() + i)
        const value = localDate(day)
        return <button type="button" key={title} aria-pressed={customer.preferredDate === value} onClick={() => change('preferredDate', value)}>{title}</button>
      })}</div>}
    </section>
    <section className="booking-form-card"><h2><Camera size={18} />{t('Детали помогут подготовиться', 'Help your cleaner prepare')}</h2><p className="booking-form-intro">{t('Этот раздел можно пропустить.', 'This section is optional.')}</p>
      <label className="booking-field" htmlFor="contact-comment">{t('Комментарий к заказу', 'Order notes')}<span className="booking-optional">{t('Необязательно', 'Optional')}</span><textarea id="contact-comment" value={customer.comment} onChange={(event) => change('comment', event.target.value)} placeholder={t('Домофон, этаж, особенности мебели или удобное время', 'Door entry, floor, furniture details or a convenient time')} rows={3} maxLength={1000} />{errors.comment && <small className="booking-field-error">{errors.comment}</small>}</label>
      <div className="booking-photo-heading"><strong>{t('Фотографии мебели', 'Furniture photos')}</strong><span>{t('До 3 фото · JPG, PNG, WebP', 'Up to 3 photos · JPG, PNG, WebP')}</span></div><div className="booking-photos">{customer.photos.map((photo) => <div className="booking-photo" key={photo.id}><img src={photo.dataUrl} alt={photo.name} /><button type="button" aria-label={t(`Удалить фотографию ${photo.name}`, `Remove photo ${photo.name}`)} onClick={() => change('photos', customer.photos.filter((value) => value.id !== photo.id))}><X size={13} /></button></div>)}{customer.photos.length < 3 && <label className={`booking-photo-upload ${preparing ? 'disabled' : ''}`}><input id="contact-photos" type="file" aria-label={t('Фотографии мебели', 'Furniture photos')} accept="image/jpeg,image/png,image/webp" multiple disabled={preparing} onChange={upload} />{preparing ? <LoaderCircle size={22} className="animate-spin" /> : <Plus size={22} />}<span>{preparing ? t('Подготовка…', 'Preparing…') : t('Добавить фото', 'Add photo')}</span></label>}</div>{errors.photos && <p role="alert" className="booking-field-error">{errors.photos}</p>}
    </section>
    {live?<label><input type="checkbox" checked={consent} onChange={e=>onConsent?.(e.target.checked)}/>{t(' Согласен передать контакты, адрес и выбранные фотографии исполнителю для обработки заявки.', ' I agree to share my contact details, address and selected photos with the cleaner to process this request.')}</label>:<div className="booking-demo-notice"><Info size={18} /><span>{t('Это демонстрация. Заявка не будет отправлена реальной клининговой компании — мы сохраним её только в вашем браузере.', 'This is a demo. Your request is saved in this browser only. No cleaning company will receive it.')}</span></div>}
    {submitError && <div role="alert" className="booking-submit-error"><Info size={18} />{submitError}</div>}
  </form>
}
