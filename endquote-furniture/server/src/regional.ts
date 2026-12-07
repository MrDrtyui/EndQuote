import { BlockList, isIP } from 'node:net'
import type { FastifyRequest } from 'fastify'

type Language = 'ru' | 'en'
type Currency = 'KZT' | 'RUB' | 'GBP'

// Fixed retail prices in major currency units, in monthly/quarterly/annual order.
const subscriptionTotals: Record<Currency, readonly [number, number, number]> = {
  KZT: [4999, 13490, 47990],
  RUB: [799, 2159, 7670],
  GBP: [7.99, 21.59, 76.70],
}

export function currencyForCountry(country: string): Currency {
  if (country === 'RU') return 'RUB'
  if (country === 'GB') return 'GBP'
  return 'KZT'
}

export function subscriptionPlans(currency: Currency) {
  const [month, quarter, year] = subscriptionTotals[currency]
  return [
    {key: 'month', months: 1, total: month},
    {key: 'quarter', months: 3, total: quarter},
    {key: 'year', months: 12, total: year},
  ] as const
}

export function requestCountry(req: FastifyRequest, trustedProxyIp: string | undefined): string {
  const country = req.headers['cf-ipcountry']
  const peer = req.raw.socket.remoteAddress
  if (!trustedProxyIp || !peer || typeof country !== 'string') return 'KZ'
  // Compare the immediate TCP peer. Forwarded client IPs do not identify the tunnel.
  // BlockList also handles equivalent IPv6 spellings and IPv4-mapped IPv6 peers.
  const trusted = new BlockList()
  trusted.addAddress(trustedProxyIp, isIP(trustedProxyIp) === 6 ? 'ipv6' : 'ipv4')
  if (!trusted.check(peer, isIP(peer) === 6 ? 'ipv6' : 'ipv4')) return 'KZ'
  const code = country.trim().toUpperCase()
  return /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : 'KZ'
}

export function requestLanguage(header: string | undefined): Language {
  if (!header?.trim()) return 'ru'
  type Preference = {weight: number; index: number}
  const ranges = new Map<string, Preference>()
  for (const [index, entry] of header.toLowerCase().split(',').entries()) {
    const match = /^\s*((?:ru|en)(?:-[a-z0-9]{1,8})*|\*)\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?|\.\d{1,3}))?\s*$/.exec(entry)
    if (!match) continue
    const [, tag, rawWeight] = match
    const [language] = tag.split('-')
    const weight = rawWeight === undefined ? 1 : Number(rawWeight)
    if (weight > (ranges.get(language)?.weight ?? -1)) {
      ranges.set(language, {weight, index})
    }
  }
  let selected: Language = ranges.get('en')?.weight === 0 ? 'ru' : 'en'
  let best: Preference = {weight: 0, index: -1}
  for (const language of ['ru', 'en'] as const) {
    const preference = ranges.get(language) ?? ranges.get('*')
    if (preference && (preference.weight > best.weight ||
      (preference.weight === best.weight && preference.index < best.index))) {
      selected = language
      best = preference
    }
  }
  return selected
}
