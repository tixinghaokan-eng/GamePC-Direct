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
