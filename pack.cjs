// Keep the public API in a single closure. WebView receives one local, synchronous script.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = path.join(__dirname, 'src');
const names = [
 'entry', 'controls', 'touch', 'quality', 'keyOptions', 'display',
 'soundTiming', 'socketAudio', 'soundInfo', 'inputSchedule', 'nativeInfo',
 'performance', 'earphones', 'frameFlow', 'statistics', 'playback', 'status', 'panel',
 'editor', 'actions', 'lifecycle'
].map(s=>s+'.js');
const scripts = fs.readdirSync(src).filter(n=>n.endsWith('.js'));
if(new Set(names).size!==names.length || scripts.some(n=>!names.includes(n))) throw Error('unexpected script in src');
const body = names.map(n=>'// '+n+'\n'+fs.readFileSync(path.join(src,n),'utf8').trimEnd()).join('\n\n');
const script = '(function setupGameDeck(origin,css) {\n'+body+'\n})\n';
new vm.Script(script);
const target=path.join(__dirname,'assets/deck.js');
if(process.argv.includes('--check')){
 if(script!==fs.readFileSync(target,'utf8'))throw Error('stale generated asset, run node pack.cjs');
}else fs.writeFileSync(target,script);
