(function setupGameDeck(origin,css) {
// entry.js
'use strict';
if (window!==top || location.origin!==origin || location.protocol!=='https:' ||
    location.pathname!=='/stream.html' || !document.body?.classList.contains('stream') ||
    !document.querySelector('#sidebar-root') || !document.querySelector('#modal-overlay') ||
    !document.querySelector('#input') || !document.getElementById('root')) return false;
if(window.__gameDeck32)return true;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), copy=x=>JSON.parse(JSON.stringify(x));
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const stream=()=>window.app?.getStream?.(), input=()=>stream()?.getInput?.();
const side=document.querySelector('#sidebar-root'), dialog=document.getElementById('modal-overlay');
const shell=document.createElement('div');shell.id='gamepc-deck';
const shadow=shell.attachShadow({mode:'open'});
const style=document.createElement('style');style.textContent=css;shadow.append(style);
const box=document.createElement('div');box.id='box';shadow.append(box);
const $=x=>shadow.querySelector(x), all=x=>Array.from(shadow.querySelectorAll(x));
const iconpaths={
 sound:'M3 9v6h4l5 4V5L7 9zM15.7 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
 pad:'M6 6h12c2 0 3 2 3.5 5l.7 5c.4 3-2.5 4.1-4.1 2l-2.2-2.6H8L5.8 18c-1.6 2-4.4 1-4-2l.7-5C3 8 4 6 6 6z M6 10.8h4m-2-2v4m7.5-1h.1m2.4-2h.1',
 screen:'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zm8 14v3m-4 0h8M6 10V8h3m9 4v2h-3',
 chip:'M6 5h12q1 0 1 1v12q0 1-1 1H6q-1 0-1-1V6q0-1 1-1zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 pulse:'M2 12h5l3-8 4 16 3-8h5',
 sliders:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 0-4 0 2 2 0 0 0 4 0zm8 10a2 2 0 1 0-4 0 2 2 0 0 0 4 0z',
 edit:'M3 21l5-1 13-13-4-4L4 16z M14 6l4 4m-7 11h10',
 close:'M6 6l12 12 M6 18L18 6', plus:'M5 12h14m-7-7v14', apply:'M4 12l5 5L20 6',
 layers:'M12 3L2 8l10 5L22 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 undo:'M8 6l-5 5 5 5m-5-5h11q6 0 6 7',redo:'M16 6l5 5-5 5m5-5H10q-6 0-6 7',
 reset:'M4 12a8.5 8.5 0 1 0 3-6L4 9m0-5v5h5',
 dock:'M4 3h16v18H4zM5 16h14M9 8l3 3 3-3',
 del:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 finger:'M5 14l3 5q1 2 3 2h5q3 0 3-4v-6a1.5 1.5 0 0 0-3 0V9a1.5 1.5 0 0 0-3 0V8a1.5 1.5 0 0 0-3 0V4a1.5 1.5 0 0 0-3 0v10c-2-4-6-2-2 0z',
 back:'M20 12H4m6-6-6 6 6 6',
};
const icon=n=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+iconpaths[n]+'"/></svg>';
const btn=(id,t,c='',a='')=>'<button type="button" data-do="'+id+'" class="'+c+'" '+a+'>'+t+'</button>';
const ib=(id,n,label,disabled=false)=>btn(id,icon(n),'icon','aria-label="'+label+'" title="'+label+'"'+(disabled?' disabled':''));
const opts=(values,cur)=>values.map(v=>'<option value="'+esc(v[0])+'"'+(String(cur)===String(v[0])?' selected':'')+'>'+esc(v[1])+'</option>').join('');
const select=(id,values,cur,label)=>'<select id="'+id+'" aria-label="'+label+'">'+opts(values,cur)+'</select>';
const sw=(id,label,x)=>'<label class="row"><span>'+label+'</span><input class="sw" type="checkbox" id="'+id+'"'+(x?' checked':'')+'></label>';
const range=(id,low,high,val,step,name)=>'<input aria-label="'+name+'" type="range" min="'+low+'" max="'+high+'" step="'+step+'" value="'+val+'" id="'+id+'">';
const meter=(id,name,lo,hi,v)=>'<label class="meter"><span>'+name+'<output id="'+id+'-val">'+v+'%</output></span>'+range(id,lo,hi,v,1,name)+'</label>';
box.innerHTML='<div id="field"></div><div id="pill">'+btn('toggle',icon('sliders')+'<span>调节</span>','handle','aria-label="打开调节面板"')+btn('next','','mini','aria-label="切换图层"')+'</div><div id="work" hidden></div><div id="overlay" hidden></div><div role="status" id="toast" hidden></div>';
document.body.append(shell);
const field=$('#field'), pill=$('#pill'), work=$('#work'), overlay=$('#overlay'), toast=$('#toast');
let toastTimer,haptic;
const hardware={ready:false,op:false,hz:0,request:0,saver:false,w:0,h:0};
let lastRequest=-1,entered=false;
function tell(text){clearTimeout(toastTimer);toast.hidden=false;toast.textContent=text;toastTimer=setTimeout(()=>toast.hidden=true,2300);}
window.addEventListener('message',e=>{
 if((e.origin!==origin && e.origin!=='' && e.origin!=='null') || e.data!=='gamepc-ui-33'||!e.ports?.length)return;
 haptic=e.ports[0];
 haptic.onmessage=onNative;haptic.start?.();
 lastWatch=false;lastLean=true;lastInspectAt=-1e4;nativeDemand();
 lastRequest=-1;syncPanelRate();
});
function buzz(){if(prefs.buzz)try{haptic?.postMessage('tap')}catch(_){}}
for(const type of ('touchstart touchmove touchend touchcancel pointerdown pointermove pointerup pointercancel mousedown mousemove mouseup click dblclick wheel contextmenu keydown keyup keypress paste').split(' ')){
 shell.addEventListener(type,e=>{e.stopPropagation();if(type==='contextmenu')e.preventDefault()},{passive:type!=='contextmenu'});
}

// controls.js
const profiles=['游戏键鼠','桌面办公','自定义','双侧快捷键'];
const types={key:'按钮',stick:'摇杆',pad:'触控板',dpad:'方向键',group:'按键组'};
const groups=[
 ['常用按键',[['Escape','Esc'],['Enter','Enter'],['Space','空格'],['Tab','Tab'],['ShiftLeft','Shift'],['ControlLeft','Ctrl'],['AltLeft','Alt'],['Backspace','退格'],['Delete','删除'],['CapsLock','大写']]],
 ['鼠标',[['m0','左键'],['m2','右键'],['m1','中键'],['m3','侧键 1'],['m4','侧键 2'],['su','滚轮↑'],['sd','滚轮↓']]],
 ['方向键',[['ArrowUp','↑'],['ArrowLeft','←'],['ArrowDown','↓'],['ArrowRight','→'],['PageUp','PgUp'],['PageDown','PgDn'],['End','End']]],
 ['字母',Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',c=>['Key'+c,c])],
 ['数字',Array.from('1234567890',c=>['Digit'+c,c])],
 ['功能键',Array.from({length:12},(_,i)=>['F'+(i+1),'F'+(i+1)])],
 ['符号',[['Minus','-'],['Equal','='],['Comma',','],['Period','.'],['Slash','/'],['Semicolon',';'],['BracketLeft','['],['BracketRight',']'],['Backquote','~']]]
];
const keys=new Map(groups.flatMap(p=>p[1]));
const modes=[['wasd','W / A / S / D'],['arrows','方向键 ↑ ← ↓ →'],['look','移动鼠标']];
const dirs={wasd:['KeyW','KeyA','KeyS','KeyD'],arrows:['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']};
function keySelect(i,code){return '<select id="key'+i+'" class="binding" aria-label="按键 '+(i+1)+'">'+groups.map(g=>'<optgroup label="'+g[0]+'">'+opts(g[1],code)+'</optgroup>').join('')+'</select>'}
const sizes={key:51,stick:124,dpad:120,group:45,pad:172};
function control(type,x,y,binds=[],mode='wasd',scale=100,shape='round'){
 return {type,x,y,binds,mode,scale,shape};
}
const key=(val,x,y,scale=100,shape='round')=>control('key',x,y,[val],'wasd',scale,shape);
const group=(vals,x,y,scale=100)=>control('group',x,y,vals,'wasd',scale);
function initial(p,l){
 if(p===3){
  if(l!==0)return [];
  const sideKeys=(codes,x)=>codes.map((code,i)=>key(code,x,[.231,.38,.661,.824][i],91,'square'));
  return [...sideKeys(['Escape','Tab','ControlLeft','AltLeft'],.048),...sideKeys(['Enter','m0','m2','Space'],.952)];
 }
 if(l===2 || (p===2&&l>0))return [];
 const common=[key('Escape',.084,.22),key('Enter',.247,.22,100,'rect')];
 if(l===1)return [key('Escape',.084,.23),key('Tab',.25,.23),group(['Digit1','Digit2','Digit3','Digit4'],.57,.24),control('dpad',.17,.72,[],'arrows'),group(['KeyZ','KeyX','KeyC'],.76,.79),key('Enter',.88,.5,100,'rect')];
 if(p===1)return [...common,control('dpad',.16,.70,[],'arrows'),control('pad',.705,.48,[],'wasd',120),group(['m0','m1','m2'],.73,.83,110),group(['ControlLeft','AltLeft','Tab'],.27,.445,85)];
 if(p===2)return [...common,control('stick',.17,.73),key('Space',.84,.77,116,'rect')];
 return [...common,control('stick',.17,.71),key('ShiftLeft',.392,.838,98,'rect'),key('KeyE',.89,.293),key('KeyF',.73,.418),key('m2',.905,.56),key('m0',.743,.69,120),key('Space',.90,.84,103,'rect')];
}
const storage='gamepc.touch.v1';
const fresh=()=>({enabled:false,buzz:true,opacity:76,sensitivity:50,profile:0,layers:profiles.map(()=>0),layouts:profiles.map((_,i)=>[0,1,2].map(j=>initial(i,j))),dockY:.105,latency:true,volume:100});
function readPrefs(){
 try{
 const p=JSON.parse(localStorage.getItem(storage));
 if(p?.layers?.length===3&&p?.layouts?.length===3){
  p.layers.push(0);p.layouts.push([initial(3,0),[],[]]);
 }
 if(!p||!Number.isInteger(p.profile)||!profiles[p.profile]||p.layers.length!==profiles.length||!p.layers.every(k=>[0,1,2].includes(k))||
    p.layouts.length!==profiles.length||!p.layouts.every(l=>l.length===3&&l.every(a=>Array.isArray(a)&&a.length<=36&&a.every(c=>
     Object.hasOwn(types,c.type)&&[c.x,c.y].every(n=>n>=0&&n<=1&&Number.isFinite(n))&&Number.isFinite(c.scale)&&c.scale>=55&&c.scale<=200&&
     ['wasd','arrows','look'].includes(c.mode)&&['round','rect','square'].includes(c.shape)&&Array.isArray(c.binds)&&c.binds.every(v=>keys.has(v))&&
     (c.type==='key'?c.binds.length===1:c.type==='group'?c.binds.length>=2&&c.binds.length<=6:true)
    ))))return fresh();
 return {...p,enabled:p.enabled===true,buzz:p.buzz===true,opacity:clamp(+p.opacity||76,10,100),sensitivity:clamp(+p.sensitivity||50,1,100),dockY:clamp(+p.dockY||.18,.02,.98)};
 }catch(_){return fresh()}
}
let prefs=readPrefs(), tab='keys', editing=null, pop='', draft=null, video=null, busy=false;
prefs.volume=Number.isFinite(prefs.volume)?clamp(prefs.volume,0,100):100;
prefs.latency=prefs.latency!==false;
prefs.refresh=['system','match','boost','eco'].includes(prefs.refresh)?prefs.refresh:'match';
prefs.autoWide=prefs.autoWide===true;
prefs.lean=prefs.lean!==false;
prefs.soundMode=['auto','steady','original'].includes(prefs.soundMode)?prefs.soundMode:'auto';
prefs.headroom=prefs.headroom===true;
box.classList.toggle('lean',prefs.lean);
prefs.guard=Number.isInteger(prefs.guard)?clamp(prefs.guard,0,28):12;
const sideKeysActive=()=>prefs.enabled&&prefs.profile===3&&innerWidth>innerHeight;
function persist(){try{localStorage.setItem(storage,JSON.stringify(prefs));return true}catch(e){tell('手机存储不可用，设置仅在本次有效');return false}}
const layer=()=>prefs.layers[prefs.profile];
const current=()=>editing?editing.rows[editing.l]:prefs.layouts[prefs.profile][layer()];
function shown(){return !overlay.hidden}
function setBar(){
 const others=prefs.layouts[prefs.profile].filter(l=>l.length).length;
 const quick=pill.querySelector('.mini');quick.hidden=!(prefs.enabled&&others>1);quick.innerHTML=icon('layers')+(layer()+1);
 const g=guardArea();
 pill.style.top=clamp(prefs.dockY*innerHeight,22+g.t,Math.max(22+g.t,innerHeight-22-g.b))+'px';
}
function live(){
 const s=stream(),i=input();
 return !!(s&&i&&i.connected!==false&&typeof i.onKeyDown==='function'&&typeof i.onMouseDown==='function'&&dialog.classList.contains('modal-disabled')&&!side.classList.contains('sidebar-show')&&!window.app?.getScreenKeyboard?.()?.isVisible?.());
}
function sync(){
 const show=prefs.enabled&&live();
 if(!show||shown()||editing)release();
 field.hidden=!(editing||show);
 field.style.opacity=editing?'1':String(prefs.opacity/100);
 field.classList.toggle('editing',!!editing);
 field.classList.toggle('locked',shown()&&!editing);
 pill.hidden=!!editing||shown()||!!dialog.querySelector('form')||side.classList.contains('sidebar-show');
 shell.style.zIndex=(shown()||editing||!dialog.classList.contains('modal-disabled'))?'6500':'25';
 setBar();fitFrame();drawHUD();paintSound();syncPanelRate();
 nativeDemand();optimizeInput();paceKeys();
}
// Insets apply to controls only. Keep video coordinates in the entire viewport.
function guardArea(){
 const d=devicePixelRatio||1,edge=Math.min(prefs.guard,innerWidth*.07,innerHeight*.095);
 const dist=v=>Math.max(edge,immersive?v/d+4:4);
 return {l:dist(cutL),r:dist(cutR),t:dist(cutT),b:dist(cutB)};
}
function layoutControls(){
 const g=guardArea();
 for(const k in g)shell.style.setProperty('--edge-'+k,g[k]+'px');
 Array.from(field.children).forEach((n,i)=>{const c=current()[i];if(c)place(n,c)});
 setBar();
}
// Position the controls in fractions of the current display, independent of DPR.
function place(el,c){
 const w=innerWidth,h=innerHeight,portrait=w<h;
 const unit=clamp(portrait?w/425:Math.min(w/840,h/355),.66,1.38);
 const sz=sizes[c.type]*unit*c.scale/100;
 let bw=sz,bh=sz;
 if(c.type==='key'&&c.shape==='rect'){bw=sz*1.47;bh=sz*.84}
 if(c.type==='pad')bh=sz*.64;
 if(c.type==='group')bw=sz*c.binds.length;
 const g=guardArea();
 let fit=Math.min(1,Math.max(1,w-g.l-g.r)/bw,Math.max(1,h-g.t-g.b)/bh);
 if(prefs.profile===3&&!portrait&&c.type==='key'&&c.scale===91){
  const gutter=(w-h*16/9)/2;
  if(gutter>=55)fit=Math.min(fit,Math.max(34,gutter-(c.x<.5?g.l:g.r)-4)/bw);
 }
 bw*=fit;bh*=fit;
 const x=clamp(w*c.x,bw/2+g.l,w-bw/2-g.r),y=clamp(h*c.y,bh/2+g.t,h-bh/2-g.b);
 Object.assign(el.style,{left:(x-bw/2)+'px',top:(y-bh/2)+'px',width:bw+'px',height:bh+'px','fontSize':clamp(sz*fit*.334,11,24)+'px'});
}
function content(c){
 if(c.type==='stick')return '<i class="nub"></i>';
 if(c.type==='pad')return '<span>'+icon('finger')+'触控板</span>';
 if(c.type==='dpad')return ['↑','←','↓','→'].map(d=>'<i>'+d+'</i>').join('');
 return c.binds.map(k=>'<span class="cap" style="font-size:'+(keys.get(k).length>=5&&c.shape!=='rect'?'.71em':keys.get(k).length>=4?'.85em':'1em')+'">'+keys.get(k)+'</span>').join('');
}
function paint(){
 release();
 field.innerHTML='';
 current().forEach((c,i)=>{
  const el=document.createElement('div');el.className='ctrl '+c.type+(c.type==='key'?' '+c.shape:'');el.dataset.i=i;
  el.setAttribute('role','button');el.setAttribute('aria-label',types[c.type]+' '+c.binds.map(k=>keys.get(k)).join(' '));
  el.innerHTML=content(c);place(el,c);field.append(el);
 });
 sync();
}

// touch.js
// Reference-count overlapping fingers and release everything on interruption.
const fingers=new Map(), held=new Map();
let motionFrame=0, lastFrame, drag=null, dockDrag=null, dockSkip=0;
const clock=()=>performance.now();
function transmit(io,k,down){
 try {
  if(k==='su'||k==='sd'){if(down)io.sendMouseWheel(0,k==='su'?120:-120);return}
  if(/^m[0-4]$/.test(k)){
   // Use the client's own button conversion without moving its absolute cursor.
   const ev=new MouseEvent(down?'mousedown':'mouseup',{button:Number(k[1])});
   const rel=Object.create(io);
   rel.config={mouseMode:'relative'};
   rel.sendMouseButton=io.sendMouseButton.bind(io);
   if(down)rel.onMouseDown(ev,new DOMRect());else rel.onMouseUp(ev);
  }else{
   const event=new KeyboardEvent(down?'keydown':'keyup',{code:k,key:keys.get(k),
    shiftKey:held.has('ShiftLeft'),ctrlKey:held.has('ControlLeft'),altKey:held.has('AltLeft')});
   if(down)io.onKeyDown(event);else io.onKeyUp(event);
  }
 }catch(e){tell('未能发送按键，请检查串流连接')}
}
function press(io,k){
 const h=held.get(k);
 if(h){h.count++;return}
 held.set(k,{count:1,io});transmit(io,k,true);
}
function lift(k){
 const h=held.get(k);
 if(!h||--h.count>0)return;
 held.delete(k);transmit(h.io,k,false);
}
function assign(f,ks){
 f.ks.forEach(k=>{if(!ks.includes(k))lift(k)});
 ks.forEach(k=>{if(!f.ks.includes(k))press(f.io,k)});
 f.ks=ks;
}
function cursor(f,dx,dy){
 f.mx+=dx;f.my+=dy;
 const x=clamp(Math.trunc(f.mx),-3000,3000),y=clamp(Math.trunc(f.my),-3000,3000);
 if(!x&&!y)return;
 f.mx-=x;f.my-=y;
 try{f.io.sendMouseMove(x,y)}catch(e){}
}
function animate(t){
 motionFrame=0;
 const dt=clamp(t-lastFrame,0,36);lastFrame=t;
 let more=false;
 for(const f of fingers.values()){
  if(!f.look)continue;
  more=true;
  const rate=prefs.sensitivity*.032*dt;
  cursor(f,f.look[0]*rate,f.look[1]*rate);
 }
 if(more)motionFrame=requestAnimationFrame(animate);
}
function visual(el){
 const active=[...fingers.values()].filter(f=>f.el===el);
 el.classList.toggle('held',active.length>0);
 if(el.classList.contains('group'))Array.from(el.children).forEach((v,j)=>v.classList.toggle('down',active.some(f=>f.index===j)));
 if(!active.length){
  if(el.classList.contains('stick'))el.firstChild.style.transform='';
  if(el.classList.contains('dpad'))Array.from(el.children).forEach(n=>n.classList.remove('down'));
 }
}
function move(f,x,y){
 const c=f.c, el=f.el,r=f.rect;
 if(c.type==='stick'||c.type==='dpad'){
  const dx=(x-r.x-r.width/2)/(r.width/2),dy=(y-r.y-r.height/2)/(r.height/2);
  const mag=Math.hypot(dx,dy);
  const vx=dx/Math.max(1,mag),vy=dy/Math.max(1,mag);
  if(c.type==='stick')el.firstChild.style.transform='translate('+vx*58+'%,'+vy*58+'%)';
  const bits=[-dy,-dx,dy,dx].map(z=>mag>.20&&z>mag*.39);
  if(c.type==='dpad')Array.from(el.children).forEach((n,i)=>n.classList.toggle('down',bits[i]));
  if(c.mode==='look'){
   f.look=mag>.2?[vx,vy]:null;
   if(f.look&&!motionFrame){lastFrame=clock();motionFrame=requestAnimationFrame(animate)}
  }else assign(f,dirs[c.mode].filter((_,i)=>bits[i]));
 }else if(c.type==='pad'){
  const gain=Math.pow(2,(prefs.sensitivity-50)/32)*2;
  if(f.moved||Math.hypot(x-f.sx,y-f.sy)>3){
   f.moved=true;cursor(f,(x-f.x)*gain,(y-f.y)*gain);
  }
 }else if(c.type==='group'){
  const idx=clamp(Math.floor((x-r.left)/r.width*c.binds.length),0,c.binds.length-1);
  if(f.index!==idx){f.index=idx;assign(f,[c.binds[idx]]);visual(el)}
 }else if(c.type==='key')assign(f,c.binds);
 f.x=x;f.y=y;
}
function finish(id,cancel=true){
 const f=fingers.get(id);if(!f)return;
 fingers.delete(id);
 if(!cancel&&f.c.type==='pad'&&!f.moved&&clock()-f.time<1600){
  const k=clock()-f.time<310?'m0':'m2';
  press(f.io,k);lift(k);buzz();
 }
 assign(f,[]);visual(f.el);
}
function release(){
 for(const id of [...fingers.keys()])finish(id);
 for(const [k,h] of [...held]){held.delete(k);transmit(h.io,k,false)}
 if(motionFrame)cancelAnimationFrame(motionFrame);
 motionFrame=0;
 if(drag&&editing){Object.assign(drag.c,drag.start);drag.el.classList.remove("moving");place(drag.el,drag.c)}
 drag=null;dockDrag=null;
}
field.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
field.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.ctrl');if(!el||shown()||e.button!==0)return;
 e.preventDefault();
 const i=Number(el.dataset.i), c=current()[i], id=e.pointerId;
 if(!editing&&!live())return;
 try{el.setPointerCapture(id)}catch(_){}
 if(editing){
  if(drag)return;
  const r=el.getBoundingClientRect();
  drag={id,el,c,i,start:{x:c.x,y:c.y},x:e.clientX,y:e.clientY,cx:r.left+r.width/2,cy:r.top+r.height/2,moved:false};
  el.classList.add('moving');return;
 }
 if(['stick','dpad','pad'].includes(c.type)&&[...fingers.values()].some(f=>f.el===el))return;
 if(!fingers.size)try{window.app?.onUserInteraction?.()}catch(_){}
 const f={el,c,rect:el.getBoundingClientRect(),io:input(),ks:[],time:clock(),sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,mx:0,my:0};
 fingers.set(id,f);move(f,e.clientX,e.clientY);visual(el);if(c.type!=='pad')buzz();
});
field.addEventListener('pointermove',e=>{
 const id=e.pointerId;
 if(editing&&drag?.id===id){
  const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.moved&&Math.hypot(dx,dy)<4)return;
  d.moved=true;
  const rx=d.el.offsetWidth/2,ry=d.el.offsetHeight/2,g=guardArea();
  d.c.x=clamp(d.cx+dx,rx+g.l,innerWidth-rx-g.r)/innerWidth;
  d.c.y=clamp(d.cy+dy,ry+g.t,innerHeight-ry-g.b)/innerHeight;
  place(d.el,d.c);
 }else{
  const f=fingers.get(id);if(f)move(f,e.clientX,e.clientY);
 }
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(name,e=>{
 const cancel=name!=='pointerup';
 if(editing&&drag?.id===e.pointerId){
  const d=drag;drag=null;d.el.classList.remove('moving');
  if(d.moved||cancel){
   const after={x:d.c.x,y:d.c.y};Object.assign(d.c,d.start);
   if(!cancel){checkpoint();Object.assign(d.c,after);tools()}
   place(d.el,d.c);
  }else property(d.i);
 }else finish(e.pointerId,cancel);
});
const handle=pill.querySelector('.handle');
handle.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 dockDrag={id:e.pointerId,y:e.clientY,was:prefs.dockY,change:false};
 try{handle.setPointerCapture(e.pointerId)}catch(_){}
});
handle.addEventListener('pointermove',e=>{
 if(e.pointerId!==dockDrag?.id)return;
 const dy=e.clientY-dockDrag.y;
 if(Math.abs(dy)>5||dockDrag.change){
  dockDrag.change=true;prefs.dockY=clamp(dockDrag.was+dy/innerHeight,0.03,.97);setBar();
 }
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(name,e=>{
 if(e.pointerId!==dockDrag?.id)return;
 if(dockDrag.change){persist();dockSkip=clock()+250}
 dockDrag=null;
});

// quality.js
// Video controls read the same preferences that ViewerApp merges at startup.
const sizesVideo=[['720p','720p · 1280 × 720'],['1080p','1080p · 1920 × 1080'],['1440p','2K · 2560 × 1440'],['4k','4K · 3840 × 2160'],['native','跟随窗口尺寸'],['custom','自定义宽高']];
const codeOptions=[['h264','H.264'],['h265','H.265 / HEVC'],['av1','AV1'],['auto','自动']];
const transOptions=[['auto','自动'],['webrtc','WebRTC'],['websocket','WebSocket']];
const fpsOptions=[30,45,60,90,120];
// Exact 11:5 phone sizes even when Android is using a lower render resolution.
const sets=[
 {name:'省流',fps:60,pc:[1280,720,5,'720p'],one:[1584,720,6]},
 {name:'均衡',fps:60,pc:[1920,1080,12,'1080p'],one:[2376,1080,14]},
 {name:'高帧',fps:120,pc:[1920,1080,22,'1080p'],one:[2112,960,22]},
 {name:'超清',fps:60,pc:[2560,1440,24,'1440p'],one:[3168,1440,32]}
];
let proportion='pc';
function matchShape(v){
 return v.videoSize==='custom'&&Math.abs(v.w/v.h-2.2)<.02?'one':'pc';
}
function matchesSet(v,o){
 const [x,y,mb,s]=o[proportion];
 const same=s?v.videoSize===s:v.videoSize==='custom'&&+v.w===x&&+v.h===y;
 return same&&+v.fps===o.fps&&+v.bitrate===Math.min(maxRate(),mb*1000);
}
function useSet(i){
 const o=sets[i];if(!o)return;
 const [w,h,rate,pc]=o[proportion];
 Object.assign(video,{fps:o.fps,videoSize:pc||'custom',w,h,bitrate:Math.min(maxRate(),rate*1000)});
 panel('video');
}
function presets(){
 const mobile=proportion==='one';
 const cards=sets.map((o,i)=>{
  const [x,y,mb]=o[proportion];
  const label='<span><b>'+o.name+'</b><em>'+o.fps+' 帧</em></span><small>'+x+' × '+y+' · '+(Math.min(maxRate(),mb*1000)/1000)+' M</small>';
  return btn('recipe'+i,label,matchesSet(video,o)?'sel':'');
 }).join('');
 return '<div class="row op-title"><strong>一加 13</strong><div class="segments shapes">'+
  btn('shape-pc','电脑 16∶9',mobile?'':'sel')+btn('shape-one','手机 19.8∶9',mobile?'sel':'')+'</div></div>'+
  '<div class="recipes">'+cards+'</div><p class="help recipe-note">'+(mobile?'选上方档位请求手机比例。若电脑未匹配宽屏，建议切回「电脑 16∶9」。':'校园网络建议先选「均衡」。想用手机屏幕比例，可切换到右上方的手机预设。')+'</p>';
}
const permissions=()=>stream()?.permissions||{};
function maxRate(){
 const max=Number(permissions().maximum_bitrate_kbps);
 return max>0?Math.min(150000,Math.floor(max)):150000;
}
function readSettings(){
 const obj=JSON.parse(localStorage.getItem('mlSettings')||'{}');
 if(obj===null||Array.isArray(obj)||typeof obj!=='object')throw Error('Invalid settings');
 return obj;
}
function videoStored(){
 const s=stream()?.settings||{};
 let local={};
 try{local=readSettings()}catch(_){}
 const v={...s,...local},dim=v.videoSizeCustom||{},n=(x,d)=>Number.isFinite(+x)&&+x>0?+x:d;
 const allowed=(list,x,d)=>list.some(o=>o[0]===x)?x:d;
 return {videoSize:allowed(sizesVideo,v.videoSize,'1080p'),w:n(dim.width,1920),h:n(dim.height,1080),
   fps:n(v.fps,60),bitrate:Math.min(n(v.bitrate,10000),maxRate()),
   videoCodec:allowed(codecOptions(),v.videoCodec,codecOptions()[0][0]),dataTransport:allowed(transportOptions(),v.dataTransport,'auto'),
   direct:!v.canvasRenderer||!!v.forceVideoElementRenderer,hdr:v.hdr===true&&permissions().allow_hdr!==false,playAudioLocal:!!v.playAudioLocal,enterFullscreenOnStreamStart:!!v.enterFullscreenOnStreamStart};
}
function codecOptions(){return codeOptions.filter(x=>permissions()['allow_codec_'+x[0]]!==false)}
function transportOptions(){const p=permissions();return transOptions.filter(([t])=>t==='auto'||(t==='webrtc'?p.allow_transport_webrtc:p.allow_transport_websockets)!==false)}
function currentQuality(){
 const v=video;if(!v)return '下次连接生效';
 const [w,h]=({custom:[+v.w,+v.h],'720p':[1280,720],'1080p':[1920,1080],'1440p':[2560,1440],'4k':[3840,2160]})[v.videoSize]||[0,0];
 if((v.videoSize!=='native'&&(!w||!h))||!+v.fps||!+v.bitrate)return '请补全画质参数';
 return '下次连接　'+(v.videoSize==='native'?'跟随窗口':w+' × '+h)+' · '+Number(v.fps)+' 帧 · '+Number((v.bitrate/1000).toFixed(3))+' Mbps';
}
const num=(id,name,val,lo,hi)=>'<input type="number" inputmode="numeric" id="'+id+'" aria-label="'+name+'" value="'+esc(val)+'" min="'+lo+'" max="'+hi+'" step="1">';
function videoPage(){
 const v=video, max=maxRate();
 return presets()+
 '<div class="card">'+
 '<label class="row"><span>串流分辨率</span>'+select('videoSize',sizesVideo,v.videoSize,'串流分辨率')+'</label>'+
 '<div id="custom" class="line" '+(v.videoSize==='custom'?'':'hidden')+'>'+num('w','宽度',v.w,320,7680)+'<i>×</i>'+num('h','高度',v.h,240,4320)+btn('phone','按屏幕比例','soft')+'</div>'+
 '<div class="item"><label class="row"><span>串流目标 <small>FPS</small></span>'+num('fps','串流目标帧率',v.fps,15,240)+'</label><div class="segments fps">'+fpsOptions.map(k=>btn('fps'+k,k,+v.fps===k?'sel':'')).join('')+'</div></div>'+
 '<div class="item"><label class="row"><span>码率 <small>Kbps</small></span>'+num('bitrate','码率',v.bitrate,Math.min(500,max),max)+'</label>'+
 range('rate',Math.min(500,max),max,v.bitrate,1,'码率滑块')+
 '<div class="line spread hint"><span id="mbits"></span><span>最高 '+Number((max/1000).toFixed(3))+' Mbps</span></div></div></div>'+
 '<div class="card"><label class="row"><span>视频编码</span>'+select('videoCodec',codecOptions(),v.videoCodec,'视频编码')+'</label>'+
 '<label class="row"><span>传输方式</span>'+select('dataTransport',transportOptions(),v.dataTransport,'传输方式')+'</label>'+
 sw('direct','视频元素优先',v.direct)+
 '<p class="help">开启时自动选择渲染方式，优先使用视频元素。关闭后指定画布渲染，可能增加耗电。此选项不强制硬解。</p>'+
 (permissions().allow_hdr!==false?sw('hdr','开启 HDR',v.hdr):'')+sw('playAudioLocal','电脑也播放声音',v.playAudioLocal)+sw('enterFullscreenOnStreamStart','首次触摸进入全屏',v.enterFullscreenOnStreamStart)+'</div>'+
 '<p class="help">档位中的 M 表示 Mbps。实际帧率取决于电脑、手机和网络。画面异常时可选「省流」并改用 H.264。</p>';
}
function fillRange(r){r.style.setProperty('--progress',(100*(r.valueAsNumber-r.min)/Math.max(1,r.max-r.min))+'%')}
function videoValues(){
 const foot=$('footer .hint');if(foot)foot.textContent=currentQuality();
 all('.recipes button').forEach((b,i)=>b.classList.toggle('sel',matchesSet(video,sets[i])));
 all('.fps button').forEach(b=>b.classList.toggle('sel',Number(b.textContent)===Number(video.fps)));
 $('#custom').hidden=video.videoSize!=='custom';
 $('#rate').value=video.bitrate;
 $('#mbits').textContent=(+video.bitrate>0?Number((+video.bitrate/1000).toFixed(3)):'—')+' Mbps';
 fillRange($('#rate'));
}
function saveVideo(reconnect){
 if(busy)return;
 const v=video,limit=maxRate();
 const valid=(v,lo,hi)=>Number.isInteger(+v)&&+v>=lo&&+v<=hi;
 const bad=(id,reason)=>{const el=$('#'+id);el.scrollIntoView({block:'center'});el.setAttribute('aria-invalid','true');tell(reason)};
 if(v.videoSize==='custom'){
  if(!valid(v.w,320,7680)||v.w%2)return bad('w','宽度需为 320 到 7680 之间的偶数');
  if(!valid(v.h,240,4320)||v.h%2)return bad('h','高度需为 240 到 4320 之间的偶数');
 }
 if(!valid(v.fps,15,240))return bad('fps','帧率需为 15 到 240 之间的整数');
 if(!valid(v.bitrate,Math.min(limit,500),limit))return bad('bitrate','请输入 '+Math.min(500,limit)+' 到 '+limit+' Kbps 的整数');
 if(!codecOptions().some(o=>o[0]===v.videoCodec)||!transportOptions().some(o=>o[0]===v.dataTransport)){
  tell('当前账号不支持所选编码或传输方式');return;
 }
 try{
  const m=readSettings();
  Object.assign(m,{videoSize:v.videoSize,fps:+v.fps,bitrate:+v.bitrate,videoCodec:v.videoCodec,dataTransport:v.dataTransport,
    playAudioLocal:v.playAudioLocal,enterFullscreenOnStreamStart:v.enterFullscreenOnStreamStart,hdr:v.hdr&&permissions().allow_hdr!==false});
  if(v.videoSize==='custom')m.videoSizeCustom={...m.videoSizeCustom,width:+v.w,height:+v.h};
  if(v.direct!==videoStored().direct||v.changeRenderer){
   m.canvasRenderer=!v.direct;m.forceVideoElementRenderer=false;
  }
  localStorage.setItem('mlSettings',JSON.stringify(m));
 }catch(_){tell('无法保存，已保留原来的设置');return}
 if(!reconnect){closePanel();tell('已保存画质，下次连接时生效');return}
 busy=true;stopSampling();
 const u=new URL(location.href);
 // These URL fields override local preferences. Preserve the current host and app.
 for(const k of ['bitrate','fps','videoSize','videoSizeCustom.width','videoSizeCustom.height','hdr','dataTransport','videoCodec','forceVideoElementRenderer','canvasRenderer','playAudioLocal','enterFullscreenOnStreamStart'])u.searchParams.delete(k);
 overlay.innerHTML='<div class="waiting"><span class="dot"></span>正在应用画质并重连…</div>';
 (async()=>{
  try{await Promise.race([stream()?.stop?.(),new Promise(resolve=>setTimeout(resolve,1000))])}catch(_){}
  location.replace(u.href);
 })();
}

// keyOptions.js
function keyPage(){
 return '<div class="card">'+sw('enabled','开启虚拟按键',prefs.enabled)+
 '<label class="row"><span>按键布局</span>'+select('profile',profiles.map((s,i)=>[i,s]),prefs.profile,'按键布局')+'</label>'+
 '<div class="row"><span>当前图层</span><div class="segments layer">'+[0,1,2].map(i=>btn('layer'+i,(i+1)+(prefs.layouts[prefs.profile][i].length?'':' · 空'),i===layer()?'sel':'')).join('')+'</div></div>'+
 btn('edit',icon('edit')+'编辑布局','edit')+'</div>'+
 '<p class="help">横屏看 16∶9 桌面时，选「双侧快捷键」和「自动」显示，按键会放在画面两侧。可以在编辑布局里更改键位。</p>'+
 '<div class="card">'+meter('opacity','按键不透明度',10,100,prefs.opacity)+sw('buzz','按键振动',prefs.buzz)+meter('sensitivity','虚拟鼠标灵敏度',1,100,prefs.sensitivity)+'</div>'+
 '<p class="help">拖动控件可在编辑时调整位置。触控板轻点为左键，按住片刻再松开为右键。振动跟随手机的触感设置。</p>';
}

// display.js
// Each orientation keeps its own zoom and aspect preference. Measure the same
// rendered rectangle for Moonlight input, local cursor, canvas, and video.
const orientation=()=>innerWidth>innerHeight?'wide':'tall';
const viewDefault=()=>({mode:'auto',zoom:100,x:50,y:50});
for(const side of ['wide','tall']){
 const old=prefs[side];
 prefs[side]=(!old||!['fit','cover','fill','auto'].includes(old.mode))?viewDefault():
 {mode:old.mode,zoom:clamp(Number(old.zoom)||100,100,200),x:clamp(Number(old.x)||0,0,100),y:clamp(Number(old.y)||0,0,100)};
}
let immersive=false,videoNode=null,viewer=null,lastShape='',lastOrientation=orientation(),cutL=0,cutR=0,cutT=0,cutB=0;
const view=()=>prefs[orientation()];
function fitMode(){
 const v=view();
 return v.mode!=='auto'?v.mode:(!sideKeysActive()&&orientation()==='wide'&&(immersive||!!document.fullscreenElement))?'fill':'fit';
}
const frameStyle=document.createElement('style');
frameStyle.textContent=[
 'html.stream,body.stream {overflow:hidden!important;margin:0!important;padding:0!important}',
 'body.stream .video-stream[data-deck-size]{position:fixed!important;object-fit:fill!important;left:var(--deck-x)!important;top:var(--deck-y)!important;width:var(--deck-w)!important;height:var(--deck-h)!important;max-width:none!important;max-height:none!important;transform:none!important;transition:none!important;margin:0!important;min-width:0!important;min-height:0!important;border:0!important;padding:0!important;}'
].join('\n');
document.head.appendChild(frameStyle);
function fitFrame(){
 const a=window.app;
 const el=document.querySelector('video.video-stream,canvas.video-stream');
 const s=stream();
 if(a&&typeof a.getStreamRect==='function'&&a!==viewer){
  const original=a.getStreamRect.bind(a);
  a.getStreamRect=function(){
   const node=videoNode;
   if(node?.isConnected&&node.hasAttribute('data-deck-size'))return node.getBoundingClientRect();
   return original();
  };
  viewer=a;
 }
 if(el!==videoNode){
  if(videoNode){videoNode.removeAttribute('data-deck-size');videoNode.removeEventListener('resize',fitFrame);videoNode.removeEventListener('loadedmetadata',fitFrame)}
  videoNode=el;lastShape='';
  if(el){el.addEventListener('resize',fitFrame);el.addEventListener('loadedmetadata',fitFrame)}
 }
 if(!el||!s||!viewer)return;
 if(a.getScreenKeyboard?.()?.isVisible?.()){
  el.removeAttribute('data-deck-size');lastShape='';return;
 }
 const size=input()?.streamSize, req=s.getStreamerSize?.();
 const natural=el.tagName==='VIDEO'&&el.videoWidth&&el.videoHeight?[el.videoWidth,el.videoHeight]:
   el.tagName==='CANVAS'&&el.width>300&&el.height>150?[el.width,el.height]:
   size?.[0]&&size?.[1]?size:req;
 if(!(natural?.[0]>0&&natural?.[1]>0))return;
 const width=innerWidth,height=innerHeight;
 const choice=fitMode(),ar=natural[0]/natural[1],v=view();
 let w=width,h=height;
 if(choice!=='fill'){
  const byHeight=choice==='cover'?width/height<ar:width/height>ar;
  if(byHeight)w=height*ar;else h=width/ar;
 }
 w=w*v.zoom/100;h=h*v.zoom/100;
 const x=(width-w)*(w>width+.1?v.x/100:.5),y=(height-h)*(h>height+.1?v.y/100:.5);
 const sig=[x,y,w,h].join(',');
 if(lastShape===sig&&el.hasAttribute('data-deck-size'))return;
 lastShape=sig;
 for(const [k,num] of Object.entries({w,h,x,y}))el.style.setProperty('--deck-'+k,num.toFixed(3)+'px');
 el.setAttribute('data-deck-size','');
}
function setFull(flag,left,right,top=0,bottom=0){
 immersive=!!flag;cutL=+left||0;cutR=+right||0;cutT=+top||0;cutB=+bottom||0;
 const d=devicePixelRatio||1;
 shell.style.setProperty('--inset-l',(immersive?cutL/d:0)+'px');
 shell.style.setProperty('--inset-r',(immersive?cutR/d:0)+'px');
 // Place only the sidebar button away from a physical screen cutout.
 side.style.setProperty('margin-left',immersive&&side.classList.contains('sidebar-edge-left')?(cutL/d)+'px':'');
 side.style.setProperty('margin-right',immersive&&side.classList.contains('sidebar-edge-right')?(cutR/d)+'px':'');
 layoutControls();fitFrame();requestAnimationFrame(fitFrame);
}
function syncPanelRate(){
 if(!haptic)return;
 const connected=!document.hidden&&!busy&&input()?.connected===true&&dialog.classList.contains('modal-disabled');
 const fps=Number(stream()?.settings?.fps)||60;
 let target=0;
 if(connected){
  if(prefs.refresh==='match')target=fps<=60?60:fps<=90?90:120;
  else if(prefs.refresh==='boost')target=120;
  else if(prefs.refresh==='eco')target=60;
 }
 if(target!==lastRequest){
  try{haptic.postMessage('hz'+target);lastRequest=target}catch(_){}
 }
 if(connected&&!entered&&prefs.autoWide&&orientation()==='wide'&&!shown()&&!editing){
  entered=true;
  if(!immersive&&!document.fullscreenElement)try{haptic.postMessage('wide')}catch(_){}
 }
}
function device(op,hz,request,saver,w,h){
 const num=(x,m)=>Number.isFinite(x)?clamp(Math.round(x),0,m):0;
 Object.assign(hardware,{ready:true,op:op===true,hz:num(hz,500),request:num(request,500),saver:saver===true,w:num(w,16384),h:num(h,16384)});
 updatePhone();
}
function updatePhone(){
 const put=(sel,value)=>{const n=$(sel);if(n&&n.textContent!==value)n.textContent=value};
 const h=hardware;
 put('#handset',h.op?'一加 13':'手机显示');
 put('#handsetMode',h.ready&&h.w&&h.h?h.w+' × '+h.h:'等待系统上报');
 put('#handsetHz',h.hz?h.hz+' Hz':'—');
 put('#screenHz',h.hz?'系统 '+h.hz+' Hz':'系统自动');
 put('#rateNote',h.saver?'系统省电模式已开启，已暂停刷新率请求。':!h.ready?'连接后读取系统信息。':h.request?
  ('已申请 '+h.request+' Hz。'+(h.hz>0&&h.hz+1<h.request?'系统暂未切到目标刷新率。':'在「画质」设置串流目标帧率。')):'当前由系统管理刷新率。');
}
function phoneCard(){
 const options=[['match','跟随串流'],['boost','优先 120 Hz'],['eco','优先 60 Hz'],['system','跟随系统']];
 return '<div class="card phoneCard"><div class="row"><b id="handset">一加 13</b><small class="chip" id="screenHz">系统自动</small></div>'+
  '<label class="row"><span>手机刷新率</span>'+select('refresh',options,prefs.refresh,'手机刷新率')+'</label>'+
  '<p class="help" id="rateNote"></p>'+sw('autoWide','横屏连接后自动全屏',prefs.autoWide)+'</div>';
}
function displayPage(){
 const v=view(),mode=fitMode();
 return '<div class="card"><div class="row"><span>'+(orientation()==='wide'?'横屏':'竖屏')+'显示方式</span><strong>立即生效</strong></div>'+
  '<div class="segments choose">'+[['auto','自动'],['fit','完整'],['fill','铺满'],['cover','裁切']].map(([k,name])=>btn('aspect-'+k,name,k===v.mode?'sel':'')).join('')+'</div>'+
  '<p class="help">'+(v.mode==='auto'?(sideKeysActive()?'双侧快捷键已开启，保留原比例，按键放在两侧。':'横屏全屏时铺满，其他时候完整显示。') :mode==='fill'?'保留整个桌面，画面比例会随屏幕改变。':mode==='cover'?'等比例放大并裁去边缘，可调节位置查看。':'保持原始比例，画面两边可能会留空。')+'</p></div>'+
  phoneCard()+
  '<div class="card"><label class="meter"><span>按键离屏幕边缘的距离<output id="guard-val">'+prefs.guard+'</output></span>'+range('guard',0,28,prefs.guard,1,'边缘留距')+'</label>'+
  '<p class="help">自动避开前摄和底部手势区。调大留距可以减少误触，画面大小保持不变。</p></div>'+
  '<div class="card">'+meter('zoom','画面缩放',100,200,v.zoom)+'<div id="pos" '+(v.zoom===100&&mode!=='cover'?'hidden':'')+'>'+meter('x','左右位置',0,100,v.x)+meter('y','上下位置',0,100,v.y)+'</div>'+
  btn('restore-display',icon('reset')+'还原显示','edit')+'</div>'+
  '<p class="help">横屏和竖屏分别保存。放大后，可沿超出屏幕的方向调整位置。想看清整个桌面，请选「完整」并设为 100%。</p>';
}
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(fitFrame));
document.querySelector('#root').addEventListener('loadedmetadata',fitFrame,true);

// soundTiming.js
// Receiver-level timing. Avoid copying decoded samples or adding a second audio output.
const positive = n => Number.isFinite(n)&&n>=0?n:null;
function diff(c,p,k){
 if(!c||!p||p.id!==c.id||(p.ssrc!=null&&p.ssrc!==c.ssrc))return null;
 if(!Number.isFinite(c[k])||!Number.isFinite(p[k]))return null;
 return positive(c[k]-p[k]);
}
function meanMs(cur,prev){
 const n=diff(cur,prev,'jitterBufferEmittedCount'),t=diff(cur,prev,'jitterBufferDelay');
 return n>0&&t!=null?t*1000/n:null;
}
function audioReport(s,p){
 const total=diff(s,p,'totalSamplesReceived'),concealed=diff(s,p,'concealedSamples');
 return {jitter:positive(s?.jitter*1000),buffer:meanMs(s,p),lost:diff(s,p,'packetsLost'),packets:diff(s,p,'packetsReceived'),
   synth:total>0&&concealed!=null&&concealed<=total?100*concealed/total:null,
   events:diff(s,p,'concealmentEvents'),dropped:diff(s,p,'packetsDiscarded')};
}
let audioPeer=null,audioReceiver=null,wantedBuffer=30,appliedBuffer=null,lastAdjust=0,clean=0,noisy=0;
let audioAttach=null,wsGap=0,wsTrim=0,wsMode='',wsDetach=null;
const floorSound=()=>routeKey()==='le'?18:30;
const targetSound=()=>prefs.soundMode==='original'?0:prefs.soundMode==='steady'?75:wantedBuffer;
function changeBuffer(r,value){
 // Moonlight assigns jitterBufferTarget even on engines where it is an expando.
 const supported=key=>window.RTCRtpReceiver&&r instanceof RTCRtpReceiver?
   key in RTCRtpReceiver.prototype:key in r;
 let ok=false;
 if(supported('jitterBufferTarget')){
  try{r.jitterBufferTarget=value;ok=Math.abs(r.jitterBufferTarget-value)<1}catch(_){}
 }
 if(supported('playoutDelayHint')){
  try{r.playoutDelayHint=value/1000;ok=ok||Math.abs(r.playoutDelayHint*1000-value)<1}catch(_){}
 }
 return ok;
}
function steerSound(t,force=false){
 const peer=getTransport()?.peer;
 let rec=null;
 try{rec=peer?.getReceivers?.().find(r=>r.track?.kind==='audio'&&r.track.readyState!=='ended')||null}catch(_){}
 if(peer!==audioPeer||rec!==audioReceiver||force){
  audioReceiver=rec;audioPeer=peer;wantedBuffer=floorSound();clean=0;noisy=0;appliedBuffer=null;lastAdjust=0;
 }
 if(!rec)return;
 if(t&&prefs.soundMode==='auto'){
  const rough=t.synth>=.35||t.lost>0||t.dropped>0||t.jitter>=24;
  const quiet=t.packets>0&&t.jitter!=null&&t.jitter<12&&!(t.synth>.02||t.lost>0||t.dropped>0);
  noisy=rough?noisy+1:0;clean=quiet?clean+1:0;
  if((t.synth>=1.5||t.lost>=3||noisy>=2)&&clock()-lastAdjust>2200){
   wantedBuffer=Math.min(80,wantedBuffer+15);lastAdjust=clock();clean=noisy=0;
  }else if(clean>=20&&wantedBuffer>floorSound()){
   wantedBuffer=Math.max(floorSound(),wantedBuffer-5);lastAdjust=clock();clean=0;
  }
 }
 const n=targetSound();
 // ontrack in the viewer may have reset the value after getReceivers first returned.
 if(appliedBuffer===n&&n>0&&rec.jitterBufferTarget===0&&clock()-lastAdjust>1800){
  lastAdjust=clock();appliedBuffer=null;
 }
 if(n!==appliedBuffer&&(appliedBuffer!==-1||force))appliedBuffer=changeBuffer(rec,n)?n:-1;
}

// socketAudio.js
// Only known 3.1.1 WebSocket paths are touched. Audio elements remain the sole sink.
function detachSound(flush){
 if(wsDetach)wsDetach(!!flush);
 wsDetach=null;wsMode='';audioAttach=null;
}
function attachSound(force=false){
 const p=stream()?.getAudioPlayer?.();
 if(!force&&p===audioAttach)return;
 const same=p===audioAttach;
 detachSound(same);
 if(!same){wsGap=wsTrim=0}
 if(!p||getTransport()?.implementationName!=='web_socket'||prefs.soundMode==='original')return;
 let pcm=null,opus=null;
 try{
  for(let n=p,i=0;n&&i++<12;n=n.getBase?.()){
   if(typeof n.playPcm==='function'&&'nextAudioPlayTime' in n&&n.base?.getAudioContext)pcm=n;
   if(typeof n.decodeAndPlay==='function'&&n.implementationName?.startsWith('audio_decoder -> audio_media_stream_track_generator'))opus=n;
  }
 }catch(_){return}
 if(pcm){
  const native=pcm.playPcm;
  let trimming=false;
  const play=function(unit){
   const ctx=pcm.base.getAudioContext();
   if(!ctx||!pcm.hadUserInteraction)return native.call(pcm,unit);
   const now=ctx.currentTime,tail=pcm.nextAudioPlayTime;
   const target=prefs.soundMode==='steady' ? .155 : .12;
   if(tail!=null&&tail-now>.236){
    // At 250 ms the upstream scheduler rewinds the playhead, mixing two chunks.
    // Use the same GainNode and timeline for short bursts instead of discarding
    // the next few frames or creating a competing output. Bound long backlogs.
    const count=unit?.channelData?.[0]?.length;
    if(pcm.node&&pcm.channels===unit?.channelData?.length&&count>0&&
       pcm.sampleRate>0&&tail-now+count/pcm.sampleRate<=.4001&&ctx.createBufferSource){
     try{
      const data=ctx.createBuffer(pcm.channels,count,pcm.sampleRate);
      unit.channelData.forEach((ch,k)=>data.copyToChannel(ch,k));
      const src=ctx.createBufferSource();
      src.buffer=data;src.connect(pcm.node);
      src.onended=()=>src.disconnect();
      src.start(tail);pcm.nextAudioPlayTime=tail+data.duration;
      trimming=false;return;
     }catch(_){}
    }
    if(!trimming)wsTrim++;
    trimming=true;return;
   }
   trimming=false;
   if(tail==null||tail<now){
    if(tail!=null)wsGap++;
    pcm.nextAudioPlayTime=now+target;
    if(tail!=null&&unit?.channelData?.length&&pcm.sampleRate>0){
     // Tiny fade at a new start after an underrun. Never modify a shared PCM buffer.
     unit={...unit,channelData:unit.channelData.map(ch=>{
      const data=ch.slice(),len=Math.min(ch.length,Math.round(pcm.sampleRate*.002));
      for(let i=0;i<len;i++)data[i]*=i/len;
      return data;
     })};
    }
   }
   return native.call(pcm,unit);
  };
  pcm.playPcm=play;wsMode='pcm';audioAttach=p;
  wsDetach=()=>{if(pcm.playPcm===play)pcm.playPcm=native};
 }else if(opus&&prefs.soundMode==='steady'){
  // Pace bursty TCP input. One bounded compressed Opus queue, no raw-audio copy.
  const original=opus.decodeAndPlay,queue=[];
  let timer=0,due=null,queued=0,closed=false,lastSent=0;
  function submit(frame){
   if(opus.errored||opus.decoder?.state==='closed')return false;
   try{original.call(opus,frame.unit);return true}catch(_){return false}
  }
  function schedule(){
   if(timer||closed||!queue.length)return;
   timer=setTimeout(pump,Math.max(1,Math.min(75,due-clock())));
  }
  function pump(){
   timer=0;if(closed)return;
   if(document.hidden||stream()?.getAudioPlayer?.()!==p){detachSound(false);return}
   const now=clock();
   if(now-due>90){due=now;wsGap++}
   while(queue.length&&due<=now+4){
    const frame=queue.shift();queued-=frame.ms;
    if(!submit(frame)){detachSound(false);return}
    due+=frame.ms;lastSent=due;
   }
   schedule();
  }
  function accept(unit){
   if(closed||document.hidden)return original.call(opus,unit);
   const ms=unit.durationMicroseconds/1000;
   if(!Number.isFinite(ms)||ms<1||ms>120){detachSound(true);return original.call(opus,unit)}
   const now=clock();
   if(!queue.length&&(!lastSent||now>lastSent+12)){
    if(lastSent)wsGap++;
    due=now+55;
   }
   queue.push({unit,ms});queued+=ms;
   if(queued>185||queue.length>64){
    while(queue.length>1&&(queued>85||queue.length>48))queued-=queue.shift().ms;
    due=now+5;wsTrim++;clearTimeout(timer);timer=0;
   }
   schedule();
  }
  opus.decodeAndPlay=accept;wsMode='paced';audioAttach=p;
  wsDetach=(flush)=>{
   closed=true;clearTimeout(timer);
   if(opus.decodeAndPlay===accept)opus.decodeAndPlay=original;
   if(flush)for(const item of queue)if(!submit(item))break;
   queue.length=0;
  };
 }else audioAttach=p;
}

// soundInfo.js
const ms1=n=>Number.isFinite(n)&&n>=0?n.toFixed(1)+' ms':'—';
const percent=n=>Number.isFinite(n)&&n>=0?n.toFixed(2)+'%':'—';
const putText=(sel,text)=>{const n=$(sel);if(n&&n.textContent!==text)n.textContent=text};
const readout=(label,id)=>'<div class="row"><span>'+label+'</span><strong id="'+id+'">—</strong></div>';
const modeChoices=[['original','原版'],['auto','自适应'],['steady','稳音']];
function audioCard(){
 return '<div class="card soundFix"><div class="row"><b>抗抖动</b><small id="soundPlan"></small></div>'+
 '<div class="segments">'+modeChoices.map(([k,v])=>btn('snd-'+k,v,prefs.soundMode===k?'sel':'')).join('')+'</div>'+
 '<p class="help" id="soundExplain"></p>'+sw('headroom','预留音量余量（−3 dB）',prefs.headroom)+'</div>';
}
function paintAudioStats(){
 const t=dataRecent(),a=t.a||{},orig=prefs.soundMode==='original';
 const ws=getTransport()?.implementationName==='web_socket';
 paintHeadphones();
 const steady=prefs.soundMode==='steady';
 const plan=orig?'保留原始时序':ws?(wsMode==='pcm'?'PCM 防重叠':wsMode==='paced'?'Opus 缓冲 55 ms':'使用原生音轨'):
  !audioReceiver?'等待音轨':appliedBuffer===-1?'内核未提供缓冲控制':appliedBuffer!=null?'申请 '+appliedBuffer+' ms':'等待数据';
 putText('#soundPlan',plan);
 let explain=orig?'按原版安排声音。网络抖动时可能出现短暂杂音。':
  ws?(wsMode==='pcm'?'防止积压后重叠播放。':wsMode==='paced'?'为突发到达的声音预留时间，可能增加音画延迟。':steady?'此音轨不支持额外缓冲，请尝试 WebRTC。':'听到断音可试「稳音」，或到画质中选 WebRTC。'):
  appliedBuffer===-1?'当前 WebView 不支持手动控制声音缓冲。':steady?'增大声音的缓冲目标，可能增加音画延迟。':'按网络抖动和音频缺口调节声音缓冲。若杂音仍在，可试「稳音」。';
 putText('#soundExplain',explain);
 putText('#aJitter',ms1(a.jitter));putText('#aDelay',ms1(a.buffer));
 putText('#aFill',percent(a.synth));
 putText('#aLost',Number.isFinite(a.lost)?a.lost+' 包':'—');
 const recent=samples.filter(z=>clock()-z.at<30000&&z.a);
 const peak=recent.filter(z=>Number.isFinite(z.a.synth)).map(z=>z.a.synth);
 putText('#aWorst',peak.length?percent(Math.max(...peak)):'—');
 putText('#wsAudio',wsMode?wsGap+' / '+wsTrim:'—');
 putText('#aAdvice',ws?'断流和积压只统计当前受控的备用音频路径。':
  (a.lost>0||a.synth>.1||peak.some(n=>n>.5))?'近期出现音频缺口。可打开「稳音」或降低视频码率，观察杂音是否减少。':
  '若只在音量大时破音，可试音量余量。已经在电脑端失真的声音无法靠手机还原。');
}

// inputSchedule.js
// Gate the two idle ViewerApp loops, never intercept the browser's or decoder's rAF.
let hooks=null;
function optimizeInput(){
 const a=window.app,io=input();
 if(hooks&&(hooks.app!==a||io!==hooks.input))hooks.detach();
 if(hooks){hooks.mode(prefs.lean);return}
 if(!prefs.lean||!a||!io?.connected||!(io.touchTracker instanceof Map)||
    typeof io.onTouchUpdate!=='function'||typeof io.onGamepadUpdate!=='function'||
    !Array.isArray(io.gamepads)||typeof a.updateVideoOffset!=='function'||typeof a.renderLocalTouchCursor!=='function'||
    typeof a.onGamepadUpdate!=='function'||typeof a.onTouchUpdate!=='function')return;
 const originalT=a.onTouchUpdate,originalG=a.onGamepadUpdate;
 let tID=0,gID=0,alive=true,tail=0,lean=true;
 const page=()=>alive&&!document.hidden&&window.app===a;
 const tStart=()=>{if(page()&&!tID)tID=requestAnimationFrame(tOnce)};
 const wake=e=>{
  if(e&&e.target===shell)return;
  tail=2;tStart();
 };
 const gStart=()=>{if(page()&&!gID)gID=requestAnimationFrame(gOnce)};
 function tOnce(){
  tID=0;if(!page())return;
  try{
   const active=io.touchTracker.size>0||io.primaryTouch!=null;
   if(active||!lean)io.onTouchUpdate(a.getStreamRect());
   a.updateVideoOffset();
   a.renderLocalTouchCursor();
   if(!lean||active||tail>0){tail=Math.max(0,tail-1);tStart()}
  }catch(_){fallback()}
 }
 function fallback(){
  prefs.lean=false;hooks?.detach();
  paceKeys();nativeDemand();box.classList.remove('lean');
  if($('#lean'))$('#lean').checked=false;
  tell('输入实现不匹配，已恢复原版调度');
 }
 function gOnce(){
  gID=0;if(!page())return;
  if(!lean||io.gamepads.some(Boolean)){
   try{io.onGamepadUpdate();gStart()}catch(_){fallback()}
  }
 }
 const resume=()=>{wake();gStart()};
 // The original bound callbacks invoke their current instance method on the next frame.
 a.onTouchUpdate=tStart;a.onGamepadUpdate=gStart;
 const events=['touchstart','touchmove','touchcancel','touchend','resize','orientationchange','focus','keydown','keyup'];
 for(const n of events)window.addEventListener(n,wake,{passive:true,capture:true});
 window.visualViewport?.addEventListener('resize',wake);
 window.visualViewport?.addEventListener('scroll',wake);
 window.addEventListener('gamepadconnected',gStart,true);
 document.addEventListener('visibilitychange',resume);
 // Keep a single scheduler when toggling rapidly. Reattaching the original two
 // self-scheduling callbacks on every tap could create parallel animation loops.
 hooks={app:a,input:io,wake,mode(next){if(next!==lean){lean=next;resume()}},detach(){
  alive=false;hooks=null;
  for(const n of events)window.removeEventListener(n,wake,true);
  window.visualViewport?.removeEventListener('resize',wake);
  window.visualViewport?.removeEventListener('scroll',wake);
  window.removeEventListener('gamepadconnected',gStart,true);
  document.removeEventListener('visibilitychange',resume);
  cancelAnimationFrame(tID);cancelAnimationFrame(gID);
  if(a.onTouchUpdate===tStart)a.onTouchUpdate=originalT;
  if(a.onGamepadUpdate===gStart)a.onGamepadUpdate=originalG;
  if(window.app===a){
   requestAnimationFrame(()=>{if(!hooks&&window.app===a){originalT.call(a);originalG.call(a)}});
  }
 }};
 resume();
}
// Coalesce ONLY empty WebRTC keyboard heartbeats. Preserve pressed keys and release redundancy.
let keyHook=null;
function paceKeys(){
 const tr=getTransport(),cs=tr?.peer?tr.controlStream:null;
 if(keyHook&&(keyHook.cs!==cs||!prefs.lean))keyHook.detach();
 if(keyHook||!prefs.lean||typeof cs?.sendKeysCompact!=='function'||
   !(cs.currentPressedKeys instanceof Set)||!(cs.remoteKeyStates instanceof Set))return;
 const send=cs.sendKeysCompact;
 let guard=clock()+500,last=0;
 const paced=function(){
  const now=clock();
  if(cs.currentPressedKeys.size||cs.remoteKeyStates.size)guard=now+450;
  if(now>guard&&now-last<95)return;
  last=now;return send.call(cs);
 };
 cs.sendKeysCompact=paced;
 keyHook={cs,detach(){if(cs.sendKeysCompact===paced)cs.sendKeysCompact=send;keyHook=null}};
}

// nativeInfo.js
const samples=[];
const dataRecent=()=>clock()-lastRead<3600&&sampleSource===getTransport()?latest:{};
let cpuInfo={},inventory=null,lastInspect='',lastInspectAt=-1e4,lastWatch=false,lastLean=true;
function uiMessage(text){try{haptic?.postMessage(text)}catch(_){}}
function onNative(e){
 let p;
 try{p=JSON.parse(e.data)}catch(_){return}
 if(!p||typeof p!=='object')return;
 if(typeof p.route==='string'){chooseRoute(p);return}
 if(typeof p.cpu==='number')cpuInfo={...p,at:clock()};
 if(Array.isArray(p.codecs)&&p.size===lastInspect){
  inventory={size:p.size,read:p.read===true,items:p.codecs.filter(i=>typeof i?.name==='string'&&/^[a-zA-Z0-9._-]{1,100}$/.test(i.name)).slice(0,32)};
 }
 paintPerf();
}
function recordSize(){
 const v=stream()?.getStreamerSize?.(),s=stream()?.settings, dims=input()?.streamSize;
 const live=dataRecent();
 const w=live.width||v?.[0]||dims?.[0],h=live.height||v?.[1]||dims?.[1];
 const fps=Number(s?.fps||60);
 if(![w,h,fps].every(x=>Number.isInteger(x)&&x>0))return '';
 return w+'x'+h+'@'+fps;
}
function nativeDemand(){
 if(!haptic)return;
 const visible=!document.hidden&&shown()&&!busy;
 const want=visible&&tab==='perf';
 if(want!==lastWatch){lastWatch=want;uiMessage(want?'watch':'rest')}
 if(lastLean!==prefs.lean){lastLean=prefs.lean;uiMessage(prefs.lean?'lean':'regular')}
 // Status needs the same codec inventory. Keep CPU monitoring exclusive to Performance.
 if(visible&&(tab==='stats'||tab==='perf')){
  const size=recordSize();
  if(size&&inventory?.size!==size&&clock()-lastInspectAt>1550){
   lastInspectAt=clock();lastInspect=size;uiMessage('inspect:'+size);
  }
 }
}

// performance.js
function videoChain(){
 try{
  const s=stream();
  return String(s?.getVideoRenderer?.()?.implementationName||s?.getStats?.()?.getCurrentStats?.()?.videoPipeline||'');
 }catch(_){return ''}
}
function family(codec){
 const key=String(codec||'').toLowerCase();
 if(/h\.?264|avc/.test(key))return 'h264';
 if(/h\.?265|hevc/.test(key))return 'h265';
 if(/av1|av01/.test(key))return 'av1';
 return '';
}
function codecText(raw){
 return {h264:'H.264',h265:'H.265',av1:'AV1'}[family(raw)]||String(raw||'—').replace(/^video\//i,'').slice(0,36);
}
function decoderMatch(impl,codec){
 if(!impl||!inventory?.read)return null;
 // Only exact Android component names. "MediaCodec" and "ExternalDecoder"
 // alone are wrappers, either may be backed by different components.
 const wrapped=/^(?:ExternalDecoder|MediaCodec|AndroidVideoDecoder)\s*\(\s*([a-z0-9._-]+)\s*\)$/i.exec(impl);
 const key=(wrapped?.[1]||impl).toLowerCase();
 const media=family(codec);
 return inventory.items.find(x=>x.name.toLowerCase()===key&&(!media||media===x.codec));
}
function describeVideo(t){
 const chain=videoChain(),impl=String(t.decoder||'').slice(0,120).trim();
 const ws=t.mode==='WebSocket',open=ws&&/openh264/i.test(chain);
 const known=decoderMatch(impl,t.codec);
 const track=ws?open?'OpenH264':/video_decoder|VideoDecoderPipe/i.test(chain)?'WebCodecs':/media_source/i.test(chain)?'MSE':'WebSocket':t.mode==='WebRTC'?'WebRTC':'—';
 const kind=/canvas/i.test(chain)?'Canvas':/video_element/i.test(chain)?'Video 元素':'';
 let label='未确认',why='WebView 没有提供解码器名称，无法确认软硬解。',grade='neutral';
 if(!t.mode){
  label='等待数据';why='连接后读取视频统计。';
 }else if(open||known?.sw||/^(?:c2\.android\.|OMX\.google\.|dav1d\b|libdav1d\b|libvpx\b|OpenH264\b|FFmpegVideoDecoder\b|ffmpeg$|libaom\b)/i.test(impl)){
  label='软件解码';why='识别到软件解码器。可在「性能」预选 H.264 兼容档作对照。';grade='warn';
 }else if(known?.hw){
  label='硬件解码';why='当前组件名称与 Android 标记的硬件解码器匹配。';grade='good';
 }else if(t.efficient===true){
  label='高能效 · 可能硬解';why='WebView 报告高能效，尚未匹配到硬件组件。';grade='good';
 }else if(impl&&!/^(unknown|n\/a)$/i.test(impl)){
  if(/^(?:c2\.qti\.|OMX\.qcom\.)/i.test(impl)){
   label='高通组件';why='已识别高通组件名，尚未与系统的硬件标记匹配。';
  }else if(/^(?:ExternalDecoder|MojoVideoDecoder|MediaCodec|AndroidVideoDecoder)\b/i.test(impl)){
   why='WebView 报告了通用接口，未匹配到底层解码组件。';
  }else{
   why='这个名称未能匹配到可确认的硬件或软件组件。';
  }
 }else if(ws&&/video_decoder|VideoDecoderPipe/.test(chain)){
  let wants=false;
  try{
   for(let n=stream()?.getVideoRenderer?.(),i=0;n&&i++<10;n=n.getBase?.())if(n.config?.hardwareAcceleration==='prefer-hardware')wants=true;
  }catch(_){}
  if(wants){label='请求硬解';why='WebCodecs 已配置硬件优先，实际实现未公开。'}
 }else if(t.efficient===false){
  why='缺少组件名称。没有高能效标记也可能在用硬解。';
 }
 return {label,why,grade,impl:open?'OpenH264 / WASM':impl||'未提供',path:track+(kind?' · '+kind:'')};
}
function efficiencyText(t){
 return t.efficient===true?'是':t.efficient===false?'否':'未提供';
}
function summary(){
 const live=samples.filter(x=>clock()-x.at<30000);
 const dist=(k,f)=>{
  const a=live.map(x=>x[k]).filter(n=>Number.isFinite(n)&&n>=0).sort((a,b)=>a-b);
  return a.length>=3?a[Math.ceil(a.length*f)-1]:null;
 };
 return {decode:dist('cost',.95),rtt:dist('rtt',.95),jitter:dist('vj',.95),count:live.length};
}
function availableCodecs(){
 const eligible=[];
 try{
  const c=window.RTCRtpReceiver?.getCapabilities?.('video')?.codecs||[];
  for(const item of c){
   const id=family(item.mimeType);
   if(id&&!eligible.includes(id))eligible.push(id);
  }
 }catch(_){}
 return eligible;
}
function perfPanel(){
 return '<div class="card diag">'+
 '<div class="row"><span id="liveCodec">视频解码</span><strong id="verdict">等待数据</strong></div>'+
 '<p id="proof" class="help"></p>'+readout('解码实现','codecImpl')+readout('高能效标记','efficiency')+readout('播放路径','chain')+readout('收到的画面','recvDims')+
 readout('平均解码耗时','liveCost')+readout('目标帧间隔','budget')+'</div>'+
 '<div class="card diag">'+sw('lean','轻量调度',prefs.lean)+readout('应用主进程 CPU','appLoad')+
 readout('系统热状态','heat')+readout('系统上报刷新率','perfHz')+readout('界面硬件加速','accel')+
 '<p class="help" id="cpuNote"></p></div>'+
 '<div class="card diag"><div class="row"><b>手机硬解能力</b><small id="hwSize"></small></div>'+
 ['h264','h265','av1'].map(c=>readout(codecText(c),'hw'+c)).join('')+
 '<p class="help" id="canUse"></p>'+btn('lean-video','预选 H.264 兼容档','edit')+'</div>'+
 '<div class="card diag">'+readout('实时视频码率','realRate')+readout('视频缓冲','videoBuf')+readout('网络抖动','netJit')+readout('视频丢包率','packetLoss')+
 readout('往返延迟 P95','rtt95')+readout('解码耗时 P95','cost95')+
 '<p class="help" id="p95Info"></p></div>';
}
function paintPerf(){
 const t=dataRecent();
 if(!$('#verdict')&&!$('#quickCode'))return;
 const info=describeVideo(t);
 if($('#quickCode')){
  putText('#quickCode',info.label);
  putText('#quickReason',info.why);
  putText('#quickImpl',info.impl);
  putText('#quickPower',efficiencyText(t));
  putText('#quickCodec',codecText(t.codec));
  $('#quickCode').dataset.level=info.grade;
 }
 if(!$('#verdict'))return;
 const codec=codecText(t.codec);
 putText('#liveCodec',codec==='—'?'视频解码':codec);
 putText('#verdict',info.label);$('#verdict').dataset.level=info.grade;
 putText('#proof',info.why);
 putText('#codecImpl',info.impl);putText('#efficiency',efficiencyText(t));putText('#chain',info.path);
 putText('#recvDims',t.width&&t.height?t.width+' × '+t.height:'未报告');
 putText('#liveCost',ms1(t.cost));
 const fps=stream()?.settings?.fps,model=recordSize(),s=summary();
 putText('#budget',fps?ms1(1000/fps):'—');
 const fresh=clock()-cpuInfo.at<6200;
 putText('#appLoad',fresh&&cpuInfo.cpu>=0?cpuInfo.cpu+'%':'采样中');
 const heat=['正常','轻度','中度','严重','临界','紧急','即将关机'][cpuInfo.thermal];
 putText('#heat',fresh&&heat?(heat+(cpuInfo.limit?' · 暂缓高刷':'')):'—');
 putText('#perfHz',hardware.hz?hardware.hz+' Hz':'—');
 putText('#accel',fresh?(cpuInfo.ui?'开启':'关闭'):'—');
 putText('#cpuNote','100% 相当于占用一个核心，不含其他进程。界面加速和视频硬解分开判断。'+
  (prefs.lean?((hooks?'空闲时暂停触控和手柄轮询。':'')+(keyHook?'已减少空按键同步。':'')+(!hooks&&!keyHook?'当前输入路径沿用原版。':'')):'使用原版输入调度。'));
 putText('#hwSize',model.replace('x',' × ').replace('@',' · ') +(model?' 帧':''));
 const codecs=availableCodecs();
 for(const id of ['h264','h265','av1']){
  const list=(inventory?.items||[]).filter(c=>c.hw&&c.codec===id&&!c.sw);
  const best=list.find(c=>!c.alias&&c.fits&&c.low)||list.find(c=>!c.alias&&c.fits)||list.find(c=>c.fits)||list.find(c=>!c.alias)||list[0];
  putText('#hw'+id,(!inventory||inventory.size!==model)?'查询中':!inventory.read?'系统未报告':!best?'未列出硬解':
    best.name+' · '+(best.fits?(best.low?'支持低延迟':'规格匹配'):best.fits===false?'规格超出':'规格未知'));
 }
 putText('#canUse','以上是 Android 能力，不代表已启用。'+(codecs.length?'WebRTC 列出 '+codecs.map(codecText).join('、')+'。':'WebRTC 未列出可用编码。'));
 putText('#realRate',Number.isFinite(t.rate)?t.rate.toFixed(2)+' Mbps':'—');putText('#videoBuf',ms1(t.vbuf));putText('#netJit',ms1(t.vj));putText('#packetLoss',percent(t.lossRate));
 putText('#rtt95',ms1(s.rtt));putText('#cost95',ms1(s.decode));
 putText('#p95Info','最近 30 秒采样的第 95 百分位。解码耗时按每次采样的平均值统计。空白项表示内核未提供数据或样本不足。');
}
function compatVideo(){
 if(permissions().allow_codec_h264===false||permissions().allow_transport_webrtc===false){tell('当前账号不支持 WebRTC 与 H.264 组合');return}
 const codecs=availableCodecs();
 if(codecs.length&&!codecs.includes('h264')){tell('当前 WebRTC 未列出 H.264，请保留原设置');return}
 const wide=matchShape(video)==='one';
 Object.assign(video,{videoCodec:'h264',dataTransport:'auto',videoSize:wide?'custom':'1080p',w:wide?2376:1920,h:1080,
   fps:60,bitrate:Math.min(maxRate(),wide?11500:10000),hdr:false,direct:true,changeRenderer:true});
 proportion=wide?'one':'pc';
 panel('video');tell('已预选 H.264、60 帧和视频元素优先。重连后生效。');
}

// earphones.js
// Output-specific timing and diagnostics. Never create a second playback chain.
const routeNames={unknown:'系统未报告',classic:'经典蓝牙 · A2DP',le:'LE Audio',speaker:'手机扬声器',call:'蓝牙通话 · SCO',wired:'有线或 USB',handset:'手机听筒',multi:'多个输出',other:'其他输出'};
let outputInfo={route:'unknown',enco:false,spatial:-1},routeSince=0,lastMark='';
const routeKey=()=>outputInfo.route;
const routeSettings=()=>prefs.routeSettings&&typeof prefs.routeSettings==='object'&&!Array.isArray(prefs.routeSettings)?prefs.routeSettings:{};
const isBT=()=>['classic','le'].includes(routeKey());
function setupPlayback(){
 // Avoid using the headset's voice profile in engines that expose the Audio Session API.
 try{
  const session=navigator.audioSession;
  if(session&&session.type==='auto'&&!stream()?.settings?.microphone)session.type='playback';
 }catch(_){}
}
function rememberTiming(){
 prefs.routeSettings={...routeSettings(),[routeKey()]:{mode:prefs.soundMode,headroom:prefs.headroom}};
 persist();
}
function chooseRoute(p){
 if(!Object.hasOwn(routeNames,p.route))return;
 const old=routeKey(),name=p.route;
 outputInfo={route:name,enco:p.enco===true,spatial:Number.isInteger(p.spatial)?p.spatial:-1};
 if(old!==name){
  routeSince=clock();lastMark='';
  const saved=routeSettings()[name];
  prefs.soundMode=modeChoices.some(x=>x[0]===saved?.mode)?saved.mode:'auto';
  prefs.headroom=saved?.headroom===true;
  level();steerSound(null,true);attachSound(true);
  if(shown()&&tab==='sound'&&!busy&&!editing)panel('sound',true);
 }
 if(shown()&&tab==='sound')paintSound();
}
function headsetCard(){
 return '<div class="card diag ear">'+
 '<div class="row"><b id="earName">耳机与输出</b><strong id="mediaRoute">读取中</strong></div>'+
 '<p class="help" id="earHelp"></p>'+
 readout('串流音频','streamCodec')+readout('接收音轨','streamShape')+readout('音频码率','streamBps')+
 readout('系统空间音频','spatial')+
 btn('bt-settings','系统蓝牙设置','edit')+
 '<p class="help">以上为串流和系统状态。蓝牙编码及头部跟踪以耳机设置为准。</p></div>';
}
function formatRate(rate){return Number.isFinite(rate)&&rate>0?Number((rate/1000).toFixed(2))+' kHz':''}
function audioCoding(s,p,report){
 const c=s?.codecId?report.get(s.codecId):null,dt=diff(s,p,'timestamp'),bytes=diff(s,p,'bytesReceived');
 return {name:c?.mimeType?.replace(/^audio\//i,'').slice(0,23),clock:c?.clockRate,kbps:dt>0&&bytes!=null?bytes*8/dt:null};
}
function audioShape(){
 const tr=getTransport(),a=dataRecent().audioCodec;
 let settings={};
 try{settings=audioReceiver?.track?.getSettings?.()||soundParts().track?.getSettings?.()||{}}catch(_){}
 const ws=tr?.implementationName==='web_socket';
 const setup=ws?tr.connectData?.audioSetup:null;
 const ch=settings.channelCount||setup?.channels;
 const sample=settings.sampleRate||setup?.sampleRate;
 const name=a?.name||(ws&&/opus_decoder|audio_decoder/i.test(audioAttach?.implementationName||stream()?.getAudioPlayer?.()?.implementationName||'')?'Opus':'');
 putText('#streamCodec',name?(name.toLowerCase()==='opus'?'Opus':name)+(a?.clock?' · '+formatRate(a.clock)+' 时钟':''):'未报告');
 putText('#streamShape',[formatRate(sample),ch===2?'双声道':ch===1?'单声道':ch>2?ch+' 声道':''].filter(Boolean).join(' · ')||'未报告');
 putText('#streamBps',Number.isFinite(a?.kbps)?Math.round(a.kbps)+' kbps':'—');
}
function markNoise(){
 const range=samples.filter(z=>z.at>=routeSince&&clock()-z.at<10000);
 const sound=range.map(z=>z.a).filter(Boolean);
 const losses=sound.filter(x=>Number.isFinite(x.lost)).map(x=>x.lost);
 const filling=sound.filter(x=>Number.isFinite(x.synth)).map(x=>x.synth);
 const jitter=sound.filter(x=>Number.isFinite(x.jitter)).map(x=>x.jitter);
 const sum=losses.reduce((a,b)=>a+b,0),peak=filling.length?Math.max(...filling):null;
 if(!losses.length&&!filling.length){
  lastMark=wsMode?'备用通道无法统计网络补偿，当前共检测到 '+wsGap+' 次断流、'+wsTrim+' 次积压。':
    '暂时没有音频统计。请保持播放几秒，WebRTC 更容易定位问题。';
 }else{
  const desc='近 10 秒内采到的'+[losses.length?'丢包 '+sum:'',filling.length?'补偿峰值 '+percent(peak):'',jitter.length?'抖动峰值 '+ms1(Math.max(...jitter)):''].filter(Boolean).join('，')+'。';
  lastMark=desc+(sum>0||peak>.1||sound.some(x=>x.dropped>0)?(prefs.soundMode==='steady'?'串流出现过音频缺口。已启用稳音，可试着调低视频码率。':'串流出现过音频缺口，先试稳音。'):
   isBT()?'统计里没有明显缺口。用扬声器对照，再尝试关闭头部跟踪。':'统计里没有明显缺口。可试 −3 dB，并检查电脑播放源。');
 }
 putText('#noiseNote',lastMark);
}
function paintHeadphones(){
 const n=routeKey(),sp=outputInfo.spatial;
 putText('#earName',isBT()&&outputInfo.enco?'OPPO Enco X3':'媒体预计输出');
 putText('#mediaRoute',routeNames[n]);
 putText('#spatial',sp===2?'可用 · 已开启':sp===1?'可用 · 已关闭':sp===0?'当前不可用':'未报告');
 const help=n==='classic'?'在系统中确认 Enco X3 的 LHDC 与 Hi-Res。若有杂音，可先关闭头部跟踪做对照。':
   n==='le'?'LE Audio 在 WebRTC 自适应模式下使用较短的起始缓冲。若有断音，可切到稳音。':
   n==='call'||n==='handset'?'请检查是否在通话或使用语音应用。结束通话后再比较媒体音质。':
   '连接 Enco X3 后，可在系统蓝牙中选择高品质音频或 LE Audio。';
 putText('#earHelp',help+' 按输出类型保存抗抖动和音量余量。');
 putText('#noiseNote',lastMark);
 audioShape();
}

// frameFlow.js
// Compute comparable rates over one contiguous interval. Each point comes from
// the same 1 Hz poll. No per-frame callback, rendered pixel readback or frame copy.
function playbackPoint(el) {
 if(!el?.getVideoPlaybackQuality)return null;
 try{
  const {totalVideoFrames:total,droppedVideoFrames:dropped}=el.getVideoPlaybackQuality();
  if(Number.isSafeInteger(total)&&Number.isSafeInteger(dropped)&&total>=dropped&&dropped>=0){
   return {el,source:el.srcObject||el.currentSrc,total,dropped,time:clock()};
  }
 }catch(_){}
 return null;
}
function playbackRate(a,b) {
 if(!a||!b||a.el!==b.el||a.source!==b.source||b.time-a.time<350||b.total===0)return null;
 const total=b.total-a.total,drop=b.dropped-a.dropped;
 return total>=drop&&drop>=0?1000*(total-drop)/(b.time-a.time):null;
}
function frameMeter(){
 const points=[];
 const counters=['framesReceived','framesDecoded','framesRendered'];
 const identity=['id','ssrc','codecId','frameWidth','frameHeight'];
 function clear(){points.length=0}
 function push(v,playback){
  if(!v||!Number.isFinite(v.timestamp)){clear();return null}
  const last=points.at(-1)?.v;
  if(last&&(v.timestamp<=last.timestamp||v.timestamp-last.timestamp>2750||
    identity.some(k=>v[k]!==last[k])||counters.some(k=>v[k]<last[k])))clear();
  // Retain only numeric counters and stream identity, never an entire RTC report.
  const copy={timestamp:v.timestamp};
  for(const key of identity)copy[key]=v[key];
  for(const key of counters)copy[key]=v[key];
  points.push({v:copy,playback});
  while(points.length>14||v.timestamp-points[0].v.timestamp>10500)points.shift();
  const first=points[0],ms=v.timestamp-first.v.timestamp;
  if(ms<350)return null;
  const rate=k=>{
   const n=diff(v,first.v,k);
   return n==null?null:n*1000/ms;
  };
  const decoded=rate('framesDecoded'),received=rate('framesReceived');
  // Some engines supply a zero placeholder. Only treat zero renders as observed
  // after this track has actually produced a count.
  const rendered=v.framesRendered>0?rate('framesRendered'):null;
  const estimate=rendered==null?playbackRate(first.playback,playback):null;
  return {ms,received:v.framesReceived===0&&v.framesDecoded>0?null:received,
   decoded,rendered:rendered??estimate,estimated:estimate!=null};
 }
 return {clear,push};
}
const flowMeter=frameMeter();
function frameHint(flow,target){
 if(!flow||flow.ms<3500)return '让电脑画面连续移动 10 秒，再比较各项帧率。';
 const {received:rx,decoded:dec,rendered:out,estimated}=flow;
 const behind=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b-a>Math.max(4,b*.15);
 if(behind(dec,rx))return '解码帧率低于接收帧率。请对照缓冲、丢帧和解码耗时。';
 if(behind(out,dec))return estimated?'播放估算低于解码帧率。请检查视频播放是否有卡顿。':'渲染帧率低于解码帧率。请检查播放路径和系统热状态。';
 if(rx==null||dec==null)return '缺少接收或解码计数，暂时无法定位。横线代表没有可用数据。';
 if(rx===0&&dec===0)return '这段时间没有收到完整视频帧，请检查串流是否暂停。';
 if(behind(rx,target))return '接收帧率已低于目标。动态画面也低时查电脑和网络。';
 if(!Number.isFinite(target)||target<=0)return '未取得本次请求的目标帧率。';
 if(out==null)return '接收与解码接近目标，内核未提供渲染数据。';
 return '各环节帧率接近目标。静止桌面可能会减少送帧。';
}

// statistics.js
// Read live statistics from the running stream. No additional endpoint or polling of web pages.
const hud=document.createElement('div');hud.id='hud';hud.hidden=true;
hud.innerHTML=icon('pulse')+'<span id="msLabel">延迟</span><b id="ms">—</b><span id="fpsLabel"></span>';
box.appendChild(hud);
const cue=document.createElement('button');cue.id='cue';cue.type='button';cue.hidden=true;cue.dataset.do='unmute';
cue.innerHTML=icon('sound')+'轻点开启声音';box.appendChild(cue);
let reading=false,latest={},sampleSource=null,prevAudio=null,prevVideo=null,prevPlayback=null,lastRead=0;
function measureRtc(report){
 const a=Array.from(report.values());
 const selected=a.find(i=>i.type==='transport'&&i.selectedCandidatePairId)?.selectedCandidatePairId;
 const pair=selected?report.get(selected):a.find(i=>i.type==='candidate-pair'&&i.state==='succeeded'&&(i.selected||i.nominated));
 const vs=a.filter(i=>i.type==='inbound-rtp'&&(i.kind||i.mediaType)==='video'&&!/\/(rtx|red|ulpfec|flexfec)/i.test(report.get(i.codecId)?.mimeType||''));
 const v=vs.find(i=>i.frameWidth>0)||vs[0];
 const sound=a.find(i=>i.type==='inbound-rtp'&&(i.kind||i.mediaType)==='audio');
 const rt=pair?.currentRoundTripTime;
 let fps=v?.framesPerSecond;
 if(v&&!Number.isFinite(fps)&&prevVideo&&prevVideo.id===v.id&&prevVideo.ssrc===v.ssrc&&v.timestamp>prevVideo.timestamp&&v.framesDecoded>=prevVideo.framesDecoded){
  fps=1000*(v.framesDecoded-prevVideo.framesDecoded)/(v.timestamp-prevVideo.timestamp);
 }
 const p=prevAudio?.ssrc===sound?.ssrc?prevAudio:null;
 const gotSound=sound&&p&&p.id===sound.id?(Number.isFinite(sound.packetsReceived)&&sound.packetsReceived===p.packetsReceived?'noData':
  sound.totalAudioEnergy>p.totalAudioEnergy||sound.audioLevel>0?'energy':
  Number.isFinite(sound.totalAudioEnergy)&&sound.totalAudioEnergy===p.totalAudioEnergy?'silent':null):null;
 const prev=v&&prevVideo?.id===v.id&&prevVideo?.ssrc===v.ssrc?prevVideo:null;
 const decoded=diff(v,prev,'framesDecoded'),decodeTime=diff(v,prev,'totalDecodeTime');
 const cost=decoded>0&&decodeTime!=null?1000*decodeTime/decoded:null;
 const dropped=diff(v,prev,'framesDropped');
 const raw=v?.codecId?report.get(v.codecId):null;
 const lost=diff(v,prev,'packetsLost'),packets=diff(v,prev,'packetsReceived'),bytes=diff(v,prev,'bytesReceived'),elapsed=prev&&v?v.timestamp-prev.timestamp:0;
 const flow=flowMeter.push(v,playbackPoint(videoNode));
 const extra={flow,a:audioReport(sound,p),audioCodec:audioCoding(sound,p,report),codec:raw?.mimeType,decoder:v?.decoderImplementation,efficient:v?.powerEfficientDecoder,width:v?.frameWidth,height:v?.frameHeight,
   vbuf:meanMs(v,prev),vj:positive(v?.jitter*1000),lossRate:lost!=null&&packets!=null&&lost+packets>0?100*lost/(packets+lost):null,
   rate:bytes!=null&&elapsed>0?bytes*8/elapsed/1000:null};
 prevVideo=v;prevAudio=sound;
 return {...extra,mode:'WebRTC',rtt:Number.isFinite(rt)&&rt>=0?rt*1000:null,fps,loss:v?.packetsLost,gotSound,rx:sound?.packetsReceived,cost,dropped};
}
function getTransport(){return stream()?.transport || stream()?.getStats?.()?.transport}
function videoFPS(){
 const p=prevPlayback;
 prevPlayback=playbackPoint(videoNode);
 return playbackRate(p,prevPlayback);
}
function msText(n){return !Number.isFinite(n)||n<0?'—':(n<1?'<1':Math.round(n))+' ms'}
function drawHUD(){
 const valid=clock()-lastRead<3600&&sampleSource===getTransport();
 hud.hidden=!(prefs.latency&&!editing&&input()?.connected!==false&&!!stream()&&dialog.classList.contains('modal-disabled'));
 hud.classList.toggle('offset',!!stream()?.getStats?.()?.isEnabled?.());
 const n=valid?latest.rtt:null;
 putText('#ms',msText(n));
 const grade=!Number.isFinite(n)?'pending':n>120?'red':n>70?'amber':'normal';
 if(hud.dataset.grade!==grade)hud.dataset.grade=grade;
 const fps=valid?latest.fps:null;
 putText('#fpsLabel',Number.isFinite(fps)?' · '+Math.round(fps)+' FPS':'');
 showMetrics();paintPerf();
}
async function pollLive(){
 syncPanelRate();
 if(document.hidden||busy)return;
 const tr=getTransport(),now=clock();
 if(now-lastRead>3600||input()?.connected===false){
  prevAudio=prevVideo=prevPlayback=null;flowMeter.clear();latest={};
 }
 if(sampleSource!==tr){
  samples.length=0;lastMark='';flowMeter.clear();detachSound(false);
  sampleSource=tr;prevAudio=null;prevVideo=null;prevPlayback=null;latest={};lastRead=0;
 }
 nativeDemand();optimizeInput();paceKeys();
 steerSound(null);attachSound();
 fitFrame();watchSound();
 if(!tr||reading||!(prefs.latency||tr.peer&&prefs.soundMode==='auto'||shown()&&['stats','sound','perf'].includes(tab))||input()?.connected===false){
  drawHUD();return;
 }
 reading=true;
 let timeout;
 try{
  const timer=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('no data')),2450)});
  let next;
  if(tr.peer?.getStats){
   if(['closed','failed','disconnected'].includes(tr.peer.connectionState))throw Error('disconnected');
   const report=await Promise.race([tr.peer.getStats(),timer]);
   if(getTransport()!==tr||busy||document.hidden||input()?.connected===false)return;
   next=measureRtc(report);
  }else if(tr.implementationName==='web_socket'&&tr.getStats){
   if(tr.ws&&tr.ws.readyState!==1)throw Error('closed');
   const stats=await Promise.race([tr.getStats(),timer]);
   if(getTransport()!==tr||busy||document.hidden||input()?.connected===false)return;
   const setup=tr.connectData?.videoSetup;
   next={mode:'WebSocket',codec:stats.codec||setup?.codec,width:videoNode?.videoWidth,height:videoNode?.videoHeight,rtt:stats.relayToClientRttMs,hostRtt:stats.hostToRelayRttMs,fps:videoFPS()};
  }
  if(tr===getTransport()&&next&&!document.hidden&&!busy){
   latest=next;lastRead=clock();
   samples.push({...next,at:lastRead});
   while(samples.length>32||samples[0]?.at<lastRead-30000)samples.shift();
   if(next.mode==='WebRTC')steerSound(next.a);
  }
 }catch(_){flowMeter.clear();prevAudio=prevVideo=prevPlayback=null;latest={}}
 finally{reading=false;clearTimeout(timeout);drawHUD();paintSound()}
}

// playback.js
// Restore only the stream's own audio path, never touch system volume or request recording.
let activePlayer=null,audioStarted=0,failedPlay=false,restoreSeq=0;
function soundParts(){
 const player=stream()?.getAudioPlayer?.();
 let el=document.querySelector('audio.audio-stream'),gain=null;
 const contexts=new Set();
 try{
  for(let p=player,i=0;p&&i++<12;p=p.getBase?.()){
   if(p.audioElement?.tagName==='AUDIO')el=p.audioElement;
   if(p.node?.gain)gain=p.node.gain;
   if(p.audioContext?.resume)contexts.add(p.audioContext);
  }
 }catch(_){}
 return {player,el,gain,ctx:[...contexts],track:el?.srcObject?.getAudioTracks?.()[0]};
}
function level(parts=soundParts()){
 try{
  const volume=prefs.volume/100*(prefs.headroom?Math.pow(10,-3/20):1);
  if(parts.el){if(Math.abs(parts.el.volume-volume)>.0001)parts.el.volume=volume}
  else if(parts.gain){
   const g=parts.gain,ctx=parts.ctx[0];
   if(ctx&&ctx.state==='running'&&g.setTargetAtTime){
    g.cancelScheduledValues(ctx.currentTime);g.setTargetAtTime(volume,ctx.currentTime,.006);
   }else g.value=volume;
  }
 }catch(_){}
}
function soundBlocked(p){
 return !!(p.el&&(p.el.muted||p.el.paused)||p.ctx.some(c=>c.state==='suspended'||c.state==='interrupted'));
}
function restoreSound(manual=false){
 const p=soundParts(),seq=++restoreSeq;
 if(!p.el&&!p.player&&p.ctx.length===0){if(manual)tell('播放器尚未就绪，请在连接后重试');return}
 if(manual&&prefs.volume===0){prefs.volume=60;persist();if($('#volume')){$('#volume').value=60;$('#volume-val').textContent='60%';fillRange($('#volume'))}}
 level(p);
 if(!prefs.volume){paintSound();return}
 const attempts=[];
 failedPlay=false;
 try{p.player?.onUserInteraction?.()}catch(_){}
 for(const c of p.ctx){
  if(c.state==='suspended'||c.state==='interrupted'){
   try{attempts.push(Promise.resolve(c.resume()))}catch(_){failedPlay=true}
  }
 }
 if(p.el){
  try{
   p.el.muted=false;
   if(p.el.paused)attempts.push(Promise.resolve(p.el.play()));
  }catch(_){failedPlay=true}
 }
 Promise.allSettled(attempts).then(results=>{
  if(restoreSeq!==seq)return;
  failedPlay=failedPlay||results.some(r=>r.status==='rejected');
  paintSound();
  if(manual)tell(soundBlocked(soundParts())?'播放仍暂停，请检查音频状态':'已请求播放，请检查媒体音量');
 });
 paintSound();
}
function audioInfo(p){
 if(!p.player&&!p.el)return ['等待音频播放器','连接后仍未就绪，可在画质中切换传输方式并重连。'];
 if(!prefs.volume)return ['串流已静音','调高串流音量或轻点「恢复声音」。'];
 if(p.el?.error||p.track?.readyState==='ended'||p.ctx.some(c=>c.state==='closed'))return ['音轨已中断','请重新连接，也可在画质中切换传输方式。'];
 if(soundBlocked(p))return [p.el?.muted?'播放器已静音':'播放器已暂停','点「恢复声音」尝试在手机上重新播放。'];
 const recent=dataRecent();
 if(p.track?.muted||p.track?.enabled===false||recent.gotSound==='noData')return ['暂未收到有效音频','请让电脑播放有声内容。如果持续无数据，请检查 Sunshine 的音频设备或尝试重连。'];
 if(recent.gotSound==='silent')return ['收到的音频暂时无声','若电脑正在播放声音，请检查 Windows 音量合成器和 Sunshine 采集的播放设备。'];
 if(recent.gotSound==='energy')return ['已收到有声信号','若听不到，请调高手机媒体音量，并检查蓝牙耳机或其他输出设备。'];
 return ['播放器已启用','请检查手机媒体音量、蓝牙输出和电脑播放设备。此状态无法判断扬声器是否发声。'];
}
function paintSound(p=soundParts()){
 cue.hidden=!(prefs.volume&&soundBlocked(p)&&(failedPlay||clock()-audioStarted>1000)&&!shown()&&!editing&&!side.classList.contains('sidebar-show')&&dialog.classList.contains('modal-disabled'));
 if($('#audState')){
  const info=audioInfo(p);
  putText('#audState',info[0]);putText('#audHelp',info[1]);
  putText('#rx',Number.isFinite(dataRecent().rx)?String(latest.rx):'—');
  $('#volume').disabled=!p.el&&!p.gain;
  paintAudioStats();
 }
}
function watchSound(){
 const p=soundParts(),handle=p.el||p.player;
 if(handle!==activePlayer){
  activePlayer=handle;audioStarted=clock();
  if(handle){setupPlayback();restoreSound(false)}
 }
 paintSound(p);
}
function gesture(){
 if(!prefs.volume||document.hidden||busy)return;
 const p=soundParts();
 if(soundBlocked(p)||failedPlay)restoreSound(false);
}
function soundPage(){
 return '<div class="card"><div class="row"><strong id="audState">检测音频中</strong>'+icon('sound')+'</div>'+
 '<p class="help" id="audHelp"></p><div class="line earActions">'+btn('unmute',icon('sound')+'恢复声音','edit')+
 btn('mark-noise','刚才有杂音','edit')+'</div><p class="help" id="noiseNote" aria-live="polite"></p></div>'+
 audioCard()+headsetCard()+'<div class="card">'+meter('volume','手机串流音量',0,100,prefs.volume)+
 '<div class="row"><span>已收音频包</span><strong id="rx">—</strong></div></div>'+
 '<div class="card diag">'+readout('音频抖动','aJitter')+readout('实际平均缓冲','aDelay')+readout('补偿采样比例','aFill')+
 readout('近 30 秒补偿峰值','aWorst')+readout('本次采样丢包','aLost')+readout('备用断流 / 积压次数','wsAudio')+'<p class="help" id="aAdvice"></p></div>'+
 '<p class="help">用手机音量键调节系统媒体音量。音频包数仅在支持的传输方式下显示。「电脑也播放声音」只控制电脑端外放。</p>';
}
document.addEventListener('pointerup',gesture,{capture:true,passive:true});
document.addEventListener('keydown',gesture,{capture:true,passive:true});

// status.js
function statusPage(){
 const on=!!stream()?.getStats?.()?.isEnabled?.();
 const stage=(name,id)=>'<div><span>'+name+'</span><b id="'+id+'">—</b></div>';
 return '<div class="card flowCard">'+
  '<div class="line spread"><b id="flowWindow">串流帧率 · FPS</b><small class="chip" id="handsetHz">—</small></div>'+
  '<div class="flowSteps">'+stage('目标','targetFps')+stage('接收','receiveFps')+stage('<span id="decodeLabel">解码</span>','decodeFps')+
  stage('<span id="renderLabel">渲染</span>','renderFps')+'</div>'+
  '<p class="help" id="flowHint"></p>'+
  '<div class="line spread flowBottom"><span id="actualProtocol">—</span><b id="actualSize">—</b><b id="delay">—</b></div></div>'+
  '<div class="card diag decoderCard">'+
   '<div class="row"><b>解码判断</b><small id="quickCodec"></small><strong id="quickCode">等待数据</strong></div>'+
   '<p class="help" id="quickReason"></p>'+readout('解码器名称','quickImpl')+readout('高能效标记','quickPower')+
   readout('平均每帧解码','decode')+readout('本次采样丢帧','dropFrames')+'</div>'+
  '<div class="card diag">'+
   readout('请求分辨率','requestSize')+readout('本次请求码率','requestRate')+readout('收到的视频码率','measuredRate')+
   '<div class="row"><span id="nowLabel">实时解码帧率</span><strong id="actual">—</strong></div>'+
   readout('累计视频丢包','loss')+'<div class="row"><span id="handset">手机显示</span><strong id="handsetMode">—</strong></div></div>'+
  '<div class="card">'+sw('latency','常驻显示延迟和帧率',prefs.latency)+sw('metrics','显示串流统计',on)+'</div>'+
  '<p class="help">顶部显示收到的视频尺寸和网络往返时间。接收指完整视频帧，渲染取自 WebRTC。标为「播放估算」时按视频元素的总帧数扣除丢帧。手机刷新率单独以 Hz 表示。横线代表数据不可用。</p>'+
  '<div class="card">'+btn('free','松开全部虚拟按键','edit')+'</div>';
}
const dimensionText=(w,h)=>w>0&&h>0?w+' × '+h:'—';
const frameNumber=n=>Number.isFinite(n)&&n>=0?String(Math.round(n)):'—';
function showMetrics(){
 if(!$('#actual'))return;
 const t=dataRecent(),s=stream(),cfg=s?.settings,req=s?.getStreamerSize?.();
 const target=Number(cfg?.fps),f=t.flow,ws=t.mode==='WebSocket';
 putText('#flowWindow',f?'近 '+Math.max(1,Math.round(f.ms/1000))+' 秒平均 · FPS':'串流帧率 · FPS');
 putText('#targetFps',frameNumber(target));
 putText('#receiveFps',frameNumber(f?.received));
 const instant=!ws&&f?.decoded==null&&Number.isFinite(t.fps);
 putText('#decodeLabel',instant?'实时解码':'解码');
 putText('#decodeFps',frameNumber(instant?t.fps:f?.decoded));
 putText('#renderFps',frameNumber(ws?t.fps:f?.rendered));
 putText('#renderLabel',ws||f?.estimated?'播放估算':'渲染');
 putText('#flowHint',ws?'WebSocket 仅提供视频元素的播放估算。':frameHint(f,target));
 putText('#actualSize',t.width&&t.height?dimensionText(t.width,t.height):'尺寸未报告');
 putText('#actualProtocol',t.mode||'—');
 putText('#delay',msText(t.rtt));
 putText('#requestSize',dimensionText(req?.[0],req?.[1]));
 putText('#requestRate',cfg?.bitrate?Number((cfg.bitrate/1000).toFixed(3))+' Mbps':'—');
 putText('#measuredRate',Number.isFinite(t.rate)?t.rate.toFixed(2)+' Mbps':'—');
 putText('#nowLabel',ws?'实时播放估算':'实时解码帧率');
 putText('#actual',Number.isFinite(t.fps)?frameNumber(t.fps)+' FPS':'—');
 putText('#loss',Number.isFinite(t.loss)?String(t.loss):'—');
 putText('#decode',ms1(t.cost));
 putText('#dropFrames',Number.isFinite(t.dropped)&&t.dropped>=0?t.dropped+' 帧':'—');
}

// panel.js
const panels={
 keys:{icon:'pad',name:'按键',title:'虚拟按键',render:keyPage},
 display:{icon:'screen',name:'显示',title:'画面显示',render:displayPage},
 video:{icon:'sliders',name:'画质',title:'串流画质',render:videoPage},
 sound:{icon:'sound',name:'声音',title:'手机声音',render:soundPage},
 perf:{icon:'chip',name:'性能',title:'解码与性能',render:perfPanel},
 stats:{icon:'pulse',name:'状态',title:'串流状态',render:statusPage}
};
function panel(next=tab,keep=false){
 if(!Object.hasOwn(panels,next))return;
 if(!shown()){
  video=videoStored();proportion=matchShape(video);release();
  if(side.classList.contains('sidebar-show'))document.querySelector('#sidebar-button')?.click();
  try{if(window.app?.getScreenKeyboard?.()?.isVisible?.())window.app.getScreenKeyboard().setVisible(false)}catch(_){}
 }
 const scroll=keep?$('.scroll')?.scrollTop:0;
 tab=next;pop='panel';
 const active=panels[tab];
 overlay.innerHTML='<div class="shade" data-do="close"></div><section class="panel" role="dialog" aria-label="串流调节"><nav>'+
 Object.entries(panels).map(([key,p])=>btn(key,icon(p.icon)+'<span>'+p.name+'</span>',key===tab?'sel':'')).join('')+
 '</nav><div class="right"><header><strong>'+active.title+'</strong>'+ib('close','close','关闭调节面板')+'</header>'+
 '<div class="scroll">'+active.render()+'</div>'+
 (tab==='video'?'<footer><div class="hint">'+esc(currentQuality())+'</div><div class="line">'+btn('save-video','仅保存','plain')+btn('reconnect','应用并重连','accent')+'</div></footer>':'')+
 '</div></section>';
 overlay.hidden=false;
 all('input[type=range]').forEach(fillRange);
 if(tab==='video')videoValues();
 updatePhone();
 if(scroll)$('.scroll').scrollTop=scroll;
 sync();
}
function closePanel(){
 if(busy)return;
 if(editing&&draft?.i>=0&&current()[draft.i]&&field.children[draft.i])place(field.children[draft.i],current()[draft.i]);
 overlay.hidden=true;overlay.innerHTML='';pop='';draft=null;
 sync();
}

// editor.js
function setLayer(i){
 prefs.layers[prefs.profile]=i;
 persist();paint();
 if(shown())panel('keys',true);
 else tell(profiles[prefs.profile]+' · 图层 '+(i+1));
}
function openEditor(){
 closePanel();release();
 editing={rows:copy(prefs.layouts[prefs.profile]),l:layer(),undo:[],redo:[],bottom:false};
 work.hidden=false;work.className='';work.innerHTML='';
 tools();paint();
}
function snapshot(){return copy({l:editing.l,rows:editing.rows})}
function checkpoint(){
 editing.undo.push(snapshot());
 if(editing.undo.length>40)editing.undo.shift();
 editing.redo.length=0;
}
function historyStep(redo){
 const list=redo?editing.redo:editing.undo;
 if(!list.length)return;
 (redo?editing.undo:editing.redo).push(snapshot());
 Object.assign(editing,list.pop());tools();paint();
}
function tools(){
 work.classList.toggle('bottom',editing.bottom);
 work.innerHTML='<div class="toolbar">'+ib('cancel-edit','close','取消编辑')+
 select('edit-layer',[0,1,2].map(i=>[i,'图层 '+(i+1)]),editing.l,'编辑图层')+
 btn('add',icon('plus')+'<span>添加</span>','add','aria-label="添加控件"')+
 ib('undo','undo','撤销',!editing.undo.length)+ib('redo','redo','重做',!editing.redo.length)+ib('dock','dock','移动工具栏')+ib('reset','reset','重置当前图层')+btn('commit','完成','accent')+'</div>'+
 '<div class="guide">'+(current().length?'拖动调整位置　轻点修改按键和大小':'点「＋」添加控件')+'</div>';
}
function exitEdit(save){
 let ok=false;
 if(save){
  prefs.layouts[prefs.profile]=editing.rows;prefs.layers[prefs.profile]=editing.l;
  prefs.enabled=!!current().length;ok=persist();
 }
 editing=null;work.hidden=true;work.innerHTML='';closePanel();paint();
 if(!save)panel('keys');
 else if(ok)tell(prefs.enabled?'布局已保存 · 图层 '+(layer()+1):'当前图层为空，已隐藏按键');
}
function popup(title,body,footer='',kind=''){
 pop=kind;
 overlay.innerHTML='<div class="shade darker" data-do="close"></div><section class="popup '+kind+'" role="dialog" aria-label="'+title+'"><header><strong>'+title+'</strong>'+ib('close','close','关闭')+'</header><div class="scroll">'+body+'</div>'+(footer?'<footer class="line">'+footer+'</footer>':'')+'</section>';
 overlay.hidden=false;sync();
 all('input[type=range]').forEach(fillRange);
}
function addMenu(){
 if(current().length>=36){tell('一个图层最多 36 个控件');return}
 popup('添加控件','<div class="tiles">'+Object.entries(types).map(([type,name])=>
  btn('new-'+type,'<span class="preview '+type+'">'+content(control(type,.5,.5,type==='group'?['KeyA','KeyB','KeyC']:['KeyA']))+'</span><b>'+name+'</b>','tile')).join('')+'</div>','','adding');
}
function property(i,type){
 if(type){
  const empty=control(type,.5,.5,type==='group'?['Digit1','Digit2','Digit3']:type==='key'?['KeyA']:[],type==='dpad'?'arrows':'wasd');
  draft={i:-1,c:empty};
 }else draft={i,c:copy(current()[i])};
 drawProps();
}
function drawProps(){
 const {i,c}=draft, adding=i===-1;
 let body='';
 if(c.type==='key'||c.type==='group'){
  body+='<div class="prop-row"><b>映射按键</b>'+(c.type==='group'?select('count',[2,3,4,5,6].map(i=>[i,i+' 个']),c.binds.length,'按键数量'):'')+'</div>'+
  '<div class="bindings">'+c.binds.map((b,j)=>keySelect(j,b)).join('')+'</div>';
  if(c.type==='key')body+='<label class="row"><span>外形</span>'+select('shape',[['round','圆形'],['rect','长方形'],['square','方形']],c.shape,'按键外形')+'</label>';
 }else if(c.type!=='pad')body+='<label class="row"><span>控制方式</span>'+select('mode',modes,c.mode,'控制方式')+'</label>';
 else body+='<p class="help">滑动控制鼠标，轻点发送左键。按住约半秒再松开发送右键。</p>';
 body+=meter('scale','控件大小',55,200,c.scale);
 popup((adding?'添加':'编辑')+types[c.type],body,
  (adding?btn('add','返回','plain'):btn('delete',icon('del')+'删除','danger'))+
  btn('set-control',adding?'添加到图层':'确定','accent'),'property');
}
function addPosition(c){
 // Prefer an unoccupied location near the centre.
 const places=[[.5,.5],[.57,.36],[.39,.59],[.64,.58],[.5,.24],[.59,.77],[.33,.3],[.42,.73],[.68,.21],[.27,.5],[.82,.37]];
 const p=places.find(pt=>current().every(x=>Math.hypot((pt[0]-x.x)*innerWidth,(pt[1]-x.y)*innerHeight)>72))||places[current().length%places.length];
 c.x=p[0];c.y=p[1];
}
function commitCtrl(remove){
 if(!draft)return;checkpoint();
 const {i,c}=draft;
 if(remove&&i>=0)current().splice(i,1);
 else if(i>=0)current()[i]=c;
 else{addPosition(c);current().push(c)}
 closePanel();tools();paint();
}

// actions.js
function back(){
 if(busy)return true;
 if(shown()){closePanel();return true}
 if(editing){cancelEdit();return true}
 return false;
}
function cancelEdit(){
 if(editing.undo.length===0){exitEdit(false);return}
 popup('放弃本次编辑？','<p class="help">退出后会保留上一次保存的布局。</p>',btn('close','继续编辑','plain')+btn('discard','放弃修改','danger'),'sure');
}
function toggle(){
 if(busy)return true;
 if(shown()||editing){back();return true}
 panel();return true;
}
box.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');if(!el||el.disabled||busy)return;
 const a=el.dataset.do;
 if(a==='unmute'){restoreSound(true);return}
 if(a==='toggle'){if(clock()>dockSkip)toggle();return}
 if(a==='next'){
  for(let n=1;n<=3;n++){const i=(layer()+n)%3;if(prefs.layouts[prefs.profile][i].length){setLayer(i);break}}
  return;
 }
 if(a==='close'){closePanel();return}
 if(!editing){
  if(Object.hasOwn(panels,a)){panel(a);return}
  if(a==='bt-settings'){if(e.isTrusted&&haptic)uiMessage('bluetooth');else tell('请在手机设置中打开蓝牙');return}
  if(a==='mark-noise'){markNoise();return}
  if(a==='lean-video'){compatVideo();return}
  if(a.startsWith('snd-')&&modeChoices.some(x=>x[0]===a.slice(4))){
   if(prefs.soundMode===a.slice(4))return;
   prefs.soundMode=a.slice(4);rememberTiming();steerSound(null,true);attachSound(true);panel('sound',true);return;
  }
  if(a.startsWith('layer')){setLayer(+a.slice(-1));return}
  if(a.startsWith('aspect-')){
   Object.assign(view(),viewDefault(),{mode:a.slice(7)});persist();fitFrame();panel('display',true);return;
  }
  if(a==='restore-display'){Object.assign(view(),viewDefault());persist();fitFrame();panel('display',true);return}
  if(a==='edit'){openEditor();return}
  if(a==='shape-one'||a==='shape-pc'){
   const shape=a.slice(6);
   if(proportion!==shape){
    const i=sets.findIndex(o=>matchesSet(video,o));
    proportion=shape;
    if(i>=0)useSet(i);
    else {
     const h=({custom:+video.h,'720p':720,'1080p':1080,'1440p':1440,'4k':2160})[video.videoSize]||1080;
     const row=sets.find(o=>o.one[1]===h||o.pc[1]===h)||sets[1];
     const [w,y,mb,pc]=row[shape];
     Object.assign(video,{videoSize:pc||'custom',w,h:y});
     panel('video');
    }
   }
   return;
  }
  if(a==='phone'){
   const wide=Math.max(screen.width,screen.height),narrow=Math.min(screen.width,screen.height);
   const ratio=hardware.op?2.2:wide/Math.max(1,narrow);
   video.h=+video.h>=240&&+video.h<=4320&&video.h%2===0?+video.h:1080;
   video.w=clamp(2*Math.round(video.h*.5*ratio),320,7680);
   $('#w').value=video.w;$('#h').value=video.h;
   $('#w').removeAttribute('aria-invalid');$('#h').removeAttribute('aria-invalid');proportion=matchShape(video);panel('video',true);return;
  }
  if(a==='free'){release();tell('已松开全部虚拟按键');return}
  if(a==='save-video'||a==='reconnect'){saveVideo(a==='reconnect');return}
  if(a.startsWith('fps')){video.fps=Number(a.slice(3));$('#fps').value=video.fps;$('#fps').removeAttribute('aria-invalid');videoValues()}
  if(a.startsWith('recipe'))useSet(Number(a.slice(-1)));
  return;
 }
 if(a==='cancel-edit')cancelEdit();
 if(a==='discard')exitEdit(false);
 if(a==='commit')exitEdit(true);
 if(a==='dock'){editing.bottom=!editing.bottom;tools()}
 if(a==='add')addMenu();
 if(a==='undo'||a==='redo')historyStep(a==='redo');
 if(a==='reset')popup('重置当前图层？','<p class="help">只恢复当前图层的初始布局，可用撤销恢复这次修改。</p>',btn('close','取消','plain')+btn('do-reset','重置','danger'),'sure');
 if(a==='do-reset'){
  checkpoint();editing.rows[editing.l]=initial(prefs.profile,editing.l);closePanel();tools();paint();
 }
 if(a.startsWith('new-'))property(-1,a.slice(4));
 if(a==='delete'||a==='set-control')commitCtrl(a==='delete');
});
function changed(el){
 const id=el.id;
 if(!id||busy)return;
 const val=el.value;
 el.removeAttribute('aria-invalid');
 if(el.type==='range'){fillRange(el);const out=$('#'+id+'-val');if(out)out.textContent=val+'%'}
 if(id==='edit-layer'&&editing){editing.l=Number(val);tools();paint();return}
 if(pop==='property'&&draft){
  const c=draft.c;
  if(id==='count'){
   c.binds=c.binds.slice(0,Number(val));while(c.binds.length<Number(val))c.binds.push('Digit'+(c.binds.length+1));drawProps();
  }else if(id.startsWith('key')&&keys.has(val))c.binds[Number(id.slice(3))]=val;
  else if(id==='shape'||id==='mode')c[id]=val;
  else if(id==='scale'){c.scale=Number(val);if(draft.i>=0)place(field.children[draft.i],c)}
  return;
 }
 if(id==='profile'){prefs.profile=Number(val);persist();paint();panel('keys',true);return}
 if(id==='headroom'){prefs.headroom=el.checked;rememberTiming();level();paintSound();return}
 if(id==='lean'){
  prefs.lean=el.checked;persist();box.classList.toggle('lean',prefs.lean);
  optimizeInput();paceKeys();nativeDemand();paintPerf();return;
 }
 if(id==='refresh'){prefs.refresh=val;persist();syncPanelRate();return}
 if(id==='autoWide'){prefs.autoWide=el.checked;persist();if(el.checked)tell('关闭面板后，横屏连接会自动全屏');return}
 if(id==='guard'){prefs.guard=Number(val);$('#guard-val').textContent=val;layoutControls();return}
 if(['zoom','x','y'].includes(id)){
  view()[id]=Number(val);$('#pos').hidden=view().zoom===100&&fitMode()!=='cover';fitFrame();return;
 }
 if(id==='latency'){prefs.latency=el.checked;persist();drawHUD();pollLive();return}
 if(id==='volume'){prefs.volume=Number(val);level();paintSound();return}
 if(id==='metrics'){
  const stats=stream()?.getStats?.();
  if(stats){if(stats.isEnabled()!==el.checked)stats.toggle();showMetrics()}
  else{el.checked=false;tell('连接成功后可以查看统计')}
  return;
 }
 if(['opacity','sensitivity','enabled','buzz'].includes(id)){
  prefs[id]=el.type==='checkbox'?el.checked:Number(val);
  if((id==='enabled'||id==='buzz')&&el.checked)buzz();
  if(id==='enabled'&&el.checked&&!current().length)tell('当前图层为空，请编辑布局添加控件');
  sync();return;
 }
 if(tab!=='video'||!video||!shown())return;
 if(id==='rate'){
  video.bitrate=clamp(Math.round(Number(val)/100)*100,Math.min(500,maxRate()),maxRate());
  $('#bitrate').value=video.bitrate;$('#bitrate').removeAttribute('aria-invalid');
 }else if(Object.hasOwn(video,id))video[id]=el.type==='checkbox'?el.checked:val;
 if(id==='videoSize'||id==='w'||id==='h'){
  const next=matchShape(video);
  if(next!==proportion){
   proportion=next;
   const holder=$('.recipes').parentElement;
   const tmp=document.createElement('div');tmp.innerHTML=presets();
   for(const sel of ['.op-title','.recipes','.recipe-note'])holder.querySelector(sel).replaceWith(tmp.querySelector(sel));
  }
 }
 videoValues();
}
box.addEventListener('input',e=>{if(e.target.type==='range'||e.target.type==='number')changed(e.target)});
box.addEventListener('change',e=>{
 if(e.target.type!=='range'&&e.target.type!=='number')changed(e.target);
 if(['opacity','sensitivity','enabled','buzz','volume','zoom','x','y','guard'].includes(e.target.id))persist();
});

// lifecycle.js
for(const type of ['blur','pagehide','orientationchange'])window.addEventListener(type,release);
let liveTimer=null;
function startSampling(){
 if(liveTimer!=null||document.hidden||busy)return;
 liveTimer=setInterval(pollLive,1000);
 pollLive();
}
function stopSampling(){
 clearInterval(liveTimer);liveTimer=null;
 release();detachSound(false);
 prevAudio=prevVideo=prevPlayback=null;flowMeter.clear();
 lastRead=-1e4;syncPanelRate();nativeDemand();
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopSampling();return}
 sync();restoreSound(false);startSampling();
});
window.addEventListener('pagehide',stopSampling);
window.addEventListener('pageshow',startSampling);
window.addEventListener('resize',()=>{
 release();layoutControls();fitFrame();syncPanelRate();
 if(lastOrientation!==orientation()){
  lastOrientation=orientation();
  if(shown()&&tab==='display'&&pop==='panel')panel('display');
 }
});
const observe=new MutationObserver(sync);
observe.observe(dialog,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
observe.observe(side,{attributes:true,attributeFilter:['class']});
function watchKeyboard(){
 const kb=document.querySelector('.stream-keyboard-native button');
 if(kb)observe.observe(kb,{attributes:true,attributeFilter:['class']});
}
const mount=new MutationObserver(()=>{if(document.querySelector('.video-stats')){watchKeyboard();sync();mount.disconnect()}});
if(!document.querySelector('.video-stats'))mount.observe(document.querySelector('#root'),{childList:true,subtree:true});
else watchKeyboard();
// Keep Moonlight's sidebar and keyboard usable over the controls.
const nativeStyle=document.createElement('style');
nativeStyle.textContent='#sidebar-root{z-index:51!important} #sidebar-root:not(.sidebar-show) #sidebar-parent{visibility:hidden!important;pointer-events:none!important} .stream-keyboard-native button{z-index:60!important}';
document.head.appendChild(nativeStyle);
window.__gameDeck32=Object.freeze({toggle,back,release,full:setFull,device});
layoutControls();
paint();
startSampling();
return true;
})
