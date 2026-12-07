import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Box, Check, ChevronDown, Hand, Image as Picture, Minus, Plus, ReceiptText, RotateCcw, Ruler, X } from 'lucide-react'
import type { FurnitureAsset } from '../../types'
import type { ItemConfiguration } from '../domain'
import { calculateItemPrice, defaultConfiguration, localizedPricingOptions } from '../pricing'
import { dimensions } from './FurnitureCatalog'
import {useStore} from '../live/LiveStore'

const Viewer = lazy(() => import('../../components/FurnitureViewer'))

function Fold({ number, title, summary, open, toggle, children }: {
  number: string; title: string; summary: string; open: boolean; toggle: () => void; children: ReactNode
}) {
  const id = useId()
  return <section className="sf-fold">
    <h3><button type="button" aria-expanded={open} aria-controls={id} onClick={toggle}>
      <span className="sf-fold-number">{number}</span><span>{title}<small>{summary}</small></span><ChevronDown size={17} />
    </button></h3>
    <div id={id} hidden={!open} className="sf-fold-panel">{children}</div>
  </section>
}

export default function CleaningStudio({ asset, initial, onClose, onSave }: {
  asset: FurnitureAsset; initial: ItemConfiguration | null; onClose: () => void; onSave: (configuration: ItemConfiguration) => void
}) {
  const [config, setConfig] = useState(() => initial ? structuredClone(initial) : defaultConfiguration(asset.id))
  const [view, setView] = useState<'3d' | 'photo'>('3d')
  const [ready, setReady] = useState(false)
  const [reset, setReset] = useState(0)
  const [sizeOpen, setSizeOpen] = useState(false)
  const [receipt, setReceipt] = useState(false)
  const [notes, setNotes] = useState(Boolean(config.notes))
  const [sections, setSections] = useState({ fabric: true, soil: true, extras: true })
  const dialog = useRef<HTMLDialogElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const receiptButton = useRef<HTMLButtonElement>(null)
  const receiptClose = useRef<HTMLButtonElement>(null)
  const { pricing, formatMoney, t } = useStore()
  const { upholstery, contamination, extras } = localizedPricingOptions(t)
  const price = calculateItemPrice(config,pricing)
  const set = (value: Partial<ItemConfiguration>) => setConfig(c => ({ ...c, ...value }))
  const toggle = (key: keyof typeof sections) => setSections(previous => ({ ...previous, [key]: !previous[key] }))
  const scrollToOptions = () => {
    const el = pane.current
    if (el) { el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); el.focus({ preventScroll: true }) }
  }
  function hideReceipt() {
    setReceipt(false)
    requestAnimationFrame(() => receiptButton.current?.focus({ preventScroll: true }))
  }
  useEffect(() => {
    const el = dialog.current
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el?.showModal()
    return () => { el?.close(); document.body.style.overflow = overflow }
  }, [])
  useEffect(() => { if (receipt) receiptClose.current?.focus({ preventScroll: true }) }, [receipt])

  return <dialog ref={dialog} className="sf-studio" aria-labelledby="sf-studio-title" onCancel={event => {
    event.preventDefault()
    if (receipt) hideReceipt(); else onClose()
  }} onClick={event => {
    if (event.target !== event.currentTarget) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
  }}>
    <header className="sf-studio-header">
      <button className="sf-icon" aria-label={t('Закрыть настройку', 'Close cleaning options')} onClick={onClose}><ArrowLeft size={19} /></button>
      <div><span className="sf-micro">{t('Настройка чистки', 'Cleaning options')}</span><h2 id="sf-studio-title">{asset.name}</h2></div>
      <span className="sf-studio-unit">{t('за предмет', 'per item')}<br /><b>{t('от ', 'from ')}{formatMoney(price.base)}</b></span>
    </header>
    <div className="sf-studio-scroll">
      <div className="sf-gallery">
        <div className="sf-gallery-stage">
          {view === '3d' ? <Suspense fallback={<div className="sf-photo"><img src={asset.preview} alt={asset.name} /><span role="status">{t('Открываем модель…', 'Opening model…')}</span></div>}>
            <Viewer asset={asset} resetToken={reset} onReady={setReady} />
          </Suspense> : <div className="sf-photo"><img src={asset.preview} width="512" height="512" alt={t(`${asset.name}, студийный вид`, `${asset.name}, studio photo`)} /></div>}
          <div className="sf-view-switch" role="group" aria-label={t('Вид мебели', 'Furniture view')}>
            <button aria-pressed={view === '3d'} onClick={() => setView('3d')}><Box size={14} />3D</button>
            <button aria-pressed={view === 'photo'} onClick={() => { setView('photo'); setReady(false) }}><Picture size={14} />{t('Фото', 'Photo')}</button>
          </div>
          <div className="sf-gallery-bottom">
            <button className="sf-size-button" aria-label={t('Размеры модели', 'Model dimensions')} aria-expanded={sizeOpen} aria-controls="sf-model-size" onClick={() => setSizeOpen(!sizeOpen)}><Ruler size={16} />{t('Размеры', 'Dimensions')}</button>
            {ready && view === '3d' && <button className="sf-icon sf-reset" aria-label={t('Сбросить вид', 'Reset view')} onClick={() => setReset(token => token + 1)}><RotateCcw size={16} /></button>}
          </div>
          {sizeOpen && <div id="sf-model-size" className="sf-size-label"><b>{dimensions(asset)}{t(' см', ' cm')}</b><span>{t('Ширина × глубина × высота', 'Width × depth × height')}</span></div>}
        </div>
        <div className="sf-gallery-caption">
          <span>{view === 'photo' ? <><Picture size={15} />{t('Фотография модели', 'Model photo')}</> : ready && <><Hand size={15} />{t('Потяните, чтобы повернуть', 'Drag to rotate')}</>}</span>
          <button className="sf-jump-params" onClick={scrollToOptions}>{t('Параметры', 'Options')}<ChevronDown size={13} /></button>
        </div>
      </div>
      <div ref={pane} tabIndex={-1} className="sf-studio-options" aria-label={t('Параметры чистки', 'Cleaning options')}>
        <p className="sf-kicker">{t('Ваши параметры', 'Your options')}</p>
        <div className="sf-quantity"><div><h3>{t('Количество', 'Quantity')}</h3><small>{t('Одинаковых предметов', 'Identical items')}</small></div>
          <div className="sf-stepper"><button aria-label={t('Уменьшить количество', 'Decrease quantity')} disabled={config.quantity <= 1} onClick={() => set({ quantity: config.quantity - 1 })}><Minus size={16} /></button><output aria-label={t('Количество предметов', 'Item quantity')}>{config.quantity}</output><button aria-label={t('Увеличить количество', 'Increase quantity')} disabled={config.quantity >= 20} onClick={() => set({ quantity: config.quantity + 1 })}><Plus size={16} /></button></div>
        </div>
        <Fold number="01" title={asset.category === 'mattress' ? t('Материал поверхности', 'Surface material') : t('Материал обивки', 'Upholstery material')} summary={upholstery.find(option => option.value === config.upholstery)!.label} open={sections.fabric} toggle={() => toggle('fabric')}>
          <fieldset className="sf-fabrics"><legend className="sf-sr">{t('Выбор материала', 'Choose a material')}</legend>
            {upholstery.map(option => {
              const surcharge = calculateItemPrice({ ...config, upholstery: option.value },pricing).upholsterySurcharge
              return <label key={option.value} className="sf-fabric">
                <input type="radio" name="shop-fabric" value={option.value} checked={config.upholstery === option.value} onChange={() => set({ upholstery: option.value })} />
                <i aria-hidden="true" className={`sf-swatch swatch-${option.value}`} />
                <span><strong>{option.label}</strong><small>{option.description}</small></span>
                <b>{surcharge ? `+${formatMoney(surcharge)}` : t('Включено', 'Included')}</b><i className="sf-radio" />
              </label>
            })}
          </fieldset>
        </Fold>
        <Fold number="02" title={t('Загрязнения', 'Soiling')} summary={contamination.find(option => option.value === config.contamination)!.description} open={sections.soil} toggle={() => toggle('soil')}>
          <fieldset className="sf-soil"><legend className="sf-sr">{t('Степень загрязнения', 'Level of soiling')}</legend>{contamination.map((option, index) => {
            const extra = calculateItemPrice({ ...config, contamination: option.value },pricing).contaminationSurcharge
            return <label key={option.value}><input type="radio" name="shop-soil" value={option.value} checked={config.contamination === option.value} onChange={() => set({ contamination: option.value })} />
              <i aria-hidden="true">{[0, 1, 2].map(n => <b key={n} data-on={n <= index} />)}</i><strong>{option.label}</strong><small>{extra ? `+${formatMoney(extra)}` : t('Без доплаты', 'No extra charge')}</small>
            </label>
          })}</fieldset>
        </Fold>
        <Fold number="03" title={t('Дополнительные услуги', 'Extra services')} summary={config.extras.length ? t(`Выбрано: ${config.extras.length}`, `Selected: ${config.extras.length}`) : t('По желанию', 'Optional')} open={sections.extras} toggle={() => toggle('extras')}>
          <div className="sf-extras">{extras.map(option => {
            const checked = config.extras.includes(option.value)
            const unitExtra = calculateItemPrice({ ...config, extras: [option.value] },pricing).extrasTotal
            return <label key={option.value}><input type="checkbox" checked={checked} onChange={() => set({ extras: checked ? config.extras.filter(v => v !== option.value) : [...config.extras, option.value] })} />
              <i className="sf-check">{checked && <Check size={13} />}</i><span><strong>{option.label}</strong><small>{option.description}</small></span><b>+{formatMoney(unitExtra)}</b></label>
          })}</div>
        </Fold>
        <div className="sf-item-notes"><button type="button" aria-expanded={notes} aria-controls="sf-item-note" onClick={() => setNotes(!notes)}>{notes ? <Minus size={15} /> : <Plus size={15} />}{t('Примечание к этому предмету', 'Note about this item')}</button>
          {notes && <textarea id="sf-item-note" aria-label={t('Примечание к мебели', 'Furniture note')} value={config.notes} onChange={e => set({ notes: e.target.value })} maxLength={500} rows={3} placeholder={t('Например, пятно на левом подлокотнике', 'For example, a stain on the left armrest')} />}</div>
      </div>
    </div>
    {receipt && <section id="sf-calculation" className="sf-calculation" aria-label={t('Состав расчёта', 'Price breakdown')}>
      <div><h3><ReceiptText size={17} />{t('Состав расчёта', 'Price breakdown')}</h3><button ref={receiptClose} className="sf-icon" aria-label={t('Скрыть состав расчёта', 'Hide price breakdown')} onClick={hideReceipt}><X size={16} /></button></div>
      <dl>{([[t('Базовая чистка', 'Base cleaning'), price.base], [t('Материал', 'Material'), price.upholsterySurcharge], [t('Загрязнения', 'Soiling'), price.contaminationSurcharge], [t('Дополнения', 'Extras'), price.extrasTotal]] as const).filter(([, amount]) => amount > 0).map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{formatMoney(amount)}</dd></div>)}
        <div className="sf-receipt-total"><dt>{config.quantity}{t(' шт. × ', ' × ')}{formatMoney(price.unitPrice)}</dt><dd>{formatMoney(price.total)}</dd></div></dl>
      <p>{t('Расчёт предварительный. Мастер уточнит стоимость после осмотра мебели.', 'This is an estimate. Your cleaner will confirm the price after inspecting the furniture.')}</p>
    </section>}
    <footer className="sf-studio-footer">
      <button className="sf-total-button" ref={receiptButton} aria-label={`${receipt ? t('Свернуть состав расчёта', 'Hide price breakdown') : t('Показать состав расчёта', 'Show price breakdown')}: ${formatMoney(price.total)}`} aria-expanded={receipt} aria-controls={receipt ? 'sf-calculation' : undefined} onClick={() => setReceipt(!receipt)}><span>{t('Предварительно', 'Estimate')}<ChevronDown size={12} /></span><strong data-testid="config-total" aria-live="polite">{formatMoney(price.total)}</strong></button>
      <button className="sf-action sf-primary" onClick={() => onSave(config)}>{initial ? t('Сохранить изменения', 'Save changes') : t('Добавить в заказ', 'Add to order')}<ArrowRight size={17} /></button>
    </footer>
  </dialog>
}
