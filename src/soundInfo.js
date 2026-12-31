const ms1=n=>Number.isFinite(n)&&n>=0?n.toFixed(1)+' ms':'—';
const percent=n=>Number.isFinite(n)&&n>=0?n.toFixed(2)+'%':'—';
const putText=(sel,text)=>{const n=$(sel);if(n&&n.textContent!==text)n.textContent=text};
const readout=(label,id)=>'<div class="row"><span>'+label+'</span><strong id="'+id+'">—</strong></div>';
const modeChoices=[['original','原版'],['auto','自适应'],['steady','稳音']];
function audioCard(){
 return '<div class="card soundFix"><div class="row"><b>抗抖动</b><small id="soundPlan"></small></div>'+
 '<div class="segments">'+modeChoices.map(([k,v])=>btn('snd-'+k,v,prefs.soundMode===k?'sel':'')).join('')+'</div>'+
 '<p class="help" id="soundExplain"></p>'+sw('headroom','预留音量余量（−3 dB）',prefs.headroom)+'</div>';
}
function paintAudioStats(){
 const t=dataRecent(),a=t.a||{},orig=prefs.soundMode==='original';
 const ws=getTransport()?.implementationName==='web_socket';
 paintHeadphones();
 const steady=prefs.soundMode==='steady';
 const plan=orig?'保留原始时序':ws?(wsMode==='pcm'?'PCM 防重叠':wsMode==='paced'?'Opus 缓冲 55 ms':'使用原生音轨'):
  !audioReceiver?'等待音轨':appliedBuffer===-1?'内核未提供缓冲控制':appliedBuffer!=null?'申请 '+appliedBuffer+' ms':'等待数据';
 putText('#soundPlan',plan);
 let explain=orig?'按原版安排声音。网络抖动时可能出现短暂杂音。':
  ws?(wsMode==='pcm'?'防止积压后重叠播放。':wsMode==='paced'?'为突发到达的声音预留时间，可能增加音画延迟。':steady?'此音轨不支持额外缓冲，请尝试 WebRTC。':'听到断音可试「稳音」，或到画质中选 WebRTC。'):
  appliedBuffer===-1?'当前 WebView 不支持手动控制声音缓冲。':steady?'增大声音的缓冲目标，可能增加音画延迟。':'按网络抖动和音频缺口调节声音缓冲。若杂音仍在，可试「稳音」。';
 putText('#soundExplain',explain);
 putText('#aJitter',ms1(a.jitter));putText('#aDelay',ms1(a.buffer));
 putText('#aFill',percent(a.synth));
 putText('#aLost',Number.isFinite(a.lost)?a.lost+' 包':'—');
 const recent=samples.filter(z=>clock()-z.at<30000&&z.a);
 const peak=recent.filter(z=>Number.isFinite(z.a.synth)).map(z=>z.a.synth);
 putText('#aWorst',peak.length?percent(Math.max(...peak)):'—');
 putText('#wsAudio',wsMode?wsGap+' / '+wsTrim:'—');
 putText('#aAdvice',ws?'断流和积压只统计当前受控的备用音频路径。':
  (a.lost>0||a.synth>.1||peak.some(n=>n>.5))?'近期出现音频缺口。可打开「稳音」或降低视频码率，观察杂音是否减少。':
  '若只在音量大时破音，可试音量余量。已经在电脑端失真的声音无法靠手机还原。');
}
