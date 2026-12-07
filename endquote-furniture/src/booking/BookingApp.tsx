import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Box, CalendarDays, Check, CheckCheck, ChevronRight, Home, Info, Leaf, LoaderCircle, Plus, Search, ShieldCheck, ShoppingBag, Sparkles, X } from 'lucide-react'
import type { FurnitureAsset } from '../types'
import { isFurnitureAsset } from '../types'
import type { CartItem, CustomerDetails, DemoOrder, ItemConfiguration } from './domain'
import { calculateCartTotal, defaultConfiguration, DEMO_PRICING } from './pricing'
import { getDemoOrder, normalizePhone, readDemoOrders, submitDemoOrder } from './orders'
import { demoCompany } from './company'
import { categoryName, modelName } from './catalog-copy'
import { publicError } from './live/store-response'
import { useLocale } from '../i18n/LocaleContext'
import Configurator from './Configurator'
import ContactForm from './ContactForm'
import OrderItems from './OrderItems'
import BusinessProfile from './BusinessProfile'
import { readBasket, saveBasket } from './basket'
import {StoreContext,type LiveData} from './live/LiveStore'
import './booking.css'
import './storefront.css'

const CustomerStorefront = lazy(() => import('./shop/CustomerStorefront'))

type Step = 'catalog' | 'cart' | 'contact' | 'success'
const categories = [
  { id: 'all', name: 'Всё', types: [] as string[] }, { id: 'sofas', name: 'Диваны', types: ['sofa'] },
  { id: 'armchairs', name: 'Кресла', types: ['armchair'] }, { id: 'chairs', name: 'Стулья', types: ['chair'] },
  { id: 'mattresses', name: 'Матрасы', types: ['mattress'] }, { id: 'other', name: 'Другая мебель', types: ['ottoman', 'headboard'] },
]
const emptyCustomer = (): CustomerDetails => ({ name: '', phone: '', address: '', preferredDate: '', comment: '', photos: [] })
const countItems = (items: CartItem[]) => items.reduce((sum, item) => sum + item.configuration.quantity, 0)
function russianItemsLabel(count: number) {
  const last = count % 10, hundred = count % 100
  return `${count} ${hundred >= 11 && hundred <= 14 ? 'предметов' : last === 1 ? 'предмет' : last >= 2 && last <= 4 ? 'предмета' : 'предметов'}`
}
function initialOrder() {
  const id = new URLSearchParams(location.search).get('order')
  return id ? getDemoOrder(id) : null
}

function useBookingFlow(live?:LiveData) {
  const { language, t } = useLocale()
  const company = live?.company ?? demoCompany(t)
  const itemsLabel = (count: number) => t(russianItemsLabel(count), `${count} ${count === 1 ? 'item' : 'items'}`)
  const [embedded] = useState(() => {
    const params = new URLSearchParams(location.search)
    return { enabled: !live && params.get('embed') === 'marketing', stage: params.get('stage') ?? 'catalog', model: params.get('model') ?? 'sofa-2-seater' }
  })
  const [assets, setAssets] = useState<FurnitureAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [order, setOrder] = useState<DemoOrder | null>(()=>live||embedded.enabled?null:initialOrder())
  const [receipt,setReceipt]=useState<{reference:string;total:number;currency:string}|null>(null)
  const [consented,setConsented]=useState(false)
  const [quoted,setQuoted]=useState<number|null>(null)
  const [step, setStep] = useState<Step>(() => order ? 'success' : embedded.enabled && embedded.stage === 'request' ? 'contact' : 'catalog')
  const [cart, setCart] = useState<CartItem[]>(() => embedded.enabled
    ? embedded.stage === 'request' ? [{ id: 'marketing-preview', configuration: defaultConfiguration('sofa-2-seater') }] : []
    : live?[]:readBasket())
  const [selected, setSelected] = useState<{ asset: FurnitureAsset; item: CartItem | null } | null>(null)
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [customer, setCustomer] = useState<CustomerDetails>(emptyCustomer)
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [preparingPhotos, setPreparingPhotos] = useState(false)
  const [toast, setToast] = useState('')
  const opener = useRef<HTMLElement | null>(null)
  const submitLock = useRef(false)
  const embeddedOpened = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const recent = useMemo(() => live||embedded.enabled ? undefined : readDemoOrders().at(-1), [order, embedded.enabled,live])
  const groups = (live ? [{id:'all',name:'Всё',types:[]}, ...live.categories.map(v=>({...v,types:[v.id]}))] : categories)
    .map(group => ({...group, name: categoryName(live ? group.id : group.types.length === 1 ? group.types[0] : group.id, group.name, t)}))
  const availableCart=live?cart.filter(v=>Object.hasOwn(live.pricing.basePrices,v.configuration.modelId)):cart
  const total = quoted??calculateCartTotal(availableCart,live?.pricing), quantity = countItems(availableCart)
  useEffect(()=>{
    let current=true;setQuoted(null)
    if(live&&!live.preview&&step==='cart'&&availableCart.length){
      live.quote(availableCart).then(amount=>{if(current)setQuoted(amount)}).catch(e=>{if(current){setConsented(false);setToast(publicError(e, t, t('Не удалось проверить стоимость.', 'Could not confirm the price.')))}})
    }
    return()=>{current=false}
  },[cart,step,live?.pricing.version])
  const filtered = useMemo(() => {
    const filter = groups.find((value) => value.id === category)??groups[0]
    const search = query.toLocaleLowerCase(language).replaceAll('ё', 'е').trim()
    return assets.filter((asset) => (!filter.types.length || filter.types.includes(asset.category)) && asset.name.toLocaleLowerCase(language).replaceAll('ё', 'е').includes(search))
  }, [assets, category, query,live,language])

  useEffect(() => {
    document.title = company.name + t(' — услуги и цены | EndQuote', ' — services and prices | EndQuote')
    if (location.pathname === '/' || location.pathname === '/clean/chistodom') history.replaceState(null, '', '/chistodom' + location.search + location.hash)
    const abort = new AbortController()
    setLoading(true); setLoadError('')
    fetch('/manifest.json', { signal: abort.signal }).then((response) => {
      if (!response.ok) throw new Error(t('Коллекция временно недоступна.', 'The collection is temporarily unavailable.'))
      return response.json() as Promise<unknown>
    }).then((value) => {
      if (!Array.isArray(value) || !value.length || !value.every(isFurnitureAsset)) throw new Error(t('Не удалось прочитать каталог мебели.', 'The furniture catalogue could not be read.'))
      if (!live&&value.some((asset) => !Object.hasOwn(DEMO_PRICING.basePrices, asset.id))) throw new Error(t('Для части коллекции пока не настроены цены.', 'Some items do not have a price yet.'))
      const available = live ? value.flatMap(asset => {
        const model = live.models.find(model => model.id === asset.id)
        return model ? [{...asset, name:model.name, category:model.category}] : []
      }) : value
      setAssets(available.map(asset => ({...asset, name: modelName(asset.id, asset.name, t)})))
    }).catch((error: unknown) => {
      if (!abort.signal.aborted) setLoadError(error instanceof Error ? error.message : t('Не удалось загрузить мебель.', 'The furniture could not be loaded.'))
    }).finally(() => { if (!abort.signal.aborted) setLoading(false) })
    return () => abort.abort()
  }, [attempt,live?.pricing.version,language,company.name])
  useEffect(() => { if (!live&&!embedded.enabled) saveBasket(cart) }, [cart, embedded.enabled,live])
  useEffect(() => {
    if (!embedded.enabled || embeddedOpened.current || !['model', 'price'].includes(embedded.stage)) return
    const asset = assets.find((value) => value.id === embedded.model) ?? assets.find((value) => value.id === 'sofa-2-seater')
    if (!asset) return
    embeddedOpened.current = true
    setSelected({ asset, item: null })
  }, [assets, embedded])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(timer)
  }, [toast])
  const go = useCallback((next: Step) => {
    if (next === 'catalog') submitLock.current = false
    if (next === 'catalog' && new URLSearchParams(location.search).has('order')) {
      const params = new URLSearchParams(location.search)
      params.delete('order')
      history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''))
    }
    setStep(next); setToast(''); window.scrollTo({ top: 0, behavior: 'instant' })
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }, [])
  function configure(asset: FurnitureAsset, item: CartItem | null = null) {
    opener.current = document.activeElement as HTMLElement | null
    setSelected({ asset, item })
  }
  function closeConfig() {
    setSelected(null)
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }))
  }
  function save(configuration: ItemConfiguration) {
    const editing = selected?.item
    setCart((items) => editing ? items.map((item) => item.id === editing.id ? { ...item, configuration } : item) : [...items, { id: crypto.randomUUID(), configuration }])
    setToast(editing ? t('Изменения сохранены', 'Changes saved') : t('Мебель добавлена в заказ', 'Furniture added to your order'))
    closeConfig()
  }
  async function submit() {
    if (submitLock.current || preparingPhotos || embedded.enabled || live?.preview) return
    if(live&&!consented){setSubmitError(t('Подтвердите согласие на обработку заявки.', 'Please agree to share your details to send your request.'));return}
    submitLock.current = true; setSubmitting(true); setSubmitError('')
    try {
      if(live){
        const result=await live.submit(availableCart, {...customer, phone: '+' + normalizePhone(customer.phone)})
        setReceipt(result);setCart([]);setCustomer(emptyCustomer());go('success');return
      }
      const created = submitDemoOrder({ ...customer, name: customer.name.trim(), address: customer.address.trim(), comment: customer.comment.trim() }, cart, t)
      setOrder(created); setCart([])
      const params = new URLSearchParams(embedded.enabled ? 'embed=marketing' : '')
      params.set('order', created.id)
      history.replaceState(null, '', `${location.pathname}?${params}`)
      go('success')
    } catch (error) { submitLock.current = false;setConsented(false); setSubmitError(live ? publicError(error, t, t('Не удалось сохранить заявку. Попробуйте ещё раз.', 'Your request could not be sent. Try again.')) : error instanceof Error ? error.message : t('Не удалось сохранить демо-заявку.', 'Your demo request could not be saved.')) }
    finally { setSubmitting(false) }
  }
  function returnToServices() {
    if(live){live.restart();return}
    submitLock.current = false
    setOrder(null); setCustomer(emptyCustomer()); setSubmitError('')
    history.replaceState(null, '', location.pathname + (embedded.enabled ? '?embed=marketing' : '')); go('catalog')
  }
  const stickyVisible = cart.length > 0 && ['catalog', 'cart', 'contact'].includes(step)
  return {
    company, categories:groups, live:!!live,preview:live?.preview??false,receipt,consented,setConsented,itemsLabel, embedded, assets, loading, loadError, setAttempt, order, setOrder, step, go, cart:availableCart, setCart,
    selected, configure, closeConfig, save, category, setCategory, query, setQuery, filtered,
    customer, setCustomer, submit, submitError, setSubmitError, submitting, preparingPhotos,
    setPreparingPhotos, toast, setToast, heading, recent, total, quantity, returnToServices, stickyVisible,
  }
}

export type BookingFlow = ReturnType<typeof useBookingFlow>

export default function BookingApp({live}:{live?:LiveData}={}) {
  const { t } = useLocale()
  const flow = useBookingFlow(live)
  const store = live ?? {company:flow.company, timeZone:'Asia/Almaty', pricing:DEMO_PRICING, preview:false, live:false}
  return <StoreContext.Provider value={store}>
    <Suspense fallback={<p role="status" style={{ padding: 24 }}>{t('Открываем витрину…', 'Opening storefront…')}</p>}>
      {flow.embedded.enabled ? <EmbeddedBooking flow={flow} /> : <CustomerStorefront flow={flow} />}
    </Suspense>
  </StoreContext.Provider>
}

function EmbeddedBooking({ flow }: { flow: BookingFlow }) {
  const { t, money, language } = useLocale()
  const {
    categories, itemsLabel, company,
    embedded, assets, loading, loadError, setAttempt, order, setOrder, step, go, cart, setCart,
    selected, configure, closeConfig, save, category, setCategory, query, setQuery, filtered,
    customer, setCustomer, submit, submitError, setSubmitError, submitting, preparingPhotos,
    setPreparingPhotos, toast, setToast, heading, recent, total, quantity, returnToServices, stickyVisible,
  } = flow
  return <div className={`booking-app ${stickyVisible ? 'has-sticky' : ''}`}>
    <div inert={selected !== null}>
      <header className="booking-header storefront-header"><div className="booking-wide booking-header-inner"><a href="/chistodom" className="storefront-platform" onClick={(event) => { event.preventDefault(); go('catalog') }} aria-label={t(`EndQuote — к услугам ${company.name}`, `EndQuote — ${company.name} services`)}>EndQuote<span>{t('услуги рядом', 'local services')}</span></a><div className="storefront-header-actions"><span className="booking-demo-pill"><span />{t('Демо-витрина', 'Demo storefront')}</span><button className="storefront-basket-button" aria-label={t('Открыть корзину', 'Open basket')} onClick={() => go('cart')}><ShoppingBag size={18} />{quantity > 0 && <span>{quantity}</span>}</button></div></div></header>
      <main className={`booking-main ${step === 'catalog' ? 'is-catalog' : ''}`}>
        {step !== 'catalog' && step !== 'success' && <div className="booking-top-navigation"><button className="booking-back" onClick={() => go(step === 'contact' ? 'cart' : 'catalog')}><ArrowLeft size={17} />{step === 'contact' ? t('К заказу', 'Back to order') : t('К услугам', 'Back to services')}</button><span className="storefront-checkout-label">{t('Услуги', 'Services')}<ChevronRight size={12} />{step === 'contact' ? t('Контакты', 'Contact details') : t('Ваш заказ', 'Your order')}</span></div>}
        {step === 'catalog' && <BusinessProfile business={company} />}

        {step === 'catalog' && <section className="booking-catalog">
          <div className="booking-page-heading"><h2 ref={heading} tabIndex={-1}>{t('Услуги и цены', 'Services and prices')}<span className="booking-title-count">{assets.length || '—'}</span></h2><p>{t('Выберите мебель и настройте чистку под себя.', 'Choose your furniture and customise the cleaning.')}</p></div>
          <div className="booking-catalog-toolbar"><div className="booking-categories" role="group" aria-label={t('Категории мебели', 'Furniture categories')}>{categories.map((filter) => <button key={filter.id} aria-pressed={category === filter.id} className={category === filter.id ? 'active' : ''} onClick={() => setCategory(filter.id)}>{filter.name}</button>)}</div><label className="booking-search"><Search size={17} /><input type="search" aria-label={t('Найти мебель', 'Search furniture')} placeholder={t('Например, диван', 'For example, sofa')} value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button aria-label={t('Очистить поиск', 'Clear search')} onClick={() => setQuery('')}><X size={15} /></button>}</label></div>
          {loading ? <div className="booking-catalog-grid" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <div className="booking-catalog-skeleton animate-pulse" key={index} />)}</div> : loadError ? <div className="booking-empty" role="alert"><Info size={27} /><h2>{t('Не удалось открыть каталог', 'Couldn’t open the catalogue')}</h2><p>{loadError}</p><button className="booking-secondary" onClick={() => setAttempt((value) => value + 1)}>{t('Попробовать снова', 'Try again')}</button></div> : filtered.length ? <div className="booking-catalog-grid">{filtered.map((asset) => {
            const inCart = cart.filter((item) => item.configuration.modelId === asset.id).reduce((sum, item) => sum + item.configuration.quantity, 0)
            return <button className="booking-furniture-card" key={asset.id} data-testid={`booking-card-${asset.id}`} onClick={() => configure(asset)} aria-label={t(`Настроить ${asset.name}`, `Customise ${asset.name}`)}><div className="booking-card-picture"><img src={asset.preview} alt={asset.name} width="512" height="512" loading="lazy" decoding="async" draggable="false" /><span className="booking-card-3d"><Box size={11} />3D</span>{inCart > 0 && <span className="booking-card-count"><Check size={11} />{t(`${inCart} в заказе`, `${inCart} in order`)}</span>}</div><div className="booking-card-details"><h2>{asset.name}</h2><div><span>{t('от', 'from')} <strong>{money(DEMO_PRICING.basePrices[asset.id], 'KZT')}</strong></span><span className="booking-card-add"><Plus size={19} /></span></div></div></button>
          })}</div> : <div className="booking-empty"><Search size={27} /><h2>{t('Такой мебели пока не нашлось', 'No furniture found')}</h2><p>{t('Попробуйте другое название или категорию.', 'Try a different name or category.')}</p><button className="booking-secondary" onClick={() => { setCategory('all'); setQuery('') }}>{t('Показать всю мебель', 'Show all furniture')}</button></div>}
          <p className="booking-catalog-note"><ShieldCheck size={15} />{t('Можно просто посмотреть цены — оформлять заказ необязательно.', 'You can explore prices without placing an order.')}</p>
          {recent && <button className="booking-recent storefront-recent-order" onClick={() => { setOrder(recent); history.replaceState(null, '', `${location.pathname}?order=${recent.id}`); go('success') }}><CheckCheck size={17} /><span>{t('Ваша демо-заявка', 'Your demo request')} {recent.number}<small>{money(recent.total, 'KZT')} · {t('Сохранена в этом браузере', 'Saved in this browser')}</small></span><ChevronRight size={17} /></button>}
        </section>}

        {step === 'cart' && <section className="booking-checkout-section"><div className="booking-page-heading"><span className="booking-eyebrow">{t('Всё в одном месте', 'Order summary')}</span><h1 ref={heading} tabIndex={-1}>{t('Ваш заказ', 'Your order')}<span className="booking-title-count">{quantity}</span></h1><p>{t('Проверьте детали — ничего не забыли?', 'Review the details before continuing.')}</p></div>{cart.length ? <><OrderItems items={cart} assets={assets} onEdit={configure} onRemove={(item) => { setCart((items) => items.filter((value) => value.id !== item.id)); setToast(t('Предмет удалён из заказа', 'Item removed from your order')) }} /><button className="booking-add-more" onClick={() => go('catalog')}><Plus size={18} />{t('Добавить ещё мебель', 'Add more furniture')}</button><div className="booking-total-card"><div><span>{t('Предварительная стоимость', 'Estimated total')}</span><strong data-testid="cart-total">{money(total, 'KZT')}</strong></div><p>{t('Точная цена зависит от состояния и материала мебели. Её нужно согласовать с исполнителем до начала работ.', 'The final price depends on the condition and material. The cleaner will confirm it with you before starting.')}</p></div></> : <div className="booking-empty"><ShoppingBag size={32} /><h2>{t('Здесь пока пусто', 'Your basket is empty')}</h2><p>{t('Добавьте мебель, которую хотите почистить.', 'Add the furniture you would like cleaned.')}</p><button className="booking-primary" onClick={() => go('catalog')}>{t('Выбрать мебель', 'Choose furniture')}<ArrowRight size={17} /></button></div>}</section>}

        {step === 'contact' && <section className="booking-checkout-section"><div className="booking-page-heading"><span className="booking-eyebrow">{t('Последний шаг', 'Final step')}</span><h1 ref={heading} tabIndex={-1}>{t('Куда приедем?', 'Where should we come?')}</h1><p>{t('Оставьте контакты и удобную дату.', 'Enter your contact details and preferred date.')}<br />{t('Сейчас это демо: данные останутся в вашем браузере.', 'This is a demo. Your details stay in this browser.')}</p></div><ContactForm customer={customer} onChange={(value) => { setCustomer(value); setSubmitError('') }} onSubmit={submit} submitError={submitError} onPreparing={setPreparingPhotos} /><p className="booking-contact-summary"><ShoppingBag size={15} />{itemsLabel(quantity)} · {money(total, 'KZT')}<button onClick={() => go('cart')}>{t('Изменить', 'Edit')}</button></p></section>}

        {step === 'success' && order && <section className="booking-success"><div className="booking-success-mark"><Check size={35} strokeWidth={1.8} /><span><Sparkles size={14} /></span></div><span className="booking-eyebrow">{t('Всё получилось', 'All done')}</span><h1 ref={heading} tabIndex={-1}>{t('Заявка сохранена', 'Request saved')}</h1><p className="booking-success-intro">{t(`Спасибо, ${order.customer.name}! Ваши пожелания собраны в одной демо-заявке.`, `Thank you, ${order.customer.name}! Your preferences have been saved in this demo request.`)}</p><span className="booking-order-number">{order.number}</span><div className="booking-demo-notice"><Info size={18} /><span>{t(`Это демонстрация. Заявка сохранена только в этом браузере и не отправлена в «${company.name}».`, `This demo request is stored only in your browser. ${company.name} hasn’t received it.`)}</span></div><div className="booking-success-details"><h2>{t('Детали заявки', 'Request details')}</h2><div><Home size={17} /><span>{order.customer.address}</span></div><div><CalendarDays size={17} /><span>{new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date(order.customer.preferredDate + 'T12:00:00'))}<small>{t('Желаемая дата', 'Preferred date')}</small></span></div><div><CheckCheck size={17} /><span>{order.customer.name} · {order.customer.phone}</span></div>{order.customer.comment && <p>{order.customer.comment}</p>}{order.customer.photos.length > 0 && <div className="booking-success-photos">{order.customer.photos.map((photo) => <img key={photo.id} src={photo.dataUrl} alt={photo.name} />)}</div>}</div><OrderItems items={order.items} assets={assets} /><div className="booking-success-total"><span>{t('Предварительная стоимость', 'Estimated total')}</span><strong>{money(order.total, 'KZT')}</strong></div><p className="booking-saved-note"><ShieldCheck size={15} />{t('Заявка доступна после обновления страницы в этом браузере.', 'Your request will still be here when you refresh this page.')}</p><button className="booking-primary" onClick={returnToServices}>{t('Вернуться к услугам', 'Back to services')}<ArrowRight size={18} /></button></section>}
      </main>
      <footer className="booking-site-footer"><span>{t('С заботой о вашем доме ', 'Caring for your home')}<Leaf size={12} /></span><span>{t('Работает на', 'Powered by')} <strong>EndQuote</strong></span></footer>
      {stickyVisible && <div className="booking-sticky"><div><span>{quantity ? itemsLabel(quantity) : t('Выберите мебель', 'Choose furniture')}</span><strong>{money(total, 'KZT')}</strong><small>{t('Предварительно', 'Estimate')}</small></div>{step === 'contact' ? <button key="submit-request" className="booking-primary" type="submit" form="booking-contact" disabled={submitting || preparingPhotos || !cart.length}>{submitting ? t('Сохраняем…', 'Saving…') : t('Отправить демо-заявку', 'Submit demo request')}{submitting ? <LoaderCircle size={17} className="animate-spin" /> : <ArrowRight size={17} />}</button> : <button key="navigate-checkout" type="button" className="booking-primary" disabled={!cart.length} onClick={(event) => { event.preventDefault(); go(step === 'catalog' ? 'cart' : 'contact') }}>{step === 'catalog' ? t('Перейти к заказу', 'Review order') : t('Перейти к контактам', 'Continue to contact details')}<ArrowRight size={17} /></button>}</div>}
      {toast && <div className="booking-toast" role="status"><Check size={16} />{toast}</div>}
    </div>
    {selected && <Configurator key={selected.item?.id ?? selected.asset.id} asset={selected.asset} initial={selected.item?.configuration ?? null} startAtOptions={embedded.enabled && embedded.stage === 'price'} onSave={save} onClose={closeConfig} />}
  </div>
}
