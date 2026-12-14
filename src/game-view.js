/* Two independent pixel grids: one for sprites, one for legible combat text. */
const canvas=$('world'), g=canvas.getContext('2d',{alpha:false}), signs=$('signs'), ink=signs.getContext('2d');
const cam={x:0,y:0,sx:0,sy:0,w:480,h:270,kx:1,ky:1}, iconCache=new Map(), mapCache=new Map();
let viewport={w:0,h:0},touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
function resize(){
 const w=innerWidth||1,h=innerHeight||1,dpr=clamp(devicePixelRatio||1,1,2);
 const scale=max(w/1060,h/650,min(max(w/460,h/360),h/244,w/232));
 viewport={w,h};cam.w=clamp(round(w/scale),120,1088);cam.h=clamp(round(h/scale),108,672);
 canvas.width=cam.w;canvas.height=cam.h;cam.kx=w/cam.w;cam.ky=h/cam.h;g.imageSmoothingEnabled=false;
 signs.width=round(w*dpr);signs.height=round(h*dpr);ink.setTransform(dpr,0,0,dpr,0,0);
 document.body.classList.toggle('touch',touch);
 if(hero){updateCamera(true);hudDirty=true}
}
function updateCamera(now=false){
 const tx=clamp(hero.x-cam.w*.5,0,world.w-cam.w),ty=clamp(hero.y-cam.h*(cam.h>cam.w?.465:.526),0,world.h-cam.h);
 cam.sx=now?tx:cam.sx+(tx-cam.sx)*.17;cam.sy=now?ty:cam.sy+(ty-cam.sy)*.17;
 const d=options.shake?shake:0;
 cam.x=clamp(round(cam.sx+(random()-.5)*d),0,world.w-cam.w);
 cam.y=clamp(round(cam.sy+(random()-.5)*d),0,world.h-cam.h);
}
function iconData(key,variant=0){
 const k=key+':'+variant;
 if(iconCache.has(k))return iconCache.get(k);
 const c=document.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
 Art.icon(ctx,key,0,0,64,variant);
 const url=c.toDataURL();iconCache.set(k,url);return url;
}
function setIcon(node,key,variant=0){
 const i=key+':'+variant;if(node.dataset.ready===i)return;
 node.dataset.ready=i;node.dataset.icon=key;node.dataset.variant=variant;
 node.style.backgroundImage='url('+iconData(key,variant)+')';
}
function hydrate(node){
 for(const el of node.querySelectorAll('[data-icon]'))setIcon(el,el.dataset.icon,+el.dataset.variant||0);
}
function icon(key,v=0){return '<i aria-hidden="true" data-icon="'+key+'" data-variant="'+v+'"></i>'}
function ring(x,y,r,color,thick=1,start=0,end=TAU,fill=null,ys=.85){
 g.beginPath();g.ellipse(x,y,r,r*ys,0,start,end);if(fill){g.fillStyle=fill;g.fill()}
 g.strokeStyle=color;g.lineWidth=thick;g.stroke();
}
function segment(x,y,a,d,color,thick){
 g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(a)*d,y+sin(a)*d);
 g.lineWidth=thick;g.strokeStyle=color;g.stroke();
}
function drawTelegraph(e){
 const p=e.pattern,q=clamp(1-e.timer/e.duration,0,1),c=q>.76?'#fff1a0':'#ff694b';
 if(e.ai==='sweep'||e.ai==='strike'||e.ai==='sky'){
   const {x,y}=p.target;
   ring(x,y,p.r,'#a3293980',3,0,TAU,'#ff331e36',1);
   ring(x,y,p.r,c,1.2,0,TAU,null,1);
   ring(x,y,max(.2,p.r*q),'#ffe594',1,0,TAU,'#ff775031',1);
   if(e.ai==='sky'){
     segment(x-4,y,0,8,c,1);segment(x,y-4,PI/2,8,c,1);
     segment(x,y-4,-PI/2,42*(1-q),'#ff935979',2.4);
   }
 }else if(e.ai==='charge'){
   const x=e.x,y=e.y,d=len(p.end,e),v=unit(p.a+PI/2,p.r);
   segment(x,y,p.a,d,'#ff4c3645',p.r*2);
   segment(x+v.x,y+v.y,p.a,d,c,1.5);segment(x-v.x,y-v.y,p.a,d,c,1.5);
   segment(x,y,p.a,d*q,'#ffdb8f9c',2);
 }else{
   for(let i=0;i<p.n;i++){
     const a=p.a+(e.ai==='ring'?i*TAU/p.n:(i-(p.n-1)/2)*p.spread);
     segment(e.x,e.y-5,a,e.ai==='ring'?34:52,'#ff514480',2);
     segment(e.x,e.y-5,a,(e.ai==='ring'?34:52)*q,c,1);
   }
 }
}
function drawEffect(e){
 const u=1-e.life/e.dur,q=1-(1-u)**2,x=e.x,y=e.y;
 g.save();g.globalAlpha=min(1,(1-u)*2.4);
 if(e.kind==='dust'){
   g.fillStyle=e.color;g.fillRect(round(x+e.vx*u*.6),round(y-9+e.vy*u*.6+9*u*u),e.size,e.size);
 }else if(e.kind==='pulse'){
   g.globalCompositeOperation='lighter';
   ring(x,y-5,q*e.radius,'#ada96b',2.4,0,TAU,'#23837936',.93);
   ring(x,y-5,q*e.radius*.86,'#80fbde',1,0,TAU,null,.93);
   for(let i=0;i<16;i++){
     const a=i*PI/8,v=unit(a,q*e.radius*.95);
     segment(x+v.x,y-5+v.y*.93,a,9*(1-u),'#e4ffe2',1);
   }
 }else if(e.kind==='slash'){
   const dir=e.n===1?-1:1,arc=e.n===2?TAU:2.55,theta=e.a+dir*(q-.5)*arc;
   const span=dir*(min(q,.72)*arc+.24),a=min(theta,theta-span),b=max(theta,theta-span);
   const color=['#c6f4ff','#88ffde','#ffdc79','#dda8ff'][hero.weapon];
   for(let i=0;i<6;i++){
     const f=i/6;
     ring(x,y-11,e.radius*(1-.31*f),[color,'#ffffd3',color,color+'9d',color+'60',color+'2f'][i],i<2?1.7:3,a+f*.2,b-f*.2);
   }
 }else if(e.kind==='rise'){
   for(let j=0;j<12;j++){
     const h=(u+j%3*.19)%1,k=x+sin(h*4+j*9)*10;
     segment(k,y-h*62,-PI/2,5,e.color,1.3);
   }
   ring(x,y,10+q*23,e.color,1.3,0,TAU,null,.52);
 }else if(e.kind==='burst'){
   ring(x,y-4,e.radius*q,e.color,2.7*(1-u)+.5,0,TAU,e.color+'26');
 }else if(e.kind==='ping'){
   ring(x,y,4+q*8,'#ffed9b',1.6);
 }else if(e.kind==='dodge'){
   ring(x,y-5,3+q*7,'#c5fff8',1.1,0,TAU,'#befff54a',.55);
 }
 g.restore();
}
function diamond(ctx,x,y,r,c,outline='#12263b'){
 ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
 ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=max(.8,r*.26);ctx.stroke();
}
function renderWorld(){
 Art.draw(g,{map:world,stage:S.stage,t,camX:cam.x,camY:cam.y,w:cam.w,h:cam.h,player:{...hero,lift:effects.some(e=>e.kind==='pulse')},giftReady:zone.found===7&&!zone.gift,enemies,objects,drops});
 g.save();g.translate(-cam.x,-cam.y);
 drawShore(g);Pets.draw(g);
 if(!S.stage&&S.log.letters)drawDoor(g);
 if(S.stage===2&&S.log.letters)drawGranny(g,851,438);
 if(!S.stage&&S.log.delivered)drawGranny(g,65,336+round(sin(t*2)));
 const inFrame=o=>o.x>cam.x-66&&o.y>cam.y-36&&o.x<cam.x+cam.w+66&&o.y<cam.y+cam.h+86;
 if(route&&route.path.length){
   let a=hero,index=0;
   for(const b of route.path){
     const d=len(a,b),v=bearing(a,b);
     for(let r=3+(t*22%7);r<d;r+=7){
       const x=round(a.x+cos(v)*r),y=round(a.y+sin(v)*r);
       if(index++<2||!inFrame({x,y}))continue;
       g.fillStyle='#153149aa';g.fillRect(x-1,y-1,3,3);g.fillStyle='#fff7b2';g.fillRect(x-1,y-1,2,2);
     }
     a=b;
   }
   ring(a.x,a.y,6+sin(t*5),'#feee98',1.5,0,TAU,null,.68);
 }
 if(S.shield>0)ring(hero.x,hero.y-11,15+sin(t*3)*.8,'#aff6ffba',1.1,0,TAU,'#8adfff24',1.1);
 for(const e of enemies){
   if(!inFrame(e))continue;
   if(e.wind)drawTelegraph(e);
   if(e!==boss&&(e.hp<e.maxHp||e.alert)&&e.hp>0){
     const x=round(e.x-10),y=round(e.y-28);
     g.fillStyle='#1a1e34';g.fillRect(x-1,y-1,22,4);g.fillStyle='#ef6953';g.fillRect(x,y,ceil(20*e.hp/e.maxHp),2);
     g.fillStyle='#ffb66f';g.fillRect(x,y,ceil(20*e.hp/e.maxHp),1);
   }
 }
 for(const p of shots)if(inFrame(p)){
   if(p.friendly)ring(p.x,p.y-10,11,'#ffedff',3,p.a-1.42,p.a+1.42);
   else{
     const x=round(p.x),y=round(p.y-5);
     segment(x,y,p.a+PI,8,'#ff5946a1',p.r);
     diamond(g,x,y,p.r+1,'#ff6939','#852b49');diamond(g,x,y,p.r-1,'#fff296','#ffba52');
   }
 }
 for(const e of effects)drawEffect(e);
 g.restore();ink.clearRect(0,0,viewport.w,viewport.h);
 const k=clamp(ceil(cam.kx*5.4),12,23),fonts='px "Microsoft YaHei UI",sans-serif';
 function textAt(obj,content,color,scale=1,yOff=0){
   const x=round((obj.x-cam.x)*cam.kx),y=round((obj.y-cam.y-yOff)*cam.ky);
   ink.font='800 '+round(k*scale)+fonts;ink.textAlign='center';ink.textBaseline='middle';
   ink.lineWidth=3.4;ink.lineJoin='round';ink.strokeStyle='#0c1a28db';ink.fillStyle=color;
   ink.strokeText(content,x,y);ink.fillText(content,x,y);
 }
 for(const o of objects)if(inFrame(o)){
   if(o.type==='mail')textAt(o,S.log.delivered?'已送到':'试送第一封','#ffda92',.9,30);
   if(o.type==='shore'&&(o.i===0||o.i>=4||o.i===S.log.shores[S.stage].way+1||focus===o))textAt(o,o.label,'#fff1ba',.82,o.i===0?36:26);
   if(o.type==='npc'&&zone.found===7&&!zone.gift)textAt({x:o.x+14,y:o.y},'!','#ffe572',1.35,24+sin(4*t));
   if(o.type==='light'&&!o.active){
     const x=round((o.x-cam.x)*cam.kx),y=round((o.y-cam.y-60+sin(3*t)*1.5)*cam.ky);
     diamond(ink,x,y,max(6,cam.kx*3.1),'#ffe581','#593936');
     diamond(ink,x,y,max(2,cam.kx*1.45),'#f8a43a','#f7f4be');
   }
   if(o.type==='gate'&&zone.boss)textAt(o,S.stage<2?'启 航':'归 航','#ffe999',1,85);
 }
 for(const e of labels){
   ink.globalAlpha=min(1,e.life*3);textAt(e,e.text,e.color,e.big?1.36:1,13*(1-e.life/.88));
 }
 ink.globalAlpha=1;
 if(hurt>.01&&options.shake){
   const w=viewport.w,h=viewport.h;
   const grad=ink.createRadialGradient(w/2,h/2,min(w,h)*.22,w/2,h/2,hypot(w,h)/2);
   grad.addColorStop(0,'transparent');grad.addColorStop(1,'#ff533bdc');
   ink.fillStyle=grad;ink.globalAlpha=hurt*2.7;ink.fillRect(0,0,w,h);ink.globalAlpha=1;
 }
 if(fade>.01){ink.globalAlpha=(fade/.76)**2;ink.fillStyle='#153a53';ink.fillRect(0,0,viewport.w,viewport.h);ink.globalAlpha=1}
}
function chartBase(stage){
 if(mapCache.has(stage))return mapCache.get(stage);
 const m=Art.map(stage),c=document.createElement('canvas');c.width=272;c.height=168;
 const ctx=c.getContext('2d'),pal=[['#1d526a','#2c7582','#75b999','#a6d08c'],['#39465e','#475978','#bb7957','#e9b362'],['#282e53','#3f4274','#7169a2','#af9edb']][stage];
 ctx.fillStyle=pal[0];ctx.fillRect(0,0,c.width,c.height);
 for(let y=0;y<168;y++)for(let x=0;x<272;x++){
   const i=y*4*m.w+x*4,k=m.mask[i];
   if(k===0){
     if(m.mask[i+8]||m.mask[i-8]||m.mask[i+8*m.w]||m.mask[i-8*m.w])ctx.fillStyle=pal[1];
     else if((x*137+y*419)%193===0)ctx.fillStyle='#a4efef69';
     else continue;
   }else if(k===2)ctx.fillStyle='#bb9255';
   else if(!m.mask[i+4]||!m.mask[i-4]||!m.mask[i+m.w*4]||!m.mask[i-m.w*4])ctx.fillStyle='#f2d790';
   else if(!m.mask[i+12]||!m.mask[i-12]||!m.mask[i+m.w*12]||!m.mask[i-m.w*12])ctx.fillStyle=pal[2];
   else ctx.fillStyle=pal[3];
   ctx.fillRect(x,y,1,1);
 }
 ctx.strokeStyle='#ffebbc71';ctx.lineWidth=2;
 for(const trail of m.paths||[]){
   ctx.beginPath();
   trail.forEach(([x,y],i)=>i===0?ctx.moveTo(x/4,y/4):ctx.lineTo(x/4,y/4));ctx.stroke();
 }
 mapCache.set(stage,c);return c;
}
let mapTimer=-1;
function paintChart(c,stage,large=false){
 const ctx=c.getContext('2d'),m=Art.map(stage),z=S.isles[stage],s=c.width/272;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(chartBase(stage),0,0,c.width,c.height);
 ctx.save();ctx.scale(s,s);
 const marker=(p,r,color,outline)=>diamond(ctx,p.x/4,p.y/4,r,color,outline);
 const sq=(p,r,color)=>{
   const x=round(p.x/4),y=round(p.y/4);ctx.fillStyle='#0b243f';
   ctx.fillRect(x-r-1,y-r-1,2*r+2,2*r+2);ctx.fillStyle=color;ctx.fillRect(x-r,y-r,2*r,2*r);
 };
 for(let i=0;i<3;i++){
   if(sailing(stage)&&large&&!bit(z.chests,i))sq(m.chests[i],2.3,'#ffc36a');
   if(large&&!bit(z.found,i)&&bit(z.revealed,i))marker(m.hidden[i],3.8,'#fbb1ee');
   if(sailing(stage))marker(m.lights[i],large?5.2:6.3,bit(z.lights,i)?'#6dfcf0':'#ffdb4d');
 }
 if(stage===0&&S.log.letters){
   if(S.log.delivered){
     ctx.strokeStyle='#ffe189';ctx.lineWidth=large?1.35:2;
     ctx.beginPath();ctx.moveTo(249/4,314/4);ctx.lineTo(213/4,298/4);ctx.lineTo(catDoor.x/4,catDoor.y/4);ctx.stroke();
   }
   marker(catDoor,large?4.4:5,'#ff9975');
 }
 if(z.boss)marker(m.gate,6,'#fff6d8');
 else if(z.lights===7)marker(stage===S.stage&&boss?boss:m.boss,6,'#ff584f');
 if(sailing(stage))sq(m.npc,large?3:4,'#eefbff');
 if(stage===S.stage){
   for(const o of objects){
     if(o.type==='shore')marker(o,large?3.6:4,'#97ec83');
     if(o.type==='pet'){
       const x=o.x/4,y=o.y/4;
       if(o.i===6)sq(o,large?3.5:4,'#92caff');
       else{
         ctx.beginPath();ctx.arc(x,y,large?3.6:4,0,TAU);ctx.fillStyle='#92caff';ctx.fill();
         ctx.strokeStyle='#12263b';ctx.lineWidth=1;ctx.stroke();
       }
     }
   }
   const x=hero.x/4,y=hero.y/4;
   if(large){
     ctx.strokeStyle='#fff9d6bb';ctx.lineWidth=.75;
     ctx.strokeRect(cam.x/4,cam.y/4,cam.w/4,cam.h/4);
     for(const e of enemies)if(e!==boss)marker(e,2.8,'#ff7868');
   }
   const r=large?4.2:5.4;
   ctx.beginPath();ctx.arc(x,y,r+.9*sin(t*4),0,TAU);ctx.fillStyle='#ff564b';ctx.fill();ctx.strokeStyle='#182036';ctx.lineWidth=large?2:3;ctx.stroke();
   ctx.beginPath();ctx.arc(x,y,large?2.4:3.1,0,TAU);ctx.fillStyle='#fff';ctx.fill();
 }
 ctx.restore();
}
function syncMinimap(force=false){
 if(force||t-mapTimer>.08){paintChart($('smallMap'),S.stage);mapTimer=t}
}
function chartWorldPos(evt,el){
 const b=el.getBoundingClientRect();
 return {x:(evt.clientX-b.left)/b.width*world.w,y:(evt.clientY-b.top)/b.height*world.h};
}
function drawShore(ctx){
 const q=S.log.shores[S.stage];
 for(const o of objects){
   if(o.type!=='shore')continue;
   ctx.save();ctx.translate(o.x,o.y);
   if(len(o,hero)<13&&hero.y<o.y+6)ctx.globalAlpha=.43;
   const b=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
   const dot=(x,y,c)=>{b(x-1,y,3,1,c);b(x,y-1,1,3,c)};
   const ink='#182238',gold='#ffcf67',wood='#894c38',white='#fff6cc',mint='#91f2cf';
   const wave=round(sin(t*3+o.i)),coat=['#b95147','#2e7480','#7958a4'][S.stage];
   b(-9,-2,18,4,'#16203b55');
   if(o.i===0){
     const hair=['#e5d8c1','#503044','#39304b'][S.stage];
     b(-6,-12,12,11,ink);b(-4,-11,8,9,coat);b(-5,-7,10,2,gold);
     b(-6,-2,5,3,ink);b(1,-2,5,3,ink);b(-5,-4,10,2,wood);b(-5,-6,2,3,coat);
     b(-3,-10,6,2,white);b(-2,-9,4,2,'#d9964b');b(0,-8,1,2,gold);
     b(-8,-12,3,8,ink);b(5,-12,3,8,ink);b(-7,-11,2,5,coat);b(5,-11,2,5,coat);
     b(-7,-6,2,2,'#ffc298');b(5,-6,2,2,'#ffc298');
     ctx.translate(0,wave);
     b(-7,-22,14,11,ink);b(-5,-24,10,14,ink);b(-6,-21,12,8,hair);
     b(-4,-17,9,6,'#e59473');b(-4,-17,8,5,'#ffcd99');b(-4,-15,2,1,'#ee916c');b(2,-15,2,1,'#ee916c');b(-3,-16,1,2,ink);b(3,-16,1,2,ink);
     b(-1,-12,2,1,wood);b(-5,-23,10,5,hair);b(-4,-22,6,1,'#fff3c888');b(-4,-18,4,1,'#49364866');
     if(!S.stage){
       b(-4,-27,8,5,ink);b(-3,-26,6,4,hair);b(-7,-22,14,1,white);
       b(-2,-26,4,1,white);b(-3,-24,6,1,'#996851');b(-4,-19,3,1,white);
       b(-5,-16,10,1,wood);b(-3,-16,1,1,white);b(3,-16,1,1,white);
       b(-3,-10,7,1,'#ffe8ba');b(-3,-9,5,4,'#5d8594');b(-3,-7,5,1,'#9fc4b2');
       b(8,-14,2,15,wood);b(7,-15,4,2,gold);
       b(-12,-9,8,8,ink);b(-11,-8,6,6,'#53859b');
       for(let j=0;j<6;j++)for(let k=0;k<6;k++)if(!((k+j)%3)||!((k-j)%3))b(-11+j,-8+k,1,1,white);
       b(-12,-10,8,2,wood);b(-11,-10,2,1,gold);b(-7,-10,2,1,gold);
     }else if(S.stage===1){
       b(-10,-20,20,2,ink);b(-9,-21,18,2,gold);b(-6,-24,12,3,'#d98b46');b(-2,-26,4,3,gold);
       b(-4,-11,8,2,'#f77143');
       for(let j=0;j<18;j++){const x=-13+floor(j/3);b(x,-18+j,3,2,ink);b(x+1,-18+j,1,2,gold)}
       b(-14,-20,5,7,ink);b(-13,-19,3,5,'#e58547');b(-12,-18,1,4,gold);
       b(6,-11,6,2,'#ea4842');b(11,-11+wave,4,2,gold);
     }else{
       b(-9,-22,3,15,hair);b(6,-21,3,14,hair);dot(6,-21,white);dot(-5,-23,mint);
       b(-7,-8,14,6,ink);b(-6,-7,12,4,wood);b(-7,-8,14,1,gold);b(-5,-8,10,2,'#3584a9');
       b(-2,-10,5,3,'#bf95ea');dot(wave,-10,white);b(4,-6,1,3,gold);b(-5,-6,1,3,gold);
     }
     if(q.way<0){b(10,-27,5,8,ink);b(10,-20,5,4,ink);b(11,-26,3,6,gold);b(11,-19,3,2,gold)}
   }else if(o.i===3){
     b(-9,-3,18,5,'#193967');b(-6,-4,12,7,'#47b5cc');b(-4,-3,8,3,'#154761');
     dot(wave,-9+wave,white);dot(-5,-4,mint);
   }else if(o.i===4){
     for(let k=-3;k<=3;k++){b(k*4,-5,1,6,'#397c52');dot(k*4,-6+(k%2),gold)}
   }else if(o.i===5){
     b(-12,-5,24,7,wood);b(-9,-13,8,9,white);b(-10,-14,10,2,ink);
     for(let k=0;k<5;k++)dot(3+(k%3)*3,-6-floor(k/3)*3,'#c84462');
   }else if(q.way===o.i-1){
     if(!S.stage&&o.i===1){
       for(const x of [-14,13])b(x,-23,2,24,wood);
       for(let k=-13;k<=13;k++){
         const y=round(-22+5*cos(k/9)+wave);
         for(let j=0;j<14;j++)if(j===0||!((k+j+16)%5)||!((k-j+16)%5))b(k,y+j,1,1,white);
       }
     }else if(!S.stage){
       for(let k=0;k<50;k++)b((k*7%29)-14,-(k*13%11),3,2,k%2?white:'#cbe7dd');
     }else if(S.stage===1&&o.i===1){
       b(-17,-22,34,2,wood);
       for(let k=-3;k<=3;k++)b(k*5,-20,3,11+round(4*sin(k+t*4)),[gold,'#ed5959',mint][k+3-(floor((k+3)/3)*3)]);
     }else if(S.stage===1){
       b(-11,-23,22,4,wood);b(-10,-19,2,19,wood);
       b(-2,-19,2,5,ink);b(-5+wave,-15,9,9,gold);b(-7+wave,-8,13,3,'#e68f36');b(-2+wave,-5,3,3,white);
     }else if(o.i===1){
       for(let k=-4;k<=4;k++)b(k*4,-4+(k%2)*3,3,5,sin(k-t*3)>0?white:mint);
     }else{
       b(-12,-6,24,7,'#515178');b(-10,-7,20,4,'#867ec0');
       for(let k=-6;k<=6;k++){const h=round(Math.sqrt(42-k*k));b(k,-16-h+wave,1,h*2,white)}
     }
     dot(9,-17+wave,gold);
   }else{
     b(-2,-13,4,14,wood);b(-8,-16,16,10,ink);b(-7,-15,14,8,'#bc7243');b(-6,-14,12,1,gold);
     b(-4,-11,8,1,white);b(-4,-9,5,1,white);
     if(!bit(q.finds,o.i-1))dot(0,-21+wave,mint);
   }
   ctx.restore();
 }
}

function grannyPortrait(canvas){
 const c=canvas.getContext('2d');
 const colors={x:'#201d35',a:'#9f8892',b:'#ddced2',c:'#fff3da',d:'#ca7258',e:'#ffa875',f:'#ffd59c',g:'#eb7b67',h:'#337482',i:'#71b9ae',j:'#e7a04a',k:'#fced85'};
 const rows=[
  '          xxxxxx',
  '         xbcccbax',
  '        xbccbbbax',
  '        xabbbbaax',
  '       xxxjjjjxxxx',
  '     xxccbbbbbbbbaxx',
  '    xcbbbbccbbbbbbbax',
  '   xcbccbcbbbcbbbbbaax',
  '   xbbcbbbbaabbcbbbaax',
  '  xbcbbaaaeeeaabbbbaaax',
  '  xbbbaffffffffeaabbbax',
  '  xbbaffffffffffffeaax',
  '  xbaaffddeffffddfeax',
  '  xbaaffffffffffffeaax',
  '  xbaaffxxfffffxxfeax',
  '   xaefffxffefxxffeax',
  '   xedfggeffffffggedx',
  '   xedfefeffffffefedx',
  '    xeefffxxxxffffex',
  '     xdeffffffffedx',
  '      xxdeeeeeedxx',
  '     xhhxxddddxxhhx',
  '   xxhhihhxxxxhhihhxx',
  '  xhhhhhiiihhiiihhhhhx',
  ' xhihhhhhhiiijjhhhhhhix',
  ' xihhhhhhhihjkjihhhhhix',
  ' xhhhhhhhhihhjjihhhhhhx',
  ' xhhihhhhhihhhhihhhhihx'];
 rows.forEach((row,y)=>[...row].forEach((key,x)=>{
   if(colors[key]){c.fillStyle=colors[key];c.fillRect(x+1,y,1,1)}
 }));
}

function drawDoor(c){
 c.save();c.translate(catDoor.x,catDoor.y);
 if(abs(catDoor.x-hero.x)<24&&hero.y-catDoor.y<27&&hero.y>catDoor.y-18)c.globalAlpha=.54;
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 b(-12,-19,24,20,'#25243a');b(-11,-18,22,17,'#be6541');b(-9,-16,18,16,'#ffdf96');
 for(let k=0;k<6;k++)b(-13+k*2,-19-k,26-k*4,2,'#2a4955');
 for(const x of [-6,3])b(x,-12,3,4,'#382038');
 b(-7,-9,14,9,'#382038');b(-5,-1,10,2,'#f5c681');
 if(S.log.delivered){b(-2,-5,5,4,'#ffe6bf');b(-3,-6,2,2,'#ffe6bf');b(0,-7,2,2,'#ffe6bf');b(3,-6,2,2,'#ffe6bf')}
 else{b(-4,-5,9,5,'#fffbde');b(-3,-4,7,1,'#db9457');b(-1,-3,3,2,'#f26c42')}
 c.restore();
}
function drawPostcard(canvas){
 const c=canvas.getContext('2d'),b=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const dark='#252a42',cream='#fff1ca';
 b('#ffcb8a',0,0,240,26);b('#ffdc88',49,4,26,23);b(cream,52,5,20,20);b(cream,49,9,26,12);
 for(let k=0;k<18;k++)b(k%3?'#b67a78':'#eb9c6a',k*16,22-k%4*2,23,10);
 b('#3e8699',0,26,240,22);
 for(let k=0;k<70;k++)b(k%2?'#68b6b2':'#eda974',(k*17)%240,27+k*13%21,4+k%9,1);
 for(let j=0;j<12;j++)b(cream,8+j*43%135,4+j*23%13,j%2?12:4,1);
 b('#ffc679',156,0,84,32);
 for(let j=0;j<7;j++)b('#db8959',156,j*5,84,1);
 b('#873936',156,0,84,4);b('#fac780',156,2,84,1);b('#b26542',165,0,5,32);b('#93483a',223,0,4,32);
 b('#814332',128,31,112,5);b('#e49450',128,31,112,2);
 for(const x of [135,177,225])b(dark,x,36,4,11);
 c.save();c.translate(201-catDoor.x,29-catDoor.y);drawDoor(c);c.restore();
 for(let k=0;k<8;k++)b(k===1?'#f6ba61':k===7?dark:'#884834',46+k*2,30+k,78-4*k,1);
 b('#efc67c',47,31,76,1);b(dark,53,34,63,1);
 b('#782d21',62,23,16,7);b('#e6ae4f',62,24,16,2);b('#de853e',63,27,14,1);
 b(dark,89,22,15,9);b('#407a83',91,22,11,8);
 const head=document.createElement('canvas');head.width=head.height=28;grannyPortrait(head);
 c.imageSmoothingEnabled=false;c.drawImage(head,84,4,24,24);
 b(dark,148,25,17,6);b('#993635',150,24,13,5);Art.icon(c,'portrait',143,2,27,S.skin);b('#f5f1d8',170,20,14,8);b('#d86143',176,23,3,3);
 b('#e5a069',172,21,10,1);b('#cf6934',176,23,3,2);b(cream,118,39,19,1);b(cream,33,38,23,1);
}

let grannyHead;
function drawGranny(c,x,y){
 if(!grannyHead){grannyHead=document.createElement('canvas');grannyHead.width=grannyHead.height=28;grannyPortrait(grannyHead)}
 c.save();c.translate(x,y);
 if(len(hero,{x,y})<19)c.globalAlpha=.55;
 const b=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 if(S.stage){
   b('#10253a77',-10,-2,20,4);
   b('#322439',-6,-5,5,6);b('#322439',2,-5,5,6);
 }
 b('#27253c',-8,-15,17,13);b('#175460',-7,-14,15,10);
 b('#329080',-6,-12,10,7);b('#ffdd8c',-2,-10,2,1);b('#ffdd8c',-2,-7,2,1);
 b('#bc6042',-6,-14,13,3);b('#ed834c',2,-13,3,6);
 c.drawImage(grannyHead,0,0,28,22,-9,-28+round(sin(t*2.4)),20,16);
 b('#503245',8,-15,7,11);b('#dc7738',9,-14,5,9);b('#ffed98',10,-13,3,6);
 b('#ffda8c',6,-9,3,3);b('#ffdd58',15,-16+round(sin(t*4)),2,2);
 c.restore();
}
