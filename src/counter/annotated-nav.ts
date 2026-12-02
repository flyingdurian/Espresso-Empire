import type {Config,Order} from './bench.ts'
import type {Area} from './counter-travel.ts'
export const reviewAreas:Area[]=['Door','Window','Kitchen']
export const lineX=[605,747,889,1031] as const
export function reviewFrontConfig(cfg:Config):Config{
const next=structuredClone(cfg)
next.stations.turn=.20
next.orders=next.orders.map((o,i)=>({...o,end:'Door',spot:i%4,frontLine:true,queueDepth:Math.floor(i/4)}))
return next
}
export function reviewOrderX(o:Pick<Order,'spot'|'frontLine'>,legacy:number[]){
return o.frontLine?(lineX[o.spot]??lineX[0]):legacy[o.spot]
}
export function reviewKey(view:Area,key:string):Area|undefined{
switch(key.toLowerCase()){
case 'a':return view==='Window'?'Door':undefined
case 'd':return view==='Door'?'Window':undefined
case 's':return view!=='Kitchen'?'Kitchen':undefined
case 'w':return view!=='Door'?'Door':undefined
}
}
export function reviewSwipe(view:Area,dx1:number,dy1:number,dx2:number,dy2:number):Area|undefined{
if(Math.sign(dx1)!==Math.sign(dx2)||Math.min(Math.abs(dx1),Math.abs(dx2))<34||Math.abs(dx1)<1.5*Math.abs(dy1)||Math.abs(dx2)<1.5*Math.abs(dy2))return
return reviewKey(view,dx1<0?'d':'a')
}
export function bindReviewNav(surface:HTMLElement,slider:HTMLInputElement|null|undefined,view:()=>Area,blocked:()=>boolean,go:(v:Area)=>void,cancelLegacy:()=>void){
type Start={id:number;x:number;y:number}
let pair:[Start,Start]|null=null,finished=false
const cancel=()=>{pair=null;finished=false}
const refresh=()=>{
if(!slider)return
slider.value=String(reviewAreas.indexOf(view()))
slider.setAttribute('aria-valuetext',view()==='Door'?'Front':view()==='Window'?'Side':'Kitchen')
slider.disabled=blocked()
}
if(slider){
slider.addEventListener('change',()=>{const to=reviewAreas[Number(slider.value)];if(to&&!blocked()&&to!==view())go(to);refresh()})
}
window.addEventListener('keydown',e=>{
if(e.repeat||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||blocked()||(e.target instanceof Element&&e.target.closest('input,textarea,select,button,[contenteditable],dialog')))return
const to=reviewKey(view(),e.key)
if(to&&to!==view()){e.preventDefault();cancelLegacy();go(to)}
})
surface.addEventListener('pointerdown',e=>{
if(e.pointerType!=='touch'||blocked())return
if(finished){if(!pair)finished=false;return}
if(!pair)pair=[{id:e.pointerId,x:e.clientX,y:e.clientY},{id:-1,x:0,y:0}]
else if(pair[1].id<0)pair[1]={id:e.pointerId,x:e.clientX,y:0}
else cancel()
})
const onMove=(e:PointerEvent)=>{
if(!pair||e.pointerType!=='touch'||blocked())return
if(pair[0].id===e.pointerId){const dx=e.clientX-pair[0].x,dy=e.clientY-pair[0].y;if(pair[1].id<0&&Math.hypot(dx,dy)>=34){const to=reviewKey(view(),dx<0?'d':'a');if(to&&to!==view()){finished=true;pair=null;cancelLegacy();go(to)}}}
}
const onEnd=(e:PointerEvent)=>{
if(e.pointerType!=='touch')return
if(pair&&(pair[0].id===e.pointerId||pair[1].id===e.pointerId))pair=null
if(finished)finished=false
}
surface.addEventListener('pointermove',onMove)
surface.addEventListener('pointerup',onEnd)
surface.addEventListener('pointercancel',cancel)
refresh()
return {refresh,cancel}
}
