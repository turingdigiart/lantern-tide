/* The same four-note mailboat call passes from bell to bass at night. */
let soundCtx=null,mixer=null,beatAt=0,beat=0,lastMotif='',noiseBuffer=null;
const pitch=n=>440*2**((n-69)/12);
function unlockAudio(){
 if(options.mute||!(window.AudioContext||window.webkitAudioContext))return;
 try{
   if(!soundCtx){
     soundCtx=new (window.AudioContext||window.webkitAudioContext)();
     mixer=soundCtx.createGain();mixer.gain.value=.54;
     const limiter=soundCtx.createDynamicsCompressor();mixer.connect(limiter);limiter.connect(soundCtx.destination);
     noiseBuffer=soundCtx.createBuffer(1,soundCtx.sampleRate*.42,soundCtx.sampleRate);
     const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=random()*2-1;
   }
   if(soundCtx.state==='suspended')soundCtx.resume().catch(()=>{});
 }catch{}
}
function volume(){
 if(mixer)mixer.gain.setTargetAtTime(options.mute?0:.54,soundCtx.currentTime,.015);
}
function tone(n,d=.22,volume=.12,type='triangle',delay=0,end=null){
 if(!soundCtx||!mixer||options.mute||soundCtx.state==='closed')return;
 const at=soundCtx.currentTime+delay,o=soundCtx.createOscillator(),g=soundCtx.createGain();
 o.type=type;o.frequency.setValueAtTime(pitch(n),at);
 if(end!==null)o.frequency.exponentialRampToValueAtTime(pitch(end),at+d*.78);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(max(.001,volume),at+.009);
 g.gain.exponentialRampToValueAtTime(.0001,at+d);
 o.connect(g);g.connect(mixer);o.start(at);o.stop(at+d+.015);
}
function noise(hz,d=.13,vol=.17){
 if(!soundCtx||!noiseBuffer||options.mute)return;
 const n=soundCtx.createBufferSource(),f=soundCtx.createBiquadFilter(),g=soundCtx.createGain(),at=soundCtx.currentTime;
 n.buffer=noiseBuffer;f.type='bandpass';f.frequency.value=hz;f.Q.value=1.1;
 n.connect(f);f.connect(g);g.connect(mixer);
 g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+d);
 n.start(at);n.stop(at+d);
}
function sfx(name,v=0){
 if(!soundCtx||options.mute)return;
 const seq=(notes,delay=.08,d=.38,a=.16,type='triangle')=>notes.forEach((n,i)=>tone(n,d,a,type,i*delay));
 switch(name){
 case 'dash':noise(1050,.19,.22);tone(72,.13,.06,'sine',0,49);break;
 case 'hit':noise(1950,.15,.34);tone(53+v,.12,.20,'triangle',0,24);tone(84+v*3,.09,.042,'square');break;
 case 'slash':noise(1570,.17,.18);tone(58+v*3,.11,.06,'sine',0,43);break;
 case 'hurt':noise(600,.22,.32);tone(46,.21,.20,'sawtooth',0,30);break;
 case 'death':seq([64,62,57,52],.18,.95,.19);break;
 case 'coin':case 'drop':seq([86,93],.055,.21,.09,'sine');break;
 case 'gear':seq([66,69,78],.048,.24,.09,'square');break;
 case 'heal':seq([66,71,74,78],.066,.34,.15,'sine');break;
 case 'pulse':tone(38,.52,.22,'triangle',0,50);seq([62,69,74,81],.052,.50,.1,'sine');noise(2150,.30,.15);break;
 case 'light':seq([74,78,81,86,90],.10,.78,.18,'sine');tone(50,1.35,.18);break;
 case 'chest':seq([62,66,69,73,81],.061,.35,.13);break;
 case 'level':seq([69,73,76,78,81,85],.075,.46,.16);break;
 case 'bossWin':case 'final':seq([50,57,62,66,69,74,81,74],.125,.89,.17);break;
 case 'sail':seq([50,57,69,74,78],.12,.65,.15);noise(550,.36,.2);break;
 case 'warn':tone(40,.36,.13,'triangle',0,34);tone(47,.32,.09,'square',0,40);break;
 case 'click':tone(79,.12,.085);break;
 }
}
function musicStep(){
 if(!soundCtx||options.mute||!options.music||panel||soundCtx.state!=='running')return;
 const now=soundCtx.currentTime;
 const battle=boss?.alert&&boss.ai!=='return',motif=S.stage+(battle?'-b':'-s');
 if(lastMotif!==motif){lastMotif=motif;beat=0;beatAt=now}
 if(beatAt<now-.11)beatAt=now;
 const duration=battle?.179:[.28,.245,.326][S.stage],scale=isle.song;
 while(beatAt<now+.075){
   const d=max(0,beatAt-now),i=beat%32,bar=floor(beat/8)%8;
   const root=scale[[0,2,3,1,0,3,2,0][bar]]-24;
   if(i%8===0||battle&&i%4===0)tone(root,duration*7,.095,'triangle',d);
   if(i%4===2)tone(root+7,duration*4,.044,'triangle',d);
   if(battle){
     const m=[0,2,4,3,0,1,3,4,0,2,3,5,4,3,2,1][i%16];
     tone(scale[m]-12,duration*1.9,.055,'square',d);
     if(i%4===0)tone(42,.18,.16,'sine',d,25);
   }else{
     const m=(bar<4?
       [0,null,2,null,3,2,null,1,0,null,null,null,2,null,4,null,5,null,3,2,0,null,1,null,2,null,null,1,0,null,null,null]:
       [4,null,5,null,7,null,6,4,3,null,null,null,2,0,1,null,2,null,3,4,2,null,0,null,1,null,null,null,0,null,null,null])[i];
     if(m!==null){
       tone(scale[m],duration*4.2,.075,'triangle',d);
       tone(scale[m]+12,duration*2.3,.024,'sine',d+.014);
       tone(scale[m],duration*2,.018,'sine',d+duration*1.5);
     }
   }
   beat=(beat+1)%64;beatAt+=duration;
 }
}
