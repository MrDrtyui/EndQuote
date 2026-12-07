import { useLocale } from '../../i18n/LocaleContext'
import {useEffect,useRef} from 'react'
import {ArrowRight, ArrowUpRight, CalendarClock, ChevronRight, EyeOff, FileQuestion, LoaderCircle, RefreshCw, ShieldCheck, Store, WifiOff} from 'lucide-react'
import {QuoteMark} from '../../marketing/ui'
import {whatsappLink} from '../../marketing/content'
import type {StoreStatus} from './store-response'
import './store-notice.css'

const messages = (t: (ru: string, en: string) => string) => ({
  closed: {icon:Store,title:t('Запись временно закрыта', 'Booking is temporarily closed'),description:t('Сейчас оформить заявку онлайн не получится. Попробуйте зайти немного позже.', 'Online booking is currently unavailable. Please check back later.')},
  unpublished: {icon:EyeOff,title:t('Витрина снята с публикации', 'Your storefront is unpublished'),description:t('Клиенты пока не могут оставить заявку. Когда будете готовы принимать заказы, опубликуйте витрину в настройках.', 'When you’re ready to accept bookings, publish your storefront in settings.')},
  expired: {icon:CalendarClock,title:t('Срок подписки истёк', 'Your subscription has expired'),description:t('Онлайн-запись для клиентов приостановлена. Чтобы возобновить приём заявок, обратитесь к администратору EndQuote.', 'Online booking is paused. Contact EndQuote to renew your subscription and start accepting bookings again.')},
  missing: {icon:FileQuestion,title:t('Витрина не найдена', 'Storefront not found'),description:t('Проверьте адрес или попросите у компании актуальную ссылку для записи.', 'Check the address or ask the business for its current booking link.')},
  error: {icon:WifiOff,title:t('Не удалось загрузить витрину', 'Couldn’t load the storefront'),description:t('Проверьте подключение к интернету и попробуйте ещё раз.', 'Check your internet connection and try again.')},
  loading: {icon:LoaderCircle,title:t('Открываем витрину…', 'Opening the storefront…'),description:''},
  'preview-login': {icon:ShieldCheck,title:t('Войдите для предпросмотра', 'Sign in to preview'),description:t('Предпросмотр витрины доступен в кабинете владельца.', 'You can preview the storefront from your owner dashboard.')},
})

export function StoreNotice({status,retry}:{status:StoreStatus;retry:()=>void}){
  const { t, language } = useLocale()
  const titleRef=useRef<HTMLHeadingElement>(null)
  const retrying=useRef(false)
  useEffect(()=>{
    if(retrying.current && status.kind!=='loading'){
      titleRef.current?.focus({preventScroll:true})
      retrying.current=false
    }
  },[status.kind])
  const {icon:Icon,title,description}=messages(t)[status.kind]
  const owner=status.kind==='expired'||status.kind==='unpublished'
  const heading=status.kind==='expired' && status.trial?t('Пробный период завершён', 'Your trial has ended'):title
  useEffect(() => { document.title = `${heading} | EndQuote` }, [heading])
  return <main className="sf-notice">
    <header className="sf-bar"><a href="/" className="sf-brand" aria-label={t('EndQuote — главная', 'EndQuote home')}><QuoteMark/>EndQuote</a>
      <ChevronRight size={13} aria-hidden="true"/><span>{t('Онлайн-запись', 'Online booking')}</span>
    </header>
    <div className="sf-body"><section className="sf-card" aria-labelledby="sf-title">
      <div className="sf-copy" aria-live="polite">
        <div className="sf-identity"><span className={'sf-symbol'+(status.kind==='loading'?' sf-pending':'')}><Icon size={20} strokeWidth={1.6} aria-hidden="true"/></span>{owner&&<span>{status.name}</span>}</div>
        <h1 id="sf-title" tabIndex={-1} ref={titleRef}>{heading}</h1>
        {description&&<p>{description}</p>}
        {status.kind==='expired'&&<dl className="sf-terms">
          {status.endedAt&&<div><dt>{t('Дата окончания', 'End date')}</dt><dd><time dateTime={status.endedAt}>{new Intl.DateTimeFormat(language, {dateStyle:'long'}).format(new Date(status.endedAt))}</time></dd></div>}
          <div><dt>{t('Условия продления', 'Renewal terms')}</dt><dd>{t('По запросу в WhatsApp', 'Available via WhatsApp')}</dd></div>
        </dl>}
      </div>
      {status.kind!=='loading'&&<footer className="sf-actions">
        {status.kind==='expired'&&<a className="sf-primary" href={whatsappLink(t(`Здравствуйте! Подскажите условия продления доступа к витрине «${status.name}» в EndQuote.`, `Hello! How can I renew access to the ${status.name} storefront on EndQuote?`))} target="_blank" rel="noreferrer">{t('Запросить продление', 'Request renewal')}<ArrowUpRight size={15}/></a>}
        {status.kind==='unpublished'&&<a className="sf-primary" href="/owner#storefront">{t('Настройки витрины', 'Storefront settings')}<ArrowRight size={15}/></a>}
        {owner&&<a className="sf-secondary" href="/owner">{t('В кабинет', 'Go to dashboard')}</a>}
        {(status.kind==='closed'||status.kind==='error')&&<button type="button" className="sf-secondary" onClick={()=>{retrying.current=true;retry()}}><RefreshCw size={14}/>{t('Попробовать ещё раз', 'Try again')}</button>}
        {status.kind==='missing'&&<a className="sf-secondary" href="/">{t('На главную EndQuote', 'Back to EndQuote')}<ArrowRight size={14}/></a>}
        {status.kind==='preview-login'&&<a className="sf-primary" href="/owner/login">{t('Войти в кабинет', 'Sign in to dashboard')}<ArrowRight size={14}/></a>}
      </footer>}
    </section></div>
  </main>
}
