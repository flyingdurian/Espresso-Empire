import type { Group, Shot } from './bench.ts'
import { brewPoint, heads } from './station-layout.ts'
import {drawLiquidJet,shotFillProgress} from './liquid-vfx.ts'
import { phase } from './drink-motion.ts'

type ImagePainter=(key:string,x:number,y:number,w:number,h:number)=>void
export const espressoParts=['brass-group','manometer','hot-spigot','shot-glass']
export const glassHeight=39
export const glassAspect=208/224
export function doseVolume(shot:Shot|null){return shot ? .97 : 0}

/** The transparent beaker, coffee body and crema share a transform everywhere it is handled. */
export function shotGlass(ctx:CanvasRenderingContext2D,image:ImagePainter,x:number,y:number,h:number,angle:number,amount:number,shot:Shot|null,time?:number){
 const w=h*glassAspect
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.translate(-w/2,-h);ctx.scale(w,h)
 image('shot-glass',0,0,1,1)
 const short=shot==='short'
 const left=.16,right=.84,bottom=.91,cx=.5,rx=(right-left)/2
 if(amount>.004){
  const fill=Math.min(1,amount),top=bottom-.75*fill
  const rimLeft=.065,rimRight=.935
  const fillRx=rx+(rimRight-rimLeft-2*rx)/2*Math.max(0,(bottom-top)/(bottom-.13))
  ctx.save()
  ctx.beginPath();ctx.moveTo(rimLeft,.13);ctx.lineTo(left,bottom)
  ctx.bezierCurveTo(left+.06,bottom+.062,right-.06,bottom+.062,right,bottom)
  ctx.lineTo(rimRight,.13);ctx.closePath();ctx.clip()
  const body=ctx.createLinearGradient(0,top,0,bottom+.075)
  body.addColorStop(0,short?'#c7833b':'#5d2d1a')
  body.addColorStop(.18,short?'#a55d28':'#34170f')
  body.addColorStop(.55,short?'#7e3e1d':'#1b0d0a')
  body.addColorStop(.86,short?'#8e4721':'#2b140d')
  body.addColorStop(1,short?'#b76a33':'#4e2417')
  ctx.fillStyle=body;ctx.fillRect(rimLeft,top,rimRight-rimLeft,1-top)
  const plume=ctx.createLinearGradient(0,top,0,bottom)
  plume.addColorStop(0,'rgba(255,240,219,.18)');plume.addColorStop(.45,'rgba(255,240,219,.04)');plume.addColorStop(1,'rgba(255,240,219,0)')
  ctx.fillStyle=plume;ctx.fillRect(rimLeft,top,rimRight-rimLeft,1-top)
  const crema=ctx.createRadialGradient(cx-.05,top-.01,0,cx,top,fillRx*1.2)
  crema.addColorStop(0,short?'#f0c17b':'#bf7d49')
  crema.addColorStop(.58,short?'#dca262':'#9f6038')
  crema.addColorStop(1,short?'#bc7a40':'#74402a')
  ctx.beginPath();ctx.ellipse(cx,top,fillRx,.04,0,0,Math.PI*2);ctx.fillStyle=crema;ctx.fill()
  ctx.beginPath();ctx.ellipse(cx+.018,top-.003,fillRx*.72,.02,0,0,Math.PI*2);ctx.fillStyle=short?'rgba(255,231,184,.32)':'rgba(232,178,128,.24)';ctx.fill()
  if(fill>.15){
   ctx.strokeStyle='rgba(255,245,229,.18)';ctx.lineWidth=.012
   for(const x0 of [.22,.34,.67,.79]){ctx.beginPath();ctx.moveTo(x0,top+.02);ctx.quadraticCurveTo(x0-.02,(top+bottom)/2,x0,bottom-.02);ctx.stroke()}
  }
  ctx.restore()
 }
 if(amount>.004){ctx.save();ctx.globalAlpha*=.22;image('shot-glass',0,0,1,1);ctx.restore()}
 if(time!==undefined&&shot&&amount>.10){
  ctx.save();ctx.lineCap='round';ctx.lineWidth=.014
  for(let i=0;i<3;i++){const f=(time*.035+i/3)%1,sx=.37+i*.13,yy=.12-f*.27;ctx.strokeStyle=`rgba(255,245,221,${Math.sin(Math.PI*f)*.24})`;ctx.beginPath();ctx.moveTo(sx,yy);ctx.bezierCurveTo(sx-.035,yy-.035,sx+.045,yy-.07,sx,yy-.12);ctx.stroke()}
  ctx.restore()
 }
 ctx.restore()
}

export function brewGroup(ctx:CanvasRenderingContext2D,image:ImagePainter,group:Group,h:number,t:number,selected:boolean){
 const x=heads[h],running=group.extraction??group.flush
 const p=running?phase(t,running.start,running.end):0
 const pressure=running?Math.min(phase(p,0,.20),1-phase(p,.81,1)):0
 image('brass-group',x-33,481,66,48)
 image('manometer',x-13.5,430,27,27)
 ctx.save();ctx.translate(x,443.5)
 const needle=-Math.PI*.83+(pressure+(pressure>0?.015*Math.sin(t*1.6):0))*Math.PI*1.37
 ctx.rotate(needle);ctx.strokeStyle='#742810';ctx.lineWidth=1.7;ctx.lineCap='round'
 ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(9,0);ctx.stroke()
 ctx.fillStyle='#302017';ctx.beginPath();ctx.arc(0,0,1.8,0,Math.PI*2);ctx.fill();ctx.restore()
 ctx.save();ctx.fillStyle=group.dirty?'#dd7544':running?'#ffdf8c':selected?'#abcf9d':'#6d786a'
 ctx.strokeStyle='#5d4530';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,467,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()
}

export function extraction(ctx:CanvasRenderingContext2D,group:Group,h:number,t:number){
 const run=group.extraction;if(!run)return
 const p=phase(t,run.start,run.end),pt=brewPoint(h,run.lane),short=run.shot==='short'
 const x=pt.x+(run.lane?-12:7),mouth=527,rim=pt.y-glassHeight+5
 const fill=doseVolume(run.shot)*shotFillProgress(p,run.shot),surface=pt.y-glassHeight*(.09+.75*fill)
 // Render the external jet to the glass opening; submerged liquid is drawn inside the glass.
 const target={x:pt.x+Math.sin(p*Math.PI*3)*.65,y:Math.max(rim,Math.min(rim+3,surface))}
 const start=short?.15:.12,end=short?.79:.83,color=p>.63?'#b77839':short?'#8b481f':'#66331a'
 if(p>.035&&p<start){const f=phase(p,.035,start);ctx.save();ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x+(target.x-x)*f,mouth+(target.y-mouth)*f*f,1.25,1.7,0,0,Math.PI*2);ctx.fill();ctx.restore()}
 drawLiquidJet(ctx,{x,y:mouth},target,p,color,short?2.5:2.9,start,end)
}
