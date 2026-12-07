import { useLocale } from '../i18n/LocaleContext'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, MapPin, MessageCircle, Music2, Phone, ShieldCheck, Sparkles, X } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import type { BusinessProfile as Business } from './company'

export default function BusinessProfile({ business }: { business: Business }) {
  const { t } = useLocale()
  const [contactsOpen, setContactsOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!contactsOpen) return
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    return () => { document.body.style.overflow = before; requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })) }
  }, [contactsOpen])
  function keyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') setContactsOpen(false)
    if (event.key !== 'Tab') return
    const elements = Array.from(dialog.current?.querySelectorAll<HTMLElement>('a[href],button') ?? [])
    if (event.shiftKey && document.activeElement === elements[0]) { event.preventDefault(); elements.at(-1)?.focus() }
    if (!event.shiftKey && document.activeElement === elements.at(-1)) { event.preventDefault(); elements[0]?.focus() }
  }
  return <>
    <section className="storefront-profile" aria-labelledby="business-name">
      <div className="storefront-profile-heading"><div className="storefront-avatar" aria-hidden="true"><Sparkles size={27} strokeWidth={1.5} /><span>{business.initials}</span></div><div><span className="storefront-profile-kicker">{t('Чистка мебели', 'Furniture cleaning')} · {business.city}</span><h1 id="business-name">{business.name}</h1><p>{business.tagline}</p></div></div>
      <p className="storefront-description">{business.description}</p>
      <div className="storefront-service-area"><MapPin size={14} /><span>{business.city}<span> · {business.area}</span></span></div>
      <div className="storefront-profile-actions"><button className="storefront-contact-button" ref={opener} onClick={() => setContactsOpen(true)}><MessageCircle size={17} strokeWidth={1.7} />{t('Связаться', 'Contact us')}<span>{t('Есть вопрос?', 'Have a question?')}</span><ArrowUpRight size={16} /></button><div className="storefront-socials" aria-label={t('Социальные сети', 'Social media')}>{business.socialLinks.map((social) => <a key={social.kind} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={`${social.label} — ${t('пример социальной ссылки', 'example social link')}`} title={`${social.label} · ${t('демо-ссылка', 'demo link')}`}>{social.kind === 'instagram' ? <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" /></svg> : <Music2 size={19} strokeWidth={1.6} />}</a>)}</div></div>
      <div className="storefront-profile-note"><ShieldCheck size={13} /><span>{t('Выбирайте услуги и смотрите цены без звонка', 'Choose your services and see prices online')}</span></div>
    </section>
    {contactsOpen && <div className="storefront-contact-backdrop" onClick={(event) => { if (event.currentTarget === event.target) setContactsOpen(false) }}><div ref={dialog} className="storefront-contact-sheet" role="dialog" aria-modal="true" aria-labelledby="contacts-title" onKeyDown={keyDown}><header><span className="storefront-contact-avatar"><MessageCircle size={22} /></span><button ref={closeButton} className="booking-icon-button" aria-label={t('Закрыть контакты', 'Close contact details')} onClick={() => setContactsOpen(false)}><X size={20} /></button></header><h2 id="contacts-title">{t(`Связаться с «${business.name}»`, `Contact ${business.name}`)}</h2><p>{t('Уточните детали перед оформлением заказа.', 'Get in touch before you book.')}</p><a href={business.phoneHref} className="storefront-contact-row"><Phone size={18} /><span>{t('Позвонить', 'Call us')}<strong>{business.phone}</strong></span><ArrowUpRight size={17} /></a><a href={business.messengerHref} target="_blank" rel="noopener noreferrer" className="storefront-contact-row"><MessageCircle size={18} /><span>{t('Открыть мессенджер', 'Message us')}<strong>{t('Ватсап', 'WhatsApp')}</strong></span><ArrowUpRight size={17} /></a><button className="storefront-copy" onClick={async () => { try { await navigator.clipboard.writeText(business.phone); setCopied(true) } catch { setCopied(false) } }}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? t('Номер скопирован', 'Number copied') : t('Скопировать номер', 'Copy number')}</button>{business.demo && <div className="storefront-contacts-demo">{t('Это демо-профиль: номер показан как пример, а социальные ссылки ведут на главные страницы сервисов.', 'This is a demo profile. The phone number is an example and the social links open the platforms’ homepages.')}</div>}</div></div>}
  </>
}
