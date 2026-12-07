import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import argon2 from 'argon2'
import {makeApp} from '../dist/src/app.js'

test('storefront currency is fixed at onboarding and follows the order across borders',async t=>{
  const dsn=new URL(process.env.DATABASE_URL)
  assert.equal(dsn.hostname,'127.0.0.1')
  assert.match(process.env.TEST_DB_NAME,/^eq_test_[0-9a-f]{12}$/)
  assert.equal(dsn.pathname,'/'+process.env.TEST_DB_NAME)
  assert.equal(dsn.host,process.env.TEST_DB_ADDR)
  const host='127.0.0.1:3000',origin='http://'+host,proxy='172.30.71.2'
  const now=new Date()
  now.setUTCHours(21,30,0,0) // Already the following day in Kazakhstan and Moscow.
  const ukDay=now.toISOString().slice(0,10),nextDay=new Date(+now+86400_000).toISOString().slice(0,10)
  const {app,db}=await makeApp({DATABASE_URL:dsn.href,SESSION_SECRET:randomBytes(32).toString('hex'),
    APP_ORIGIN:origin,PORT:3000,TRUSTED_PROXY_IP:proxy},{now:()=>now})
  t.after(()=>app.close())
  function session(country,language){
    const cookies={}
    let csrf=''
    return async(method,url,payload,extra={})=>{
      const response=await app.inject({method,url,payload,cookies,remoteAddress:proxy,headers:{
        host,origin,'cf-ipcountry':country,'accept-language':language,'x-csrf-token':csrf,...extra}})
      for(const c of response.cookies)if(c.value) cookies[c.name]=c.value
      if(response.headers['content-type']?.includes('json')&&response.json().csrf) csrf=response.json().csrf
      return response
    }
  }
  for(const [ownerCountry,currency,visitorCountry] of [['KZ','KZT','GB'],['RU','RUB','KZ'],['GB','GBP','RU']]){
    const owner=session(ownerCountry,'ru'),visitor=session(visitorCountry,'en')
    const slug='market-'+randomUUID().slice(0,8),email=slug+'@example.test',password=randomBytes(20).toString('hex')
    await db.owner.create({data:{normalizedEmail:email,passwordHash:await argon2.hash(password),verifiedAt:now}})
    await owner('GET','/api/auth/session')
    assert.equal((await owner('POST','/api/auth/login',{email,password})).statusCode,200)
    const profile={slug,name:slug,phone:'+442079460123',city:'Test'}
    const business=await owner('POST','/api/owner/business',profile)
    assert.equal(business.statusCode,201,business.body)
    assert.equal(business.json().currency,currency)
    assert.equal((await owner('PATCH','/api/owner/profile',{currency:'GBP'})).statusCode,400)
    assert.equal((await owner('PATCH','/api/owner/profile',{published:true},{'cf-ipcountry':visitorCountry})).json().currency,currency)
    if(currency==='GBP'){
      const {revision,catalog}=(await owner('GET','/api/owner/catalog')).json()
      catalog.models[0].base=50
      catalog.upholstery.natural=2900 // £14.50 rounds to £15.
      const edited=await owner('PUT','/api/owner/catalog',{revision,catalog})
      assert.equal(edited.statusCode,200,edited.body)
    }
    const store=(await visitor('GET','/api/public/'+slug)).json()
    assert.equal(store.currency,currency)
    const model=store.catalog.models[0]
    const quote={revision:store.revision,items:[{modelId:model.id,quantity:2,upholstery:'natural',contamination:'heavy',extras:['odor'],notes:''}]}
    const result=await visitor('POST','/api/public/'+slug+'/quote',quote)
    assert.equal(result.statusCode,200,result.body)
    const prices=result.json(),step=currency==='KZT'?100:1
    const surcharge=basisPoints=>Math.round(model.base*basisPoints/(10000*step))*step
    assert.equal(prices.total,2*(model.base+surcharge(store.catalog.upholstery.natural)+surcharge(2000)+store.catalog.extras.odor))
    if(currency==='GBP') assert.equal(prices.lines[0].material,15)
    assert.equal(prices.currency,currency)
    assert.equal(prices.lines[0].currency,currency)
    const request={...quote,attempt:store.attempt,consent:true,consentVersion:store.consentVersion,uploads:[],
      contact:{name:'Customer',phone:'+44 7700 900123',address:'Example',preferredDate:ownerCountry==='GB'?ukDay:nextDay,comment:''}}
    const headers={'x-attempt-proof':store.proof,'idempotency-key':store.attempt}
    assert.equal((await visitor('POST','/api/public/'+slug+'/orders',{...request,currency:'GBP'},headers)).statusCode,400)
    const submitted=await visitor('POST','/api/public/'+slug+'/orders',request,headers)
    assert.equal(submitted.statusCode,201,submitted.body)
    assert.equal(submitted.json().currency,currency)
    assert.equal(submitted.json().total,prices.total)
    const receipt=(await visitor('GET','/api/public/'+slug+'/receipts/'+submitted.json().reference)).json()
    assert.equal(receipt.currency,currency)
    const list=(await owner('GET','/api/owner/orders')).json().orders
    assert.equal(list.length,1)
    assert.equal(list[0].currency,currency)
    const detail=(await owner('GET','/api/owner/orders/'+list[0].id)).json()
    assert.equal(detail.currency,currency)
    assert.equal(detail.lines[0].snapshot.currency,currency)
  }
})
