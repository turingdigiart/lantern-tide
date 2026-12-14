/* TIDELIGHT | Original pixel atlas, archipelagos and animation. */
(() => {
'use strict';
const PI=Math.PI, TAU=PI*2, {sin,cos,abs,sqrt,floor,round,max,min,hypot}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)), P=([x,y])=>({x,y});
const W=1088,H=672, N=W*H, cache=[];
function stream(seed){
  let s=seed|0;
  return (a=0,b=1)=>{s=(Math.imul(1664525,s)+1013904223)>>>0; return a+(b-a)*s/4294967296}
}
function hash(x,y){
  let h=Math.imul(x,0x8da6b343)^Math.imul(y,0xd8163841);
  h=Math.imul(h^(h>>>16),0x9E3779B1); return ((h^(h>>>15))>>>0)/4294967296;
}
function noise(x,y,z){
  x/=z;y/=z;const u=floor(x),v=floor(y);let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b);
  return ((hash(u,v)*(1-a)+hash(u+1,v)*a)*(1-b)+(hash(u,v+1)*(1-a)+hash(u+1,v+1)*a)*b)-.5
}
// Terrain entries: centre x, centre y, x/y radii. Bridges: opposite pier centres.
// Paths: sandy trails through the foliage. Sites: hand-placed skyline and landmarks.
const chart=[
{spawn:[248,356],npc:[178,337],gate:[911,193],boss:[909,335],
lights:[[328,315],[549,124],[650,571]],chests:[[301,397],[686,165],[509,566]],hidden:[[134,396],[589,304],[790,508]],
enemies:[[366,365,0],[501,339,0],[572,410,1],[621,204,2],[484,148,0],[684,115,1],[634,515,0],[512,514,1],[755,566,2],[704,340,2],[862,442,1],[928,380,0]],
land:[[231,355,156,102],[335,349,66,58],[184,396,79,42],[278,414,70,46],[191,287,77,40],
 [592,358,125,86],[690,351,56,69],[615,402,64,52],[565,143,140,85],[653,150,105,69],[619,217,46,37],
 [644,550,192,81],[790,516,93,56],[905,332,134,142,2.45],[910,215,80,68],[873,439,62,61]],
bridges:[[377,356,501,356],[616,214,616,309],[572,416,572,506],[711,351,823,351],[860,435,860,514]],
paths:[[[98,365],[168,357],[188,343],[242,356],[293,352],[327,317]],[[250,357],[293,379],[301,397]],[[266,357],[333,359],[389,356]],
 [[495,356],[551,375],[611,351],[617,299]],[[610,352],[719,351]],[[550,376],[571,417]],[[620,235],[620,177],[558,130]],[[620,171],[684,161]],
 [[572,494],[597,535],[650,571]],[[593,529],[510,564]],[[643,566],[750,537],[853,515]],
 [[814,351],[871,326],[902,283],[911,193]],[[868,339],[862,453]]],
sites:[['tree',105,341,1.04],['tree',133,297,1.07],['tree',232,286,1.05],['tree',272,296,.84],
 ['tree',165,442,1.08],['tree',192,429,1.05],['tree',212,449,.87],['tree',338,415,.78],['bush',373,401,.85],['tree',367,328,.6],
 ['stone',295,311],['post',132,359],['sign',353,350],['barrel',140,333],['crate',203,328],['pot',195,338],['camp',230,388],
 ['stump',272,421],['log',195,403],['banner',133,330],['ruin',512,146],['ruin',582,124],['ruin',673,584],['ruin',618,570],['ruin',577,390],['ruin',960,237],['ruin',849,237]],
pier:[44,366,117,366],boat:[55,350]},
{spawn:[228,470],npc:[162,443],gate:[893,125],boss:[901,215],
lights:[[266,303],[635,170],[788,506]],chests:[[319,490],[86,175],[640,426]],hidden:[[141,508],[351,150],[947,420]],
enemies:[[309,404,0],[199,321,1],[154,207,2],[330,175,1],[428,227,0],[574,201,2],[650,269,1],[614,471,0],[706,461,2],[869,517,1],[947,303,2],[817,221,0]],
land:[[225,463,154,95],[258,362,84,105],[196,340,73,48],[176,184,133,80],[334,191,126,84],[262,121,84,48],
 [593,212,110,109],[655,256,71,76],[687,469,144,102],[849,483,140,104],[927,414,83,83],
 [898,224,141,117],[918,312,71,64],[891,133,76,60]],
bridges:[[228,216,228,321],[411,202,540,202],[620,287,620,421],[907,308,907,413],[341,468,600,468]],
paths:[[[102,468],[168,459],[232,470],[277,467],[360,468]],[[274,466],[298,481],[318,490]],[[233,469],[271,416],[248,374],[228,313],[261,306]],
 [[229,222],[192,187],[128,171],[85,175]],[[219,212],[297,215],[341,194],[424,202]],[[524,202],[597,199],[637,171]],[[589,198],[616,247],[620,303]],
 [[594,468],[642,446],[707,465],[788,506],[856,472],[907,392]],[[622,415],[639,445]],[[910,313],[897,193],[896,129]]],
sites:[['tree',142,389,1.05],['bush',106,434,.81],['tree',208,404,1.02],['tree',343,443,.82],['bush',359,458,.87],['tree',181,533,1.04],['tree',278,541,.95],
 ['pot',181,443],['barrel',131,440],['banner',129,430],['camp',222,505],['sign',275,409],['post',332,458],['ruin',267,333],['ruin',587,164],['ruin',677,180],['ruin',831,169],['ruin',950,164]],
pier:[39,468,117,468],boat:[55,452]},
{spawn:[201,295],npc:[137,270],gate:[894,408],boss:[883,499],
lights:[[428,143],[240,523],[825,174]],chests:[[270,326],[551,484],[948,118]],hidden:[[109,335],[676,331],[865,578]],
enemies:[[269,230,2],[376,187,1],[499,163,0],[220,468,1],[341,517,2],[454,465,0],[546,320,1],[617,225,2],[663,171,0],[950,178,2],[827,252,1],[952,526,0]],
land:[[201,289,146,89],[258,234,78,75],[331,178,123,73],[422,149,113,82],[283,509,140,74],[204,510,68,59],[453,483,156,77],
 [595,319,124,65],[544,379,82,61],[620,231,58,76],[727,158,123,79],[893,161,123,91],[832,221,75,71],
 [878,493,151,128],[914,411,87,54]],
bridges:[[221,345,221,466],[552,411,552,462],[492,173,669,173],[838,260,838,406],[556,473,772,473]],
paths:[[[84,297],[133,287],[200,295],[261,321]],[[201,296],[222,349]],[[206,292],[257,242],[318,182],[426,145],[501,173]],
 [[222,460],[239,524],[363,507],[446,478],[558,477]],[[552,478],[552,449]],[[552,420],[534,370],[563,316],[614,295],[620,234],[668,172]],
 [[659,173],[736,165],[826,175],[895,134],[942,119]],[[827,175],[838,265]],[[838,401],[863,433],[897,405]],[[762,474],[829,470],[873,435]]],
sites:[['tree',104,251,1],['tree',168,232,1.08],['tree',227,241,.89],['tree',150,363,.96],['tree',309,293,1.1],['pot',159,272],['crate',108,270],['banner',100,264],['sign',232,264],['camp',232,318],['ruin',386,155],['ruin',466,148],['ruin',262,543],['ruin',782,166],['ruin',865,189],['ruin',932,442]],
pier:[20,297,85,297],boat:[40,281]}
];
function map(stage=0){
 if(cache[stage])return cache[stage];
 const chartlet=chart[stage];
 const {land,bridges,paths,sites,pier,boat}=chartlet;
 const m={stage,w:W,h:H,bridges,paths,pier,boat};
 for(const k of ['spawn','npc','gate','boss'])m[k]=P(chartlet[k]);
 for(const k of ['lights','chests','hidden'])m[k]=chartlet[k].map(P);
 m.enemies=chartlet.enemies.map(p=>({...P(p),type:['slime','crab','wisp'][p[2]]}));
 const mask=new Uint8Array(N),solid=new Uint8Array(N),rng=stream(104+stage*11);
 for(const [cx,cy,rx,ry,n=2.3] of land){
  for(let y=cy-ry-14;y<=cy+ry+14;y++){
   const yy=(abs(y-cy)/ry)**n;
   for(let x=cx-rx-14;x<=cx+rx+14;x++){
    if(mask[y*W+x])continue;
    const dist=((abs(x-cx)/rx)**n+yy-1)*min(rx,ry)/n;
    if(dist<-12 || (dist<12 && dist<noise(x,y,40)*19+noise(x,y,17)*7+noise(x,y,7)*4+noise(x,y,3)*2))mask[y*W+x]=1;
   }
  }
 }
 for(const [a,b,c,d] of [...bridges,pier]){
   const dx=b===d?1:0,dy=1-dx;
   for(let y=b-15*dx;y<=d+15*dx;y++)for(let x=a-15*dy;x<=c+15*dy;x++)mask[y*W+x]=2;
 }
 for(let i=0;i<N;i++)solid[i]=mask[i]?0:1;
 function walk(x,y,r=0){
  x=round(x);y=round(y);r=round(r);
  if(x-r<0||y-r<0||x+r>=W||y+r>=H)return false;
  const i=y*W+x,diag=round(r*.707),v=diag*W;
  return !solid[i]&&(!r||!(solid[i-r]|solid[i+r]|solid[i-r*W]|solid[i+r*W]|solid[i-v-diag]|solid[i-v+diag]|solid[i+v-diag]|solid[i+v+diag]));
 }
 const props=[];
 for(const [type,x,y,s=1] of sites)props.push({type,x,y,s});
 props.push({type:'stall',x:m.npc.x,y:m.npc.y-8,s:1});
 const anchors=[m.spawn,m.npc,m.boss,m.gate,...m.enemies,...m.chests,...m.lights,...m.hidden];
 const d2=(a,b,x,y)=>(a-x)**2+(b-y)**2;
 const nearTrail=(x,y,d)=>paths.some(p=>p.some(([a,b],k)=>{
   if(!k)return false;
   let [c,e]=p[k-1],dx=c-a,dy=e-b;
   let f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);
   return d2(x,y,a+dx*f,b+dy*f)<d*d;
 }));
 for(let k=0;k<5500;k++){
   const x=floor(rng(12,W-12)),y=floor(rng(30,H-12));
   if(mask[y*W+x]!==1 || mask[(y-12)*W+x]===2 || mask[(y+12)*W+x]===2 || mask[y*W+x+12]===2 || mask[y*W+x-12]===2)continue;
   if(abs(x-m.spawn.x)<158&&abs(y-m.spawn.y)<108 || x<m.pier[2]&&abs(y-m.pier[1])<85)continue;
   const edge=!walk(x,y,19);
   if(!edge && rng()<.9)continue;
   if(nearTrail(x,y,27)||d2(x,y,m.boss.x,m.boss.y)<95*95||d2(x,y,m.gate.x,m.gate.y)<70*70||
     anchors.some(p=>d2(x,y,p.x,p.y)<30*30 || d2(x,y,p.x,p.y+28)<32*32)||
     props.some(p=>d2(x,y,p.x,p.y)<(p.type==='tree'?32:29)**2))continue;
   const v=rng();
   const type=v<.56?'tree':v<.63?'ruin':v<.68?'stump':v<.75?'log':v<.81?'stone':'bush';
   props.push({type,x,y,s:rng(.67,1.13)});
 }
 for(const q of props)if(q.type==='tree'&&anchors.some(p=>p.y<q.y&&q.y-p.y<55*q.s&&abs(p.x-q.x)<30*q.s+7))q.type='bush';
 for(const {type,x,y,s} of props){
  const [rx,ry,off]=({tree:[7*s,5*s,0],ruin:[7,5,0],stall:[27,8,12],crate:[6,5,0],barrel:[5,4,0],stone:[6,4,0],log:[8,4,0]})[type]||[0,0,0];
  if(!rx)continue;
  for(let yy=y-off-6*2;yy<=y-off+6*2;yy++)for(let xx=x-28;xx<=x+28;xx++)if(((yy-y+off)/ry)**2+((xx-x)/rx)**2<1)solid[yy*W+xx]=1;
 }
 Object.assign(m,{walk,mask,props,nearTrail});
 return cache[stage]=m;
}


// Pixel tools. Everything in the artist's grid, including the shore and shadows.
let g;
const surface=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
function on(c,paint){
 const save=g;g=c.getContext('2d');g.imageSmoothingEnabled=false;paint(g);g=save;return c;
}
function b(col,x,y,w=1,h=1){
 g.fillStyle=col;g.fillRect(round(x),round(y),round(w),round(h))
}
function l(col,x,y,u,v,d=1){
 x=round(x);y=round(y);u=round(u);v=round(v);
 let dx=abs(u-x),dy=-abs(v-y),sx=x<u?1:-1,sy=y<v?1:-1,err=dx+dy;
 g.fillStyle=col;
 while(true){g.fillRect(x,y,d,d);if(x===u&&y===v)break;const e=err*2;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}}
}
function path(col,pts,d=1){
 for(let k=2;k<pts.length;k+=2)l(col,pts[k-2],pts[k-1],pts[k],pts[k+1],d);
}
function poly(col,p){
 let top=Infinity,bot=-Infinity;
 for(let i=1;i<p.length;i+=2){top=min(top,round(p[i]));bot=max(bot,round(p[i]))}
 g.fillStyle=col;
 for(let y=top;y<=bot;y++){
   let xs=[];for(let j=0,k=p.length-2;j<p.length;k=j,j+=2){
    const a=p[k+1],z=p[j+1];
    if((a<=y&&z>y)||(a>y&&z<=y))xs.push(round(p[k]+(y-a)/(z-a)*(p[j]-p[k])))
   }
   xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)g.fillRect(xs[i],y,xs[i+1]-xs[i]+1,1);
 }
}
function e(col,x,y,rx,ry=rx){
 x=round(x);y=round(y);rx=round(rx);ry=round(ry);
 g.fillStyle=col;
 for(let i=-ry;i<=ry;i++){
  const d=round(rx*sqrt(max(0,1-i*i/((ry+.24)**2))));
  g.fillRect(x-d,y+i,d*2+1,1)
 }
}
function edge(col,x,y,w,h,d=1){
 b(col,x+d,y,w-2*d,h);b(col,x,y+d,w,h-2*d)
}
function shift(x,y,paint){g.save();g.translate(round(x),round(y));paint();g.restore()}
function fade(a,paint){const old=g.globalAlpha;g.globalAlpha*=a;paint();g.globalAlpha=old}
const atlases=new Map();
function cached(id,w,h,paint){
 if(!atlases.has(id))atlases.set(id,on(surface(w,h),paint));
 return atlases.get(id)
}
function spr(id,w,h,ox,oy,x,y,paint,scale=1){
 const c=cached(id,w,h,()=>shift(ox,oy,paint));
 g.drawImage(c,round(x-ox*scale),round(y-oy*scale),round(w*scale),round(h*scale))
}
function shine(x,y,r,c,a=.6){
 const img=cached('halo'+c,80,80,()=>{
  const q=g.createRadialGradient(40,40,0,40,40,40);q.addColorStop(0,c);q.addColorStop(.35,c+'75');q.addColorStop(1,c+'00');
  g.fillStyle=q;g.fillRect(0,0,80,80)
 });
 const blend=g.globalCompositeOperation;
 g.globalCompositeOperation='lighter';fade(clamp(a,0,1),()=>g.drawImage(img,round(x-r),round(y-r),round(r*2),round(r*2)));
 g.globalCompositeOperation=blend;
}
function twinkle(x,y,s,c='#ffffdf'){
 const a=max(1,round(s*.65));b(c,x-a,y,a*2+1);b(c,x,y-s,1,s*2+1);if(s>2)b(c,x-1,y-1,3,3)
}
function colors(p){return p.split(' ').map(s=>'#'+s)}
const ink='#172339',shadow='#19223755',wood=colors('30243a 563344 825042 ab6844 ca8650 e7aa67 f9d78b'),gold=colors('452539 89412e c06431 ec9a3c ffcd56 fff19a fffed1'),ice=colors('172b46 2a5065 487d8d 75b6b7 b4e3de e4fcdf fffff1');
const styles=[
{
 sea:'11496b 145c80 126f90 158ba1 19a8ac 30bdb5 69d9c3 99e9cc d2ffe0 f5ffed',
 turf:'155050 1f7060 309060 55ac5b 79be5c 97d568 b2dc69 d7e67e f4f3a3',
 soil:'563e43 844f45 af744b d8985c e5b775 f0ce87 f8db91 ffe7a2 fff2c7',
 rock:'183b45 2f5255 45696b 5e8682 80a293 a5b9a0 c5cfac e1dfb1',
 tree:'113b48 134c48 146451 178054 369950 5bb447 8ecd4c b9e163 dcea78',
 tree2:'143d49 19504c 136852 15805a 229d67 48b96b 77d369 a3da61 d2e97a',
 glint:'#68ffde',petal:'#fff8b3',aura:'#fdf485'},
{
 sea:'302952 433863 544673 615981 73768e 849199 a8b1ad dfc2a3 ffe1ae fff5d0',
 turf:'713e49 975342 ae693c c6853d d99a43 e4ae49 efbd54 fbd574 ffe79a',
 soil:'683545 914644 b66444 ce7950 e5915d f1ae6d fdca7f ffe195 ffefb9',
 rock:'372944 513747 715155 926565 b78d78 d2a789 e7bf91 f6d393',
 tree:'45223e 672840 8c323d b44038 d65a34 ed843e fba442 ffc950 fce676',
 tree2:'412347 6b2644 912f42 af3a3a dc4a37 f06837 ff873f feb153 ffd475',
 glint:'#ffdf87',petal:'#ff9c38',aura:'#ff9c68'},
{
 sea:'151836 1d2251 222967 2f3980 394890 5168ae 628fd2 7eb7d9 afe4ed e3fffe',
 turf:'242149 363673 414886 465798 536aa5 6e88b6 81a9c0 a9d1dc bceaf0',
 soil:'302850 46456d 525385 68669c 8b8fbc a0a9cd b0bfda ccd9e9 e9f3ee',
 rock:'1c2046 272957 383e73 47558c 636ca6 8297bf a3bad5 b3e3e7',
 tree:'1a193b 24205a 302971 41348b 5841a3 7559be 936ed1 b88fe7 edade9',
 tree2:'131b3b 202352 24316d 2d438b 335ea9 4679c1 6596cf 84bdd8 a2e4ed',
 glint:'#65edff',petal:'#ebacff',aura:'#a590ff'}
];
for(const s of styles)for(const k of ['sea','turf','soil','rock','tree','tree2'])s[k]=colors(s[k]);
const colorInt=h=>0xff000000|(parseInt(h.slice(5),16)<<16)|(parseInt(h.slice(3,5),16)<<8)|parseInt(h.slice(1,3),16);
function distanceField(data){
 const d=new Uint16Array(N);d.fill(1800);
 for(let i=W;i<N;i++){
   if(i%W===0||i%W===W-1)continue;
   const v=data[i];
   d[i]=min(v===data[i-1]?d[i-1]+3:0,v===data[i-W]?d[i-W]+3:0,
    v===data[i-W-1]?d[i-W-1]+4:1,v===data[i-W+1]?d[i-W+1]+4:1);
 }
 for(let i=N-W-1;i>=0;i--){
   if(i%W===0||i%W===W-1)continue;
   const v=data[i];
   d[i]=min(d[i],v===data[i+1]?d[i+1]+3:0,v===data[i+W]?d[i+W]+3:0,
    v===data[i+W+1]?d[i+W+1]+4:1,v===data[i+W-1]?d[i+W-1]+4:1);
 }
 for(let y=1;y<H-1;y++){d[y*W]=d[y*W+1]+3;d[y*W+W-1]=d[y*W+W-2]+3}
 for(let x=0;x<W;x++){d[x]=d[x+W]+3;d[N-1-x]=d[N-W-1-x]+3}
 return d;
}
function coast(m,st,rng){
 const {stage,mask}=m;
 const land=mask.map(n=>n===1?1:0);
 // The grass margin sits above a rock face and a narrow beach.
 const spans=[...m.bridges,m.pier];
 for(const [ax,ay,bx,by] of spans){
  for(let y=ay-18;y<=by+18;y++)for(let x=ax-18;x<=bx+18;x++){
   const i=x+y*W;
   if(mask[i]===2){
    const near=ay===by? W:1;
    if(land[i-near*16]||land[i+near*16])land[i]=1;
   }
  }
 }
 const dist=distanceField(land),road=new Uint8Array(N);
 for(const line of m.paths)for(let j=1;j<line.length;j++){
  const [ax,ay]=line[j-1],[bx,by]=line[j],n=hypot(bx-ax,by-ay);
  for(let k=0;k<=n+1;k+=2){
   const x=round(ax+(bx-ax)*k/n),y=round(ay+(by-ay)*k/n);
   for(let v=-16;v<=16;v++)for(let u=-16;u<=16;u++){
    const i=(y+v)*W+x+u;
    road[i]=max(road[i],255-u*u-v*v)
   }
  }
 }
 const image=g.createImageData(W,H),pixels=new Uint32Array(image.data.buffer);
 const sea=st.sea.map(colorInt),grass=st.turf.map(colorInt),sand=st.soil.map(colorInt),rock=st.rock.map(colorInt);
 const grassField=new Uint8Array(N),beach=new Uint8Array(N),wave=[],foam=[];
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const d=dist[i]/3, a=noise(x,y,18),f=noise(x,y,7),q=noise(x,y,3),j=hash(x,y)-.5;
  if(!land[i]){
    const wav=noise(x,y*1.8,35)*15+noise(x,y*2,10)*6+noise(x,y*3,5)*3+q*.8;
    const h=d+wav*(.5+min(d/20,.8));
    let k=h>112?0:h>84?1:h>59?2:h>35?3:h>20?4:h>9?5:h>4?6:7;
    
    if(d<1.35+j&&y>10&&y<H-10&&x>10&&x<W-10)k=8;
    if(mask[i]!==2&&(d<1.2||abs(d+wav*.22-5)<.9)&&j>.28&&x>10&&x<W-10&&y>10&&y<H-10)foam.push([x,y,rng(0,TAU)]);
    if(mask[i]!==2&&d>4&&j>.495)wave.push([x,y,rng(0,TAU),rng(1,7),k]);
    if(d>3&&d<12&&mask[i-W*3]===1&&k<8)k-=1;
    pixels[i]=sea[k];
  }else{
    const threshold=14+noise(x,y,60)*15+a*4+f*2+q;
    const shade=a*2+f*.9+q*.7+j*.36+noise(x,y,67)*2;
    const path=road[i]+(a*74+f*56+q*48+j*18);
    const h=d-threshold;
    let k;
    if(h<0){
      k=clamp(floor(6+shade),4,7);
      if(d<1.1+j)k=7;
      if(d<.5&&land[i-W])k=3;
      pixels[i]=sand[k];beach[i]=k;
    }else if(path>181){
      k=clamp(round(5.45+shade*.85),3,7);
      if(path<196)k=4;
      pixels[i]=sand[k];beach[i]=k;
    }else{
      k=clamp(round(4.25+shade),2,6);
      if(path>146||h<3)k=5+(f>0?1:0);
      if(h<1)k=2;
      pixels[i]=grass[k];grassField[i]=k;
    }
  }
 }
 // Cut a shallow terraced escarpment along southern and western edges.
 for(let y=H-22;y>=14;y--)for(let x=10;x<W-10;x++){
   const i=y*W+x;
   if(!grassField[i]||grassField[i+W]||road[i]>90||mask[i]===2)continue;
   let drop=clamp(round(6+noise(x,y,47)*9+noise(x,y,13)*3),3,11);
   const stone=hash(floor((x+noise(x,y,15)*5)/7),floor(y/20)),cut=hash(x,y);
   for(let j=drop;j>=1;j--){
    const z=i+j*W;if(!land[z]||grassField[z]||road[z]>82)continue;
    let k=stone<.12?1:stone<.48?2:3;
    if(j>drop-1)k=1;
    if(j<3)k=2;
    pixels[z]=(j===1?grass[2]:j===2?grass[1]:j===3&&cut>.6?grass[0]:j>drop-2?sand[k]:sand[k+(cut>.8?1:0)]);
    beach[z]=0;
   }
 }
 g.putImageData(image,0,0);
 return {land,dist,grassField,beach,road,wave,foam}
}
function grassTuff(x,y,st,rng,k=4){
 const a=st.turf;
 b(a[max(1,k-2)],x-2,y,5);b(a[k-1],x-3,y-1,2);b(a[k-2],x+1,y-1,2);
 b(a[k-1],x,y-2,1,2);b(a[k+1],x,y-3);
 b(a[k+1],x-3,y-2);b(a[k+1],x+2,y-2);if(rng()<.4)b(a[k+1],x+3,y-3)
}
function blossom(x,y,st,rng,c){
 const k=st.turf;
 b(k[1],x,y-3,1,4);b(k[2],x-2,y-1,2);b(k[6],x+1,y-2,2);
 const col=c||['#fff4c3','#ffc44d','#f77b59','#ffeeb3',st.petal][floor(rng(0,5))];
 b(col,x-1,y-4,3);b(col,x,y-5,1,3);b('#f6ab52',x,y-4)
}
function stone(x,y,s,st,rng){
 const k=st.rock,h=floor(s*.73);
 e('#273d4559',x+2,y-1,s+1,max(1,s*.38));e(k[0],x,y-floor(h*.6),s,h*.64);
 e(k[2],x,y-floor(h*.6)-1,s-1,h*.57);e(k[4],x-1,y-h,s*.74,h*.38);e(k[5],x-2,y-h-1,s*.58,h*.27);
 b(k[6],x-s*.5,y-h*1.23,s*.74);if(s>5){b(k[3],x-s+2,y-h*.55,3,2);b(k[1],x+s*.6,y-h*.55,2,2)}
}
function meadow(m,st,rng,fields){
 const {land,dist,grassField:field,beach,road}=fields;
 for(let j=0;j<101000;j++){
  const x=floor(rng(12,W-12)),y=floor(rng(12,H-12)),i=y*W+x;
  const k=field[i],d=dist[i]/3;
  if(k){
    const r=rng();
    if(r<.10)grassTuff(x,y,st,rng,max(3,k));
    else if(r<.114){
      const color=['#ffffbd','#f7906e','#ffe056','#fffdda',st.petal][floor(rng(0,5))];
      for(let z=0;z<4;z++)blossom(x+rng(-5,5),y+rng(-3,3),st,rng,color)
    }else if(r<.13){
     for(let t=0;t<3;t++)b(st.turf[max(0,k-2)],x+rng(-2,2),y-rng(0,3),1,2)
    }else if(r<.16)stone(x,y,rng(1.5,3),st,rng);
    else b(st.turf[clamp(k+(r<.58?1:-1),1,7)],x,y,rng(1,3),1);
  }else if(beach[i]){
    const r=rng();
    if(r<.04){
      const w=rng(1.5,4.4);e(st.soil[3],x,y,w,1);e(st.soil[6],x-1,y-1,w-.6,1);b(st.soil[8],x-2,y-2,w)
    }else if(r<.062&&d>6&&road[i]<166)grassTuff(x,y,st,rng);
    else if(r<.42)b(st.soil[clamp(beach[i]+(r<.22?-1:1),2,7)],x,y,rng(1,2.5));
    else if(r<.44&&d<10){b('#ec8156',x-2,y,5,1);b('#f6a775',x,y-2,1,3);b('#eb694e',x-1,y+1);b('#eb694e',x+1,y+1)}
  }else if(!land[i]&&d>10&&d<42&&rng()<.016&&m.mask[i]!==2){
    const r=rng(3,10);
    fade(.34,()=>{
     e(st.sea[2],x,y,r,r*.51);
     for(let k=0;k<7;k++){
      const xx=x+rng(-r+1,r-1),yy=y+rng(-3,3);
      b(st.sea[3],xx,yy,rng(2,4),2);b(st.sea[7],xx-1,yy-1,rng(1,3));
     }
    })
  }
 }
 for(const p of [...m.lights,m.gate]){
  const {x,y}=p,r=p===m.gate?43:25;
  for(let j=0;j<(r>30?2:1);j++){
    const R=r-j*11,n=r>30?19:14;
    for(let i=0;i<n;i++){
     const a=(i+rng(-.09,.09))*TAU/n,h=.43*TAU/n;
     if(rng()<.15)continue;
     const tile=[x+(R-7)*cos(a-h),y+(R-7)*.6*sin(a-h),x+R*cos(a-h),y+R*.6*sin(a-h),x+R*cos(a+h),y+R*.6*sin(a+h),x+(R-7)*cos(a+h),y+(R-7)*.6*sin(a+h)];
     const c=floor(rng(4,7));poly(st.rock[2],tile.map((v,j)=>j%2?v+2:v));poly(st.rock[c],tile);
     b(st.rock[c-1],tile[0],tile[1],3);
    }
  }
 }
}
function bollard(x,y,st){
 const a=wood;b(a[0],x-3,y-14,7,16);b(a[1],x-2,y-14,5,15);b(a[3],x-2,y-13,3,14);b(a[5],x-1,y-10,1,10);
 e(a[0],x,y-14,3,2);e(a[5],x,y-14,2,1);b(a[3],x,y-14);b(a[0],x-3,y-8,7,3);b(a[6],x-3,y-8,6);b(a[4],x-3,y-7,6)
}
function bridge(span,st,rng,pier=false){
 const [ax,ay,bx,by]=span,hor=ay===by,len=bx-ax+by-ay;
 function slab(col,x,y,w,h){if(hor)b(col,ax+x,ay+y,w,h);else b(col,ax+y,ay+x,h,w)}
 slab('#092f405e',0,-13,len,36);slab('#0c2d386c',1,-15,len,34);
 for(const yy of [-14,11]){
  slab(wood[0],0,yy,len,7);slab(wood[1],1,yy,len-2,5)
 }
 slab(wood[1],0,-15,len,31);
 for(let u=0;u<len;u+=6){
   const d=floor(rng(-1,2)),w=32+floor(rng(-1,2)),k=rng()<.53?3:4;
   slab(wood[0],u,-16+d,6,w+2);slab(wood[k],u,-16+d,5,w);slab(wood[5],u,-16+d,1,w-1);
   slab(wood[6],u,-16+d,4,1);slab(wood[2],u,-16+d+w-2,5,2);
   slab(wood[k-1],u+2,rng(-12,4),1,rng(4,12));
   slab(wood[k+1],u+3,rng(-10,6),1,rng(4,9));
   for(const v of [-12,12])slab(wood[1],u+2,v,1,1);
 }
 const n=max(1,round(len/30));
 for(const edge of [-1,1]){
   if(pier&&edge<0)continue;
   let prev;
   for(let j=0;j<=n;j++){
    const z=round(len*j/n),x=hor?ax+z:ax+edge*16,y=hor?ay+edge*16:ay+z;
    if(prev){
     const [u,v]=prev;
     const rope=[u,v-7,(x+u)/2,(v+y)/2-4,x,y-7];
     path(wood[0],rope,2);path(wood[5],rope);bollard(u,v,st)
    }
    bollard(x,y,st);prev=[x,y]
   }
 }
}
function world(m){
 if(m.painted)return m.painted;
 const st=styles[m.stage],rng=stream(419+m.stage*909),img=surface(W,H);
 let f;
 on(img,()=>{
  f=coast(m,st,rng);
  meadow(m,st,rng,f);
  m.bridges.forEach(p=>bridge(p,st,rng));bridge(m.pier,st,rng,true);
 });
 const {wave,foam}=f,shoal=[];
 for(let i=0;i<1800;i++){
  const x=floor(rng(20,W-20)),y=floor(rng(20,H-20)),ix=y*W+x;
  if(!f.land[ix]&&f.dist[ix]>65&&f.dist[ix]<200&&m.mask[ix]===0&&rng()<.24)shoal.push([x,y,rng(0,TAU),rng()<.5?-1:1]);
 }
 return m.painted={img,wave,foam,shoal}
}
function ocean(m,view,t){
 const st=styles[m.stage],{img,wave,foam,shoal}=world(m),{camX:X,camY:Y,w,h}=view;
 if(X<0||Y<0||X+w>W||Y+h>H)b(st.sea[1],X,Y,w,h);
 const ax=max(0,X),ay=max(0,Y),u=min(X+w,W)-ax,v=min(Y+h,H)-ay;
 if(u>0&&v>0)g.drawImage(img,ax,ay,u,v,ax,ay,u,v);
 const far=(x,y)=>x<X-24||y<Y-20||x>X+w+24||y>Y+h+20;
 for(const [x,y,p,s,c] of wave){
  if(far(x,y))continue;
  const wave=sin(2.5*t+p),tide=sin(t*1.4+x*.02+y*.1),q=x+wave*2,r=y+tide;
  if(wave<-.5)continue;
  b(st.sea[min(8,c+(wave>.65?2:1))],q,r,s*(.45+wave*.45));
  if(wave>.85&&s>5&&tide>0)twinkle(q,r,wave>.95?2:1,st.sea[9]);
 }
 for(const [x,y,p] of foam){
  if(far(x,y))continue;
  const crest=sin(t*2.35+x*.06+y*.09+p*.22);
  if(crest>.04)b(st.sea[crest>.6?9:8],x+sin(p+t),y,crest*3+1);
 }
 for(const [x,y,p,s] of shoal){
  if(far(x,y))continue;
  const q=t*.5+p,a=x+sin(q)*12*s,c=y+cos(q*.7)*7;const dx=cos(q)*s>0?1:-1;
  const col='#122c507a';
  e(col,a,c,3,1);b(col,a-4*dx,c+round(sin(7*t+p))-1,1,3);b('#b7fadc6d',a,c-1,2);
 }
}


function shade(x,y,w,h){
 e('#0b1a3878',x,y,w,h);e('#101e3970',x,y,w*.69,h*.72)
}
function crown(c,x,y,rx,ry,k,rng){
 // Stacked, hand-coloured leaf clusters. Highlights come from the upper left.
 const leaf=(i,a,b,w,h)=>e(c[clamp(i,0,8)],a,b,w,h);
 leaf(k-3,x,y+1,rx+1,ry+1);
 leaf(k-2,x-1,y,rx,ry);
 for(let j=0;j<11;j++){
   const q=(j+rand())/11*TAU,p=x+cos(q)*rx*.8,r=y+sin(q)*ry*.77,v=rng(.25,.43);
   leaf(k-3,p,r+1,rx*v,ry*v);
   leaf(k-2,p-1,r,rx*v,ry*v);
 }
 leaf(k-1,x-2,y-1,rx*.83,ry*.78);
 leaf(k,x-3,y-3,rx*.75,ry*.64);
 for(let j=0;j<24;j++){
  const q=rng(0,TAU),a=sqrt(rng()),u=x+cos(q)*a*rx,v=y+sin(q)*a*ry;
  const light=(-.41*(u-x)/rx-.69*(v-y)/ry);
  const base=round(k-1+2.6*light+rand()*.7);
  const w=rng(1,3.1),h=rng(1,2.6);
  leaf(base-1,u,v+1,w+.6,h+.5);leaf(base,u-1,v,w,h);
  if(rand()>.32)b(c[clamp(base+1,0,8)],u-1,v-h,round(w*.8)+1);
  if(rand()>.69)b(c[clamp(base+1,0,8)],u-3,v,1,2);
 }
 function rand(){return rng()}
}
function trunk(st,rng){
 const a=wood,R=st.rock;
 poly(ink,[-5,-30,4,-30,5,-10,9,-5,14,-3,13,0,7,-1,9,1,8,3,2,1,-2,1,-9,4,-8,0,-13,1,-11,-3,-6,-7,-4,-14]);
 poly(a[1],[-4,-30,3,-30,4,-9,8,-4,12,-2,6,-2,7,1,1,0,-3,1,-7,3,-7,-2,-11,0,-5,-6,-3,-14]);
 poly(a[2],[-4,-24,0,-22,1,-13,0,-10,0,-3,-3,0,-4,-1,-7,0,-4,-8]);
 path(a[3],[-4,-9,-6,-4,-9,-2]);path(a[4],[-1,-10,-3,-4,-3,-2]);b(a[3],0,-7,1,3);
 path(a[3],[2,-12,3,-8,6,-5]);path(a[4],[5,-4,9,-2]);
 path(ink,[-4,-11,-11,-18,-16,-26],4);path(a[2],[-4,-11,-11,-19,-15,-24],2);path(a[3],[-5,-12,-10,-18,-12,-22],1);
 path(ink,[0,-12,11,-20,16,-23],4);path(a[1],[2,-11,12,-19,16,-21],2);
 b(st.turf[1],-4,-5,3,2);b(st.turf[4],-5,-6,2,2);b(st.turf[5],-4,-7,2);
 grassTuff(-8,2,st,rng);grassTuff(6,1,st,rng)
}
function foliage(st,type,seed){
 const rng=stream(seed*521+1998),c=seed%3?st.tree:st.tree2;
 if(type==='tree'){
  trunk(st,rng);
  e(c[0],0,-33,25,20);e(c[1],0,-41,24,16);
  for(const [x,y,w,h,k] of [
   [7,-21,11,8,3],[-12,-20,10,7,4],[22,-26,10,8,3],[-23,-26,10,8,4],
   [-2,-25,13,9,4],[20,-36,11,10,4],[-19,-37,12,10,5],[11,-41,12,9,4],[-3,-34,12,10,5],
   [10,-51,12,9,5],[-14,-48,13,10,6],[-2,-47,11,10,6],[-3,-57,12,8,7]
  ])crown(c,x+rng(-3,3),y+rng(-2,2),w,h,k,rng);
  for(let i=0;i<11;i++){
    const x=rng(-24,24),y=rng(-46,-23);
    const fruit=seed%5===0||c===st.tree2&&i<4;
    if(fruit){b('#5c3a37',x-1,y,3,3);b(st===styles[2]?'#eb8bd7':'#f4924c',x-1,y-1,3,3);b('#ffe9a4',x-1,y-1)}
  }
  if(seed%2){
   for(const [x,y,s] of [[-19,-24,10],[23,-23,6],[-14,-20,5]]){
    path(c[1],[x,y,x,y+4,x-2,y+s],1);
    for(let i=0;i<4;i++){const a=i%2?1:-1;b(c[3+i%2],x+a-1,y+1+i*2,2,2);b(c[4+i%2],x+a-1,y+1+i*2)}
   }
  }
 }else{
  crown(c,7,-6,8,5,4,rng);crown(c,-8,-6,7,5,4,rng);crown(c,0,-10,8,7,5,rng);
  grassTuff(-6,0,st,rng);grassTuff(5,1,st,rng)
 }
}
function crystal(x,y,h,c){
 const w=h*.27;
 poly(ink,[x-w,y-h*.6,x,y-h-2,x+w,y-h*.7,x+w*.8,y,x-w*.8,y]);
 poly(c[3],[x-w+1,y-h*.6,x,y-h,x+w-1,y-h*.7,x+w*.8-1,y-1,x-w*.8+1,y-1]);
 poly(c[5],[x-w+1,y-h*.6,x,y-h,x+1,y-h*.56,x-1,y-3,x-w+1,y-7]);
 path(c[6],[x-w+1,y-h*.6,x,y-h,x+1,y-h*.54,x+w-1,y-h*.7]);b(c[6],x,y-h*.57,1,h*.3)
}
function ancient(st,seed,stage){
 const a=st.rock,c=st.tree,rng=stream(277+seed),h=26+floor(rng(0,10));
 b(ink,-9,-5,19,6);b(a[2],-8,-5,17,5);b(a[4],-8,-5,12,4);b(a[6],-8,-5,12);
 b(ink,-7,-h,15,h-4);b(a[2],-6,-h+1,13,h-6);b(a[4],-6,-h+1,9,h-6);b(a[5],-6,-h+1,2,h-6);
 for(let i=5;i<h-1;i+=8){b(a[1],-6,-i,13,1);b(a[6],-6,1-i,9);b(a[2],3,-i,1,3)}
 if(seed%2){
  b(ink,-9,-h-4,19,7);b(a[3],-8,-h-3,17,5);b(a[5],-8,-h-3,12,5);b(a[6],-7,-h-4,12,2)
 }
 path(a[2],[2,-h+4,-1,-h+8,1,-h+9,-5,-h+14]);b(a[3],-1,-h+9,2,2);
 for(let j=0;j<8;j++){
  const x=rng(-6,5),y=-h+rng(-4,2);
  b(c[2],x,y,3,rng(3,9));b(c[4],x,y-1,3,4);b(c[6],x,y-2,3)
 }
 for(let j=0;j<5;j++)stone(rng(-11,11),rng(-1,1),rng(1,4),st,rng);
 if(stage===2){crystal(-5,0,18,ice);crystal(1,2,11,ice)}
}
function barrel(x,y){
 const a=wood;
 edge(ink,x-6,y-13,13,14,2);edge(a[2],x-5,y-12,11,12);b(a[4],x-4,y-10,6,10);b(a[5],x-3,y-9,1,8);b(a[2],x,y-10,1,10);
 for(const v of [-9,-4]){
  b(ink,x-6,y+v,13,3);b(ice[2],x-5,y+v,11,2);b(ice[4],x-5,y+v,6);b(ice[5],x-4,y+v,2)
 }
 e(ink,x,y-13,5,2);e(a[5],x,y-13,4,1);b(a[3],x-2,y-13,5)
}
function crate(x,y){
 const a=wood;
 b(ink,x-7,y-14,15,15);b(a[2],x-6,y-13,13,13);b(a[5],x-6,y-13,13,2);b(a[4],x-5,y-12,1,12);b(a[3],x+5,y-12,1,12);
 b(a[3],x-2,y-11,1,10);l(a[1],x-5,y-10,x+4,y-1,2);l(a[4],x-4,y-10,x+4,y-2,2);l(a[5],x-4,y-10,x+4,y-2);b(a[4],x-5,y-2,10)
}
function pot(x,y){
 const a=gold;
 e(ink,x,y-4,5,5);e(a[1],x,y-4,4,4);e(a[3],x-1,y-5,3,3);b(ink,x-3,y-11,7,4);b(a[2],x-2,y-10,5,2);b(a[4],x-2,y-9,4);b(a[5],x-2,y-6,2,2)
}
function sign(){
 b(ink,-2,-21,5,22);b(wood[3],-1,-20,3,20);b(wood[5],-1,-20,1,20);
 poly(ink,[-11,-19,7,-19,13,-14,7,-8,-11,-8]);
 poly(wood[3],[-10,-18,7,-18,11,-14,7,-9,-10,-9]);b(wood[5],-10,-18,17);
 path('#ffe6a3',[-6,-14,6,-14,3,-17],2);l('#ffe6a3',6,-14,3,-11,2)
}
function lantern(x,y,a=gold){
 b(ink,x-2,y-6,5,13);edge(ink,x-4,y-4,9,9);edge(a[2],x-3,y-3,7,7);b(a[4],x-2,y-3,5,6);b(a[5],x-2,y-2,4,5);b(a[6],x-1,y-2,2,4);
 b(a[3],x-2,y-5,5);b(a[4],x-1,y+5,3);b(a[1],x,y+6,1,3)
}
function stall(stage){
 const roof=stage===0?colors('342239 8e3141 bf3c3b ea5a41 fa854e f9ad5f'):stage===1?colors('322445 14505a 19656b 1c8270 40ae7a 86db85'):colors('201b43 372866 633e99 8555ac a672ce e492e6');
 const cloth=colors('774439 b36343 d9975f e9bd79 fde094 fff1b3');
 const a=wood;
 // Open-sided travelling stand.
 poly(ink,[-30,-38,30,-38,27,0,-27,0]);
 b(a[0],-25,-33,51,32);b(a[1],-20,-31,41,23);
 for(let i=-23;i<=24;i+=6){b(a[0],i,-28,1,21);b(a[2],i+1,-27,1,18)}
 for(const i of [-25,22]){
  b(ink,i-1,-42,6,44);b(a[3],i,-42,4,42);b(a[4],i,-42,1,42);b(a[6],i,-42,3)
 }
 b(a[0],-23,-18,45,3);b(a[3],-22,-18,44);b(a[5],-19,-18,16);
 for(let j=0;j<7;j++){
   const x=-16+j*5,y=-19-(j%3)*1;
   b(ink,x-2,y-3,5,5);b((j%2?ice:gold)[3],x-1,y-3,3,4);b((j%2?ice:gold)[5],x-1,y-3,1,2);b(gold[3],x,y-5,1,2)
 }
 b(ink,-26,-10,53,11);b(a[2],-25,-9,51,9);b(a[4],-25,-9,51,2);b(a[5],-24,-9,48);
 for(let i=-22;i<26;i+=6){b(a[1],i,-6,1,6);b(a[3],i+1,-6,2,5)}
 for(const i of [-18,14]){
  const color=i<0?gold:ice;
  for(let j=0;j<4;j++){
    const x=i+j*3,y=-11-(j%2)*2;
    b(ink,x-1,y-3,5,5);b(color[3],x,y-3,3,4);b(color[5],x,y-3,2);b(color[2],x+1,y-5,1,2)
  }
 }
 // Alternating canvas strips with scalloped hems.
 poly(ink,[-33,-35,-21,-52,21,-52,33,-35,32,-26,-32,-26]);
 for(let j=0;j<9;j++){
   const x=-31+j*7,s=-20+j*4.5,c=j%2?cloth:roof;
   poly(c[3],[s,-50,s+4.5,-50,x+7,-34,x,-34]);
   poly(c[4],[s,-50,s+3.2,-50,x+5,-34,x,-34]);l(c[5],s,-49,x,-35);
   b(c[5],x,-35,7);b(c[1],x,-34,7,7);b(c[2],x,-33,6,6);b(c[3],x,-33,5,4);
   b(ink,x,-29,7,2);b(ink,x+1,-27,5,2);b(c[2],x+1,-29,5,2);b(c[2],x+2,-27,3,1);
 }
 b(ink,-23,-53,47,3);b(a[5],-22,-52,45);b(a[2],-16,-52,6);b(a[2],11,-52,5);
 b(ink,-2,-60,5,11);b(a[3],-1,-59,3,10);
 for(const x of [-29,29]){
  b(a[0],x,-25,1,6);lantern(x,-18);b(roof[3],x,-10,1,4)
 }
 // Brass emblem of a shell.
 e(ink,0,-40,8,7);e(gold[3],0,-40,7,6);e(a[1],0,-40,6,5);
 for(let i=-2;i<=2;i++)l(gold[i===0?6:4],0,-37,i*2,-43+abs(i),1);
 b(gold[5],-2,-37,5);b(gold[4],-1,-36,3)
}
function pennant(x,y,t,stage){
 b(ink,x-1,y-34,4,35);b(wood[3],x,y-33,2,33);b(wood[5],x,y-33,1,31);
 b(gold[4],x,y-34,2,2);b(gold[5],x,y-35,2);
 const col=stage===0?'#dd4b3e':stage===1?'#25a17d':'#8965d8';
 for(let i=0;i<18;i++){
  const v=round(sin(t*4-i*.42)*1.5),u=y-31+v;
  b(ink,x+2+i,u-1,1,12-(i>11?i-11:0));b(col,x+2+i,u,1,10-(i>11?i-11:0));b('#ffb573',x+2+i,u);
  if(i>3&&i<10)b('#fff2bf',x+2+i,u+2+abs(i-7),1,max(1,6-2*abs(i-7)));
 }
}
function boat(m,t){
 let [x,y]=m.boat;const A=wood;
 if(m.stage===0)x-=6;
 e('#1348616b',x+3,y-2,28,9);
 b('#a4eee2',x-18,y+1,15);b('#d0f9df',x+5,y+3,17);b('#a1eee1',x-26,y+1,4);
 spr('skiff',72,68,36,61,x,y+sin(t*2),()=>{
  const rim=[-29,-16,-20,-12,17,-12,31,-18,28,-9,20,-2,-16,-2,-25,-7];
  poly(ink,rim);poly(A[2],[-27,-14,-20,-11,17,-11,29,-16,26,-9,20,-3,-16,-3,-24,-7]);
  poly(A[4],[-25,-11,-19,-9,17,-9,27,-13,24,-8,19,-5,-17,-5]);
  path(A[6],[-27,-14,-21,-11,18,-11,29,-16]);path(A[1],[-24,-9,-18,-7,19,-7,26,-11]);
  for(let k=-15;k<=20;k+=6)b(A[1],k,-9);
  b(ink,-3,-57,3,46);b(A[5],-2,-56,1,45);
  l(A[0],-3,-49,-24,-16);l(A[0],-2,-53,25,-17);
  poly(ink,[-4,-48,-4,-15,-24,-17,-21,-29]);
  poly('#e4ac67',[-5,-45,-5,-16,-22,-18,-19,-29]);poly('#ffefb1',[-5,-43,-5,-19,-22,-19,-19,-28]);
  poly(ink,[0,-47,19,-35,24,-18,0,-14]);
  poly('#d4a169',[1,-45,18,-34,22,-19,1,-15]);
  poly('#fff4c5',[1,-45,14,-37,19,-21,1,-18]);
  poly('#cd4640',[1,-37,16,-32,18,-27,1,-29]);
  path(A[5],[-21,-17,-5,-15]);path(A[6],[1,-15,24,-19]);
  l(ink,-3,-55,8,-53,1);b('#f95f3f',-2,-55,10,3);b('#f95f3f',-2,-52,5,2);
  b(A[0],12,-12,2,10);b(A[5],12,-11,1,8);
  for(let j=0;j<2;j++){b(A[4],-11,-13+j*4,4,2);b(A[5],-11,-13+j*4,2)}
 })
}
function camp(x,y,t){
 spr('camp',44,36,22,28,x,y,()=>{
  const a=wood,rng=stream(2801);e('#704134',0,-1,10,5);e(ink,0,-2,7,3);
  for(let i=0;i<10;i++)stone(cos(i*TAU/10)*9,sin(i*TAU/10)*5,2.2,styles[0],rng);
  l(a[1],-5,-6,4,-2,3);l(a[3],-4,-5,4,-1);l(a[1],4,-5,-5,-1,2);l(a[4],4,-5,-5,-1);
 });
 let u=round(sin(t*8)*2);
 for(let i=-4;i<=4;i++){
  const v=12-abs(i)*1.45+sin(t*12+i*.7)*2;
  b('#c1452a',x+i,y-v-3,1,v);b('#f68532',x+i,y-v*.78-3,1,v*.8);if(abs(i)<3)b('#ffe462',x+i,y-v*.6-3,1,v*.6)
 }
 for(let j=0;j<6;j++){
  const p=(j*1.47+t*.86)%1;
  b(j%2?'#ffbb41':'#fff099',x+sin(j+t*8)*4+p*3,y-7-p*16,1,1+p)
 }
 shine(x,y-8,22+u,'#ff9527',.4);e('#fff6b5',x,y-6,2,2)
}
function prop(p,stage,t){
 const {type,x,y,s}=p,st=styles[stage],seed=(x*41+y*19)%17,rng=stream(seed);
 if(type==='tree'||type==='bush'){
  spr(type+stage+'-'+seed,86,84,43,77,x,y,()=>foliage(st,type,seed),s)
 }else if(type==='camp')camp(x,y,t);
 else if(type==='banner')pennant(x,y,t,stage);
 else if(type==='stall'){
  spr('market'+stage,80,70,40,66,x,y,()=>stall(stage));
  for(let i of [-29,29])shine(x+i,y-18,14+sin(t*4),'#ffaf56',.32);
 }else spr('p'+stage+type+(type==='ruin'?seed:0),48,56,24,48,x,y,()=>{
  switch(type){
   case 'stone':stone(0,0,10,st,rng);stone(-7,1,4,st,rng);break;
   case 'post':bollard(0,0,st);break;
   case 'sign':sign();break;
   case 'pot':pot(0,0);break;
   case 'barrel':barrel(0,0);break;
   case 'crate':crate(0,0);break;
   case 'ruin':ancient(st,seed,stage);break;
   case 'stump':case 'log':{
    const a=wood;
    if(type==='log'){
     edge(ink,-13,-9,26,10,2);b(a[2],-11,-8,21,8);b(a[4],-11,-8,21,2);
     e(ink,9,-5,4,5);e(a[5],9,-5,3,4);e(a[3],9,-5,2,3);e(a[5],9,-5,1,1);
     b(st.tree[3],-11,-8,9,4);b(st.tree[5],-10,-9,9,2)
    }else{
     edge(ink,-7,-11,15,12,2);b(a[2],-6,-10,13,10);b(a[3],-6,-8,5,8);
     e(ink,0,-9,7,4);e(a[5],0,-9,6,3);e(a[3],0,-9,4,2);e(a[5],0,-9,2,1)
    }
    grassTuff(-6,2,st,rng);grassTuff(6,2,st,rng);break
   }
  }
 })
}


const coats=[
 colors('291d34 692638 a62c37 d73935 f35537 ff8549 ffd271'),
 colors('122b4a 123f64 185e7e 16879b 30bac1 77ece1 b2fff3'),
 colors('382240 7a3830 b25829 dd8420 f6ae30 ffde62 fff39a'),
 colors('261b4a 3a246b 513093 7944bd 9e66e0 da97f2 fde1fa')
];
const blades=[ice,colors('102944 15576a 1b8286 24b598 60eabe ccffe7 ffffdc'),colors('45243b 8c3032 b7402c e56b2c ffaa4c ffdd86 fffbd0'),colors('2c214f 50257b 7442ad 9c67d6 d698fb f0dfff ffffff')];
function pixels(x,y,rows,pal){
 for(let j=0;j<rows.length;j++){
   let row=rows[j];
   for(let i=0;i<row.length;){
    let k=i+1;while(k<row.length&&row[k]===row[i])k++;
    if(pal[row[i]])b(pal[row[i]],x+i,y+j,k-i);
    i=k;
   }
 }
}
const hoodFront=[
 '.......ooooooo.......',
 '.....oo5455554oo.....',
 '....o56654444433o....',
 '...o5554444444333o...',
 '..o5554444w4444332o..',
 '..o554444wg4444332o..',
 '.o554443wggg3333332o.',
 '.o5443ggggggggg3332o.',
 '.o443ggooooooogg332o.',
 'o443gootttttttoog332o',
 'o43gotttttttttttog32o',
 'o43gotttttttttttog22o',
 'o43gottmtmtttmttog22o',
 'o32gotttttttttttog21o',
 '.o22gooooooooooog21o.',
 '..oo22ggggggggg21oo..',
 '....ooooooooooooo....'
];
const hoodSide=[
 '......oooooooo.......',
 '....oo44555544oo.....',
 '...o345555444443oo...',
 '..o344554444444444o..',
 '..o3444444444444g4o..',
 '.o2344334444444gw44o.',
 '.o234333344444ggg44o.',
 '.o23333334444gggg44o.',
 'o22333333343ggooog4o.',
 'o2233333333gootttogo.',
 'o122333333gottmtttgo.',
 'o122333333gottmmttgo.',
 '.o12333332gottmtttgo.',
 '.o11222222goottmttgo.',
 '..o11112222gooooogo..',
 '...oo1111122gggggo...',
 '.....oooooooooooo....'
];
const hoodBack=[
 '.......ooooooo.......',
 '.....oo5555554oo.....',
 '....o56655444433o....',
 '...o5554444444333o...',
 '..o555444444444332o..',
 '..o554444444444332o..',
 '.o55444444444443332o.',
 '.o54444444444433332o.',
 '.o44333444444333332o.',
 'o4433333333333333322o',
 'o4333333332333333322o',
 'o3333333322233333222o',
 'o3333333221223332221o',
 'o3222222211122222211o',
 '.o22222111111111111o.',
 '..oo1111111111111oo..',
 '....ooooooooooooo....'
];
function hood(skin,dir,blink=false){
 const c=coats[skin]||coats[0],p={...c,o:ink,t:'#1b2138',m:'#303047',g:'#ffbd46',w:'#ffffbe'};
 pixels(-10,-16,dir===2?hoodBack:dir===1?hoodSide:hoodFront,p);
 const eyes=dir===2?[]:dir===1?[4,7]:[-4,2];
 for(const i of eyes){
  if(blink)b('#ffb25e',i,-4,2);
  else{
   b('#ffe580',i,-6,2,4);b('#fffed4',i,-6,2,2);b('#ffb34e',i,-3)
  }
 }
 if(dir!==2){b('#ffffc6',dir===1?6:0,-12,1,3);b('#ffffc6',dir===1?5:-1,-11,3)}
 // Feather tucked into the brass pin.
 if(dir!==2){
  const x=dir===1?-4:-7;
  path(ink,[x,-6,x-4,-11,x-4,-15,x-2,-15,x+1,-12,x+1,-8],2);
  path('#ee9b36',[x,-6,x-3,-11,x-3,-14,x,-11],2);
  path('#fff5ba',[x-3,-14,x,-11,x,-9]);b('#ffe072',x-3,-12,2,3);
  e(ink,x,-7,2);e('#ffb93f',x,-7,1);b('#fff6c3',x,-8)
 }
}
function tails(c,t,run){
 const f=run?1:.45;
 const ys=[];
 for(let i=0;i<17;i++)ys.push(round(sin(i*.42-t*6)*1.8*f-i*.12*f+(i/17)**2*3*(1-f)));
 for(let i=0;i<17;i++){
  const x=-4-i,y=-12+ys[i],d=i>12?max(1,16-i):4;
  b(ink,x,y-1,1,d+2);b(c[2],x,y,1,d);b(c[4],x,y,1,max(1,d-2));if(i===12||i===13)b(c[6],x,y,1,d);
 }
}
function blade(grade,x,y,a,large=false){
 const col=blades[grade]||blades[0];
 const dx=cos(a),dy=sin(a),len=large?20:14;
 const pos=(d,w)=>[x+dx*d-dy*w,y+dy*d+dx*w];
 function beam(c,z,u,v,w,d){const p=pos(z,u),q=pos(v,w);l(c,p[0]-floor(d/2),p[1]-floor(d/2),q[0]-floor(d/2),q[1]-floor(d/2),d)}
 beam(ink,-4,0,len-1,0,4);beam(ink,len-1,0,len+1,0,2);
 beam(col[3],1,0,len-1,0,3);beam(col[5],1,-1,len-1,-1,1);beam(col[6],2,0,len,0,1);
 beam(col[4],len,0,len,0,1);beam(ink,1,-4,1,4,3);beam(gold[3],1,-4,1,4,1);beam(gold[5],2,-3,2,3,1);beam(gold[6],1,-2,1,-1,1);
 beam(wood[3],-4,0,-1,0,2);beam(gold[4],-4,0,-4,0,2);
 if(grade>0){beam(col[4],1,0,1,0,2);beam(col[6],1,0,1,0,1)}
}
// Equipment IDs are save-slot IDs. The compass and bell share a grade.
function jacket(id,side,back){
 const x=side?2:0;
 edge(ink,-7,-12,15,9,2);b('#263955',-6,-11,13,7);
 b('#385779',-5,-10,6,6);b('#92b6c1',-5,-5,10);
 if(id===4){
  edge('#247285',-6,-11,13,7);b('#42a6a2',-5,-10,6,5);
  for(const j of [-1,1]){
   const u=j*8-3;
   edge(ink,u,-14,7,7,2);edge('#539eac',u+1,-13,5,5);
   b('#cff8dd',u+1,-12,5,2);b('#ffffdf',u+2,-13,3);
   b('#30536c',u+2,-9,4)
  }
  b('#c8f3d9',-5,-5,10)
 }else if(id===7){
  poly(ink,[-14,-16,-5,-13,5,-13,14,-16,10,-8,6,-6,4,-3,-4,-3,-10,-7]);
  poly('#913041',[-12,-14,-3,-11,12,-14,9,-8,4,-4,-4,-4,-9,-8]);
  for(const j of [-1,1]){
   l('#ffcd69',j*12,-14,j*6,-11);l('#dc4433',j*10,-13,j*5,-10,2);
   l('#ff8242',j*8,-10,j*4,-8);l('#f4a04c',j*6,-6,j*3,-5);
  }
 }else if(id===10){
  for(const j of [-1,1]){
   e(ink,j*7,-10,5,5);e('#63579e',j*7,-10,4,4);
   e('#b8b1ff',j*7,-11,4,2);b('#ffffe7',j*7-2,-13,4)
  }
  e(ink,0,-8,9,5);e('#6d65af',0,-8,8,4);
  for(const u of [-6,-3,0,3,6]){
   const v=abs(u)/3-7;
   b('#ae9ceb',u-1,v-1,3,2);b('#e7e9ff',u,v+1)
  }
 }
 if(back){
  edge(ink,-4,-11,9,7);b('#a64e36',-3,-10,7,5);b('#ed9952',-3,-10,7,2);
  b('#693138',-1,-8,3,3);b(gold[5],0,-7)
 }else{
  b(ink,x-5,-8,10,2);b('#915039',x-5,-8,9);b(gold[4],x-1,-8,3,2);b(gold[6],x-1,-8,2)
 }
}
function trinket(id,hand,ly,side){
 if(id===11){
  e(ink,hand,ly+6,3);e('#ba99ff',hand,ly+6,2);e('#574184',hand+1,ly+5,1);b('#fff2df',hand,ly+7,2);
 }else if(id===8){
  path(ink,[3,-11,9,-17,9,-13,6,-10],2);
  path('#ff692f',[4,-11,9,-16,8,-13,6,-11],2);l('#ffeb7b',4,-11,9,-16);b(gold[5],3,-12,2,2)
 }else if(id===5){
  const x=side?0:-4;
  b(gold[5],x,-9,1,3);edge(ink,x-3,-7,7,5);b('#50ccb7',x-2,-5,5,2);
  b('#eaffd5',x-1,-6,3,2);b('#fff89f',x,-3,1,2)
 }else if(id===12){
  e(ink,4,-11,4);e(gold[4],4,-11,3);e('#194467',4,-11,2);
  l('#fd4e41',4,-11,6,-13);l('#fffde9',2,-9,4,-11)
 }else{
  b('#763631',1,-13,6,4);b('#ffcc74',1,-12,2,2);b('#ffcc74',5,-12,2,2);b('#fff6bc',3,-12,2,3)
 }
}
function hero(p,t){
 const {skin=0,angle=PI/2,weapon=0,moving=false,armor=1,charm=2}=p;
 const c=coats[skin]||coats[0],walk=moving?sin(t*17):0;
 const dir=abs(cos(angle))>.71?1:sin(angle)<0?2:0,flip=dir===1&&cos(angle)<0;
 const sw=p.swing>0&&p.swing<=1,dash=p.dash>0,lift=p.lift&&!dash&&!sw;
 const bob=dash?2:sw?1:moving?-abs(round(walk*1.4)):sin(t*3)>.45?-1:0;
 const lean=dash?4:sw?round(3*cos(angle)*(flip?-1:1)):0;
 shift(p.x,p.y,()=>{
  if(flip)g.scale(-1,1);
  if(dash)for(let i=0;i<7;i++)b(i%2?c[5]:ice[5],-10-i*2,-2-((i*19)%23),4+i,1);
  for(const j of [-1,1]){
   const x=j*(dash||sw?5:3)-2+round(walk*j*(dir===1?2:1)),y=round(min(0,j*walk)*2);
   l('#25304b',j*3-1+lean,-6+bob,x+1,y-2,2);b(ink,x,y-2,5,3);b('#ae5e38',x+1,y-2,3,2);b('#ffce7a',x+1,y-2,2)
  }
  shift(lean,bob-1,()=>{
   tails(c,t,moving||dash);
   jacket(armor,dir===1,dir===2);
   const flick=round(sin(t*5))+(moving?round(walk):0);
   const hand=lift?-16:-13,ly=lift?-20+flick:(charm===11?-10:-7)+flick;
   l(ink,-8,-10,hand-1,ly-2,4);l('#34587d',-7,-9,hand,ly-1,2);
   b('#fff2c8',hand,-1+ly,3,2);
   if(!sw)blade(weapon,11,-7,lift?.3:-.78+.08*sin(t*3));
   const arm=sw?10:7;
   l(ink,5,-10,arm,-8,4);b('#34587d',arm-1,-9,3,4);b('#fff6cf',arm,-8,3,2);b('#dd8953',arm,-6,2);
   spr('hero-'+skin+dir+(t%4.37>4.25?1:0),26,21,13,18,0,-12,()=>hood(skin,dir,t%4.37>4.25));
   edge(ink,-7,-13,15,4);b(c[4],-6,-13,13,2);b(c[5],-5,-13,8);b(c[2],-4,-11,8);
   for(const j of [-1,1]){
    const x=j*9;
    if(armor===4){
     edge(ink,x-3,-13,7,5);edge('#5496b2',x-2,-12,5,3);
     b('#ceffef',x-2,-12,5);b('#98dddb',x-1,-11,4)
    }else if(armor===7){
     poly(ink,[j*15,-17,j*6,-12,j*8,-7,j*13,-9]);
     poly('#c83c33',[j*14,-15,j*7,-12,j*9,-8,j*12,-10]);
     l('#ffb543',j*13,-14,j*8,-11);l('#ff6742',j*11,-11,j*9,-10)
    }else if(armor===10){
     e(ink,x,-11,4,3);e('#7669b8',x,-11,3,2);
     b('#e8fdff',x-2,-13,5);b('#b5c4ff',x-3,-12,6);b('#edeaff',x,-10)
    }
   }
   if(dir===2)b(c[3],-6,-12,4,4);
   b(ink,hand-1,ly-6,3,3);b(gold[3],hand,ly-5);
   edge(ink,hand-3,ly-4,7,9);b(gold[3],hand-2,ly-3,5,7);b(gold[4],hand-1,ly-3,3,7);
   b(gold[6],hand-1,ly-2,3,4);b(ink,hand-2,ly+2,5);b('#fff171',hand,ly+3);
   trinket(charm,hand,ly,dir===1);
   if(lift)for(let i=0;i<36;i++)b('#cefff1',hand+7*cos(i*TAU/36),ly+7*sin(i*TAU/36));
   shine(hand,ly,11+flick,'#ffbb38',.46);
   if(skin===3){twinkle(-13,-10+sin(t*3)*2,1,'#fffffa');twinkle(9,-21-cos(t*3)*3,1,'#e4eefb')}
  });
  if(sw){
   const a=angle+(p.swing-.5)*PI*.8,h=flip?PI-a:a;
   const x=round(lean+cos(h)*9),y=round(-8+sin(h)*7);
   l(ink,lean+3,-8,x-1,y-1,3);l('#4d7192',lean+4,-7,x,y,2);
   blade(weapon,x,y,h,true);b('#ffdf95',x-1,y-1,2,2)
  }
  if(p.flash>0)shine(0,-13,18,'#ff754c',.85)
 })
}
// Preview draws the same pixels as the world, anchored to the soles.
function traveler(ctx,p,t=0){
 const old=g;g=ctx;ctx.save();ctx.imageSmoothingEnabled=false;
 try{hero(p,t)}finally{ctx.restore();g=old}
}
const catFace=[
 '..oo..........oo..',
 '..oao........oao..',
 '..oaao......oaao..',
 '..oaggooooooggao..',
 '..oagwwaabaabgao..',
 '..oaawaaabaawwao..',
 '.oaaawaaawaawaaao.',
 '.oaawwawwwwwwwaao.',
 'oaawwiwwwwwwiwwaao',
 'oawwwiwwwwwwiwwwao',
 'ogwppiwwwowwippwgo',
 '.owwwwwwbwbwwwwwo.',
 '..owwwwwwwwwwwwo..',
 '...ooowwwwwoooo...',
 '......ooooo.......'
];
function cat(blink,dir=0){
 if(dir){
  const coat='#ef9b46',cream='#fff3cf';
  edge(ink,-8,-12,17,13,4);edge(coat,-7,-11,15,11,3);
  for(const x of dir===1?[-6,3]:[-7,2]){
   poly(ink,[x,-16,x+6,-10,x,-7]);b(ink,x,-16,2,6);
   b(cream,x+1,-14,2,4);b(coat,x+1,-12,3,4)
  }
  for(const x of [-4,-1,2])b('#c56838',x,-11,2,x===-1?5:3);
  if(dir===1){
   edge(ink,3,-8,8,7,2);edge(cream,1,-7,9,6);
   b(ink,5,-7,2,blink?1:3);b('#ffae87',2,-5,2);b('#b96337',9,-6,2)
  }else b(cream,-3,-1,7);
  return
 }
 pixels(-9,-14,catFace,{a:'#ef9b46',b:'#b96337',w:'#fff3cf',p:'#ffae87',g:'#f97752',o:ink,i:blink?'#fff3cf':ink});
 if(blink){b(ink,-5,-4,3);b(ink,2,-4,3)}
}
function merchant(x,y,t,player,ready){
 const dx=player.x-x,dy=player.y-y,near=abs(dx)<48&&abs(dy)<40;
 const dir=!near||ready?0:abs(dx)>abs(dy)?1:dy<0?2:0;
 const motion=sin(t*3.1)>.58?-1:0;
 shift(x,y,()=>{
  if(dir===1&&dx<0)g.scale(-1,1);
  const curl=round(sin(t*4)),tail=[4,-4,10,-4,13,-7,13+curl,-12,11+curl,-14];
  path(ink,tail,5);path('#ec873c',tail.map(v=>v+1),3);
  b('#c25432',14,-7,3,2);b('#fff3cf',12+curl,-13,4,3);b('#fff3cf',14+curl,-11,3,2);
  edge(ink,-6,-10,12,11);b('#284e54',-5,-8,10,8);b('#edac52',-5,-4,10);b('#ffe497',-4,-3,1,2);b('#602c32',-2,-4,4,3);
  b('#fff5da',-5,-2,3,2);b('#fff5da',2,-2,3,2);b(ink,-6,-8,12,2);
  for(let j of [-1,1]){b(ink,j*5-2,-7,4,4);b('#fff1cd',j*5-1,-7,3,3)}
  spr('cat'+dir+(t%3.18>3.07?1:0),24,20,11,17,0,-9+motion,()=>cat(t%3.18>3.07,dir));
  b(ink,-6,-9+motion,12,3);b('#3bb99b',-5,-9+motion,10,2);b('#f7bd58',-1,-9+motion,2,3);
  l('#653238',-5,-10,4,-5,2);l('#f6b75f',-5,-10,4,-5);
  edge(ink,0,-7,10,7);b('#974334',1,-6,8,5);b('#f7964c',1,-6,8,2);
  b('#ffe893',4,-5,2,2);b('#ffedbf',2,-8,5,2);b('#e55b45',5,-8,1);
  if(ready){
   path(ink,[2,-7,-1,-5,-5,-6,-9,-11+curl],2);
   path('#ffe982',[2,-7,-1,-5,-5,-6,-9,-11+curl]);
   edge(ink,-11,-12+curl,5,5);b('#fff4da',-10,-11+curl,3,3)
  }
 })
}


function chest(open){
 const a=gold;
 e('#17233b77',0,-2,12,4);edge(ink,-11,-13,23,14);b('#69303b',-10,-11,21,11);
 b('#b24c32',-9,-7,19,5);b('#e47333',-9,-6,18);b(a[3],-10,-1,21);
 if(open){
  edge(ink,-11,-20,23,12,2);b(a[3],-10,-18,21,7);b('#63323a',-8,-17,17,7);b('#cb7747',-9,-18,18);
  b(ink,-11,-13,23,7);b(a[4],-10,-12,21,5);b('#372539',-9,-11,19,3);b('#2b2233',-8,-10,15,1)
 }else{
  edge(ink,-11,-16,23,10,2);edge(a[3],-10,-15,21,8);
  b('#df6130',-8,-14,17,5);b('#ff9b32',-9,-14,19,2);b('#ffdb5d',-8,-15,17);b('#9f3732',-9,-10,19,3);
  b(a[2],-10,-8,21);b(a[4],-9,-8,19);
 }
 for(const i of [-9,6]){
  b(ink,i-1,-7,5,7);b(a[3],i,-7,3,7);b(a[5],i,-6,2);b(a[4],i,-5,2,5);
  if(!open){
   b('#692335',i,-14,4,7);b(a[4],i,-14,3,6);b(a[5],i,-14,2,3);b(a[2],i,-10,3,2);b('#fffda3',i,-13,2)
  }
 }
 edge(ink,-3,-10,7,8);b(a[4],-2,-9,5,6);b(a[6],-2,-9,4);b(ink,-1,-7,3,2);b(ink,0,-5)
}
function tier(a,y,w,h){
 edge(ink,-w,y-h,w*2+1,h+1);
 b(a[2],-w+1,y-h+1,w*2,h-1);b(a[4],-w+1,y-h+1,round(w*1.4),h-1);
 b(a[5],-w+1,y-h+1,w*2-1,2);b(a[6],-w+1,y-h+1,round(w*1.4));
 b(a[1],w-1,y-h+3,1,h-3)
}
function token(active,x,y,t,scale=1){
 const c=active?colors('17314d 116568 0aa7ad 12dcdb 61f9e9 bafff7 ffffdf'):colors('20354c 38546b 4c7583 709e9b 9fd8bf dff5c9 fffdc2');
 const k=sin(t*2.5)*1.65;
 shine(x,y+k,active?29:18,active?'#43ffe6':'#ffcf58',active?.49:.27);
 spr('gem'+active,20,26,10,13,x,y+k,()=>{
   poly(ink,[0,-11,8,0,0,12,-8,0]);
   poly(c[1],[0,-9,6,0,0,10,-6,0]);
   poly(c[3],[0,-9,5,0,0,4,-5,0]);
   poly(c[5],[0,-9,0,1,-5,0]);poly(c[2],[0,9,0,1,-5,0]);
   path(c[6],[-4,-1,0,-7,3,-3]);path(c[4],[-5,0,0,1,5,0]);b(c[6],-1,-4,2,5);b(c[6],-2,-2,4);
 },scale);
 if(active)for(let j=0;j<5;j++){
  const u=j*TAU/5+t*.9;
  b('#daffec',x+sin(u)*11,y+cos(u)*4+k,2,1);
 }
}
function shrine(st,active){
 const a=st.rock,c=st.tree,lit=active?'#72f7ce':'#f7af42';
 // Tiered stone foundation and inset mosaic.
 tier(a,0,17,6);tier(a,-5,14,5);tier(a,-9,11,11);tier(gold,-18,14,5);
 for(let x of [-7,6]){b(a[0],x,-17,2,7);b(lit,x,-16,1,5)}
 edge(ink,-4,-17,9,8);b(a[3],-3,-16,7,6);path(lit,[0,-16,3,-13,0,-10,-3,-13,0,-16]);b(gold[5],0,-13);
 // Symmetrical arch with broken crescent fins.
 for(let k of [-1,1]){
  g.save();g.scale(k,1);
  poly(ink,[8,-21,12,-32,13,-45,19,-47,24,-51,23,-37,20,-30,14,-19]);
  poly(a[2],[10,-22,14,-32,15,-44,21,-47,21,-38,18,-31,13,-21]);
  poly(a[5],[10,-23,14,-32,15,-44,18,-45,17,-34,13,-24]);
  path(a[6],[11,-23,14,-32,15,-42,21,-46]);
  path(gold[5],[13,-39,17,-41,21,-43]);path(gold[2],[13,-38,17,-40,21,-42]);
  path(a[1],[14,-34,17,-35,22,-36]);path(lit,[15,-27,18,-33,19,-37]);
  b(gold[3],20,-49,3,4);b(gold[5],21,-51,2,4);
  b(a[0],10,-23,5,4);b(gold[4],11,-22,3,2);
  g.restore()
 }
 tier(a,-21,15,5);b(gold[5],-8,-26,17);b(lit,-6,-27,13);
 for(let i of [-15,12]){b(c[1],i,-8,4,4);b(c[3],i+1,-9,4,3);b(c[6],i,-9,3)}
 b(c[2],8,-20,4,4);b(c[4],8,-21,5,2);b(c[1],11,-18,2,6);b(c[5],12,-15);b(c[4],10,-13,2)
}
function gateway(st,active,stage){
 const a=st.rock,c=st.tree;
 tier(a,0,27,6);tier(a,-5,24,5);tier(a,-9,22,10);
 b(ink,-19,-62,39,47);b(a[2],-18,-61,37,45);b(a[3],-17,-61,25,45);
 for(let j=-58;j<-20;j+=7){
  b(a[0],-19,j,39);b(a[5],-18,j+1,23);b(a[1],j%2?-9:7,j-6,1,6)
 }
 // Luminous arch.
 edge(ink,-12,-40,25,28,3);edge(ink,-9,-45,19,15,3);
 b(gold[2],-12,-37,2,25);b(gold[2],11,-37,2,25);path(gold[4],[-12,-38,-8,-44,7,-44,12,-38],2);
 b(a[1],-9,-37,19,24);edge(a[1],-7,-42,15,24,2);
 if(active){
   edge('#137c8d',-8,-40,17,27,2);b('#33ccb6',-7,-32,15,18);b('#8affe0',-6,-24,13,10);b('#d5ffff',-9,-14,19,2)
 }else{
  for(let i=-8;i<10;i+=4)b(a[0],i,-35,2,22);
  b(ink,-11,-28,23,4);b(a[2],-10,-27,21);edge(gold[1],-4,-30,9,9);b(gold[4],-3,-29,7,7);b(ink,-1,-27,3,3);b(ink,0,-25,1,2)
 }
 tier(a,-12,14,4);
 for(let k of [-1,1]){
  g.save();g.scale(k,1);
  b(ink,16,-45,8,35);b(a[4],17,-44,5,33);b(a[6],17,-42,1,31);
  b(a[1],21,-44,1,30);
  b(ink,13,-48,12,6);b(gold[3],14,-47,10,3);b(gold[5],14,-47,6);
  b(a[0],14,-16,10,6);b(a[4],15,-15,8,4);b(a[6],15,-15,8);
  b(a[1],17,-29,5);b(a[1],17,-37,5);
  g.restore()
 }
 tier(a,-46,22,8);tier(gold,-53,25,5);
 const roof=stage===1?st.tree2:blades[1];
 poly(ink,[-30,-58,-24,-63,-17,-68,-17,-77,17,-77,17,-68,24,-63,30,-58]);
 poly(roof[2],[-25,-59,-16,-68,-16,-76,16,-76,16,-68,25,-59]);
 poly(roof[3],[-25,-59,-16,-68,-16,-76,4,-76,4,-67,8,-59]);
 tier(gold,-64,20,5);b(ink,-18,-79,37,10);b(active?'#37dac3':'#416976',-17,-78,35,8);
 for(let j=-14;j<17;j+=10)b(ink,j,-79,2,10);
 tier(a,-78,21,5);
 poly(ink,[-24,-82,-13,-87,-4,-94,0,-102,4,-94,13,-87,24,-82]);
 poly(roof[2],[-18,-83,-12,-87,0,-97,12,-87,18,-83]);
 poly(roof[3],[-18,-83,-11,-87,0,-97,0,-83]);path(roof[5],[-14,-85,-7,-89,0,-96]);
 b(gold[3],-1,-100,3,7);b(gold[5],-1,-100,2,5);e(ink,0,-101,3);e(gold[4],0,-101,2);b(gold[6],-1,-102,2);
 for(let j of [-21,21])lantern(j,-54);
 let rng=stream(stage+721);
 for(let v=0;v<13;v++){
  const x=rng()<.5?rng(-23,-12):rng(14,23),y=rng()<.5?-53:-16;
  b(c[1],x,y,2,rng(4,12));b(c[3],x,y,3,5);b(c[5],x,y-1,4,3);b(c[6],x,y-1,2)
 }
}
function relic(o,stage,t,view){
 const {x,y,active}=o,st=styles[stage];
 switch(o.type){
 case 'npc':merchant(x,y,t,view.player,view.giftReady);break;
 case 'chest':
   spr('chest'+!!active,30,28,15,22,x,y,()=>chest(active));
   if(!active){
    shine(x,y-10,18,'#ffb91e',.21+.07*sin(t*3));
    const a=t*1.5%2;
    if(a<1.35)twinkle(x-7,y-15-4*a,round(3*sin(a*2.3)));
   }break;
 case 'light':
   spr('shrine'+stage+!!active,58,64,29,59,x,y,()=>shrine(st,active));
   token(active,x,y-39,t);
   if(!active)twinkle(x-4,y-45+sin(t*2),2,'#fff8be');
   if(active)for(let i=0;i<8;i++){
    const k=(t*.43+i*.184)%1;fade(1-k,()=>b(st.glint,x-17+(i*113)%35,y-10-k*56,1,3));
   }break;
 case 'gate':
   spr('tower'+stage+!!active,70,114,35,108,x,y,()=>gateway(st,active,stage));
   token(active,x,y-54,t,.72);
   shine(x,y-73,31,active?'#ffef75':'#69d3ff',active?.72:.24);
   if(active){
    shine(x,y-22,33,'#5fffba',.55+.18*sin(3*t));
    for(let j=0;j<13;j++){
     const k=(j*.37+t*.75)%1;b(j%2?'#fff9a8':'#e7ffff',x+((j*7)%17)-8,y-16-k*20,1,2)
    }
   }break;
 case 'hidden':
   if(active){
    shine(x,y-8,21,'#ffe365',.52);icon(g,['shell','feather','pearl'][stage],x-8,y-19+sin(3*t),16,o.i||0)
   }else{
    const z=sin(t*4+x);
    shine(x,y-4,11,'#ffe694',.46);twinkle(x,y-5,3+round(z),'#fffce7');
    b('#efbe4f',x-1,y-6,3,3);b('#fffbd3',x,y-5);
    twinkle(x+6,y-10,1,'#fff9bf');twinkle(x-6,y-1,1,'#fbfeff')
   }break;
 }
}


const dropshell=[
 colors('1c3048 155878 1686a1 24bfc3 54e1cb 9cfae1 f6fff5'),
 colors('49253f 9c3543 d7503d eb783d ff9942 ffdc69 fffbd2'),
 colors('211848 413281 7253b9 9a71e0 d695ef f6c1f6 fffdff')
];
const armor=[
 colors('331d35 7d293c b03b36 d74e31 f17639 ffb661 ffe598'),
 colors('372343 683869 994b63 bd6d5f eb9a5a fcc065 fff398'),
 colors('212048 39356f 545697 5979bd 56bddb 8debed edfff1')
];
function eyePair(x,y,width=7,angry=false,s=1){
 for(const sign of [-1,1]){
  const a=x+sign*width*.5;
  b(ink,a-s,y-2*s,2*s,4*s);b(angry?'#ff6146':'#fffddd',a-s,y-s,s,s);
  if(angry)l(ink,a-sign*s*2,y-1,a+sign*s,y-3,1)
 }
}
function slime(stage,t,wind,moving){
 const a=dropshell[stage],j=round(sin(t*(moving?11:6))*1.2),k=wind?-2:j;
 shift(0,-10-k,()=>{
  // A leaf sprout and a translucent teardrop body.
  path(ink,[-1,-4,-1,-10,3+j,-14],2);
  const leaf=styles[stage].tree;
  e(ink,-4+j*.4,-11,4,2);e(leaf[4],-4+j*.4,-11,3,1);b(leaf[7],-6+j*.4,-12,3);
  e(ink,4+j,-13,4,2);e(leaf[5],4+j,-13,3,1);b(leaf[7],3+j,-14,3);
  e(ink,0,3,11-k,7+k);
  e(ink,0,0,8,8);
  e(a[1],0,3,10-k,6+k);e(a[2],0,1,8,7);e(a[3],-1,-1,7,6);
  e(a[3],-1,2,8-k,4+k*.5);e(a[4],-1,-2,6,4);
  e(a[5],-3,-4,3,2);b(a[6],-4,-5,3);b(a[6],-6,-4,2,2);b(a[5],4,-3);
  b(a[4],-8,4,2);b(a[5],5,5,3);b(a[5],-5,6,3);
  eyePair(0,2,7,wind);
  if(wind)b(ink,-1,4,3,2);else b(ink,-1,4,2);
  b('#f19077',-6,3,2);b('#f19077',5,3,2)
 })
}
function claw(c,x,y,w,open,flip=1){
 shift(x,y,()=>{
  if(flip<0)g.scale(-1,1);
  e(ink,0,1,w,w*.81);e(c[2],0,1,w-1,w*.8-1);e(c[3],1,0,w-2,w*.68);e(c[4],-1,0,w*.48,w*.54);b(c[5],-w*.44,-1,w*.45);
  const t=open?1:.35;
  poly(ink,[-w,0,-w,-w,-w*.44,-w*(1.47+t*.4),-w*.13,-w*.32,w*(.24+t*.3),-w*(1.17+t*.34),w,-w*.48,w,0]);
  poly(c[4],[-w+1,-1,-w+1,-w*.84,-w*.44,-w*(1.27+t*.4),-w*.2,-w*.33,-w*.15,1]);
  poly(c[3],[1,1,w*(.24+t*.3),-w*(.92+t*.3),w-1,-w*.44,w-1,1]);
  path(c[5],[-w+1,-1,-w+1,-w*.78,-w*.5,-w*(1.05+t*.3)]);b(c[5],w*.49,-w*.65,w*.26,2);
  b(c[2],-1,-1,2,3)
 })
}
function crab(stage,t,wind,moving,boss=false,phase=1){
 const q=round(sin(t*(moving?13:6))*1.1),c=armor[stage],a=styles[stage].rock;
 const s=boss?2:1;
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1);
  for(let k=0;k<3;k++){
   const x=(k*2+6)*s,y=-((k+2)*s)+q*(k%2?-1:1);
   path(ink,[3*s,-6*s,x,y-3*s,x+s,y+1*s],3*s);
   path(c[2],[3*s,-6*s,x+1,y-3*s+1,x+s+1,y+s],2*s-1);
   l(c[4],5*s,-5*s,x+1,y-3*s+1,s)
  }
  const ly=(wind?-14:-9)*s+q*sign;
  path(ink,[6*s,-6*s,10*s,ly-2],4*s);path(c[2],[7*s,-5*s,11*s,ly],2*s);
  claw(c,(boss?12:10)*s,ly,boss?8:4,wind);
  g.restore()
 }
 const Y=-9*s+q;
 shift(0,Y,()=>{
  e(ink,0,1,s*8,s*6);
  e(c[2],0,1,s*8-1,s*6-1);e(c[4],0,0,s*7-1,s*4);
  if(boss){
   // Layered barnacle armour and the lighthouse's broken brass crown.
   poly(ink,[-17,-1,-16,-11,-11,-12,-10,-20,-1,-17,6,-22,14,-15,16,-3,12,0]);
   poly(a[2],[-16,-3,-15,-10,-10,-11,-9,-18,-1,-15,6,-20,13,-14,15,-4,10,-2]);
   poly(a[4],[-15,-4,-15,-9,-9,-10,-9,-17,-2,-15,6,-19,10,-13,4,-5]);
   poly(a[6],[-9,-16,-2,-13,5,-18,8,-14,1,-11,-7,-12]);b(a[6],-14,-9,8,2);
   path(a[1],[-8,-10,-4,-9,-1,-4]);path(a[1],[5,-18,7,-13,4,-5]);path(gold[4],[-15,-4,-9,-2,0,-4,9,-2,15,-4]);
   crystal(0,-7,22,phase>1?armor[0]:blades[1]);crystal(-6,-7,13,blades[1]);
   for(const sign of [-1,1]){b(ink,sign*11-3,-8,6,8);b(gold[4],sign*11-2,-7,4,5);b(ink,sign*11-1,-6,2,4)}
  }else{
   path(ink,[-5,-3,-5,-7,-3,-7,-3,-4],2);path(ink,[3,-3,3,-7,5,-7,5,-4],2);
   b(c[5],-4,-6,1,2);b(c[5],4,-6,1,2);b(c[5],-3,-4,5)
  }
  e(c[5],0,3*s,4*s,2*s);
  eyePair(0,1*s,7*s,wind||boss,s);
  b(ink,-s,3*s,3*s,s);if(boss){b(ink,-4,7,9,3);b(ice[5],-3,7,2,2);b(ice[5],2,7,2,2)}
 })
}
function wisp(stage,t,wind){
 const c=blades[[3,1,2][stage]],q=sin(t*5);
 shift(0,-11+2*q,()=>{
  shine(0,0,19,c[3],.29);
  for(let k=0;k<4;k++){
   const x=(k-1.5)*3,y=round(sin(t*9+2*k)*2);
   poly(c[3],[x-3,-1,x-3,-7,x+2*q,-13+y,x+1,-7,x+3,-2])
  }
  e(ink,0,0,8,7);e(c[2],0,0,7,6);e(c[3],0,-1,6,5);
  path(c[5],[-6,-2,-3,-5,0,-7,3,-5,6,-2]);
  e(ink,0,1,5,4);b(c[5],-3,0,2,3);b(c[5],2,0,2,3);
  path(gold[4],[-7,2,0,7,7,2]);b(gold[6],0,5,1,3);
  for(let k of [-1,1])b(c[5],9*k,q*k*5,2,2)
 })
}
function owl(t,wind,phase){
 const c=phase>1?armor[0]:gold,f=round(sin(t*6)*5),d=sin(t*3);
 shift(0,-23+round(d*2),()=>{
  for(let side of [-1,1]){
   g.save();g.scale(side,1);
   const q=wind?-11:f;
   for(let i=0;i<6;i++){
    const x=34-i*3,y=q-16+i*6;
    poly(ink,[6,-4,16,q-11,x,y,x-1,y+7,12,12,4,3]);
    poly(c[2],[8,-4,16,q-10,x-1,y+2,x-2,y+6,12,10,6,2]);
    poly(c[4],[8,-4,16,q-9,x-3,y+4,13,4]);l(c[5],14,-2,x-3,y+3);
   }
   poly(ink,[6,8,7,12,14,18,11,21,2,15]);
   poly(c[2],[6,10,7,13,12,18,11,19,4,15]);l(c[5],7,12,11,17);
   g.restore()
  }
  e(ink,0,4,13,13);e('#7d3435',0,5,12,11);e('#c35133',0,5,10,10);e('#f2a347',0,6,8,9);
  for(let j=0;j<3;j++)path(j%2?gold[5]:gold[2],[-6+j*2,5+j*3,0,8+j*3,6-j*2,5+j*3]);
  for(const s of [-1,1]){
   l(ink,s*5,13,s*6,17,3);l(gold[4],s*5+1,14,s*6+1,16,2);b(gold[3],s*6-1,17,5);
   g.save();g.scale(s,1);
   poly(ink,[0,-14,9,-15,16,-22,15,-12,11,-7,9,-1,0,-4]);
   poly('#bc472c',[2,-13,10,-14,15,-19,13,-10,8,-5,3,-7]);path(c[4],[1,-12,10,-12,13,-16]);
   g.restore()
  }
  e(ink,0,-4,13,10);e('#a63729',0,-5,12,9);
  for(const s of [-1,1]){
   e(gold[5],s*6,-4,6,7);e(ink,s*6,-4,5,5);e(phase>1?'#ff7a40':'#f4ab2c',s*6,-4,3,3);b(ink,s*6-1,-6,2,4);b('#fff7c5',s*6-1,-6);
   l(ink,0,-7,s*12,-13,3);l(c[4],0,-8,s*13,-14,2);
  }
  poly(ink,[-4,-2,0,-6,4,-2,0,5]);poly(gold[3],[-3,-2,0,-5,3,-2,0,3]);l(gold[5],-2,-2,0,-4);
  b(gold[5],0,-13,1,4);b(gold[6],-1,-12,3)
 })
}
function kraken(t,wind,phase){
 const a=phase>1?coats[3]:dropshell[2],c=phase>1?armor[0]:ice;
 for(let s of [-1,1])for(let i=0;i<4;i++){
   const u=t*4+i*1.9+s,pts=[s*6,-17,s*(13+i*3),-9-i*2,s*(10+i*6),-3-i*5,s*(15+i*5+sin(u)*3),-4-i*6+cos(u)*4-(wind?6:1),s*(18+i*4+sin(u)*4),-8-i*6+cos(u)*6-(wind?8:1)];
   for(let j=0;j<pts.length-2;j+=2){
    const w=9-j,x=pts[j]-w*.5,y=pts[j+1]-w*.5,r=pts[j+2]-w*.5,v=pts[j+3]-w*.5;
    l(ink,x,y,r,v,w);l(a[2],x+1,y+1,r+1,v+1,w-2);l(a[3],x+1,y+1,r+1,v+1,max(1,w-4));
    if(j<6)b(a[5],r+2,v+w-1,2,2)
   }
  }
 shift(0,-24+2*sin(t*3),()=>{
   e(ink,0,-1,17,17);e(a[1],0,-1,16,16);e(a[2],-1,-2,15,15);e(a[3],-2,-6,13,11);e(a[4],-4,-8,9,8);
   path(a[5],[-11,-11,-8,-13,-3,-14],2);b(a[5],-9,-8,3,2);
   for(let s of [-1,1]){
    e(ink,s*7,4,6,6);e(c[3],s*7,4,4,4);e(c[5],s*7,4,3,3);b(ink,s*7-1,1,2,6);
    l(a[0],s*2,1,s*14,-4,3);l(a[3],s*2,-1,s*14,-6,2);
   }
   e(ink,0,10,4,4);b(a[5],-2,8,2,2);b(a[5],1,8,2,2);
   poly(ink,[-11,-14,-13,-22,-5,-18,0,-25,5,-18,13,-22,10,-11,0,-7]);
   poly(gold[3],[-9,-14,-11,-20,-5,-16,0,-23,5,-16,11,-20,9,-12,0,-8]);
   path(gold[5],[-10,-14,0,-10,10,-14]);crystal(0,-8,13,c);shine(0,-13,13,c[3],.48)
 })
}
function enemy(q,stage,t){
 const {type,x,y,wind=false,moving=false,phase=1}=q;
 shift(x,y,()=>{
  if(q.angle!=null&&cos(q.angle)<0)g.scale(-1,1);
  if(type==='slime')slime(stage,t,wind,moving);
  else if(type==='crab')crab(stage,t,wind,moving);
  else if(type==='wisp')wisp(stage,t,wind);
  else if(type==='boss'){
   if(stage===0)crab(stage,t,wind,moving,true,phase);
   else if(stage===1)owl(t,wind,phase);
   else kraken(t,wind,phase);
  }
  if(q.flash>0)shine(0,type==='boss'?-21:-10,type==='boss'?33:19,'#fff5df',.98);
  else if(wind)shine(0,type==='boss'?-20:-8,type==='boss'?27:16,'#ff4422',.4+.2*sin(30*t))
 })
}


// The same silhouettes are used in the field, the avatar and the inventory.
function renderIcon(key,v){
 const c=blades[v]||blades[0],a=gold;
 switch(key){
 case 'portrait':
 case 'skin':{
  const j=coats[v]||coats[0];
  edge(ink,3,16,18,11,3);edge(j[2],4,17,16,9,2);b(j[5],6,19,12,2);b(a[5],14,19,2,2);
  shift(12,18,()=>hood(v,0));break
 }
 case 'npc':
  edge(ink,4,16,16,12,2);b('#389b89',6,17,12,6);b(a[4],10,19,4,4);b(a[5],11,19,2,2);
  shift(12,18,()=>cat(false));break;
 case 'sword':
  poly(ink,[6,13,17,2,23,1,22,7,11,18,15,22,10,23,7,19,3,23,0,20,5,16,1,11,3,9]);
  poly(c[2],[7,13,17,3,22,2,21,7,11,17]);
  poly(c[4],[7,13,18,3,21,3,10,16]);l(c[5],8,13,18,3,2);
  l(c[6],7,13,17,3);b(c[6],19,3,2,2);l(c[3],10,16,20,6,1);
  l(a[3],1,20,6,15,2);l(a[5],2,20,6,16);b(a[5],1,20,2,2);
  l(a[2],3,12,12,21,2);l(a[4],3,11,13,21,2);l(a[5],4,11,13,20);
  e(ink,8,16,2);e(c[4],8,16,1);b(c[6],8,15);twinkle(17,12,2,c[5]);break;
 case 'coin':
  e(ink,12,12,10);e(a[2],12,12,9);e(a[4],12,11,9);e(a[5],12,10,8);
  e(a[2],12,11,7);e(a[4],12,12,6);b(a[2],10,8,4,9);b(a[5],10,7,3,9);b(a[6],10,8,1,7);b(a[6],5,5,3,2);b(a[5],15,19,3);
  twinkle(17,5,2,a[6]);break;
 case 'potion':{
  const u=v?gold:colors('3d2240 822343 b92b48 db3a52 f9575d ff9984 fffdd3');
  e(ink,12,15,9,8);e(ice[3],12,15,8,7);e(ice[5],12,15,7,6);e(u[1],12,16,7,5);
  e(u[3],11,16,6,4);e(u[4],12,14,6,2);b(u[5],7,13,7);b(u[5],14,17,3,2);
  b(ink,8,2,9,8);b(a[2],9,1,7,5);b(a[4],9,1,6,2);b(ink,6,5,13,4);b(ice[3],7,6,11,2);b(ice[5],8,6,8);
  b(ice[4],9,8,7,3);b(ice[6],9,8,2,4);b(ice[6],6,12,2,5);b(ice[6],7,16,2,2);
  b(u[6],11,14,2,5);b(u[6],10,15,5,2);break
 }
 case 'lamp':case 'lantern':case 'light':{
  const col=key==='light'?blades[1]:a;
  edge(ink,7,0,10,8,2);edge(a[3],8,1,8,7,2);edge(a[5],9,1,6,6);edge(ink,10,3,4,3);
  edge(ink,5,5,14,17,2);b(a[1],6,8,12,11);b(col[3],7,9,10,9);b(col[4],8,8,8,10);b(col[5],9,9,6,9);
  edge(ink,4,6,16,4);b(a[3],5,7,14,2);b(a[5],6,7,9);
  edge(ink,4,18,16,5);b(a[3],5,19,14,2);b(a[5],6,19,8);
  b(col[6],11,10,2,7);b(col[6],9,12,6,3);b(a[2],6,11,1,6);b(a[5],7,10,1,7);
  twinkle(20,5,2,col[5]);twinkle(2,15,1,col[5]);break
 }
 case 'dash':case 'wave':
  path(ink,[1,16,9,8,17,4,21,8,18,14,12,18,3,21],3);
  poly('#247998',[2,17,11,8,19,5,22,9,16,17,5,21,10,15]);
  path('#51cee1',[2,18,14,8,20,6,20,12,15,16,7,19],2);
  path('#d9ffff',[4,14,13,7,20,5,22,8,20,12,15,15],2);
  path('#b6f7ff',[1,21,9,17,15,11],2);path('#51e7ef',[1,10,8,6,15,5],1);
  b('#dcffff',4,8,3);b(ice[4],2,12,3);twinkle(18,18,3,'#e7ffff');break;
 case 'armor':
  poly(ink,[1,9,5,4,9,3,10,5,14,5,15,3,19,4,23,9,21,13,19,13,19,21,5,21,5,13,3,13]);
  poly(c[2],[2,9,6,5,9,5,10,7,14,7,16,5,19,6,22,10,20,12,17,11,18,20,6,20,7,11,4,12]);
  poly(c[3],[6,6,11,9,17,6,15,17,7,17]);path(c[5],[3,9,6,5,11,9,17,5,21,9],2);
  path(c[4],[7,11,12,14,16,11]);path(c[4],[7,14,12,17,16,14]);b(a[4],6,17,12,2);b(a[6],10,17,3,2);b(a[5],11,9,2,3);break;
 case 'charm':case 'gem':case 'pearl':
  if(key==='charm'){
   if(v===1){
    path(a[3],[3,3,4,7,12,11,20,7,21,3],2);path(a[5],[3,3,4,7,12,11,20,7,21,3]);
    e(ink,12,12,7);e(blades[1][2],12,12,6);e(blades[1][4],11,12,5);b(ink,4,16,17,5);b(a[4],5,17,15,3);b(a[6],5,17,11);b(a[3],10,20,5,2);
    b(ice[5],9,9,3,5);b(ice[6],8,11,2,2);break
   }
   if(v===2){
    poly(ink,[2,19,6,13,3,8,8,8,11,2,16,8,22,4,20,16,12,21]);
    for(const [x,y] of [[4,9],[11,5],[19,7],[19,14]]){l('#bc392c',9,17,x,y,3);l('#fe8d29',10,16,x,y,2);l('#ffdb68',11,16,x,y)}
    e(ink,10,16,5);e(a[3],10,16,4);e(a[5],10,16,2);b(a[6],9,14,2);break
   }
   if(v===3){
    e(ink,12,12,10);e(c[3],12,12,9);e(c[5],11,11,8);e(ink,15,8,8);e(c[2],15,8,6);
    e(c[4],15,8,4);b(c[6],14,5,2,6);b(c[6],12,7,6,2);twinkle(6,16,2,a[5]);break
   }
   path(a[1],[3,2,4,9,12,15,19,9,21,2],2);path(a[5],[3,2,4,9,12,15,19,9,21,2]);
   e(ink,12,15,7);e(a[4],12,15,6);e(a[2],12,16,5);e(c[4],12,15,4);e(c[5],11,14,2);b(c[6],10,13,2);break;
  }
  if(key==='pearl'){
   if(v===0){
    e(ink,12,12,10);e('#7167ca',12,12,9);e('#434baf',12,11,8);e('#aec8ff',12,12,8);e('#ecf4ff',11,11,7);e('#6559b4',14,9,6);e('#8171dc',14,9,5);
    twinkle(14,8,3,'#eaf7ff');b('#c1fafe',8,18,6);break
   }
   if(v===1){
    e(ink,12,12,10);e('#196596',12,12,9);e('#69edff',12,11,8);e('#a7ffe9',12,12,7);e('#28b2c9',12,12,6);
    e('#2862a0',12,12,4,6);e('#172846',12,12,2,5);b('#fbffff',9,7,4,2);b('#dbfff0',14,12,2,2);twinkle(17,6,2);break
   }
   e(ink,12,13,9);e('#835db3',12,13,8);e('#b590ec',12,12,7);e('#edc6ff',11,10,5);e('#fff7ff',10,9,3,2);b('#75eeeb',10,19,4);twinkle(19,6,3);break;
  }
  crystal(12,22,20,c);twinkle(16,8,2);break;
 case 'shell':{
  if(v===0){
   poly(ink,[2,12,5,7,9,6,12,3,19,3,22,6,21,12,17,17,11,18,3,22,4,17]);
   poly('#c57347',[3,12,6,8,10,7,13,4,18,4,21,6,20,12,15,16,9,17,4,20,6,15]);
   e('#ffddb2',11,12,6,5);e('#fbb672',16,8,4,4);e('#fff3c8',15,7,3,2);
   path('#ce6646',[6,10,8,15,12,16]);path('#ce6646',[9,8,11,12,15,14]);path('#f6ae6a',[4,19,7,14,5,11]);b('#fff9dc',8,8,3,2);b('#fff8d7',13,11,3,2);break
  }
  if(v===2){
   edge(ink,2,6,20,13,5);e(ink,12,12,10,8);e('#b05958',12,12,9,7);e('#ffb890',12,11,9,6);
   e('#ffe5b4',12,10,8,5);path('#fff7cf',[4,10,8,6,15,6,19,9]);path('#e0765e',[4,12,8,15,17,15,21,12]);
   b(ink,9,10,8,8);b('#d73637',10,11,6,6);b('#ffdb9b',12,12,1,4);b('#ffdb9b',11,13,4,1);break
  }
  const j=['#db7358','#f48d6d','#ffd6ac','#fff6c7'];
  poly(ink,[1,13,2,8,6,7,7,4,17,4,18,7,22,8,23,13,15,21,9,21]);
  for(let z=-2;z<=2;z++){
   const x=12+z*4,y=6+abs(z)*2;
   l(j[0],10,17,x-1,y,4);l(j[1],11,18,x-1,y,3);l(j[2],11,18,x-1,y,2);b(j[3],x-1,y,3,2)
  }
  b(j[0],9,19,7,2);b(j[3],10,19,4);break
 }
 case 'feather':case 'leaf':
  if(v===0){
   poly(ink,[2,22,5,13,8,6,15,1,21,2,21,10,16,16,10,18]);
   poly('#bd4834',[5,16,7,10,14,3,20,3,18,13,13,15]);poly('#fa8939',[8,14,11,8,16,4,20,4,14,11]);
   poly('#463443',[12,6,15,2,21,2,20,9,17,10]);l('#ffd280',3,20,15,7,2);b('#fff1b0',7,14,3);l('#e45d34',10,10,14,9);break
  }
  if(v===2){
   poly(ink,[1,14,3,5,7,3,12,9,13,4,20,2,23,8,18,18,11,18,8,22,5,20]);
   poly('#e8562f',[3,14,4,5,7,4,11,10,10,18,6,19]);poly('#fc9b48',[10,17,14,6,20,3,21,8,16,16]);
   l('#ffcf66',8,19,6,7);l('#ffe288',7,20,18,6,2);b('#fff5c6',15,8,3);b('#ffb779',5,10,2,2);break
  }
  poly(ink,[4,17,5,10,12,3,22,2,19,12,10,19,6,18,3,22,1,21]);
  poly('#dd5428',[6,17,7,10,12,4,21,3,18,12,10,18]);poly('#f99930',[6,16,7,10,12,4,21,3]);
  path('#ffe563',[2,21,15,8,20,4],2);b('#fff3be',10,8,3,2);b(ink,9,11,3);b(ink,14,13,4);break;
 case 'star':
  poly(ink,[12,0,16,8,23,11,17,15,12,23,8,15,1,11,8,8]);
  poly(a[4],[12,2,15,9,21,11,15,14,12,21,9,14,3,11,9,9]);
  poly(a[6],[12,4,12,12,5,11,10,9]);twinkle(19,4,2,a[5]);break;
 case 'heart':
  poly(ink,[1,6,5,2,9,2,12,5,15,2,19,2,23,6,23,12,12,23,1,12]);
  poly('#ae2946',[2,7,5,4,9,4,12,7,16,4,19,4,22,7,22,11,12,21,2,11]);
  poly('#ff545f',[3,7,6,4,9,4,12,8,15,5,18,5,21,8,20,11,12,17,3,10]);b('#ffa38a',5,6,4,2);b('#fff9da',5,7,2,3);break;
 case 'chest':shift(12,20,()=>chest(false));break;
 case 'bag':
  edge(ink,8,1,8,6);b(a[3],9,2,6,4);b(ink,10,3,4,3);
  edge(ink,1,10,22,11,2);b(wood[4],2,11,19,8);edge(ink,4,5,16,18,2);edge(wood[2],5,6,14,16,2);
  edge(wood[4],5,6,14,8);b(wood[5],6,6,11,2);b(wood[6],6,7,7);
  b(ink,5,13,14,2);b(wood[3],6,15,12,6);b(wood[5],6,15,12,1);b(wood[2],7,18,10,1);
  for(let i of [7,15]){b(wood[1],i,7,2,10);b(a[4],i,12,2,3);b(a[6],i,12,2)}
  b(a[5],11,10,2,2);break;
 case 'book':
  edge(ink,3,2,18,21,2);b('#664033',4,3,16,18);b('#bc5c39',5,3,14,15);b('#e9914e',5,3,13,2);
  b('#653239',7,3,2,15);b('#fff0c0',5,18,15,3);b('#e1a464',6,19,13);b('#e23f42',15,18,2,6);
  b(a[4],12,7,3,8);b(a[5],10,9,7,3);b('#fff8c9',12,9,3,3);break;
 case 'compass':case 'map':case 'gear':
  e(ink,12,12,11);e(a[4],12,12,10);e(a[2],12,12,9);e('#213d54',12,12,8);
  b(a[5],11,3,2,2);b(a[5],11,19,2,2);b(a[5],3,11,2,2);b(a[5],19,11,2,2);
  poly('#d7eada',[5,18,9,9,14,14]);poly('#ef6143',[9,9,19,5,14,14]);l('#fff6ae',9,9,14,14);b(a[4],11,11,2,2);break;
 case 'pause':
  for(let i of [5,14]){edge(ink,i-1,3,7,18);b('#ffca64',i,4,5,16);b('#fff5bf',i,4,4,13)}break;
 case 'mute':case 'sound':
  poly('#ffebaf',[2,8,6,8,12,3,12,21,6,16,2,16]);
  if(key==='mute'){l('#ff9b64',15,8,21,14,2);l('#ff9b64',15,14,21,8,2)}
  else for(let i=0;i<2;i++)path('#ffecb2',[15+i*3,8-i*3,17+i*4,10-i,17+i*4,13+i,15+i*3,15+i*3],2);
  break;
 case 'shop':{
  b(wood[2],4,8,16,13);b(wood[4],5,12,14,8);b(ink,7,13,10,4);
  for(let i=0;i<5;i++)b(i%2?a[5]:'#f45e44',2+4*i,4,4,i%2?6:8);break
 }
 case 'skull':
  e('#f8e4af',12,10,9,8);b('#f8e4af',7,15,10,6);e(ink,8,10,2,3);e(ink,16,10,2,3);b(ink,11,13,2,2);b(ink,10,18,1,3);b(ink,13,18,1,3);break;
 case 'shield':
  poly(a[4],[2,4,12,2,22,4,21,14,12,23,3,14]);poly(c[2],[5,6,12,4,19,6,18,13,12,20,6,13]);b(c[4],11,6,2,11);b(c[5],8,9,8,2);break;
 case 'key':e(a[4],7,7,6);e(ink,7,7,3);l(a[4],10,10,19,19,3);l(a[4],15,17,13,19,3);break;
 case 'close':l(a[5],4,4,18,18,3);l(a[5],4,18,18,4,3);break;
 default:twinkle(12,12,10,a[4]);twinkle(12,12,6,a[6])
 }
}
function icon(ctx,key,x,y,size,v=0){
 const mob=['slime','crab','wisp','boss'].includes(key),s=key==='boss'?70:key==='crab'?32:key==='wisp'?28:24;
 const atlas=cached('item'+key+v,s,s,()=>{
  if(mob)enemy({type:key,x:s*.5,y:s*.5+(key==='boss'?21:10)},clamp(v,0,2),.6);
  else renderIcon(key,v)
 });
 const old=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
 ctx.drawImage(atlas,round(x),round(y),round(size),round(size));ctx.imageSmoothingEnabled=old;
}


// Port details and ambient animation. These run on scene time, never game-state time.
function windmill(x,y,t){
 const a=wood;
 spr('mill',61,84,30,79,x,y,()=>{
  const C=colors('392338 81373b 994535 c25132 e7793d ffba51 fff78a');
  const wall=colors('3b2a37 754034 995a42 c08052 ecae6c ffda8e ffefbb');
  e('#48294060',1,-1,20,6);
  poly(ink,[-17,1,-12,-44,12,-44,17,1]);
  poly(wall[2],[-15,-1,-11,-43,11,-43,15,-1]);
  poly(wall[4],[-15,-1,-11,-43,5,-43,10,-1]);
  poly(wall[5],[-14,-1,-11,-40,-3,-40,-5,-2]);
  for(let j=0;j<25;j++){
    const dx=(j*37)%22-11,dy=-2-(j*73)%33;
    b(dx<0?wall[4]:wall[3],dx,dy,3,1)
  }
  for(let i of [-37,-21,-5]){
   b(a[0],-15,i,31,3);b(a[3],-14,i,29,1);b(a[5],-14,i,14,1)
  }
  for(let i of [-1,1]){
    l(a[1],11*i,-40,15*i,-3,2);
    l(a[2],6*i,-37,8*i,-4,2)
  }
  b(ink,-6,-12,13,13);edge(ink,-6,-16,13,11,3);
  edge('#623539',-5,-15,11,8,2);b('#623539',-5,-11,11,11);
  for(let i=-4;i<=4;i+=2)b(a[3],i,-12,1,12);
  b(a[2],-5,-12,10);b(a[1],-5,-4,10);b(gold[4],2,-8,2,2);
  for(let i of [-1,1]){edge(ink,i*10-2,-15,5,7);b(gold[4],i*10-1,-14,3,5);b(gold[6],i*10-1,-13,2,3)}
  poly(ink,[-18,-40,-10,-54,0,-63,10,-54,18,-40]);
  poly(C[2],[-16,-41,-9,-54,0,-60,9,-54,16,-41]);
  poly(C[4],[-16,-41,-9,-53,0,-60,3,-52,6,-41]);
  path(C[5],[-15,-42,-8,-54,-1,-59]);path(C[1],[-13,-47,12,-47]);path(C[1],[-8,-54,9,-54]);
  b(ink,-2,-67,4,8);b(gold[4],-1,-65,2,5);
  b(ink,1,-67,14,8);b(C[3],1,-66,13,6);b(C[5],2,-66,12,1);b('#ffefae',5,-65,2,4);
  b(gold[5],-1,-68,2,2)
 });
 shift(x,y-42,()=>{
  for(let i=0;i<4;i++){
   const ang=t*.56+i*PI*.5,c=cos(ang),s=sin(ang);
   const q=(u,v)=>[u*c-v*s,u*s+v*c];
   const segment=(color,d1,d2,z,w)=>poly(color,[...q(d1,z),...q(d2,z),...q(d2,z+w),...q(d1,z+w)]);
   segment(ink,0,30,-1.5,3.5);segment(ink,10,30,-1,9);
   segment(a[3],2,29,0,1);segment('#ffdea0',11,29,1,6);
   segment('#fff2bd',11,28,2,3);segment('#ef8b48',25,28,1,6);
   for(let j of [11,16,21,27])segment(a[3],j,j+1,1,6);
   const p1=q(11,6),p2=q(29,6);l(a[2],p1[0],p1[1],p2[0],p2[1])
  }
  e(ink,0,0,5);e(a[3],0,0,4);e(gold[4],-1,-1,2);b(gold[6],-2,-2,2,1);
 });
}
const amethyst=colors('211c46 34326e 453b92 755dc3 ac84e7 e5b9fb fde9ff');
function garden(x,y,seed,t,onWater=false,large=false){
 const col=seed%2?amethyst:blades[1];
 const n=large?1.25:.85;
 if(onWater){
  e('#111c4177',x,y+2,16*n,5);e('#8dc1ee99',x,y,14*n,4);
  b('#c4ddff88',x-12+3*sin(t+x),y+6,9);b('#bfdbff77',x+6+sin(t*2),y+8,8);
  for(let j=0;j<5;j++)b(col[4]+'50',x-j*2+sin(t*2+j),y+5+j*2,11-j)
 }
 spr('crystals'+seed,43,51,21,45,x,y,()=>{
  const rng=stream(seed+181);
  stone(0,-2,13,styles[2],rng);
  crystal(-6,-3,22+seed%8,col);crystal(2,-4,28+seed%11,col);crystal(10,-2,19,ice);crystal(-12,-1,14,ice);
  for(let j=0;j<6;j++)stone(rng(-12,13),rng(-1,2),rng(2,5),styles[2],rng)
 },n);
 shine(x+1,y-18*n,31*n,col[4],.18+.045*sin(t*3+seed));
 if(sin(t*2+seed)>.55)twinkle(x+2,y-30*n,2,'#edffff')
}
function starbell(x,y,t,seed){
 b(ink,x-1,y-26,3,26);b('#725991',x,y-24,1,23);b('#bba3cd',x,y-23,1,5);
 e(ink,x,y-25,6);e('#6f86e1',x,y-25,5);e('#b4ebff',x-1,y-26,4);e('#394787',x+1,y-27,3);
 b(ice[5],x-2,y-17,5);b(amethyst[4],x-2,y-16,5,2);b('#98fff5',x,y-14,1,5);
 twinkle(x+5,y-29+sin(t*2+seed),2,'#f7eaff');shine(x,y-24,21,'#87c9ff',.26+.08*sin(t*3+seed))
}
function shorepost(x,y,t,stage){
 if(stage===2){starbell(x,y,t,x);return}
 const a=wood;
 b(ink,x-2,y-27,5,27);b(a[3],x-1,y-26,3,26);b(a[5],x-1,y-26,1,25);b(ink,x-3,y-6,7,6);b(a[2],x-2,y-5,5,5);b(a[5],x-2,y-5,5);
 b(gold[3],x-2,y-27,5,2);b(gold[5],x-2,y-27,4);
 b(ink,x-2,y-24,13,4);b(a[4],x-1,y-23,11,2);b(a[6],x,y-23,8);
 l(a[1],x+1,y-17,x+6,y-22,2);
 const z=x+8+round(sin(t*2+x));b(ink,x+8,y-20,1,5);lantern(z,y-12);shine(z,y-12,12,'#ffbd56',.27+.05*sin(t*3+x))
}
function pennants(x,y,u,v,t,theme){
 const a=theme?[ '#e78234','#ffe989','#be4039','#89d5bd' ]:['#f76e44','#fff2a6','#40c4bf','#ffad47'];
 const n=max(2,round((u-x)/9)),z=Math.sin(t*1.4)*.7;
 const yAt=f=>y+(v-y)*f+sin(f*PI)*(5+z);
 for(let i=0;i<n;i++){
  const f=i/n,d=(i+1)/n,xx=x+(u-x)*f,w=(u-x)/n,y0=yAt(f),y1=yAt(d);
  l('#513c3a',xx,y0,xx+w,y1);
  const shift=sin(t*4-i)*1.6,mid=(y0+y1)/2;
  poly(a[i%4],[xx+1,y0+1,xx+w-1,y1+1,xx+w*.55+shift,mid+6]);
  b('#ffecc5',xx+1,y0,1,2)
 }
}
function maple(x,y,u){
 const a=cos(u)>0?'#f8932f':'#e75436';
 b(a,x-1,y-1,3,3);b(a,x-2,y-1);b(a,x+2,y-1);b('#ffcc58',x,y-2);b('#ffcf56',x-1,y);b('#bd4325',x,y+2)
}
function motes(m,view,t){
 const {camX:X,camY:Y,w,h,player}=view,s=m.stage;
 const n=s===1?43:s===2?70:27;
 for(let i=0;i<n;i++){
  const phase=i*2.143+t;
  const x=((i*101.13+cos(phase)*5+t*(s===2?1.1:7+i%9)-X*.3+w+5000)%(w+24))-12;
  const y=((i*139.37+sin(phase*1.3)*5+t*(s===1?12:s===2?-3:3)-Y*.3+h+5000)%(h+20))-10;
  const a=.5+.5*sin(phase*1.5);
  const px=x+X,py=y+Y;
  if(a<.12||abs(px-player.x)<20&&abs(py-player.y)<30)continue;
  if(s===1&&i%3===1){
   fade(a*.86,()=>maple(px,py,phase*2))
  }else if(s===2&&i%2===0){
   shine(px,py,6,'#aeefff',a*.32);
   if(a>.86&&i%4===0)twinkle(px,py,2,'#e0f6ff');else b('#b5faff',px,py)
  }else{
   fade(a*.78,()=>b(s===0?'#fffcc3':s===1?'#ffdb82':'#ebd8ff',px,py,i%3===1?2:1))
  }
 }
}
function gull(x,y,t){
 const s=round(sin(t*5.9)*2);
 path('#25445e',[x-5,y+s+1,x-2,y,x,y+2,x+2,y,x+5,y+s+1]);
 path('#fff5df',[x-5,y+s,x-2,y-1,x,y+1,x+2,y-1,x+5,y+s]);
 b('#fbdb7a',x+1,y)
}
function setPieces(m,view,t,list,visible){
 const s=m.stage;
 const add=(x,y,height,r,paint)=>{
  if(!visible({x,y}))return;
  list.push({y,paint:()=>{
   const cover=a=>abs(a.x-x)<r&&a.y<y&&a.y>y-height;
   fade(cover(view.player)||view.enemies?.some(cover)?.31:1,paint)
  }})
 };
 if(s===0){
  // Rigging between the market's canopy and the first mooring.
  add(133,330,52,34,()=>{
   b(ink,118,278,3,50);b(wood[4],119,277,1,51);e(gold[4],119,277,2);
   pennants(119,281,157,277,t,0)
  })
 }
 if(s===1){
  for(const [x,y]of [[350,443],[730,390]])add(x,y,76,30,()=>windmill(x,y,t));
  for(const [x,y]of [[51,375],[432,376],[748,317],[459,98]]){
   if(!visible({x,y}))continue;
   for(let i=0;i<8;i++){
    const a=x+sin(i*1.8+t*.6)*22,b=y+cos(i*1.3+t*.5)*10;
    fade(.64,()=>maple(a,b,t+i))
   }
  }
 }
 if(s===2){
  for(const [x,y] of [[309,293],[117,224],[294,199],[436,193],[721,132],[664,354],[340,544],[468,458],[768,504],[934,585],[862,250]]){
   add(x,y,35,16,()=>garden(x,y,(x+y)%79,t))
  }
  for(const [x,y]of [[82,401],[307,403],[390,255],[702,420],[80,528],[946,309],[993,347],[662,573],[727,243],[422,572],[201,172]]){
    if(visible({x,y}))garden(x,y,41+x%73,t,true,true)
  }
 }
 for(const [a,b,c,d] of m.bridges){
  const x=a===c?a-16:a, y=a===c?b:b-16;
  if(s===1&&a===341)continue;
  add(x,y,31,9,()=>shorepost(x,y,t,s));
  if(a!==c&&c-a>175)add(c,d-16,31,9,()=>shorepost(c,d-16,t,s))
 }
 if(s!==2){
  for(let k=0;k<2;k++){
   const x=(t*14+539*k+131)%W,y=85+k*448+sin(t*.65)*13;
   if(visible({x,y})){
    gull(x,y,t);gull(x-15,y+7,t+.19);gull(x-24,y-1,t+.38)
   }
  }
 }
}
function atmosphere(m,view,t){
 const {w,h,camX:x,camY:y,player:p}=view,s=m.stage;
 // Skylight, gentle edge shading and small fireflies.
 const k=s===0?'#ffec8e':s===1?'#ff974c':'#9382ff';
 const top=cached('skylight'+s,128,88,()=>{
  const sky=g.createLinearGradient(0,0,68,85);
  sky.addColorStop(0,k+'30');sky.addColorStop(.63,k+'00');
  g.fillStyle=sky;g.fillRect(0,0,128,88);
  const vignette=g.createRadialGradient(64,44,22,64,44,84);
  vignette.addColorStop(0,'#14193600');vignette.addColorStop(.56,'#14193606');
  vignette.addColorStop(1,['#111c3c34','#3c153c40','#070e4559'][s]);
  g.fillStyle=vignette;g.fillRect(0,0,128,88)
 });
 g.drawImage(top,x,y,w,h);
 if(s===2)shine(p.x,p.y-8,42,'#ffd265',.09+.02*sin(t*5));
 motes(m,view,t)
}


function draw(ctx,view){
 const {map:m,camX:X,camY:Y,t,w,h,player:p,objects=[],enemies=[],drops=[]}=view;
 g=ctx;g.save();g.imageSmoothingEnabled=false;g.translate(-X,-Y);ocean(m,view,t);
 const visible=({x,y})=>x>X-56&&x<X+w+56&&y>Y-40&&y<Y+h+114;
 boat(m,t);
 const list=[];
 setPieces(m,view,t,list,visible);
 for(const q of m.props)if(visible(q)){
  const s=q.s;
  if((q.type==='banner'&&m.stage===0)||(m.stage===1&&q.x===343&&q.y===443)||(m.stage===2&&q.x===309&&q.y===293))continue;
  if(q.type==='tree'){e('#172b454d',q.x+6*s,q.y-2,27*s,11*s);e('#182c4250',q.x,q.y-2,17*s,8*s)}
  else shade(q.x,q.y,q.type==='stall'?31:9,q.type==='stall'?7:3);
  list.push({y:q.y,paint:()=>{
   const cover=a=>a.y<q.y&&(q.type==='tree'?((a.x-q.x)/(32*s+5))**2+((a.y-10-q.y+34*s)/(36*s+8))**2<1:a.y>q.y-65*s&&abs(a.x-q.x)<32*s+5);
   const occlude=['stall','tree','ruin'].includes(q.type)&&(cover(p)||enemies.some(cover));
   fade(occlude?.36:1,()=>prop(q,m.stage,t))
  }})
 }
 for(const q of objects)if(visible(q)){
  if(q.type!=='hidden')shade(q.x,q.y,q.type==='gate'?28:q.type==='light'?19:10,q.type==='gate'?7:4);
  list.push({y:q.y,paint:()=>{
   const d=q.type==='gate'?107:q.type==='light'?54:24;
   const cover=a=>a.y<q.y&&a.y>q.y-d&&abs(a.x-q.x)<(d>30?32:15);
   const occlude=cover(p)||enemies.some(cover);
   fade(occlude?.45:1,()=>relic(q,m.stage,t,view))
  }});
 }
 for(const q of drops)if(visible(q)){
  shade(q.x,q.y,5,2);list.push({y:q.y,paint:()=>icon(g,q.icon,q.x-6,q.y-13+sin(t*4),12)})
 }
 for(const q of enemies)if(visible(q)){
  shade(q.x,q.y,q.type==='boss'?21:9,q.type==='boss'?7:3);
  const big=q.type==='boss',behind=abs(p.x-q.x)<(big?39:18)&&p.y<q.y&&q.y-p.y<(big?50:22);
  list.push({y:behind?p.y-.25:q.y,paint:()=>enemy(q,m.stage,t)});
 }
 shade(p.x,p.y,10,3);
 list.push({y:p.y+.5,paint:()=>{
   if(enemies.some(q=>abs(q.x-p.x)<(q.type==='boss'?33:17)&&abs(p.y-q.y)<(q.type==='boss'?44:18))){
    e('#fffacb7a',p.x,p.y-16,12,14);shine(p.x,p.y-15,20,'#fff8df',.27)
   }
   hero(p,t)
 }});
 list.sort((a,b)=>a.y-b.y);
 for(const q of list)q.paint();
 atmosphere(m,view,t);
 g.restore();
}
window.Art={map,draw,icon,traveler};
})();
