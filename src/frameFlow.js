// Compute comparable rates over one contiguous interval. Each point comes from
// the same 1 Hz poll. No per-frame callback, rendered pixel readback or frame copy.
function playbackPoint(el) {
 if(!el?.getVideoPlaybackQuality)return null;
 try{
  const {totalVideoFrames:total,droppedVideoFrames:dropped}=el.getVideoPlaybackQuality();
  if(Number.isSafeInteger(total)&&Number.isSafeInteger(dropped)&&total>=dropped&&dropped>=0){
   return {el,source:el.srcObject||el.currentSrc,total,dropped,time:clock()};
  }
 }catch(_){}
 return null;
}
function playbackRate(a,b) {
 if(!a||!b||a.el!==b.el||a.source!==b.source||b.time-a.time<350||b.total===0)return null;
 const total=b.total-a.total,drop=b.dropped-a.dropped;
 return total>=drop&&drop>=0?1000*(total-drop)/(b.time-a.time):null;
}
function frameMeter(){
 const points=[];
 const counters=['framesReceived','framesDecoded','framesRendered'];
 const identity=['id','ssrc','codecId','frameWidth','frameHeight'];
 function clear(){points.length=0}
 function push(v,playback){
  if(!v||!Number.isFinite(v.timestamp)){clear();return null}
  const last=points.at(-1)?.v;
  if(last&&(v.timestamp<=last.timestamp||v.timestamp-last.timestamp>2750||
    identity.some(k=>v[k]!==last[k])||counters.some(k=>v[k]<last[k])))clear();
  // Retain only numeric counters and stream identity, never an entire RTC report.
  const copy={timestamp:v.timestamp};
  for(const key of identity)copy[key]=v[key];
  for(const key of counters)copy[key]=v[key];
  points.push({v:copy,playback});
  while(points.length>14||v.timestamp-points[0].v.timestamp>10500)points.shift();
  const first=points[0],ms=v.timestamp-first.v.timestamp;
  if(ms<350)return null;
  const rate=k=>{
   const n=diff(v,first.v,k);
   return n==null?null:n*1000/ms;
  };
  const decoded=rate('framesDecoded'),received=rate('framesReceived');
  // Some engines supply a zero placeholder. Only treat zero renders as observed
  // after this track has actually produced a count.
  const rendered=v.framesRendered>0?rate('framesRendered'):null;
  const estimate=rendered==null?playbackRate(first.playback,playback):null;
  return {ms,received:v.framesReceived===0&&v.framesDecoded>0?null:received,
   decoded,rendered:rendered??estimate,estimated:estimate!=null};
 }
 return {clear,push};
}
const flowMeter=frameMeter();
function frameHint(flow,target){
 if(!flow||flow.ms<3500)return '让电脑画面连续移动 10 秒，再比较各项帧率。';
 const {received:rx,decoded:dec,rendered:out,estimated}=flow;
 const behind=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b-a>Math.max(4,b*.15);
 if(behind(dec,rx))return '解码帧率低于接收帧率。请对照缓冲、丢帧和解码耗时。';
 if(behind(out,dec))return estimated?'播放估算低于解码帧率。请检查视频播放是否有卡顿。':'渲染帧率低于解码帧率。请检查播放路径和系统热状态。';
 if(rx==null||dec==null)return '缺少接收或解码计数，暂时无法定位。横线代表没有可用数据。';
 if(rx===0&&dec===0)return '这段时间没有收到完整视频帧，请检查串流是否暂停。';
 if(behind(rx,target))return '接收帧率已低于目标。动态画面也低时查电脑和网络。';
 if(!Number.isFinite(target)||target<=0)return '未取得本次请求的目标帧率。';
 if(out==null)return '接收与解码接近目标，内核未提供渲染数据。';
 return '各环节帧率接近目标。静止桌面可能会减少送帧。';
}
