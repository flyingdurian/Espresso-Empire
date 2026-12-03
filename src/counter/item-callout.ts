/** Presentation only: no pointer ownership, click interception, or gameplay mutations. */
export type ItemSprite={canvas:HTMLCanvasElement;logicalWidth:number;logicalHeight:number}
export type ScreenRect={x:number;y:number;w:number;h:number}
export type ItemTip={name:string;detail:string;sprite:ItemSprite;thumbnail?:ItemSprite;bounds?:ScreenRect}
export function calloutPlacement(anchor:ScreenRect,area:ScreenRect,w:number,h:number){
 const gap=12,margin=5,cx=anchor.x+anchor.w/2,cy=anchor.y+anchor.h/2
 const clamp=(n:number,lo:number,hi:number)=>Math.min(Math.max(lo,hi),Math.max(lo,n))
 const left=area.x+margin,right=area.x+area.w-margin,top=area.y+margin,bottom=area.y+area.h-margin
 // Prefer a side callout when there is room, keeping the ingredient itself visible.
 if(anchor.x+anchor.w+gap+w<=right){const y=clamp(cy-h/2,top,bottom-h);return {x:anchor.x+anchor.w+gap,y,side:'left',arrow:clamp(cy-y,14,h-14)}}
 if(anchor.x-gap-w>=left){const y=clamp(cy-h/2,top,bottom-h);return {x:anchor.x-gap-w,y,side:'right',arrow:clamp(cy-y,14,h-14)}}
 const x=clamp(cx-w/2,left,right-w)
 if(anchor.y-gap-h>=top)return {x,y:anchor.y-gap-h,side:'bottom',arrow:clamp(cx-x,14,w-14)}
 const y=clamp(anchor.y+anchor.h+gap,top,bottom-h)
 return {x,y,side:'top',arrow:clamp(cx-x,14,w-14)}
}
const screen=(r:DOMRect):ScreenRect=>({x:r.left,y:r.top,w:r.width,h:r.height})
export function itemCallouts(surface:HTMLElement,resolve:(n:HTMLElement)=>ItemTip|null){
 const card=document.createElement('div');card.className='ingredient-callout';card.id='ingredient-callout';card.setAttribute('role','tooltip');card.hidden=true
 const picture=document.createElement('div');picture.className='ingredient-callout-art'
 const copy=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('small');copy.append(name,detail);card.append(picture,copy)
 const glow=document.createElement('canvas');glow.className='ingredient-silhouette';glow.setAttribute('aria-hidden','true');glow.hidden=true
 document.body.append(glow,card)
 let current:HTMLElement|null=null,selected:HTMLElement|null=null,tip:ItemTip|null=null,touchTimer=0,painted='' 
 function clear(){window.clearTimeout(touchTimer);touchTimer=0;current?.classList.remove('item-luminous');current?.removeAttribute('aria-describedby');current=null;tip=null;painted='';card.hidden=true;glow.hidden=true}
 function position(){
  if(!current||!tip||!current.isConnected){clear();return}
  const a=tip.bounds??screen(current.getBoundingClientRect()),s=screen(surface.getBoundingClientRect())
  const area={x:Math.max(0,s.x),y:Math.max(0,s.y),w:Math.max(0,Math.min(innerWidth,s.x+s.w)-Math.max(0,s.x)),h:Math.max(0,Math.min(innerHeight,s.y+s.h)-Math.max(0,s.y))}
  if(a.x+a.w<area.x||a.x>area.x+area.w||a.y+a.h<area.y||a.y>area.y+area.h){clear();return}
  card.style.maxWidth=Math.max(100,Math.min(228,area.w-16))+'px'
  const p=calloutPlacement(a,area,card.offsetWidth,card.offsetHeight)
  card.dataset.pointer=p.side;card.style.setProperty('--pointer-offset',p.arrow+'px');card.style.left=p.x+'px';card.style.top=p.y+'px'
  if(!tip.bounds){glow.hidden=true;return}
  // Generate a true alpha silhouette halo, with the opaque sprite cut back out.
  const pad=12,ww=Math.max(1,a.w),hh=Math.max(1,a.h),cw=ww+pad*2,ch=hh+pad*2
  const width=Math.ceil(cw*2),height=Math.ceil(ch*2),key=[a.x,a.y,a.w,a.h,area.x,area.y,area.w,area.h].join('/')
  if(key===painted)return;painted=key
  if(glow.width!==width||glow.height!==height){glow.width=width;glow.height=height}
  const pen=glow.getContext('2d')!;pen.setTransform(width/cw,0,0,height/ch,0,0);pen.clearRect(0,0,cw,ch)
  pen.save();pen.shadowColor='#ffc75a';pen.shadowBlur=10;pen.drawImage(tip.sprite.canvas,pad,pad,ww,hh);pen.shadowBlur=4;pen.shadowColor='#fff0a4';pen.drawImage(tip.sprite.canvas,pad,pad,ww,hh);pen.restore()
  pen.save();pen.globalCompositeOperation='destination-out';pen.drawImage(tip.sprite.canvas,pad,pad,ww,hh);pen.drawImage(tip.sprite.canvas,pad,pad,ww,hh);pen.restore()
  const gx=a.x-pad,gy=a.y-pad
  Object.assign(glow.style,{left:gx+'px',top:gy+'px',width:cw+'px',height:ch+'px',clipPath:`inset(${Math.max(0,area.y-gy)}px ${Math.max(0,gx+cw-area.x-area.w)}px ${Math.max(0,gy+ch-area.y-area.h)}px ${Math.max(0,area.x-gx)}px)`});glow.hidden=false
 }
 function show(n:HTMLElement,touch=false){
  if(current===n&&tip){if(touch){window.clearTimeout(touchTimer);touchTimer=window.setTimeout(hide,1800)}return}
  clear();const next=resolve(n);if(!next)return
  current=n;tip=next;n.setAttribute('aria-describedby',card.id);if(!next.bounds)n.classList.add('item-luminous')
  name.textContent=next.name;detail.textContent=next.detail;picture.replaceChildren((next.thumbnail??next.sprite).canvas);card.hidden=false;position()
  if(touch)touchTimer=window.setTimeout(hide,1800)
 }
 function hide(){clear();if(selected?.isConnected)show(selected)}
 function select(n:HTMLElement|null){selected=n;if(n)show(n);else clear()}
 function reset(){selected=null;clear()}
 // Rebuilt hotspots must never leave an orphaned fixed-position overlay behind.
 function identity(n:HTMLElement){return [n.dataset.carry,n.dataset.itemCarry,n.dataset.snack,n.dataset.shotKind,n.dataset.equipmentClock,n.dataset.itemSprite,n.getAttribute('aria-label')].join('|')}
 function replacement(n:HTMLElement){const key=identity(n);return Array.from(document.querySelectorAll<HTMLElement>('#targets [data-carry],#targets [data-item-carry],#targets [data-snack],#targets [data-shot-kind],#targets [data-item-sprite]')).find(x=>identity(x)===key)??null}
 function refresh(){
  if(selected&&!selected.isConnected)selected=replacement(selected)
  if(current&&!current.isConnected){const next=replacement(current);clear();if(next)show(next);else if(selected)show(selected)}
  else if(current&&tip)position()
 }
 return {show,hide,select,reset,refresh}
}
