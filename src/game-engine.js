/* State belongs to the save slot. Motion, cues and pathfinding are per scene. */
let S,zone,isle,world,hero,stats,enemies=[],objects=[],boss=null;
let effects=[],labels=[],drops=[],shots=[],queue=[],route=null,focus=null,activeHint='';
let t=0,remainingPause=0,shake=0,hurt=0,combat=0,timeToSave=0,fade=0,bossBanner=0,pendingStory='';
let panel='',panelData={},prevSave='',saveLock=false,pendingImport=null,hudDirty=true,dirty=false;
const pad={held:new Set(),joy:null,queued:new Set(),pointer:new Map()};
const emitAction=name=>pad.queued.add(name);
const pressed=name=>pad.queued.has(name)||pad.held.has(name)||[...pad.pointer.values()].includes(name);
function animate(kind,p,dur,extra={}){
 effects.push({kind,x:p.x,y:p.y,dur,life:dur,...extra});
}
function particles(p,color,n=8,r=32){
 for(let i=0;i<n;i++){
   const a=TAU*random(),d=r*(.4+random()*.7);
   animate('dust',p,.2+random()*.25,{color,vx:d*cos(a),vy:d*sin(a)-11,size:random()>.7?2:1});
 }
}
function note(p,text,color='#fff7d7',dy=19,big=false){
 labels.push({x:p.x,y:p.y-dy,text,color,life:.88,big});
}
function refresh(){stats=stat(S);hero.skin=S.skin;hero.armor=S.equip[1];hero.charm=S.equip[2];hero.weapon=inventory[S.equip[0]].grade;hudDirty=true}
function change(){dirty=true;hudDirty=true}
function snapshotPosition(){
 S.x=round(hero.x*10)/10;S.y=round(hero.y*10)/10;S.stamp=Date.now();
}
function save(force=false){
 if(!S||!hero||(!force&&!dirty))return;
 snapshotPosition();
 if(saveLock)return;
 const serial=encode(S);
 if(stored(storeKey)!==prevSave){saveLock=true;hudDirty=true;return}
 if(write(storeKey,serial)){prevSave=serial;dirty=false}else{hudDirty=true}
 timeToSave=2;
}
function readSlot(){
 prevSave=stored(storeKey);
 if(prevSave===null){const old=stored(legacyKey);if(old===null)return fresh();try{return decode(old)}catch{saveLock=true;return fresh()}}
 try{return decode(prevSave)}catch{saveLock=true;return fresh()}
}
function enter(stage,resume=false,fromGate=false){
 const first=!S.log.shores[stage].visited;
 subtitles=[];showLine();
 S.stage=stage;S.log.shores[stage].visited=true;
 zone=S.isles[stage];isle=seasons[stage];world=Art.map(stage);
 const pos=resume&&S.x!==null&&S.y!==null&&world.walk(S.x,S.y,5)?{x:S.x,y:S.y}:world.spawn;
 hero={...pos,angle:PI/2,moving:false,swing:0,flash:0,dash:0,dashCD:0,dashAngle:0,lampCD:0,
    inv:1.1,combo:0,comboTime:0,attackCD:0,swingTimer:0,swingDuration:0,potCD:0,skin:S.skin,weapon:0,streak:0};
 refresh(); S.hp=min(S.hp,stats.maxHp);
 enemies=!sailing()?[]:world.enemies.flatMap((p,i)=>bit(zone.kills,i)?[]:[makeEnemy(p,i)]);
 objects=sailing()?[{...world.npc,type:'npc'},{...world.gate,type:'gate',active:zone.boss}]:[];
 for(let i=0;i<3;i++){
   if(sailing())objects.push({...world.lights[i],type:'light',i,active:bit(zone.lights,i)});
   if(sailing())objects.push({...world.chests[i],type:'chest',i,active:bit(zone.chests,i)});
   if(!bit(zone.found,i))objects.push({...world.hidden[i],type:'hidden',i,active:bit(zone.revealed,i)});
 }
 shoreObjects();Pets.enter();
 if(!stage&&S.log.letters)objects.push(catDoor);
 boss=null;if(zone.lights===7&&!zone.boss)spawnBoss();
 shots=[];effects=[];drops=[];labels=[];route=null;focus=null;queue=[];combat=shake=hurt=remainingPause=bossBanner=0;
 pendingStory=''; fade=resume?0:.75;
 clearPad();updateCamera(true); change(); syncMinimap(true); updateHint();
 if(S.hp<=0)openPanel('death');else if(S.isles[0].lights&&S.log.decision===-1)openPanel('choice');
 else if(first&&!fromGate){
   if(stage===0)playStory(['intro','0shore']);
   else playStory([stage+'shore']);
 }else if(points(S))openPanel('level');
 else if(!resume&&!fromGate)clearToast();
 if(!resume)save(true);
}
function makeEnemy(p,id){
 const stage=S.stage, large=id===12, type=large?'boss':p.type;
 const base={slime:[34,12,30],crab:[49,15,26],wisp:[31,11,24],boss:[0,20,26]}[type];
 const hp=round((large?[840,1700,2750][stage]:base[0]*[1.08,2.05,3.25][stage])*(1+.21*rank(S)));
 return {x:p.x,y:p.y,origin:p,type,id,angle:PI/2,phase:1,flash:0,moving:false,wind:false,
   hp,maxHp:hp,atk:round((base[1]+stage*(large?8:6))*(1+.13*rank(S))),speed:base[2]+stage*3,
   radius:large?11:5,cool:.38+id%4*.09,ai:'idle',alert:false,timer:0,step:0,stagger:0,seek:0,path:[],idle:random()*TAU};
}
function spawnBoss(){
 boss=makeEnemy(world.boss,12);enemies.push(boss);
}
function getObjective(){
 if(S.stage===2&&S.log.letters&&!S.log.delivered&&!(S.log.letters===1&&collected(S)===9))return {text:'试送第一封',icon:'book',progress:'',to:null};
 if(S.stage===0&&S.log.letters&&!S.log.delivered)return {text:'试送第一封',icon:'book',progress:'',to:catDoor};
 if(!sailing())return {text:S.stage===0?'开始点灯':'返回'+seasons[S.unlocked].name,icon:'compass',progress:'',to:null};
 const choices=objects.filter(o=>o.type==='light'&&!o.active).sort((a,b)=>len(hero,a)-len(hero,b));
 if(choices.length)return {text:'点亮潮灯',icon:'light',progress:count(zone.lights)+' / 3',to:choices[0]};
 if(boss)return {text:'击退'+isle.boss,icon:'skull',progress:'',to:boss};
 return {text:S.stage<2?'前往'+seasons[S.stage+1].name:Story.labels.post,icon:'compass',progress:'',to:objects[1]};
}
function traversable(a,b,r=5){
 // Visit every rounded pixel cell crossed by the segment, including corner ties.
 let x=round(a.x),y=round(a.y);const X=round(b.x),Y=round(b.y);
 if(!world.walk(x,y,r)||!world.walk(X,Y,r))return false;
 const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy);
 const vx=dx?abs(1/dx):Infinity,vy=dy?abs(1/dy):Infinity;
 let tx=dx?(x+.5*sx-a.x)/dx:Infinity,ty=dy?(y+.5*sy-a.y)/dy:Infinity;
 while(x!==X||y!==Y){
   if(x===X){y+=sy;ty+=vy}
   else if(y===Y){x+=sx;tx+=vx}
   else if(abs(tx-ty)<1e-9){
     if(!world.walk(x+sx,y,r)||!world.walk(x,y+sy,r))return false;
     x+=sx;y+=sy;tx+=vx;ty+=vy;
   }else if(tx<ty){x+=sx;tx+=vx}
   else{y+=sy;ty+=vy}
   if(!world.walk(x,y,r))return false;
 }
 return true;
}
function moveBy(p,dx,dy,r=5){
 const n=max(1,ceil(hypot(dx,dy)/.72));
 dx/=n;dy/=n;
 const x=p.x,y=p.y;
 for(let i=0;i<n;i++){
   if(world.walk(p.x+dx,p.y+dy,r)){p.x+=dx;p.y+=dy}
   else{
     if(world.walk(p.x+dx,p.y,r))p.x+=dx;
     if(world.walk(p.x,p.y+dy,r))p.y+=dy;
   }
 }
 return hypot(x-p.x,y-p.y);
}
const navCache=new Map();
function graph(r){
 const key=S.stage*16+r;
 if(navCache.has(key))return navCache.get(key);
 const size=5,w=ceil(world.w/size),h=ceil(world.h/size),n=w*h,valid=new Uint8Array(n);
 for(let i=0;i<n;i++)valid[i]=world.walk((i%w)*size,floor(i/w)*size,r);
 const dirs=[-1,1,-w,w,-w-1,w+1,-w+1,w-1],edges=new Uint8Array(n);
 const pt=i=>({x:(i%w)*size,y:floor(i/w)*size});
 for(let i=0;i<n;i++)if(valid[i]){
   const p=pt(i);
   for(let k=0;k<8;k+=2){
     const j=i+dirs[k];if(!valid[j])continue;
     const q=pt(j);
     if(abs(p.x-q.x)<=size&&traversable(p,q,r)){
       edges[i]|=1<<k;edges[j]|=1<<(k+1);
     }
   }
 }
 const a={size,w,h,n,valid,dirs,edges};navCache.set(key,a);return a;
}
function pathfind(start,end,r=5){
 const margin=r+1;
 if(traversable(start,end,margin))return [{x:end.x,y:end.y}];
 const {size,w,n,valid,dirs,edges}=graph(margin),pt=i=>({x:(i%w)*size,y:floor(i/w)*size});
 let first=-1,minDist=Infinity;
 for(let x=round(start.x/size)-2;x<=round(start.x/size)+2;x++)for(let y=round(start.y/size)-2;y<=round(start.y/size)+2;y++){
   const i=x+y*w;if(!valid[i])continue;
   const p=pt(i),d=len(p,start);if(d<minDist&&traversable(start,p,r)){first=i;minDist=d}
 }
 if(first===-1)return [];
 const via=new Int32Array(n).fill(-1),q=new Int32Array(n);
 let head=0,tail=1,best=first,bestD=Infinity;
 via[first]=first;q[0]=first;

 while(head<tail){
   const i=q[head++],p=pt(i);
   const d=(p.x-end.x)**2+(p.y-end.y)**2;
   if(d<bestD){bestD=d;best=i;if(d<=15&&traversable(p,end,r))break}
   for(let k=0;k<8;k++)if(edges[i]&(1<<k)){
      const j=i+dirs[k];if(via[j]!==-1)continue;
      via[j]=i;q[tail++]=j;
   }
 }
 const rev=[];
 if(bestD<120&&traversable(pt(best),end,r))rev.push({x:end.x,y:end.y});
 for(let i=best;i!==first;i=via[i])rev.push(pt(i));
 rev.push(pt(first));
 const out=[];let from=start;
 for(let j=rev.length-1;j>=0;){
   let next=j;
   while(next>0&&traversable(from,rev[next-1],margin))next--;
   out.push(rev[next]);from=rev[next];j=next-1;
 }
 return out;
}
function approach(obj,explicit=false){
 const path=pathfind(hero,obj);
 if(!path.length||len(path.at(-1),obj)>(obj.type?25:65)){toast('海水太深，往岸边走走。','compass');return}
 route={obj,path,explicit,stuck:0,repath:.18,retries:0};
 animate('ping',path.at(-1),.48);
}
function routeMotion(dt){
 if(!route)return null;
 const {obj,explicit}=route;
 let path=route.path;
 if(route.stuck>.09||route.recalc){
   if(route.stuck>.09&&++route.retries>2){route=null;toast('这里绕不过去。试试点附近的空地。','compass');return null}
   path=route.path=pathfind(hero,obj);route.stuck=0;route.recalc=false;
 }
 if(obj.hp!==undefined){
   if(obj.hp<=0){route=null;return null}
   if(len(hero,obj)<(obj===boss?39:31)){emitAction('atk');return null}
   route.repath-=dt;
   if(route.repath<=0){
     if(!path.length||len(path.at(-1),obj)>8)path=route.path=pathfind(hero,obj);
     route.repath=.24;
   }
 }else if(explicit&&obj.type&&len(hero,obj)<=interactRange(obj)-1){
   route=null;interact(obj);return null;
 }
 while(path.length&&len(hero,path[0])<.06)path.shift();
 if(!path.length){if(obj.hp===undefined)route=null;return null}
 return unit(bearing(hero,path[0]),min(1,len(hero,path[0])/(dt*stats.speed)));
}
function gain(coins,xp,p=hero){
 S.coins+=coins;zone.coins+=coins;
 if(coins){drops.push({x:p.x,y:p.y-6,icon:'coin',life:.55,age:0,orig:{x:p.x,y:p.y-6}})}
 let grew=false;
 S.xp+=xp;
 while(S.lv<MAXLV&&S.xp>=expCost(S.lv)){
   S.xp-=expCost(S.lv);S.lv++;grew=true;
   refresh();S.hp=min(stats.maxHp,S.hp+33);
 }
 if(S.lv===MAXLV)S.xp=0;
 if(grew){particles(hero,'#ffdf76',24,64);sfx('level')}
 change();
}
function choosePerk(i){
 if(!points(S)||i<0||i>2)return;
 S.perks[i]++;refresh();
 if(i===1)S.hp=min(stats.maxHp,S.hp+30);
 change();save();sfx('light');closePanel();
 if(points(S))openPanel('level');else toast(perks[i].name+'提升到 '+S.perks[i]+' 级',perks[i].icon);
}
function usePotion(){
 if(S.potions<=0){toast('药水喝完了，去阿栗那里补给。','potion');return}
 if(S.hp===stats.maxHp){toast('生命已满。','heart');return}
 if(hero.potCD>0)return;
 const heal=min(stats.maxHp-S.hp,ceil(stats.maxHp*.45)+stats.heal);
 S.potions--;S.hp+=heal;hero.potCD=1;
 note(hero,'+'+heal,'#81ffac',31);particles(hero,'#74ffbc',10);sfx('heal');change();save();
}
function useHoney(){
 if(!S.honey||S.shield>=35)return;
 S.honey--;S.shield=35;change();save();sfx('heal');toast('护盾已补到 35 点。','shield');
}
function equip(id){
 if(!inventory[id]||!bit(S.gear,id))return;
 const slot=inventory[id].slot;
 if(S.equip[slot]===id)return;
 S.equip[slot]=id;refresh();S.hp=min(stats.maxHp,S.hp);
 change();save();sfx('gear');toast('已穿戴'+inventory[id].name,slots[slot],inventory[id].grade);
}
function buy(id){
 const skin=id>=10?id-10:-1;
 if(!sailing()&&(skin<0||!bit(S.skins,skin)))return;
 if(skin>=0&&(!palette[skin]||(skin===3&&!bit(S.skins,3))))return;
 const amount=skin>=0?(bit(S.skins,skin)?0:palette[skin].price):[16,24,55][id];
 if(S.coins<amount){toast('还差 '+(amount-S.coins)+' 枚金币。','coin');return}
 if((id===0&&S.potions>=MAXPOT)||(id===1&&S.honey>=MAXPOT)){toast('背包里已有 '+MAXPOT+' 份。','bag');return}
 if(id===2&&bit(S.gear,12))return;
 S.coins-=amount;
 if(skin>=0){S.skins|=1<<skin;S.skin=skin;refresh();toast('换上了「'+palette[skin].name+'」','skin',skin)}
 if(id===0){S.potions++;toast('药水 +1','potion')}
 if(id===1){S.honey++;toast('海盐蜜糖 +1','shield')}
 if(id===2){S.gear|=1<<12;toast('已放入行囊，可在饰物栏穿戴。','charm',1)}
 sfx('coin');change();save();renderPanel();
}
function interactRange(o){return o.type==='gate'?36:o.type==='light'?42:o.type==='hidden'?55:27}
function near(){
 return objects.filter(o=>!((o.type==='chest'||o.type==='light')&&o.active)&&len(hero,o)<=interactRange(o))
   .sort((a,b)=>len(a,hero)-len(b,hero))[0]||null;
}
function interact(o=near()){
 if(!o){toast('再走近一点。','compass');return}
 if(len(hero,o)>interactRange(o)+1)return;
 route=null;
 if(!objects.includes(o))return;
 switch(o.type){
 case 'mail':deliver();return;
 case 'pet':Pets.interact(o);return;
 case 'shore':visit(o);return;
 case 'npc':
   if(zone.found===7&&!zone.gift){claimGift();return}
   openPanel('shop',{tab:'goods',preview:S.skin});return;
 case 'gate':
   if(!zone.boss){toast(zone.lights!==7?'三盏潮灯都亮了，守卫才会现身。':'先击退'+isle.boss+'。','light');return}
   if(S.stage<2)openPanel('sail');
   else dock();
   return;
 case 'chest':{
   if(o.active)return;
   o.active=true;zone.chests|=1<<o.i;
   const id=o.i<2?3+S.stage*3+o.i:-1;
   const qty=o.i===2?25:9;
   if(id>=0)S.gear|=1<<id;
   const gift=id<0?min(2,MAXPOT-S.potions):0;
   S.potions+=gift;
   gain(qty,0,o);sfx('chest');particles(o,'#ffdb75',15,50);save();
   if(id>=0){unseenItem=true;hudDirty=true;toast(inventory[id].name+' · 在行囊里换上',slots[inventory[id].slot],inventory[id].grade)}
   else toast('金币 +'+qty+(gift?'　药水 +'+gift:''),'coin');return;
 }
 case 'light':
 case 'hidden':
   if(o.type==='hidden'&&o.active){takeRelic(o);return}
   if(!o.active)pulse();
   return;
 }
}
function claimGift(){
 if(!sailing()||zone.found!==7||zone.gift)return;
 const id=5+S.stage*3;
 zone.gift=true;S.gear|=1<<id;gain(24,0);sfx('level');
 playStory(withEcho('gift'),'gift',{id},S.unlocked>S.stage?'回想这一站':'');
}
function takeRelic(o){
 if(bit(zone.found,o.i)||!o.active)return;
 zone.found|=1<<o.i;objects=objects.filter(v=>v!==o);
 gain(8,6,o);sfx('chest');particles(o,isle.color,16,55);
 if(collected(S)===9)S.skins|=8;
 playStory([S.stage+'relic'+o.i],'relic',{i:o.i});
}
function useLamp(o){
 if(!sailing()||o.active)return;
 o.active=true;zone.lights|=1<<o.i;hero.lampCD=0;
 const healed=min(stats.maxHp-S.hp,ceil(.3*stats.maxHp));
 S.hp+=healed;
 if(healed>0)note(hero,'+'+healed,'#8affb4',34);
 gain(8,12,o);
 animate('rise',o,1.18,{color:'#ffe68c'});particles(o,'#ffd96f',24,62);sfx('light');
 if(zone.lights===7&&!zone.boss){
   spawnBoss();
 }else note(o,'+8','#ffd680',38);
 const n=count(zone.lights)-1,clips=[S.stage+'light'+n];
 if(S.stage===2&&n===2)clips.push('answer'+S.log.decision);
 playStory(clips,S.stage===0&&n===0?'choice':'');
}
function pulse(){
 if(hero.lampCD>.01){
   if(pad.queued.has('lamp')||pad.queued.has('use'))toast('潮灯再等 '+ceil(hero.lampCD)+' 秒。','lantern');
   return;
 }
 hero.lampCD=stats.lampCD;Pets.pulse();
 animate('pulse',hero,.56,{radius:RADIUS});particles(hero,'#94ffe9',18,96);sfx('pulse');shake=max(shake,1.2);
 shots=shots.filter(p=>p.friendly||len(hero,p)>RADIUS+4);
 if(S.equip[2]===11&&S.hp<stats.maxHp){const a=min(14,stats.maxHp-S.hp);S.hp+=a;note(hero,'+'+a,'#87ffbc',30);change()}
 for(const e of enemies)if(e.hp>0&&len(hero,e)<=RADIUS+e.radius)hitFoe(e,round(stats.atk*stats.lampPower),true,hero);
 for(const o of objects){
   if(o.type==='hidden'&&!o.active&&len(hero,o)<=RADIUS){
     o.active=true;zone.revealed|=1<<o.i;animate('rise',o,1,{color:isle.color});particles(o,isle.color,20,54);
     toast('照出了'+isle.relics[o.i][0]+'，靠近拾取。',isle.icon);change();
   }
   if(o.type==='light'&&!o.active&&len(hero,o)<=RADIUS)useLamp(o);
 }
 if(dirty)save();
}
function travel(to){
 if(![0,1,2].includes(to)||combat>0)return;
 closePanel();enter(to);sfx('sail');
}
function returnPort(){
 if(combat>0){toast('先离开战斗，再回码头。','heart');return}
 closePanel();Object.assign(hero,world.spawn,{angle:PI/2,inv:1.1});route=null;
 effects=[];drops=[];shots=[];labels=[];updateCamera(true);change();save();fade=.5;sfx('sail');
}
function retry(){
 closePanel();S.hp=stats.maxHp;S.potions=max(2,S.potions);S.shield=0;
 enter(S.stage);sfx('heal');toast('回到了码头。潮灯和收获都还在。','heart');
}
