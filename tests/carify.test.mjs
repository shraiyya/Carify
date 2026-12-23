import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { calculate, discover, energyCost, literalSearch, vehicles } from '../demo/catalog.mjs'

const scenario={miles:12000,gas:3.5,home:.16,public:.42,publicShare:20}
const fixture=JSON.parse(readFileSync(new URL('./search-cases.json',import.meta.url)))
const model=id=>vehicles.find(v=>v.id===id)
const quote={price:24000,resale:16000,down:24000,apr:0,term:0,maintenance:400,insurance:900,fees:1000}
test('gasoline and charging formulas use equivalent miles',()=>{
  assert.ok(Math.abs(energyCost(model(47909),scenario)-636)<.001)
  assert.equal(energyCost(model(47343),scenario),1200)
})
test('five-year cost uses depreciation, running costs and financing interest',()=>{
  const cash=calculate(model(47343),scenario,quote)
  assert.equal(cash.total,21500)
  assert.equal(cash.monthly,0)
  const zero=calculate(model(47343),scenario,{...quote,down:0,term:60})
  assert.equal(zero.monthly,400)
  assert.equal(zero.total,cash.total)
  const loan=calculate(model(47343),scenario,{...quote,apr:8,down:0,term:60})
  assert.ok(Math.abs(loan.monthly-486.63)<.01)
})
test('blank quotes return energy only and invalid populated quotes fail',()=>{
  assert.equal(calculate(model(47343),scenario,{...quote,resale:''}).total,null)
  assert.throws(()=>calculate(model(47343),scenario,{...quote,price:2}),RangeError)
  assert.throws(()=>calculate(model(47343),scenario,{...quote,term:61}),RangeError)
  assert.throws(()=>calculate(model(47343),{...scenario,miles:'NaN'},quote),RangeError)
  assert.throws(()=>energyCost(model(47909),{...scenario,publicShare:101}),RangeError)
})
for(const {query,expected} of fixture) {
  test('approved catalog result: '+query,()=>{
    assert.deepEqual(discover(query,scenario).results.map(v=>v.id),expected)
  })
}
test('catalog records have unique EPA sources and consistent powertrain units',()=>{
  assert.equal(new Set(vehicles.map(v=>v.id)).size,vehicles.length)
  for(const v of vehicles) {
    assert.equal(new URL(v.source).searchParams.get('id'),String(v.id))
    assert.equal(v.fuel==='Electric',Boolean(v.kwh))
  }
})
let pass=0,baseline=0
for(const {query,expected} of fixture){
  const id=expected[0]
  if(discover(query,scenario).results[0]?.id===id) pass++
  if(literalSearch(query,scenario)[0]?.id===id) baseline++
}
console.log('Top-1 agreement including empty cases: structured retrieval',pass+'/'+fixture.length,'literal overlap',baseline+'/'+fixture.length)
