function systemView(name){
 const toggle=(cmd,label,b)=>button(cmd,label+' · '+(b?'开':'关'),'minor');
 const s=pendingImport;
 if(name==='pause')return '<div class="center"><h3 class="logo">潮灯旅人</h3><div class="sublogo">TIDELIGHT</div></div>'+
   '<div class="stack">'+action('resume','继续冒险')+
   '<div class="duo">'+button('help',icon('book')+'玩法与按键')+button('savePanel',icon('bag')+'存档与重开')+'</div></div>'+
   '<div class="well stack"><div class="duo">'+toggle('mute','声音',!options.mute)+toggle('music','配乐',options.music)+toggle('shake','震屏',options.shake)+toggle('guide','提示',options.guide)+'</div>'+
   '<div class="spread"><p class="small">轻松模式降低 42% 受伤量，随时可切换。</p>'+toggle('soft','轻松',options.soft)+'</div>'+
   '<div class="spread"><p class="small">切换触屏按键和摇杆。</p>'+toggle('touch','触屏',touch)+'</div></div>'+
   '<div class="spread small"><span>'+isle.name+' · 第 '+S.run+' 趟</span><span>'+formatDuration(S.elapsed)+'</span><span>v001</span></div>';
 if(name==='help'){
   const controls=[
     ['移动','WASD / 方向键','拖左下摇杆，或点地面寻路。'],
     ['连斩','J','按住连续出招，第三击横扫。点敌人可追击。'],
     ['放灯','K','点亮潮灯、照出失物、震退小怪、冲散潮弹。'],
     ['翻滚','空格','沿移动方向翻滚，红色预警落下时能躲开伤害。'],
     ['互动','E','靠近宝箱、失物、阿栗或航门，也可直接点它们。'],
     ['药水','Q','恢复生命。海盐蜜糖放在行囊里。'],
     ['行囊 / 手札','B / N','换装备、看天赋和失物线索。'],
     ['海图','M','点海图上的目的地，或乘船回已到过的岛。'],
     ['声音 / 暂停','V / Esc','切换声音，暂停或返回。']
   ];
   return '<p class="callout">邮船迷了路。每到一座岛，先点亮三盏潮灯。击退守卫，航门就开了。找不到路时，点画面上方的目标。</p>'+
     '<div class="stack">'+controls.map(([n,k,v])=>'<div class="menuLine"><div class="spread"><b class="gold">'+n+'</b><kbd>'+k+'</kbd></div><p class="small">'+v+'</p></div>').join('')+'</div>'+
     action('resume','我去试试');
 }
 if(name==='save'){
   const msg=saveLock?'旧存档读不出来，或另一页保存了新进度。自动保存已暂停。先导出本页进度，再刷新或导入备份。':
     sessionLocal?'已开启自动存档。换浏览器、移动文件或清理站点数据前，请先导出一份备份。':'浏览器没有提供本地存储。关闭前请手动导出备份。';
   return '<div class="well stack"><h3>'+isle.name+' · Lv. '+S.lv+'</h3><p>第 '+S.run+' 趟航程 · 失物 '+collected(S)+' / 9 · '+formatDuration(S.elapsed)+'</p><p class="small">'+msg+'</p></div>'+
     footer(button('importFile','导入备份'),action('export','导出存档'))+
     '<p class="small">存档只在本机使用。导入前会核对版本、内容和校验值，再由你确认。</p>'+
     footer(button('reset','从头开始'),button('pause','返回暂停菜单'));
 }
 if(name==='import'){
   return '<p class="story">要用这份备份替换当前进度吗？</p><div class="well stack"><h3>'+seasons[s.stage].name+' · Lv. '+s.lv+'</h3><p>第 '+s.run+' 趟 · 失物 '+collected(s)+' / 9 · '+formatDuration(s.elapsed)+'</p></div>'+
   '<p class="small">替换后不会自动保留原进度。若需要，先返回导出当前存档。</p>'+
   footer(button('savePanel','先不导入'),button('confirmImport','替换当前进度','cta danger'));
 }
 if(name==='reset'){
   return '<div class="center stack"><div class="huge">'+icon('compass')+'</div><h3>'+(panelData.next?'第 '+(S.run+1)+' 趟航程':'回到第一天的青螺湾')+'</h3></div>'+
    '<p>'+(panelData.next?'保留已解锁的围巾。敌人的生命和攻击会逐趟增加，直到第 5 趟。':'已解锁的围巾会留下。')+'等级、装备、金币和收集进度将重置。想保留这趟航程，请先导出存档。</p>'+
    '<p class="small">此操作会替换当前存档。</p>'+button('export','先导出当前存档')+footer(button('cancel','返回'),button('confirmReset','确认启航','cta danger'));
 }
 return '';
}
function renderPanel(){
 const tab=panel,container=$('panel'),z=panelData;
 const menus={
   bag:['bag','行囊',true],book:['book','拾遗手札',true],shop:['shop','阿栗的杂货铺',true],map:['map','航海图',true],
   loot:['chest','宝箱开了'],gift:['npc','阿栗的回礼'],relic:[isle.icon,'找回失物'],boss:['light','航门亮了'],
   sail:['compass','离岛'],ending:['lantern','归航'],level:['star','选择天赋',true],death:['wave','被浪卷回码头'],
   pause:['pause','暂停'],help:['book','冒险指南'],save:['bag','本地存档'],import:['book','导入存档'],reset:['compass','重新启航']
 };
 if(!tab||!menus[tab])return;
 const [key,title,wide]=menus[tab];
 const scroll=container.querySelector('.section')?.scrollTop||0;
 container.className='frame'+(wide?' wide':'');
 const top='<div class="panel-head">'+icon(key)+'<h2 id="panelTitle">'+title+'</h2>'+
  (tab==='bag'||tab==='shop'?rightMoney():tab==='book'?'<span class="small gold">'+collected(S)+' / 9</span>':'')+
  (['level','death'].includes(tab)?'':button('cancel',icon('close')+'<span style="font-size:0">关闭</span>','close'))+'</div>';
 const main=tab==='bag'?bagView():tab==='book'?bookView():tab==='map'?chartView():tab==='shop'?shopView():
  ['pause','help','save','import','reset'].includes(tab)?systemView(tab):stageView(tab);
 container.innerHTML=top+section(main);hydrate(container);
 if(tab==='map')paintChart($('chart'),z.i??S.stage,true);
 if(tab==='ending')endingArt($('post'));
 const area=container.querySelector('.section');
 if(area)area.scrollTop=scroll;
}
function exportSave(){
 save(true);
 const link=document.createElement('a'),blob=new Blob([encode(S)],{type:'application/json'});
 link.href=URL.createObjectURL(blob);link.download='潮灯旅人_航程'+S.run+'_Lv'+S.lv+'_'+Date.now()+'.json';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
async function importSave(){
 const input=$('loadFile'),file=input.files?.[0];input.value='';
 if(!file||panel!=='save')return;
 try{
   if(file.size>32000)throw Error('large');
   const p=decode(await file.text());if(panel!=='save')return;
   pendingImport=p;openPanel('import',{back:'save'});
 }catch{pendingImport=null;toast('这份存档无法校验，原进度没有改变。','shield')}
}
function replaceSlot(snapshot){
 prevSave=stored(storeKey);saveLock=false;closePanel();S=snapshot;pendingImport=null;
 enter(S.stage,true);change();save(true);sfx('sail');
 if(!sessionLocal)toast('浏览器未能保存，请在离开前导出。','bag');
}
function goToShop(){
 if(panel)closePanel();
 const o=objects[0];if(len(hero,o)<interactRange(o))interact(o);else approach(o,true);
}
function navigateTo(o,explicit=false){
 if(!o)return;
 if(panel)closePanel();
 if(explicit&&o.type&&o.hp===undefined&&len(hero,o)<=interactRange(o))interact(o);else approach(o,explicit);
}
function actionCommand(command){
 const [cmd,arg]=command.split('/'),i=Number(arg);
 if(!['objective','use','confirmReset','confirmImport','sail','resume','retry','wear','buy','equipLoot','perk','honey','drink','mute'].includes(cmd))sfx('click');
 switch(cmd){
 case 'cancel':dismiss();break;
 case 'resume':closePanel();if(points(S))openPanel('level');break;
 case 'hint':case 'help':openPanel('help',{back:panel==='pause'?'pause':''});break;
 case 'pause':openPanel('pause');break;
 case 'savePanel':openPanel('save');break;
 case 'export':exportSave();break;
 case 'importFile':$('loadFile').click();break;
 case 'confirmImport':if(panel==='import'&&pendingImport)replaceSlot(pendingImport);break;
 case 'reset':case 'next':openPanel('reset',{back:panel,next:cmd==='next'});break;
 case 'confirmReset':if(panel==='reset')replaceSlot(fresh(panelData.next?S.run+1:1,S.skins,S.skin));break;
 case 'soft':case 'mute':case 'guide':case 'music':case 'shake':case 'touch':
   if(cmd==='touch'){touch=!touch;resize()}
   else{options[cmd]=!options[cmd];write(settingKey,JSON.stringify(options))}
   if(cmd==='mute'){
     if(!options.mute){unlockAudio();sfx('click')}volume();
   }
   hudDirty=true;tipKey='';if(panel)renderPanel();else updateHint();break;
 case 'retry':retry();break;
 case 'sail':travel(S.stage+1);break;
 case 'travel':if(i>=0&&i<=S.unlocked&&combat<=0)travel(i);break;
 case 'port':returnPort();break;
 case 'map':openPanel('map',{i:S.stage});break;
 case 'chart':panelData.i=i;renderPanel();break;
 case 'objective':{
   const target=getObjective().to;
   navigateTo(target,true);break;
 }
 case 'shopPath':goToShop();break;
 case 'toChest':{
   const o=objects.filter(o=>o.type==='chest'&&!o.active).sort((a,b)=>len(a,hero)-len(b,hero))[0];
   if(o)navigateTo(o,true);break;
 }
 case 'toRelic':{
   const o=objects.find(o=>o.type==='hidden'&&o.active);
   if(o)navigateTo(o,true);else openPanel('book',{i:S.stage,h:zone.found===7?-1:[0,1,2].find(i=>!bit(zone.found,i))});break;
 }
 case 'use':emitAction('use');break;
 case 'bag':case 'bagGear':unseenItem=false;hudDirty=true;openPanel('bag',{tab:'gear'});break;
 case 'bagHero':case 'bagItems':case 'bagSkin':openPanel('bag',{tab:cmd.slice(3).toLowerCase(),preview:S.skin});break;
 case 'slot':panelData={tab:'gear',slot:i};renderPanel();break;
 case 'item':panelData.id=i;renderPanel();break;
 case 'wear':equip(i);renderPanel();break;
 case 'equipLoot':closePanel();equip(i);break;
 case 'store':unseenItem=true;dismiss();break;
 case 'drink':usePotion();renderPanel();break;
 case 'honey':useHoney();renderPanel();break;
 case 'book':openPanel('book',{i:S.stage});break;
 case 'relic':panelData.h=i;renderPanel();break;
 case 'chapter':panelData={i};renderPanel();break;
 case 'goods':case 'colors':panelData={tab:cmd==='goods'?'goods':'skin',preview:S.skin};renderPanel();break;
 case 'try':panelData.preview=i;renderPanel();break;
 case 'buy':buy(i);break;
 case 'perk':choosePerk(i);break;
 }
}
