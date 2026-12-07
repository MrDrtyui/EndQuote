import type { Translate } from './pricing'

export interface BusinessProfile {
  slug: string
  name: string
  initials: string
  tagline: string
  description: string
  city: string
  area: string
  phone: string
  phoneHref: string
  messengerHref: string
  socialLinks: { kind: 'instagram' | 'tiktok'; label: string; href: string }[]
  demo: boolean
}

/** Fictional public storefront. Replace profile data without changing components. */
export const DEMO_COMPANY: BusinessProfile = {
  slug: 'chistodom', name: 'ЧистоДом', initials: 'ЧД',
  tagline: 'Бережная химчистка мебели на дому',
  description: 'Химчистка диванов, кресел и матрасов на дому. Выбирайте услуги, смотрите цены и собирайте заказ.',
  city: 'Алматы', area: 'Выезд по городу и ближайшим районам',
  phone: '+7 (700) 000-00-00', phoneHref: 'tel:+77000000000',
  messengerHref: 'https://www.whatsapp.com/',
  socialLinks: [
    { kind: 'instagram', label: 'Инстаграм', href: 'https://www.instagram.com/' },
    { kind: 'tiktok', label: 'ТикТок', href: 'https://www.tiktok.com/' },
  ],
  demo: true,
}

export function demoCompany(t: Translate): BusinessProfile {
  return { ...DEMO_COMPANY,
    name: t(DEMO_COMPANY.name, 'ChistoDom'), initials: t(DEMO_COMPANY.initials, 'CD'),
    tagline: t(DEMO_COMPANY.tagline, 'Gentle upholstery cleaning at home'),
    description: t(DEMO_COMPANY.description, 'Sofa, armchair and mattress cleaning at home. Choose your services, check prices and build your order.'),
    city: t(DEMO_COMPANY.city, 'Almaty'), area: t(DEMO_COMPANY.area, 'Home visits in the city and nearby areas'),
    socialLinks: DEMO_COMPANY.socialLinks.map(link => ({ ...link, label: t(link.label, link.kind === 'instagram' ? 'Instagram' : 'TikTok') })),
  }
}
