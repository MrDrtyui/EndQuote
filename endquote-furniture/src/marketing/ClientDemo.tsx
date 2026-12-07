import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, BatteryFull, Box, Check, ClipboardList, Fingerprint, Play, Rotate3d, Settings2, Signal, Wifi } from 'lucide-react'
import { useLocale } from '../i18n/LocaleContext'
import { MARKETING } from './content'
import { SectionLabel } from './ui'

type Stage = 'catalog' | 'model' | 'price' | 'request'

export default function ClientDemo() {
  const { t } = useLocale()
  const stages = [
    { id: 'catalog', title: t('Выберите мебель', 'Choose your furniture'), text: t('Каталог с моделями и ценами — без анкеты и звонка.', 'Browse models and prices without calling or filling in a form.'), icon: Box },
    { id: 'model', title: t('Рассмотрите в 3D', 'Explore in 3D'), text: t('Поверните модель, чтобы сверить форму и размер.', 'Rotate the model to check its shape and size.'), icon: Rotate3d },
    { id: 'price', title: t('Узнайте стоимость', 'See the price'), text: t('Меняйте ткань, количество и услуги. Цена обновится сразу.', 'Change the fabric, quantity and extras to update the quote instantly.'), icon: Settings2 },
    { id: 'request', title: t('Соберите заявку', 'Make a booking request'), text: t('Предметы, контакты, адрес и дата — в одном заказе.', 'Send your items, contact details, address and preferred date in one request.'), icon: ClipboardList },
  ] as const
  const [stage, setStage] = useState<Stage | null>(null)
  const device = useRef<HTMLDivElement>(null)
  const [launch, setLaunch] = useState(0)
  useEffect(() => {
    if (launch && matchMedia('(max-width: 760px)').matches) {
      device.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    }
  }, [launch])
  function start(next: Stage) { setStage(next); setLaunch(n => n + 1) }
  return <section className="eq-demo-section eq-section" id="features" aria-labelledby="eq-demo-title">
    <div className="eq-container eq-demo-layout">
      <div className="eq-demo-copy">
        <SectionLabel index="02">{t('Продукт в действии', 'EndQuote in action')}</SectionLabel>
        <h2 id="eq-demo-title">{t('Посмотрите ', 'See it through ')}<br />{t('глазами клиента.', 'your customer’s eyes.')}</h2>
        <p className="eq-section-intro">{t('От «сколько стоит?» до готовой заявки. Пройдите весь путь на примере химчистки «ЧистоДом».', 'From getting a quote to requesting a booking, try it yourself with the ChistoDom upholstery cleaning demo.')}</p>
        <div className="eq-stage-list" role="group" aria-label={t('Этапы интерактивного демо', 'Interactive demo stages')}>{stages.map((item, i) =>
          <button type="button" key={item.id} aria-pressed={stage === item.id} onClick={() => start(item.id)}>
            <span className="eq-stage-icon"><item.icon size={19} strokeWidth={1.5} /></span>
            <span><strong>{item.title}</strong><small>{item.text}</small></span>
            <span className="eq-stage-num">{stage === item.id ? <Check size={14} /> : `0${i + 1}`}</span>
          </button>
        )}</div>
        {stage
          ? <a className="eq-button eq-primary" href={MARKETING.demo}>{t('Продолжить в полном демо', 'Open the full demo')}<ArrowUpRight size={16} /></a>
          : <button type="button" className="eq-button eq-primary" onClick={() => start('model')}>{t('Попробовать 3D-расчёт', 'Try a 3D quote')}<ArrowRight size={16} /></button>}
        <p className="eq-disclaimer"><Fingerprint size={15} />{t('Демо-заявка останется только в вашем браузере.', 'Your demo request stays in your browser.')}</p>
      </div>
      <div className={`eq-demo-board ${stage ? 'is-running' : ''}`} ref={device}>
        <div className="eq-board-header"><span>{t('МОБИЛЬНАЯ ВИТРИНА', 'MOBILE STOREFRONT')}</span><span><i className="eq-status-dot" />{stage ? 'LIVE' : t('ДЕМО', 'DEMO')}</span></div>
        <div className={`eq-phone ${stage ? 'is-running' : ''}`}>
          <div className="eq-phone-system" aria-hidden="true"><span>9:41</span><i /><span><Signal size={11} /><Wifi size={10} /><BatteryFull size={13} /></span></div>
          <div className="eq-phone-screen">{stage
            ? <iframe key={launch} src={`${MARKETING.demo}?embed=marketing&stage=${stage}`} title={`${t('Работающая витрина ЧистоДом', 'ChistoDom live storefront')} — ${stages.find(item => item.id === stage)?.title}`} />
            : <img loading="lazy" src="/marketing/configurator.webp" width="780" height="1688" alt={t('Демо ЧистоДом: двухместный диван, выбор материала и предварительная стоимость чистки', 'ChistoDom demo showing a two-seater sofa, fabric options and an estimated cleaning price')} />}</div>
          <div className="eq-phone-home" aria-hidden="true"><i /></div>
        </div>
        <div className="eq-board-footer">{stage
          ? <span><i className="eq-status-dot" />{t('Можно вращать, выбирать и считать', 'Rotate, customise and get a quote')}</span>
          : <button onClick={() => start('model')}><Play size={12} fill="currentColor" />{t('Запустить демо', 'Start demo')}</button>}
          <span className="eq-board-code">EQ — 01</span>
        </div>
      </div>
    </div>
  </section>
}
