/* The tide lamp shares one radius across discoveries, lamps and combat. */
function hitFoe(e,amount,lamp=false,source=hero,finisher=false){
 if(e.hp<=0)return;
 const isBoss=e===boss;
 combat=2.4;e.alert=true;
 e.hp=max(0,e.hp-amount);e.flash=.11;
 const a=bearing(source,e),kick=lamp?9:finisher?7:2;
 if(!isBoss){
   moveBy(e,cos(a)*kick,sin(a)*kick,5);
   if(lamp||finisher){
     e.stagger=.28;e.ai='idle';e.wind=false;e.cool=.3;
   }
 }
 note(e,''+amount,lamp?'#96ffef':finisher?'#ffe173':'#fffff1',isBoss?49:25,lamp||finisher);
 particles({x:e.x,y:e.y-(isBoss?19:10)},lamp?'#aafff7':'#ffda8a',lamp?11:6,43);
 if(isBoss&&e.hp>0&&e.hp<=e.maxHp*.5&&e.phase===1)beginRage(e);
 if(e.hp>0)return;
 animate('burst',e,.26,{radius:isBoss?52:24,color:isBoss?'#ffe39a':isle.color});
 particles(e,isle.color,isBoss?42:15,isBoss?140:62);
 if(S.equip[2]===5&&S.hp<stats.maxHp){
   const n=min(stats.maxHp-S.hp,8);S.hp+=n;note(hero,'+'+n,'#89ffb0',25);
 }
 Pets.kill(e);
 if(isBoss){
   zone.boss=true;objects[1].active=true;boss=null;combat=0;bossBanner=0;
   shots=shots.filter(p=>p.friendly);
   gain(40,44,e);sfx('bossWin');shake=4;
   hero.inv=max(2,hero.inv);remainingPause=.12;pendingStory=withEcho('boss');
   S.hp=stats.maxHp;
 }else{
   zone.kills|=1<<e.id;
   const coins=e.type==='crab'?7:5;
   gain(coins,e.type==='slime'?10:14,e);sfx('drop');
   if((e.id===3||e.id===9)&&S.potions<MAXPOT){
     S.potions++;note(e,'药水 +1','#fea5ad',40);
   }
 }
 save();
}
function strike(){
 if(hero.attackCD>0||hero.dash>0)return;
 const nearest=enemies.filter(e=>e.hp>0&&len(hero,e)<56+e.radius).sort((a,b)=>len(a,hero)-len(b,hero))[0];
 if(nearest)hero.angle=bearing(hero,nearest);
 const n=hero.comboTime>0?(hero.combo+1)%3:0,fin=n===2;
 hero.combo=n;hero.comboTime=.88;
 hero.attackCD=[.295,.325,.465][n]*stats.swingCD;
 hero.swingDuration=hero.swingTimer=fin?.31:.205;
 hero.swing=.01;hero.streak++;
 const reach=fin?42:35,arc=fin?PI:1.55;
 const amount=round(stats.atk*([1,1.16,1.82][n]+(fin&&S.equip[0]===3?.50:0)));
 const a=hero.angle;
 const hit=enemies.filter(e=>e.hp>0&&len(hero,e)<reach+e.radius&&
   (len(hero,e)<13||cos(bearing(hero,e)-a)>=cos(arc)));
 for(const e of hit)hitFoe(e,amount,false,hero,fin);
 if(S.equip[0]===6)hero.lampCD=max(0,hero.lampCD-.2);
 if(S.equip[0]===9&&fin){
   shots.push({x:hero.x,y:hero.y,a,v:186,life:.76,r:10,friendly:true,hit:new Set(),amount:round(stats.atk*1.25)});
 }
 animate('slash',hero,hero.swingDuration,{a,radius:reach,n});
 if(hit.length){remainingPause=fin?.049:.022;shake=max(shake,fin?2.5:.85)}
 sfx(hit.length?'hit':'slash',n);
}
function harm(damage,from){
 if(hero.inv>0||hero.dash>0||S.hp<=0||pendingStory)return;
 const armor=S.equip[1]===7&&S.hp<stats.maxHp*.5?.75:1;
 let amount=max(1,round((damage-stats.def)*armor*(options.soft?.58:1)));
 const absorbed=min(S.shield,amount);S.shield-=absorbed;amount-=absorbed;
 S.hp=max(0,S.hp-amount);hero.inv=.69;hero.flash=.16;hurt=.27;shake=max(shake,2.5);combat=2.4;
 const a=bearing(from,hero);moveBy(hero,cos(a)*5,sin(a)*5,5);
 if(amount)note(hero,'−'+amount,'#ff948a',28,true);
 if(absorbed)note(hero,'挡住 '+absorbed,'#a9e7ff',40);
 particles(hero,amount?'#ff7567':'#89ddfd',8);sfx('hurt');change();
 if(route)route.recalc=true;
 if(S.hp===0){S.falls++;save(true);sfx('death');openPanel('death')}
}
function beginDash(x,y){
 if(hero.dashCD>0||hero.dash>0)return;
 route=null;
 hero.dashAngle=x||y?atan2(y,x):hero.angle;
 hero.angle=hero.dashAngle;hero.dash=.178;hero.dashCD=stats.dashCD;hero.inv=max(hero.inv,.32);
 hero.swingTimer=hero.swing=0;hero.attackCD=min(hero.attackCD,.18);
 animate('dodge',hero,.24,{color:'#dbffff'});sfx('dash');
}
function chargeEnd(e,a,length){
 let end={x:e.x,y:e.y};
 for(let i=0;i<length;i+=2){
   const x=end.x+cos(a)*2,y=end.y+sin(a)*2;
   if(!world.walk(x,y,e.radius))break;
   end={x,y};
 }
 return end;
}
function prepare(e,kind,delay,data={}){
 e.ai=kind;e.wind=true;e.timer=e.duration=delay;e.moving=false;
 e.start={x:e.x,y:e.y};e.pattern=data;
 if(e===boss)sfx('warn');
}
function enemyShot(e,a,v=79){
 shots.push({x:e.x,y:e.y,a,v,life:2.12,r:e===boss?4:3,amount:round(e.atk*(e===boss?.79:1)),friendly:false});
}
function blast(e,p,r,mult=1){
 animate('burst',p,.28,{color:'#ffa074',radius:r});
 particles(p,'#ff9f69',10,55);
 if(len(hero,p)<=r+3)harm(round(e.atk*mult),p);
}
function beginRage(e){
 e.phase=2;e.cool=0;e.step=0;
 particles(e,'#ff977a',22,96);animate('burst',e,.49,{color:'#ff825f',radius:48});
 note(e,'怒潮','#ffd183',56,true);
 const a=bearing(e,hero);
 if(S.stage===0){
   // A charged sweep is immediately followed by a ring of shots.
   prepare(e,'sweep',.79,{target:{x:e.x,y:e.y},r:54,rage:true});
 }else if(S.stage===1){
   prepare(e,'sky',.76,{target:{x:hero.x,y:hero.y},r:27,repeats:1,rage:true});
 }else{
   prepare(e,'ring',.79,{a,n:12,v:88,again:true,rage:true});
 }
}
function attackStart(e,d){
 const a=bearing(e,hero),hot=e.phase===2;
 if(e.type==='slime'){
   prepare(e,'strike',.59,{target:{x:e.x+cos(a)*8,y:e.y+sin(a)*8},r:21});return;
 }
 if(e.type==='crab'){
   prepare(e,'charge',.70,{end:chargeEnd(e,a,58),r:11,a});return;
 }
 if(e.type==='wisp'){prepare(e,'fan',.82,{a,spread:.29,n:S.stage===2?3:1,v:72});return}
 const sets=[['sweep','charge','ring','charge'],['fan','sky','ring','sky'],['sky','ring','sweep','fan','sky']][S.stage];
 let type=sets[e.step++%sets.length];
 if(d>80&&type==='sweep')type='ring';
 if(type==='charge')prepare(e,type,hot?.62:.81,{end:chargeEnd(e,a,hot?92:77),r:17,a});
 else if(type==='sweep')prepare(e,type,hot?.58:.78,{target:{x:e.x,y:e.y},r:hot?56:47});
 else if(type==='sky')prepare(e,type,hot?.61:.79,{target:{x:hero.x,y:hero.y},r:S.stage===1?23:27,repeats:S.stage===2&&hot?2:hot?1:0});
 else if(type==='ring')prepare(e,type,.74,{a,n:hot?12:8,v:hot?95:76,again:hot&&S.stage===2});
 else prepare(e,type,.66,{a,n:hot?7:5,spread:.32,v:hot?116:94});
}
function enemyAction(e,dt){
 if(e.ai==='rush'){
   const p=e.pattern,step=min(dt*237,len(e,p.end));
   if(step>.1)moveBy(e,cos(p.a)*step,sin(p.a)*step,e.radius);
   if(len(e,hero)<p.r+4)harm(e.atk,e);
   if(e.timer<=0||len(e,p.end)<1.5){e.ai='idle';e.cool=e===boss?.78:1.16;e.moving=false}
   return;
 }
 if(e.timer>0)return;
 const p=e.pattern; e.wind=false;
 if(e.ai==='charge'){
   e.ai='rush';e.timer=.45;e.moving=true;sfx('dash');return;
 }
 if(e.ai==='strike'||e.ai==='sweep'){
   blast(e,p.target,p.r);
   if(p.rage){prepare(e,'ring',.64,{a:bearing(e,hero),n:10,v:83});return}
 }
 if(e.ai==='sky'){
   blast(e,p.target,p.r,1.15);
   if(p.repeats){prepare(e,'sky',.53,{target:{x:hero.x,y:hero.y},r:p.r,repeats:p.repeats-1,rage:p.rage});return}
   if(p.rage){prepare(e,'fan',.62,{a:bearing(e,hero),n:7,spread:.35,v:104});return}
 }
 if(e.ai==='fan')for(let i=0;i<p.n;i++)enemyShot(e,p.a+(i-(p.n-1)/2)*p.spread,p.v);
 if(e.ai==='ring'){
   for(let i=0;i<p.n;i++)enemyShot(e,p.a+i*TAU/p.n,p.v);
   if(p.again){prepare(e,'ring',.46,{...p,a:p.a+PI/p.n,again:false});return}
 }
 e.ai='idle';e.cool=e===boss?(e.phase===2?.56:.89):e.type==='wisp'?1.39:1.07;
}
function enemyStep(e,dt){
 const d=len(e,hero),big=e===boss;
 e.flash=max(0,e.flash-dt);e.cool-=dt;e.timer-=dt;e.stagger-=dt;e.seek-=dt;
 e.moving=false;
 if(e.stagger>0)return;
 if(e.ai!=='idle'){enemyAction(e,dt);return}

 if(!e.alert&&d<(big?109:e.type==='wisp'?83:78)){
   if(!big&&!traversable(e,hero,e.radius)&&d>58)return;
   e.alert=true;
   if(big){bossBanner=1.1;sfx('warn')}
 }
 if(!e.alert)return;
 if(d>(big?205:142)||len(e,e.origin)>(big?110:127)){
   e.alert=false;e.ai='return';e.path=pathfind(e,e.origin,e.radius);e.seek=1;
   if(!e.path.length){e.x=e.origin.x;e.y=e.origin.y;e.ai='idle'}
   return;
 }
 if(d<95||big)combat=max(combat,.5);
 const a=bearing(e,hero);e.angle=a;
 const attackRange=big?111:e.type==='wisp'?85:e.type==='slime'?23:47;
 if(e.cool<=0&&d<=attackRange&&(big||e.type==='wisp'||traversable(e,hero,3))){
   attackStart(e,d);return;
 }
 const stop=big?29:e.type==='wisp'?59:15;
 if(d<stop&&!(e.type==='wisp'&&d<33))return;
 let dir=a;
 if(e.type==='wisp'&&d<33)dir+=PI;
 else if(!traversable(e,hero,e.radius)){
   if(e.seek<=0){e.path=pathfind(e,hero,e.radius);e.seek=.35}
   while(e.path.length&&len(e,e.path[0])<2)e.path.shift();
   if(e.path.length)dir=bearing(e,e.path[0]);
 }
 const speed=e.speed*(e.phase===2?1.4:1);
 e.moving=moveBy(e,speed*cos(dir)*dt,speed*sin(dir)*dt,e.radius)>.05;
}
function returning(e,dt){
 while(e.path.length&&len(e,e.path[0])<2)e.path.shift();
 if(e.path.length){
   e.angle=bearing(e,e.path[0]);e.moving=true;
   const d=moveBy(e,dt*59*cos(e.angle),dt*59*sin(e.angle),e.radius);
   if(d>.01)return;
 }
 if(len(e,e.origin)>4){e.x=e.origin.x;e.y=e.origin.y}
 e.ai='idle';e.alert=false;e.moving=false;e.cool=.5;e.flash=0;
}
function projectileStep(dt){
 for(const p of shots){
   p.life-=dt;p.x+=dt*p.v*cos(p.a);p.y+=dt*p.v*sin(p.a);
   if(p.friendly){
     for(const e of enemies)if(e.hp>0&&!p.hit.has(e)&&len(p,e)<p.r+e.radius){
       p.hit.add(e);hitFoe(e,p.amount,false,p,true);
     }
   }else if(len(p,hero)<p.r+5){harm(p.amount,p);p.life=0}
 }
 shots=shots.filter(p=>p.life>0);
}
function moveInput(){
 let dx=(pressed('right')?1:0)-(pressed('left')?1:0),dy=(pressed('down')?1:0)-(pressed('up')?1:0);
 if(pad.joy&&hypot(pad.joy.x,pad.joy.y)>.14){dx=pad.joy.x;dy=pad.joy.y}
 const m=hypot(dx,dy);
 return m>0?{x:dx/m,y:dy/m}:null;
}
function heroStep(dt){
 for(const k of ['dashCD','lampCD','attackCD','comboTime','inv','flash','swingTimer','potCD'])hero[k]=max(0,hero[k]-dt);
 hero.swing=hero.swingTimer?1-hero.swingTimer/hero.swingDuration:0;
 let dir=moveInput();
 if(dir)route=null;else if(route&&hero.dash<=0)dir=routeMotion(dt);
 if(panel||!S.hp)return;
 if(pad.queued.has('potion'))usePotion();
 if(pad.queued.has('use'))interact();
 if(panel)return;
 if(pad.queued.has('dash'))beginDash(dir?.x,dir?.y);
 if(pad.queued.has('lamp'))pulse();
 if(panel)return;
 if(pressed('atk'))strike();
 if(hero.dash>0){
   const d=min(hero.dash,dt)*255;
   hero.dash=max(0,hero.dash-dt);hero.moving=true;
   moveBy(hero,cos(hero.dashAngle)*d,sin(hero.dashAngle)*d);
   animate('dodge',hero,.19,{color:'#9bfbea'});
 }else if(dir){
   const speed=stats.speed*(hero.swingTimer>0?.64:1);
   if(!hero.swingTimer)hero.angle=atan2(dir.y,dir.x);
   const d=moveBy(hero,dir.x*speed*dt,dir.y*speed*dt);
   hero.moving=d>.01;
   if(route){
     const before=route.path[0];
     route.stuck=d<.045||before&&!traversable(hero,before,5)?route.stuck+dt:0;
   }
 }else hero.moving=false;
 if(hero.moving)dirty=true;
}
function decay(dt){
 shake=max(0,shake-12*dt);hurt=max(0,hurt-dt);fade=max(0,fade-dt);bossBanner=max(0,bossBanner-dt);
 for(const e of effects)e.life-=dt;
 for(const e of labels)e.life-=dt;
 for(const d of drops){
   d.life-=dt;d.age+=dt;const f=clamp(d.age/.55,0,1)**2;
   d.x=d.orig.x*(1-f)+hero.x*f;d.y=d.orig.y*(1-f)+hero.y*f-12*sin(f*PI);
 }
 effects=effects.filter(e=>e.life>0);labels=labels.filter(e=>e.life>0);drops=drops.filter(d=>d.life>0);
}
function simulate(dt){
 if(panel)return;
 if(remainingPause>0){remainingPause-=dt;return}
 t+=dt;S.elapsed+=dt;combat=max(0,combat-dt);
 decay(dt);Pets.step(dt);heroStep(dt);pad.queued.clear();
 if(!panel){
   for(const e of enemies){
     if(e.hp<=0||pendingStory||panel)continue;
     if(e.ai==='return')returning(e,dt);else enemyStep(e,dt);
   }
   if(!panel)projectileStep(dt);
 }
 enemies=enemies.filter(e=>e.hp>0);
 updateCamera();updateHint();
 if(!panel&&pendingStory){const p=pendingStory;pendingStory='';playStory(p,'boss')}
 if(!panel&&points(S))openPanel('level');
 timeToSave-=dt;
 if(timeToSave<=0&&dirty&&!saveLock)save();
}
