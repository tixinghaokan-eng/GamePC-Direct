// Output-specific timing and diagnostics. Never create a second playback chain.
const routeNames={unknown:'系统未报告',classic:'经典蓝牙 · A2DP',le:'LE Audio',speaker:'手机扬声器',call:'蓝牙通话 · SCO',wired:'有线或 USB',handset:'手机听筒',multi:'多个输出',other:'其他输出'};
let outputInfo={route:'unknown',enco:false,spatial:-1},routeSince=0,lastMark='';
const routeKey=()=>outputInfo.route;
const routeSettings=()=>prefs.routeSettings&&typeof prefs.routeSettings==='object'&&!Array.isArray(prefs.routeSettings)?prefs.routeSettings:{};
const isBT=()=>['classic','le'].includes(routeKey());
function setupPlayback(){
 // Avoid using the headset's voice profile in engines that expose the Audio Session API.
 try{
  const session=navigator.audioSession;
  if(session&&session.type==='auto'&&!stream()?.settings?.microphone)session.type='playback';
 }catch(_){}
}
function rememberTiming(){
 prefs.routeSettings={...routeSettings(),[routeKey()]:{mode:prefs.soundMode,headroom:prefs.headroom}};
 persist();
}
function chooseRoute(p){
 if(!Object.hasOwn(routeNames,p.route))return;
 const old=routeKey(),name=p.route;
 outputInfo={route:name,enco:p.enco===true,spatial:Number.isInteger(p.spatial)?p.spatial:-1};
 if(old!==name){
  routeSince=clock();lastMark='';
  const saved=routeSettings()[name];
  prefs.soundMode=modeChoices.some(x=>x[0]===saved?.mode)?saved.mode:'auto';
  prefs.headroom=saved?.headroom===true;
  level();steerSound(null,true);attachSound(true);
  if(shown()&&tab==='sound'&&!busy&&!editing)panel('sound',true);
 }
 if(shown()&&tab==='sound')paintSound();
}
function headsetCard(){
 return '<div class="card diag ear">'+
 '<div class="row"><b id="earName">耳机与输出</b><strong id="mediaRoute">读取中</strong></div>'+
 '<p class="help" id="earHelp"></p>'+
 readout('串流音频','streamCodec')+readout('接收音轨','streamShape')+readout('音频码率','streamBps')+
 readout('系统空间音频','spatial')+
 btn('bt-settings','系统蓝牙设置','edit')+
 '<p class="help">以上为串流和系统状态。蓝牙编码及头部跟踪以耳机设置为准。</p></div>';
}
function formatRate(rate){return Number.isFinite(rate)&&rate>0?Number((rate/1000).toFixed(2))+' kHz':''}
function audioCoding(s,p,report){
 const c=s?.codecId?report.get(s.codecId):null,dt=diff(s,p,'timestamp'),bytes=diff(s,p,'bytesReceived');
 return {name:c?.mimeType?.replace(/^audio\//i,'').slice(0,23),clock:c?.clockRate,kbps:dt>0&&bytes!=null?bytes*8/dt:null};
}
function audioShape(){
 const tr=getTransport(),a=dataRecent().audioCodec;
 let settings={};
 try{settings=audioReceiver?.track?.getSettings?.()||soundParts().track?.getSettings?.()||{}}catch(_){}
 const ws=tr?.implementationName==='web_socket';
 const setup=ws?tr.connectData?.audioSetup:null;
 const ch=settings.channelCount||setup?.channels;
 const sample=settings.sampleRate||setup?.sampleRate;
 const name=a?.name||(ws&&/opus_decoder|audio_decoder/i.test(audioAttach?.implementationName||stream()?.getAudioPlayer?.()?.implementationName||'')?'Opus':'');
 putText('#streamCodec',name?(name.toLowerCase()==='opus'?'Opus':name)+(a?.clock?' · '+formatRate(a.clock)+' 时钟':''):'未报告');
 putText('#streamShape',[formatRate(sample),ch===2?'双声道':ch===1?'单声道':ch>2?ch+' 声道':''].filter(Boolean).join(' · ')||'未报告');
 putText('#streamBps',Number.isFinite(a?.kbps)?Math.round(a.kbps)+' kbps':'—');
}
function markNoise(){
 const range=samples.filter(z=>z.at>=routeSince&&clock()-z.at<10000);
 const sound=range.map(z=>z.a).filter(Boolean);
 const losses=sound.filter(x=>Number.isFinite(x.lost)).map(x=>x.lost);
 const filling=sound.filter(x=>Number.isFinite(x.synth)).map(x=>x.synth);
 const jitter=sound.filter(x=>Number.isFinite(x.jitter)).map(x=>x.jitter);
 const sum=losses.reduce((a,b)=>a+b,0),peak=filling.length?Math.max(...filling):null;
 if(!losses.length&&!filling.length){
  lastMark=wsMode?'备用通道无法统计网络补偿，当前共检测到 '+wsGap+' 次断流、'+wsTrim+' 次积压。':
    '暂时没有音频统计。请保持播放几秒，WebRTC 更容易定位问题。';
 }else{
  const desc='近 10 秒内采到的'+[losses.length?'丢包 '+sum:'',filling.length?'补偿峰值 '+percent(peak):'',jitter.length?'抖动峰值 '+ms1(Math.max(...jitter)):''].filter(Boolean).join('，')+'。';
  lastMark=desc+(sum>0||peak>.1||sound.some(x=>x.dropped>0)?(prefs.soundMode==='steady'?'串流出现过音频缺口。已启用稳音，可试着调低视频码率。':'串流出现过音频缺口，先试稳音。'):
   isBT()?'统计里没有明显缺口。用扬声器对照，再尝试关闭头部跟踪。':'统计里没有明显缺口。可试 −3 dB，并检查电脑播放源。');
 }
 putText('#noiseNote',lastMark);
}
function paintHeadphones(){
 const n=routeKey(),sp=outputInfo.spatial;
 putText('#earName',isBT()&&outputInfo.enco?'OPPO Enco X3':'媒体预计输出');
 putText('#mediaRoute',routeNames[n]);
 putText('#spatial',sp===2?'可用 · 已开启':sp===1?'可用 · 已关闭':sp===0?'当前不可用':'未报告');
 const help=n==='classic'?'在系统中确认 Enco X3 的 LHDC 与 Hi-Res。若有杂音，可先关闭头部跟踪做对照。':
   n==='le'?'LE Audio 在 WebRTC 自适应模式下使用较短的起始缓冲。若有断音，可切到稳音。':
   n==='call'||n==='handset'?'请检查是否在通话或使用语音应用。结束通话后再比较媒体音质。':
   '连接 Enco X3 后，可在系统蓝牙中选择高品质音频或 LE Audio。';
 putText('#earHelp',help+' 按输出类型保存抗抖动和音量余量。');
 putText('#noiseNote',lastMark);
 audioShape();
}
