import type {Bench,Add} from './bench.ts'
import type {Carry} from './station-layout.ts'
import registry from '../../public/empire_modular/full-registration.json' with {type:'json'}
export const fullArt=registry
export const drawerNames=['syrup','powder'] as const
export type DrawerName=typeof drawerNames[number]
export const newAdds=['strawberrySyrup','raspberrySyrup','blueberrySyrup','orangeSyrup','hazelnutSyrup','pistachioSyrup','vanillaBeanPowder','cinnamonPowder','oatMilk','almondMilk','coconutMilk'] as const
export type ModularExtraAdd=typeof newAdds[number]
export const altMilkKeys=['oatMilk','almondMilk','coconutMilk'] as const
export type AltMilk=typeof altMilkKeys[number]
export const isAltMilk=(a:string):a is AltMilk=>(altMilkKeys as readonly string[]).includes(a)
export const snackKeys=['cookie','brownie','madeleine','pretzel','rice_krispie','cake_pops'] as const
export type DisplaySnack=typeof snackKeys[number]
export type ExtraSnack='pretzel'|'rice_krispie'|'cake_pops'
export const isDisplaySnack=(s:string):s is DisplaySnack=>(snackKeys as readonly string[]).includes(s)
type Rect=number[]
type Box={x:number;y:number;w:number;h:number}
type Slot={row:string;rect:Rect;hitbox:Box}
type State={slots:Record<string,Slot>;handle:Rect;rect?:Rect;asset?:string;lip?:string;rearLip?:string;frontRect?:Rect;rearRect?:Rect;riserRect?:Rect;railRects?:Rect[]}
type Bottle={base:string;liquidMask:string;label:string;nativeSize:number[];iconRect:number[]}
type Variant={label:string;liquidColor:string;opacity:number;saturation:number;iconId:string}
type Rig={states:{closed:State;extended:State};bottle:Bottle;catalog:Record<string,Variant>;iconRegistry:Record<string,string>;transitionMs:number;transitionFrames?:string[];transitionLips?:string[];transitionRect?:Rect;tray?:string;lip?:string;riser?:string;rails?:string[]}
export const rig=(name:DrawerName):Rig=>registry.rigs[name] as unknown as Rig
export const drawerAdds=(name:DrawerName):Add[]=>registry.adds[name] as Add[]
export const drawerFor=(a:string)=>a==='cherry'?'syrup':drawerNames.find(n=>(registry.adds[n] as string[]).includes(a))
export function drawerSlotAdd(g:Bench,name:DrawerName,i:number):Add{return name==='syrup'&&i===3?g.syrupFront:drawerAdds(name)[i]}
const drawerIndex=(name:DrawerName,a:string)=>a==='cherry'&&name==='syrup'?3:drawerAdds(name).indexOf(a as Add)
export type Motion={from:number;target:number;at:number;closeAfter:boolean}
export type DrawerState=Record<DrawerName,Motion>
export const freshDrawers=():DrawerState=>({syrup:{from:0,target:0,at:0,closeAfter:false},powder:{from:0,target:0,at:0,closeAfter:false}})
export function drawerAmount(g:Pick<Bench,'modularDrawers'|'data'|'tick'>,name:DrawerName,t=g.tick){const s=g.modularDrawers[name],v=Math.max(0,Math.min(1,(t-s.at)*g.data.tickMs/rig(name).transitionMs));return s.from+(s.target-s.from)*v*v*(3-2*v)}
export function drawerMoving(g:Bench,name:DrawerName){return Math.abs(drawerAmount(g,name)-g.modularDrawers[name].target)>1e-6}
export function moveDrawer(g:Bench,name:DrawerName,target:number){const s=g.modularDrawers[name];if(s.target===target)return;g.modularDrawers[name]={from:drawerAmount(g,name),target,at:g.tick,closeAfter:false}}
export function drawerBusy(g:Bench,name:DrawerName){return g.pours.some(p=>drawerFor(p.action)===name)||g.drawerQueued(name)}
export function drawerUIKey(g:Bench){return g.syrupFront+'|'+drawerNames.map(n=>`${g.modularDrawers[n].target}/${drawerMoving(g,n)}/${drawerBusy(g,n)}`).join('|')}
export const mixRect=(a:Rect,b:Rect,p:number)=>a.map((v,i)=>v+(b[i]-v)*p)
export function slotRect(name:DrawerName,i:number,p:number){const {closed,extended}=rig(name).states,id='slot_'+i,e=extended.slots[id],c=closed.slots[id];return c?mixRect(c.rect,e.rect,p):e.rect.map((v,j)=>j===1&&name==='syrup'?v+(1-p)*30:v)}
export function drawerTargets(g:Bench,name:DrawerName){if(drawerMoving(g,name))return [];const s=rig(name).states[g.modularDrawers[name].target?'extended':'closed'];return Object.entries(s.slots).map(([id,slot])=>{const b=slot.hitbox,[hx,hy,hw]=s.handle;const h=slot.row==='front'&&b.x<hx+hw&&b.x+b.w>hx?Math.min(b.h,hy-b.y-1):b.h;return {add:drawerSlotAdd(g,name,Number(id.slice(5))),...b,h}})}
export function drawerHandle(g:Bench,name:DrawerName){return rig(name).states[g.modularDrawers[name].target?'extended':'closed'].handle}
export const milkAdds=['coldmilk',...altMilkKeys] as const
export function milkStock(g:Bench,a:typeof milkAdds[number]){return a==='coldmilk'?g.milkReserve:g.altMilk[a]}
/** Exact rack-painted geometry, shared by drag and ingredient callouts. */
export function drawerItemRect(g:Bench,a:string,t=g.tick){const name=drawerFor(a);if(!name)return undefined;const i=drawerIndex(name,a);if(i<0||drawerSlotAdd(g,name,i)!==a)return undefined;return slotRect(name,i,drawerAmount(g,name,t))}
export function modularHome(a:string,g?:Bench,t?:number){const name=drawerFor(a);if(name){const i=drawerIndex(name,a),c=rig(name).states.closed.slots['slot_'+i],p=g?drawerAmount(g,name,t):c?0:1;const [x,y,w,h]=slotRect(name,i,p);return {x:x+w/2,y:y+h,h}}
 const i=milkAdds.indexOf(a as typeof milkAdds[number]);if(i>=0){const [x,y]=registry.milk.seats[i];return {x,y,h:registry.milk.h}}return undefined}
export function modularTool(a:string){const home=modularHome(a);if(!home)return undefined;const name=drawerFor(a),i=name?drawerIndex(name,a):0;const color=a==='cherry'?'#9d243b':name?rig(name).catalog[registry.keys[name][i]].liquidColor:'#f3ead8';return {home,key:a,h:home.h,lip:name==='syrup'?[-.43,-.89]:[-.34,-.94],tilt:name==='syrup'?0:-.91,color}}
export function snackArt(food:string){return registry.supply.slots.find(s=>s.id===food)}
export function snackPath(food:string){const s=snackArt(food);return s?'/empire_modular/'+s.sprite:null}
export const heldIngredient=(held:Carry|null,a:string)=>held?.kind==='add'&&held.add===a
