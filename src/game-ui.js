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
 const key=(!o?'-':o.type+(o.i??'')+o.active)+'/'+fighting+'/'+touch+'/'+interacted+'/'+S.stage+'/'+zone.lights+'/'+zone.found+'/'+zone.revealed+'/'+zone.gift+'/'+options.guide+'/'+Boolean(hinted)+'/'+S.opened+'/'+zone.boss;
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
     gate:zone.boss?(S.stage<2?'登船启航':'引船回港'):'查看航门'
   }[o.type];
   const isLamp=o.type==='light'||(o.type==='hidden'&&!o.active);
   button=(touch?icon(isLamp?'lantern':o.type==='npc'?'shop':o.type==='chest'?'chest':'star'):keycode(isLamp?'K':'E'))+label;
 }else if(options.guide&&!fighting&&!hinted){
   if(!interacted&&!S.opened)hintText=touch?'摇杆移动 · 放灯点亮潮灯':keycode('WASD')+' 移动 · 点击地面寻路 '+keycode('K')+' 放灯';
   else if(S.stage===0&&zone.lights===0)hintText=(touch?'靠近潮灯，点「放灯」':'靠近潮灯，按 '+keycode('K')+' 点亮');
   else if(zone.found===7&&!zone.gift){hintText='找阿栗交还失物 '+icon('compass');cmd='shopPath'}
   else if(zone.revealed&~zone.found){hintText=touch?'失物现形了 · 点这里拾取':'失物已现形 · 靠近按 '+keycode('E')+' 拾取';cmd='toRelic'}
   else if(!zone.found&&S.stage===0&&!zone.boss){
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
 clearPad();clearToast();panel=name;panelData=data;
 $('shade').hidden=false;$('hud').inert=true;renderPanel();save();
}
function closePanel(){
 clearPad();panel='';panelData={};
 $('shade').hidden=true;$('hud').inert=false;$('panel').innerHTML='';
 $('game').focus({preventScroll:true});tipKey='';updateHint();hudDirty=true;
}
function dismiss(){
 if(panel==='death'||panel==='level')return;
 if(['help','reset','import'].includes(panel)&&panelData.back){openPanel(panelData.back);return}
 if(panel==='boss'){closePanel();if(points(S))openPanel('level');return}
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
function detailLine(item){
 return [[item.atk,'攻击'],[item.hp,'生命'],[item.def,'防御']].filter(a=>a[0]).map(a=>a[1]+' +'+a[0]).join(' · ')||['起始佩剑','起始护衣','饰物效果'][item.slot];
}
function comparison(i){
 const s=inventory[i].slot,temp=[...S.equip];temp[s]=i;
 const after=stat(S,temp),changes=[['atk','攻击'],['maxHp','生命'],['def','防御']];
 if(temp[2]===12||S.equip[2]===12)changes.push(['speed','移速']);
 return '<div class="'+(changes.length===3?'cols3':'duo')+'">'+changes.map(([k,n])=>{
   const diff=round((after[k]-stats[k])*10)/10;
   return statTag(n,stats[k]+(diff?'<small class="'+(diff>0?'teal':'red')+'"> '+(diff>0?'+':'')+diff+'</small>':''));
 }).join('')+'</div>';
}
function bagView(){
 const current=panelData.tab||'gear',slot=panelData.slot||0,id=panelData.id??S.equip[slot],item=inventory[id];
 const tabs='<div class="tabs">'+tab('bagGear','装备',current==='gear')+tab('bagItems','道具',current==='items')+tab('bagHero','成长',current==='hero')+tab('bagSkin','围巾',current==='skin')+'</div>';
 if(current==='gear'){
   const worn=S.equip[slot]===id;
   const choices=inventory.map((it,i)=>{if(it.slot!==slot||!bit(S.gear,i))return '';
      return pick('item/'+i,gearIcon(i),it.name,detailLine(it),S.equip[slot]===i?'穿戴中':'',id===i);
   }).join('');
   return tabs+'<div class="pane"><div class="stack"><div class="tabs">'+gearNames.map((s,i)=>tab('slot/'+i,s,i===slot)).join('')+'</div>'+choices+
    '<p class="small">开箱取得佩剑和护衣。每座岛的三件失物都能在阿栗那里换一件饰物。</p></div>'+
    '<div class="well stack"><div class="row"><div class="heroPic">'+gearIcon(id)+'</div><div><h3>'+item.name+'</h3><span class="small">'+gearNames[slot]+' · '+['寻常','海蓝','流金','月紫'][item.grade]+'</span></div></div>'+
    '<p>'+item.detail+'</p>'+comparison(id)+(!worn?'<p class="small">换下'+inventory[S.equip[slot]].name+'后，它的效果会一同卸下。</p>':'')+
    action('wear/'+id,worn?'穿戴中':'换上'+item.name,worn)+'</div></div>';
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
 const choices=palette.map((s,i)=>pick('try/'+i,icon('skin',i),s.name,i===3?'集齐九件失物':i===0?'初始围巾':s.price+' 金币',S.skin===i?'穿戴中':bit(S.skins,i)?'已拥有':'试穿',i===selected)).join('');
 let cta;
 if(owned)cta=action('buy/'+(10+selected),S.skin===selected?'穿戴中':'换上'+skin.name,S.skin===selected);
 else if(selected===3)cta=action('book','查看失物 '+collected(S)+' / 9');
 else if(!shop)cta=action('shopPath','去阿栗的商店');
 else cta=action('buy/'+(10+selected),S.coins<skin.price?'还差 '+(skin.price-S.coins)+' 金币':'花 '+skin.price+' 金币换上',S.coins<skin.price);
 return '<div class="pane"><div class="stack">'+choices+'</div><div class="well stack center">'+
 '<div class="huge">'+icon('portrait',selected)+'</div><h3>'+skin.name+' · '+(selected===S.skin?'穿戴中':'试穿')+'</h3><p>'+skin.detail+'</p>'+
 '<p class="small">围巾只改外观。已解锁的颜色能带到下一趟航程。</p>'+cta+'</div></div>';
}
function shopView(){
 const clothes=panelData.tab==='skin';
 let greeting=isle.start;
 if(S.stage===0&&bit(zone.chests,0))greeting='那盏灯能震开怪物。岸边有东西在闪，也拿它照一照。';
 if(zone.lights)greeting=['往水面上看。每亮一盏灯，船就能往前多走一段。','桥那头飘来一片枫叶，背面还写着个地址。','要是今夜有船靠岸，我就把鱼汤再热一遍。'][S.stage];
 if(zone.lights===7)greeting='东边的水面在晃。去找'+isle.boss+'之前，先数一数药水还剩几瓶。';
 if(zone.boss)greeting=S.stage<2?'航门开了。我先把摊子装上船，咱们下一站见。':'听，船铃！这回不会认错了。';
 if(S.cleared&&S.stage===2)greeting='信送到了。要不要再去看看那些小岛？';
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
 const i=panelData.i??S.stage,z=S.isles[i],scene=seasons[i],locked=i>S.unlocked;
 const h=panelData.h??-1,show=h>=0&&bit(z.found,h);
 const tabs='<div class="tabs">'+seasons.map((o,j)=>tab('chapter/'+j,o.name,j===i)).join('')+'</div>';
 const grid='<div class="grid">'+scene.relics.map((r,j)=>{
   const seen=bit(z.found,j),revealed=bit(z.revealed,j);
   return button('relic/'+j,icon(seen?scene.icon:revealed?'star':'gem',j)+'<b>'+(seen?r[0]:revealed?'已照出':'未寻回')+'</b>'+
    '<span class="tag">'+(seen?'翻阅':locked?'未抵达':revealed?'去拾取':'看线索')+'</span>','pick tall'+(h===j?' on':''),locked);
 }).join('')+'</div>';
 const detail=show?scene.relics[h][1]:h<0?scene.quest:
   [['从营火往左走，留意草地上闪光的地方。','过第一座长桥，顺着北边的岸线找。','南岸东头，去找一座朝北的桥。'],
    ['从商铺向左走，靠近南边的树丛。','北岛高处，顺金色树冠找一线星芒。','从东边第二座桥向南，沿岸走到尽头。'],
    ['码头以南，树影里有一点星光。','中间的窄岛东端，海水是紫色的。','守卫身后，沿着南岸细看。']][i][h];
 const info=locked?'抵达这座岛，阿栗会告诉你失物的来历。':detail;
 return tabs+grid+'<div class="callout">'+info+'</div>'+
  '<div class="row"><span class="heroPic">'+icon('boss',i)+'</span><div><h3>'+scene.boss+(z.boss?' · 已击退':'')+'</h3><p class="small">'+(locked?'未抵达':scene.hint)+'</p></div></div>'+
  '<p class="small">'+(z.gift?'已交还三件失物，得到'+scene.gear+'。':z.found===7?'失物都找到了。回阿栗那儿领'+scene.gear+'。':'看见星光就放灯。失物显形后，靠近拾取，再回到阿栗身边。')+'</p>'+
  footer(button('map','展开海图'),i===S.stage&&z.found===7&&!z.gift?action('shopPath','去找阿栗'):action('resume','继续冒险'));
}
function chartView(){
 const i=panelData.i??S.stage,scene=seasons[i],z=S.isles[i],here=i===S.stage;
 const tabs=seasons.map((o,j)=>button('chart/'+j,o.name+(j>S.unlocked?' · 锁':''),'tab'+(i===j?' on':''),j>S.unlocked)).join('');
 const legend=[['#ff635e','敌人'],['#ffdd5d','潮灯'],['#6dfcf0','已点亮'],['#ffc36a','宝箱'],['#fbb1ee','失物'],['#eefbff','商店']];
 const statsLine='<div class="cols3">'+statTag('潮灯',count(z.lights)+' / 3')+statTag('宝箱',count(z.chests)+' / 3')+statTag('失物',count(z.found)+' / 3')+'</div>';
 return '<div class="tabs">'+tabs+'</div><div class="pane left"><div class="stack"><canvas class="chart" id="chart" aria-label="点击地图前往位置" width="544" height="336"></canvas><div class="legend">'+
  legend.map(([col,n])=>'<span><i style="background:'+col+'"></i>'+n+'</span>').join('')+'</div><p class="small">'+(here?'白心圆点是你。点海图上的目的地，阿澄会沿岸寻路。':'先乘船到这座岛，再在海图上点选目的地。')+'</p></div>'+
  '<div class="stack">'+statsLine+'<div class="well stack"><h3>'+scene.name+' · '+(z.boss?'航路已通':scene.moon)+'</h3>'+
  '<p class="small">'+(here?combat>0?'离开战斗后才能回码头或换岛。':'想去哪里？途中可随时用方向键或摇杆停下。':z.boss?'守卫已散，潮灯会一直亮着。':'接着上一次的航程前进。')+'</p>'+
  (here?action('objective',icon('compass')+getObjective().text)+
   footer(button('toChest','找宝箱', 'minor',z.chests===7),button('shopPath','去商店'))+
   footer(button('toRelic','找失物'),button('port','回码头','minor',combat>0)):
   action('travel/'+i,'乘船前往'+scene.name,combat>0))+'</div></div></div>';
}
function stageView(type){
 const d=panelData;
 if(type==='loot'||type==='gift'){
   const i=d.id,wearable=i>=0,it=inventory[i];
   return '<div class="center stack"><div class="huge">'+(wearable?gearIcon(i):icon('chest'))+'</div><h3>'+(wearable?it.name:'补给箱')+'</h3>'+
    '<p class="gold">金币 +'+(type==='loot'?d.qty:24)+(d.gift?' · 药水 +'+d.gift:'')+'</p></div>'+
    (type==='gift'?'<div class="callout">阿栗抖了抖胡须。“'+isle.thanks+'”</div>':'')+
    (wearable?comparison(i)+'<p>'+it.detail+'</p>'+footer(button('store','放进行囊'),action('equipLoot/'+i,'立即穿戴')):
      action('resume','收好了'));
 }
 if(type==='relic'){
   const r=isle.relics[d.i];
   return '<div class="center stack"><div class="huge">'+icon(isle.icon,d.i)+'</div><h3>'+r[0]+'</h3><p class="story">'+r[1]+'</p><p class="gold">金币 +8 · 本岛失物 '+count(zone.found)+' / 3</p></div>'+
    '<p class="small center">'+(zone.found===7?'三件都齐了，去找阿栗换'+isle.gear+'吧。':'再找 '+(3-count(zone.found))+' 件，就能在阿栗那里换到'+isle.gear+'。')+'</p>'+
    (collected(S)===9?'<p class="teal">九件失物都回来了。行囊里多了一条星夜围巾。</p>':'')+
    footer(button('book','翻开手札'),zone.found===7?action('shopPath','回去找阿栗'):action('resume','继续寻找'));
 }
 if(type==='boss'){
   return '<div class="center stack"><div class="huge">'+icon('boss',S.stage)+'</div><h3>击退了'+isle.boss+'</h3>'+
   '<p class="gold">金币 +40 · 经验 +44 · 生命回满</p></div><p class="story">'+isle.clear+'</p>'+
   action(points(S)?'resume':'objective',points(S)?'选择天赋':'去找航门');
 }
 if(type==='sail'){
   const n=seasons[S.stage+1];
   return '<div class="center stack"><div class="huge">'+icon('compass')+'</div><h3>'+isle.name+'　→　'+n.name+'</h3></div>'+
   '<p class="story">'+(S.stage===0?'阿栗收起遮雨棚，把最后一个包裹系紧。海峡那头，成片的枫叶正烧得通红。':'风停了，桅杆上挂着一弯月亮。信封背面有几笔淡淡的紫色，和远处礁石的光一模一样。')+'</p><p class="small">抵达下一座岛后，仍可从海图回来找东西。</p>'+
   footer(button('resume','再逛一会儿'),action('sail','启航'));
 }
 if(type==='ending'){
   const all=collected(S)===9;
   return '<canvas class="endArt" width="240" height="43" id="post"></canvas>'+
    '<div class="center stack"><h3>'+(all?'九件失物，一封家书':'迟到的邮船')+'</h3></div>'+
    '<p class="story">'+(all?'九件失物在船头亮了起来。阿栗拆开最后一封信，念到一半，抬起爪子擦了擦鼻尖。':'船铃响了三短一长。阿栗把第一封信塞进阿澄怀里，纸边还挂着一小片海草。')+'</p>'+
    '<p class="callout">'+(all?'“阿澄，我一直看得见你。你每点亮一盏灯，回家的路就短一截。明早开门吧，我给你带了热鱼汤。”':'“阿澄，给我留一盏灯。雾散了，我就回家。”')+'</p>'+
    '<div class="cols3">'+statTag('航程',formatDuration(S.elapsed))+statTag('击退',S.isles.reduce((n,a)=>n+count(a.kills)+(a.boss?1:0),0))+statTag('失物',collected(S)+' / 9')+'</div>'+
    '<p class="small">'+(all?'打开海图，随时能回去逛逛。也可以带上围巾，开始下一趟航程。':'用海图回到其他岛屿，寻回九件失物，再来这座航门读完整的信。')+'</p>'+
    footer(button('next','下一趟航程'),action('resume','自由巡岛'));
 }
 if(type==='death')return '<div class="center stack"><div class="huge">'+icon('lantern')+'</div><h3>阿栗捞起了你和那盏灯。</h3><p>已经点亮的潮灯、装备和失物都还在。回码头会补满生命，药水至少补到两瓶。</p></div>'+
  '<div class="callout">'+(zone.lights===7&&!zone.boss?isle.hint:'红色是敌人的攻击范围。翻滚能躲开伤害，放灯可以清掉身边的潮弹。')+'</div>'+
  footer(button('soft',options.soft?'轻松模式已开':'开启轻松模式'),action('retry','回码头再试'));
 if(type==='level')return '<div class="center"><h3>阿澄 · Lv. '+S.lv+'</h3><p class="small">攻击 +2 · 生命上限 +8 · 恢复至多 33 点生命</p></div>'+
    '<div class="cols3 perkset">'+perks.map((p,i)=>button('perk/'+i,icon(p.icon,i+1)+'<b>'+p.name+'</b><small>'+p.text+'</small><span class="tag">'+S.perks[i]+' 级 → '+(S.perks[i]+1)+' 级</span>','pick tall')).join('')+'</div><p class="small center">'+(touch?'点选一项天赋。':'点击或按 1、2、3 选一项天赋。')+'</p>';
 return '';
}
