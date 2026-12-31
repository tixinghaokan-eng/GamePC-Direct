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
