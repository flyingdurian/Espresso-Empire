import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config,type Shot} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {ballisticPoint,shotFillProgress,drawLiquidJet,drawSprinkles,drawPumpSpray} from '../src/counter/liquid-vfx.ts'
import {shotVisualSeat,shotReserveLift,shotReserveScale,pocketSeat,frontFoodSeat,servicePass,reserveHead} from '../src/counter/service-pass.ts'
import {glassHeight,doseVolume} from '../src/counter/espresso-bar.ts'
import {pourPose,travelingPumpPose,tool} from '../src/counter/drink-motion.ts'
import {drawerAdds} from '../src/counter/modular-full.ts'
import {machineSoundActive,pourCue,pourCueAt,snackCue} from '../src/counter/action-sound.ts'
import {CafeAudio} from '../src/counter/audio.ts'
import {actionTimers} from '../src/counter/action-timers.ts'
import {filterPose,filterSockets} from '../src/counter/filter-pose.ts'
const data=<T>(name:string):T=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'))
const game=()=>new Bench(data<Config>('counter'),data<Tuning>('tuning'))
const advance=(g:Bench,end:number)=>{while(g.tick<end)g.step()}
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)
test('short and standard fill increase monotonically and finish at the unchanged dose; drops accelerate',()=>{
 for(const shot of ['short','standard'] as Shot[]){let old=0;for(let i=0;i<=100;i++){const v=shotFillProgress(i/100,shot);assert.ok(v>=old-1e-9&&v<=1+1e-9);old=v}near(old,1);near(doseVolume(shot),.97)}
 const a={x:1,y:3},b={x:8,y:103};assert.deepEqual(ballisticPoint(a,b,0),a);assert.deepEqual(ballisticPoint(a,b,1),b);assert.ok(ballisticPoint(a,b,.5).y<(a.y+b.y)/2)
 let depth=0,drawn=0;const ctx=new Proxy({save(){depth++},restore(){assert.ok(--depth>=0)},ellipse(...args:number[]){assert.ok(args.every(Number.isFinite));assert.ok(args[2]>=0&&args[3]>=0);drawn++}}, {get:(o,k)=>Reflect.get(o,k)??(()=>{})}) as unknown as CanvasRenderingContext2D
 for(let i=0;i<=100;i++){drawLiquidJet(ctx,a,b,i/100,'#793a17',2.5);drawSprinkles(ctx,a,b,i/100,'#89643a');drawPumpSpray(ctx,a,b,i/100,'#ad6531');assert.equal(depth,0)}assert.ok(drawn>0)
})
test('raised visual seats and pours agree without moving the protected shot touch coordinates',()=>{
 near(shotReserveLift/(glassHeight*shotReserveScale),.125)
 for(let i=0;i<8;i++){const p=pocketSeat('shots',i),s=shotVisualSeat(i);near(p.x,s.x);near(p.y-s.y,shotReserveLift);const a=pourPose('transfer',0,reserveHead,i,{x:713,y:590},.93,undefined);const b=pourPose('transfer',1,reserveHead,i,{x:713,y:590},.93,undefined);near(a.y,s.y);near(b.y,s.y)}
})
test('all nine syrup variants remain upright with actual right-hand nozzle and bottle above the rim',()=>{
 for(const a of [...drawerAdds('syrup'),'cherry'] as const){if(a==='water')throw Error('Water cannot be a syrup');const rim={x:713,y:590},aspect=520/991,start=travelingPumpPose(a,0,rim,aspect),mid=travelingPumpPose(a,.45,rim,aspect),end=travelingPumpPose(a,1,rim,aspect);near(mid.nozzle.x,rim.x);assert.ok(mid.x<rim.x&&mid.nozzle.y<mid.y&&mid.y<rim.y&&mid.plunger>0);assert.equal(mid.angle,0);near(start.x,end.x);near(start.y,end.y);assert.equal(pourCue(a),'syrup-dispense')}
 for(const a of [...drawerAdds('powder'),'cinnamonDust','cocoaDust'] as const)assert.equal(pourCue(a),'sprinkle')
})
test('both spread jobs are 1.5 seconds and hidden; no credit or grill starts early',()=>{
 const g=game();for(const [i,spread] of ['pesto','aioli'].entries()){g.command({action:'sandwich',slot:i});g.command({action:'pesto',slot:i,spread:spread as 'pesto'|'aioli'});assert.equal(g.pressSlots[i].pestoJob!.end-g.tick,g.ticks(1.5))}
 assert.ok(!actionTimers(g).some(j=>j.id.startsWith('pesto/')));const end=g.pressSlots[0].pestoJob!.end;advance(g,end-1);assert.equal(g.pressSlots[0].pesto,false);assert.ok(!g.pressSlots[1].aioli);advance(g,end);assert.equal(g.pressSlots[0].pesto,true);assert.equal(g.pressSlots[1].aioli,true)
})
test('dip and syrup effects emit once from committed cycle; microwave loop ends with one ding',()=>{
 const g=game(),audio=new CafeAudio(),heard:string[]=[];const stub=audio as unknown as {ctx:AudioContext;cue:(id:string)=>void};stub.ctx={currentTime:0} as AudioContext;stub.cue=id=>heard.push(id)
 audio.machines(g);g.command({action:'cup',cup:'paper',slot:0});g.command({action:'add',add:'cherry',slot:0});const pour=g.pouringAt(0)!;assert.ok(pour);advance(g,Math.ceil(pour.start+(pour.end-pour.start)*pourCueAt('cherry')));audio.machines(g);audio.machines(g);assert.equal(heard.filter(x=>x==='syrup-dispense').length,1)
 g.towel[0]={food:'baked'};g.command({action:'dip',slot:0,flavor:'hazelnut'});const dip=g.dipJob!;assert.ok(dip);advance(g,Math.ceil(dip.start+(dip.end-dip.start)*.31));audio.machines(g);audio.machines(g);assert.equal(heard.filter(x=>x==='dip-splash').length,1)
 g.command({action:'microwavePress'});g.command({action:'microwavePress'});assert.ok(g.microwave);assert.ok(machineSoundActive(g,'microwave-loop'));audio.machines(g);advance(g,g.microwave!.end);audio.machines(g);audio.machines(g);assert.equal(machineSoundActive(g,'microwave-loop'),false);assert.equal(heard.filter(x=>x==='microwave-ding').length,1)
 audio.dipSlide(true);audio.dipSlide(false);assert.deepEqual(heard.slice(-2),['dip-glass-open','dip-glass-close']);for(const a of ['snack','returnSnack','brownie','returnBrownie'])assert.equal(snackCue(a),'wrapper-crinkle')
})
test('asset pack includes all eight new AAC cues and exact high-resolution food reserve registration',()=>{
 for(const a of ['syrup-dispense','sprinkle','dip-splash','dip-glass-open','dip-glass-close','microwave-loop','microwave-ding','wrapper-crinkle'])assert.equal(readFileSync(new URL('../public/audio/'+a+'.m4a',import.meta.url)).toString('ascii',4,8),'ftyp')
 for(const section of ['panini','pastries'] as const){const bay=servicePass[section],first=2+(section==='panini'?0:servicePass.panini.capacity);for(let i=0;i<bay.capacity;i++){const p=pocketSeat(section,i),f=frontFoodSeat(first+i,2);near(f.x,p.x);assert.ok(f.h>0);if(section==='panini')assert.ok(f.h*404/303<p.w);else assert.ok(f.h<p.h)}}
 for(const path of ['forno/spread-applicator.webp','empire_modular/empire_reserve_sandwich_polished_brass.webp','empire_modular/empire_reserve_pastry_polished_brass.webp'])assert.equal(readFileSync(new URL('../public/'+path,import.meta.url)).toString('ascii',8,12),'WEBP')
})
test('lock pose starts and finishes at the exact socket with a small axial seating movement',()=>{
 const g=game();g.serviceHead=1;g.basket='locking';g.basketCycle={start:10,end:24};const a=filterPose(g,10),b=filterPose(g,17),c=filterPose(g,24);near(a.x,filterSockets[1]);near(a.y,514);assert.ok(b.y<514&&b.lock!>0);near(c.y,514);assert.equal(a.lock,0);assert.equal(c.lock,8)
})
