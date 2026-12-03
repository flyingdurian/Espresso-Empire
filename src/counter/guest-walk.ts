import type {Bench} from './bench.ts'
import {serveX} from './station-layout.ts'
import {lineX} from './annotated-nav.ts'

export const gaitAtlases=[...'abcdef'].map(id=>'gait-'+id).concat('gait-e-side','gait-f-side')
export const gaitFrames=12
type Guest=Bench['guests'][number]
type Mark={x:number;y:number;h:number}
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const unit=(u:number)=>Math.max(0,Math.min(1,u))
const smooth=(u:number)=>{const p=unit(u);return p*p*(3-2*p)}
const walkState=(state:Guest['state'])=>state==='walking'||state==='joining'
export const leavingCounter=(state:Guest['state'])=>state==='leaving'||state==='paid'

/** Ground-plane blocking. Advancing from the queue starts exactly where the guest was standing.
 * The outbound path crosses the near aisle and carries the actor entirely behind the side jamb. */
type AgeGroup='adult'|'teen'|'child'
// Fixed physical archetypes, independent of order index, personality, or visit number.
export const castProfiles:Readonly<Record<string,{age:AgeGroup;height:number}>>={a:{age:'teen',height:226},b:{age:'adult',height:282},c:{age:'adult',height:270},d:{age:'adult',height:284},e:{age:'adult',height:288},f:{age:'adult',height:280}}
const frontGround=446,vanishing={x:817,y:230}
export function frontLineBody(age?:AgeGroup,look?:string){const profile=castProfiles[look??''];const group=age??profile?.age??'adult';const h=profile&&profile.age===group?profile.height:group==='child'?164:group==='teen'?226:282;return {y:frontGround,h}}
// All world marks share the same vanishing point and uniform depth scale.
export function perspectiveMark(x:number,h:number,scale:number):Mark{return {x:vanishing.x+(x-vanishing.x)*scale,y:vanishing.y+(frontGround-vanishing.y)*scale,h:h*scale}}
export function orderCardAnchor(age?:AgeGroup,look?:string){const b=frontLineBody(age,look);return b.y-b.h-13}
export function guestWalk(o:{spot:number;look:string;frontLine?:boolean;queueDepth?:number;ageGroup?:'adult'|'teen'|'child'}, guest:Pick<Guest,'state'|'fromLine'>, age:number, entrance:number,departure:number,stride:number){
 const left=o.frontLine?o.spot<2:o.spot===0,frontFacing=o.look==='e'||o.look==='f'
 const body=frontLineBody(o.ageGroup,o.look)
 const counter:Mark=o.frontLine?{x:lineX[o.spot]??lineX[0],...body}:{x:serveX[o.spot],y:643,h:413}
 const depth=Math.min(3,o.queueDepth??0)
 const line:Mark=o.frontLine?perspectiveMark(counter.x+(left?24:-24),body.h,Math.max(.32,.68-depth*.09)):{x:left?810:923,y:504,h:246}
 const doorway:Mark=o.frontLine?perspectiveMark(counter.x+(left?-45:45),body.h,.29):{x:frontFacing?counter.x+(left?-29:29):left?469:1165,y:445,h:168}
 const out:Mark=o.frontLine?{x:left?414:1232,y:frontGround,h:body.h}:{x:left?414:1232,y:614,h:358}
 const departing=leavingCounter(guest.state),inLine=guest.state==='line'||guest.state==='joining'
 const start=departing?counter:walkState(guest.state)?guest.fromLine?line:doorway:inLine?line:counter
 const end=departing?out:inLine?line:counter
 // Keep a served item in the customer's hand through its arrival at the palm.
 const progress=departing?unit((age/departure-.4)/.60):walkState(guest.state)?unit(age/entrance):1
 const travelling=(walkState(guest.state)&&progress<1)||(departing&&progress>0)
 const eased=smooth(progress)
 const x=mix(start.x,end.x,eased),y=mix(start.y,end.y,eased),h=mix(start.h,end.h,eased)
 const forward=departing||!frontFacing
 const direction=end.x>=start.x?1:-1
 // One stride advances a fixed fraction of body height. The integral keeps cadence
 // tied to ground covered as the actor grows in perspective and settles at the counter.
 const distance=Math.hypot(end.x-start.x,(end.y-start.y)*1.8)
 const perspective=end.h===start.h?eased/start.h:Math.log(h/start.h)/(end.h-start.h)
 const cycles=distance*perspective*(forward?1.27:1.85)*stride
 const step=cycles*Math.PI*2
 const turn=travelling?(departing?smooth(progress/.13):smooth((1-progress)/.085)):0
 return {x,y,h,travelling,turn,
  side:departing&&frontFacing,flip:forward&&direction<0,frame:Math.floor(cycles*gaitFrames)%gaitFrames,
  sway:travelling?Math.sin(step)*h*.004:0,dip:travelling?Math.sin(step)**2*h*.008:0}
}

export function drawGait(ctx:CanvasRenderingContext2D,atlas:HTMLImageElement,x:number,y:number,
 h:number,frame:number,flip:boolean,tilt:number){
 const fw=atlas.width/4,fh=atlas.height/3,w=h*fw/fh
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(flip?-1:1,1)
 ctx.drawImage(atlas,frame%4*fw,Math.floor(frame/4)*fh,fw,fh,-w/2,-h,w,h)
 ctx.restore()
}
