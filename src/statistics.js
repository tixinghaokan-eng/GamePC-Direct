// Read live statistics from the running stream. No additional endpoint or polling of web pages.
const hud=document.createElement('div');hud.id='hud';hud.hidden=true;
hud.innerHTML=icon('pulse')+'<span id="msLabel">延迟</span><b id="ms">—</b><span id="fpsLabel"></span>';
box.appendChild(hud);
const cue=document.createElement('button');cue.id='cue';cue.type='button';cue.hidden=true;cue.dataset.do='unmute';
cue.innerHTML=icon('sound')+'轻点开启声音';box.appendChild(cue);
let reading=false,latest={},sampleSource=null,prevAudio=null,prevVideo=null,prevPlayback=null,lastRead=0;
function measureRtc(report){
 const a=Array.from(report.values());
 const selected=a.find(i=>i.type==='transport'&&i.selectedCandidatePairId)?.selectedCandidatePairId;
 const pair=selected?report.get(selected):a.find(i=>i.type==='candidate-pair'&&i.state==='succeeded'&&(i.selected||i.nominated));
 const vs=a.filter(i=>i.type==='inbound-rtp'&&(i.kind||i.mediaType)==='video'&&!/\/(rtx|red|ulpfec|flexfec)/i.test(report.get(i.codecId)?.mimeType||''));
 const v=vs.find(i=>i.frameWidth>0)||vs[0];
 const sound=a.find(i=>i.type==='inbound-rtp'&&(i.kind||i.mediaType)==='audio');
 const rt=pair?.currentRoundTripTime;
 let fps=v?.framesPerSecond;
 if(v&&!Number.isFinite(fps)&&prevVideo&&prevVideo.id===v.id&&prevVideo.ssrc===v.ssrc&&v.timestamp>prevVideo.timestamp&&v.framesDecoded>=prevVideo.framesDecoded){
  fps=1000*(v.framesDecoded-prevVideo.framesDecoded)/(v.timestamp-prevVideo.timestamp);
 }
 const p=prevAudio?.ssrc===sound?.ssrc?prevAudio:null;
 const gotSound=sound&&p&&p.id===sound.id?(Number.isFinite(sound.packetsReceived)&&sound.packetsReceived===p.packetsReceived?'noData':
  sound.totalAudioEnergy>p.totalAudioEnergy||sound.audioLevel>0?'energy':
  Number.isFinite(sound.totalAudioEnergy)&&sound.totalAudioEnergy===p.totalAudioEnergy?'silent':null):null;
 const prev=v&&prevVideo?.id===v.id&&prevVideo?.ssrc===v.ssrc?prevVideo:null;
 const decoded=diff(v,prev,'framesDecoded'),decodeTime=diff(v,prev,'totalDecodeTime');
 const cost=decoded>0&&decodeTime!=null?1000*decodeTime/decoded:null;
 const dropped=diff(v,prev,'framesDropped');
 const raw=v?.codecId?report.get(v.codecId):null;
 const lost=diff(v,prev,'packetsLost'),packets=diff(v,prev,'packetsReceived'),bytes=diff(v,prev,'bytesReceived'),elapsed=prev&&v?v.timestamp-prev.timestamp:0;
 const flow=flowMeter.push(v,playbackPoint(videoNode));
 const extra={flow,a:audioReport(sound,p),audioCodec:audioCoding(sound,p,report),codec:raw?.mimeType,decoder:v?.decoderImplementation,efficient:v?.powerEfficientDecoder,width:v?.frameWidth,height:v?.frameHeight,
   vbuf:meanMs(v,prev),vj:positive(v?.jitter*1000),lossRate:lost!=null&&packets!=null&&lost+packets>0?100*lost/(packets+lost):null,
   rate:bytes!=null&&elapsed>0?bytes*8/elapsed/1000:null};
 prevVideo=v;prevAudio=sound;
 return {...extra,mode:'WebRTC',rtt:Number.isFinite(rt)&&rt>=0?rt*1000:null,fps,loss:v?.packetsLost,gotSound,rx:sound?.packetsReceived,cost,dropped};
}
function getTransport(){return stream()?.transport || stream()?.getStats?.()?.transport}
function videoFPS(){
 const p=prevPlayback;
 prevPlayback=playbackPoint(videoNode);
 return playbackRate(p,prevPlayback);
}
function msText(n){return !Number.isFinite(n)||n<0?'—':(n<1?'<1':Math.round(n))+' ms'}
function drawHUD(){
 const valid=clock()-lastRead<3600&&sampleSource===getTransport();
 hud.hidden=!(prefs.latency&&!editing&&input()?.connected!==false&&!!stream()&&dialog.classList.contains('modal-disabled'));
 hud.classList.toggle('offset',!!stream()?.getStats?.()?.isEnabled?.());
 const n=valid?latest.rtt:null;
 putText('#ms',msText(n));
 const grade=!Number.isFinite(n)?'pending':n>120?'red':n>70?'amber':'normal';
 if(hud.dataset.grade!==grade)hud.dataset.grade=grade;
 const fps=valid?latest.fps:null;
 putText('#fpsLabel',Number.isFinite(fps)?' · '+Math.round(fps)+' FPS':'');
 showMetrics();paintPerf();
}
async function pollLive(){
 syncPanelRate();
 if(document.hidden||busy)return;
 const tr=getTransport(),now=clock();
 if(now-lastRead>3600||input()?.connected===false){
  prevAudio=prevVideo=prevPlayback=null;flowMeter.clear();latest={};
 }
 if(sampleSource!==tr){
  samples.length=0;lastMark='';flowMeter.clear();detachSound(false);
  sampleSource=tr;prevAudio=null;prevVideo=null;prevPlayback=null;latest={};lastRead=0;
 }
 nativeDemand();optimizeInput();paceKeys();
 steerSound(null);attachSound();
 fitFrame();watchSound();
 if(!tr||reading||!(prefs.latency||tr.peer&&prefs.soundMode==='auto'||shown()&&['stats','sound','perf'].includes(tab))||input()?.connected===false){
  drawHUD();return;
 }
 reading=true;
 let timeout;
 try{
  const timer=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('no data')),2450)});
  let next;
  if(tr.peer?.getStats){
   if(['closed','failed','disconnected'].includes(tr.peer.connectionState))throw Error('disconnected');
   const report=await Promise.race([tr.peer.getStats(),timer]);
   if(getTransport()!==tr||busy||document.hidden||input()?.connected===false)return;
   next=measureRtc(report);
  }else if(tr.implementationName==='web_socket'&&tr.getStats){
   if(tr.ws&&tr.ws.readyState!==1)throw Error('closed');
   const stats=await Promise.race([tr.getStats(),timer]);
   if(getTransport()!==tr||busy||document.hidden||input()?.connected===false)return;
   const setup=tr.connectData?.videoSetup;
   next={mode:'WebSocket',codec:stats.codec||setup?.codec,width:videoNode?.videoWidth,height:videoNode?.videoHeight,rtt:stats.relayToClientRttMs,hostRtt:stats.hostToRelayRttMs,fps:videoFPS()};
  }
  if(tr===getTransport()&&next&&!document.hidden&&!busy){
   latest=next;lastRead=clock();
   samples.push({...next,at:lastRead});
   while(samples.length>32||samples[0]?.at<lastRead-30000)samples.shift();
   if(next.mode==='WebRTC')steerSound(next.a);
  }
 }catch(_){flowMeter.clear();prevAudio=prevVideo=prevPlayback=null;latest={}}
 finally{reading=false;clearTimeout(timeout);drawHUD();paintSound()}
}
