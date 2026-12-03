import type {Bench} from './bench.ts'
import {milkTankArt} from './milk-station.ts'
import {fullArt} from './modular-full.ts'

type Paint=(key:string,x:number,y:number,h:number,angle?:number,alpha?:number)=>void
const ease=(p:number)=>{const t=Math.max(0,Math.min(1,p));return t*t*(3-2*t)}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
/** Refill from the registered whole-milk carton, not the obsolete fridge door.
 * Bench remains the only owner of stock, travel timing and refill completion. */
export function milkRefillPose(job:NonNullable<Bench['milkRefill']>,t:number){
 const [sx,sy]=fullArt.milk.seats[0],sh=fullArt.milk.h
 const approach=ease((t-(job.approachStart??job.start))/Math.max(1,job.start-(job.approachStart??job.start)))
 const back=ease((t-job.end)/Math.max(1,(job.returnEnd??job.end)-job.end))
 const reach=approach*(1-back),h=lerp(sh,56,reach),angle=-1.08*reach
 // Cap is slightly left of center on the registered whole-milk sprite.
 const localX=-.025*h,localY=-.89*h,dx=localX*Math.cos(angle)-localY*Math.sin(angle),dy=localX*Math.sin(angle)+localY*Math.cos(angle)
 const inlet=milkTankArt.inlet
 const x=lerp(sx,inlet.x+2-dx,reach),y=lerp(sy,inlet.y-7-dy,reach)-Math.sin(Math.PI*reach)*28
 return {x,y,h,angle,spoutX:x+dx,spoutY:y+dy,pouring:t>=job.start&&t<job.end}
}
export function drawMilkRefill(ctx:CanvasRenderingContext2D,g:Bench,t:number,prop:Paint){
 const job=g.milkRefill;if(!job)return
 const pose=milkRefillPose(job,t),inlet=milkTankArt.inlet
 if(pose.pouring){ctx.save();ctx.strokeStyle='#fff3dc';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(pose.spoutX,pose.spoutY);ctx.quadraticCurveTo(pose.spoutX+1,pose.spoutY+5,inlet.x,inlet.y);ctx.stroke();ctx.restore()}
 prop('coldmilk',pose.x,pose.y,pose.h,pose.angle,g.milkReserve>0?1:1-ease((t-job.end)/Math.max(1,(job.returnEnd??job.end)-job.end)))
}
