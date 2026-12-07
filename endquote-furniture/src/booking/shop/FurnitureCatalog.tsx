import { useMemo, useRef } from 'react'
import { ArrowRight, ArrowUpRight, Box, Check, CheckCheck, ChevronDown, ChevronRight, Info, MapPin, Search, ArrowDownUp, X } from 'lucide-react'
import type { BookingFlow } from '../BookingApp'
import type { FurnitureAsset } from '../../types'
import {useStore} from '../live/LiveStore'

export const dimensions = (asset: FurnitureAsset) =>
  [asset.dimensions.width, asset.dimensions.depth, asset.dimensions.height].map(n => Math.round(n * 100)).join(' × ')

export default function FurnitureCatalog({ flow, sort, setSort }: {
  flow: BookingFlow; sort: string; setSort: (value: string) => void
}) {
  const { assets, filtered, category, query, setQuery, setCategory, configure, recent } = flow
  const search = useRef<HTMLInputElement>(null)
  const { pricing, formatMoney, t } = useStore()
  const ordered = useMemo(() => {
    if (sort === 'catalog') return filtered
    return [...filtered].sort((a, b) => (pricing.basePrices[a.id] - pricing.basePrices[b.id]) * (sort === 'ascending' ? 1 : -1))
  }, [filtered, sort,pricing])
  return <>
    <section className="sf-catalog" id="sf-catalog" aria-labelledby="sf-catalog-title">
      <header className="sf-intro">
        <h1 id="sf-catalog-title" ref={flow.heading} tabIndex={-1}>{t('Химчистка ', 'Upholstery cleaning ')}<em>{t('мебели на дому', 'at home')}</em></h1>
        <p>{t('Выберите мебель для расчёта стоимости.', 'Choose your furniture to get an estimate.')}</p>
      </header>
      <div className="sf-catalog-tools">
        <div className="sf-categories" role="group" aria-label={t('Категории мебели', 'Furniture categories')}>{flow.categories.map(group =>
          <button key={group.id} type="button" aria-pressed={category === group.id} onClick={e => {
            setCategory(group.id)
            // Keep the selected chip visible without moving the page vertically.
            const el = e.currentTarget
            const rail = el.parentElement!
            rail.scrollTo({ left: rail.scrollLeft + el.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - el.offsetWidth) / 2, behavior: 'instant' })
          }}>{group.name}</button>)}</div>
      </div>
      <div className="sf-result-bar">
        <div className="sf-search"><Search size={17} /><input ref={search} type="search" aria-label={t('Найти мебель', 'Search furniture')} placeholder={t('Найти мебель', 'Search furniture')} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Escape') { e.preventDefault(); setQuery(''); search.current?.blur() }
        }} />
          {query && <button type="button" aria-label={t('Очистить поиск', 'Clear search')} onClick={() => { setQuery(''); search.current?.focus() }}><X size={15} /></button>}</div>
        <span className="sf-result-count" role="status">{flow.loading ? t('Загружаем каталог…', 'Loading catalogue…') : t(`Показано: ${ordered.length} из ${assets.length}`, `Showing ${ordered.length} of ${assets.length}`)}</span>
        <label className="sf-sort"><ArrowDownUp size={13} /><select value={sort} aria-label={t('Сортировка мебели', 'Sort furniture')} onChange={e => setSort(e.target.value)}>
          <option value="catalog">{t('По каталогу', 'Catalogue order')}</option><option value="ascending">{t('Сначала дешевле', 'Lowest price first')}</option><option value="descending">{t('Сначала дороже', 'Highest price first')}</option>
        </select><ChevronDown size={12} /></label>
      </div>
      {flow.loading ? <div className="sf-grid" aria-busy="true">{Array.from({ length: 4 }, (_, i) => <div className="sf-skeleton" key={i} />)}</div>
      : flow.loadError ? <div className="sf-empty" role="alert"><Info /><h3>{t('Не удалось открыть каталог', 'The catalogue could not be loaded')}</h3><p>{flow.loadError}</p><button className="sf-action sf-secondary" onClick={() => flow.setAttempt(n => n + 1)}>{t('Попробовать снова', 'Try again')}</button></div>
      : ordered.length ? <div className="sf-grid">{ordered.map((asset, i) => {
        const count = flow.cart.filter(item => item.configuration.modelId === asset.id).reduce((sum, item) => sum + item.configuration.quantity, 0)
        return <button className="sf-product" key={asset.id} data-selected={count > 0} data-testid={`booking-card-${asset.id}`} onClick={() => configure(asset)}
          aria-label={`${t('Настроить', 'Configure')} ${asset.name}, ${t('от', 'from')} ${formatMoney(pricing.basePrices[asset.id])}${count ? t(`, в заказе: ${count}`, `, in your order: ${count}`) : ''}`}>
          <span className="sf-product-art" data-wide={asset.category === 'sofa' && asset.id !== 'sofa-bed'}>
            <img src={asset.preview} width="512" height="512" alt={asset.name} loading={i < 4 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
            <span className="sf-product-tag">{count ? <><Check size={11} />{t('В заказе: ', 'In your order: ')}{count}</> : <><Box size={11} />3D</>}</span>
          </span>
          <span className="sf-product-body"><strong className="sf-product-name">{asset.name}</strong>
            <span className="sf-product-size">{Math.round(asset.dimensions.width * 100)} × {Math.round(asset.dimensions.depth * 100)}{t(' см', ' cm')}</span>
            <span className="sf-product-bottom"><span>{t('от ', 'from ')}<b>{formatMoney(pricing.basePrices[asset.id])}</b></span><i><ArrowUpRight size={16} /></i></span>
          </span>
        </button>
      })}</div> : <div className="sf-empty"><Search /><h3>{t('Такой мебели пока не нашлось', 'No furniture found')}</h3><p>{t('Попробуйте другое название или категорию.', 'Try a different name or category.')}</p><button className="sf-action sf-secondary" onClick={() => { setQuery(''); setCategory('all') }}>{t('Показать всю мебель', 'Show all furniture')}</button></div>}
      <p className="sf-catalog-note"><Info size={14} />{t('Размеры указаны для ориентира. Точную стоимость мастер подтвердит после осмотра.', 'Dimensions are approximate. Your cleaner will confirm the final price after inspecting the furniture.')}</p>
      {recent && <button className="sf-recent" onClick={() => { flow.setOrder(recent); history.replaceState(null, '', `${location.pathname}?order=${recent.id}`); flow.go('success') }}>
        <CheckCheck size={19} /><span>{t('Ваша демо-заявка ', 'Your demo request ')}{recent.number}<small>{formatMoney(recent.total)}{t(' · Сохранена в этом браузере', ' · Saved in this browser')}</small></span><ChevronRight size={16} /></button>}
    </section>
  </>
}

export function StoreFooter({ contact }: { contact: () => void }) {
  const { company, live, t } = useStore()
  return <footer className="sf-footer"><span><MapPin size={14} />{company.city}{t(' · Выезд на дом', ' · Home visits')}</span><button onClick={contact}>{t('Контакты студии', 'Contact the studio')}<ArrowRight size={14} /></button><small>{live ? t('Витрина', 'Storefront') : t('Демо-витрина', 'Demo storefront')}{t(' на ', ' on ')}<b>EndQuote</b></small></footer>
}
