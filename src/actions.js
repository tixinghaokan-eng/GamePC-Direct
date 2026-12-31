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
