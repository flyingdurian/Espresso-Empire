import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {reviewFrontConfig,lineX} from '../src/counter/annotated-nav.ts'
import {castProfiles,frontLineBody,guestWalk,orderCardAnchor,perspectiveMark} from '../src/counter/guest-walk.ts'
import {dipFlavors,dipPose,dipPastryLength,dipOutputSeat,dipTouch,dipRect,dippedFood,modularArt} from '../src/counter/modular-live.ts'
import {fullArt,drawerAdds,drawerTargets,rig,snackKeys,milkAdds} from '../src/counter/modular-full.ts'
import {frontGalley} from '../src/counter/galley-layout.ts'
import {fridge,toppingSources,citrusPress} from '../src/counter/station-layout.ts'
import {iceRim,iceOriginalRim,iceRefinementScale,iceTouch} from '../src/counter/ice-service.ts'
import {servicePass,pocketSeat,juiceRack} from '../src/counter/service-pass.ts'
import {shotPocketTouch,shotRackTouch} from '../src/counter/touch-layout.ts'
const read=<T>(name:string):T=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'))
const game=()=>new Bench(read<Config>('counter'),read<Tuning>('tuning'))
const rect=(x:number,y:number,w:number,h:number)=>({x,y,w,h})
const center=(r:{x:number;y:number;w:number;h:number})=>rect(r.x+r.w/2,r.y+r.h/2,r.w,r.h)
const overlap=(a:{x:number;y:number;w:number;h:number},b:typeof a)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
test('fixed cast profiles and shared depth plane are independent of order index and personality',()=>{
 const c=reviewFrontConfig(read<Config>('counter'));assert.ok(c.orders.every(o=>o.ageGroup===undefined||['adult','teen','child'].includes(o.ageGroup)))
 for(const [look,v] of Object.entries(castProfiles)){
  const a=frontLineBody(undefined,look);assert.equal(a.h,v.height);assert.equal(frontLineBody(v.age,look).h,v.height)
  const far=perspectiveMark(lineX[0],a.h,.4);close(far.h,a.h*.4);assert.ok(far.y<a.y);assert.ok(orderCardAnchor(undefined,look)<a.y-a.h)
  const o={spot:0,look,frontLine:true};const front=guestWalk(o,{state:'waiting',fromLine:false},0,10,10,1),queued=guestWalk({...o,queueDepth:3},{state:'line',fromLine:false},0,10,10,1);assert.equal(front.h,a.h);assert.ok(queued.h<front.h&&queued.y<front.y)
 }
 assert.equal(frontLineBody('child').y,frontLineBody('adult').y);assert.ok(frontLineBody('child').h<frontLineBody('teen').h)
})
test('Amarena uses the rack template and labeled front slot; all catalog entries exist',()=>{
 const g=game();assert.equal(drawerTargets(g,'syrup')[3].add,'cherry');const r=rig('syrup');assert.equal(r.catalog.amarena.iconId,'amarena');assert.equal(r.catalog.amarena.liquidColor,'#9d243b');assert.ok(readFileSync(new URL('../public/empire_modular/'+r.iconRegistry.amarena,import.meta.url)).length>100)
 for(const a of [...drawerAdds('syrup'),...drawerAdds('powder'),...milkAdds])assert.ok(g.data.finishes[a],a)
 g.command({action:'syrupFront',add:'orangeSyrup'});assert.equal(drawerTargets(g,'syrup')[3].add,'orangeSyrup')
})
test('all six snack centers are exclusive and each real snack can be selected',()=>{
 const g=game(),boxes=fullArt.supply.slots.map(s=>center(s.hitbox));for(const [i,b] of boxes.entries()){assert.equal(overlap(b,fridge),false);for(const c of boxes.slice(i+1))assert.equal(overlap(b,c),false)}
 for(const food of snackKeys){assert.ok(g.data.foods[food]);g.towel.fill(null);g.command({action:'snack',food});assert.ok(g.towel.some(f=>f?.food===food),food)}
})
test('spread and sauce controls share their registered seats and do not overlap the powder controls',()=>{
 const g=game(),r=fullArt.rows;const spreads=[frontGalley.pesto,frontGalley.aioli];assert.equal(r.spread.ids.length,2)
 for(const [i,b] of spreads.entries()){close(b.x,r.spread.anchors[i][0]);close(b.y+b.h/2,r.spread.anchors[i][1]);assert.ok(!drawerTargets(g,'powder').some(p=>overlap(b,center(p))))}
 for(const [i,k] of (['caramelDrizzle','strawberryDrizzle','whiteChocolateDrizzle','honeyDrizzle'] as const).entries()){const b=toppingSources[k];close(b.x,r.sauce.anchors[i][0]);close(b.y,r.sauce.anchors[i][1])}
})
for(const flavor of dipFlavors)test(`two-second ${flavor} dip reaches two-thirds depth and remains serveable`,()=>{
 const g=game();g.towel[0]={food:'baked'};g.command({action:'dip',slot:0,flavor});const j=g.dipJob!;assert.equal(j.end-j.start,g.ticks(2));assert.equal(g.foodAt(g.dipPickupSlot),null)
 const origin={x:727,y:718,h:43},deep=dipPose(flavor,.5,origin),rest=dipPose(flavor,1,origin),seat=dipOutputSeat(flavor)
 close(deep.angle,Math.PI/2);close(deep.depth,dipPastryLength*2/3);close(deep.y+dipPastryLength/2-deep.surface,deep.depth);assert.ok(deep.clip);assert.ok(dipPose(flavor,.37,origin).splash>0);close(rest.angle,0);close(rest.depth,0);assert.equal(rest.dipped,true);close(rest.y+rest.foodH/2,seat.y)
 g.towel.fill({food:'brownie'});while(g.tick<j.end)g.step();assert.equal(g.foodAt(g.dipPickupSlot)?.food,dippedFood(flavor));g.command({action:'dipTake'});assert.equal(g.foodAt(g.dipPickupSlot)?.food,dippedFood(flavor))
})
test('ice is 22 percent smaller; shot capacity and all target geometry remain unchanged',()=>{
 close(iceRefinementScale,.78);close(iceRim.w,iceOriginalRim.w*.725*.78);close(iceRim.h,100*.78);assert.equal(iceRim.y+iceRim.h,744);assert.ok(iceTouch.w<iceRim.w);assert.equal(game().ice,6)
 const r=shotRackTouch();assert.equal(servicePass.shots.capacity,8);for(let i=0;i<8;i++){const b=shotPocketTouch(i),p=pocketSeat('shots',i);assert.equal(b.x,p.x);assert.ok(Math.abs(b.x-r.x)+b.w/2<=r.w/2);assert.ok(Math.abs(b.y-r.y)+b.h/2<=r.h/2)}
 const [x,y,w,h]=dipRect;assert.ok(x+w<citrusPress.x-citrusPress.w/2);assert.ok(y+h<juiceRack.y);assert.ok(y>Math.max(...modularArt.center.fourthOpeningAuditPolygon.map(p=>p[1])))
})
