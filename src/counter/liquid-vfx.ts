import {phase} from './drink-motion.ts'
import type {Shot} from './bench.ts'
export type Point={x:number;y:number}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(p:number)=>p*p*(3-2*p)
/** Visual integration of the same dose: pre-infusion, steady flow, tail. No stock changes. */
export function shotFillProgress(p:number,shot:Shot){
 const a=shot==='short'?.15:.12,b=shot==='short'?.79:.83
 return .08*smooth(phase(p,.05,a))+.85*phase(p,a,b)+.07*smooth(phase(p,b,.98))
}
/** Constant downward acceleration along the flight; bounded to the receiving surface. */
export function ballisticPoint(from:Point,to:Point,u:number){
 const f=Math.max(0,Math.min(1,u));return {x:lerp(from.x,to.x,f),y:lerp(from.y,to.y,.24*f+.76*f*f)}
}
export function drawLiquidJet(ctx:CanvasRenderingContext2D,from:Point,to:Point,p:number,color:string,width:number,start=.30,end=.73){
 const rise=phase(p,start,start+.055),fall=phase(p,end-.08,end),strength=smooth(rise)*(1-.72*smooth(fall))
 if(p>=start&&p<end){
  const reach=Math.min(1,rise*1.4),last=ballisticPoint(from,to,reach)
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
  const trace=(offset:number)=>{ctx.beginPath();ctx.moveTo(from.x+offset,from.y);for(let i=1;i<=12;i++){const q=ballisticPoint(from,last,i/12);ctx.lineTo(q.x+offset*(1-i/14),q.y)}}
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(.45,width*strength);trace(0);ctx.stroke()
  ctx.strokeStyle='rgba(255,244,222,.48)';ctx.lineWidth=Math.max(.35,width*.17*strength);trace(-width*.16);ctx.stroke()
  if(reach===1){ctx.globalAlpha=.2*strength;ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(to.x,to.y,2+width*strength,1.1,0,0,Math.PI*2);ctx.stroke()}
  ctx.restore()
 }
 if(p>=end&&p<Math.min(1,end+.14)){
  ctx.save();ctx.fillStyle=color
  for(let i=0;i<2;i++){const u=phase(p,end+i*.035,end+.10+i*.035);if(u<=0||u>=1)continue;const q=ballisticPoint(from,to,u);ctx.beginPath();ctx.ellipse(q.x,q.y,Math.max(.55,width*.23)*(1-i*.3),Math.max(.8,width*.35)*(1+u*.5),0,0,Math.PI*2);ctx.fill()}
  ctx.restore()
 }
}
export function drawSprinkles(ctx:CanvasRenderingContext2D,from:Point,to:Point,p:number,color:string,grains=24){
 if(p<=.29||p>=.79)return
 const work=phase(p,.29,.79),strength=Math.sin(work*Math.PI)
 ctx.save();ctx.fillStyle=color
 for(let i=0;i<grains;i++){
  const f=(work*2.8+i/grains)%1,fan=(Math.sin(i*7.13)*.5+.5),dx=(fan-.5)*25
  const q=ballisticPoint(from,{x:to.x+dx,y:to.y},f)
  ctx.globalAlpha=(.44+.50*(1-f))*Math.min(1,strength*3)
  const r=.65+(i%4)*.16;ctx.beginPath();ctx.ellipse(q.x+Math.sin(i*2.7+f*6)*f,q.y,r,r*.75,0,0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
export function drawPumpSpray(ctx:CanvasRenderingContext2D,from:Point,to:Point,p:number,color:string){
 drawLiquidJet(ctx,from,to,p,color,3.2,.36,.72)
 if(p<=.36||p>=.72)return
 ctx.save();ctx.fillStyle=color
 for(let i=0;i<4;i++){const u=(phase(p,.36,.72)*3+i/4)%1;if(u>.32)continue;const q=ballisticPoint(from,{x:to.x+(i-1.5)*5,y:to.y},u);ctx.globalAlpha=.60*(1-u);ctx.beginPath();ctx.ellipse(q.x+(i-1.5)*u*4,q.y,.75,1.2,0,0,Math.PI*2);ctx.fill()}
 ctx.restore()
}
