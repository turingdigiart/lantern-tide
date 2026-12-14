/* Build once into a caller-owned empty scratch destination, without npm. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const vm=require('node:vm');

if(process.argv.length!==3)throw Error('Usage: node src/build.cjs <scratch-output-directory>');
const repo=fs.realpathSync(path.resolve(__dirname,'..'));
const target=path.resolve(process.argv[2]);
const inRepo=dir=>{
  const rel=path.relative(repo,dir);
  return !path.isAbsolute(rel) && rel!=='..' && !rel.startsWith('..'+path.sep);
};
if(inRepo(target))throw Error('Choose a scratch directory outside this project.');
let ancestor=target;
while(!fs.existsSync(ancestor)){
  const parent=path.dirname(ancestor);
  if(parent===ancestor)throw Error('Scratch root is unavailable. Check the destination drive.');
  ancestor=parent;
}
if(inRepo(fs.realpathSync(ancestor)))throw Error('Destination resolves into the project.');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const modules=['data','engine','combat','audio','view','ui','menu','story','companions','input'];
const body='const Story='+read('story.json')+';\n'+modules.map(n=>read('game-'+n+'.js')).join('\n\n');
const script=read('art.js')+'\n\n(()=>{\n"use strict";\n'+body+'\n})();';
new vm.Script(script,{filename:'tidelight.js'});
if(/<\/script/i.test(script))throw Error('Inline script must not contain an end tag.');
const html=read('game-shell.html')
  .replace('/* STYLES */',()=>read('game.css')+'\n'+read('game-responsive.css')+'\n'+read('voyage.css')+'\n'+read('companions.css'))
  .replace('/* SCRIPT */',()=>script);
const name='潮灯旅人_v002_离线版.html';
fs.mkdirSync(target,{recursive:true});
if(inRepo(fs.realpathSync(target)))throw Error('Destination resolves into the project.');
const output=path.join(target,name);
fs.writeFileSync(output,html,{flag:'wx',encoding:'utf8'});
const buffer=fs.readFileSync(output);
if(!buffer.equals(Buffer.from(html,'utf8')))throw Error('Output readback failed.');
console.log(JSON.stringify({name,bytes:buffer.length,sha256:crypto.createHash('sha256').update(buffer).digest('hex')}));
