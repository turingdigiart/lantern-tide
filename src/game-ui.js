/* HUD buttons, inventory and journal. Dialogues pause game time, never the save. */
let toastTimer=0,tipKey='',interacted=false,lastQuest='',lastNear='',lastBoss='',unseenItem=false;
const caption=(id,text)=>{const v=$(id);if(v.textContent!==String(text))v.textContent=text};
const scaleX=(id,n)=>{const v=$(id),k='scaleX('+clamp(n,0,1).toFixed(4)+')';if(v.style.transform!==k)v.style.transform=k};
function toast(text,key='star',variant=0){
 const b=$('toast');clearTimeout(toastTimer);b.innerHTML=icon(key,variant);
 b.appendChild(document.createTextNode(text));hydrate(b);b.hidden=false;
 toastTimer=setTimeout(()=>{b.hidden=true},2300);
}
function clearToast(){clearTimeout(toastTimer);$('toast').hidden=true}
function updateHint(){
 const o=near(),fighting=combat>0;
 focus=o;
 const hinted=route&&route.obj.type;
 const key=(S.elapsed<9)+'/'+(S.elapsed<24)+'/'+(!o?'-':o.type+(o.i??'')+o.active)+'/'+fighting+'/'+touch+'/'+interacted+'/'+S.stage+'/'+zone.lights+'/'+zone.found+'/'+zone.revealed+'/'+zone.gift+'/'+options.guide+'/'+Boolean(hinted)+'/'+S.opened+'/'+zone.boss;
 if(key===tipKey)return;
 tipKey=key;
 const hint=$('hint'),nearby=$('near');
 let hintText='',button='',cmd='help';
 const keycode=k=>touch?'':'<kbd>'+k+'</kbd>';
 if(o){
   const label={
     npc:zone.found===7&&!zone.gift?'交还失物':'找阿栗补给',
     chest:'打开宝箱',
     light:'点亮潮灯',
     hidden:o.active?'拾取失物':'照出失物',
     gate:zone.boss?(S.stage<2?'登船启航':Story.labels.post):'查看航门'
   }[o.type]||o.label;
   const isLamp=o.type==='light'||(o.type==='hidden'&&!o.active);
   button=(touch?icon(isLamp?'lantern':o.type==='npc'?'shop':o.type==='chest'?'chest':'star'):keycode(isLamp?'K':'E'))+label;
 }else if(options.guide&&!fighting&&!hinted){
   if(!interacted&&!S.opened&&sailing()&&S.elapsed<9)hintText=touch?'摇杆移动 · 放灯点亮潮灯':keycode('WASD')+' 移动 · 点击地面寻路 '+keycode('K')+' 放灯';
   else if(!sailing()&&S.elapsed<9){hintText='海图 · 去浅滩';cmd='map'}
   else if(sailing()&&S.stage===0&&zone.lights===0&&S.elapsed<24)hintText=(touch?'靠近潮灯，点「放灯」':'靠近潮灯，按 '+keycode('K')+' 点亮');
   else if(sailing()&&zone.found===7&&!zone.gift){hintText='找阿栗交还失物 '+icon('compass');cmd='shopPath'}
   else if(zone.revealed&~zone.found){hintText=touch?'失物现形了 · 点这里拾取':'失物已现形 · 靠近按 '+keycode('E')+' 拾取';cmd='toRelic'}
   else if(!zone.found&&sailing()&&S.stage===0&&!zone.boss&&S.elapsed<24){
     hintText=touch?'看见星光就放灯 · 三件换饰物':keycode('K')+' 照亮星光 '+keycode('E')+' 拾取 · 三件换饰物';cmd='book';
   }
 }
 hint.hidden=!hintText;hint.dataset.cmd=cmd;hint.innerHTML=hintText;hydrate(hint);
 nearby.hidden=!button;nearby.innerHTML=button;hydrate(nearby);
}
function syncHud(){
 if(hudDirty){
   caption('saveWarn',saveLock?'存档有冲突 · 请备份':'无法保存 · 请备份');
   scaleX('hp',S.hp/stats.maxHp);caption('hpTxt',S.hp+' / '+stats.maxHp);
   caption('lv','Lv. '+S.lv);caption('shield',S.shield?'盾 '+S.shield:'');
   caption('xpTxt',S.lv<MAXLV?S.xp+'/'+expCost(S.lv):'MAX');
   scaleX('xp',S.lv<MAXLV?S.xp/expCost(S.lv):1);
   caption('coinTxt',S.coins);caption('potCount',S.potions);
   caption('stage',isle.name);
   $('newGear').hidden=!unseenItem;
   $('saveWarn').hidden=!saveLock&&sessionLocal;
   setIcon($('face').firstElementChild,'portrait',S.skin);setIcon($('swordIcon'),'sword',hero.weapon);
   setIcon($('audioBtn').firstElementChild,options.mute?'mute':'sound');
   const goal=getObjective();caption('objective',goal.text);caption('progress',goal.progress);setIcon($('questIcon'),goal.icon);
   hudDirty=false;
 }
 const cd=(v,show=true)=>v>.04&&show?v>=1?ceil(v):v.toFixed(1):'';
 caption('potCool',cd(hero.potCD));caption('dashCool',cd(hero.dashCD));
 caption('lampCool',cd(hero.lampCD));caption('atkCool',hero.attackCD>.07?' ':'');
 const show=boss?.alert&&boss.ai!=='return'&&len(hero,boss)<170;
 $('bossRail').hidden=!show;$('heading').classList.toggle('fighting',!!show);
 if(show){
   const txt='<span>'+isle.boss+(boss.phase===2?' · 怒潮':'')+'</span><span class="mono">'+boss.hp+' / '+boss.maxHp+'</span>';
   if(lastBoss!==txt){$('bossTag').innerHTML=txt;lastBoss=txt}
   scaleX('bossHp',boss.hp/boss.maxHp);
 }
 syncMinimap();
}
function openPanel(name,data={}){
 if(name==='cottage'){homecoming();return}
 clearPad();clearToast();panel=name;panelData=data;
 $('shade').hidden=false;$('hud').inert=true;renderPanel();save();
}
function closePanel(){
 clearPad();panel='';panelData={};
 $('shade').hidden=true;$('hud').inert=false;$('panel').innerHTML='';
 $('game').focus({preventScroll:true});tipKey='';updateHint();hudDirty=true;
}
function dismiss(){
 if(panel==='story'){advance(true);return}
 if(panel==='death'||panel==='level'||panel==='choice')return;
 if(['help','reset','import'].includes(panel)&&panelData.back){openPanel(panelData.back);return}
 if(panel==='journal'){openPanel('book',{i:S.stage});return}
 closePanel();if(points(S))openPanel('level');
}
const button=(cmd,txt,css='minor',disabled=false)=>'<button class="'+css+'" data-cmd="'+cmd+'"'+(disabled?' disabled':'')+'>'+txt+'</button>';
const action=(cmd,txt,disabled=false)=>button(cmd,txt,'cta',disabled);
const pick=(cmd,ic,title,sub,tag='',on=false,disabled=false)=>button(cmd,ic+'<span class="desc"><b>'+title+'</b><small>'+sub+'</small></span><span class="tag">'+tag+'</span>','pick'+(on?' on':''),disabled);
const tab=(cmd,txt,on)=>button(cmd,txt,'tab'+(on?' on':''));
const statTag=(name,v)=>'<div class="mini-stat"><strong>'+v+'</strong>'+name+'</div>';
const gap=(...parts)=>'<div class="stack">'+parts.join('')+'</div>';
const section=(s)=>'<div class="section">'+s+'</div>';
const footer=(...parts)=>'<div class="footer">'+parts.join('')+'</div>';
const money=n=>'<span class="row mono gold">'+icon('coin')+n+'</span>';
const rightMoney=()=>'<span style="margin-left:.55rem">'+money(S.coins)+'</span>';
const gearIcon=i=>i===12?icon('compass'):icon(slots[inventory[i].slot],inventory[i].grade);
function previewLoadout(){
 const equip=[...S.equip];
 if(panelData.id!=null)equip[inventory[panelData.id].slot]=panelData.id;
 return equip;
}
function paintFitting(canvas){
 const ctx=canvas.getContext('2d'),[blade,armor,charm]=previewLoadout(),pose=panelData.pose||0;
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 // Harbor at dusk.
 const sky=ctx.createLinearGradient(0,0,0,32);
 sky.addColorStop(0,'#244578');sky.addColorStop(.5,'#9876a0');sky.addColorStop(1,'#ffc37c');
 rect(sky,0,0,96,33);
 for(let i=-7;i<=7;i++){
   const r=round(Math.sqrt(56-i*i));
   rect('#fff2b3',71-r,21+i,r*2+1,1);
 }
 for(const [x,y,w] of [[3,11,15],[14,9,9],[25,19,7],[60,19,8],[76,16,19],[12,25,27],[62,25,13]]){
   rect('#ffbc9a',x,y,w,1);rect('#ffd895',x-4,y+1,w+9,1);
 }
 for(let x=0;x<96;x++){
   let h=max(0,round(abs(x-54)*.29-5+sin(x*.3)*1.7));
   rect('#565581',x,32-h,1,h);
   h=max(0,round(abs(x-48)*.3-8+cos(x*.4)));
   rect('#2e4868',x,32-h,1,h);
 }
 rect('#306384',0,32,96,26);rect('#518aaa',0,32,96,3);
 for(let i=0;i<68;i++){
   const x=i*43%96,y=32+i*17%14;
   rect(abs(x-70)<8?'#ffc78b':'#65a7b4',x,y,i%6+1,1);
 }
 for(let y=44;y<58;y+=5){
   rect('#402d41',0,y,96,5);rect('#985456',0,y,96,4);rect('#db8261',0,y,96,1);
   for(let x=(y*8)%29;x<96;x+=29){rect('#5c384c',x,y,1,4);rect('#b86a58',x+3,y+2,12,1)}
 }
 for(const x of [2,86]){
   rect('#302d47',x,33,8,17);rect('#a75a52',x+2,34,2,14);rect('#f8af69',x,33,8,2);
   for(let j=0;j<3;j++)rect('#ce8460',x-1,38+j*2,10,1);
 }
 for(let x=0;x<96;x++){
   const y=round(9-((x-48)/17)**2);
   rect('#322e49',x,y,1,1);
   if(x%14===6){
     rect('#41304a',x-2,y,5,7);rect('#f88b46',x-2,y+1,5,5);rect('#fff3aa',x-1,y+2,3,3);
   }
 }
 rect('#422b43',34,49,28,3);rect('#422b43',38,48,20,5);
 Art.traveler(ctx,{x:pose===3?39:48,y:49,skin:panelData.preview??S.skin,weapon:inventory[blade].grade,
   armor,charm,angle:[PI/2,0,-PI/2,0][pose],moving:false,dash:0,swing:pose===3?.5:0},0);
}
function fittingStage(){
 return '<div class="stack fitting-stage"><canvas id="fitting" width="96" height="58" aria-label="阿澄试装"></canvas><div class="tabs">'+
   ['正面','侧面','背面','挥剑'].map((label,i)=>tab('pose/'+i,label,i===(panelData.pose||0))).join('')+'</div></div>';
}
function swatch(cmd,image,name,active,worn,owned){
 return '<button data-cmd="'+cmd+'" class="tab swatch'+(active?' on':'')+'" aria-pressed="'+active+'">'+image+
   '<span>'+name+'</span>'+(worn?'<em aria-label="穿戴中">✓</em>':!owned?'<em>试</em>':'')+'</button>';
}
function comparison(){
 const after=stat(S,previewLoadout());
 return '<div class="cols3">'+[['atk','攻击'],['maxHp','生命上限'],['def','防御']].map(([k,n])=>{
   const diff=after[k]-stats[k];
   return statTag(n,after[k]+(diff?'<small class="'+(diff>0?'teal':'red')+'"> '+(diff>0?'+':'')+diff+'</small>':''));
 }).join('')+'</div>'+(S.hp>after.maxHp?'<small class="red">当前生命将降到 '+after.maxHp+'。</small>':'');
}
function gearSource(id){
 if(id===12)return '阿栗的杂货铺 · 55 金币';
 const island=seasons[floor(id/3)-1].name;
 return island+(inventory[id].slot===2?' · 把三件失物交给阿栗':' · 打开宝箱');
}
function bagView(){
 const current=panelData.tab||'gear',slot=panelData.slot||0,id=panelData.id??S.equip[slot],item=inventory[id];
 const tabs='<div class="tabs">'+tab('bagGear','装备',current==='gear')+tab('bagItems','道具',current==='items')+tab('bagHero','成长',current==='hero')+tab('bagSkin','围巾',current==='skin')+'</div>';
 if(current==='gear'){
   const old=S.equip[slot],worn=old===id,owned=bit(S.gear,id);
   const choices=inventory.map((it,i)=>it.slot===slot?swatch('item/'+i,gearIcon(i),it.name,id===i,old===i,bit(S.gear,i)):'').join('');
   const before=inventory[old];
   return tabs+'<div class="pane fitting">'+fittingStage()+'<div class="stack">'+
    '<div class="tabs">'+gearNames.map((s,i)=>tab('slot/'+i,s,i===slot)).join('')+'</div><div class="tabs">'+choices+'</div>'+
    '<div class="well stack"><h3>'+item.name+' · '+(worn?'穿戴中':'试穿')+'</h3>'+comparison()+
    '<p class="small">'+(id>=3&&!worn?'<b class="teal">换上后　</b>':'')+item.detail+'</p>'+(!worn&&old>=3?'<p class="small red"><b>失去　</b>'+before.name+' · '+before.detail+'</p>':'')+
    '</div>'+(owned?action('wear/'+id,worn?'穿戴中':'换上'+item.name,worn):'<div class="source-note">'+gearSource(id)+'</div>')+'</div></div>';
 }
 if(current==='items')return tabs+
  '<div class="pane"><div class="well stack"><div class="row"><div class="heroPic">'+icon('potion')+'</div><div><h3>药水 × '+S.potions+'</h3><p class="small">生命 '+S.hp+' / '+stats.maxHp+'</p></div></div>'+
  '<p>每瓶恢复 '+(ceil(stats.maxHp*.45)+stats.heal)+' 点生命。战斗时也能直接用。</p>'+
  action('drink',hero.potCD>0?'药水冷却中':'喝一瓶',!S.potions||S.hp>=stats.maxHp||hero.potCD>0)+'</div>'+
  '<div class="well stack"><div class="row"><div class="heroPic">'+icon('shield')+'</div><div><h3>海盐蜜糖 × '+S.honey+'</h3><p class="small">护盾 '+S.shield+' / 35</p></div></div>'+
  '<p>吃下一颗，把护盾补到 35 点。受伤时先扣护盾。</p>'+action('honey','吃一颗',!S.honey||S.shield>=35)+'</div></div>'+
  '<p class="small">药水和蜜糖各能带 9 份，阿栗的商店有售。</p>';
 if(current==='skin')return tabs+skinView(false);
 return tabs+'<div class="pane"><div class="stack"><div class="row"><div class="heroPic">'+icon('portrait',S.skin)+'</div><div><h3>阿澄 · Lv. '+S.lv+'</h3><p>第 '+S.run+' 趟航程</p><p class="small">'+(S.lv===MAXLV?'已经满级':'经验 '+S.xp+' / '+expCost(S.lv))+'</p></div></div>'+
 '<div class="cols3">'+statTag('生命上限',stats.maxHp)+statTag('攻击',stats.atk)+statTag('防御',stats.def)+'</div>'+
 '<p class="small">连斩第三击横扫四周。升级时可任选一项天赋，一路带到归航。</p></div><div class="well stack">'+perks.map((p,i)=>'<div class="equipLine"><h3>'+icon(p.icon)+' '+p.name+' · '+S.perks[i]+' 级</h3><p class="small">'+p.text+'</p></div>').join('')+
 '<p class="teal small">放灯伤害 '+round(stats.atk*stats.lampPower)+' · 冷却 '+stats.lampCD+' 秒</p></div></div>';
}
function skinView(shop){
 const selected=panelData.preview??S.skin,skin=palette[selected],owned=bit(S.skins,selected);
 const choices=palette.map((s,i)=>swatch('try/'+i,icon('skin',i),s.name,i===selected,S.skin===i,bit(S.skins,i))).join('');
 let cta;
 if(owned)cta=action('buy/'+(10+selected),S.skin===selected?'穿戴中':'换上'+skin.name,S.skin===selected);
 else if(selected===3)cta=action('book','查看失物 '+collected(S)+' / 9');
 else if(!shop)cta=action('shopPath',sailing()?'去阿栗的杂货铺':S.stage===0?'开始点灯，去见阿栗':'打开海图，返回'+seasons[S.unlocked].name);
 else cta=action('buy/'+(10+selected),S.coins<skin.price?'还差 '+(skin.price-S.coins)+' 金币':'花 '+skin.price+' 金币换上',S.coins<skin.price);
 return '<div class="pane fitting">'+fittingStage()+'<div class="stack"><div class="tabs">'+choices+'</div>'+
 '<div class="well stack"><h3>'+skin.name+' · '+(selected===S.skin?'穿戴中':'试穿')+'</h3><p>'+skin.detail+'</p>'+
 '<p class="small">围巾只改外观。已解锁的颜色能带到下一趟航程。</p></div>'+cta+'</div></div>';
}
function shopView(){
 const clothes=panelData.tab==='skin';
 let greeting=isle.start;
 if(S.stage===0&&bit(zone.chests,0))greeting='那盏灯能震开怪物。岸边有东西在闪，也拿它照一照。';
 if(zone.lights)greeting=['往水面上看。每亮一盏灯，船就能往前多走一段。','桥那头飘来一片枫叶，背面还写着个地址。','要是今夜有船靠岸，我就把鱼汤再热一遍。'][S.stage];
 if(zone.lights===7)greeting='去找'+isle.boss+'之前，数数还剩几瓶药水。';
 if(zone.boss)greeting=S.stage<2?'航门开了。我先把摊子装上船，咱们下一站见。':'听，船铃！这回不会认错了。';
 if(S.log.letters&&S.stage===2)greeting=S.log.delivered?'我家的门铃，你没按吧？':'我家猫门在青螺湾，绕到灯塔背后就能看见。';
 return '<div class="row"><span class="heroPic">'+icon('npc')+'</span><div><h3>阿栗</h3><p>'+greeting+'</p></div></div>'+
 '<div class="tabs">'+tab('goods','补给',!clothes)+tab('colors','围巾',clothes)+'</div>'+
 (clothes?skinView(true):'<div class="stack">'+
 pick('buy/0',icon('potion'),'药水 · '+S.potions+' / 9','恢复 '+(ceil(stats.maxHp*.45)+stats.heal)+' 点生命。',money(16),false,S.potions>=MAXPOT||S.coins<16)+
 pick('buy/1',icon('shield'),'海盐蜜糖 · '+S.honey+' / 9','在行囊里吃一颗，把护盾补到 35 点。',money(24),false,S.honey>=MAXPOT||S.coins<24)+
 pick('buy/2',icon('compass'),'信使罗盘','攻击 +3，移动速度提高 15%。',bit(S.gear,12)?'已拥有':money(55),false,bit(S.gear,12)||S.coins<55)+'</div>'+
 '<p class="small">'+(zone.gift?'这座岛的失物都找回来了。':isle.quest+' · '+count(zone.found)+' / 3')+'</p>')+
 footer(button('bag','打开行囊'),action('resume','继续冒险'));
}
function bookView(){
 const i=panelData.i??S.stage,z=S.isles[i],scene=seasons[i],locked=!sailing(i);
 const h=panelData.h??-1,show=h>=0&&bit(z.found,h);
 const tabs='<div class="tabs">'+seasons.map((o,j)=>tab('chapter/'+j,o.name,j===i)).join('')+'</div>';
 const grid='<div class="grid">'+scene.relics.map((r,j)=>{
   const seen=bit(z.found,j),revealed=bit(z.revealed,j);
   return button('relic/'+j,icon(seen?scene.icon:revealed?'star':'gem',j)+'<b>'+(seen?r[0]:revealed?'已照出':'未寻回')+'</b>'+
    '<span class="tag">'+(seen?'翻阅':revealed?'去拾取':'看线索')+'</span>','pick tall'+(h===j?' on':''));
 }).join('')+'</div>';
 const detail=show?scene.relics[h][1]:h<0?scene.quest:
   [['从营火往左走，留意草地上闪光的地方。','过第一座长桥，顺着北边的岸线找。','南岸东头，去找一座朝北的桥。'],
    ['从商铺向左走，靠近南边的树丛。','北岛高处，顺金色树冠找一线星芒。','从东边第二座桥向南，沿岸走到尽头。'],
    ['码头以南，树影里有一点星光。','中间的窄岛东端，海水是紫色的。','守卫身后，沿着南岸细看。']][i][h];
 const info=detail;
 return tabs+(S.log.letters?footer(button('mail',S.log.delivered?'猫门 · 已送达':'试送第一封', 'minor',combat>0),button('next','下一趟航程')):'')+footer(button('journal','重听故事'),button('pets','潮灵手册'))+grid+(i===S.stage&&h>=0&&!show?action('lost/'+h,'去这处找找'):'')+'<div class="callout">'+info+'</div>'+
  '<div class="row"><span class="heroPic">'+icon('boss',i)+'</span><div><h3>'+scene.boss+(z.boss?' · 已击退':'')+'</h3><p class="small">'+(locked?'浅滩 · 守卫还没醒':scene.hint)+'</p></div></div>'+
  '<p class="small">'+(locked?'等航路通到这里，带齐三件失物就能找阿栗领回礼。':z.gift?'已交还三件失物，得到'+scene.gear+'。':z.found===7?'失物都找到了。回阿栗那儿领'+scene.gear+'。':'看见星光就放灯。失物显形后，靠近拾取，再回到阿栗身边。')+'</p>'+
  footer(button('map','展开海图'),i===S.stage&&!locked&&z.found===7&&!z.gift?action('shopPath','去找阿栗'):action('resume','继续冒险'));
}
function chartView(){
 const i=panelData.i??S.stage,scene=seasons[i],z=S.isles[i],here=i===S.stage;
 const tabs=seasons.map((o,j)=>button('chart/'+j,o.name,'tab'+(i===j?' on':''))).join('');
 const legend=[['#97ec83','岛民与线索'],['#92caff','○ 潮灵　□ 小屋'],['#ff635e','敌人'],['#ffdd5d','潮灯'],['#6dfcf0','已点亮'],['#ffc36a','宝箱'],['#fbb1ee','失物'],['#eefbff','商店']];
 const statsLine='<div class="cols3">'+statTag('潮灯',count(z.lights)+' / 3')+statTag('宝箱',count(z.chests)+' / 3')+statTag('失物',count(z.found)+' / 3')+'</div>';
 return '<div class="tabs">'+tabs+'</div><div class="pane left"><div class="stack"><canvas class="chart" id="chart" aria-label="点击地图前往位置" width="544" height="336"></canvas><div class="legend">'+
  legend.map(([col,n])=>'<span><i style="background:'+col+'"></i>'+n+'</span>').join('')+'</div><p class="small">'+(here?'白心圆点是你。点海图上的目的地，阿澄会沿岸寻路。':'先乘船到这座岛，再在海图上点选目的地。')+'</p></div>'+
  '<div class="stack">'+statsLine+'<div class="well stack"><h3>'+scene.name+' · '+(!sailing(i)?'小艇 · 浅滩':z.boss?'守卫已退':scene.moon)+'</h3>'+
  '<p class="small">'+(!sailing(i)?'沿岸找失物、看潮灵，问问岛上的人有没有事要帮忙。大船的航路通到这儿，才能开箱、点灯。':here?combat>0?'离开战斗后才能回码头或换岛。':'想去哪里？途中可随时用方向键或摇杆停下。':z.boss?'守卫已散，潮灯会一直亮着。':'接着上一次的航程前进。')+'</p>'+
  (here?action('objective',icon('compass')+getObjective().text)+
   (sailing()?footer(button('toChest','找宝箱', 'minor',z.chests===7),button('shopPath','去商店')):'')+
   footer(button('toRelic','找失物'),button('port','回码头','minor',combat>0))+shoreLinks():
   action('travel/'+i,'乘小艇去'+scene.name,combat>0))+'</div></div></div>';
}
function stageView(type){
 if(type==='sail')return footer(button('resume','再逛逛'),action('sail','去'+seasons[S.stage+1].name));
 if(type==='death')return '<b>阿栗把你捞回来了。收获都在。</b>'+
  footer(button('soft',options.soft?'轻松模式已开':'开启轻松模式'),action('retry','回码头再试'));
 if(type==='level')return '<b>升到 '+S.lv+' 级 · 选一项天赋</b><div class="cols3">'+
   perks.map((p,i)=>button('perk/'+i,icon(p.icon,i+1)+p.name)).join('')+'</div>';
 return '';
}
