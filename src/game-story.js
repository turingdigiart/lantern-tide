/* Replay entries are derived from committed milestones. */
const shoreState=()=>({visited:false,accepted:false,finds:0,way:-1,after:false,secret:false});
function voyage(){
 return {delivered:false,started:false,echo:false,cottage:false,news:false,letters:0,legacyClear:false,decision:-1,
  shores:[shoreState(),shoreState(),shoreState()]};
}
function migrate(s){
 s.version=2;s.pets=Pets.fresh();s.log=voyage();
 const a=s.log;
 a.started=true;
 for(let i=0;i<=s.unlocked;i++)a.shores[i].visited=true;
 a.echo=s.isles[0].boss&&s.isles[0].gift;
 a.legacyClear=s.cleared;
}
const sailing=(i=S.stage,s=S)=>s.log.started&&i<=s.unlocked;
function validVoyage(s){
 const a=s.log,isBool=x=>typeof x==='boolean',range=(v,m,l=0)=>Number.isInteger(v)&&v>=l&&v<=m;
 const exact=(o,sample)=>o&&Object.keys(o).length===Object.keys(sample).length&&Object.keys(sample).every(k=>Object.hasOwn(o,k));
 if(!exact(s.pets,Pets.fresh())||!Object.hasOwn(s,'log')||!exact(a,voyage())||![a.delivered,a.started,a.echo,a.cottage,a.news,a.legacyClear].every(isBool)||
    (!a.started&&bit(s.gear,12))||!range(a.letters,3)||!range(a.decision,1,-1)||!Array.isArray(a.shores)||a.shores.length!==3||
    (a.delivered&&!a.letters)||(!a.started&&s.unlocked!==0)||a.echo!==(s.isles[0].boss&&s.isles[0].gift)||
    (a.decision!==-1&&!s.isles[0].lights)||s.cleared!==!!(a.letters||a.legacyClear)||
    ((a.letters&2)&&collected(s)!==9)||(collected(s)===9&&!bit(s.skins,3)))return false;
 for(let i=0;i<3;i++){
   const z=s.isles[i],q=a.shores[i];
   if(!exact(q,shoreState())||![q.visited,q.accepted,q.after,q.secret].every(isBool)||
      !range(q.finds,3)||!range(q.way,1,-1)||(q.way>=0&&(!q.accepted||!bit(q.finds,q.way)))||
      (q.after&&q.way===-1)||(!q.visited&&(i===s.stage||i<=s.unlocked||q.accepted||q.finds||q.secret||z.revealed||z.coins))||
      (z.found&~z.revealed)||(!sailing(i,s)&&(z.lights||z.kills||z.boss||z.gift||z.chests))||
      bit(s.gear,3+3*i)!==bit(z.chests,0)||bit(s.gear,4+3*i)!==bit(z.chests,1)||bit(s.gear,5+3*i)!==z.gift)return false;
 }
 return !a.news||(a.shores[1].visited&&a.shores[0].way>=0);
}
const chronicle=new Map();
function register(id,title,lines,test){chronicle.set(id,{id,title,lines,test})}
register('intro','迟到的邮船',Story.intro,()=>true);
Story.chapters.forEach((c,i)=>{
 const q=()=>S.log.shores[i],z=()=>S.isles[i];
 const add=(id,title,lines,test)=>register(i+id,c.name+' · '+title,lines,test);
 add('shore','初访',c.explore,()=>q().visited);
 add('arrival',c.title,c.arrival,()=>sailing(i));
 c.lights.forEach((lines,n)=>add('light'+n,'第'+(n+1)+'盏灯',lines,()=>count(z().lights)>n));
 add('boss',seasons[i].boss,c.boss,()=>z().boss);
 add('depart','航门',c.departure,()=>i<2?S.unlocked>i:S.cleared);
 c.relics.forEach((r,n)=>{
   seasons[i].relics[n]=[r.name,r.entry.map(v=>v.text).join('')];
   add('relic'+n,r.name,r.entry,()=>bit(z().found,n));
 });
 add('gift',seasons[i].gear,c.gift,()=>z().gift);
 add('secret',c.secret.name,c.secret.entry,()=>q().secret);
 add('ask',c.side.name,c.side.start,()=>q().accepted);
 c.side.ways.forEach((w,n)=>{
   add('find'+n,w.place,w.find,()=>bit(q().finds,n));
   add('solve'+n,w.action,w.resolve,()=>q().way===n);
   add('after'+n,w.result,w.after,()=>q().way===n&&q().after);
 });
 c.echoes?.forEach((e,n)=>add('news'+n,e.result,e.entry,()=>S.log.news&&S.log.shores[0].way===n));
});
register('echo','青螺湾 · 回铃',Story.echo,()=>S.log.echo);
register('cottage','灯塔小屋',Story.cottage,()=>S.log.cottage);
register('short','归航 · '+Story.labels.short,Story.short,()=>bit(S.log.letters,0));
register('full','归航 · '+Story.labels.full,Story.full,()=>bit(S.log.letters,1));
Story.choice.ways.forEach((w,n)=>{
 register('reply'+n,w.action,w.reply,()=>S.log.decision===n);
 register('answer'+n,'望月礁 · '+w.action,w.echo,()=>S.log.decision===n&&S.isles[2].lights===7);
});
// The optional first delivery belongs to this game, independently of either ending.
const catDoor={x:190,y:265,type:'mail',label:'阿栗家的猫门'};
register('firstMail','试送第一封',[
 {speaker:'旁白',text:'奶奶坐在船头。阿澄把信往猫门里塞，没塞动。'},
 {speaker:'阿栗',text:'轻点，压着我尾巴了！'},
 {speaker:'旁白',text:'尾巴一缩，信滑了进去。门缝里伸出一只爪子，给阿澄的图盖了个梅花印。'},
 {speaker:'奶奶',text:'头一趟，挺准时。下一格填哪儿？'},
 {speaker:'阿澄',text:'先空着。明天我自己去量。'}
],()=>S.log.delivered);
function deliver(){
 if(S.stage!==0||!S.log.letters||len(hero,catDoor)>28)return;
 if(!S.log.delivered){
   S.log.delivered=true;particles(catDoor,'#ffdb8a',18);sfx('light');
 }
 playStory(['firstMail']);
}
function playStory(ids,next='',data={},header='',replay=false){
 const list=ids.filter(id=>chronicle.get(id)?.test());
 if(!list.length){if(next)openPanel(next,data);return}
 route=null;change();save();
 if(replay){openPanel('story',{list,next,data,header,replay,n:0});return}
 present(list,next,data,header);
}
function present(list,next,data,header){
 if(panel)closePanel();
 if(next==='choice'||next==='side'){subtitles=[];showLine();openPanel(next);return}
 if(next==='pets')openPanel(next,data);
 if(next==='gift'){unseenItem=true;note(hero,'+'+isle.gear,'#ffdd80',32)}
 if(next==='boss')note(hero,'+40','#ffe689',37);
 if(next==='relic')note(hero,'+'+isle.relics[data.i][0],'#ffd490',27);
 if(next==='ending'){
   labels=[];effects=[];hero.swingTimer=0;hero.swing=0;
 }
 speak(list,header);
}
// Compact field subtitles. The full script remains in the optional journal.
const moments={
 intro:[0,2,3], '0shore':[0], '0arrival':[0,7], '1arrival':[3,4], '2arrival':[2,3,4],
 '0light1':[2,3,4], '0light2':[1,2], '1light0':[1,3], '1light1':[1,3], '1light2':[1,3],
 '2light0':[1], '2light1':[2,3], '2light2':[1],
 '0boss':[2,4], '1boss':[2,4], '2boss':[1,3],
 '0depart':[3], '1depart':[0], '2depart':[5],
 '0gift':[1,2], '1gift':[0], '2gift':[1,2,3],
 echo:[1,2,4],cottage:[1],reply0:[0],reply1:[0],
 short:[0,1,2,6,8,9,11,12,13,14],full:[0,5,6,7,9,10,11,12,13,15,16],
 firstMail:[0,1,3,4]
};
let subtitles=[],reading=0;
function speak(ids,header=''){
 clearToast();
 const mobile=innerWidth<680;
 subtitles=ids.flatMap(id=>{
   const {lines}=chronicle.get(id);
   const selected=moments[id]||(/relic|find|solve/.test(id)?[0]:lines.map((_,n)=>n));
   return selected.flatMap(n=>{
     if(!lines[n])return [];
     const {speaker,text}=lines[n],parts=[];
     let rest=text;
     const limit=mobile?24:40;
     while(rest.length>limit){
       const cut=rest.slice(0,limit).search(/[。！？，、；][^。！？，、；]*$/);
       const at=cut>7?cut+1:limit;parts.push(rest.slice(0,at));rest=rest.slice(at);
     }
     return [...parts,rest].map(text=>({speaker,text,id}));
   });
 });
 if(header)subtitles.unshift({speaker:'',text:header,id:ids[0]});
 if(ids.includes('2arrival'))subtitles.splice(subtitles.findIndex(b=>b.id==='2arrival'),0,{speaker:'',text:'入夜，和阿栗一起靠岸',id:'2arrival'});
 for(const id of ['short','full'])if(ids.includes(id)){
   subtitles.splice(subtitles.findIndex(b=>b.id===id),0,{speaker:'',text:'归航 · '+Story.labels[id],id});
 }
 if(ids.includes('echo')&&S.unlocked>0)subtitles.splice(subtitles.findIndex(b=>b.id==='echo'),0,{speaker:'',text:'回想那天，湾口的雾还没散',id:'echo'});
 showLine();
}
function showLine(){
 const el=$('speech'),line=subtitles.shift();
 if(!line){el.hidden=true;el.textContent='';reading=0;tipKey='';return}
 const {speaker,text,id}=line;
 el.hidden=false;el.dataset.scene=id;el.className='';
 const face=speaker==='奶奶'?'<canvas id="nan" width="28" height="28"></canvas>':speaker==='阿澄'?icon('portrait',S.skin):speaker==='阿栗'?icon('npc'):'';
 const label=speaker&&speaker!=='旁白'?speaker:'';
 el.innerHTML=(id==='firstMail'?'<canvas id="card" width="240" height="48"></canvas>':'')+
   face+'<span>'+(label?'<b>'+label+'</b> ':'')+text+'</span>';
 hydrate(el);
 if($('nan'))grannyPortrait($('nan'));
 if($('card'))drawPostcard($('card'));
 reading=clamp(.95+text.length*.122,2.45,6.3);
}
function readTime(dt){
 if(reading<=0||panel&&!(panel==='pets'&&panelData.home))return;
 reading-=dt;
 if(reading<=0)showLine();else if(reading<.34)$('speech').className='hush';
}
function storyView(){
 const {list,header,n,replay}=panelData,clip=chronicle.get(list[0]);
 const {speaker,text}=clip.lines[n],last=n===clip.lines.length-1;
 const art=speaker==='奶奶'?'<canvas id="granny" width="28" height="28"></canvas>':speaker==='阿澄'?icon('portrait',S.skin):speaker==='阿栗'?icon('npc'):icon('lantern');
 const label=clip.id==='echo'&&S.unlocked>0?'回想那天，湾口的雾还没散':
   clip.id==='2arrival'?'入夜，和阿栗一起靠岸':clip.title;
 return (clip.id==='firstMail'?'<canvas id="postcard" width="240" height="48" aria-label="奶奶坐在船头，阿澄把信送到猫门。"></canvas>':'')+'<div class="spread"><b class="gold">'+(header||label)+'</b><small>'+ (n+1)+' / '+clip.lines.length+'</small></div>'+
  '<div class="verse"><span>'+art+'</span><div><h3>'+speaker+'</h3><p class="story">'+text+'</p></div></div>'+
  footer(button('skip',replay?'回到手札':'跳过本段'),action('read',last?(list.length>1?'下一段':'继续'):'下一句　›'));
}
function advance(skip=false){
 if(panel!=='story')return;
 const d=panelData,c=chronicle.get(d.list[0]);
 if(!skip&&++d.n<c.lines.length){renderPanel();return}
 d.list.shift();d.n=0;d.header='';
 if(d.list.length){renderPanel();return}
 closePanel();if(d.next)openPanel(d.next,d.data);else if(points(S))openPanel('level');
}
function journalView(){
 return '<p class="small">想重听哪一段？回看不影响这趟航程。</p><div class="duo">'+
 [...chronicle.values()].filter(c=>c.test()).map(c=>button('replay/'+c.id,c.title)).join('')+'</div>'+button('book','回到手札');
}
function startVoyage(){
 if(S.log.started||S.stage!==0)return;
 closePanel();S.log.started=true;
 enter(0,true);
 playStory(['0arrival'],'',{},S.log.shores.slice(1).some(q=>q.visited)?'今晨，出航以前':'');
}
function embark(){
 const i=S.stage;
 if(panel!=='sail'||!zone.boss||i>=2||len(hero,world.gate)>37)return;
 const first=S.unlocked===i,visit=!S.log.shores[i+1].visited;
 closePanel();S.unlocked=max(S.unlocked,i+1);enter(i+1,false,true);sfx('sail');
 if(first)playStory([i+'depart',...(visit?[(i+1)+'shore']:[]),(i+1)+'arrival']);
}
function dock(){
 const id=collected(S)===9?'full':'short',late=id==='full'&&S.log.letters===1;
 const first=!S.log.letters;
 if(!bit(S.log.letters,id==='full'?1:0)){shots=[];hero.inv=max(hero.inv,1.25)}
 S.cleared=true;S.log.letters|=id==='full'?2:1;
 sfx('final');playStory(first?['2depart',id]:[id],'ending',{},late?'同一夜，翻看通知背面':'');
}
function homecoming(){
 if(S.log.cottage){openPanel('pets',{home:true});return}
 S.log.cottage=true;playStory(['cottage'],'pets',{home:true});
}
function withEcho(id){
 const clips=[S.stage+id];
 if(S.stage===0&&zone.boss&&zone.gift&&!S.log.echo){S.log.echo=true;clips.push('echo')}
 return clips;
}
function chooseReply(n){
 if(panel!=='choice'||![0,1].includes(n)||S.log.decision!==-1||!S.isles[0].lights)return;
 S.log.decision=n;playStory(['reply'+n,'answer'+n]);
}
const shoreSpots=[
 [[210,365],[328,438],[538,326],[751,494]],
 [[285,445],[156,175],[709,231],[620,358],[454,202],[281,520]],
 [[166,321],[376,549],[895,205],[682,474]]
];
function shoreObjects(){
 const c=Story.chapters[S.stage],q=S.log.shores[S.stage],news=S.log.shores[0].way;
 const names=[c.side.npc,...c.side.ways.map((w,n)=>q.way===n?w.result:w.place),c.secret.name];
 if(c.echoes&&news>=0)names[4+news]=c.echoes[news].result;
 names.forEach((label,i)=>{
   const [x,y]=shoreSpots[S.stage][i];
   objects.push({x,y,type:'shore',label,i});
 });
}
function visit(o){
 const i=S.stage,q=S.log.shores[i];
 if(o.i===0){
   if(q.way>=0){q.after=true;playStory([i+'after'+q.way]);return}
   if(q.accepted)openPanel('side');
   else{q.accepted=true;playStory([i+'ask'],'side')}
 }else if(o.i<=2){
   q.finds|=1<<(o.i-1);playStory([i+'find'+(o.i-1)]);
 }else if(o.i===3){
   q.secret=true;playStory([i+'secret']);
 }else{
   S.log.news=true;playStory([i+'news'+(o.i-4)]);
 }
}
function sideView(){
 const q=S.log.shores[S.stage],c=Story.chapters[S.stage].side;
 return '<b>'+c.npc+' · '+c.name+'</b><small>'+c.start[0].text+'</small><div class="duo">'+
 c.ways.map((w,n)=>bit(q.finds,n)?action('resolve/'+n,w.action):button('walk/'+(n+1),'去查访 · '+w.place)).join('')+'</div>';
}
function resolveSide(n){
 const q=S.log.shores[S.stage],npc=objects.find(o=>o.type==='shore'&&o.i===0);
 if(panel!=='side'||!npc||len(hero,npc)>28||!q.accepted||q.way!==-1||![0,1].includes(n)||!bit(q.finds,n))return;
 q.way=n;objects=objects.filter(o=>o.type!=='shore');shoreObjects();
 particles(npc,'#ffca6a',22);sfx('light');playStory([S.stage+'solve'+n]);
}
function shoreLinks(){
 const q=S.log.shores[S.stage],c=Story.chapters[S.stage].side;
 const status=q.way>=0?c.ways[q.way].result:q.accepted?'查访 '+count(q.finds)+' / 2':'去见'+c.npc;
 return (S.stage===0&&S.log.letters?button('mail',S.log.delivered?'✓ 猫门 · 第一封已送到':'试送第一封 · 去猫门'):'')+'<h3>'+c.name+' · '+status+'</h3><div class="duo">'+objects.filter(o=>o.type==='shore').map(o=>{
   const done=[q.accepted,bit(q.finds,0),bit(q.finds,1),q.secret,S.log.news,S.log.news][o.i];
   return button('walk/'+o.i,(done?'✓ ':'')+o.label);
 }).join('')+'</div>'+Pets.links();
}
