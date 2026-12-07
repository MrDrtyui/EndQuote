import { useLocale } from '../i18n/LocaleContext'
import { Pencil, Trash2 } from 'lucide-react'
import type { FurnitureAsset } from '../types'
import type { CartItem } from './domain'
import { calculateItemPrice, localizedPricingOptions } from './pricing'

export default function OrderItems({ items, assets, onEdit, onRemove }: {
  items: CartItem[]; assets: FurnitureAsset[]
  onEdit?: (asset: FurnitureAsset, item: CartItem) => void
  onRemove?: (item: CartItem) => void
}) {
  const { t, money } = useLocale()
  const { upholstery, contamination, extras } = localizedPricingOptions(t)
  return <div className="booking-cart-list">{items.map((item) => {
    const asset = assets.find((value) => value.id === item.configuration.modelId)
    const calculated = calculateItemPrice(item.configuration)
    const config = item.configuration
    const soiling = contamination.find(option => option.value === config.contamination)?.label
    const description = [
      upholstery.find(option => option.value === config.upholstery)?.label,
      soiling && t(`${soiling} загрязнения`, `${soiling} soiling`),
      ...extras.filter(option => config.extras.includes(option.value)).map(option => option.label),
    ].filter(Boolean).join(' · ')
    const price = { unitPrice: item.quotedUnitPrice ?? calculated.unitPrice, total: item.quotedTotal ?? calculated.total }
    return <article className="booking-cart-item" key={item.id} data-testid={`cart-item-${item.configuration.modelId}`}>
      <div className="booking-cart-item-main">{asset && <img src={asset.preview} alt={asset.name} width="96" height="96" />}<div><h3>{asset?.name ?? t('Мебель', 'Furniture')}</h3><span>{item.configuration.quantity} {t('шт.', 'pcs')} × {money(price.unitPrice, 'KZT')}</span><strong>{money(price.total, 'KZT')}</strong></div></div>
      <p className="booking-cart-options">{description}</p>
      {item.configuration.notes && <p className="booking-item-note">{item.configuration.notes}</p>}
      {onEdit && onRemove && <div className="booking-cart-item-actions"><button onClick={() => asset && onEdit(asset, item)} aria-label={t(`Изменить ${asset?.name ?? 'мебель'}`, `Edit ${asset?.name ?? 'item'}`)}><Pencil size={14} />{t('Изменить', 'Edit')}</button><button onClick={() => onRemove(item)} aria-label={t(`Удалить ${asset?.name ?? 'мебель'}`, `Remove ${asset?.name ?? 'item'}`)}><Trash2 size={14} />{t('Удалить', 'Remove')}</button></div>}
    </article>
  })}</div>
}
