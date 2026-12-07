import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Box, Link2, Rotate3d } from 'lucide-react'
import { useLocale } from '../i18n/LocaleContext'
import { DEMO_PRICING } from '../booking/pricing'
import { MARKETING } from './content'
import { Modal } from './ui'

function Axes() {
  return <svg className="eq-axes" viewBox="0 0 40 34" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"><path d="M20 19V5m0 14L7 26m13-7 13 7" /></g>
    <circle cx="20" cy="5" r="2" fill="var(--acid)" /><circle cx="7" cy="26" r="1.7" fill="currentColor" /><circle cx="33" cy="26" r="1.7" fill="currentColor" />
  </svg>
}

export default function StudioPreview() {
  const { t, money } = useLocale()
  const studies = [
    { id: 'sofa-2-seater', name: t('Двухместный диван', 'Two-seater sofa'), alt: t('Двухместный диван фисташкового цвета на разметке студийного подиума', 'Pistachio two-seater sofa on a studio platform') },
    { id: 'armchair', name: t('Кресло', 'Armchair'), alt: t('Кресло терракотового цвета на разметке студийного подиума', 'Terracotta armchair on a studio platform') },
    { id: 'sofa-l-shaped', name: t('Угловой диван', 'Corner sofa'), alt: t('Угловой диван серо-голубого цвета на разметке студийного подиума', 'Blue-grey corner sofa on a studio platform') },
  ] as const
  const [index, setIndex] = useState(0)
  const [inspect, setInspect] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const item = studies[index]
  const previous = () => setIndex((n) => (n + studies.length - 1) % studies.length)
  const next = () => setIndex((n) => (n + 1) % studies.length)
  return <div className="eq-studio" role="region" aria-label={t('Примеры моделей в витрине «ЧистоДом»', 'Model previews from the ChistoDom storefront')}>
    <figure className="eq-studio-frame">
      <div className="eq-browser-bar">
        <span className="eq-window-dots" aria-hidden="true"><i /><i /><i /></span>
        <a className="eq-address" href={MARKETING.demo} aria-label={t('Открыть витрину endquote.kz/chistodom', 'Open the ChistoDom storefront')}>
          <Link2 size={13} /><span>endquote.kz<span>/chistodom</span></span>
        </a>
        <a className="eq-browser-open" href={MARKETING.demo} aria-label={t('Открыть полную витрину', 'Open the full storefront')}><ArrowUpRight size={15} /></a>
      </div>
      <div className="eq-studio-plate"
        onTouchStart={(event) => { const touch = event.touches[0]; start.current = { x: touch.clientX, y: touch.clientY } }}
        onTouchCancel={() => { start.current = null }}
        onTouchEnd={(event) => {
          if (!start.current) return
          const dx = event.changedTouches[0].clientX - start.current.x
          const dy = event.changedTouches[0].clientY - start.current.y
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) next(); else previous() }
          start.current = null
        }}>
        <img key={item.id} src={`/marketing/study-${item.id}.webp`} width="1440" height="792"
          alt={item.alt} fetchPriority={index === 0 ? 'high' : 'auto'} draggable="false" />
        <div className="eq-plate-head"><span><Box size={13} strokeWidth={1.65} />{t('3D-ПРЕВЬЮ', '3D PREVIEW')}</span><span className="eq-live"><i />{t('ДЕМО', 'DEMO')}</span></div>
        <button className="eq-orbit-button" onClick={() => setInspect(true)} aria-label={t(`Вращать в 3D: ${item.name}`, `Rotate in 3D: ${item.name}`)} title={t('Открыть интерактивную модель', 'Open the interactive model')}>
          <Rotate3d size={16} strokeWidth={1.6} /><span>360°</span>
        </button>
        <Axes />
      </div>
      <figcaption className="eq-study-info" aria-live="polite" aria-atomic="true">
        <div><small>{t('ХИМЧИСТКА МЕБЕЛИ', 'UPHOLSTERY CLEANING')}</small><strong>{item.name}</strong></div>
        <div className="eq-study-price"><small>{t('СТОИМОСТЬ ОТ', 'FROM')}</small><strong>{money(DEMO_PRICING.basePrices[item.id], 'KZT')}</strong></div>
      </figcaption>
    </figure>
    <div className="eq-study-controls" role="group" aria-label={t('Выбор модели', 'Choose a model')}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') { event.preventDefault(); next() }
        if (event.key === 'ArrowLeft') { event.preventDefault(); previous() }
      }}>
      <div className="eq-study-pagination">{studies.map((study, i) =>
        <button key={study.id} type="button" onClick={() => setIndex(i)} aria-pressed={i === index} aria-label={t(`Показать модель: ${study.name}`, `Show model: ${study.name}`)}><span /></button>
      )}</div>
      <span className="eq-study-count">{t('МОДЕЛЬ ', 'MODEL ')}<b>0{index + 1}</b><span>/</span>03</span>
      <button className="eq-study-arrow" onClick={previous} aria-label={t('Предыдущая модель', 'Previous model')}><ArrowLeft size={16} /></button>
      <button className="eq-study-arrow" onClick={next} aria-label={t('Следующая модель', 'Next model')}><ArrowRight size={16} /></button>
    </div>
    {inspect && <Modal titleId="eq-inspect-title" onClose={() => setInspect(false)} className="eq-inspect-modal">
      <div className="eq-inspect-title" id="eq-inspect-title"><i className="eq-status-dot" />{t('Демо «ЧистоДом»', 'ChistoDom demo')}</div>
      <iframe title={t(`Интерактивный расчёт — ${item.name}`, `Interactive quote — ${item.name}`)} src={`${MARKETING.demo}?embed=marketing&stage=model&model=${item.id}`}
        onLoad={(event) => {
          // Escape must also work when keyboard focus is inside the embedded app.
          event.currentTarget.contentDocument?.addEventListener('keydown', (key) => {
            if (key.key !== 'Escape') return
            key.preventDefault()
            key.stopPropagation()
            setInspect(false)
          }, true)
        }} />
    </Modal>}
  </div>
}
