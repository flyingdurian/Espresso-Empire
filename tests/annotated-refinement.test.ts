import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {reviewFrontConfig,reviewSwipe,reviewKey,lineX} from '../src/counter/annotated-nav.ts'
import {dipFlavors,dippedFood,modularArt,supplyBounds} from '../src/counter/modular-live.ts'
import {guestWalk,frontLineBody} from '../src/counter/guest-walk.ts'
const read=<T>(n:string):T=>JSON.parse(readFileSync(new URL('../public/data/'+n+'.json',import.meta.url),'utf8'))
const config=()=>read<Config>('counter')
const game=(cfg=config())=>new Bench(cfg,read<Tuning>('tuning'))
test('front line has four exclusive positions, side and kitchen navigation, two matching fingers',()=>{
 const c=reviewFrontConfig(config());assert.ok(c.orders.every(o=>o.end==='Door'&&o.spot<4));assert.equal(new Set(lineX).size,4)
 assert.equal(reviewKey('Door','d'),'Window');assert.equal(reviewKey('Window','s'),'Kitchen');assert.equal(reviewKey('Kitchen','w'),'Door')
 assert.equal(reviewSwipe('Door',-60,0,0,0),undefined);assert.equal(reviewSwipe('Door',-60,0,50,0),undefined);assert.equal(reviewSwipe('Door',-60,3,-51,5),'Window')
 assert.ok(frontLineBody('child').h<frontLineBody('adult').h)
 const o={spot:0,look:'a',frontLine:true,ageGroup:'adult' as const};const front=guestWalk(o,{state:'waiting',fromLine:false},1,10,10,1),far=guestWalk({...o,queueDepth:3},{state:'line',fromLine:false},1,10,10,1);assert.ok(far.h<front.h)
})
test('pantry uses two adjacent broad targets above the protected fourth shelf',()=>{
 const a=supplyBounds('raw'),b=supplyBounds('panino');assert.ok(a.x+a.w/2<=b.x-b.w/2);assert.ok(a.w>=80&&b.w>=80);assert.ok(a.y+a.h/2<531&&b.y+b.h/2<531);assert.ok(modularArt.pantry.rect[1]+modularArt.pantry.rect[3]<531)
})
for(const flavor of dipFlavors)test('completed '+flavor+' remains a real food item when both towels are full',()=>{
 const cfg=config();cfg.orders[0]={...cfg.orders[0],end:'Door',food:dippedFood(flavor),drink:null};const g=game(cfg);g.towel[0]={food:'baked'};g.command({action:'dip',slot:0,flavor});const job=g.dipJob!;while(g.tick<job.end)g.step();g.towel.fill({food:'brownie'});g.guests[0].state='waiting';g.guests[0].left=10000;assert.equal(g.foodAt(g.dipPickupSlot)?.food,dippedFood(flavor));assert.ok(g.canServe(0,'food',g.dipPickupSlot,true));g.command({action:'serve',guest:0,kind:'food',slot:g.dipPickupSlot});assert.equal(g.dipJob,null);assert.equal(g.guests[0].gotFood,true);assert.equal(g.towel.every(f=>f?.food==='brownie'),true)
})
test('aioli uses spread timing and distinct cooked output',()=>{
 const g=game();g.command({action:'sandwich',slot:0});g.command({action:'pesto',slot:0,spread:'aioli'});const job=g.pressSlots[0].pestoJob!;assert.ok(job);while(g.tick<job.end)g.step();assert.equal(g.pressSlots[0].aioli,true);assert.equal(g.pressSlots[0].pesto,false);g.command({action:'press',slot:0});const cook=g.pressSlots[0].cook!;assert.ok(cook);while(g.tick<cook.end)g.step();g.command({action:'press',slot:0});assert.ok(g.towel.some(f=>f?.food==='aioli'))
})
