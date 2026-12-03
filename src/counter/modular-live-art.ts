import type {Bench} from './bench.ts'
import type {Carry} from './station-layout.ts'
import {modularArt,pantryRow,supplyMask,dippedFood,dipPose,dipPastryLength,dipPolygon,type DipFlavor} from './modular-live.ts'

import {frontFoodSeat} from './service-pass.ts'

type Paint=(key:string,x:number,y:number,w:number,h:number)=>void
type Prop=(key:string,x:number,y:number,h:number,angle?:number,alpha?:number)=>void
type Layer=(key:string,x:number,y:number,w:number,h:number,paint:()=>void)=>void
type Preview={selected:string;state:string}|null
const smooth=(v:number)=>{const p=Math.max(0,Math.min(1,v));return p*p*(3-2*p)}
const rect=(r:number[]):[number,number,number,number]=>[r[0],r[1],r[2],r[3]]
const path=(ctx:CanvasRenderingContext2D,p:number[][])=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
export function makeModularLive(ctx:()=>CanvasRenderingContext2D,image:Paint,prop:Prop,layer:Layer){
 let hover=false
 const covers=new WeakMap<Bench,{from:number;target:number;at:number}>()
 function center(g:Bench,held:Carry|null,preview:Preview){
  const c=modularArt.pantry,b=rect(c.rect),pen=ctx()
  // Guard is outside tuner transforms: no part of this layer may touch bay four.
  pen.save();pen.beginPath();pen.rect(...b);pen.clip()
  try{
   layer('kitchen/divider',...b,()=>image(c.states.empty,...b))
   for(const kind of ['panino','raw'] as const){
    const row=pantryRow(kind),id='kitchen/'+row.id
    let mask=supplyMask(g,kind,held)
    if(preview?.selected===id||preview?.selected==='kitchen/divider')mask=preview.state==='empty'?0:preview.state==='working'?3:preview.state==='full'?15:mask
    const key=(row.states as Record<string,string>)[String(mask)]
    layer(id,...b,()=>image(key,...b))
   }
  }finally{pen.restore()}
 }
 function dip(g:Bench,t:number,preview:Preview,held:Carry|null=null){
  const d=modularArt.dip,b=rect(d.rect),[x,y,w,h]=b,[nw,nh]=d.nativeSize,sx=w/nw,sy=h/nh,pen=ctx()
  const empty=preview?.selected==='dip/station'&&preview.state==='empty'
  const target=empty?0:Number(hover||!!g.dipJob||preview?.selected==='dip/station'&&preview.state==='working')
  const old=covers.get(g)??{from:0,target:0,at:t}
  const amount=(s:typeof old)=>s.from+(s.target-s.from)*smooth((t-s.at)*g.data.tickMs/d.slideMs)
  let current=amount(old)
  if(old.target!==target){covers.set(g,{from:current,target,at:t})}else covers.set(g,old)
  if(preview?.selected==='dip/station')current=target
  layer('dip/station',...b,()=>image(d.states[empty?'empty':'filled'],...b))
  if(current<1){pen.save();try{path(pen,d.coverClipNative.map(([u,v])=>[x+u*sx,y+v*sy]));pen.clip();pen.globalAlpha=Math.min(1,(1-current)*5);layer('dip/glass',...b,()=>image(d.cover,x+d.slideVectorNative[0]*sx*current,y+d.slideVectorNative[1]*sy*current,w,h))}finally{pen.restore()}}
  if(current>.78){pen.save();try{pen.globalAlpha=Math.min(1,(current-.78)/.22);layer('dip/glass-parked',...b,()=>image(d.coverParked,...b))}finally{pen.restore()}}
  const job=g.dipJob
  if(job&&!empty&&t>=job.start&&!(g.dipReady&&held?.kind==='food'&&held.slot===g.dipPickupSlot)){
   const i=d.flavors.findIndex(f=>f.id===job.flavor),p=Math.max(0,Math.min(1,(t-job.start)/Math.max(1,job.end-job.start)))
   const pose=dipPose(job.flavor,p,frontFoodSeat(job.sourceSlot??0,g.towel.length)),key=pose.dipped?dippedFood(job.flavor):'baked'
   pen.save();try{
    if(pose.clip){pen.beginPath();pen.rect(0,0,1672,pose.surface);pen.clip()}
    layer('dip/pastry',pose.x-dipPastryLength/2,pose.y-pose.foodH/2,dipPastryLength,pose.foodH,()=>{pen.save();pen.translate(pose.x,pose.y);pen.rotate(pose.angle);image(key,-dipPastryLength/2,-pose.foodH/2,dipPastryLength,pose.foodH);pen.restore()})
   }finally{pen.restore()}
   if(pose.clip)layer('dip/front-lip',...b,()=>image(d.lip,...b))
   if(pose.splash>.005){
    const c=d.flavors[i].color,amount=pose.splash
    pen.save();pen.globalAlpha=amount*.82;pen.fillStyle=c;pen.strokeStyle=c;pen.lineWidth=1.3
    // Ripples stay on the selected well; small droplets rise just above its surface.
    pen.save();path(pen,dipPolygon(i));pen.clip();pen.beginPath();pen.ellipse(pose.x,pose.surface,7+12*amount,2+2*amount,0,0,Math.PI*2);pen.stroke();pen.restore()
    for(let n=0;n<5;n++){const u=n-2;pen.beginPath();pen.ellipse(pose.x+u*(4+5*amount),pose.surface-2-(9-Math.abs(u)*1.6)*amount,1.2+.3*(n%2),2.1,.25*u,0,Math.PI*2);pen.fill()}
    pen.restore()
   }
  }
 }

 function micro(g:Bench,t:number){
  const m=modularArt.microwave,b=rect(m.rect),pen=ctx()
  const state=g.microwave?'heating':g.microReady&&!g.microDoorOpen?'done':'open'
  layer('microwave',...b,()=>{image(m.surround,...b);image(m.assets[state],...b)
   if(!g.microLoaded&&!g.microReady&&!g.microwave)return
   const [x,y]=m.itemSeat,[w,h]=m.itemSize
   const seconds=g.microwave?Math.max(0,(t-g.microwave.start)*g.data.tickMs/1000):g.microReady?g.data.stations.microwave:0
   const angle=seconds*Math.PI*2/7.5 // continuous turntable, ~8 rpm; no frame snapping
   pen.save();try{
    path(pen,m.windows[state==='open'?'open':'closed']);pen.clip();pen.translate(x,y);pen.transform(1,-.91,0,1,0,0)
    pen.globalAlpha=state==='open'?1:.82
    // Turntable lies on the same sheared plane as the cavity. Food itself stays upright.
    pen.fillStyle='rgba(35,29,23,.42)';pen.beginPath();pen.ellipse(0,1,w*.55,h*.20,0,0,Math.PI*2);pen.fill()
    pen.strokeStyle='rgba(210,201,180,.48)';pen.lineWidth=.7;pen.beginPath();pen.ellipse(0,1,w*.55,h*.20,0,0,Math.PI*2);pen.stroke()
    pen.save();pen.translate(Math.cos(angle)*1.2,Math.sin(angle)*.65);pen.scale(1-.21*(1-Math.abs(Math.cos(angle))),1);pen.rotate(Math.sin(angle)*.10)
    image(g.microReady?'baked':'raw',-w/2,-h*.80,w,h*.80);pen.restore()
    if(state!=='open'){pen.fillStyle='rgba(58,40,26,.10)';pen.fillRect(-w/2,-h,w,h*1.2)}
   }finally{pen.restore()}
  })
 }
 return {center,dip,micro,setDipHover:(value:boolean)=>{hover=value}}
}
