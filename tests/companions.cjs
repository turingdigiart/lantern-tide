/* Companion ledger, lamp calls and combat. No DOM or test hooks in the shipping game. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
globalThis.window = globalThis;
const src = path.join(__dirname,'..','src');
require(path.join(src,'art.js'));
const ctx = vm.createContext({
  Story: JSON.parse(fs.readFileSync(path.join(src,'story.json'),'utf8')),
  hero: {x:10,y:15,dashCD:1,inv:0}, enemies: [], objects: [], panel:'', panelData:{}, stats:{maxHp:60},
  RADIUS:60,pendingStory:'',len:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),bearing:(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),
  openPanel(name,z){ctx.panel=name;ctx.panelData=z},
  hitFoe(e,v){e.hp-=v}
});
for(const k of ['sfx','tone','note','save','change','renderPanel'])ctx[k]=()=>{};
const source = fs.readFileSync(path.join(src,'game-companions.js'),'utf8');
const pets = vm.runInContext('const {min,max,abs,sin,cos,round,floor,ceil,PI}=Math;'+
  source.replace('return {fresh,valid,enter','return {beat,accept,fresh,valid,enter')+'\nPets',ctx);
const s = ctx.S = {pets:pets.fresh(),stage:0,hp:30};
const p = s.pets;
assert(pets.valid(s));
for(const bad of [{active:0},{training:2},{practice:.1},{xp:[-1]},{meal:[0,0,0,0,0,2]},{active:6}]){
  assert.equal(pets.valid({pets:{...p,...bad}}),false);
}
for(let stage=0;stage<3;stage++){
  s.stage=stage;ctx.objects=[];pets.enter();
  const world=Art.map(stage);
  assert.equal(ctx.objects.length,stage?2:3);
  for(const o of ctx.objects){
    assert(world.walk(o.x,o.y,6));
    if(o.i===6)continue;
    pets.interact(o);const failed=ctx.panelData;pets.beat(failed,700);assert(failed.failed);
    pets.command('petRetry');const z=ctx.panelData;
    for(const ms of [90,200,310,1300])pets.beat(z,ms);
    assert(z.reply);assert.equal(p.xp[o.i],-1);
    ctx.panel='';pets.accept(z);assert.equal(p.xp[o.i],-1);
    ctx.panel='pets';pets.accept(z);assert.equal(p.xp[o.i],0);
    assert(!ctx.objects.includes(o));assert(pets.valid(s));
  }
}
ctx.panelData={home:true};
pets.command('petFeed/0');pets.command('petFeed/0');assert.equal(p.xp[0],2);
pets.command('petTrain/0');pets.command('petWalk/0');assert.equal(p.active,-1);
pets.command('petWalk/1');pets.command('petTrain/1');assert.equal(p.training,0);
assert(!pets.valid({pets:{...p,active:0}}));
ctx.panel='';pets.step(16);assert.equal(p.xp[0],4);assert(pets.valid(JSON.parse(JSON.stringify(s))));
ctx.enemies=[{x:18,y:26,hp:400,alert:true,radius:5}];
for(let i=1;i<=6;i++){
  const k=i%6;
  if(k===0){pets.step(80);assert.equal(p.training,-1);assert.equal(p.xp[0],12)}
  ctx.panel='pets';if(p.active!==k)pets.command('petWalk/'+k);
  assert.equal(p.active,k);ctx.panel='';
  const e=ctx.enemies[0],before=e.hp;
  pets.step(.4);assert(e.hp<before);
  const hp=s.hp,left=e.hp; pets.pulse();pets.kill();assert(pets.valid(s));
  if(k===0||k===4)assert(s.hp>hp);
  if(k===1||k===3)assert(e.hp<left);
  if(k===2)assert(ctx.hero.dashCD<1);
  if(k===5)assert(ctx.hero.inv>0);
  assert.equal(p.xp[k],k===0?12:1);
}
assert(s.hp>30&&ctx.hero.dashCD<1);
ctx.panel='pets';pets.command('petWalk/0');ctx.panel='';
const last=ctx.enemies[0].hp;
pets.step(5);pets.pulse();assert.equal(ctx.enemies[0].hp,last);
assert.equal(p.active,-1);
console.log('6 invitations, 7 anchors, retry/abandon, feeding, training, combat, solo and ledger checks passed.');
