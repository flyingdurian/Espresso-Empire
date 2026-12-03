import {toppingKeys,type Bench,type Add} from './bench.ts'
import {toppingSources,toppingAsset} from './station-layout.ts'
import type {Carry} from './station-layout.ts'
import {fullArt,rig,drawerNames,drawerAdds,drawerSlotAdd,drawerAmount,slotRect,mixRect,modularHome,milkAdds,milkStock,heldIngredient,snackArt,type DrawerName} from './modular-full.ts'
type Paint=(key:string,x:number,y:number,w:number,h:number)=>void
type Prop=(key:string,x:number,y:number,h:number,angle?:number,alpha?:number)=>void
type Layer=(key:string,x:number,y:number,w:number,h:number,paint:()=>void)=>void
type Preview={selected:string;state:string}|null
const box=(r:number[]):[number,number,number,number]=>[r[0],r[1],r[2],r[3]]
// Same fill-mask luminance/label compositing as the recovered review, no painted substitutes.
export async function loadFullArt(load:(k:string,url:string)=>Promise<void>,textures:Map<string,HTMLImageElement>){
 await Promise.all(Object.keys(fullArt.assets).map(k=>load(k,'/empire_modular/'+k)))
 for(const name of drawerNames){const a=rig(name),b=a.bottle;if(typeof document==='undefined'){for(const [i,key] of drawerAdds(name).entries()){await load(key,'/empire_modular/'+b.base)}continue}const [w,h]=b.nativeSize
  for(const [key,variant] of [...drawerAdds(name).map((key,i)=>[key,fullArt.keys[name][i]] as const),...(name==='syrup'?[['cherry','amarena'] as const]:[])]){
   const cfg=a.catalog[variant],c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true})!
   x.drawImage(textures.get(b.base)!,0,0);const glass=x.getImageData(0,0,w,h);x.clearRect(0,0,w,h);x.drawImage(textures.get(b.liquidMask)!,0,0);const fill=x.getImageData(0,0,w,h),col=cfg.liquidColor.match(/[a-f\d]{2}/gi)!.map(v=>parseInt(v,16)),d=glass.data,f=fill.data
   for(let j=0;j<d.length;j+=4){const alpha=f[j+3]/255*cfg.opacity;if(!alpha)continue;const l=f[j]/255,gl=(d[j]+d[j+1]+d[j+2])/765,sh=.48+.89*l,hi=Math.max(0,(gl-.84)/.16)*.62;for(let k=0;k<3;k++){const ch=col[k]*cfg.saturation+(col.reduce((v,n)=>v+n,0)/3)*(1-cfg.saturation),v=ch*sh*(1-hi)+255*hi;d[j+k]=Math.round(d[j+k]*(1-alpha)+Math.min(255,v)*alpha)}}
   x.putImageData(glass,0,0);x.drawImage(textures.get(b.label)!,0,0);const icon=textures.get(a.iconRegistry[cfg.iconId])!,[ix,iy,iw,ih]=b.iconRect,sc=Math.min(iw/icon.width,ih/icon.height);x.drawImage(icon,ix+(iw-icon.width*sc)/2,iy+(ih-icon.height*sc)/2,icon.width*sc,icon.height*sc)
   await load(key,c.toDataURL('image/png'))
  }
 }
 milkAdds.forEach((a,i)=>textures.set(a,textures.get(fullArt.milk.assets[i])!))
 for(const s of fullArt.supply.slots)textures.set(s.id,textures.get(s.sprite)!)
}
export function makeFullArt(ctx:()=>CanvasRenderingContext2D,image:Paint,prop:Prop,layer:Layer){
 const draw=(id:string,key:string,r:number[])=>layer(id,...box(r),()=>image(key,...box(r)))
 function drawer(g:Bench,t:number,held:Carry|null,name:DrawerName,preview:Preview){
  const a=rig(name),{closed:c,extended:e}=a.states,p=preview?.selected===name+'/body'&&preview.state!=='current'?Number(preview.state!=='empty'):drawerAmount(g,name,t),pen=ctx()
  const visible=(key:Add)=>!g.pouringFrom(key)&&!heldIngredient(held,key)
  const row=(rear:boolean)=>{for(const [i] of drawerAdds(name).entries()){const key=drawerSlotAdd(g,name,i),id='slot_'+i;if((e.slots[id].row==='rear')!==rear||!visible(key))continue;draw(name+'/'+id,key,slotRect(name,i,p))}}
  if(name==='syrup'){
   if(p<=0||p>=1){const s=p>=1?e:c;draw('syrup/body',s.asset!,s.rect!);if(p>=1){row(true);if(s.rearLip)draw('syrup/rear-lip',s.rearLip,s.rect!)}row(false);draw('syrup/front-lip',s.lip!,s.rect!);return}
   const j=Math.round(p*(a.transitionFrames!.length-1));draw('syrup/body',a.transitionFrames![j],a.transitionRect!);pen.save();pen.globalAlpha=Math.min(1,p*2);row(true);pen.restore();row(false);draw('syrup/front-lip',a.transitionLips![j],a.transitionRect!);return
  }
  if(p>0){pen.save();pen.globalAlpha=Math.min(1,p*2);draw('powder/riser',a.riser!,e.riserRect!);draw('powder/rear-tray',a.tray!,e.rearRect!);row(true);draw('powder/rear-lip',a.lip!,e.rearRect!);e.railRects!.forEach((r,i)=>draw('powder/rail/'+i,a.rails![i],r));pen.restore()}
  const fr=mixRect(c.frontRect!,e.frontRect!,p);draw('powder/body',a.tray!,fr);row(false);draw('powder/front-lip',a.lip!,fr)
 }
 function milk(g:Bench,held:Carry|null){const m=fullArt.milk;for(const [i,a] of milkAdds.entries()){if(!milkStock(g,a)||heldIngredient(held,a)||g.pouringFrom(a)||a==='coldmilk'&&g.milkRefill)continue;const [x,y]=m.seats[i],pen=ctx(),[sx,sy,sw,sh]=m.contactShadows[i];pen.save();pen.fillStyle='rgba(36,19,10,.23)';pen.beginPath();pen.ellipse(sx,sy,sw/2,sh/2,0,0,Math.PI*2);pen.fill();pen.restore();layer('milk/carton/'+i,x-30,y-m.h,60,m.h,()=>prop(a,x,y,m.h))}}
 function snacks(g:Bench,preview:Preview){const a=fullArt.supply,pen=ctx();draw('snack/restore',a.restoreAsset,a.restoreRect);draw('snack/rack',a.asset,a.rect)
  if(!(preview?.selected==='supply-boxes'&&preview.state==='empty'))for(const s of a.slots){if(g.snackFlights.some(j=>!j.kitchen&&j.food===s.id))continue;const [x,y]=s.seat,[w,h]=s.size;layer('snack/'+s.id,x-w/2,y-h,w,h,()=>{pen.save();pen.translate(x,y);pen.rotate(s.rotationDeg*Math.PI/180);image(s.sprite,-w/2,-h,w,h);pen.restore()})}
  a.rowRails.forEach((k,i)=>draw('snack/rail/'+i,k,a.rect))
 }
 function caddies(g:Bench,held:Carry|null){for(const r of Object.values(fullArt.rows)){draw('caddy/'+r.category,r.asset,r.rect);if(r.category==='sauce'){for(const k of toppingKeys){if(k==='cinnamonDust'||k==='cocoaDust')continue;const p=toppingSources[k];if(!g.pouringFrom(k)&&!heldIngredient(held,k))layer('topping/'+k,p.x-p.w/2,p.y-p.h,p.w,p.h,()=>prop(toppingAsset[k],p.x,p.y,p.h))}}else for(const [i,id] of r.ids.entries()){if(!id||held?.kind==='pesto'&&(held.spread??'pesto')===id)continue;const item=fullArt.items[r.category+'/'+id as keyof typeof fullArt.items];if(!item)continue;const [x,y]=r.anchors[i];prop(item.sprite,x,y,r.itemH)}draw('caddy/'+r.category+'/lip',r.lip,r.rect)}}
 return {drawer,milk,snacks,caddies}
}
