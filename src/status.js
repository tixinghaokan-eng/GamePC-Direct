function statusPage(){
 const on=!!stream()?.getStats?.()?.isEnabled?.();
 const stage=(name,id)=>'<div><span>'+name+'</span><b id="'+id+'">—</b></div>';
 return '<div class="card flowCard">'+
  '<div class="line spread"><b id="flowWindow">串流帧率 · FPS</b><small class="chip" id="handsetHz">—</small></div>'+
  '<div class="flowSteps">'+stage('目标','targetFps')+stage('接收','receiveFps')+stage('<span id="decodeLabel">解码</span>','decodeFps')+
  stage('<span id="renderLabel">渲染</span>','renderFps')+'</div>'+
  '<p class="help" id="flowHint"></p>'+
  '<div class="line spread flowBottom"><span id="actualProtocol">—</span><b id="actualSize">—</b><b id="delay">—</b></div></div>'+
  '<div class="card diag decoderCard">'+
   '<div class="row"><b>解码判断</b><small id="quickCodec"></small><strong id="quickCode">等待数据</strong></div>'+
   '<p class="help" id="quickReason"></p>'+readout('解码器名称','quickImpl')+readout('高能效标记','quickPower')+
   readout('平均每帧解码','decode')+readout('本次采样丢帧','dropFrames')+'</div>'+
  '<div class="card diag">'+
   readout('请求分辨率','requestSize')+readout('本次请求码率','requestRate')+readout('收到的视频码率','measuredRate')+
   '<div class="row"><span id="nowLabel">实时解码帧率</span><strong id="actual">—</strong></div>'+
   readout('累计视频丢包','loss')+'<div class="row"><span id="handset">手机显示</span><strong id="handsetMode">—</strong></div></div>'+
  '<div class="card">'+sw('latency','常驻显示延迟和帧率',prefs.latency)+sw('metrics','显示串流统计',on)+'</div>'+
  '<p class="help">顶部显示收到的视频尺寸和网络往返时间。接收指完整视频帧，渲染取自 WebRTC。标为「播放估算」时按视频元素的总帧数扣除丢帧。手机刷新率单独以 Hz 表示。横线代表数据不可用。</p>'+
  '<div class="card">'+btn('free','松开全部虚拟按键','edit')+'</div>';
}
const dimensionText=(w,h)=>w>0&&h>0?w+' × '+h:'—';
const frameNumber=n=>Number.isFinite(n)&&n>=0?String(Math.round(n)):'—';
function showMetrics(){
 if(!$('#actual'))return;
 const t=dataRecent(),s=stream(),cfg=s?.settings,req=s?.getStreamerSize?.();
 const target=Number(cfg?.fps),f=t.flow,ws=t.mode==='WebSocket';
 putText('#flowWindow',f?'近 '+Math.max(1,Math.round(f.ms/1000))+' 秒平均 · FPS':'串流帧率 · FPS');
 putText('#targetFps',frameNumber(target));
 putText('#receiveFps',frameNumber(f?.received));
 const instant=!ws&&f?.decoded==null&&Number.isFinite(t.fps);
 putText('#decodeLabel',instant?'实时解码':'解码');
 putText('#decodeFps',frameNumber(instant?t.fps:f?.decoded));
 putText('#renderFps',frameNumber(ws?t.fps:f?.rendered));
 putText('#renderLabel',ws||f?.estimated?'播放估算':'渲染');
 putText('#flowHint',ws?'WebSocket 仅提供视频元素的播放估算。':frameHint(f,target));
 putText('#actualSize',t.width&&t.height?dimensionText(t.width,t.height):'尺寸未报告');
 putText('#actualProtocol',t.mode||'—');
 putText('#delay',msText(t.rtt));
 putText('#requestSize',dimensionText(req?.[0],req?.[1]));
 putText('#requestRate',cfg?.bitrate?Number((cfg.bitrate/1000).toFixed(3))+' Mbps':'—');
 putText('#measuredRate',Number.isFinite(t.rate)?t.rate.toFixed(2)+' Mbps':'—');
 putText('#nowLabel',ws?'实时播放估算':'实时解码帧率');
 putText('#actual',Number.isFinite(t.fps)?frameNumber(t.fps)+' FPS':'—');
 putText('#loss',Number.isFinite(t.loss)?String(t.loss):'—');
 putText('#decode',ms1(t.cost));
 putText('#dropFrames',Number.isFinite(t.dropped)&&t.dropped>=0?t.dropped+' 帧':'—');
}
