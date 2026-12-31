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
