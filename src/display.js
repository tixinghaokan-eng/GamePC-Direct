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
