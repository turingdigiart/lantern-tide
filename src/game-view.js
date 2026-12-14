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
 Art.draw(g,{map:world,stage:S.stage,t,camX:cam.x,camY:cam.y,w:cam.w,h:cam.h,player:hero,enemies,objects,drops});
 g.save();g.translate(-cam.x,-cam.y);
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
   if(o.type==='npc'&&zone.found===7&&!zone.gift)textAt(o,'!','#ffe572',1.35,33+sin(4*t));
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
   if(large&&!bit(z.chests,i))sq(m.chests[i],2.3,'#ffc36a');
   if(large&&!bit(z.found,i)&&bit(z.revealed,i))marker(m.hidden[i],3.8,'#fbb1ee');
   marker(m.lights[i],large?5.2:6.3,bit(z.lights,i)?'#6dfcf0':'#ffdb4d');
 }
 if(z.boss)marker(m.gate,6,'#fff6d8');
 else if(z.lights===7)marker(stage===S.stage&&boss?boss:m.boss,6,'#ff584f');
 sq(m.npc,large?3:4,'#eefbff');
 if(stage===S.stage){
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
function endingArt(c){
 const ctx=c.getContext('2d'),w=c.width,h=c.height;
 ctx.imageSmoothingEnabled=false;
 const pal=['#212954','#39326a','#614984','#a86182','#d77a7b','#f2a16d','#ffca86'];
 for(let y=0;y<26;y++){ctx.fillStyle=pal[floor(y/26*7)];ctx.fillRect(0,y,w,1)}
 for(let i=0;i<53;i++){ctx.fillStyle=i%4?'#ffaab770':'#ffdfad';ctx.fillRect((i*919)%w,(i*113)%18,1,1)}
 ctx.fillStyle='#ffeeb9';
 for(let y=-9;y<=7;y++){const r=round(Math.sqrt(81-y*y));ctx.fillRect(95-r,19+y,r*2,1)}
 ctx.fillStyle='#275478';ctx.fillRect(0,26,w,h-26);
 const rc=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 for(let j=0;j<182;j++){
   const x=(j*297)%w,y=26+(j*127)%(h-26);
   rc(x,y,2+j%10,1,abs(x-94)<26?'#ffce81':['#497893','#529ba4','#274869'][j%3]);
 }
 for(let x=0;x<50;x++){
   const v=floor(8+6*cos(x*.12)+sin(x*.49)*1.7);
   rc(x,30-v,1,v+1,'#182949');
 }
 for(let i=0;i<15;i++)rc(17+floor(i*.13),26-i,10-floor(i*.22),1,i%7<3?'#d5795d':'#ffe1a0');
 rc(17,7,9,5,'#15223e');rc(19,7,5,4,'#ffffc8');rc(16,5,11,2,'#182749');
 for(let i=0;i<7;i++)rc(150+i,28+i,39-2*i,1,i<2?'#f6c882':'#2b2141');
 rc(166,7,2,21,'#221e3c');rc(169,8,9,4,'#fc6c57');
 for(let i=0;i<17;i++){rc(165-floor(i*.73),10+i,1+floor(i*.73),1,'#fff1c1');rc(169,13+i,1+floor(i*.55),1,'#efaa69')}
}
