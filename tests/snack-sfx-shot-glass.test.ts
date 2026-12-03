import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {drawerSound,machineSoundActive,machineSounds} from '../src/counter/action-sound.ts'
import {CafeAudio} from '../src/counter/audio.ts'
import {drawerNames,snackKeys,snackArt} from '../src/counter/modular-full.ts'
import {canDrop} from '../src/counter/drop-eligibility.ts'
import {snackPose,snackFlying} from '../src/counter/snack-motion.ts'
import {frontFoodSeat,pocketSeat,shotReserveScale} from '../src/counter/service-pass.ts'
import {glassAspect,glassHeight} from '../src/counter/espresso-bar.ts'
const read=<T>(name:string):T=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'))
const game=()=>new Bench(read<Config>('counter'),read<Tuning>('tuning'))
const advance=(g:Bench,end:number)=>{while(g.tick<end)g.step()}
const almost=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)

test('drawer audio is directional and only emitted on a real target change',()=>{
 for(const drawer of drawerNames){assert.equal(drawerSound(drawer,0,1),drawer+'-slide-open');assert.equal(drawerSound(drawer,1,0),drawer+'-slide-close');assert.equal(drawerSound(drawer,1,1),undefined)}
})
test('audio observer plays both drawer slide cues once, including automatic closing',()=>{
 const g=game(),a=new CafeAudio(),heard:string[]=[]
 // Isolated audio observer: no physical audio device is needed for event accounting.
 const internals=a as unknown as {ctx:AudioContext;cue:(id:string)=>void}
 internals.ctx={currentTime:0} as AudioContext;internals.cue=id=>heard.push(id)
 a.machines(g)
 for(const n of drawerNames){g.command({action:'modularDrawer',drawer:n});a.machines(g);a.machines(g);advance(g,g.tick+g.ticks(.4));g.modularDrawers[n].closeAfter=true;g.step();a.machines(g);a.machines(g)}
 assert.deepEqual(heard,['syrup-slide-open','syrup-slide-close','powder-slide-open','powder-slide-close'])
})
test('independent steam lane, espresso, tea, and frappe sound loops follow actual jobs',()=>{
 const g=game();assert.ok(machineSounds.every(n=>!machineSoundActive(g,n)))
 g.command({action:'pull',shot:'standard',head:0,lane:0});g.command({action:'blend'});g.command({action:'tea'});g.command({action:'steam',texture:'airy'});g.command({action:'steam',texture:'silky'})
 for(const n of ['pump-loop','frappe-loop','tea-loop','steam-airy-loop','steam-silky-loop'] as const)assert.equal(machineSoundActive(g,n),true,n)
 assert.equal(machineSoundActive(g,'blend-loop'),false)
 advance(g,g.tick+g.ticks(30));assert.ok(machineSounds.every(n=>!machineSoundActive(g,n)))
})
test('all six rack snacks use the existing food flight duration, arc, and exact return target',()=>{
 for(const [i,food] of snackKeys.entries()){
  const g=game();g.command({action:'snack',food});const slot=g.foodIndex,job=g.snackFlights[0],rack=snackArt(food)!,seat=frontFoodSeat(slot,g.towel.length)
  assert.equal(job.end-job.start,g.ticks(g.data.stations.foodFlight));assert.equal(snackFlying(g,slot),true)
  const start=snackPose(job,job.start,g.towel.length)!,mid=snackPose(job,(job.start+job.end)/2,g.towel.length)!,end=snackPose(job,job.end,g.towel.length)!
  almost(start.x,rack.seat[0]);almost(start.y,rack.seat[1]);almost(end.x,seat.x);almost(end.y,seat.y);almost(mid.y,(start.y+end.y)/2-60)
  advance(g,job.end);assert.equal(g.snackFlights.length,0);assert.equal(g.towel[slot]?.food,food)
  assert.equal(canDrop(g,{kind:'food',slot},'snackRack/'+i),true);assert.equal(canDrop(g,{kind:'food',slot},'snackRack/'+((i+1)%6)),false)
  g.command({action:'returnSnack',slot,food:snackKeys[(i+1)%6]});assert.equal(g.towel[slot]?.food,food)
  g.command({action:'returnSnack',slot,food});assert.equal(g.towel[slot],null);assert.equal(g.source,'cup')
  const back=g.snackFlights[0];assert.equal(back.returning,true);almost(snackPose(back,back.start,g.towel.length)!.x,seat.x);almost(snackPose(back,back.end,g.towel.length)!.x,rack.seat[0]);advance(g,back.end);assert.equal(g.snackFlights.length,0)
  assert.equal(canDrop(g,{kind:'food',slot},'snackRack/'+i),false)
 }
})
test('discarding or replacing a snack cancels its incoming flight without resurrecting food',()=>{
 const g=game();g.command({action:'snack',food:'cookie'});const slot=g.foodIndex;g.command({action:'trash',target:{kind:'food',slot}});assert.equal(g.snackFlights.length,0)
 g.command({action:'snack',food:'pretzel'});assert.equal(g.snackFlights.length,1);assert.equal(g.snackFlights[0].food,'pretzel');assert.equal(g.towel[slot]?.food,'pretzel')
})
test('handleless glass fits every unchanged shot well and the replacement assets are packaged',()=>{
 for(let i=0;i<8;i++)assert.ok(glassHeight*shotReserveScale*glassAspect<pocketSeat('shots',i).w-3)
 const glass=readFileSync(new URL('../public/station/shot-glass.webp',import.meta.url));assert.equal(glass.toString('ascii',8,12),'WEBP')
 for(const name of ['pump-loop','frappe-loop','tea-loop','steam-airy-loop','steam-silky-loop',...drawerNames.flatMap(n=>[n+'-slide-open',n+'-slide-close'])])assert.equal(readFileSync(new URL('../public/audio/'+name+'.m4a',import.meta.url)).toString('ascii',4,8),'ftyp')
})

test('a rapid tap reverses the current flight and a completed drag seats immediately',()=>{
 const g=game();g.command({action:'snack',food:'cookie'});const j=g.snackFlights[0];advance(g,j.start+1);const before=snackPose(j,g.tick,g.towel.length)!;g.command({action:'returnSnack',slot:j.slot,food:'cookie'});const r=g.snackFlights[0];assert.ok(r.returning);const after=snackPose(r,g.tick,g.towel.length)!;almost(before.x,after.x);almost(before.y,after.y);almost(before.angle,after.angle);advance(g,r.end)
 g.command({action:'snack',food:'pretzel'});const slot=g.foodIndex;g.command({action:'returnSnack',slot,food:'pretzel',dragged:true});assert.equal(g.towel[slot],null);assert.equal(g.snackFlights.length,0)
})
