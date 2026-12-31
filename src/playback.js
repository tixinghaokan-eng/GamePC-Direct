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
