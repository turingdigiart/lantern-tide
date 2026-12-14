const moves={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
const skills={KeyJ:'atk',KeyK:'lamp',Space:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyQ:'potion',KeyE:'use'};
const menus={KeyM:'map',KeyB:'bag',KeyI:'bag',KeyN:'book',KeyV:'mute',Escape:'pause',KeyP:'pets',KeyH:'help'};
const activeKeys=new Set(),buttonFor=line=>document.querySelector('[data-act="'+line+'"]');
let stickId=null,mouseAnchor=null,touchOverride=false;
function clearPad(){
 pad.held.clear();pad.queued.clear();pad.pointer.clear();pad.joy=null;
 stickId=null;mouseAnchor=null;activeKeys.clear();$('nub').style.transform='';
 for(const b of document.querySelectorAll('button.held'))b.classList.remove('held');
}
function started(){
 if(!interacted){interacted=true;S.opened=true;change();tipKey=''}
}
function down(e){
 if(e.ctrlKey||e.altKey||e.metaKey||!S)return;
 const code=e.code,m=menus[code],sk=skills[code],dir=moves[code];
 if(panel){
   const typing=e.target?.tagName==='INPUT';
   if(e.repeat||typing)return;
   if(panel==='story'&&['KeyE','Enter','Space'].includes(code)){e.preventDefault();advance();return}
   if(code==='Escape'||(m&&m===panel)){
      e.preventDefault();dismiss();return;
   }
   if(code==='Enter'&&e.target.tagName!=='BUTTON'){
      e.preventDefault();
      const b=$('panel').querySelector('button.cta:not(:disabled):not(.danger)');
      if(b&&!['level','choice','side'].includes(panel))b.click();
      return;
   }
   if(panel==='level'&&/^(Digit|Numpad)[123]$/.test(code)){e.preventDefault();choosePerk(+code.at(-1)-1);return}
   if(['map','bag','book'].includes(panel)&&['map','bag','book','help','mute'].includes(m)){e.preventDefault();actionCommand(m);return}
   if(code==='KeyE'&&panel==='sail'){
     e.preventDefault();$('panel').querySelector('button.cta')?.click();
   }
   return;
 }
 if(code==='Enter'&&reading>0){e.preventDefault();if(!e.repeat)showLine();return}
 if(!m&&!sk&&!dir&&code!=='Enter')return;
 e.preventDefault();
 if(e.repeat||activeKeys.has(code))return;
 unlockAudio();started();activeKeys.add(code);
 if(m){actionCommand(m);return}
 if(dir){pad.held.add(dir);route=null;return}
 if(sk==='atk'){pad.held.add('atk');if(route?.obj.hp===undefined)route=null}
 if(sk||code==='Enter'){emitAction(sk||'use');buttonFor(sk)?.classList.add('held')}
}
function up(e){
 const line=moves[e.code]||skills[e.code];activeKeys.delete(e.code);
 if(line){
   if(![...activeKeys].some(code=>(moves[code]||skills[code])===line))pad.held.delete(line);
   buttonFor(line)?.classList.remove('held');
 }
}
function pointInWorld(e){
 const b=canvas.getBoundingClientRect();
 return {x:cam.x+(e.clientX-b.left)/b.width*cam.w,y:cam.y+(e.clientY-b.top)/b.height*cam.h};
}
function clickTarget(p,map=false){
 const dPad=touch?6:0;
 const nearbyTarget=[...objects,...enemies].filter(o=>o.hp!==0&&!(o.active&&['light','chest'].includes(o.type)))
   .map(o=>{
      const h={light:54,pet:o.i===6?60:22,shore:29,npc:29,chest:21,gate:78,hidden:15,boss:51}[o.type]||22;
      const r={light:18,pet:o.i===6?24:13,gate:23,boss:25}[o.type]||13;
      const dx=abs(p.x-o.x),dy=p.y-o.y;
      const d=map?len(p,o):(dx<r+dPad&&dy<7+dPad&&dy>-(h+dPad)?hypot(dx,dy+h/2)*.6:Infinity);
      if(map&&o.type==='hidden'&&!o.active)return {o,d:Infinity};
      return {o,d};
   }).sort((a,b)=>a.d-b.d)[0];
 if(nearbyTarget&&nearbyTarget.d<(map?29:42)){
   const o=nearbyTarget.o;navigateTo(o,o.hp===undefined);return;
 }
 navigateTo(p,false);
}
function setJoy(e){
 const b=$('stick').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
 const r=b.width*.31,s=max(r,hypot(x,y));pad.joy={x:x/s,y:y/s};
 $('nub').style.transform='translate('+x/s*r+'px,'+y/s*r+'px)';
}
function pointerDown(e){
 if(!S)return;
 if(e.pointerType==='touch'&&!touch&&!touchOverride){touch=true;resize();tipKey=''}
 unlockAudio();
 if(panel)return;
 const b=e.target.closest('[data-act]');
 if(b){
   e.preventDefault();started();const a=b.dataset.act;
   b.setPointerCapture(e.pointerId);b.classList.add('held');pad.pointer.set(e.pointerId,a);emitAction(a);
   return;
 }
 if(e.target.closest('#stick')){
   e.preventDefault();started();stickId=e.pointerId;route=null;$('stick').setPointerCapture(stickId);setJoy(e);return;
 }
 if(e.target===canvas){
   e.preventDefault();started();
   if(e.button===2){emitAction('dash');return}
   if(e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);mouseAnchor=e.pointerId;
   clickTarget(pointInWorld(e));
 }
}
function pointerMove(e){
 if(panel||!S)return;
 if(e.pointerId===stickId)setJoy(e);
 else if(e.pointerId===mouseAnchor&&e.buttons&&(!route||!route.obj.type)){
    const p=pointInWorld(e);
    if(world.walk(p.x,p.y,5)&&(!route||len(route.obj,p)>12))approach(p,false);
 }
}
function pointerUp(e){
 if(e.pointerId===stickId){stickId=null;pad.joy=null;$('nub').style.transform=''}
 if(e.pointerId===mouseAnchor)mouseAnchor=null;
 if(pad.pointer.has(e.pointerId)){
   const name=pad.pointer.get(e.pointerId);
   pad.pointer.delete(e.pointerId);buttonFor(name)?.classList.remove('held');
 }
}
function clickCommand(e){
 if(!S)return;
 if(e.target.id==='chart'){
   if((panelData.i??S.stage)!==S.stage){toast('先乘船抵达这座岛。','map');return}
   const p=chartWorldPos(e,e.target);
   closePanel();started();clickTarget(p,true);return;
 }
 const el=e.target.closest('button');
 if(!el||el.disabled)return;
 if(el.dataset.cmd){
   if(el.dataset.cmd==='touch')touchOverride=true;
   if(el.dataset.cmd==='objective'||el.dataset.cmd==='use')started();
   actionCommand(el.dataset.cmd);
 }else if(el.dataset.act&&e.detail===0&&!panel){started();emitAction(el.dataset.act)}
}
function suspend(){
 clearPad();if(!S)return;
 if(!panel&&interacted)openPanel('pause');
 save(true);
 if(soundCtx?.state==='running')soundCtx.suspend().catch(()=>{});
}
function resumeSounds(){if(soundCtx&&!options.mute)unlockAudio()}
window.addEventListener('resize',resize);
window.addEventListener('keydown',down);window.addEventListener('keyup',up);
window.addEventListener('pointerdown',pointerDown);
window.addEventListener('pointermove',pointerMove);
window.addEventListener('pointerup',pointerUp);
window.addEventListener('pointercancel',pointerUp);
window.addEventListener('click',clickCommand);
window.addEventListener('blur',suspend);
window.addEventListener('focus',resumeSounds);
window.addEventListener('pagehide',()=>save(true));
window.addEventListener('storage',e=>{if(e.key===storeKey&&e.newValue!==prevSave){saveLock=true;hudDirty=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resumeSounds()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
$('loadFile').addEventListener('change',importSave);
let lastFrame=0,acc=0,previousPanel='';
function frame(stamp){
 const dt=lastFrame?clamp((stamp-lastFrame)/1000,0,.10):0;lastFrame=stamp;
 readTime(dt);acc+=dt;
 while(acc>=1/60){simulate(1/60);acc-=1/60}
 if(!panel||panel!==previousPanel||hudDirty||viewport.w!==innerWidth){
   renderWorld();syncHud();
 }
 previousPanel=panel;musicStep();requestAnimationFrame(frame);
}
function boot(){
 resize();
 for(const b of document.querySelectorAll('#hud button[title]'))b.setAttribute('aria-label',b.title);
 $('face').innerHTML=icon('portrait');hydrate($('hud'));
 const favicon=document.createElement('link');favicon.rel='icon';favicon.href=iconData('lantern');document.head.appendChild(favicon);
 S=readSlot();enter(S.stage,true);
 if(!sessionLocal||saveLock)toast('自动存档不可用。暂停后可导出备份。','bag');
 renderWorld();syncHud();requestAnimationFrame(frame);
}
boot();
