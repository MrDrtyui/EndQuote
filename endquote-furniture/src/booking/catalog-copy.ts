import type { Translate } from './pricing'

// Only platform-provided names have translations. Keep names entered by the business as written.
const catalogueNames: ReadonlyMap<string, string> = new Map([
  ['Всё', 'All'], ['Диваны', 'Sofas'], ['Кресла', 'Armchairs'], ['Стулья', 'Chairs'],
  ['Матрасы', 'Mattresses'], ['Другая мебель', 'Other furniture'], ['Пуфы', 'Ottomans'], ['Изголовья', 'Headboards'],
  ['Двухместный диван', 'Two-seater sofa'], ['Трёхместный диван', 'Three-seater sofa'], ['Четырёхместный диван', 'Four-seater sofa'],
  ['Угловой диван', 'Corner sofa'], ['П-образный диван', 'U-shaped sofa'], ['Диван-кровать', 'Sofa bed'],
  ['Диван-кровать (разложенный)', 'Sofa bed (unfolded)'], ['Кресло', 'Armchair'], ['Мягкий обеденный стул', 'Upholstered dining chair'],
  ['Пуф', 'Ottoman'], ['Односпальный матрас', 'Single mattress'], ['Двуспальный матрас', 'Double mattress'], ['Мягкое изголовье', 'Upholstered headboard'],
])

export function catalogName(name: string, t: Translate) {
  const english = catalogueNames.get(name)
  return english ? t(name, english) : name
}
