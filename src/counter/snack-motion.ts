import type {Bench,SnackFlight} from './bench.ts'
import {snackArt} from './modular-full.ts'
import {frontFoodSeat,shotReserveArc} from './service-pass.ts'
import {rear,rearFood} from './rear-layout.ts'

/** Same ballistic arc as raw pantry loading and shot staging. */
export function snackPose(job:SnackFlight,t:number,towelCount:number){
 const art=snackArt(job.food),seat=job.kitchen?rearFood[job.slot]:frontFoodSeat(job.slot,towelCount)
 // Legacy chips have no displayed slot; their pickup remains in the assist rail.
 const rack=job.kitchen?{x:rear.brownie.x,y:629}:art?{x:art.seat[0],y:art.seat[1]}:null
 if(!rack||!seat||job.kitchen&&job.food!=='brownie')return null
 const p=Math.max(0,Math.min(1,(t-job.start)/Math.max(1,job.end-job.start)))
 const path=job.returning?(job.fromProgress??1)*(1-p):p,arc=shotReserveArc(rack,seat,path)
 const h=job.kitchen?55:art?.size[1]??43,angle=job.kitchen?-.07:(art?.rotationDeg??0)*Math.PI/180
 return {...arc,h,angle:angle+Math.sin(Math.PI*path)*.10}
}
export const snackFlying=(g:Bench,slot:number)=>g.snackFlights.some(j=>!j.returning&&j.slot===slot&&j.kitchen===g.kitchen&&snackPose(j,g.tick,g.towel.length)!==null)
