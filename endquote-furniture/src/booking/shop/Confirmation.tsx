import { ArrowRight, CalendarDays, CheckCheck, Home, Info, Phone } from 'lucide-react'
import type { BookingFlow } from '../BookingApp'
import {useStore} from '../live/LiveStore'
import OrderLines from './OrderLines'

export default function Confirmation({ flow }: { flow: BookingFlow }) {
  const order = flow.order
  const { company, language, formatMoney, t } = useStore()
  if(flow.live&&flow.receipt)return <section className="sf-confirm"><h1>{t('Заявка отправлена', 'Request sent')}</h1><p>{company.name}{t(' получила заявку. Дату и время нужно согласовать отдельно.', ' has received your request and will confirm the date and time separately.')}</p><p>{t('Предварительная стоимость: ', 'Estimated cost: ')}{formatMoney(flow.receipt.total, flow.receipt.currency)}</p><button onClick={flow.returnToServices}>{t('Вернуться к услугам', 'Back to services')}</button></section>
  if (!order) return null
  const customer = order.customer
  const date = new Intl.DateTimeFormat(language === 'ru' ? 'ru' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(customer.preferredDate + 'T12:00:00'))
  return <section className="sf-confirm">
    <header><span className="sf-success-icon"><CheckCheck size={27} /></span><p className="sf-kicker">{t('Демо · ', 'Demo · ')}{company.name}</p><h1 ref={flow.heading} tabIndex={-1}>{t('Заявка сохранена', 'Request saved')}</h1>
      <p>{t('Спасибо, ', 'Thank you, ')}{customer.name}{t('! Ниже все детали вашей заявки.', '! Your request details are below.')}</p><b className="sf-number">{order.number}</b></header>
    <p className="sf-local-note"><Info size={17} />{t('Это демонстрация. Заявка сохранена только в этом браузере и не отправлена в «ЧистоДом».', 'This demo request is saved in this browser only. ChistoDom has not received it.')}</p>
    <div className="sf-confirm-layout"><div className="sf-confirm-info"><h2>{t('Детали выезда', 'Visit details')}</h2>
      <dl>{[{ icon: Home, label: t('Адрес', 'Address'), value: customer.address }, { icon: CalendarDays, label: t('Желаемая дата', 'Preferred date'), value: date }, { icon: Phone, label: customer.name, value: customer.phone }].map(row => <div key={row.icon.displayName}><row.icon size={17} /><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
      {customer.comment && <p>{customer.comment}</p>}
      {customer.photos.length > 0 && <div className="sf-confirm-photos">{customer.photos.map(photo => <img key={photo.id} src={photo.dataUrl} alt={photo.name} />)}</div>}
    </div><div><h2>{t('Состав заявки', 'Items requested')}</h2><OrderLines items={order.items} assets={flow.assets} />
      <div className="sf-summary-total"><span>{t('Предварительно', 'Estimate')}</span><strong>{formatMoney(order.total, order.currency)}</strong></div></div></div>
    <button className="sf-action sf-primary" onClick={flow.returnToServices}>{t('Вернуться к услугам', 'Back to services')}<ArrowRight size={16} /></button>
  </section>
}
