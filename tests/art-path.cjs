/* Walkability contract. Node built-ins only. Execute from any working directory. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
globalThis.window = globalThis;
require(path.join(__dirname, '..', 'src', 'art.js'));
const checks = [];
for (let stage = 0; stage < 3; stage += 1) {
  const m = Art.map(stage);
  const { w, h, spawn } = m;
  assert.deepEqual([w, h], [1088, 672]);
  assert.equal(m.mask.length, w * h);
  assert.deepEqual([m.lights.length,m.chests.length,m.hidden.length,m.enemies.length],[3,3,3,12]);
  const targets = [spawn,m.npc,m.gate,m.boss,...m.lights,...m.chests,...m.hidden,...m.enemies];
  assert.equal(new Set(targets.map(({x,y})=>x+','+y)).size,targets.length);
  for(const radius of [5,6,11,12]) {
    for(const {x,y} of targets) {
      assert(Number.isInteger(x) && Number.isInteger(y));
      assert(m.walk(x,y,radius), 'blocked anchor '+[stage,x,y,radius]);
    }
    for(const [x,y] of [[-1,100],[0,0],[w,100],[100,h],[100,-1],[w-1,h-1]]) {
      assert(!m.walk(x,y,radius), 'outside edge accepted '+[stage,x,y,radius]);
    }
    // Flood-fill every whole pixel, not just the cells of the route planner.
    // Accept a site only when its exact ground coordinate is reachable.
    const seen = new Uint8Array(w*h), queue = new Int32Array(w*h);
    const origin = spawn.y*w+spawn.x;
    seen[origin]=1; queue[0]=origin;
    let n=1;
    const delta=[1,-1,w,-w];
    for(let head=0;head<n;head++) {
      const p=queue[head];
      for(const offset of delta) {
        const i=p+offset;
        if(seen[i]) continue;
        if(!m.walk(i%w,Math.floor(i/w),radius)) { seen[i]=2; continue; }
        assert.notEqual(m.mask[i],0,'walkable water '+[stage,i,radius]);
        seen[i]=1;queue[n++]=i;
      }
    }
    for(const {x,y} of targets) {
      assert.equal(seen[y*w+x],1,'unreachable site '+[stage,x,y,radius]);
    }
    for(const [x1,y1,x2,y2] of m.bridges) {
      assert.equal(seen[Math.round((y1+y2)/2)*w+Math.round((x1+x2)/2)],1,'disconnected bridge '+[stage,x1,y1,radius]);
    }
    checks.push({stage,radius,reachableSites:targets.length,bridges:m.bridges.length,reachablePixels:n});
  }
}
console.log(JSON.stringify({pass:true,checks},null,2));
