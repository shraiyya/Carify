export const vehicles = [
  {id:47243,name:'Toyota Prius',trim:'2.0 L automatic',fuel:'Hybrid',body:'Hatchback',drive:'FWD',mpg:57},
  {id:47343,name:'Toyota Corolla',trim:'2.0 L automatic',fuel:'Gasoline',body:'Sedan',drive:'FWD',mpg:35},
  {id:47909,name:'Tesla Model 3',trim:'Standard RWD',fuel:'Electric',body:'Sedan',drive:'RWD',kwh:25},
  {id:46962,name:'Hyundai Ioniq 5',trim:'Long Range AWD',fuel:'Electric',body:'SUV',drive:'AWD',kwh:34},
  {id:47153,name:'Mazda CX-5',trim:'2.5 L turbo, 4WD',fuel:'Gasoline',body:'SUV',drive:'AWD',mpg:24},
  {id:47611,name:'Ford F-150',trim:'2.7 L turbo, 4WD',fuel:'Gasoline',body:'Truck',drive:'AWD',mpg:20},
  {id:47612,name:'Ford F-150 Hybrid',trim:'3.5 L turbo, 4WD',fuel:'Hybrid',body:'Truck',drive:'AWD',mpg:23},
].map(vehicle => ({...vehicle,year:2024,source:'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id='+vehicle.id}))

const terms = [
  ['Electric', 'ev|battery electric|electric|no gas|zero gas'],
  ['Hybrid','hybrid|hev'],
  ['Gasoline','gas only|gasoline|petrol|conventional gas'],
  ['SUV','suv|crossover'],
  ['Hatchback','hatchback|hatch'],
  ['Sedan','sedan|saloon'],
  ['Truck','pickup|truck|haul|towing|tow'],
  ['AWD','awd|4wd|4x4|all wheel drive|four wheel drive'],
  ['FWD','fwd|front wheel drive'],
  ['RWD','rwd|rear wheel drive'],
]
const fuelNames = ['Electric','Hybrid','Gasoline']
const formats = ['SUV','Hatchback','Sedan','Truck']
const drives = ['AWD','FWD','RWD']
const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()

// Expand controlled aliases, then apply structured filters and rank compatible records.
export function discover(query, scenario) {
  const text = normalize(query).slice(0,240)
  const normalizeWords = value => new Set(normalize(value).split(' '))
  const textWords = normalizeWords(text)
  const compare = /\b(compare|vs|versus|or|and)\b/.test(text)
  const preference = terms.filter(([, aliases])=>new RegExp('\\b(?:'+aliases+')\\b').test(text)).map(([label])=>label)
  const groups = [fuelNames,formats,drives].map(group=>preference.filter(label=>group.includes(label)))
  const named = vehicles.filter(v => text.includes(normalize(v.name.replace(' Hybrid',''))))
  const years = [...text.matchAll(/\b(20\d{2})\b/g)].map(m=>Number(m[1]))
  const namedMakes = new Set(vehicles.map(v=>v.name.split(' ')[0]).filter(make=>textWords.has(make.toLowerCase())))
  const unsupported = /\b(cheapest to buy|lease|safest|most reliable|reliability rating|third row|three row|7 seats|seven seats|budget|under \d+|top speed|quarter mile|autopilot|fastest|luxury|off road|motorcycle)\b/.test(text)
  const ranked = vehicles.flatMap(v=>{
    if(years.length && !years.includes(v.year)) return []
    if(namedMakes.size && !namedMakes.has(v.name.split(' ')[0])) return []
    if(named.length && !named.some(n=>n.id===v.id)) return []
    if(groups.some((group,i)=>group.length && !group.includes([v.fuel,v.body,v.drive][i]))) return []
    const reasons = preference.filter(label=>[v.fuel,v.body,v.drive].includes(label))
    return [{...v,reasons,annual:energyCost(v,scenario)}]
  }).sort((a,b)=>a.annual-b.annual)
  const recognized = named.length || namedMakes.size || preference.length || years.length
    || /\b(fuel|energy|drive|gas|charge|charging|commute|efficient|efficiency|economy)\b/.test(text)
  const flags = [unsupported?'Some requested attributes are outside this catalog. Check each result against your needs.':'']
  if(groups.some(group=>group.length>1) && !compare) flags.push('Multiple preferences within one category are treated as alternatives.')
  if(!recognized && text) return {results:[],message:'Try a model name, powertrain, body style or drivetrain.'}
  return {results:ranked,message:flags.filter(Boolean).join(' ')}
}

export function literalSearch(query, scenario) {
  const tokens = normalize(query).split(' ').filter(Boolean)
  return vehicles.map(v=>{
    const fields=normalize([v.name,v.body,v.fuel,v.drive,v.year,v.trim].join(' '))
    return {...v, annual:energyCost(v,scenario), hits:tokens.filter(token=>fields.split(' ').includes(token)).length}
  }).filter(v=>v.hits).sort((a,b)=>b.hits-a.hits || a.annual-b.annual)
}

function number(value, label, max) {
  if (value === '' || value === null || !Number.isFinite(Number(value)) || Number(value)<0 || Number(value)>max)
    throw new RangeError(label+' must be between 0 and '+max+'.')
  return Number(value)
}

export function energyCost(vehicle, scenario) {
  const miles = number(scenario.miles,'Annual miles',100000)
  if (vehicle.kwh) {
    const share = number(scenario.publicShare,'Public charging share',100)/100
    const rate = (1-share)*number(scenario.home,'Home electricity rate',10) + share*number(scenario.public,'Public charging rate',10)
    return miles*vehicle.kwh/100*rate
  }
  return miles/vehicle.mpg*number(scenario.gas,'Gas price',50)
}

export function calculate(vehicle, scenario, quote) {
  const fiveYearEnergy = energyCost(vehicle,scenario)*5
  if (Object.values(quote).some(value=>value==='')) return {fiveYearEnergy,total:null}
  const price=number(quote.price,'Purchase price',1000000)
  const resale=number(quote.resale,'Resale value',1000000)
  const down=number(quote.down,'Down payment',1000000)
  const apr=number(quote.apr,'APR',50)
  const term=number(quote.term,'Loan term',60)
  if(down>price) throw new RangeError('Down payment exceeds purchase price.')
  if(resale>price) throw new RangeError('Resale estimate exceeds purchase price.')
  if(!Number.isInteger(term)) throw new RangeError('Loan term must be a whole number.')
  const principal=price-down
  if(principal && !term) throw new RangeError('Enter a loan term from 1 to 60 months, or enter the full price as down payment.')
  const rate=apr/1200
  const monthly=principal ? (rate ? principal*rate/-Math.expm1(-term*Math.log1p(rate)) : principal/term) : 0
  const interest=Math.max(0,monthly*term-principal)
  const maintenance=number(quote.maintenance,'Annual maintenance',100000)*5
  const insurance=number(quote.insurance,'Annual insurance',100000)*5
  const fees=number(quote.fees,'Taxes and fees',100000)
  const depreciation=price-resale
  const total=depreciation+fiveYearEnergy+insurance+maintenance+fees+interest
  return {fiveYearEnergy,depreciation,interest,monthly,maintenance,insurance,fees,total}
}
