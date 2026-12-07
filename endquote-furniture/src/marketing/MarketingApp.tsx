import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Check, Globe2, Link2, Menu, X } from 'lucide-react'
import { MARKETING, whatsappLink } from './content'
import { useLocale } from '../i18n/LocaleContext'
import Workflow from './Workflow'
import { Logo, Modal, QuoteMark, SectionLabel } from './ui'
import { api } from '../owner/api'
import './marketing.css'

const HeroSofa = lazy(() => import('./HeroSofa'))

class HeroArtwork extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return null
    return <div className="eq-hero-art" aria-hidden="true">
      <Suspense fallback={null}><HeroSofa /></Suspense>
    </div>
  }
}

const external = { target: '_blank', rel: 'noopener noreferrer' } as const
type OwnerAction = { label: string; href: string }
function Header({ action, authenticated }: { action: OwnerAction; authenticated: boolean }) {
  const { t } = useLocale()
  const navigation = [
    { href: '#how-it-works', label: t('Как это работает', 'How it works') },
    { href: '#pricing', label: t('Тарифы', 'Pricing') },
  ]
  const [open, setOpen] = useState(false)
  const [overDark, setOverDark] = useState(false)
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!header.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    const size = matchMedia('(min-width: 881px)')
    const resize = () => { if (size.matches) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    size.addEventListener('change', resize)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
      size.removeEventListener('change', resize)
    }
  }, [open])
  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const hero = document.querySelector<HTMLElement>('.eq-hero')
        const headerHeight = header.current?.offsetHeight ?? 72
        setOverDark(!hero || hero.getBoundingClientRect().bottom <= headerHeight)
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return <header className={`eq-header${overDark ? ' eq-header--dark' : ''}`} ref={header}>
    <div className="eq-container eq-header-row">
      <Logo />
      <nav className="eq-desktop-nav" aria-label={t('Навигация по странице', 'Page navigation')}>{navigation.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</nav>
      <div className="eq-header-actions">
        <a className="eq-header-cta eq-header-demo" href={MARKETING.demo} aria-label={t('Попробовать демо', 'Try the demo')}><span className="eq-cta-label">{t('Попробовать демо', 'Try the demo')}</span><span className="eq-cta-short">{t('Демо', 'Demo')}</span><ArrowUpRight size={15} /></a>
        {!authenticated && <a className="eq-header-cta" href="/owner/login">{t('Войти', 'Sign in')}</a>}
        <a className="eq-header-cta" href={action.href}>{action.label}</a>
        <button ref={toggle} type="button" className="eq-menu-toggle" aria-label={open ? t('Закрыть меню', 'Close menu') : t('Открыть меню', 'Open menu')} aria-controls="eq-mobile-nav" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </div>
    {open && <nav className="eq-mobile-nav" id="eq-mobile-nav" aria-label={t('Мобильная навигация', 'Mobile navigation')}>
      {navigation.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}<ArrowUpRight size={15} /></a>)}
      {!authenticated && <a href="/owner/login">{t('Войти', 'Sign in')}<ArrowUpRight size={15} /></a>}
      <a href={action.href}>{action.label}<ArrowUpRight size={15} /></a>
      <a href={MARKETING.demo}>{t('Попробовать демо', 'Try the demo')}<ArrowUpRight size={15} /></a>
      <a href={whatsappLink(t('Здравствуйте! Хочу узнать об EndQuote для моего бизнеса.', 'Hi! I’d like to learn more about EndQuote for my business.'))} {...external} onClick={() => setOpen(false)}>{t('Связаться с командой', 'Contact the team')}<ArrowUpRight size={15} /></a>
    </nav>}
  </header>
}

function Channels() {
  const { t } = useLocale()
  return <aside className="eq-channel-rail" aria-label={t('Где можно разместить ссылку', 'Where to share your link')}>
    <div className="eq-container eq-channel-row">
      <span className="eq-channel-caption"><Link2 size={16} /><span>{t('Одна ссылка для', 'One link for')}</span></span>
      <div className="eq-channel"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.9" /><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.9" /><circle cx="17.6" cy="6.8" r="1.2" fill="currentColor" /></svg><span>Instagram</span></div>
      <div className="eq-channel"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M19.6 14.1c-.4-.2-2.1-1-2.4-1.2-.4-.1-.6-.2-.9.2l-1 1.2c-.2.2-.4.2-.8.1-1.7-.8-3.2-2-4.2-3.6-.3-.4.3-.7.9-1.6.2-.3.1-.5.1-.7L10.1 6c-.2-.6-.5-.6-.8-.6h-.7C8.3 5.4 7 6.6 7 8.5s1.4 3.6 1.7 4c.2.3 2.7 4.2 6.7 5.7 2 .9 3.8.8 4.6-.5.4-.6.5-1.4.4-1.6-.1-.3-.4-.4-.8-.6z" transform="translate(-.4 .3) scale(.89)" /><path d="M3.6 18.1a9.7 9.7 0 1 1 3.1 3l-5.3 1.5 1.5-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg><span>WhatsApp</span></div>
      <div className="eq-channel"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.4 2h-4v13.4a2.9 2.9 0 1 1-2.5-2.8v-4a6.9 6.9 0 1 0 6.5 6.9V8.4a9.7 9.7 0 0 0 5.5 1.7v-4a5.6 5.6 0 0 1-5.5-4.1Z" /></svg><span>TikTok</span></div>
      <div className="eq-channel eq-channel-web"><Globe2 strokeWidth={1.65} /><span>{t('Вашего сайта', 'Your website')}</span></div>
    </div>
  </aside>
}

function Pricing() {
  const { plans, currency, t, money } = useLocale()
  const labels = {
    month: { title: t('Месяц', 'Monthly'), term: t('1 месяц', '1 month') },
    quarter: { title: t('3 месяца', 'Quarterly'), term: t('3 месяца', '3 months') },
    year: { title: t('Год', 'Yearly'), term: t('12 месяцев', '12 months') },
  }
  const monthlyBase = plans.find(plan => plan.key === 'month')?.total ?? 0
  const features = [
    t('Витрина с 3D-расчётом', 'Storefront with 3D quotes'),
    t('Настройка услуг и цен', 'Custom services and pricing'),
    t('Приём заявок в кабинете', 'Booking requests in your dashboard'),
  ]
  const featureList = <ul className="eq-plan-features">
    {features.map(feature => <li key={feature}><Check size={17} strokeWidth={1.9} aria-hidden="true" /><span>{feature}</span></li>)}
  </ul>
  return <section id="pricing" className="eq-pricing-section eq-section" aria-labelledby="eq-pricing-title">
    <div className="eq-container eq-pricing">
      <div className="eq-pricing-copy">
        <SectionLabel index="02">{t('Подписка EndQuote', 'EndQuote subscription')}</SectionLabel>
        <h2 id="eq-pricing-title">{t('Один продукт.', 'One product.')}<br /><em>{t('Четыре тарифа.', 'Four plans.')}</em></h2>
        <p>{t('Начните с 14 дней бесплатно — затем выберите удобный срок подписки. Все возможности EndQuote доступны и на пробном периоде.', 'Try every EndQuote feature free for 14 days. Then choose the subscription term that suits you.')}</p>
      </div>
      {!plans.length && <p role="status">{t('Региональные цены сейчас недоступны.', 'Regional prices are currently unavailable.')}</p>}
      <div className="eq-plan-grid">
        <article className="eq-plan-card eq-plan-card--trial">
          <div className="eq-plan-topline"><h3>Free</h3></div>
          <div className="eq-plan-rate"><strong>{plans.length ? money(0) : t('Бесплатно', 'Free')}</strong><span>{t('/ 14 дней', '/ 14 days')}</span></div>
          <div className="eq-plan-payment"><span>{t('Бесплатный доступ при создании витрины', 'Free when you create your storefront')}</span></div>
          {featureList}
          <a className="eq-plan-action" href="/owner/register" aria-label={t('Начать бесплатный пробный период на 14 дней', 'Start your free 14-day trial')}>
            {t('Начать бесплатно', 'Start for free')} <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </article>
        {plans.map(plan => {
          const { title, term } = labels[plan.key]
          const total = money(plan.total)
          const perMonth = plan.total / plan.months
          const monthlyRate = money(currency === 'KZT' ? Math.round(perMonth) : perMonth)
          const fullPrice = monthlyBase * plan.months
          const discount = fullPrice ? Math.round(100 * (1 - plan.total / fullPrice)) : 0
          const recommended = plan.key === 'quarter'
          const enquiry = t(
            `Здравствуйте! Хочу подключить EndQuote на ${term} за ${total}. Подскажите, как оформить подписку.`,
            `Hi! I’d like to subscribe to EndQuote for ${term} at ${total}. How can I get started?`,
          )
          return <article className={`eq-plan-card${recommended ? ' eq-plan-card--recommended' : ''}`} key={plan.key}>
            <div className="eq-plan-topline">
              <h3>{title}</h3>
              {recommended && <span className="eq-plan-badge">{t('Популярный', 'Popular')}</span>}
            </div>
            <div className="eq-plan-rate"><strong>{monthlyRate}</strong><span>{t('/ мес.', '/ month')}</span></div>
            <div className="eq-plan-payment">
              <span>{t(`${total} за ${term}`, `${total} for ${term}`)}</span>
              {discount > 0 && <span className="eq-plan-discount" aria-label={t(`Скидка ${discount} процентов`, `${discount} percent off`)}>−{discount}%</span>}
            </div>
            {featureList}
            <a className="eq-plan-action" href={whatsappLink(enquiry)} {...external} aria-label={t(`Запросить подключение EndQuote: ${title}`, `Request the EndQuote ${title.toLowerCase()} plan`)}>
              {t('Подключить', 'Get this plan')} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </article>
        })}
      </div>
      <div className="eq-pricing-foot">
        <p><Check size={15} aria-hidden="true" /> {t('Все функции включены в каждый тариф.', 'Every plan includes all features.')}</p>
        <p>{t('Пробный доступ действует 14 дней после создания витрины. Продление согласовывается вручную. Автоматических списаний нет.', 'Your 14-day trial starts when you create your storefront. Contact us to renew. There are no automatic charges.')}</p>
      </div>
    </div>
  </section>
}

type Legal = 'privacy' | 'terms'
function Footer() {
  const { t } = useLocale()
  const [legal, setLegal] = useState<Legal | null>(null)
  return <footer className="eq-footer">
    <div className="eq-container">
      <div className="eq-footer-main">
        <div><Logo /><p>{t('Ваши услуги. Ваши цены.', 'Your services. Your prices.')}<br />{t('Одна ссылка в профиле.', 'One link in your bio.')}</p></div>
        <div className="eq-footer-column"><strong>{t('Продукт', 'Product')}</strong><a href="#how-it-works">{t('Как это работает', 'How it works')}</a><a href={MARKETING.demo}>{t('Клиентское демо', 'Customer demo')}</a><a href="#pricing">{t('Тарифы', 'Pricing')}</a></div>
        <div className="eq-footer-column"><strong>{t('Связаться', 'Contact')}</strong><a href={`mailto:${MARKETING.email}`}>{MARKETING.email}<ArrowUpRight size={12} /></a><a href={whatsappLink(t('Здравствуйте! Хочу узнать об EndQuote для моего бизнеса.', 'Hi! I’d like to learn more about EndQuote for my business.'))} {...external}>+7 (708) 805-65-48<ArrowUpRight size={12} /></a></div>
        <a className="eq-up" href="#top" aria-label={t('В начало страницы', 'Back to top')}><ArrowUp size={18} /></a>
      </div>
      <div className="eq-footer-base"><span>© {new Date().getFullYear()} EndQuote</span><div><button onClick={() => setLegal('privacy')}>{t('Конфиденциальность', 'Privacy')}</button><button onClick={() => setLegal('terms')}>{t('Условия использования', 'Terms of use')}</button></div></div>
    </div>
    {legal && <Modal titleId="eq-legal-title" onClose={() => setLegal(null)} className="eq-legal">
      <span className="eq-section-label"><i />{t('Перед запуском', 'Before launch')}</span>
      <h2 id="eq-legal-title">{legal === 'privacy' ? t('Политика конфиденциальности', 'Privacy policy') : t('Условия использования', 'Terms of use')}</h2>
      <p>{t('Документ готовится к публикации. Подключение подписки согласовывается с командой; автоматической оплаты на сайте нет.', 'We’re preparing this document for publication. Contact our team to activate a subscription. We arrange payments manually.')}</p>
      <p>{t('В клиентском демо заявки сохраняются только в браузере. Они не отправляются компании или команде EndQuote.', 'Requests in the customer demo stay in your browser. Neither the cleaning business nor EndQuote receives them.')}</p>
      <a href={`mailto:${MARKETING.email}`} className="eq-text-link">{t('Задать вопрос о продукте', 'Ask about EndQuote')}<ArrowUpRight size={15} /></a>
    </Modal>}
  </footer>
}

export default function MarketingApp() {
  const { t } = useLocale()
  useEffect(() => {
    const title = t('EndQuote — ваши услуги, ваши цены, одна ссылка', 'EndQuote — your services, your prices, one link')
    document.title = title
    const metadata = {
      'meta[name="description"]': t(
        'EndQuote — интерактивная витрина услуг для мастеров и небольших компаний. Одна ссылка в профиле: каталог, расчёт стоимости и понятная заявка. Попробуйте клиентское демо.',
        'Give customers a service menu, instant quotes and booking requests in one link. Try the EndQuote customer demo.',
      ),
      'meta[property="og:title"]': title,
      'meta[property="og:description"]': t(
        'Превратите ссылку в профиле в каталог услуг с расчётом стоимости. Посмотрите, как это работает, на настоящем демо химчистки мебели.',
        'Turn the link in your bio into a service menu with instant quotes. See how it works in our upholstery cleaning demo.',
      ),
      'meta[property="og:image:alt"]': t(
        'Предмет из демо-каталога EndQuote — двухместный диван в студийном 3D-превью.',
        'Studio preview of a two-seater sofa from the EndQuote demo catalogue.',
      ),
    }
    for (const [selector, content] of Object.entries(metadata)) {
      document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content)
    }
  }, [t])
  const [authenticated, setAuthenticated] = useState(false)
  useEffect(() => {
    let active = true
    const refresh = () => api<{ owner: unknown }>('auth/session')
      .then(session => { if (active) setAuthenticated(Boolean(session.owner)) })
      .catch(() => { if (active) setAuthenticated(false) })
    const restored = (event: PageTransitionEvent) => { if (event.persisted) void refresh() }
    void refresh()
    window.addEventListener('pageshow', restored)
    return () => { active = false; window.removeEventListener('pageshow', restored) }
  }, [])
  const action = authenticated
    ? { label: t('Личный кабинет', 'Dashboard'), href: '/owner' }
    : { label: t('Начать бесплатно', 'Start for free'), href: '/owner/register' }
  return <div className="eq-page" id="top">
    <a className="eq-skip" href="#main">{t('Перейти к содержанию', 'Skip to content')}</a>
    <Header action={action} authenticated={authenticated} />
    <main id="main">
      <section className="eq-hero" aria-labelledby="eq-hero-title">
        <h1 id="eq-hero-title"><span>{t('Ваши услуги.', 'Your services.')}</span>{' '}<span>{t('Ваши цены.', 'Your prices.')}</span>{' '}<em>{t('Одна ссылка.', 'One link.')}</em></h1>
        <HeroArtwork />
        <div className="eq-container eq-hero-bottom">
          <p className="eq-hero-intro">{t('Каталог услуг, расчёт стоимости и заявки по одной ссылке.', 'Your service menu, instant quotes and booking requests, all in one link.')}</p>
          <a className="eq-hero-learn" href="#how-it-works">{t('Как это работает', 'How it works')}<ArrowDown size={16} strokeWidth={1.6} /></a>
        </div>
      </section>
      <Channels />
      <Workflow />
      <Pricing />
      <section className="eq-close-section">
        <div className="eq-container eq-close-card">
          <div><span className="eq-section-label"><i />{t('Попробуйте EndQuote', 'Try EndQuote')}</span>
            <h2>{t('Ваша витрина начинается', 'Your storefront starts')}<br />{t('с одной ссылки.', 'with one link.')}</h2>
            <div className="eq-close-links"><a className="eq-button eq-ink-button" href={MARKETING.demo}>{t('Посмотреть демо', 'View demo')}<ArrowRight size={17} /></a><a className="eq-text-link" href={action.href}>{action.label}<ArrowUpRight size={15} /></a></div>
          </div>
          <div className="eq-close-art" aria-hidden="true"><QuoteMark /></div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
}
