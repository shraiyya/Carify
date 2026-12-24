import { vehicles, discover, calculate } from './catalog.mjs'

const find = id => document.getElementById(id)
const usd = value => value.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const energyFields = [
  ['miles','Annual miles',100000,12000,1],
  ['gas','Gas ($/gal)',50,3.5,.01],
  ['home','Home charging ($/kWh)',10,.16,.01],
  ['public','Public charging ($/kWh)',10,.42,.01],
  ['publicShare','Public charging share (%)',100,20,1],
]
const quoteFields = [
  ['price','Purchase price ($)',1000000],
  ['resale','Resale after five years ($)',1000000],
  ['down','Down payment ($)',1000000],
  ['apr','APR (%)',50],
  ['term','Loan term (months)',60,'',1],
  ['maintenance','Maintenance per year ($)',100000],
  ['insurance','Insurance per year ($)',100000],
  ['fees','Taxes and fees ($)',100000],
]
function field([id,name,max,value='',step=.01]) {
  return '<label>'+name+'<input type="number" inputmode="decimal" name="'+id+'" min="0" max="'+max+'" value="'+value+'" step="'+step+'"></label>'
}
find('scenario').insertAdjacentHTML('beforeend',energyFields.map(field).join(''))
const selected = [47343,47909]
const columns = ['A','B']
let report
find('quotes').innerHTML = columns.map((letter,index)=>`
  <fieldset id="quote${index}"><legend>Vehicle ${letter}</legend>
  <label>Vehicle ${letter} model<select>${vehicles.map(v=>`<option value="${v.id}" ${v.id===selected[index]?'selected':''}>${v.name} · ${v.trim}</option>`).join('')}</select></label>
  <details><summary>Add quote and ownership expenses</summary><div class="fields">${quoteFields.map(field).join('')}</div></details></fieldset>
`).join('')

function values(node) {
  return Object.fromEntries(Array.from(node.querySelectorAll('input'),input=>[input.name,input.value]))
}
function renderSearch(scenario) {
  const {results,message} = discover(find('query').value,scenario)
  find('searchStatus').textContent = results.length
    ? results.length+' matching '+(results.length===1?'vehicle. ':'vehicles. ')+(message||'Ordered by energy cost for your scenario.')
    : message||'No matching vehicles. Try another body style, powertrain, or model.'
  find('results').innerHTML = results.map(v=>`
    <li><div><h3>${v.name}</h3><p class="vehicle-tag">${v.trim} · ${v.fuel} · ${v.body}${v.reasons.length?' · Matches '+v.reasons.join(', '):''}</p></div>
      <div><strong>${usd(v.annual)}/yr</strong><p>${efficiency(v)} <a class="epa" href="${v.source}" aria-label="EPA source for ${v.name}, ${v.trim}">EPA</a></p></div>
      <button type="button" data-pick="${v.id}">Compare</button></li>`).join('')
}
function efficiency(v) {
  return v.kwh ? v.kwh+' kWh/100 mi' : v.mpg+' MPG'
}
function costRows(result) {
  const entries=[['Energy',result.fiveYearEnergy]]
  if(result.total!==null) entries.push(['Depreciation',result.depreciation],['Loan interest',result.interest],['Maintenance',result.maintenance],['Insurance',result.insurance],['Taxes and fees',result.fees],['Monthly loan payment',result.monthly])
  return entries
}
function refresh() {
  const scenario=values(find('scenario'))
  const records=[]
  const errors=[]
  try { renderSearch(scenario) } catch(error) {
    find('results').replaceChildren()
    find('searchStatus').textContent='Enter a valid driving and energy scenario to see ranked results.'
  }
  for(let i=0;i<2;i++) {
    const node=find('quote'+i)
    const vehicle=vehicles.find(item=>item.id===Number(node.querySelector('select').value))
    const quote=values(node)
    try {
      records.push({vehicle,result:calculate(vehicle,scenario,quote),quote})
    } catch(error) {
      records.push({vehicle,result:null,quote})
      errors.push('Vehicle '+columns[i]+': '+error.message)
    }
  }
  const totals=records.every(item=>item.result?.total!=null)
  const maximum=Math.max(1,...records.map(({result})=>totals?result.total:result?.fiveYearEnergy??0))
  find('feedback').textContent=errors.join(' ')
  find('comparison').innerHTML='<div class="compare-grid">'+records.map(({vehicle,result})=>{
    if(!result) return '<article class="estimate"><h3>'+vehicle.name+'</h3><p>Check the scenario or quote above.</p></article>'
    const keyMetric=totals?result.total:result.fiveYearEnergy
    const label=totals?'Five-year total':'Five-year energy estimate'
    const partial=result.total===null ? '<p>Fill every quote field, including zeros, for total cost.</p>' : ''
    const separate=!totals && result.total!==null ? '<p>Full estimate: <strong>'+usd(result.total)+'</strong></p>':''
    return `<article class="estimate">
      <h3>${vehicle.name}</h3><p>${label}</p><p class="money">${usd(keyMetric)}</p>
      <progress class="meter" value="${keyMetric}" max="${maximum}" aria-label="${vehicle.name} ${label}"></progress>
      ${partial}${separate}<dl>${costRows(result).map(([label,value])=>`<div><dt>${label}</dt><dd>${usd(value)}</dd></div>`).join('')}</dl>
      <a class="epa" href="${vehicle.source}">EPA efficiency source</a>
      </article>`
  }).join('')+'</div>'
  report={scenario,records}
  find('report').disabled=errors.length>0
}
find('discovery').addEventListener('submit',event=>{event.preventDefault();refresh()})
document.querySelector('.chips').addEventListener('click',event=>{
  if(!event.target.matches('[data-query]')) return
  find('query').value=event.target.dataset.query
  refresh()
})
let pickColumn=0
find('results').addEventListener('click',event=>{
  if(!event.target.matches('[data-pick]')) return
  const select=find('quote'+pickColumn).querySelector('select')
  select.value=event.target.dataset.pick
  select.dispatchEvent(new Event('change',{bubbles:true}))
  pickColumn=1-pickColumn
  select.focus()
})
find('costForm').addEventListener('submit',event=>event.preventDefault())
find('costForm').addEventListener('input',event=>{if(event.target.matches('input')) refresh()})
find('costForm').addEventListener('change',event=>{
  if(!event.target.matches('select')) return
  for(const input of event.target.closest('fieldset').querySelectorAll('input')) input.value=''
  refresh()
})
find('report').addEventListener('click',()=>{
  const {scenario,records}=report
  const text=[
    'Carify ownership estimates (USD)', '',
    ...energyFields.map(([id,name])=>name+': '+scenario[id]), '',
    ...records.flatMap(({vehicle,result,quote})=>[
      vehicle.year+' '+vehicle.name+' / '+vehicle.trim, efficiency(vehicle)+' (EPA: '+vehicle.source+')',
      ...quoteFields.map(([id,name])=>name+': '+(quote[id]===''?'Not supplied':quote[id])),
      ...costRows(result).map(([label,value])=>label+': '+usd(value)),
      'Five-year total: '+(result.total===null?'Incomplete quote':usd(result.total)), '',
    ]),
  ].join('\n')
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url
  link.download='carify-comparison.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
})
refresh()
