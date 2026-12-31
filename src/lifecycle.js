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
