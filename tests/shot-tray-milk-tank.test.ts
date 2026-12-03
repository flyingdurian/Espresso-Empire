import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {canDrop} from '../src/counter/drop-eligibility.ts'
import {drawShotRack,drawShotRackLip,shotTrayAssets,shotTrayPath} from '../src/counter/reserve-depth.ts'
import {drawMilkTank,loadMilkArt,milkTankArt,milkTankFraction,milkTankTouch,milkStationFiles} from '../src/counter/milk-station.ts'
import {milkTouch,shotPocketTouch,type TouchBox} from '../src/counter/touch-layout.ts'
import {servicePass,pocketSeat,reserveHead,shotReserveScale} from '../src/counter/service-pass.ts'
import {tool} from '../src/counter/drink-motion.ts'
import {glassHeight} from '../src/counter/espresso-bar.ts'
import {frontHot} from '../src/counter/hot-appliance.ts'
import {milkRefillPose} from '../src/counter/cold-station.ts'
import {fullArt} from '../src/counter/modular-full.ts'
import {previewBench} from '../src/counter/layer-overrides.ts'
const data=<T>(name:string)=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8')) as T
const game=()=>new Bench(data<Config>('counter'),data<Tuning>('tuning'))
const step=(g:Bench,to:number)=>{while(g.tick<to)g.step()}
const isWebp=(path:string)=>readFileSync(new URL('../public'+path,import.meta.url)).toString('ascii',8,12)==='WEBP'
const overlap=(a:TouchBox,b:TouchBox)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2

test('pre-rendered shot tray uses the original eight seat locations with two registered foreground row sprites',()=>{
 const calls:[string,number,number,number,number][]=[]
 const paint=(...a:typeof calls[number])=>{calls.push(a)}
 drawShotRack(paint);drawShotRackLip(paint,0);drawShotRackLip(paint,1)
 const r=servicePass.shots.well
 assert.equal(servicePass.shots.capacity,8)
 assert.deepEqual(calls,shotTrayAssets.map(k=>[k,r.x,r.y,r.w,r.h]))
 for(const id of shotTrayAssets)assert.ok(isWebp(shotTrayPath(id)),id)
 for(let i=0;i<8;i++){
  const p=pocketSeat('shots',i),touch=shotPocketTouch(i),source=tool('transfer',reserveHead,i)
  assert.equal(p.x,touch.x);assert.deepEqual(source.home,p);assert.equal(source.h,glassHeight*shotReserveScale)
 }
 assert.equal(tool('transfer',0,0).h,glassHeight)
})
test('milk tank level follows both concurrent charges and refill without crediting inventory early',()=>{
 const g=game(),cap=g.data.capacity
 assert.equal(milkTankFraction(g,g.tick),1)
 g.command({action:'steam',texture:'silky'});g.command({action:'steam',texture:'airy'})
 const a=g.steamJobs.silky!,b=g.steamJobs.airy!
 assert.ok(a&&b);assert.equal(g.milkTank,cap.milkTank-2*cap.milkBatch)
 assert.equal(milkTankFraction(g,g.tick),1)
 const quarter=a.start+Math.ceil((a.end-a.start)*.25);step(g,quarter)
 assert.equal(milkTankFraction(g,g.tick),g.milkTank/cap.milkTank)
 const before=g.milkTank,stock=g.milkReserve;g.command({action:'refillMilk'});const refill=g.milkRefill!
 assert.ok(refill);assert.equal(g.milkReserve,stock-refill.amount)
 const mid=(refill.start+refill.end)/2
 assert.equal(milkTankFraction(g,mid),(before+refill.amount/2)/cap.milkTank)
 step(g,refill.returnEnd!-1);assert.equal(g.milkTank,before)
 step(g,refill.returnEnd!);assert.equal(g.milkTank,before+refill.amount)
 assert.equal(milkTankFraction(g,g.tick),g.milkTank/cap.milkTank)
 step(g,Math.max(a.end,b.end));assert.equal(g.textures.silky,cap.milkBatch);assert.equal(g.textures.airy,cap.milkBatch)
})
test('empty, partial, and full reservoir use separate packaged liquid and glass layers',async()=>{
 const art=await loadMilkArt(async url=>{assert.ok(isWebp(url),url);return {src:url,width:100,height:100} as HTMLImageElement})
 assert.equal(Object.keys(art).length,Object.keys(milkStationFiles).length)
 const drawn:HTMLImageElement[]=[],clips:number[][]=[];let depth=0
 const ops={save(){depth++},restore(){assert.ok(--depth>=0)},drawImage(img:HTMLImageElement){drawn.push(img)},rect(...args:number[]){clips.push(args)}}
 const ctx=new Proxy(ops,{get(obj,k){return Object.hasOwn(obj,k)?Reflect.get(obj,k):()=>{}}}) as unknown as CanvasRenderingContext2D
 for(const f of [0,.5,1]){
  drawn.length=clips.length=0;drawMilkTank(ctx,art,f);assert.equal(depth,0)
  assert.deepEqual(drawn,f===0?[art.tankFrame,art.tankGlass]:[art.tankFrame,art.tankLiquid,art.tankGlass])
  if(f>0){const v=milkTankArt.view;assert.deepEqual(clips.at(-1),[v.x,v.y+v.h*(1-f),v.w,v.h*f])}
 }
})
test('tank refill target and both independent steam lanes clear each other and oven/press',()=>{
 const boxes=[milkTankTouch,...Object.values(milkTouch('silky')),...Object.values(milkTouch('airy'))]
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.equal(overlap(boxes[i],boxes[j]),false)
 for(const {x,y,w,h} of Object.values(frontHot))for(const b of boxes)assert.equal(overlap(b,{x:x+w/2,y:y+h/2,w,h}),false)
 const g=game();g.command({action:'cup',cup:'mug',slot:0});g.command({action:'cup',cup:'mug',slot:1})
 g.command({action:'steam',texture:'silky'});g.command({action:'steam',texture:'airy'})
 assert.equal(canDrop(g,{kind:'add',add:'milk'},'saucer/0'),false)
 assert.equal(canDrop(g,{kind:'add',add:'foam'},'saucer/1'),false)
 step(g,g.tick+g.ticks(g.data.stations.steamer))
 assert.ok(canDrop(g,{kind:'add',add:'milk'},'saucer/0'));assert.ok(canDrop(g,{kind:'add',add:'foam'},'saucer/1'))
 g.command({action:'dropPour',pour:{action:'add',add:'milk',slot:0}});g.command({action:'dropPour',pour:{action:'add',add:'foam',slot:1}})
 assert.ok(g.pouringFrom('milk'));assert.ok(g.pouringFrom('foam'))
 step(g,g.tick+g.ticks(g.data.stations.finish)+2)
 assert.deepEqual(g.cups[0]?.add,['milk']);assert.deepEqual(g.cups[1]?.add,['foam'])
})
test('tank tuner preview never mutates the live milk inventory',()=>{
 const g=game(),amount=g.milkTank
 assert.equal(previewBench(g,'milk-tank','empty').milkTank,0)
 assert.equal(previewBench(g,'milk-tank','full').milkTank,g.data.capacity.milkTank)
 assert.equal(g.milkTank,amount)
})

test('refill travels from current loose whole-milk carton and aligns its cap to the new tank inlet',()=>{
 const g=game();g.milkTank=2;g.command({action:'refillMilk'});const job=g.milkRefill!
 const start=milkRefillPose(job,job.approachStart!),end=milkRefillPose(job,job.returnEnd!)
 assert.deepEqual([start.x,start.y],fullArt.milk.seats[0]);assert.deepEqual([end.x,end.y],fullArt.milk.seats[0])
 const mid=milkRefillPose(job,(job.start+job.end)/2)
 assert.equal(mid.pouring,true);assert.ok(Math.abs(mid.spoutX-milkTankArt.inlet.x)<3);assert.ok(Math.abs(mid.spoutY-milkTankArt.inlet.y)<8)
})
