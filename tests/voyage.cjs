/* Exercise the release logic with a minimal display adapter; no shipping test hooks. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=path.join(__dirname,'..','src'),read=f=>fs.readFileSync(path.join(src,f),'utf8');
globalThis.window=globalThis;
require(path.join(src,'art.js'));
const ctx=vm.createContext({
 Story:JSON.parse(read('story.json')),Art,assert,
 window:{matchMedia:()=>({matches:false})},localStorage:{getItem(){return null}}
});
const code=['data','engine','combat','story','companions'].map(n=>read('game-'+n+'.js')).join('\n');
vm.runInContext(code+`
function present(list,next,data,header){openPanel('story',{list,next,data,header,n:0})}
function showLine(){}
function save(){decode(encode(S))}
function clearPad(){}
function clearToast(){}
function updateCamera(){}
function syncMinimap(){}
function updateHint(){}
function toast(){}
function sfx(){}
function openPanel(name,d={}){panel=name;panelData=d}
function closePanel(){panel='';panelData={}}
function renderPanel(){}
function skipStory(){while(panel==='story')advance(true)}
function stand(o){hero.x=o.x;hero.y=o.y;interact(o)}
function visitSite(n){stand(objects.find(o=>o.type==='shore'&&o.i===n));skipStory()}
function reject(fn){
 const a=JSON.parse(JSON.stringify(S));fn(a);assert.throws(()=>decode(encode(a)));
}
const clips=[...chronicle.values()].filter(c=>c.id!=='firstMail');
assert.equal(clips.length,68);
assert(clips.every(c=>Array.isArray(c.lines)&&c.lines.every(b=>b.text&&b.speaker)));
assert.equal(clips.reduce((sum,c)=>sum+c.lines.length,0),253);
for(const n of [0,1]){
 S=fresh();enter(0,true);skipStory();travel(2);skipStory();
 assert.equal(S.stage,2);assert.equal(S.unlocked,0);assert.equal(enemies.length,0);
 assert(!objects.some(o=>['gate','chest','npc','light'].includes(o.type)));
 reject(a=>a.shield=36);reject(a=>a.shield=-1);reject(a=>a.log.shores[1].way=n);
 reject(a=>a.log.delivered=true);reject(a=>a.log.news=true);reject(a=>a.log.decision=1);
 reject(a=>a.isles[2].lights=1);
 reject(a=>{a.gear|=1<<9;a.isles[2].chests=1});
 reject(a=>{a.gear|=1<<11;Object.assign(a.isles[2],{gift:true,found:7,revealed:7})});
 reject(a=>{a.log.cottage=true;a.pets.xp[0]=2;a.pets.training=a.pets.active=0});
 reject(a=>{a.log.shores[2].accepted=true;a.log.shores[2].way=0});
 reject(a=>a.pets.xp[2]=1);
 S=decode(encode(S));assert.equal(S.stage,2);
 for(const stage of [1,0,2]){
   travel(stage);skipStory();
   if(!n)visitSite(1);
   visitSite(0);
   visitSite(2);visitSite(1);visitSite(0);
   assert.equal(panel,'side');resolveSide(n);skipStory();visitSite(0);visitSite(3);
   resolveSide(1-n);
   const q=S.log.shores[stage];assert(q.after&&q.secret&&q.way===n&&q.finds===3);
   for(const o of [...objects].filter(o=>o.type==='hidden')){
     if(!n&&stage===0&&o.i===2)continue;
     hero.x=o.x;hero.y=o.y;hero.lampCD=0;pulse();interact(o);skipStory();
   }
   claimGift();assert(!zone.gift);
 }
 travel(1);visitSite(4+n);assert(S.log.news);
 travel(0);startVoyage();skipStory();
 for(const i of [0,1,2]){
   assert.equal(S.stage,i);assert(sailing());
   const lamps=objects.filter(o=>o.type==='light');
   for(const k of [2,0,1]){
     useLamp(lamps[k]);assert.equal(panelData.list[0],i+'light'+(count(zone.lights)-1));
     if(i===2&&k===1)assert.equal(panelData.list[1],'answer'+n);
     skipStory();
     if(i===0&&k===2){
       assert.equal(panel,'choice');chooseReply(n);assert.equal(panelData.list[0],'reply'+n);skipStory();
     }
   }
   assert(boss);
   hitFoe(boss,boss.hp);assert(zone.boss);
   assert(!S.log.echo);
   while(points(S))choosePerk(0);
   stand(objects[1]);if(i!==2)embark();
   skipStory();
 }
 assert.equal(S.log.letters,n?2:1);
 assert(S.isles.every(z=>!z.gift));
 const old=JSON.parse(encode(S)).data;delete old.pets;delete old.log;old.version=1;
 const converted=decode(encode(old));assert(converted.cleared&&!converted.log.letters);
 assert.equal(converted.log.decision,-1);
 travel(0);const before=S.coins;
 assert(objects.includes(catDoor));stand(catDoor);skipStory();stand(catDoor);skipStory();
 assert(S.log.delivered&&S.coins===before);S=decode(encode(S));enter(0,true);
 assert(S.log.delivered&&!fresh(2).log.delivered);
 if(!n){
   const last=objects.find(o=>o.type==='hidden');last.active=true;zone.revealed|=4;
   takeRelic(last);skipStory();claimGift();assert.deepEqual(panelData.list,['0gift','echo']);skipStory();
   const money=S.coins;playStory(['echo'],'journal',{},'',true);skipStory();assert.equal(money,S.coins);
   claimGift();assert.equal(money,S.coins);
   travel(2);stand(objects[1]);assert.match(panelData.header,/同一夜/);skipStory();
   assert.equal(S.log.letters,3);assert(S.log.echo&&S.log.delivered);
 }
 save();
}
`,ctx);
console.log('PASS 68 scenes, 253 beats, both choices, all side routes, early landings, 8→9 and 9 without gifts, migration, invalid saves');
