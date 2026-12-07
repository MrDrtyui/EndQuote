import type { Translate } from './pricing'
import type { PhotoAttachment } from './domain'

export async function preparePhoto(file: File, t: Translate): Promise<PhotoAttachment> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error(t('Выберите фотографию в формате JPG, PNG или WebP.', 'Choose a JPG, PNG or WebP photo.'))
  if (file.size > 10_000_000) throw new Error(t('Фотография слишком большая. Максимум — 10 МБ.', 'This photo exceeds the 10 MB limit.'))
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    try { await image.decode() } catch { throw new Error(t('Не удалось открыть фотографию. Попробуйте другой файл.', 'This photo could not be opened. Try another file.')) }
    const scale = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error(t('Не удалось подготовить фотографию.', 'This photo could not be prepared.'))
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    let dataUrl = canvas.toDataURL('image/jpeg', 0.78)
    if (dataUrl.length > 600_000) dataUrl = canvas.toDataURL('image/jpeg', 0.5)
    if (dataUrl.length > 650_000) throw new Error(t('Выберите фотографию меньшего размера.', 'Choose a smaller photo.'))
    return { id: crypto.randomUUID(), name: file.name, dataUrl }
  } finally { URL.revokeObjectURL(url) }
}
