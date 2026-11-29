import type {Bench} from './bench.ts'
import type {Carry} from './station-layout.ts'
import art from '../../public/empire_modular/live-registration.json' with {type:'json'}

// Exact art registry recovered from the two-tier review. No context screenshot is used.
export const modularArt=art
export type SupplyKind='raw'|'panino'
export type SupplySeat={x:number;y:number;w:number;h:number;seat:number[]}
export const supplyKind=(station:'oven'|'press'):SupplyKind=>station==='oven'?'raw':'panino'
export const supplyRow=(kind:SupplyKind)=>art.center.rows.find(r=>r.id===(kind==='raw'?'cornetto':'panino'))!
export const supplySeats=(kind:SupplyKind)=>supplyRow(kind).slots
export function supplyBounds(kind:SupplyKind){
 const seats=supplySeats(kind),l=Math.min(...seats.map(p=>p.x)),r=Math.max(...seats.map(p=>p.x+p.w)),t=Math.min(...seats.map(p=>p.y)),b=Math.max(...seats.map(p=>p.y+p.h))
 return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t}
}
export function supplyOrigin(kind:SupplyKind,seat=0){const p=supplySeats(kind)[seat]??supplySeats(kind)[0];return {x:p.seat[0],y:p.seat[1]}}
export function nextSupplySeat(flights:readonly {food:SupplyKind;sourceSeat?:number}[],kind:SupplyKind,preferred?:number){
 const used=new Set(flights.filter(f=>f.food===kind).map(f=>f.sourceSeat??0))
 if(preferred!==undefined&&Number.isInteger(preferred)&&preferred>=0&&preferred<4&&!used.has(preferred))return preferred
 return [0,1,2,3].find(i=>!used.has(i))??0
}
export function supplyMask(g:Pick<Bench,'foodFlights'>,kind:SupplyKind,held:Carry|null=null){
 let mask=15
 for(const f of g.foodFlights)if(f.food===kind)mask&=~(1<<(f.sourceSeat??0))
 if(held?.kind==='supply'&&held.sourceSeat!==undefined&&supplyKind(held.station)===kind)mask&=~(1<<held.sourceSeat)
 return mask
}
export const dipFlavors=['strawberry','melted_chocolate','hazelnut','vanilla_bean'] as const
export type DipFlavor=typeof dipFlavors[number]
export const isDipFlavor=(v:unknown):v is DipFlavor=>typeof v==='string'&&(dipFlavors as readonly string[]).includes(v)
export const dippedFood=(v:DipFlavor)=>`dip_${v}` as const
export function dipFoodPath(food:string){const flavor=art.dip.flavors.find(f=>dippedFood(f.id as DipFlavor)===food);return flavor?'/empire_modular/'+flavor.sprite:null}
export const dipRect=art.dip.rect
export function dipPolygon(i:number){
 const [x,y,w,h]=dipRect,[nw,nh]=art.dip.nativeSize
 return art.dip.wellPolygons[i].map(([u,v])=>[x+u*w/nw,y+v*h/nh])
}
export function dipTouch(i:number){
 const points=dipPolygon(i),l=Math.min(...points.map(p=>p[0])),r=Math.max(...points.map(p=>p[0])),t=Math.min(...points.map(p=>p[1])),b=Math.max(...points.map(p=>p[1]))
 return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t,clip:`polygon(${points.map(([x,y])=>`${(x-l)/(r-l)*100}% ${(y-t)/(b-t)*100}%`).join(',')})`}
}
export function inDip(x:number,y:number){const [l,t,w,h]=dipRect;return x>=l&&x<l+w&&y>=t&&y<t+h}
export const microwave=art.microwave
export function microwaveTouch(){
 const {x,y,w,h}=microwave.hitbox
 return {x:x+w/2,y:y+h/2,w,h,clip:`polygon(${microwave.hitPolygon.map(([u,v])=>`${(u-x)/w*100}% ${(v-y)/h*100}%`).join(',')})`}
}
export function microLabel(g:Pick<Bench,'microwave'|'microReady'|'microDoorOpen'|'microLoaded'>){return g.microwave?'Warming cornetto':g.microReady?(g.microDoorOpen?'Collect warmed cornetto':'Open microwave'):g.microLoaded?'Start microwave':'Load cornetto into microwave'}
