/* Tide spirits. Only the ledger survives a crossing; invitations belong to a single panel. */
const Pets=(()=>{
 const spots=[[229,419],[643,369],[373,468],[275,160],[208,234],[750,135],[249,314]];
 const family=()=>Story.pets;
 const home=6,cap=12,period=8,hold=480;
 const fresh=()=>({xp:Array(6).fill(-1),active:-1,training:-1,practice:0,meal:Array(6).fill(0)});
 function valid(s){
   const p=s?.pets;
   if(!p||Object.keys(p).length!==5)return false;
   const six=(a,fn)=>Array.isArray(a)&&a.length===6&&Array.from(a).every(fn);
   const owns=i=>i===-1||(Number.isInteger(i)&&i>=0&&i<6&&p.xp[i]>=0);
   return six(p.xp,v=>Number.isInteger(v)&&v>=-1&&v<=cap)
    &&six(p.meal,(v,i)=>Number.isFinite(v)&&v>=0&&v<=25&&(v===0||p.xp[i]>=0))
    &&owns(p.active)&&owns(p.training)&&Number.isFinite(p.practice)&&p.practice>=0&&p.practice<period
    &&(p.training===-1?p.practice===0:p.active!==p.training&&p.xp[p.training]<cap);
 }
 const level=i=>1+floor(S.pets.xp[i]/4);
 const power=i=>[4,3,3,8,5,2][i]+(level(i)-1)*2;
 const trait=i=>['放灯时恢复 '+power(i)+' 点生命','放灯时，照到的每个敌人多受 '+power(i)+' 点伤害','放灯时，翻滚冷却缩短 '+(power(i)/10).toFixed(1)+' 秒',
   '放灯时，灯光里离你最近的敌人多受 '+power(i)+' 点伤害','击败敌人后恢复 '+power(i)+' 点生命','放灯时，额外免伤 '+(power(i)/10).toFixed(1)+' 秒'][i];
 const attack=i=>3+level(i)+(i===5?2:0);
 const pace=i=>[1.4,1.25,.95,1.65,1.15,1.3][i];
 let buddy,beam,cool;
 function enter(){
   const a=S.stage*2;
   for(const i of S.stage===0?[a,a+1,home]:[a,a+1]){
     if(i!==home&&S.pets.xp[i]>=0)continue;
     const [x,y]=spots[i];
     objects.push({x,y,type:'pet',i,label:i===home?'进灯塔小屋':'向'+family()[i].name+'闪灯'});
   }
   resetBuddy();
 }
 function resetBuddy(){
   buddy={x:hero.x-13,y:hero.y+6};beam=null;cool=.3;
 }
 function interact(o){
   if(o.i===home){openPanel('cottage');return}
   if(S.pets.xp[o.i]===-1)openPanel('pets',{wild:o.i,count:0});
 }
 function grow(i,n){
   const p=S.pets,old=level(i);
   p.xp[i]=min(cap,p.xp[i]+n);
   if(p.xp[i]===cap&&i===p.training){p.training=-1;p.practice=0}
   if(level(i)>old){
     sfx('level');
     if(!panel)note(hero,family()[i].name+' Lv.'+level(i),'#ffe483',39,true);
   }
   change();
 }
 function heal(n){
   const v=min(stats.maxHp-S.hp,n);
   if(v>0){S.hp+=v;note(hero,'+'+v,'#84ffe3',30);change()}
 }
 function kill(){
   const i=S.pets.active;
   if(i<0)return;
   if(i===4)heal(power(i));
   grow(i,1);
 }
 function shoot(i,e,n){
   beam={x:e.x,y:e.y-8,life:.24};
   hitFoe(e,n,false,buddy);
 }
 function pulse(){
   const i=S.pets.active;
   if(i<0)return;
   if(i===0)heal(power(i));
   if(i===5)hero.inv+=power(i)/10;
   if(i===2)hero.dashCD=max(0,hero.dashCD-power(i)/10);
   if(i===1)for(const e of enemies)if(e.hp>0&&len(hero,e)<=RADIUS+e.radius)shoot(i,e,power(i));
   if(i===3){
     const e=enemies.filter(e=>e.hp>0&&len(hero,e)<=RADIUS+e.radius).sort((a,b)=>len(hero,a)-len(hero,b))[0];
     if(e)shoot(i,e,power(i));
   }
 }
 function step(dt){
   const p=S.pets,i=p.active;
   for(let k=0;k<6;k++)if(p.meal[k]>0){p.meal[k]=max(0,p.meal[k]-dt);if(!p.meal[k])change()}
   if(p.training!==-1){
     p.practice+=dt;
     while(p.practice>=period){p.practice-=period;grow(p.training,1)}
   }
   if(i<0)return;
   const d=len(hero,buddy);
   if(d>100)resetBuddy();
   else if(d>19||d<12){
     const angle=d?bearing(hero,buddy):PI;
     buddy.x+=(hero.x+16*cos(angle)-buddy.x)*min(1,dt*10);
     buddy.y+=(hero.y+16*sin(angle)-buddy.y)*min(1,dt*10);
   }
   cool-=dt;if(beam)beam.life-=dt;
   if(cool>0||panel||pendingStory||S.hp<=0)return;
   const e=enemies.filter(e=>e.hp>0&&e.alert&&e.ai!=='return'&&len(hero,e)<75)
     .sort((a,b)=>len(hero,a)-len(hero,b))[0];
   if(e){shoot(i,e,attack(i));cool=pace(i)}
 }
 function links(){
   const rows=objects.filter(o=>o.type==='pet').map(o=>button('petGo/'+o.i,o.i===home?'灯塔小屋':family()[o.i].name));
   return rows.length?'<div class="pet-actions">'+rows.join('')+'</div>':'';
 }
 function command(cmd){
   const [what,arg]=cmd.split('/'),i=Number(arg),p=S.pets,z=panelData;
   if(what==='petGo'){
     const o=objects.find(v=>v.type==='pet'&&v.i===i);
     if(o)navigateTo(o,true);
     return;
   }
   if(panel!=='pets')return;
   if(what==='petRetry'&&z.failed){openPanel('pets',{wild:z.wild,count:0});return}
   if(what==='petLamp'&&z.home){z.dim=!z.dim;z.msg=z.dim?'留一点光。':'灯亮了。';renderPanel();return}
   if(what==='petMarks'&&z.home){z.msg='这道弯，是奶奶描的翘毛。';renderPanel();return}
   if(what==='petRack'&&z.home){
     if(p.training>=0){z.sel=p.training;z.msg=''}
     else if(z.sel!==undefined&&p.xp[z.sel]>=0&&p.active!==z.sel&&p.xp[z.sel]<cap){command('petTrain/'+z.sel);return}
     else z.msg='挑个歇着的伙伴来练吧。';
     renderPanel();return;
   }
   if(!Number.isInteger(i)||i<0||i>5)return;
   z.sel=i;z.msg='';
   if(what==='petPick'){renderPanel();return}
   if(p.xp[i]<0)return;
   const name=family()[i].name;
   if(what==='petWalk'&&p.training!==i){
     p.active=p.active===i?-1:i;resetBuddy();
     z.msg=p.active===i?name+'跟上来了。':name+'回小屋休息了。';
   }else if(what==='petTrain'&&z.home&&i!==p.active&&p.xp[i]<cap&&(p.training<0||p.training===i)){
     p.training=p.training===i?-1:i;p.practice=0;
     z.msg=p.training===i?name+'在练习。出门冒险 8 秒 +1':name+'趴回软垫了。';
   }else if(what==='petFeed'&&z.home&&p.meal[i]<=0&&p.xp[i]<cap){
     const food=min(2,cap-p.xp[i]);grow(i,food);p.meal[i]=25;sfx('heal');z.msg=name+'吃完了鱼干。成长 +'+food+' · 出门 25 秒再喂';
   }else return;
   change();save();renderPanel();
 }
 function invitation(z){
   const f=family()[z.wild??z.bond];
   if(z.bond!==undefined)return '<div class="pet-foot"><strong class="pet-tip">'+(z.msg||'和'+f.name+'结缘了')+'</strong>'+
     '<div class="pet-actions">'+button('resume','回到岸上')+action('petWalk/'+z.bond,S.pets.active===z.bond?'独行':'带上它')+'</div></div>';
   const beats=[0,1,2,3].map(k=>'<i class="'+(z.count>k?'lit':'')+'"></i>').join('');
   return (z.failed||z.reply?'':'<button class="pet-glow" aria-label="点亮潮灯" tabindex="-1"></button>')+'<div class="pet-corner">'+f.name+'</div><div class="pet-foot"><div class="pet-beats">'+beats+'</div>'+
     '<span class="pet-tip" aria-live="polite">'+(z.failed?'再来，三短一长。':z.reply?'它也闪灯了！':
     z.count===3?'按住，灯条变绿再松手。':'轻点三下，第四下按住。')+'</span>'+
     (z.failed?action('petRetry','再试一次'):z.reply?'':'<button id="petFlash" class="cta">闪灯'+(touch?'':'　K')+'<i></i></button>')+'</div>';
 }
 function controls(z){
   const p=S.pets,k=z.sel,f=family()[k];
   if(k===undefined)return '<span class="pet-tip">'+(z.msg||(z.home?'点伙伴照料它，点空铺找新朋友。':'点潮灵，看看它在哪儿。'))+'</span>';
   if(p.xp[k]<0){
     return '<span class="pet-tip">'+(z.msg||f.name+' · '+f.habit)+'</span>'+
       ((k>>1)===S.stage?action('petGo/'+k,'去找'+f.name):button('map','海图 · '+seasons[k>>1].name));
   }
   const full=p.xp[k]===cap,busy=p.training===k;
   const status=busy?'训练中 · 再冒险 '+ceil(period-p.practice)+' 秒 +1':p.active===k?'同行 · 击败敌人 +1':'休息';
   const hint=busy?status:z.home?(full?'已满级':status):'每 '+pace(k)+' 秒助攻，伤害 '+attack(k)+' 点 · '+trait(k);
   return '<div class="pet-tip"><b>'+f.name+'　Lv.'+level(k)+(full?'':'　成长 '+p.xp[k]%4+'/4')+'</b>'+
     '<span aria-live="polite">'+(z.msg||hint)+'</span></div><div class="pet-actions">'+
     (busy?'':action('petWalk/'+k,p.active===k?(z.home?'留在家':'独行'):p.active<0?'带上它':'换它同行'))+
     (z.home&&!full?button('petFeed/'+k,p.meal[k]>0?'出门 '+ceil(p.meal[k])+' 秒':'喂鱼干 +'+min(2,cap-p.xp[k]),'minor',p.meal[k]>0)+
       (p.active===k?'':button('petTrain/'+k,busy?'停止训练':p.training>=0?'练习栏已满':'留家训练','minor',!busy&&p.training>=0)):'')+
     '</div>';
 }
 function view(){
   const p=S.pets,z=panelData,all=family(),n=p.xp.filter(v=>v>=0).length;
   if(typeof requestAnimationFrame==='function')queueMicrotask(()=>mount(z));
   const canvas='<canvas id="petScene" aria-hidden="true"></canvas>';
   if(z.wild!==undefined||z.bond!==undefined)return '<div class="pet-stage">'+canvas+invitation(z)+'</div>';
   let html='<div class="pet-stage '+(z.home?'at-home':'at-sea')+'">';
   if(z.home){
     html+=canvas;
     const target=(cmd,id,name)=>'<button class="pet-target" data-spot="'+id+'" data-cmd="'+cmd+'" aria-label="'+name+'"><span>'+name+'</span></button>';
     html+=target('petLamp','lamp','灯')+target('petMarks','marks','身高线')+target('petRack','rack','练习栏');
     html+=all.map((f,i)=>target('petPick/'+i,i,(p.xp[i]<0?'空铺 · ':'')+f.name)).join('');
   }
   html+='<div class="pet-corner">'+(z.home?button('resume','出门','pet-back'):'潮灵')+'<span class="total"> · '+n+'/6</span></div><div class="pet-foot">'+controls(z);
   if(!z.home){
     html+='<div class="pet-roster">'+all.map((f,i)=>button('petPick/'+i,
       '<canvas width="26" height="26" data-spirit="'+i+'"></canvas><span>'+f.name+'</span>',
       'pet-token'+(i===z.sel?' chosen':'')+(p.xp[i]<0?' wild':'')+(p.active===i?' aboard':'')+(p.training===i?' trainee':''))).join('')+'</div>';
     html+=S.stage===0?button('petGo/6','灯塔小屋','pet-return'):button('map','海图','pet-return');
   }
   return html+'</div></div>';
 }
 // A release is one beat. No timeout between beats or upper limit on the last hold.
 function beat(z,ms){
   if(z.failed||z.reply)return;
   if((ms>=hold)!==(z.count===3)){z.failed=true;sfx('warn')}
   else{tone(69+z.count*3,z.count===3?.45:.12);if(++z.count===4)z.reply=true}
   renderPanel();
 }
 function accept(z){
   if(panel!=='pets'||panelData!==z||!z.reply||S.pets.xp[z.wild]!==-1)return;
   const i=z.wild;
   S.pets.xp[i]=0;
   objects=objects.filter(o=>o.type!=='pet'||o.i!==i);
   tipKey='';change();save();sfx('light');
   openPanel('pets',{sel:i,bond:i});
 }
 function mount(z){
   if(panel!=='pets'||panelData!==z)return;
   document.querySelectorAll('[data-spirit]').forEach(c=>spirit(c.getContext('2d'),+c.dataset.spirit,13,23,0,false));
   const canvas=$('petScene');if(!canvas)return;
   const ctx=canvas.getContext('2d'),start=performance.now(),b=$('petFlash');
   const live=()=>panel==='pets'&&panelData===z&&canvas.isConnected;
   if(b){
     let input=null,at;
     const press=id=>{
       if(input!==null)return;
       input=id;at=performance.now();b.classList.add('held');tone(61,.09);
     };
     const release=id=>{
       if(!live()||id!==input)return;
       input=null;beat(z,performance.now()-at);
     };
     const cancel=()=>{input=null;b.classList.remove('held')};
     // Suppress the synthetic tap that would otherwise land on the replacement panel.
     b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
     b.onpointerdown=e=>{if(e.button===0){b.setPointerCapture(e.pointerId);press(e.pointerId)}};
     b.onpointerup=e=>release(e.pointerId);b.onpointercancel=cancel;b.oncontextmenu=e=>e.preventDefault();
     const key=e=>{
       if(!live()||e.ctrlKey||e.metaKey||e.altKey||!(e.code==='KeyK'||e.target===b&&['Space','Enter'].includes(e.code)))return;
       e.preventDefault();
       if(e.type==='keyup')release(e.code);else if(!e.repeat)press(e.code);
     };
     const a=new AbortController();
     for(const type of ['keydown','keyup'])window.addEventListener(type,key,{signal:a.signal});
     window.addEventListener('blur',cancel,{signal:a.signal});
     const watcher=new MutationObserver(()=>{if(!live()){watcher.disconnect();a.abort()}});
     watcher.observe($('panel'),{childList:true});
   }
   if(b){
     const glass=canvas.parentElement.querySelector('.pet-glow');
     glass.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
     glass.onpointerdown=b.onpointerdown;
     glass.onpointercancel=b.onpointercancel;glass.oncontextmenu=b.oncontextmenu;
   }
   let W,H,spots;
   function layout(){
     const w=canvas.clientWidth,h=canvas.clientHeight,scale=max(.1,min(w/190,h/190));
     W=canvas.width=round(w/scale);H=canvas.height=round(h/scale);
     if(!z.home)return;
     const tall=H>W*1.15;
     spots={
       lamp:[W*.12,H*.19],marks:[W*.69,H*.27],rack:[W*(tall?.75:.865),H*(tall?.745:.571)]
     };
     for(let i=0;i<6;i++)spots[i]=[W*((tall?.18:.19)+(i%3)*(tall?.32:.242)),H*(i<3?.49:.66)];
     for(const el of canvas.parentElement.querySelectorAll('[data-spot]')){
       const id=el.dataset.spot,[x,y]=spots[id];
       const l=id==='rack'?48:id==='marks'?16:id==='lamp'?18:40;
       el.style.cssText='left:'+x/W*100+'%;top:'+y/H*100+'%;width:'+l/W*100+'%;height:'+min(32,H*.16)/H*100+'%';
     }
   }
   let width=0,height=0;
   function frame(now){
     if(!live())return;
     if(width!==canvas.clientWidth||height!==canvas.clientHeight){
       width=canvas.clientWidth;height=canvas.clientHeight;
       if(width&&height)layout();
     }
     const sec=(now-start)/1000;
     if(W&&H){
       if(z.home)room(ctx,sec,W,H,spots,z);else encounter(ctx,z,sec,!!b?.classList.contains('held'),W,H);
     }
     if(z.reply&&sec>1.62)accept(z);else requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
 }
 // Original pixel masks, from dorsal tufts down to paws. Shared by the field and the cabin.
 const ink='#242340',ivory='#fff4cd';
 const colors=[
   ['#246397','#2ab6cb','#99f9ea','#ff986a'],
   ['#68548d','#a796da','#f4eaff','#ffb585'],
   ['#963867','#f36486','#ffc591','#5ce3ca'],
   ['#863f3d','#ce6c37','#ffcb65','#83cd58'],
   ['#126374','#27b294','#d1ff7a','#ffb73d'],
   ['#4a4488','#7865bf','#b9bdff','#ff97c6']
 ];
 const masks=[
 ['.....####.....','...##cccb##...','..#cwwbbbbc#..','..#cwbbbbbb#..','..#cbbbbbbb#..','...#bbbbbc#...','...##cccc##...','.##cccccccc##.','#bbcccwwcccbb#','#acwc#ww#wcca#','.abbc#ww#cbb#.','..#bddwwddb#..','.#b#bccccb#b#.','..#b#aaaa#b#..','...#..##..#...'],
 ['...######.......','..#ccccbb##.....','.#cwbbccaba#....','#cwbaabccba#..#.','#cba#cbccba###c#','#cbaccbccccccwc#','#acbbbcwwwwwwc#.', '.#accw#w#ww#wc#.', '..#acw#w#ww#wc#.', '...#cddwwwwdd#..','....##wwwwww#...','....#cc#aaa#c#..','.....##.....#...'],
 ['............##....','......#....#dc#...','.....#c####bd#....','.#..#cbbbbbbc##...', '#c##bbbccccccbc#..','#bccbcwwwwwwccb#..','.#bbcww#ww#wccd#..','..#abww#ww#wwdd#..','...#abcccccccb#...','....#abbbbbb#.....','...#dc#abb#cd#....','....##.###.##.....'],
 ['.......##....','..####.d#....','.#dddd#d#....','..##ddd#.....','....###......','...#bcc#.....','..#bcccc#....','.#ccccccb#...','#bbbbbbbba#..','#aaacccaaa#..','.#bcwccwcb#..','.#bc#cc#cb#..','#bbc#cc#cbb#.','#baaccccaab#.','.#abaabaab#..','..##a##a##...'],
 ['...##......##...','..#dc#....#cd#..','..#bc#....#cb#..','...#bb####bb#...','..#bbbbbbbbbb#..','.#abccbbbbccba#.','#abbw#cccc#wbb#.', '.#bb##cccc##bb#.', '..#bbccwwccbb#..','..#abccwwccba#..','.#abccwwwwccba#.','..#abcwwwwcba#..','...#abccccba#...','...#ab####ba#...','....##....##....'],
 ['.......####.......','.....##cccc##.....','....#cbbbbbcc#....','...#cbbaaaabbc#...','..#cbbaaccabbb#...','..#cbaacwbabac#...','..#abbaccbaacc#...','...#bbbbbaaccc##..','..#dcccccccccccd#.','.#dccwwwwwwwwccd#.', '#bbcw##wwww##wcb#.', '.##cddwwwwwwddc#..','...#bbccccccbb#...','....##########....']
 ];
 function brush(c){return(col,x,y,w=1,h=1)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}}
 function glint(b,x,y,col,r=2){
   b(col,x-r,y,r*2+1,1);b(col,x,y-r,1,r*2+1);b('#fff',x,y);
 }
 function aura(c,x,y,r,color){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color+'88');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function spirit(c,i,x,y,time,fighting,flip=false){
   const b=brush(c),palette=colors[i],rows=masks[i],bob=sin(time*(3+i*.42)+i);
   const col={'#':ink,w:ivory,a:palette[0],b:palette[1],c:palette[2],d:palette[3]};
   c.save();c.translate(round(x),round(y));if(flip)c.scale(-1,1);
   b('#14193355',-7,-1,14,2);b('#14193333',-5,-2,10,4);
   const jump=i===3?max(0,bob*3):i===2?4+bob*2:1+bob;
   c.translate(fighting?2:0,-round(jump+(fighting?3:0)));
   if(i===4||fighting)aura(c,0,-6,15,palette[2]);
   if(i===2)for(let j=0;j<16;j++){
     const yy=-6+sin(j*.44+time*5)*3;
     b(col.a,-j-5,yy,2,4);b(j%5?col.b:col.c,-j-5,yy,2,2);
   }
   if(i===5)for(const side of [-1,1]){
     b(col.a,side*8-2,-6-bob*2,5,4);b(col.d,side*8-1,-6-bob*2,3,2);
   }
   for(let j=0;j<rows.length;j++){
     const row=rows[j],offset=(i===3&&j<5||i===4&&j<3||i===0&&j<6)?round(bob):0;
     for(let k=0;k<row.length;k++)if(col[row[k]])b(col[row[k]],k-floor(row.length/2)+offset,j-rows.length);
   }
   if(i===0||i===1||i===4)glint(b,-4,-rows.length+2,col.w,1);
   if(fighting){
     glint(b,10,-9,col.c,3);
     if(i===0)for(let j=0;j<3;j++){b(col.c,10+j*3,-16-j*2,3,3);b(col.b,11+j*3,-15-j*2)}
     if(i===1)for(let j=0;j<6;j++)b(col.c,round(cos(time*8+j)*11),round(sin(time*8+j)*9)-7,2,2);
     if(i===2)for(let j=0;j<3;j++)b(col.d,-12+j*2,-11+j*3,7-j*2,1);
     if(i===3){b(col.d,5,-17,6,2);b(col.d,8,-19,6,2)}
     if(i===4)glint(b,-1,-5,ivory,4);
     if(i===5)for(let j=0;j<5;j++)b(col.d,5+j,-16+j*3,2,2);
   }
   c.restore();
 }
 function cottage(c,x,y,time){
   const b=brush(c),wood='#864938',red='#ce5140',sun='#ffc267',tile='#327583';
   c.save();c.translate(x,y);
   b('#21283b55',-37,-8,76,10);
   // White signal tower with a coral band, brass gallery and revolving beacon.
   b(ink,-31,-49,17,46);b('#f5dab1',-29,-48,13,43);b('#be886b',-20,-47,5,43);
   b(red,-29,-37,13,7);b(ink,-33,-51,21,4);b('#ecac57',-32,-50,19,1);
   b(ink,-30,-62,15,11);b(sun,-28,-60,11,8);b(ivory,-27,-59,7,6);
   b(wood,-24,-61,2,10);b(ink,-33,-63,21,3);
   for(let j=0;j<5;j++)b(j===4?ink:red,-31+j*2,-64-j,17-j*4,1);
   b(ink,-23,-72,1,5);b(sun,-24,-72,3,2);
   aura(c,-23,-56,18+sin(time*3)*3,'#ffef90');
   // Masonry, stepped awning, wash of light on the stoop.
   b(ink,-21,-26,53,24);b('#f9d88b',-19,-25,49,20);
   for(let j=0;j<5;j++)b('#df9e5c',-19,-23+j*4,49,1);
   b(wood,-18,-24,2,19);b(wood,28,-24,2,19);
   b('#ffe6a2',-18,-14,3);b('#ffe6a2',-18,-10,2);b('#ffe6a2',-16,-9,2);
   b(ink,-9,-20,15,16);b(wood,-7,-19,11,14);b(sun,-5,-17,7,6);b(ink,-2,-17,1,6);b(sun,1,-9,1,2);
   for(let j=0;j<3;j++){b(ink,-10-j,-5+j*2,17+2*j,2);b('#eaa85c',-9-j,-5+j*2,15+2*j,1)}
   b(ink,10,-19,15,12);b(sun,12,-17,11,8);b(ivory,13,-17,9,5);b(wood,17,-17,1,9);b(wood,12,-14,11);
   b(wood,8,-8,19,2);aura(c,17,-14,12,'#ffad47');
   b(ink,18,-45,8,13);b(wood,19,-44,6,12);b(ink,17,-46,10,3);
   for(let j=0;j<3;j++)b('#fff5db88',20+sin(time*3+j)*3,-47-(time*7+j*5)%15,3+j,2+j);
   for(let j=0;j<6;j++){
     const l=-12-j*3,w=35+j*6;
     b(ink,l-2,-43+j*3,w+4,5);b(tile,l,-43+j*3,w,3);b('#71cdb0',l,-43+j*3,w,1);
     for(let k=2+j%2*3;k<w;k+=7)b('#20516c',l+k,-43+j*3,1,3);
   }
   b(wood,-28,-24,67,2);b(sun,-27,-24,65);
   for(const a of [-28,31]){
     b(wood,a,-7,8,5);for(let j=0;j<6;j++)b(j%2?'#267861':'#76b34d',a-2+j*2,-10-j%3,3,5);
     b('#ff9476',a+2,-12,3,2);b(ivory,a+6,-10,2,2);
   }
   b(ink,-14,-24,1,6);b(red,-17,-18,7,7);b(sun,-16,-17,5,5);aura(c,-14,-15,12,'#ffb73b');
   c.restore();
 }
 function draw(c){
   const b=brush(c);
   for(const o of objects)if(o.type==='pet'){
     const {x,y,i}=o;
     c.save();
     if(i===home){
       if(abs(hero.x-x)<48&&hero.y<=y+12&&hero.y>y-75)c.globalAlpha=.32;
       cottage(c,x,y,t);
     }else{
       if(len(hero,o)<15)c.globalAlpha=.54;
       // Each field sign echoes one entry in the journal.
       if(i===0)for(let a=0;a<=16;a+=4){b('#725344',x-17+a,y-6,1,12);b('#fff6cd',x-17,y-6+a*.75,17)}
       if(i===1)for(let a=0;a<18;a++)b('#fff7ff',x+cos(a*.35)*12,y+sin(a*.35)*6,2,1);
       if(i===3)for(let a=0;a<4;a++){b('#753832',x+7+a*2,y-a%2,4,3);b('#fbb144',x+8+a*2,y-2-a%2,2,2)}
       if(i===4)for(let a=0;a<5;a++)b('#dcffa2',x-18+a*3,y-4+a%2*3,2,3);
       if(i===5)for(let a=0;a<11;a++)b('#ffa9ca',x+7+a,y-6+sin(a)*2,2,6);
       aura(c,x,y-11,18,colors[i][2]);spirit(c,i,x,y,t,false);
       glint(b,x,y-25+sin(t*4)*2,'#fff3a3',3);
     }
     c.restore();
   }
   const i=S.pets.active;
   if(i<0)return;
   const active=beam&&beam.life>0;
   if(active)for(let k=0;k<=12;k++){
     const v=k/12;b(colors[i][2],buddy.x+(beam.x-buddy.x)*v,buddy.y-8+(beam.y-buddy.y+8)*v+sin(v*PI)*(i-3),2,2);
   }
   spirit(c,i,buddy.x,buddy.y,t,active,(active?beam.x:hero.x)<buddy.x);
 }
 function disk(b,color,x,y,r){
   for(let k=-r;k<=r;k++){
     const d=round(Math.sqrt(r*r-k*k));b(color,x-d,y+k,2*d+1);
   }
 }
 function sea(c,w,h,time,day){
   const b=brush(c),line=floor(h*.59),sx=floor(w*.51),sy=floor(h*.33),r=max(4,round(h*.095));
   const sky=day?['#4999aa','#7cd6d1','#ffebae','#ffb778']:['#141a3e','#384476','#925e89','#ffae83'];
   const water=day?['#287484','#69d2bc','#c0f7cc']:['#152d52','#385f83','#7cacc2'];
   for(let i=0;i<line;i++){
     const pct=i/line*3,a=floor(pct),rgb=col=>parseInt(col.slice(1),16);
     const mix=[16,8,0].map(k=>round(((rgb(sky[a])>>k)&255)*(1-pct+a)+((rgb(sky[a+1])>>k)&255)*(pct-a)));
     b('rgb('+mix.join(',')+')',0,i,w);
   }
   for(let j=0;j<w*.38;j++){
     const x=j*83%w,y=round(j*j*11.23)%floor(line*.86);
     if(!day&&j%11===0)glint(b,x,y,'#ffd4ac',1);else b(day?'#fffbe1':'#fff9dc95',x,y);
   }
   for(let k=0;k<w/22;k++){
     const x=(k*73+time*1.7)%(w+40)-20,y=round((k*15.5%line)*.76);
     b('#ffdbc15a',x,y,16+k%13,2);b('#ffdeb951',x+8,y-2,10,2);b('#ffdfb97a',x-2,y+2,13);
   }
   aura(c,sx,sy,r*3,'#ffd781');disk(b,'#ffcb86',sx,sy,r+1);disk(b,'#fff7c4',sx,sy,r);
   for(let x=0;x<w;x+=2){
     const d=abs(x/w-.5);
     const h1=round((d*line*.43)*(1.2+.24*sin(x/7)+.25*cos(x/12)));
     b(day?'#669d84':'#6a547b',x,line-h1,2,h1);
     const h2=round(d*line*.32*(1+sin(x/11+.8)*.35+sin(x*2)*.07));
     b(day?'#337667':'#293460',x,line-h2,2,h2);
   }
   b(water[0],0,line,w,h-line);
   for(let j=0;j<w*h/120;j++){
     const x=(j*53.713+time*(1+j%5))%w,y=line+(j*37.561)%(h-line);
     b(water[j%6===0?2:1],x,y,1+j%10);
   }
   for(let y=line;y<h;y+=2){
     const l=(.3+abs(sin(y*2.39+time*1.5)))*(r+(y-line)*.22);
     b(y%4===0?'#ffae79a8':'#ffe6a488',sx-l/2+sin(time*2+y)*r*.34,y,l*.73);
   }
 }
 function encounter(c,z,time,on,w,h){
   const b=brush(c),done=z.bond!==undefined,i=z.wild??z.bond;
   const u=done?1:z.reply?clamp((time-.87)/.65,0,1):0;
   const floorY=round(h*.61),lx=round(w*.27),x=round(w*.73+(lx+26-w*.73)*u);
   sea(c,w,h,performance.now()/1000,false);
   // Brass signal tower silhouetted against the distant shore.
   const tx=round(w*.82),ty=round(h*.53);
   b('#202444',tx-5,ty-27,11,29);b('#30325c',tx-4,ty-28,7,27);
   b(ink,tx-8,ty-27,17,3);b(ink,tx-6,ty-34,13,7);b('#ffd28c',tx-4,ty-33,9,5);
   b(ink,tx,ty-42,1,14);for(let k=0;k<4;k++)b(ink,tx-7+2*k,ty-35-k,15-4*k);
   aura(c,tx,ty-30,14,'#ffcc64');
   // Moored timber with rope posts.
   for(let side=0;side<2;side++){
     const edge=side?round(w*.6):0,len=round(w*.4)+1;
     for(let j=0;j<len;j+=12){
       b('#251f39',edge+j,floorY,12,15);b('#75424a',edge+j,floorY,11,6);
       b('#f7a166',edge+j,floorY,11,1);b('#a5604e',edge+j,floorY+2,10,1);
       b('#412d46',edge+j,floorY+7,11,5);
     }
     for(let j=0;j<3;j++){
       const px=edge+round(len*(.12+j*.35));
       b('#181d38',px-4,floorY+8,9,h*.4);b('#412846',px-3,floorY+9,3,h*.4);
       for(let a=0;a<3;a++)b('#a46e60',px-4,floorY+11+a*2,9);
     }
     const post=round(w*(side?.91:.09));
     b(ink,post-5,floorY-23,11,25);b('#7d4b51',post-3,floorY-22,7,24);
     b('#d58356',post-3,floorY-22,2,24);b('#ffd382',post-5,floorY-23,11,2);
     for(let k=0;k<3;k++)b('#c39369',post-6,floorY-16+k*2,13);
     for(let k=0;k<w*.12;k++)b('#d59662',post+(side?1:-1)*k,floorY-14+sin(k/w*16)*5,1,2);
   }
   const lit=on||done||u>.92,flash=z.reply&&(time>.65||time%.22<.13);
   c.save();c.translate(lx,floorY);
   b(ink,-8,-44,16,15);b('#dd955e',-6,-42,12,11);b('#72454d',-4,-40,8,10);
   b(ink,-12,-35,24,35);b('#ac5c46',-10,-34,20,32);b(lit?'#fffea6':'#fd893b',-9,-29,18,22);
   b(lit?'#fffede':'#ffd361',-6,-26,12,16);b('#ffcb6c',-14,-33,28,3);b('#ffb755',-13,-6,26,2);
   for(let j=0;j<4;j++)b('#704555',-13+j*2,-34-j,26-j*4);
   aura(c,0,-18,lit?54:25,'#ffb832');if(lit)glint(b,0,-18,'#ffffde',10);
   c.restore();
   c.save();c.translate(x,round(floorY-sin(u*PI)*22));c.scale(2,2);
   if(flash||done)aura(c,0,-10,23,'#89ffef');
   spirit(c,i,0,0,performance.now()/1000,false,true);c.restore();
   if(flash)glint(b,x-15,floorY-43,'#acffeb',time<.65?4:8);
   if(done)for(let j=0;j<18;j++)glint(b,x+sin(j*41)*31,floorY-(time*16+j*13)%58,'#ffdd8a',j%3);
   for(let j=0;j<28;j++)b('#ffde8e',w*(.5+.45*sin(j*52+time*.03)),floorY-abs(sin(time*.3+j*6))*40,1+j%2,1+j%2);
 }
 function room(c,time,w,h,spots,z){
   const b=brush(c),p=S.pets,wall=round(h*.39),wood='#653039',dark='#361e30',gold='#f1ae60';
   const [mx,my]=spots.marks.map(round),[lx,ly]=spots.lamp.map(round),[rx,ry]=spots.rack.map(round);
   const tick=performance.now()/1000;
   // Cypress boards staggered on the floor. Gaps and nail pairs mark the perspective.
   b('#4f2b32',0,0,w,h);
   for(let y=0;y<wall;y+=7)for(let x=-round(y%3*21);x<w;x+=76){
     b(y%2?'#99513d':'#904535',x,y,75,6);b('#b06545',x,y,75);
     b('#713939',x+6,y+4,12+(x+y+78)%14);b('#c27b4b',x+4,y+2,4);
   }
   for(let j=0,y=wall;y<h;j++,y+=9)for(let x=-j%3*18;x<w;x+=58){
     b(['#b06244','#ad5942','#bb6c4c'][(j*2+floor((x+58)/58))%3],x,y,57,8);
     b('#dc8754',x,y,57);b('#96503d',x+6,y+4,15+j%11);b('#d7794d',x+15,y+5,10);
     for(const a of [2,54]){b('#754034',x+a,y+2);b('#754034',x+a,y+6)}
   }
   b('#572637',0,wall-6,w,7);b('#db8646',0,wall-6,w,2);
   for(const a of [0,round(w*.19),round(w*.54),mx-6,w-11]){
     b(dark,a,0,11,wall);b('#73372e',a+1,0,9,wall-2);b('#aa5c36',a+2,0,2,wall-2);
     b('#492636',a-1,wall-7,13,8);b('#a26238',a,wall-7,11,2);
   }
   // The old ticket window looks out over the bay.
   const x0=round(w*.23),ww=round(w*.28),y0=round(wall*.18),wh=round(wall*.66);
   b(dark,x0-5,y0-5,ww+10,wh+10);b(gold,x0-3,y0-3,ww+6,wh+6);
   c.save();c.translate(x0,y0);c.beginPath();c.rect(0,0,ww,wh);c.clip();sea(c,ww,wh,tick,!z.dim);c.restore();
   for(const x of [x0+ww*.33,x0+ww*.67]){b(dark,x,y0,3,wh);b('#945141',x,y0,1,wh)}
   b(dark,x0,y0+.45*wh,ww,2);b('#58302c',x0-7,y0+wh+1,ww+14,5);b('#ffc477',x0-7,y0+wh+1,ww+14,2);
   for(let j=0;j<wh;j++){
     const l=round(4+abs(j/wh-.7)*ww*.19);
     for(const x of [x0-4,x0+ww+4-l]){
       b('#7b2c3e',x,y0+j,l);b('#cd4e43',x+1,y0+j,l-2);b('#ff8960',x+2,y0+j);
       if(j%12<2)b('#e2754f',x,y0+j,l);
     }
   }
   for(const x of [x0-6,x0+ww-1])b('#e9a641',x,y0+wh*.7,8,3);
   // Door, small satchel, a pair of pencil marks left by the family.
   const door=round(.44*wall);
   b(dark,mx+5,wall-door-8,w*.22,door+8);
   for(let j=0;j<6;j++){
     const dx=mx+7+j*w*.034;
     b('#9b5036',dx,wall-door-6,w*.034-1,door+4);b('#b16640',dx,wall-door-6,1,door+4);
   }
   b(wood,mx+6,wall-9,w*.206,4);b(wood,mx+6,wall-door-2,w*.206,3);
   b(ink,mx+10,wall-17,5,5);b(gold,mx+10,wall-17,4,3);
   for(const side of [-1,1])for(let j=0;j<4;j++){
     const y=my+side*6+j*2;b('#60302b',mx-5,y,5,2);b('#da9453',mx-5,y,3);
   }
   b('#fff1b7',mx-6,my-5,11,2);b('#fff1b7',mx-6,my+5,7,2);b('#fff1b7',mx+1,my+6,3,2);b('#fff1b7',mx+4,my+5,2,2);
   const bag=round(mx+w*.144);
   b(dark,bag-7,wall-29,15,20);b('#a85333',bag-5,wall-27,11,17);b('#e89d48',bag-4,wall-26,9,13);
   b(dark,bag-10,wall-21,21,14);b('#247375',bag-9,wall-20,19,12);b('#54af9b',bag-9,wall-20,19,6);b('#ffd589',bag-2,wall-16,5,4);
   // Six pigeonholes and a stack of letters.
   const boxes=round(w*.08),cx=round(w*.575),cy=wall-25;
   b(dark,cx-2,cy-2,boxes+4,24);
   for(let j=0;j<6;j++){
     const x=cx+(j%2)*boxes*.5,y=cy+floor(j/2)*7;
     b('#ce7a45',x,y,boxes*.5-1,6);b('#552836',x+1,y+1,boxes*.5-3,4);
     if(j!==3)b(ivory,x+2,y+3,boxes*.5-5,2);
   }
   b('#f5bd6f',cx-3,cy-3,boxes+6,2);
   // Ceiling beams, copper lantern, drying herbs and coils of rope.
   for(let k=0;k<2;k++){
     const bx=k?w-1:0,dir=k?-1:1;
     for(let j=0;j<wall*.52;j++)b(wood,bx+dir*j,wall*.52-j,4,8);
   }
   b(dark,0,0,w,9);b('#713232',0,2,w,5);b('#b05f34',0,6,w,1);
   for(let j=0;j<w;j+=22){b('#d4814d',j+2,3,2,2);b('#4c272d',j+1,5,3,1)}
   b(dark,lx-1,0,3,ly);b(dark,lx-8,ly-10,17,22);b('#d37e3f',lx-7,ly-9,15,20);
   b(z.dim?'#d2633c':'#fff197',lx-6,ly-7,13,15);b('#fffcdf',lx-3,ly-6,6,12);
   for(const d of [-10,8])b('#6a3235',lx-10,ly+d,21,3);
   for(const x of [round(.054*w),round(.947*w),round(.59*w)]){
     const len=round(wall*.20);
     b('#4a3834',x,7,1,len);
     for(let k=0;k<9;k++){b(k%2?'#376b4c':'#538550',x+sin(k*4)*5,len+k*1.5,5,5);b('#99bb58',x+sin(k*4)*5,len+k*1.5,3)}
   }
   // Woven indigo rug and stitched cushions.
   const rugX=w*.065,rugY=h*.414,rugW=w*(h>w*1.15?.87:.695),rugH=h*.315;
   b('#73353a',rugX-2,rugY,rugW+4,rugH+2);
   for(let x=rugX;x<rugX+rugW;x+=4)b('#efb071',x,rugY-2,2,rugH+4);
   for(const [j,col] of [[0,'#29384b'],[2,'#5d9d91'],[4,'#f0bd7c'],[5,'#246067'],[7,'#327676']])b(col,rugX+j,rugY+j,rugW-j*2,rugH-j*2);
   for(let j=0;j<rugW-20;j+=7){
     b('#448782',rugX+9+j,rugY+7,3,rugH-14);
     for(const y of [rugY+3,rugY+rugH-4])glint(b,rugX+9+j,y,'#ffcd83',1);
   }
   if(!z.dim)for(let y=0;y<h*.44;y++)b('#ffcb6734',x0-y*.55,wall+y,ww);
   for(let i=0;i<6;i++){
     const [x,y]=spots[i];
     b('#172e3c88',x-20,y+2,40,9);b('#4e2d37',x-19,y-4,38,13);b('#af483b',x-18,y-3,36,11);
     b('#702f37',x-16,y-7,32,15);b('#eb8156',x-15,y-6,30,12);
     b('#ffc073',x-14,y-5,28,2);b('#cf6245',x-12,y+2,24,3);
     for(let k=-13;k<15;k+=4)b('#ffbd77',x+k,y+5,2);
     if(p.xp[i]>=0&&p.training!==i){
       c.save();c.translate(round(x),round(y+3));if(h>260)c.scale(2,2);
       spirit(c,i,0,0,tick+i,false,i%2===1);c.restore();
       if(p.active===i)glint(b,x+10,y-13,'#ffdc69',3);
     }else if(p.xp[i]<0){
       b('#ffd394',x-2,y-1,5,3);for(const dx of [-4,-1,2])b('#ffd394',x+dx,y-4+abs(dx)*.35,2,2);
     }
   }
   b(dark,rx-22,ry-8,44,21);b('#73775c',rx-21,ry-7,42,19);b('#5b4040',rx-18,ry-5,36,15);
   for(const x of [rx-18,rx+15]){b(dark,x-1,ry-13,6,23);b('#f1a957',x,ry-13,4,22);b('#fff19d',x-1,ry-14,6,3)}
   b(dark,rx-16,ry-7,33,6);b('#d7843e',rx-16,ry-6,33,4);b('#ffdc87',rx-16,ry-6,33);
   if(p.training>=0){
     const s=sin(tick*3);
     c.save();c.translate(round(rx+10*s),round(ry+7-abs(cos(tick*3))*16));
     if(h>260)c.scale(1.5,1.5);
     spirit(c,p.training,0,0,tick,abs(s)<.35,cos(tick*3)<0);c.restore();
   }
   const bowlX=h>w*1.15?w*.23:rx,bowlY=h*.756;
   b(dark,bowlX-13,bowlY,26,7);b('#ebe3c4',bowlX-12,bowlY-2,24,7);
   b('#408794',bowlX-11,bowlY-2,22,4);b('#87e3df',bowlX-10,bowlY-2,20,2);
   glint(b,bowlX+5*sin(tick*3),bowlY-1,ivory,2);
   // Foreground baskets of wildflowers.
   for(const x of [10,w-12]){
     const y=h-7;
     b(dark,x-14,y-15,28,20);b('#903d34',x-13,y-14,26,17);
     for(let k=0;k<4;k++)b('#c16a3f',x-13,y-13+k*4,26);
     for(let j=0;j<26;j++){
       const px=x+sin(j*1.36)*15,py=y-14-(j*31)%22;
       b(j%2?'#36534b':'#46754e',px,py,6,7);b('#799245',px,py,5,2);
       if(j%4===0){b(j%8?'#f19171':'#ffce75',px,py-2,5,5);b(ivory,px+1,py,2)}
     }
   }
   if(z.dim)b('#16194269',0,0,w,h);
   aura(c,lx,ly,z.dim?20:43+sin(tick*3),'#ffb743');
   for(let j=0;j<28;j++)b('#ffeb9866',x0+sin(tick*.36+j*51)*ww,wall*.32+(j*17+tick*2)%(h*.51),1,1);
   if(z.sel!==undefined){
     const [x,y]=spots[p.training===z.sel?'rack':z.sel];
     for(let a=0;a<4;a++)b('#fff2a3',x-4+a,y-21+a+sin(tick*4),8-2*a);
   }
 }
 return {fresh,valid,enter,interact,pulse,step,kill,draw,view,command,links};
})();

