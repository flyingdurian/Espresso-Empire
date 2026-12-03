import type {Bench} from './bench.ts'
import {drawerFor,type DrawerName} from './modular-full.ts'
import type {Add} from './bench.ts'
export const machineSounds=['grind-loop','pump-loop','steam-airy-loop','steam-silky-loop','press-loop','oven-loop','blend-loop','frappe-loop','tea-loop','microwave-loop'] as const
export type Motor=typeof machineSounds[number]
export function machineSoundActive(g:Bench,name:Motor):boolean{
 switch(name){
  case 'pump-loop':return g.groups.some(h=>!!(h.extraction||h.flush))
  case 'steam-airy-loop':return !!g.steamJobs.airy
  case 'steam-silky-loop':return !!g.steamJobs.silky
  case 'grind-loop':return !!g.grind
  case 'press-loop':return !!g.press
  case 'oven-loop':return !!g.bake
  case 'blend-loop':return !!g.citrus
  case 'frappe-loop':return !!g.blend
  case 'tea-loop':return !!g.brew
  case 'microwave-loop':return !!g.microwave
 }
}
export function drawerSound(name:DrawerName,previous:number,next:number):`${DrawerName}-slide-${'open'|'close'}`|undefined{
 return previous===next?undefined:`${name}-slide-${next>previous?'open':'close'}`
}

/** Sound selection follows the actual registered ingredient, including legacy aliases. */
export function pourCue(action:'transfer'|Add){
 if(action==='ice')return 'ice-clink'
 if(action==='water')return 'hot-water'
 if(drawerFor(action)==='syrup')return 'syrup-dispense'
 if(drawerFor(action)==='powder'||action==='cinnamonDust'||action==='cocoaDust')return 'sprinkle'
 return 'pour-liquid'
}
export const pourCueAt=(action:'transfer'|Add)=>action==='ice'?.52:action==='water'?0:drawerFor(action)==='syrup'?.36:.33
export function snackCue(action:string){return ['snack','brownie','returnSnack','returnBrownie'].includes(action)?'wrapper-crinkle':undefined}
