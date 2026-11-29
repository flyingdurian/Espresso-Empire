import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {canDrop} from '../src/counter/drop-eligibility.ts'
import {nearestDrop} from '../src/counter/drop-target.ts'
import {modularArt,supplyMask,supplySeats,dipFlavors,dippedFood,dipTouch,microwaveTouch} from '../src/counter/modular-live.ts'
const read=<T>(n:string):T=>JSON.parse(readFileSync(new URL('../public/data/'+n+'.json',import.meta.url),'utf8'))
const game=()=>new Bench(read<Config>('counter'),read<Tuning>('tuning'))
test('center compartment seats are exclusive, upper panini, lower cornetti, fourth guarded',()=>{
 const a=supplySeats('panino'),b=supplySeats('raw');assert.equal(a.length,4);assert.equal(b.length,4)
 assert.ok(Math.max(...a.map(p=>p.y+p.h))<Math.min(...b.map(p=>p.y)))
 assert.ok([...a,...b].every(p=>p.y+p.h<512));assert.equal(modularArt.center.rect[1]+modularArt.center.rect[3],511)
 for(const [i,p] of [...a,...b].entries())for(const q of [...a,...b].slice(i+1))assert.ok(p.x+p.w<=q.x||q.x+q.w<=p.x||p.y+p.h<=q.y||q.y+q.h<=p.y)
})
test('live tap uses original loading command and masks its exact visual seat',()=>{
 const g=game();g.command({action:'load',slot:0,sourceSeat:2});assert.equal(g.ovenSlots[0].state,'loaded');assert.equal(supplyMask(g,'raw'),11)
 g.command({action:'load',slot:0,sourceSeat:1});assert.equal(g.foodFlights.length,1)
 g.command({action:'sandwich',slot:0,sourceSeat:1});assert.equal(g.pressSlots[0].state,'loaded');assert.equal(supplyMask(g,'panino'),13)
 for(let i=0;i<g.ticks(g.data.stations.foodFlight)+1;i++)g.step();assert.equal(supplyMask(g,'raw'),15)
})
test('dip exact eligibility, one item reserved, no duplicate or premature collection',()=>{
 const g=game(),flavor=dipFlavors[0];g.towel[0]={food:'baked'};assert.equal(canDrop(g,{kind:'food',slot:0},'dipWell/0'),true)
 assert.equal(canDrop(g,{kind:'food',slot:0},'dipWell/4'),false)
 g.command({action:'dip',slot:0,flavor});assert.equal(g.towel[0],null);const job=g.dipJob!;assert.ok(job)
 g.command({action:'dipTake'});assert.equal(g.dipJob,job);g.command({action:'dip',slot:0,flavor});assert.equal(g.dipJob,job)
 while(g.tick<job.end)g.step();g.towel.fill({food:'brownie'});g.command({action:'dipTake'});assert.equal(g.dipJob,job)
 g.towel[0]=null;g.command({action:'dipTake'});assert.equal(g.foodAt(0)?.food,dippedFood(flavor));assert.equal(g.dipJob,null)
 g.command({action:'dipTake'});assert.equal(g.towel.filter(f=>f?.food===dippedFood(flavor)).length,1)
 assert.equal(nearestDrop(15,15,12,[{target:'dip',dest:'dipWell/0',rect:{left:16,top:10,right:26,bottom:20}}]),null)
})
test('microwave uses original timer and collects one item after opening',()=>{
 const g=game();g.command({action:'microwavePress'});assert.ok(g.microLoaded);assert.equal(g.microwave,null)
 g.command({action:'microwavePress'});const job=g.microwave!;assert.equal(job.end-job.start,g.ticks(g.data.stations.microwave));assert.equal(g.microDoorOpen,false)
 while(g.tick<job.end)g.step();assert.equal(g.microReady,true);g.command({action:'microwavePress'});assert.ok(g.microDoorOpen);g.command({action:'microwavePress'});assert.equal(g.foodAt(0)?.food,'baked');assert.equal(g.microReady,false)
 assert.equal(dipFlavors.length,4);assert.ok(dipTouch(0).clip.startsWith('polygon('));assert.ok(microwaveTouch().clip.startsWith('polygon('))
})
