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
