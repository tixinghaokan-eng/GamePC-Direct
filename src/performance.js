function videoChain(){
 try{
  const s=stream();
  return String(s?.getVideoRenderer?.()?.implementationName||s?.getStats?.()?.getCurrentStats?.()?.videoPipeline||'');
 }catch(_){return ''}
}
function family(codec){
 const key=String(codec||'').toLowerCase();
 if(/h\.?264|avc/.test(key))return 'h264';
 if(/h\.?265|hevc/.test(key))return 'h265';
 if(/av1|av01/.test(key))return 'av1';
 return '';
}
function codecText(raw){
 return {h264:'H.264',h265:'H.265',av1:'AV1'}[family(raw)]||String(raw||'—').replace(/^video\//i,'').slice(0,36);
}
function decoderMatch(impl,codec){
 if(!impl||!inventory?.read)return null;
 // Only exact Android component names. "MediaCodec" and "ExternalDecoder"
 // alone are wrappers, either may be backed by different components.
 const wrapped=/^(?:ExternalDecoder|MediaCodec|AndroidVideoDecoder)\s*\(\s*([a-z0-9._-]+)\s*\)$/i.exec(impl);
 const key=(wrapped?.[1]||impl).toLowerCase();
 const media=family(codec);
 return inventory.items.find(x=>x.name.toLowerCase()===key&&(!media||media===x.codec));
}
function describeVideo(t){
 const chain=videoChain(),impl=String(t.decoder||'').slice(0,120).trim();
 const ws=t.mode==='WebSocket',open=ws&&/openh264/i.test(chain);
 const known=decoderMatch(impl,t.codec);
 const track=ws?open?'OpenH264':/video_decoder|VideoDecoderPipe/i.test(chain)?'WebCodecs':/media_source/i.test(chain)?'MSE':'WebSocket':t.mode==='WebRTC'?'WebRTC':'—';
 const kind=/canvas/i.test(chain)?'Canvas':/video_element/i.test(chain)?'Video 元素':'';
 let label='未确认',why='WebView 没有提供解码器名称，无法确认软硬解。',grade='neutral';
 if(!t.mode){
  label='等待数据';why='连接后读取视频统计。';
 }else if(open||known?.sw||/^(?:c2\.android\.|OMX\.google\.|dav1d\b|libdav1d\b|libvpx\b|OpenH264\b|FFmpegVideoDecoder\b|ffmpeg$|libaom\b)/i.test(impl)){
  label='软件解码';why='识别到软件解码器。可在「性能」预选 H.264 兼容档作对照。';grade='warn';
 }else if(known?.hw){
  label='硬件解码';why='当前组件名称与 Android 标记的硬件解码器匹配。';grade='good';
 }else if(t.efficient===true){
  label='高能效 · 可能硬解';why='WebView 报告高能效，尚未匹配到硬件组件。';grade='good';
 }else if(impl&&!/^(unknown|n\/a)$/i.test(impl)){
  if(/^(?:c2\.qti\.|OMX\.qcom\.)/i.test(impl)){
   label='高通组件';why='已识别高通组件名，尚未与系统的硬件标记匹配。';
  }else if(/^(?:ExternalDecoder|MojoVideoDecoder|MediaCodec|AndroidVideoDecoder)\b/i.test(impl)){
   why='WebView 报告了通用接口，未匹配到底层解码组件。';
  }else{
   why='这个名称未能匹配到可确认的硬件或软件组件。';
  }
 }else if(ws&&/video_decoder|VideoDecoderPipe/.test(chain)){
  let wants=false;
  try{
   for(let n=stream()?.getVideoRenderer?.(),i=0;n&&i++<10;n=n.getBase?.())if(n.config?.hardwareAcceleration==='prefer-hardware')wants=true;
  }catch(_){}
  if(wants){label='请求硬解';why='WebCodecs 已配置硬件优先，实际实现未公开。'}
 }else if(t.efficient===false){
  why='缺少组件名称。没有高能效标记也可能在用硬解。';
 }
 return {label,why,grade,impl:open?'OpenH264 / WASM':impl||'未提供',path:track+(kind?' · '+kind:'')};
}
function efficiencyText(t){
 return t.efficient===true?'是':t.efficient===false?'否':'未提供';
}
function summary(){
 const live=samples.filter(x=>clock()-x.at<30000);
 const dist=(k,f)=>{
  const a=live.map(x=>x[k]).filter(n=>Number.isFinite(n)&&n>=0).sort((a,b)=>a-b);
  return a.length>=3?a[Math.ceil(a.length*f)-1]:null;
 };
 return {decode:dist('cost',.95),rtt:dist('rtt',.95),jitter:dist('vj',.95),count:live.length};
}
function availableCodecs(){
 const eligible=[];
 try{
  const c=window.RTCRtpReceiver?.getCapabilities?.('video')?.codecs||[];
  for(const item of c){
   const id=family(item.mimeType);
   if(id&&!eligible.includes(id))eligible.push(id);
  }
 }catch(_){}
 return eligible;
}
function perfPanel(){
 return '<div class="card diag">'+
 '<div class="row"><span id="liveCodec">视频解码</span><strong id="verdict">等待数据</strong></div>'+
 '<p id="proof" class="help"></p>'+readout('解码实现','codecImpl')+readout('高能效标记','efficiency')+readout('播放路径','chain')+readout('收到的画面','recvDims')+
 readout('平均解码耗时','liveCost')+readout('目标帧间隔','budget')+'</div>'+
 '<div class="card diag">'+sw('lean','轻量调度',prefs.lean)+readout('应用主进程 CPU','appLoad')+
 readout('系统热状态','heat')+readout('系统上报刷新率','perfHz')+readout('界面硬件加速','accel')+
 '<p class="help" id="cpuNote"></p></div>'+
 '<div class="card diag"><div class="row"><b>手机硬解能力</b><small id="hwSize"></small></div>'+
 ['h264','h265','av1'].map(c=>readout(codecText(c),'hw'+c)).join('')+
 '<p class="help" id="canUse"></p>'+btn('lean-video','预选 H.264 兼容档','edit')+'</div>'+
 '<div class="card diag">'+readout('实时视频码率','realRate')+readout('视频缓冲','videoBuf')+readout('网络抖动','netJit')+readout('视频丢包率','packetLoss')+
 readout('往返延迟 P95','rtt95')+readout('解码耗时 P95','cost95')+
 '<p class="help" id="p95Info"></p></div>';
}
function paintPerf(){
 const t=dataRecent();
 if(!$('#verdict')&&!$('#quickCode'))return;
 const info=describeVideo(t);
 if($('#quickCode')){
  putText('#quickCode',info.label);
  putText('#quickReason',info.why);
  putText('#quickImpl',info.impl);
  putText('#quickPower',efficiencyText(t));
  putText('#quickCodec',codecText(t.codec));
  $('#quickCode').dataset.level=info.grade;
 }
 if(!$('#verdict'))return;
 const codec=codecText(t.codec);
 putText('#liveCodec',codec==='—'?'视频解码':codec);
 putText('#verdict',info.label);$('#verdict').dataset.level=info.grade;
 putText('#proof',info.why);
 putText('#codecImpl',info.impl);putText('#efficiency',efficiencyText(t));putText('#chain',info.path);
 putText('#recvDims',t.width&&t.height?t.width+' × '+t.height:'未报告');
 putText('#liveCost',ms1(t.cost));
 const fps=stream()?.settings?.fps,model=recordSize(),s=summary();
 putText('#budget',fps?ms1(1000/fps):'—');
 const fresh=clock()-cpuInfo.at<6200;
 putText('#appLoad',fresh&&cpuInfo.cpu>=0?cpuInfo.cpu+'%':'采样中');
 const heat=['正常','轻度','中度','严重','临界','紧急','即将关机'][cpuInfo.thermal];
 putText('#heat',fresh&&heat?(heat+(cpuInfo.limit?' · 暂缓高刷':'')):'—');
 putText('#perfHz',hardware.hz?hardware.hz+' Hz':'—');
 putText('#accel',fresh?(cpuInfo.ui?'开启':'关闭'):'—');
 putText('#cpuNote','100% 相当于占用一个核心，不含其他进程。界面加速和视频硬解分开判断。'+
  (prefs.lean?((hooks?'空闲时暂停触控和手柄轮询。':'')+(keyHook?'已减少空按键同步。':'')+(!hooks&&!keyHook?'当前输入路径沿用原版。':'')):'使用原版输入调度。'));
 putText('#hwSize',model.replace('x',' × ').replace('@',' · ') +(model?' 帧':''));
 const codecs=availableCodecs();
 for(const id of ['h264','h265','av1']){
  const list=(inventory?.items||[]).filter(c=>c.hw&&c.codec===id&&!c.sw);
  const best=list.find(c=>!c.alias&&c.fits&&c.low)||list.find(c=>!c.alias&&c.fits)||list.find(c=>c.fits)||list.find(c=>!c.alias)||list[0];
  putText('#hw'+id,(!inventory||inventory.size!==model)?'查询中':!inventory.read?'系统未报告':!best?'未列出硬解':
    best.name+' · '+(best.fits?(best.low?'支持低延迟':'规格匹配'):best.fits===false?'规格超出':'规格未知'));
 }
 putText('#canUse','以上是 Android 能力，不代表已启用。'+(codecs.length?'WebRTC 列出 '+codecs.map(codecText).join('、')+'。':'WebRTC 未列出可用编码。'));
 putText('#realRate',Number.isFinite(t.rate)?t.rate.toFixed(2)+' Mbps':'—');putText('#videoBuf',ms1(t.vbuf));putText('#netJit',ms1(t.vj));putText('#packetLoss',percent(t.lossRate));
 putText('#rtt95',ms1(s.rtt));putText('#cost95',ms1(s.decode));
 putText('#p95Info','最近 30 秒采样的第 95 百分位。解码耗时按每次采样的平均值统计。空白项表示内核未提供数据或样本不足。');
}
function compatVideo(){
 if(permissions().allow_codec_h264===false||permissions().allow_transport_webrtc===false){tell('当前账号不支持 WebRTC 与 H.264 组合');return}
 const codecs=availableCodecs();
 if(codecs.length&&!codecs.includes('h264')){tell('当前 WebRTC 未列出 H.264，请保留原设置');return}
 const wide=matchShape(video)==='one';
 Object.assign(video,{videoCodec:'h264',dataTransport:'auto',videoSize:wide?'custom':'1080p',w:wide?2376:1920,h:1080,
   fps:60,bitrate:Math.min(maxRate(),wide?11500:10000),hdr:false,direct:true,changeRenderer:true});
 proportion=wide?'one':'pc';
 panel('video');tell('已预选 H.264、60 帧和视频元素优先。重连后生效。');
}
