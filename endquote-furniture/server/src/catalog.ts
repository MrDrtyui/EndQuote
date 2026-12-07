import { z } from 'zod'
import type {Currency} from './generated/client.js'

// Editable starter rates in whole units of each storefront currency.
const defaults = [
  ['sofa-2-seater','Двухместный диван','sofa',{KZT:9000,RUB:2500,GBP:45}],
  ['sofa-3-seater','Трёхместный диван','sofa',{KZT:12000,RUB:3500,GBP:60}],
  ['sofa-4-seater','Четырёхместный диван','sofa',{KZT:15000,RUB:4500,GBP:75}],
  ['sofa-l-shaped','Угловой диван','sofa',{KZT:17000,RUB:5000,GBP:85}],
  ['sofa-u-shaped','П-образный диван','sofa',{KZT:22000,RUB:6500,GBP:110}],
  ['sofa-bed','Диван-кровать','sofa',{KZT:16000,RUB:4800,GBP:80}],
  ['armchair','Кресло','armchair',{KZT:5000,RUB:1500,GBP:25}],
  ['dining-chair','Мягкий обеденный стул','chair',{KZT:2000,RUB:600,GBP:10}],
  ['ottoman','Пуф','ottoman',{KZT:3000,RUB:900,GBP:15}],
  ['mattress-single','Односпальный матрас','mattress',{KZT:7000,RUB:2100,GBP:35}],
  ['mattress-double','Двуспальный матрас','mattress',{KZT:10000,RUB:3000,GBP:50}],
  ['upholstered-headboard','Мягкое изголовье','headboard',{KZT:6000,RUB:1800,GBP:30}],
] as const
const starterExtras = {
  KZT:{odor:2000,protection:2500,'pet-hair':1500},
  RUB:{odor:600,protection:750,'pet-hair':450},
  GBP:{odor:10,protection:12,'pet-hair':7},
} satisfies Record<Currency,Record<string,number>>
const label = z.string().trim().min(1).max(100)
const amount = z.int().min(0).max(1000000)
const bp = z.int().min(0).max(30000)
export const catalogSchema = z.strictObject({
  categories:z.array(z.strictObject({id:z.string().regex(/^[a-z][a-z0-9-]{0,30}$/),name:label,enabled:z.boolean()})).min(1).max(40),
  models:z.array(z.strictObject({id:z.enum(defaults.map(d=>d[0])),name:label,category:label,enabled:z.boolean(),base:amount})).length(defaults.length),
  upholstery:z.strictObject({standard:bp,natural:bp,delicate:bp}),
  contamination:z.strictObject({light:bp,normal:bp,heavy:bp}),
  extras:z.strictObject({odor:amount,protection:amount,'pet-hair':amount}),
}).refine(c => new Set(c.models.map(m=>m.id)).size === defaults.length &&
  new Set(c.categories.map(v=>v.id)).size === c.categories.length &&
  c.models.every(m=>c.categories.some(v=>v.id===m.category)), 'Invalid catalog mapping')
export function starter(currency:Currency = 'KZT') {
  return catalogSchema.parse({
    categories:Object.entries({sofa:'Диваны',armchair:'Кресла',chair:'Стулья',ottoman:'Пуфы',mattress:'Матрасы',headboard:'Изголовья'}).map(([id,name])=>({id,name,enabled:true})),
    models:defaults.map(([id,name,category,base])=>({id,name,category,base:base[currency],enabled:true})),
    upholstery:{standard:0,natural:1500,delicate:2500},contamination:{light:0,normal:0,heavy:2000},extras:starterExtras[currency],
  })
}
