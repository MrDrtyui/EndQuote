import type { Translate } from './pricing'

// Only platform-provided names have translations. Keep names entered by the business as written.
type Entry = [source: string, english: string]
const categories: Record<string, Entry> = {
  all: ['Всё', 'All'], sofa: ['Диваны', 'Sofas'], armchair: ['Кресла', 'Armchairs'], chair: ['Стулья', 'Chairs'],
  mattress: ['Матрасы', 'Mattresses'], other: ['Другая мебель', 'Other furniture'], ottoman: ['Пуфы', 'Ottomans'], headboard: ['Изголовья', 'Headboards'],
}
const models: Record<string, Entry> = {
  'sofa-2-seater': ['Двухместный диван', 'Two-seater sofa'], 'sofa-3-seater': ['Трёхместный диван', 'Three-seater sofa'],
  'sofa-4-seater': ['Четырёхместный диван', 'Four-seater sofa'], 'sofa-l-shaped': ['Угловой диван', 'Corner sofa'],
  'sofa-u-shaped': ['П-образный диван', 'U-shaped sofa'], 'sofa-bed': ['Диван-кровать', 'Sofa bed'],
  armchair: ['Кресло', 'Armchair'], 'dining-chair': ['Мягкий обеденный стул', 'Upholstered dining chair'], ottoman: ['Пуф', 'Ottoman'],
  'mattress-single': ['Односпальный матрас', 'Single mattress'], 'mattress-double': ['Двуспальный матрас', 'Double mattress'],
  'upholstered-headboard': ['Мягкое изголовье', 'Upholstered headboard'],
}

export function categoryName(id: string, name: string, t: Translate) {
  const entry = Object.hasOwn(categories, id) ? categories[id] : undefined
  return entry && name === entry[0] ? t(name, entry[1]) : name
}

export function modelName(id: string, name: string, t: Translate) {
  if (id === 'sofa-bed' && name === 'Диван-кровать (разложенный)') return t(name, 'Sofa bed (unfolded)')
  const entry = Object.hasOwn(models, id) ? models[id] : undefined
  return entry && name === entry[0] ? t(name, entry[1]) : name
}
