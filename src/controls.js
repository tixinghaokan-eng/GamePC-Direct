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
