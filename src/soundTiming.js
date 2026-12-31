// Receiver-level timing. Avoid copying decoded samples or adding a second audio output.
const positive = n => Number.isFinite(n)&&n>=0?n:null;
function diff(c,p,k){
 if(!c||!p||p.id!==c.id||(p.ssrc!=null&&p.ssrc!==c.ssrc))return null;
 if(!Number.isFinite(c[k])||!Number.isFinite(p[k]))return null;
 return positive(c[k]-p[k]);
}
function meanMs(cur,prev){
 const n=diff(cur,prev,'jitterBufferEmittedCount'),t=diff(cur,prev,'jitterBufferDelay');
 return n>0&&t!=null?t*1000/n:null;
}
function audioReport(s,p){
 const total=diff(s,p,'totalSamplesReceived'),concealed=diff(s,p,'concealedSamples');
 return {jitter:positive(s?.jitter*1000),buffer:meanMs(s,p),lost:diff(s,p,'packetsLost'),packets:diff(s,p,'packetsReceived'),
   synth:total>0&&concealed!=null&&concealed<=total?100*concealed/total:null,
   events:diff(s,p,'concealmentEvents'),dropped:diff(s,p,'packetsDiscarded')};
}
let audioPeer=null,audioReceiver=null,wantedBuffer=30,appliedBuffer=null,lastAdjust=0,clean=0,noisy=0;
let audioAttach=null,wsGap=0,wsTrim=0,wsMode='',wsDetach=null;
const floorSound=()=>routeKey()==='le'?18:30;
const targetSound=()=>prefs.soundMode==='original'?0:prefs.soundMode==='steady'?75:wantedBuffer;
function changeBuffer(r,value){
 // Moonlight assigns jitterBufferTarget even on engines where it is an expando.
 const supported=key=>window.RTCRtpReceiver&&r instanceof RTCRtpReceiver?
   key in RTCRtpReceiver.prototype:key in r;
 let ok=false;
 if(supported('jitterBufferTarget')){
  try{r.jitterBufferTarget=value;ok=Math.abs(r.jitterBufferTarget-value)<1}catch(_){}
 }
 if(supported('playoutDelayHint')){
  try{r.playoutDelayHint=value/1000;ok=ok||Math.abs(r.playoutDelayHint*1000-value)<1}catch(_){}
 }
 return ok;
}
function steerSound(t,force=false){
 const peer=getTransport()?.peer;
 let rec=null;
 try{rec=peer?.getReceivers?.().find(r=>r.track?.kind==='audio'&&r.track.readyState!=='ended')||null}catch(_){}
 if(peer!==audioPeer||rec!==audioReceiver||force){
  audioReceiver=rec;audioPeer=peer;wantedBuffer=floorSound();clean=0;noisy=0;appliedBuffer=null;lastAdjust=0;
 }
 if(!rec)return;
 if(t&&prefs.soundMode==='auto'){
  const rough=t.synth>=.35||t.lost>0||t.dropped>0||t.jitter>=24;
  const quiet=t.packets>0&&t.jitter!=null&&t.jitter<12&&!(t.synth>.02||t.lost>0||t.dropped>0);
  noisy=rough?noisy+1:0;clean=quiet?clean+1:0;
  if((t.synth>=1.5||t.lost>=3||noisy>=2)&&clock()-lastAdjust>2200){
   wantedBuffer=Math.min(80,wantedBuffer+15);lastAdjust=clock();clean=noisy=0;
  }else if(clean>=20&&wantedBuffer>floorSound()){
   wantedBuffer=Math.max(floorSound(),wantedBuffer-5);lastAdjust=clock();clean=0;
  }
 }
 const n=targetSound();
 // ontrack in the viewer may have reset the value after getReceivers first returned.
 if(appliedBuffer===n&&n>0&&rec.jitterBufferTarget===0&&clock()-lastAdjust>1800){
  lastAdjust=clock();appliedBuffer=null;
 }
 if(n!==appliedBuffer&&(appliedBuffer!==-1||force))appliedBuffer=changeBuffer(rec,n)?n:-1;
}
