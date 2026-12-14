/* 潮灯旅人 · TIDELIGHT   /   TECH-GAME-002  v001
   Design, code, pixel atlas and score are embedded for offline play. */
const $ = id => document.getElementById(id);
const {sin,cos,hypot,abs,round,floor,ceil,max,min,PI,atan2,random}=Math, TAU=2*PI;
const clamp=(v,a,b)=>max(a,min(v,b)), len=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const bearing=(a,b)=>atan2(b.y-a.y,b.x-a.x), unit=(a,r=1)=>({x:cos(a)*r,y:sin(a)*r});
const bit=(mask,i)=>!!(mask&(1<<i)), count=mask=>{let n=0;for(;mask;mask>>=1)n+=mask&1;return n};
const seasons=[
 {name:'青螺湾',roman:'I',moon:'晨潮',color:'#64efca',boss:'礁石巨蟹',loot:'贝壳',icon:'shell',gear:'贝铃',song:[62,66,69,71,73,76,78,81],
  start:'邮船一整夜都没靠岸。阿澄，我守着码头，你去点灯吧。桥边那只箱子，先打开看看。',quest:'今天退潮，沙滩上有几处亮闪闪的。拿灯照照，帮我找三枚贝壳吧。',thanks:'听见没？三枚贝壳一碰，和邮船的铃声一模一样。贝铃归你。',
  clear:'礁石裂开，露出船头的铜牌。阿澄拂去沙粒，认出了“枫渡”两个字。',hint:'看准红线，朝侧面滚开。等巨蟹停下，再追上去连斩。',
  relics:[['刻字螺','“阿澄收”。笔画歪了，最后一笔拖得好长。'],['风琴贝','贴在耳边，能听到三短一长的船铃声。'],['朱印蚌','壳里夹着一枚旧邮戳，红枫叶还在滴水。']]},
 {name:'枫渡',roman:'II',moon:'晚潮',color:'#ffbf71',boss:'赤翎枭',loot:'火羽',icon:'feather',gear:'枫羽扣',song:[57,60,64,67,69,72,76,79],
  start:'昨晚有只枭落在桅杆上，胸口还系着邮袋。我喊它，它就往东飞。',quest:'它换下的三根火羽还在岛上。捡回来，我给你的围巾做个扣子。',thanks:'你看，最小的一根羽毛还温着。枭去送信了，咱们也别落后。',
  clear:'邮袋里全是寄给守灯人的信。最底下压着一张湿漉漉的航图，尽头有弯紫色的月牙。',hint:'脚下冒出红圈就走开。等飞焰扑到面前，再放灯把它们冲散。',
  relics:[['炭笔翎','焦黑的羽尖在石上写得出字。有人拿它画了条船。'],['暮金羽','羽轴里藏着一张小纸条，上面写着“我等灯亮”。'],['双生翎','两片羽毛缠在一起，一片朝东，一片指向月亮。']]},
 {name:'望月礁',roman:'III',moon:'夜潮',color:'#deacff',boss:'溟渊章王',loot:'月珠',icon:'pearl',gear:'月盏',song:[55,59,62,66,67,71,74,78],
  start:'看到礁石上的绳结了吗？邮船在这里抛了锚。最后三盏灯，咱们一起点。',quest:'水里有三颗月珠。要是把它们都找齐，船上的人就能看见整个海湾。',thanks:'三颗月珠盛在盏里，像极了咱家门前的灯。把它带上，夜再长也不怕。',
  clear:'海面静了。灯下有根快磨断的缆绳，另一头系着那艘迟到的邮船。',hint:'章王发怒时会连放两波潮弹。接着留意脚下的红圈，触腕会拍下来三次。',
  relics:[['弦月珠','珠子沉甸甸的，里面映着一扇开着灯的窗。'],['潮眼珠','跟着它的亮光，一条断掉的锚链浮上水面。'],['满月珠','月光凑成一个地址，青螺湾，第一座灯塔。']]}
];
const foeNames={slime:'芽团',crab:'钳甲蟹',wisp:'引火灵'};
const gearNames=['佩剑','护衣','饰物'];
const inventory=[
 {slot:0,name:'旧铁剑',grade:0,atk:0,detail:'守灯人留下的剑，第三击能扫开身边的敌人。'},
 {slot:1,name:'帆布衫',grade:0,def:0,detail:'口袋缝得很深，正好装得下三枚贝壳。'},
 {slot:2,name:'水手结',grade:0,detail:'阿栗打的结。用力一拉，它会系得更紧。'},
 {slot:0,name:'碧浪剑',grade:1,atk:7,detail:'第三击额外造成 50% 攻击力的伤害。'},
 {slot:1,name:'海盐护衣',grade:1,def:2,hp:16,detail:'翻滚冷却缩短 0.25 秒。'},
 {slot:2,name:'贝铃',grade:1,detail:'每击败一个敌人，恢复 8 点生命。'},
 {slot:0,name:'流枫剑',grade:2,atk:12,detail:'每次挥剑后，潮灯冷却缩短 0.2 秒。'},
 {slot:1,name:'赤枫甲',grade:2,def:4,hp:26,detail:'生命低于一半时，再减免 25% 伤害。'},
 {slot:2,name:'枫羽扣',grade:2,atk:6,detail:'连斩的间隔缩短 12%。'},
 {slot:0,name:'逐月剑',grade:3,atk:17,detail:'第三击发出月弧，能穿过一排敌人。'},
 {slot:1,name:'月鳞甲',grade:3,def:6,hp:38,detail:'每瓶药水多恢复 20 点生命。'},
 {slot:2,name:'月盏',grade:3,detail:'每次放灯恢复 14 点生命。'},
 {slot:2,name:'信使罗盘',grade:1,atk:3,detail:'移动速度提高 15%。'}
];
const palette=[
 {name:'朱帆',price:0,detail:'第一趟出海的红围巾。'},
 {name:'晴汐',price:68,detail:'海水最浅的地方，是这个颜色。'},
 {name:'麦浪',price:128,detail:'枫渡的秋天，晾在肩上。'},
 {name:'星夜',price:0,detail:'寻回九件失物，点亮围巾上的星光。'}
];
const perks=[
 {name:'剑术',icon:'sword',text:'攻击力 +3，连斩和放灯都更有力。'},
 {name:'体魄',icon:'heart',text:'生命上限 +16，立刻再恢复 30 点生命。'},
 {name:'灯芯',icon:'lantern',text:'放灯额外造成 25% 攻击力的伤害，冷却缩短 0.25 秒。'}
];
const keys={bag:'B',book:'N',map:'M',pause:'Esc',atk:'J',lamp:'K',dash:'空格',potion:'Q',use:'E'};
const MAXLV=10, MAXPOT=9, RADIUS=94;
const expCost=l=>24+14*(l-1);
function island(){
 return {lights:0,chests:0,found:0,revealed:0,kills:0,boss:false,gift:false,coins:0};
}
function fresh(run=1,skins=1,skin=0){
 return {version:1,run,stage:0,unlocked:0,isles:[island(),island(),island()],
  lv:1,xp:0,perks:[0,0,0],coins:24,potions:3,honey:1,
  gear:7,equip:[0,1,2],skins,skin,hp:100,shield:0,cleared:false,
  x:null,y:null,elapsed:0,falls:0,opened:false,stamp:0};
}
function stat(s,equip=s.equip){
 const [v,a,c]=equip.map(i=>inventory[i]),[blade,heart,lamp]=s.perks;
 return {atk:11+2*(s.lv-1)+blade*3+(v.atk||0)+(c.atk||0),
 maxHp:100+8*(s.lv-1)+heart*16+(a.hp||0),def:a.def||0,
 speed:equip[2]===12?96.6:84, dashCD:equip[1]===4?.85:1.1,
 lampCD:4.25-lamp*.25, lampPower:2.1+lamp*.25, heal:equip[1]===10?20:0,
 swingCD:equip[2]===8?.88:1};
}
const slots=['sword','armor','charm'];
const points=s=>s.lv-1-s.perks.reduce((n,v)=>n+v,0);
const collected=s=>s.isles.reduce((n,i)=>n+count(i.found),0);
const rank=s=>min(s.run-1,4);
const formatDuration=n=>floor(n/60)+' 分 '+floor(n%60)+' 秒';
const storeKey='cn.ttl.tidelight.v1';
const settingKey=storeKey+'.options';
let sessionLocal=true;
function stored(k){try{return localStorage.getItem(k)}catch{sessionLocal=false;return null}}
function write(k,v){try{localStorage.setItem(k,v);return true}catch{sessionLocal=false;hudDirty=true;return false}}
function loadOptions(){
 const defaults={mute:false,music:true,shake:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,soft:false,guide:true};
 try{
   const old=JSON.parse(stored(settingKey));
   if(old)for(const k of Object.keys(defaults))if(typeof old[k]==='boolean')defaults[k]=old[k];
 }catch{}
 return defaults;
}
const options=loadOptions();
function digest(s){
 // Simple transport checksum; this is a local save, not a competitive leaderboard.
 let h=2166136261;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 return (h>>>0).toString(16).padStart(8,'0');
}
function encode(s){
 return JSON.stringify({game:'TIDELIGHT',data:s,checksum:digest(JSON.stringify(s))});
}
function decode(input){
 if(typeof input!=='string'||input.length>32000)throw Error('存档大小异常');
 const v=JSON.parse(input),s=v?.data,int=(n,end,lo=0)=>Number.isInteger(n)&&n>=lo&&n<=end;
 const ok=cond=>{if(!cond)throw Error('无法识别这份存档')};
 ok(v?.game==='TIDELIGHT'&&s?.version===1&&digest(JSON.stringify(s))===v.checksum);
 ok(int(s.run,1e6,1)&&int(s.unlocked,2)&&int(s.stage,s.unlocked)&&int(s.lv,MAXLV,1)&&int(s.xp,expCost(s.lv)-1));
 ok(int(s.coins,1e6)&&int(s.potions,MAXPOT)&&int(s.honey,MAXPOT)&&int(s.shield,35));
 ok(int(s.gear,8191,7)&&(s.gear&7)===7&&int(s.skins,15,1)&&(s.skins&1)&&int(s.skin,3)&&bit(s.skins,s.skin));
 const triple=(a,cond)=>Array.isArray(a)&&a.length===3&&a.every(cond);
 ok(triple(s.perks,v=>int(v,MAXLV-1))&&points(s)>=0&&triple(s.equip,(v,i)=>int(v,12)&&bit(s.gear,v)&&inventory[v].slot===i));
 ok(triple(s.isles,(z,i)=>z&&int(z.lights,7)&&int(z.chests,7)&&int(z.found,7)&&int(z.revealed,7)&&int(z.kills,4095)&&int(z.coins,1e6)&&
    typeof z.boss==='boolean'&&(!z.boss||z.lights===7)&&typeof z.gift==='boolean'&&(!z.gift||z.found===7)&&(i>=s.unlocked||z.boss)));
 ok(typeof s.cleared==='boolean'&&(!s.cleared||s.isles[2].boss)&&typeof s.opened==='boolean'&&int(s.falls,1e6));
 ok(int(s.hp,stat(s).maxHp)&&int(s.stamp,Number.MAX_SAFE_INTEGER)&&Number.isFinite(s.elapsed)&&s.elapsed>=0&&s.elapsed<1e9);
 ok([s.x,s.y].every(n=>n===null||Number.isFinite(n)));
 return s;
}
