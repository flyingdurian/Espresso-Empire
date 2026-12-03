import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bench,type Config} from '../src/counter/bench.ts'
import type {Tuning} from '../src/content/model.ts'
import {actionTimers,keyCountdowns,equipmentTimerBlockers} from '../src/counter/action-timers.ts'
import {drawerItemRect,drawerSlotAdd,drawerAmount,slotRect,drawerNames,drawerAdds} from '../src/counter/modular-full.ts'
import {marbleCapGeometry,marbleDepthReduction,lockFace} from '../src/counter/counter-polish.ts'
import {calloutPlacement} from '../src/counter/item-callout.ts'
import {frontHot} from '../src/counter/hot-appliance.ts'
import {rearOven,rearPress} from '../src/counter/rear-layout.ts'
const data=<T>(name:string):T=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'))
const game=()=>new Bench(data<Config>('counter'),data<Tuning>('tuning'))
test('separate active extraction and steam keys count down from actual cycle endpoints',()=>{
 const g=game();g.groups[0].extraction={start:0,end:200,shot:'short',lane:0};g.groups[1].extraction={start:20,end:220,shot:'standard',lane:1};g.steamJobs.silky={start:0,end:200,amount:1};g.steamJobs.airy={start:40,end:240,amount:1}
 const values=keyCountdowns(g,100);assert.deepEqual([...values],[['pull/0/short','05'],['pull/1/standard','06'],['steam/silky','05'],['steam/airy','07']]);assert.equal(keyCountdowns(g,200).has('pull/0/short'),false);assert.equal(keyCountdowns(g,0).has('pull/1/standard'),false)
 assert.ok(actionTimers(g).filter(x=>x.id.startsWith('pull/')||x.id.startsWith('steam/')).every(x=>x.key&&!x.face))
})
test('integrated oven and press clocks stay within each appliance in both views; blockers explicit',()=>{
 const g=game();for(const s of [...g.ovenSlots,...g.pressSlots])s.cook={start:0,end:200};g.brew=g.blend=g.grind=g.compacting=g.microwave=g.citrus=g.wash={start:0,end:200}
 for(const kitchen of [false,true]){const timers=actionTimers(g,kitchen);for(const station of ['oven','press'] as const){const b=kitchen?(station==='oven'?rearOven:rearPress):frontHot[station];const clocks=timers.filter(j=>j.id.startsWith(station+'/'));assert.equal(clocks.length,station==='oven'?g.ovenSlots.length:g.pressSlots.length);for(const j of clocks){const f=j.face!;assert.ok(j.x-f.w/2>=b.x&&j.x+f.w/2<=b.x+b.w&&j.y-f.h/2>=b.y&&j.y+f.h/2<=b.y+b.h)}}}
 for(const id of ['tea','blend','compact','grinder'])assert.ok(actionTimers(g,false).find(j=>j.id===id)?.face)
 assert.ok(actionTimers(g,true).find(j=>j.id==='wash')?.face);for(const id of Object.keys(equipmentTimerBlockers))assert.equal(actionTimers(g,false).find(j=>j.id===id)?.face,undefined)
})
test('all visible drawer variants resolve to the exact authored rectangle, not native aspect ratio',()=>{
 const g=game();for(const name of drawerNames){for(const state of [0,1]){g.modularDrawers[name]={from:state,target:state,at:g.tick,closeAfter:false};for(const [i] of drawerAdds(name).entries()){const add=drawerSlotAdd(g,name,i),r=drawerItemRect(g,add);assert.deepEqual(r,slotRect(name,i,drawerAmount(g,name)))}}}
 g.syrupFront='orangeSyrup';assert.ok(drawerItemRect(g,'orangeSyrup'));assert.equal(drawerItemRect(g,'cherry'),undefined)
})
test('marble depth reduces 25 percent while original seam and every lower pixel remain registered',()=>{
 const cap=marbleCapGeometry(360,187);assert.equal(marbleDepthReduction,.25);assert.ok(Math.abs(cap.visibleDepth/cap.depth-.75)<1e-9);assert.ok(Math.abs(cap.top+cap.visibleDepth-cap.front)<1e-9);assert.equal(cap.front,360+cap.depth)
 assert.ok(lockFace.rise>0&&Math.abs(lockFace.angle)<.06&&lockFace.scaleY<.68)
})
test('speech callout points toward the item without occupying it when room is available',()=>{
 const area={x:10,y:20,w:600,h:400},a={x:180,y:150,w:20,h:85};const p=calloutPlacement(a,area,210,72);assert.equal(p.side,'left');assert.ok(p.x>a.x+a.w&&p.x+210<=area.x+area.w&&p.y>=area.y&&p.y+72<=area.y+area.h)
 const b={x:560,y:160,w:30,h:40},q=calloutPlacement(b,area,210,72);assert.equal(q.side,'right');assert.ok(q.x+210<b.x)
})
