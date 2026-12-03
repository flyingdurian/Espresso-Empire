import type {Bench} from './bench.ts'
import type {DrawerName} from './modular-full.ts'
export const machineSounds=['grind-loop','pump-loop','steam-airy-loop','steam-silky-loop','press-loop','oven-loop','blend-loop','frappe-loop','tea-loop'] as const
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
 }
}
export function drawerSound(name:DrawerName,previous:number,next:number):`${DrawerName}-slide-${'open'|'close'}`|undefined{
 return previous===next?undefined:`${name}-slide-${next>previous?'open':'close'}`
}
