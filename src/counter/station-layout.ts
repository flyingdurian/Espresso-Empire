import {pocketSeat,reserveHead} from './service-pass.ts'
import type {Cup,Size,Drink} from './bench.ts'
import {cupColumns} from './cup-stack-spec.ts'
import {supplyOrigin} from './modular-live.ts'
export const stage={w:1672,h:941}
export const heads=[134,263,393]
export const brewPoint=(head:number,lane:number)=>head===reserveHead?pocketSeat('shots',lane):({x:heads[head]+(lane?26:-25),y:594})
export const cupsX=[713,837]
export const serveX=[736,994]
export const foodX=[951,1037]
export type Holder={cup:Cup;size:Size;x:number;y:number;h:number;w:number}
// Stock column anchors are separate from the original active-drink heights.
export const holders:Holder[]=cupColumns.map(c=>({cup:c.cup,size:c.size,x:c.x,y:c.y,
 h:({demi:87.75,mug:93.15,glass:87.75,bowl:70.2,tall:87.75,paper:c.size==='Large'?104.8:98,clear:c.size==='Large'?104.8:98})[c.cup]*(c.activeScale??1),
 w:c.cup==='paper'||c.cup==='clear'?85:64}))
export function vesselHeight(cup:Cup,size:Size){
 const h=holders.find(v=>v.cup===cup&&(v.size===size||cup!=='paper'&&cup!=='clear'))
 return h?.h??holders.find(v=>v.cup===cup)!.h
}
export const milkSpouts={silky:{x:1165,y:372},airy:{x:1220,y:372}}
// Two rows of three; supply actions remain one per stocked category.
export const miniRack=[
 {x:1489,y:207,food:'madeleine'},{x:1554,y:193,food:'cookie'},{x:1619,y:179,food:'chips'},
 {x:1489,y:250,food:'raw'},{x:1554,y:236,food:'brownie'},{x:1619,y:222,food:'panino'}
] as const
export const foodBins={raw:supplyOrigin('raw'),panino:supplyOrigin('panino')}
export const fridge={x:1559,y:306,w:181,h:108}
export const ounces=(size:Size)=>size==='Large'?'16 oz':'8 oz'
export function cupArt(c:Drink){
 if(c.lid)return c.cup+(c.add.includes('tea')?'-tea-lid':'-lid')
 if(c.add.includes('tea')&&['tall','clear'].includes(c.cup))return c.cup+'-tea'
 if(c.cup==='bowl'&&c.add.includes('milk')&&!c.add.includes('foam'))return 'bowl-milk'
 if(c.add.some(a=>a!=='ice'))return c.cup+'-full'
 return c.cup+(c.poured?'-shot':'-empty')
}

export const syrupKeys=['caramel','cocoa','vanilla','matcha','cherry'] as const
export type Syrup=typeof syrupKeys[number]
export function isSyrup(k:string):k is Syrup{return (syrupKeys as readonly string[]).includes(k)}
export const citrusPress={x:1605,y:775,w:97,h:185,carafe:{x:1600,y:761,h:76}}
export const finishSources={coldmilk:{x:1169,y:726,h:116.875},caramel:{x:579.96,y:450.29,h:55},cocoa:{x:621.32,y:450.29,h:55},vanilla:{x:662.68,y:450.29,h:55},matcha:{x:704.04,y:450.29,h:55},cherry:{x:1050,y:454,h:55}} as const

// Dedicated finishing row above the shot rack, outside saucer and espresso targets.
export const toppingSources={strawberryDrizzle:{x:621.32,y:519.29,w:30,h:55},caramelDrizzle:{x:579.96,y:519.29,w:30,h:55},cinnamonDust:{x:1030,y:465,w:28,h:42},cocoaDust:{x:1071,y:465,w:28,h:42},whiteChocolateDrizzle:{x:662.68,y:519.29,w:30,h:55},honeyDrizzle:{x:704.04,y:519.29,w:30,h:55}} as const
export const toppingAsset={strawberryDrizzle:'empire_strawberry_drizzle',caramelDrizzle:'empire_caramel_drizzle',cinnamonDust:'empire_cinnamon_dust',cocoaDust:'empire_cocoa_dust',whiteChocolateDrizzle:'empire_lock_sauce_white_chocolate_mocha',honeyDrizzle:'empire_lock_sauce_honey'} as const
// Seat opaque feet on y=162; compensate for each authored sprite's transparent tail.
export const beanBags=[{key:'bean-ivory',x:82,y:171,h:96},{key:'bean-umber',x:200,y:171,h:96},{key:'bean-charcoal',x:316,y:171,h:96},{key:'bean-teal',x:429,y:174,h:96}]
export type HotStation='press'|'oven'
export type Carry={kind:'supply';station:HotStation;sourceSeat?:number}|{kind:'bakedSlot';station:HotStation;slot:number}|{kind:'pesto';spread?:import('./bench.ts').Spread}|{kind:'pot';head:number;lane:number}|{kind:'cup'|'food';slot:number}|{kind:'holder';index:number}|{kind:'juicePitcher';from:number}|{kind:'add';add:import('./bench.ts').Add;pitcher?:number}|{kind:'handle';head?:number}|{kind:'tamper'}|{kind:'beans';bag:number}
export const stageCupY=669
