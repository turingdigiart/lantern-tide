/* Exercise the production route planner in a local VM without modifying game files. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
globalThis.window=globalThis;
require(path.resolve(__dirname,'..','src','art.js'));
const engine=fs.readFileSync(path.resolve(__dirname,'..','src','game-engine.js'),'utf8');
const run=vm.runInNewContext(
  'const {round,floor,ceil,min,max,hypot,abs}=Math;\n'+
  'function len(a,b){return hypot(a.x-b.x,a.y-b.y)}\n'+engine+
  '\n(stage,m)=>{S={stage};world=m;return pathfind}',{});
const context=vm.createContext({Story:require('../src/story.json'),window:{matchMedia:()=>({})}});
const points=vm.runInContext(['data','engine','story','companions'].map(n=>fs.readFileSync(path.join(__dirname,'..','src','game-'+n+'.js'),'utf8')).join('\n')+
  '\n stage=>{S=fresh();S.stage=stage;hero={x:0,y:0};objects=[];Pets.enter();shoreObjects();'+
  'return [...(stage?[]:[catDoor]),...objects.filter(o=>o.type==="pet"),...shoreSpots[stage].map(([x,y])=>({x,y}))]}',context);
const reports=[];
for(let stage=0;stage<3;stage++){
  const m=Art.map(stage),find=run(stage,m);
  const anchors=[m.spawn,m.npc,m.gate,m.boss,...m.lights,...m.chests,...m.hidden,...m.enemies,...points(stage)];
  let routes=0,samples=0;
  for(const a of anchors)for(const b of anchors){
    if(a===b)continue;
    const route=find(a,b);
    assert.equal(route.at(-1)?.x,b.x,'Wrong destination x');
    assert.equal(route.at(-1)?.y,b.y,'Wrong destination y');
    let v=a;
    for(const z of route){
      const dx=z.x-v.x,dy=z.y-v.y;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.35));
      for(let j=0;j<=n;j++){
        const x=v.x+dx*j/n,y=v.y+dy*j/n;
        samples++;
        assert(m.walk(x,y,5),'Blocked path at '+[stage,x,y]);
      }
      v=z;
    }
    routes++;
  }
  assert.equal(routes,[1056,1056,930][stage]);
  reports.push({stage,routes,samples});
}
console.log(JSON.stringify({pass:true,reports}));
