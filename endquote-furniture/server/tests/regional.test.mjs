import assert from 'node:assert/strict'
import test from 'node:test'
import {makeApp} from '../dist/src/app.js'
import {requestLanguage} from '../dist/src/regional.js'

test('language negotiation respects variants, quality, order and exclusions', () => {
  const cases = [
    [undefined, 'ru'], ['', 'ru'], ['de-DE', 'en'],
    ['kk-KZ,ru-KZ;q=0.9,en;q=0.8', 'ru'], ['RU-GB;q=0.3, en-GB;q=0.9', 'en'],
    ['en;q=0.5,ru;q=0.5', 'en'], ['ru;q=0.5,en;q=0.5', 'ru'],
    ['en;q=0,*;q=0.8', 'ru'], ['ru;q=0,*;q=0.8', 'en'],
    ['ru;q=1.9,en;q=0.4', 'en'],
  ]
  for (const [header, expected] of cases) assert.equal(requestLanguage(header), expected, header)
})

test('public locale resolves visitor language separately from Cloudflare market', async t => {
  const proxy = '172.30.71.2'
  const host = '127.0.0.1:3000'
  const {app} = await makeApp({
    APP_ORIGIN: 'http://' + host, PORT: 3000, SESSION_SECRET: 'a'.repeat(64),
    DATABASE_URL: 'postgresql://unused@127.0.0.1:1/unused', TRUSTED_PROXY_IP: proxy,
  })
  t.after(() => app.close())
  const cases = [
    ['ru-KZ', 'KZ', 'ru', 'KZT', [4999, 13490, 47990]],
    ['ru-RU', 'RU', 'ru', 'RUB', [799, 2159, 7670]],
    ['en-GB', 'GB', 'en', 'GBP', [7.99, 21.59, 76.70]],
    ['ru-RU, en-GB;q=0.8', 'GB', 'ru', 'GBP', [7.99, 21.59, 76.70]],
    ['en-GB', 'KZ', 'en', 'KZT', [4999, 13490, 47990]],
  ]
  for (const [header, country, language, currency, totals] of cases) {
    const response = await app.inject({url: '/api/locale', remoteAddress: proxy, headers: {
      host, 'accept-language': header, 'cf-ipcountry': country,
    }})
    assert.equal(response.statusCode, 200)
    const {plans, ...locale} = response.json()
    assert.deepEqual(locale, {language, country, currency})
    assert.deepEqual(plans.map(p => [p.key,p.months]), [['month',1],['quarter',3],['year',12]])
    assert.deepEqual(plans.map(p => p.total), totals)
    assert.equal(response.headers['content-language'], language)
    assert.equal(response.headers['cache-control'], 'no-store')
    assert.equal(response.headers.vary, 'Accept-Language, CF-IPCountry')
  }
  for (const [peer, country, expected] of [
    [proxy, 'XX', 'KZ'], [proxy, 'T1', 'KZ'], [proxy, 'ru,GB', 'KZ'],
    [proxy, undefined, 'KZ'], ['::ffff:172.30.71.2', 'GB', 'GB'],
    ['127.0.0.1', 'GB', 'KZ'],
  ]) {
    const headers = {host, 'accept-language': 'en-GB', 'x-forwarded-for': proxy}
    if (country) headers['cf-ipcountry'] = country
    const response = await app.inject({url: '/api/locale', remoteAddress: peer, headers})
    assert.equal(response.json().country, expected)
  }
})
