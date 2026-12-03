import type {Bench,Texture} from './bench.ts'
import {phase} from './drink-motion.ts'

/** The station's loader and renderer share this asset list, including the effect used only while steaming. */
export const milkStationFiles={
 pitcher:'/station/milk-pitcher.webp',
 wand:'/station/steam-wand.webp',
 silky:'/surfaces/pure-silky.webp',
 airy:'/surfaces/pure-airy.webp',
 vapor:'/counter/vapor.webp',
 tankFrame:'/station/milk-tank-frame.webp',
 tankLiquid:'/station/milk-tank-liquid.webp',
 tankGlass:'/station/milk-tank-glass.webp'
} as const
type MilkArt=Record<keyof typeof milkStationFiles,HTMLImageElement>

export async function loadMilkArt(decode:(path:string)=>Promise<HTMLImageElement>):Promise<MilkArt>{
 const [pitcher,wand,silky,airy,vapor,tankFrame,tankLiquid,tankGlass]=await Promise.all([
  decode(milkStationFiles.pitcher),decode(milkStationFiles.wand),decode(milkStationFiles.silky),
  decode(milkStationFiles.airy),decode(milkStationFiles.vapor),
  decode(milkStationFiles.tankFrame),decode(milkStationFiles.tankLiquid),decode(milkStationFiles.tankGlass)
 ])
 return {pitcher,wand,silky,airy,vapor,tankFrame,tankLiquid,tankGlass}
}

const ease=(v:number)=>v*v*(3-2*v)
const ramp=(p:number,start:number,end:number)=>ease(phase(p,start,end))

export function milkCycle(texture:Texture,p:number){
 const charge=ramp(p,0,.24)
 const seated=ramp(p,.12,.27)*(1-ramp(p,.83,.99))
 const rolling=ramp(p,.22,.35)*(1-ramp(p,.80,.91))
 const aerated=ramp(p,.35,.84)
 return {charge,seated,rolling,aerated,tilt:seated*(texture==='silky'?-.11:.075)}
}

/** Shared logical registration: tank sits entirely above the two existing key lanes. */
export const milkTankArt={x:1136,y:215,w:104,h:39,view:{x:1146,y:224,w:84,h:20},inlet:{x:1188,y:217}} as const
export const milkTankTouch={x:1188,y:230,w:100,h:28} as const
const cycleProgress=(t:number,job:{start:number;end:number})=>Math.max(0,Math.min(1,(t-job.start)/Math.max(1,job.end-job.start)))
/** Inventory is still debited and credited only by Bench. Interpolate reserved milk
 * during charging and incoming milk during refill, including simultaneous lanes. */
export function milkTankFraction(g:Pick<Bench,'milkTank'|'milkRefill'|'steamJobs'|'data'>,t:number){
 let visible=g.milkTank
 for(const texture of ['silky','airy'] as const){
  const job=g.steamJobs[texture];if(job)visible+=job.amount*(1-milkCycle(texture,cycleProgress(t,job)).charge)
 }
 if(g.milkRefill)visible+=g.milkRefill.amount*cycleProgress(t,g.milkRefill)
 return Math.max(0,Math.min(1,visible/g.data.capacity.milkTank))
}
export function drawMilkTank(ctx:CanvasRenderingContext2D,art:MilkArt,fraction:number){
 const {x,y,w,h,view}=milkTankArt,f=Math.max(0,Math.min(1,fraction)),top=view.y+view.h*(1-f)
 ctx.drawImage(art.tankFrame,x,y,w,h)
 if(f>0){
  ctx.save();ctx.beginPath();ctx.roundRect(view.x,view.y,view.w,view.h,2);ctx.clip()
  ctx.beginPath();ctx.rect(view.x,top,view.w,view.h*f);ctx.clip()
  ctx.drawImage(art.tankLiquid,view.x,view.y,view.w,view.h)
  ctx.strokeStyle='#fff5db';ctx.lineWidth=.9;ctx.beginPath();ctx.ellipse(view.x+view.w/2,top+.35,view.w*.5,.75,0,0,Math.PI*2);ctx.stroke();ctx.restore()
 }
 ctx.drawImage(art.tankGlass,x,y,w,h)
}

/** Draw the same metallic pitcher and milk surface on its grate, in hand, and at the cup. */
export function drawMilkPitcher(ctx:CanvasRenderingContext2D,art:MilkArt,texture:Texture,
 x:number,y:number,h:number,angle:number,level:number,work:number,time:number){
 const f=Math.max(0,Math.min(1,level)),airy=texture==='airy',cycle=milkCycle(texture,work)
 const w=h*art.pitcher.width/art.pitcher.height
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 ctx.drawImage(art.pitcher,-w/2,-h,w,h)
 if(f>0){
  const rx=h*(.20+.12*f),ry=h*(.029+.024*f),cx=-h*.093,cy=-h*(.882+.038*f)
  ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip()
  ctx.translate(cx,cy);ctx.scale(rx,ry);ctx.rotate(cycle.rolling*time*(airy?.035:.075))
  ctx.drawImage(art.silky,-1.55,-1.55,3.1,3.1)
  if(airy){
   ctx.globalAlpha=work>0?cycle.aerated:1
   ctx.drawImage(art.airy,-1.5,-1.5,3,3)
  }
  ctx.restore()
  ctx.save();ctx.globalAlpha=.28+.18*f;ctx.strokeStyle='rgba(255,246,228,.72)';ctx.lineWidth=.55
  ctx.beginPath();ctx.ellipse(cx,cy-ry*.02,rx*.78,Math.max(.35,ry*.45),0,Math.PI*.16,Math.PI*.82);ctx.stroke();ctx.restore()
  if(airy&&cycle.rolling>0){
   ctx.save();ctx.strokeStyle='#c1aa82';ctx.lineWidth=.6;ctx.globalAlpha=cycle.rolling
   for(let b=0;b<6;b++){
    const life=(time*.07+b*.23)%1
    ctx.beginPath();ctx.arc(cx+Math.sin(b*3.8)*rx*.66,cy+Math.cos(b*2.2)*ry*.36,.45+life,0,Math.PI*2);ctx.stroke()
   }
   ctx.restore()
  }
 }
 ctx.restore()
}

export function drawSteamLane(ctx:CanvasRenderingContext2D,art:MilkArt,texture:Texture,
 pt:{x:number;y:number},port:{x:number;y:number},level:number,work:number,time:number,present:boolean){
 const cycle=milkCycle(texture,work),airy=texture==='airy'
 const x=pt.x+(airy?-1:2)*cycle.seated,y=pt.y-3.4*cycle.seated
 if(present){
  // Pitcher beneath the valve while charging, then lifted and tipped into the nozzle.
  drawMilkPitcher(ctx,art,texture,x,y,40,cycle.tilt,level,work,time)
  const stream=Math.sin(Math.PI*phase(work,0,.24))
  if(stream>.01){
   ctx.save();ctx.strokeStyle=airy?'rgba(252,243,221,.90)':'rgba(250,237,210,.96)';ctx.lineCap='round';ctx.lineWidth=.95+2.1*stream
   ctx.beginPath();ctx.moveTo(x-3.2,port.y+1)
   ctx.bezierCurveTo(x-4.1,port.y+10,x-2.4,y-18,x-3.1,y-36)
   ctx.stroke()
   ctx.strokeStyle='rgba(255,250,239,.52)';ctx.lineWidth=.55+.9*stream
   ctx.beginPath();ctx.moveTo(x-2.8,port.y+2);ctx.quadraticCurveTo(x-2.1,(port.y+y-36)/2,x-2.9,y-36);ctx.stroke();ctx.restore()
  }
 }
 // An independently seated stainless-steel wand swings in and out at the brass swivel.
 ctx.save();ctx.translate(port.x,port.y)
 // Register the painted swivel and nozzle tip separately; the curved tube's axis is off-center.
 const dx=x-3-port.x,dy=y-35-port.y,mirror=airy?-1:1
 const shaftX=-.57*art.wand.width*mirror,shaftY=.95*art.wand.height
 const scale=(Math.hypot(dx,dy)+cycle.seated*2)/Math.hypot(shaftX,shaftY)
 const rotation=Math.atan2(dy,dx)-Math.atan2(shaftY,shaftX)+(airy?-.28:.28)*(1-cycle.seated)
 ctx.rotate(rotation);ctx.scale(scale*mirror,scale)
 ctx.drawImage(art.wand,-art.wand.width*.74,-art.wand.height*.03)
 ctx.restore()
 if(!present||cycle.rolling<=0)return
 const count=airy?8:6
 for(let k=0;k<count;k++){
  const life=(time*(airy?.032:.024)+k/count)%1
  const plumeH=(20+life*(airy?58:45))*(.58+.42*cycle.rolling)
  const width=plumeH*(airy?.51:.38)
  ctx.save();ctx.globalAlpha=cycle.rolling*Math.sin(life*Math.PI)*(airy?.96:.80)
  ctx.translate(x-5+Math.sin(life*3.8+k)*life*(airy?11:8),y-36-life*(airy?38:31))
  ctx.rotate(Math.sin(time*.035+k)*.14)
  ctx.drawImage(art.vapor,-width/2,-plumeH,width,plumeH)
  if(airy&&life>.2){ctx.strokeStyle='rgba(255,247,228,.34)';ctx.lineWidth=.45;ctx.beginPath();ctx.arc(0,-plumeH*.22,.8+life*2.2,0,Math.PI*2);ctx.stroke()}
  ctx.restore()
 }
}
