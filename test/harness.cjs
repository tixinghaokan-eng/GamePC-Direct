// Exercise the actual 3.1.1 frontend with isolated test fixtures, no external requests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('fs'), path=require('path'), ts=require(process.env.TS_PATH||'typescript');
const web=path.resolve(process.env.MOONLIGHT_SRC||path.join(__dirname,'../../moonlight-web-stream-3.1.1'),'web');
const raw=f=>fs.readFileSync(f,'utf8');
const labels=raw(path.resolve(__dirname,'../assets/labels.js')), css=raw(path.resolve(__dirname,'../assets/mobile.css'));
const origin='https://moonlight.test';
const call='('+labels+')('+JSON.stringify(origin)+','+JSON.stringify(css)+')';
const stubs={
  'api_bindings':'exports.StreamKeys={}',
  'config.js':"exports.default={path_prefix:''}",
  'uniffi/moonlight_common_bindings':'',
  'uniffi/entry':'exports.uniffiInitAsync=async()=>{};exports.setLogger=()=>{};exports.LogLevel={Debug:1}',
  'stream/input':'exports.defaultStreamInputConfig=()=>({})',
  'stream/keyboard':'exports.emptyKeyModifiers=()=>({})',
  'stream/index':"exports.Stream=class { constructor(){this.cb=[];this.input=new Proxy({getLocalCursorState:()=>({visible:false})},{get:(a,k)=>a[k]||(()=>{})});this.enabled=false} getInput(){return this.input} stop(){return Promise.resolve(true)} getAudioPlayer(){} getVideoRenderer(){} getStats(){return {toggle:()=>this.enabled=!this.enabled,isEnabled:()=>this.enabled,getCurrentStats:()=>({audioPipeline:'WebRTC',videoPipeline:'WebRTC',transport:{resolution:'Width: 1920, Height: 1080, Fps: 60',currentFps:59,codec:'H.264',packetsLost:0,decodeTimePerFrameMs:12.5},audio:{},video:{}})}} addInfoListener(cb){this.cb.push(cb)} mount(){window.testInfo=(detail)=>this.cb.forEach(cb=>cb({detail}))} }"
};
// Exercise actual TS ViewerApp, StreamInput, StreamSettings, keyboard, mouse and streamer size.
delete stubs['stream/input'];delete stubs['stream/keyboard'];
const vk=Object.fromEntries(Array.from(raw(path.join(web,'../src/api/bindings.rs')).matchAll(/pub const (VK_\w+): u16 = (0x\w+);/g),m=>[m[1],parseInt(m[2],16)]))
stubs.api_bindings='exports.StreamKeys='+JSON.stringify(vk);
stubs['uniffi/moonlight_common_bindings']=[
 "exports.MouseButton={Left:'L',Right:'R',Middle:'M',X1:'X1',X2:'X2'};",
 "exports.KeyAction={Down:'d',Up:'u'};exports.MouseButtonAction={Press:'d',Release:'u'};",
 "exports.ClientInputEvent=new Proxy({},{get:(_,type)=>class{constructor(args){Object.assign(this,{type,...args})}}});"
].join('\n');
const str=raw(path.join(web,'stream/index.ts'));
const sizeFunction=ts.transpileModule(str.slice(str.indexOf('export function getStreamerSize'),str.indexOf('function getVideoCodecHint')),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
stubs['stream/index']=sizeFunction+"\n"+'exports.Stream=class { constructor(api,hostId,appId,settings,screen,permissions){this.cb=[];this.input=new (require("stream/input.ts").StreamInput)(settings);this.settings=settings;this.permissions=permissions;this.sz=getStreamerSize(settings,screen);window.output=[];this.input.setControlStream({send:e=>output.push(e)});this.enabled=false;window.audioPlayer=new (require("stream/audio/audio_element.ts").AudioElementPlayer)()}getStreamerSize(){return this.sz}getMicrophoneListener(){}'+stubs['stream/index'].split('this.enabled=false}')[1].replace('window.testInfo=(detail)=>this.cb.forEach(cb=>cb({detail}))','window.testInfo=(detail)=>{this.input.onStreamStart({touch:true},this.sz);this.cb.forEach(cb=>cb({detail}))}');
const deckScript=raw(path.join(__dirname,'../assets/deck.js'));
const deck='('+deckScript+')('+JSON.stringify(origin)+','+JSON.stringify(raw(path.join(__dirname,'../assets/deck.css')))+')';

function bundle(name) {
  const compiled=new Map();
  function add(p) {
    const file=[p,p+'.ts',p+'/index.ts'].find(x=>Object.hasOwn(stubs,x)||(fs.existsSync(path.join(web,x))&&fs.statSync(path.join(web,x)).isFile()));
    if (!file)throw new Error('missing '+p);
    if(compiled.has(file))return file;
    compiled.set(file,'');
    let code;
    if(Object.hasOwn(stubs,file)) code=stubs[file];
    else if(file.endsWith('.css')){
      const source=raw(path.join(web,file)).replaceAll('../resources/','/resources/');
      code="let el=document.createElement('style');el.textContent="+JSON.stringify(source)+";exports.default={use(){document.head.appendChild(el)},unuse(){el.remove()}}";
    } else if(/\.(png|svg)$/.test(file))code='exports.default='+JSON.stringify('/'+file);
    else {
      code=ts.transpileModule(raw(path.join(web,file)),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:false}}).outputText;
      code=code.replace(/require\("([^"]+)"\)/g,(m,s)=>'require('+JSON.stringify(add(path.normalize(path.join(path.dirname(file),s))))+')');
    }
    compiled.set(file,code);
    return file;
  }
  const entry=add(name+'.ts');add('stream/audio/audio_element');
  return "(function(){const modules={"+[...compiled].map(([k,v])=>JSON.stringify(k)+':function(exports,require){\n'+v+'\n}').join(',\n')+"},cache={};function load(n){if(!cache[n]){cache[n]={};modules[n](cache[n],load)}return cache[n]}load("+JSON.stringify(entry)+")})();";
}
const pages={};for(const n of ['stream','index','admin'])pages[n]=raw(path.join(web,n+'.html')).replace('</body>','<script>'+bundle(n)+'</script></body>');
const role={role:{permissions:{allow_add_hosts:true,allow_codec_h264:true,allow_codec_h265:true,allow_codec_av1:true,allow_hdr:true,allow_transport_webrtc:true,allow_transport_websockets:true},default_settings:{language:'en'}}};
const mockHost={host_id:76,name:'Studio',paired:'Paired',current_game:0,server_state:'Free',https_port:1234};
module.exports=async function run(name,check){
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking','--disable-gpu','--disable-software-rasterizer']});
 try {
 const ctx=await b.newContext({isMobile:true,hasTouch:true,viewport:name==='one'?{width:880,height:400}:{width:890,height:392},locale:'zh-CN',deviceScaleFactor:name==='one'?3.6:1});
 const p=await ctx.newPage(); p.setDefaultTimeout(13000);p.setDefaultNavigationTimeout(30000);
 const errors=[],extra=[];let auth=false;
 p.on('pageerror',e=>{console.log('pageerror',e.stack?.split('\n').slice(0,3));errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load')) console.log(m.text().slice(0,150))});
 let loads={index:0,admin:0,stream:0};
 await p.route('**/*',async r=>{
   const u=new URL(r.request().url()),n=u.pathname;
   if(u.origin!==origin){extra.push(n);return r.abort()}
   if(['/', '/index.html','/admin.html','/stream.html'].includes(n)){
     let k=n==='/'?'index':n.slice(1,-5);loads[k]++;return r.fulfill({contentType:'text/html; charset=utf-8',body:pages[k]})
   }
   if(n==='/config.js')return r.fulfill({contentType:'application/javascript',body:''});
   if(n.startsWith('/resources/'))return r.fulfill({path:path.join(web,n)});
   let body={'/api/user':{role:'Admin',is_default_user:false},'/api/role':role,'/api/hosts':{hosts:[mockHost]},'/api/host':{host:mockHost},'/api/users':{users:[]},'/api/roles':{roles:[]}}[n]||{};
   if((n==='/api/authenticate'&&!auth)||n==='/api/login')return r.fulfill({status:401,body:''});
   return r.fulfill({contentType:'application/json',body:JSON.stringify(body)+'\n'})
 });
 const shot=async n=>{await p.waitForTimeout(350);await p.screenshot({scale:'css',path:path.join(__dirname,n+'.png')})};
 const lang=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mlSettings')));
 const install=async()=>p.evaluate(call);
 const target=origin+'/stream.html?hostId=76&appId=51&language=zh-CN';

 const get=s=>p.locator('#gamepc-deck '+s);
 const action=a=>get('button[data-do="'+a+'"]');
 const tap=async a=>action(a).tap();
 const set=async (id,v)=>get('#'+id).selectOption(String(v));
 const go=async(route)=>{
  if(route)await p.goto(route,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.testInfo);
  await install();assert(await p.evaluate(deck));assert(await p.evaluate(deck));
  await p.evaluate(()=>window.testInfo({type:'connectionComplete',capabilities:{touch:true}}));
  await action('toggle').waitFor();
 };
 const out=async()=>p.evaluate(()=>window.output.splice(0));
 const center=async loc=>{const r=await loc.boundingBox();assert.ok(r,loc.toString());return {x:r.x+r.width/2,y:r.y+r.height/2}};
 const cdp=await ctx.newCDPSession(p);
 const event=async(type,...points)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map((a,i)=>({x:Math.round(a.x),y:Math.round(a.y),id:a.id||i+1,radiusX:3,radiusY:3,force:.7}))});await p.waitForTimeout(25)};
 const keyEvents=arr=>arr.map(e=>[e.type,e.keyCode||e.button,e.action]);
 const login=()=>{auth=true};
 await check({login,assert,p,path,raw,ts,web,origin,errors,extra,loads,install,go,target,deck,get,action,tap,set,shot,lang,out,center,cdp,event,keyEvents});
 }finally{await b.close()}
};
