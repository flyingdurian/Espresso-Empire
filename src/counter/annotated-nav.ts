import type {Config,Order} from './bench.ts'
import type {Area} from './counter-travel.ts'
import {neutralTravelOrigin} from './gesture-ownership.ts'
export const reviewAreas:Area[]=['Door','Window','Kitchen']
export const lineX=[605,747,889,1031] as const
export function reviewFrontConfig(cfg:Config):Config{
 const next=structuredClone(cfg);next.stations.turn=.20
 next.orders=next.orders.map((o,i)=>({...o,end:'Door',spot:i%4,frontLine:true,queueDepth:Math.floor(i/4),ageGroup:o.ageGroup}))
 // Only live playtest orders change: exercise the newly wired food and finishing mechanics.
 const pastry=next.orders.findIndex(o=>o.food==='baked');const second=next.orders.findIndex((o,i)=>i!==pastry&&o.food==='baked');if(second>=0)next.orders[second].food='dip_hazelnut'
 const plain=next.orders.findIndex(o=>o.food==='grilled');if(plain>=0)next.orders[plain].food='aioli'
 for(const [drink,topping] of [['frappe','whiteChocolateDrizzle'],['cappuccino','honeyDrizzle']] as const){const o=next.orders.find(o=>o.drink===drink&&!o.toppings?.length);if(o)o.toppings=[topping]}
 return next
}
export function reviewOrderX(o:Pick<Order,'spot'|'frontLine'>,legacy:number[]){return o.frontLine?(lineX[o.spot]??lineX[0]):legacy[o.spot]}
export function reviewKey(view:Area,key:string):Area|undefined{switch(key.toLowerCase()){case 'a':return view==='Window'?'Door':undefined;case 'd':return view==='Door'?'Window':undefined;case 's':return view!=='Kitchen'?'Kitchen':undefined;case 'w':return view!=='Door'?'Door':undefined}}
export function reviewSwipe(view:Area,dx1:number,dy1:number,dx2:number,dy2:number):Area|undefined{if(Math.sign(dx1)!==Math.sign(dx2)||Math.min(Math.abs(dx1),Math.abs(dx2))<34||Math.abs(dx1)<1.5*Math.abs(dy1)||Math.abs(dx2)<1.5*Math.abs(dy2))return;return reviewKey(view,dx1<0?'d':'a')}
export function bindReviewNav(surface:HTMLElement,slider:HTMLInputElement|null|undefined,view:()=>Area,blocked:()=>boolean,go:(v:Area)=>void,cancelLegacy:()=>void){
 type Start={x:number;y:number;dx:number;dy:number}
 const touches=new Map<number,Start>();let suppressUntil=0,sliding=false
 const cancel=()=>{touches.clear();sliding=false}
 const refresh=()=>{if(!slider)return;if(!sliding)slider.value=String(reviewAreas.indexOf(view()));slider.setAttribute('aria-valuetext',view()==='Door'?'Front':view()==='Window'?'Side':'Kitchen');slider.disabled=blocked()}
 const navigate=(to:Area|undefined)=>{if(!to||blocked()||to===view())return;cancelLegacy();go(to)}
 if(slider){slider.addEventListener('pointerdown',()=>{sliding=true});slider.addEventListener('pointercancel',()=>{sliding=false;refresh()});slider.addEventListener('change',()=>{const to=reviewAreas[Number(slider.value)];sliding=false;navigate(to);refresh()});slider.addEventListener('pointerup',()=>{sliding=false})}
 window.addEventListener('keydown',e=>{if(e.repeat||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||blocked()||(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable],dialog')))return;const to=reviewKey(view(),e.key);if(to){e.preventDefault();navigate(to)}})
 surface.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||blocked()||!neutralTravelOrigin(e.target as Element|null)){if(e.pointerType==='touch')touches.clear();return}if(touches.size>=2){touches.clear();return}touches.set(e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0})})
 surface.addEventListener('pointermove',e=>{const a=touches.get(e.pointerId);if(!a||blocked())return;a.dx=e.clientX-a.x;a.dy=e.clientY-a.y;if(touches.size!==2)return;const [first,second]=[...touches.values()];const to=reviewSwipe(view(),first.dx,first.dy,second.dx,second.dy);if(to){touches.clear();suppressUntil=performance.now()+350;navigate(to)}})
 const end=(e:PointerEvent)=>{if(touches.has(e.pointerId))touches.clear()}
 surface.addEventListener('pointerup',end);surface.addEventListener('pointercancel',end);surface.addEventListener('lostpointercapture',end);surface.addEventListener('pointerleave',end)
 surface.addEventListener('click',e=>{if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true)
 window.addEventListener('blur',cancel);refresh();return {refresh,cancel}
}
