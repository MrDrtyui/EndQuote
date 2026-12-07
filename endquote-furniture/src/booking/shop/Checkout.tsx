import { ArrowLeft, ArrowRight, Check, ClipboardList, Info, Pencil, Plus, ShoppingBag } from 'lucide-react'
import type { BookingFlow } from '../BookingApp'
import { calculateItemPrice } from '../pricing'
import {useStore} from '../live/LiveStore'
import ContactForm from '../ContactForm'
import OrderLines from './OrderLines'

function PriceSummary({ flow }: { flow: BookingFlow }) {
  const { pricing, formatMoney, t } = useStore()
  return <aside className="sf-summary"><span className="sf-kicker"><ClipboardList size={14} />{t('Сводка заказа', 'Order summary')}</span>
    <dl>{flow.cart.map(item => {
      const a = flow.assets.find(asset => asset.id === item.configuration.modelId)
      return <div key={item.id}><dt>{a?.name ?? t('Мебель', 'Furniture')} <span>× {item.configuration.quantity}</span></dt><dd>{formatMoney(calculateItemPrice(item.configuration,pricing).total)}</dd></div>
    })}</dl>
    <div className="sf-summary-total"><span>{t('Предварительно', 'Estimate')}</span><strong data-testid="cart-total" aria-live="polite">{formatMoney(flow.total)}</strong></div>
    <p><Info size={14} />{t('Точную стоимость мастер согласует с вами до начала работ.', 'Your cleaner will confirm the final price before starting.')}</p>
    {flow.step === 'contact' && <button className="sf-text-button" onClick={() => flow.go('cart')}><Pencil size={13} />{t('Изменить заказ', 'Edit order')}</button>}
  </aside>
}

export default function Checkout({ flow }: { flow: BookingFlow }) {
  const contacts = flow.step === 'contact'
  const { company, t } = useStore()
  return <section className="sf-checkout">
    <div className="sf-checkout-nav"><button className="sf-back" onClick={() => flow.go(contacts ? 'cart' : 'catalog')}><ArrowLeft size={15} />{contacts ? t('К заказу', 'Back to order') : t('К услугам', 'Back to services')}</button>
      <ol aria-label={t('Этапы оформления', 'Booking steps')}><li><Check size={12} />{t('Каталог', 'Catalogue')}</li><li aria-current={!contacts ? 'step' : undefined}>{contacts ? <Check size={12} /> : <i />}{t('Заказ', 'Order')}</li><li aria-current={contacts ? 'step' : undefined}><i />{t('Контакты', 'Contact details')}</li></ol></div>
    <header className="sf-checkout-head"><span className="sf-kicker">{company.name} <b>/</b>{t(' Химчистка', ' Upholstery cleaning')}</span>
      <h1 ref={flow.heading} tabIndex={-1}>{contacts ? t('Куда приедем?', 'Where should we come?') : t('Ваш заказ', 'Your order')}</h1>
      <p>{contacts ? flow.live?t('Укажите контакты, адрес и желаемую дату.', 'Enter your contact details, address and preferred date.'):t('Укажите контакты, адрес и желаемую дату. Сейчас это демо: данные останутся в вашем браузере.', 'Enter your contact details, address and preferred date. This demo keeps your details in this browser.') : t('Проверьте мебель и параметры чистки. Количество можно изменить прямо здесь.', 'Check your items and cleaning options. You can change the quantities here.')}</p>
    </header>
    {flow.cart.length > 0 ? <div className="sf-checkout-layout">
      <div className="sf-checkout-main">{contacts
        ? <ContactForm live={flow.live} consent={flow.consented} onConsent={flow.setConsented} customer={flow.customer} onChange={value => { flow.setCustomer(value); flow.setSubmitError('') }} onSubmit={flow.submit} submitError={flow.submitError} onPreparing={flow.setPreparingPhotos} shop />
        : <><OrderLines items={flow.cart} assets={flow.assets} edit={flow.configure}
          remove={item => { flow.setCart(list => list.filter(i => i.id !== item.id)); flow.setToast(t('Предмет удалён из заказа', 'Item removed from your order')) }}
          quantity={(item, next) => flow.setCart(list => list.map(i => i.id === item.id ? { ...i, configuration: { ...i.configuration, quantity: next } } : i))} />
          <button className="sf-more" onClick={() => flow.go('catalog')}><Plus size={17} />{t('Добавить ещё мебель', 'Add more furniture')}</button></>}
      </div>
      <PriceSummary flow={flow} />
    </div> : <div className="sf-empty"><ShoppingBag size={30} /><h2>{t('Здесь пока пусто', 'Your basket is empty')}</h2><p>{t('Выберите предмет, чтобы рассчитать чистку и добавить его в заказ.', 'Choose an item to see a cleaning estimate and add it to your order.')}</p><button className="sf-action sf-primary" onClick={() => flow.go('catalog')}>{t('Выбрать мебель', 'Choose furniture')}<ArrowRight size={16} /></button></div>}
  </section>
}
