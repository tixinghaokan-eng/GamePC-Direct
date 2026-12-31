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
