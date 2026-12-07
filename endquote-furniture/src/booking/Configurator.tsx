import { useLocale } from '../i18n/LocaleContext'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Box, Check, ChevronDown, LoaderCircle, Minus, Plus, RotateCcw } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import type { FurnitureAsset } from '../types'
import type { ItemConfiguration } from './domain'
import { calculateItemPrice, defaultConfiguration, DEMO_PRICING, localizedPricingOptions } from './pricing'

const FurnitureViewer = lazy(() => import('../components/FurnitureViewer'))

export default function Configurator({ asset, initial, onSave, onClose, startAtOptions = false }: {
  asset: FurnitureAsset
  initial: ItemConfiguration | null
  onSave: (configuration: ItemConfiguration) => void
  onClose: () => void
  startAtOptions?: boolean
}) {
  const { t, money } = useLocale()
  const { upholstery, contamination, extras } = localizedPricingOptions(t)
  const [configuration, setConfiguration] = useState<ItemConfiguration>(() => initial ? structuredClone(initial) : defaultConfiguration(asset.id))
  const [ready, setReady] = useState(false)
  const [reset, setReset] = useState(0)
  const [notesOpen, setNotesOpen] = useState(Boolean(initial?.notes))
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const price = useMemo(() => calculateItemPrice(configuration), [configuration])
  const patch = (value: Partial<ItemConfiguration>) => setConfiguration((current) => ({ ...current, ...value }))
  useEffect(() => {
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus()
    return () => { document.body.style.overflow = old }
  }, [])
  useEffect(() => {
    if (startAtOptions) options.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [startAtOptions])

  function trap(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.preventDefault(); onClose() }
    if (event.key !== 'Tab') return
    const elements = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea,select,[tabindex="0"]') ?? [])
      .filter((element) => element.getClientRects().length)
    if (event.shiftKey && document.activeElement === elements[0]) { event.preventDefault(); elements.at(-1)?.focus() }
    if (!event.shiftKey && document.activeElement === elements.at(-1)) { event.preventDefault(); elements[0]?.focus() }
  }

  return <div className="booking-config-backdrop" onClick={(event) => { if (event.currentTarget === event.target) onClose() }}>
    <div className="booking-config" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="config-title" onKeyDown={trap}>
      <header className="booking-config-header"><button ref={closeButton} onClick={onClose} className="booking-icon-button" aria-label={t('Закрыть настройку', 'Close cleaning options')}><ArrowLeft size={21} /></button><div><span>{t('Настроить чистку', 'Customise cleaning')}</span><h2 id="config-title">{asset.name}</h2></div><span className="booking-3d-tag"><Box size={14} />3D</span></header>
      <div className="booking-config-scroll">
        <div className="booking-config-viewer">
          <Suspense fallback={<div className="booking-viewer-placeholder"><img src={asset.preview} alt={asset.name} /><span><LoaderCircle className="animate-spin" size={16} />{t('Открываем 3D-просмотр', 'Opening 3D view')}</span></div>}>
            <FurnitureViewer asset={asset} resetToken={reset} onReady={setReady} />
          </Suspense>
          {ready && <><span className="booking-viewer-instruction">{t('Поверните мебель пальцем', 'Drag to rotate')}</span><button className="booking-reset" aria-label={t('Сбросить вид', 'Reset view')} onClick={() => setReset((value) => value + 1)}><RotateCcw size={16} /></button></>}
        </div>
        <div className="booking-config-options" ref={options}>
          <div className="booking-quantity-row"><div><h3>{t('Количество', 'Quantity')}</h3><p>{t('Сколько таких предметов нужно почистить?', 'How many of these items need cleaning?')}</p></div><div className="booking-stepper"><button aria-label={t('Уменьшить количество', 'Decrease quantity')} disabled={configuration.quantity === 1} onClick={() => patch({ quantity: configuration.quantity - 1 })}><Minus size={17} /></button><output aria-label={t('Количество предметов', 'Number of items')}>{configuration.quantity}</output><button aria-label={t('Увеличить количество', 'Increase quantity')} disabled={configuration.quantity === 20} onClick={() => patch({ quantity: configuration.quantity + 1 })}><Plus size={17} /></button></div></div>
          <fieldset className="booking-option-group"><legend>{asset.category === 'mattress' ? t('Материал поверхности', 'Surface material') : t('Материал обивки', 'Upholstery material')}</legend><p>{t('Если не уверены, выберите обычную ткань.', 'If you’re unsure, choose standard fabric.')}</p><div className="booking-radio-list">{upholstery.map((option) => <label key={option.value} className={configuration.upholstery === option.value ? 'selected' : ''}><input type="radio" name="upholstery" value={option.value} checked={configuration.upholstery === option.value} onChange={() => patch({ upholstery: option.value })} /><span className="booking-radio-circle">{configuration.upholstery === option.value && <span />}</span><span><strong>{option.label}</strong><small>{option.description}</small></span><em>{DEMO_PRICING.upholstery[option.value] ? `+${Math.round(DEMO_PRICING.upholstery[option.value] * 100)}%` : t('Без доплаты', 'Included')}</em></label>)}</div></fieldset>
          <fieldset className="booking-option-group"><legend>{t('Загрязнения', 'Soiling')}</legend><div className="booking-contamination">{contamination.map((option) => <label key={option.value} className={configuration.contamination === option.value ? 'selected' : ''}><input type="radio" name="contamination" value={option.value} checked={configuration.contamination === option.value} onChange={() => patch({ contamination: option.value })} /><strong>{option.label}</strong><small>{option.description}</small>{DEMO_PRICING.contamination[option.value] > 0 && <em>+{DEMO_PRICING.contamination[option.value] * 100}%</em>}</label>)}</div></fieldset>
          <fieldset className="booking-option-group"><legend>{t('Добавим заботы?', 'Add extra services?')}</legend><p>{t('Дополнительные услуги — по желанию, за каждый предмет.', 'Optional services are priced per item.')}</p><div className="booking-extras">{extras.map((option) => <label key={option.value}><input type="checkbox" checked={configuration.extras.includes(option.value)} onChange={(event) => patch({ extras: event.target.checked ? [...configuration.extras, option.value] : configuration.extras.filter((extra) => extra !== option.value) })} /><span className="booking-checkbox">{configuration.extras.includes(option.value) && <Check size={14} strokeWidth={2.5} />}</span><span><strong>{option.label}</strong><small>{option.description}</small></span><em>+{money(DEMO_PRICING.extras[option.value], 'KZT')}</em></label>)}</div></fieldset>
          <div className="booking-config-notes"><button aria-expanded={notesOpen} onClick={() => setNotesOpen(!notesOpen)}>{t('Примечание к этому предмету ', 'Add a note about this item')}<ChevronDown size={16} className={notesOpen ? 'turned' : ''} /></button>{notesOpen && <textarea aria-label={t('Примечание к мебели', 'Item notes')} value={configuration.notes} onChange={(event) => patch({ notes: event.target.value })} maxLength={500} rows={3} placeholder={t('Например, пятно от кофе на левом подлокотнике', 'For example, a coffee stain on the left armrest')} />}</div>
          <div className="booking-price-breakdown"><h3>{t('Предварительный расчёт', 'Price breakdown')}</h3><div><span>{t('Основная чистка', 'Base cleaning')}</span><span>{money(price.base, 'KZT')}</span></div>{price.upholsterySurcharge > 0 && <div><span>{t('Особенности ткани', 'Fabric surcharge')}</span><span>+{money(price.upholsterySurcharge, 'KZT')}</span></div>}{price.contaminationSurcharge > 0 && <div><span>{t('Сильные загрязнения', 'Heavy soiling')}</span><span>+{money(price.contaminationSurcharge, 'KZT')}</span></div>}{price.extrasTotal > 0 && <div><span>{t('Дополнительные услуги', 'Extra services')}</span><span>+{money(price.extrasTotal, 'KZT')}</span></div>}{configuration.quantity > 1 && <div><span>{configuration.quantity} {t('шт.', 'pcs')} × {money(price.unitPrice, 'KZT')}</span><strong>{money(price.total, 'KZT')}</strong></div>}<p>{t('Точная стоимость уточняется после осмотра мебели.', 'The cleaner will confirm the final price after inspecting the furniture.')}</p></div>
        </div>
      </div>
      <footer className="booking-config-bottom"><span>{t('Предварительная стоимость', 'Estimated total')}<strong data-testid="config-total">{money(price.total, 'KZT')}</strong></span><button className="booking-primary" onClick={() => onSave(configuration)}>{initial ? t('Сохранить изменения', 'Save changes') : t('Добавить в заказ', 'Add to order')}<Plus size={18} /></button></footer>
    </div>
  </div>
}
