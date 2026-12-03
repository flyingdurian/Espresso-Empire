import type {Bench} from './bench.ts'
import {frontGalley} from './galley-layout.ts'
import {frontHot,frontPressPoint} from './hot-appliance.ts'
import {rear,rearOven,rearPress} from './rear-layout.ts'
import {iceTouch} from './ice-service.ts'
import {heads,milkSpouts,citrusPress,cupsX} from './station-layout.ts'
export type TimedAction={id:string;name:string;x:number;y:number;start:number;end:number;face?:{w:number;h:number;shear?:number};key?:string}
type Cycle={start:number;end:number}
/** Existing microwave LCD is too narrow and oblique at 736px; citrus face is behind the jug. Keep their established status badges until re-art. */
export const equipmentTimerBlockers={micro:'Existing oblique LCD cannot fit a readable countdown at native size.',citrus:'The attached juice jug covers the only usable housing face.'} as const
/** All clocks follow their actual simulation cycles. No new independent countdowns. */
export function actionTimers(g:Bench,kitchen=g.kitchen):TimedAction[]{
 const out:TimedAction[]=[]
 const add=(id:string,name:string,job:Cycle|null|undefined,x:number,y:number,face?:TimedAction['face'],key?:string)=>{if(job)out.push({id,name,x,y,start:job.start,end:job.end,face,key})}
 add('tea','Tea',g.brew,kitchen?rear.tea.x:frontGalley.tea.x,kitchen?530:394,kitchen?{w:52,h:23}:{w:36,h:15})
 add('blend','Blend',g.blend,kitchen?rear.blend.x:frontGalley.blend.x,kitchen?529:396,kitchen?{w:52,h:23}:{w:37,h:15})
 add('compact','Compact',g.compacting,kitchen?rear.bin.x-8:464,kitchen?829:849,{w:53,h:25})
 if(kitchen)add('wash','Wash',g.wash,156,747,{w:56,h:23})
 if(!kitchen){
  add('grinder','Grind',g.grind,255,330,{w:32,h:20})
  add('micro','Warm',g.microwave,1155,193)
  add('refill','Refill',g.milkRefill,1188,192)
  add('ice-refill','Ice',g.iceRefill,iceTouch.x,iceTouch.y-15)
  add('citrus','Juice',g.citrus,citrusPress.x,638)
  g.groups.forEach((group,i)=>add('pull/'+i,group.extraction?.shot==='short'?'Short':'Shot',group.extraction,heads[i],466,undefined,'pull/'+i+'/'+group.extraction?.shot))
  for(const kind of ['silky','airy'] as const)add('steam/'+kind,'Steam',g.steamJobs[kind],milkSpouts[kind].x,265,undefined,'steam/'+kind)
  for(const p of g.pours){const labels:Partial<Record<typeof p.action,string>>={water:'Water'};const name=labels[p.action];if(name)add('pour/'+p.slot,name,p,cupsX[p.slot],561)}
 }
 // Each oven rack has a separate display on the upper fascia, and each press plate on its own base.
 for(const station of ['oven','press'] as const){
  const slots=station==='oven'?g.ovenSlots:g.pressSlots,box=kitchen?(station==='oven'?rearOven:rearPress):frontHot[station]
  slots.forEach((s,i)=>{const x=box.x+box.w*(i+.5)/slots.length,y=box.y+box.h*(station==='oven'?.116:.855)
   const p=station==='press'&&!kitchen?frontPressPoint(x,y):{x,y}
   add(station+'/'+i,station==='oven'?'Bake':'Grill',s.cook,p.x,p.y,{w:Math.min(kitchen?56:38,box.w/slots.length-8),h:kitchen?23:15,shear:station==='press'&&!kitchen?.10:0})
  })
 }
 return out
}
export function timerProgress(job:Pick<TimedAction,'start'|'end'>,tick:number,tickMs:number){
 const duration=Math.max(1,job.end-job.start),remaining=Math.min(duration,Math.max(0,job.end-tick))
 return {seconds:Math.ceil(remaining*tickMs/1000),fraction:Math.max(0,Math.min(1,1-remaining/duration))}
}
export function keyCountdowns(g:Bench,t:number){
 const result=new Map<string,string>()
 for(const job of actionTimers(g,false)){if(!job.key||t<job.start)continue;const {seconds}=timerProgress(job,t,g.data.tickMs);if(seconds)result.set(job.key,String(seconds).padStart(2,'0'))}
 return result
}
/** Physical key face remains the same button and hitbox. Only its active face changes. */
export function updateEquipmentKeys(root:HTMLElement,g:Bench,t:number){
 const values=g.kitchen?new Map<string,string>():keyCountdowns(g,t)
 for(const button of root.querySelectorAll<HTMLElement>('[data-equipment-clock]')){
  const value=values.get(button.dataset.equipmentClock??'')??''
  if(button.dataset.countdown!==value)button.dataset.countdown=value
 }
}
function digitalFace(ctx:CanvasRenderingContext2D,job:TimedAction,seconds:number,fraction:number){
 const {w,h,shear=0}=job.face!;ctx.save();ctx.translate(job.x,job.y);if(shear)ctx.transform(1,shear,0,1,0,0)
 ctx.fillStyle='#a28a65';ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,2);ctx.fill()
 ctx.fillStyle='#17201c';ctx.beginPath();ctx.roundRect(-w/2+1.2,-h/2+1.2,w-2.4,h-2.4,1.4);ctx.fill()
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${Math.floor(h*.78)}px monospace`;ctx.fillStyle='#d8f6a7';ctx.fillText(String(seconds).padStart(2,'0'),0,-.25,w-4)
 ctx.fillStyle='#8cba65';ctx.fillRect(-w/2+3,h/2-2.4,(w-6)*fraction,.8);ctx.restore()
}
export function drawActionTimers(ctx:CanvasRenderingContext2D,g:Bench,t:number,kitchen:boolean){
 for(const job of actionTimers(g,kitchen)){
  const {seconds,fraction}=timerProgress(job,t,g.data.tickMs);if(t<job.start||!seconds||job.key)continue
  if(job.face){digitalFace(ctx,job,seconds,fraction);continue}
  // Retain existing status readout for blocked appliances and non-equipment actions.
  const w=49,h=27;ctx.save();ctx.translate(job.x,job.y)
  ctx.fillStyle='#30271e';ctx.strokeStyle='#c6a66e';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,4);ctx.fill();ctx.stroke()
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f9e9bf';ctx.font='700 16px system-ui';ctx.fillText(`${seconds}s`,0,-1);ctx.fillStyle='#e4c383';ctx.fillRect(-w/2+4,h/2-4,(w-8)*fraction,2);ctx.restore()
 }
}
