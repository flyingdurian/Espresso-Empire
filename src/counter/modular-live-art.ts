import type {Bench} from './bench.ts'
import type {Carry} from './station-layout.ts'
import {modularArt,supplyRow,supplyMask,dippedFood,type DipFlavor} from './modular-live.ts'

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
  const c=modularArt.center,b=rect(c.rect),pen=ctx()
  // Guard is outside tuner transforms: no part of this layer may touch bay four.
  pen.save();pen.beginPath();pen.rect(...b);pen.clip()
  try{
   layer('kitchen/divider',...b,()=>image(c.states.empty,...b))
   for(const kind of ['panino','raw'] as const){
    const row=supplyRow(kind),id='kitchen/'+row.id
    let mask=supplyMask(g,kind,held)
    if(preview?.selected===id||preview?.selected==='kitchen/divider')mask=preview.state==='empty'?0:preview.state==='working'?3:preview.state==='full'?15:mask
    const key=(row.states as Record<string,string>)[String(mask)]
    layer(id,...b,()=>image(key,...b))
   }
  }finally{pen.restore()}
 }
 function dip(g:Bench,t:number,preview:Preview){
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
  if(job&&!empty&&t>=job.start){const i=d.flavors.findIndex(f=>f.id===job.flavor),[u,v]=d.wellCenters[i],p=Math.max(0,Math.min(1,(t-job.start)/Math.max(1,job.end-job.start))),cx=x+u*sx,cy=y+v*sy-20+22*(t>=job.end?.30:Math.sin(Math.PI*p))
   // The original baked item is held by the station until the single result is collected.
   const key=p<.5?'baked':dippedFood(job.flavor)
   layer('dip/pastry',cx-33,cy-42,66,42,()=>prop(key,cx,cy,42,-.39))
   layer('dip/front-lip',...b,()=>image(d.lip,...b))
  }
 }
 function micro(g:Bench,t:number){
  const m=modularArt.microwave,b=rect(m.rect),pen=ctx()
  const state=g.microwave?'heating':g.microReady&&!g.microDoorOpen?'done':'open'
  layer('microwave',...b,()=>{image(m.surround,...b);image(m.assets[state],...b)
   if(!g.microLoaded&&!g.microReady&&!g.microwave)return
   const [x,y]=m.itemSeat,[w,h]=m.itemSize,angle=g.microwave?(t-g.microwave.start)*g.data.tickMs/550:g.microReady?g.ticks(g.data.stations.microwave)*g.data.tickMs/550:0
   pen.save();try{path(pen,m.windows[state==='open'?'open':'closed']);pen.clip();pen.translate(x,y);pen.scale(1,.65);pen.rotate(angle);pen.globalAlpha=state==='open'?1:.86;prop(g.microReady?'baked':'raw',0,h/2,h)}finally{pen.restore()}
  })
 }
 return {center,dip,micro,setDipHover:(value:boolean)=>{hover=value}}
}
