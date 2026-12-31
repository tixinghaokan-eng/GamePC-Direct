// Video controls read the same preferences that ViewerApp merges at startup.
const sizesVideo=[['720p','720p · 1280 × 720'],['1080p','1080p · 1920 × 1080'],['1440p','2K · 2560 × 1440'],['4k','4K · 3840 × 2160'],['native','跟随窗口尺寸'],['custom','自定义宽高']];
const codeOptions=[['h264','H.264'],['h265','H.265 / HEVC'],['av1','AV1'],['auto','自动']];
const transOptions=[['auto','自动'],['webrtc','WebRTC'],['websocket','WebSocket']];
const fpsOptions=[30,45,60,90,120];
// Exact 11:5 phone sizes even when Android is using a lower render resolution.
const sets=[
 {name:'省流',fps:60,pc:[1280,720,5,'720p'],one:[1584,720,6]},
 {name:'均衡',fps:60,pc:[1920,1080,12,'1080p'],one:[2376,1080,14]},
 {name:'高帧',fps:120,pc:[1920,1080,22,'1080p'],one:[2112,960,22]},
 {name:'超清',fps:60,pc:[2560,1440,24,'1440p'],one:[3168,1440,32]}
];
let proportion='pc';
function matchShape(v){
 return v.videoSize==='custom'&&Math.abs(v.w/v.h-2.2)<.02?'one':'pc';
}
function matchesSet(v,o){
 const [x,y,mb,s]=o[proportion];
 const same=s?v.videoSize===s:v.videoSize==='custom'&&+v.w===x&&+v.h===y;
 return same&&+v.fps===o.fps&&+v.bitrate===Math.min(maxRate(),mb*1000);
}
function useSet(i){
 const o=sets[i];if(!o)return;
 const [w,h,rate,pc]=o[proportion];
 Object.assign(video,{fps:o.fps,videoSize:pc||'custom',w,h,bitrate:Math.min(maxRate(),rate*1000)});
 panel('video');
}
function presets(){
 const mobile=proportion==='one';
 const cards=sets.map((o,i)=>{
  const [x,y,mb]=o[proportion];
  const label='<span><b>'+o.name+'</b><em>'+o.fps+' 帧</em></span><small>'+x+' × '+y+' · '+(Math.min(maxRate(),mb*1000)/1000)+' M</small>';
  return btn('recipe'+i,label,matchesSet(video,o)?'sel':'');
 }).join('');
 return '<div class="row op-title"><strong>一加 13</strong><div class="segments shapes">'+
  btn('shape-pc','电脑 16∶9',mobile?'':'sel')+btn('shape-one','手机 19.8∶9',mobile?'sel':'')+'</div></div>'+
  '<div class="recipes">'+cards+'</div><p class="help recipe-note">'+(mobile?'选上方档位请求手机比例。若电脑未匹配宽屏，建议切回「电脑 16∶9」。':'校园网络建议先选「均衡」。想用手机屏幕比例，可切换到右上方的手机预设。')+'</p>';
}
const permissions=()=>stream()?.permissions||{};
function maxRate(){
 const max=Number(permissions().maximum_bitrate_kbps);
 return max>0?Math.min(150000,Math.floor(max)):150000;
}
function readSettings(){
 const obj=JSON.parse(localStorage.getItem('mlSettings')||'{}');
 if(obj===null||Array.isArray(obj)||typeof obj!=='object')throw Error('Invalid settings');
 return obj;
}
function videoStored(){
 const s=stream()?.settings||{};
 let local={};
 try{local=readSettings()}catch(_){}
 const v={...s,...local},dim=v.videoSizeCustom||{},n=(x,d)=>Number.isFinite(+x)&&+x>0?+x:d;
 const allowed=(list,x,d)=>list.some(o=>o[0]===x)?x:d;
 return {videoSize:allowed(sizesVideo,v.videoSize,'1080p'),w:n(dim.width,1920),h:n(dim.height,1080),
   fps:n(v.fps,60),bitrate:Math.min(n(v.bitrate,10000),maxRate()),
   videoCodec:allowed(codecOptions(),v.videoCodec,codecOptions()[0][0]),dataTransport:allowed(transportOptions(),v.dataTransport,'auto'),
   direct:!v.canvasRenderer||!!v.forceVideoElementRenderer,hdr:v.hdr===true&&permissions().allow_hdr!==false,playAudioLocal:!!v.playAudioLocal,enterFullscreenOnStreamStart:!!v.enterFullscreenOnStreamStart};
}
function codecOptions(){return codeOptions.filter(x=>permissions()['allow_codec_'+x[0]]!==false)}
function transportOptions(){const p=permissions();return transOptions.filter(([t])=>t==='auto'||(t==='webrtc'?p.allow_transport_webrtc:p.allow_transport_websockets)!==false)}
function currentQuality(){
 const v=video;if(!v)return '下次连接生效';
 const [w,h]=({custom:[+v.w,+v.h],'720p':[1280,720],'1080p':[1920,1080],'1440p':[2560,1440],'4k':[3840,2160]})[v.videoSize]||[0,0];
 if((v.videoSize!=='native'&&(!w||!h))||!+v.fps||!+v.bitrate)return '请补全画质参数';
 return '下次连接　'+(v.videoSize==='native'?'跟随窗口':w+' × '+h)+' · '+Number(v.fps)+' 帧 · '+Number((v.bitrate/1000).toFixed(3))+' Mbps';
}
const num=(id,name,val,lo,hi)=>'<input type="number" inputmode="numeric" id="'+id+'" aria-label="'+name+'" value="'+esc(val)+'" min="'+lo+'" max="'+hi+'" step="1">';
function videoPage(){
 const v=video, max=maxRate();
 return presets()+
 '<div class="card">'+
 '<label class="row"><span>串流分辨率</span>'+select('videoSize',sizesVideo,v.videoSize,'串流分辨率')+'</label>'+
 '<div id="custom" class="line" '+(v.videoSize==='custom'?'':'hidden')+'>'+num('w','宽度',v.w,320,7680)+'<i>×</i>'+num('h','高度',v.h,240,4320)+btn('phone','按屏幕比例','soft')+'</div>'+
 '<div class="item"><label class="row"><span>串流目标 <small>FPS</small></span>'+num('fps','串流目标帧率',v.fps,15,240)+'</label><div class="segments fps">'+fpsOptions.map(k=>btn('fps'+k,k,+v.fps===k?'sel':'')).join('')+'</div></div>'+
 '<div class="item"><label class="row"><span>码率 <small>Kbps</small></span>'+num('bitrate','码率',v.bitrate,Math.min(500,max),max)+'</label>'+
 range('rate',Math.min(500,max),max,v.bitrate,1,'码率滑块')+
 '<div class="line spread hint"><span id="mbits"></span><span>最高 '+Number((max/1000).toFixed(3))+' Mbps</span></div></div></div>'+
 '<div class="card"><label class="row"><span>视频编码</span>'+select('videoCodec',codecOptions(),v.videoCodec,'视频编码')+'</label>'+
 '<label class="row"><span>传输方式</span>'+select('dataTransport',transportOptions(),v.dataTransport,'传输方式')+'</label>'+
 sw('direct','视频元素优先',v.direct)+
 '<p class="help">开启时自动选择渲染方式，优先使用视频元素。关闭后指定画布渲染，可能增加耗电。此选项不强制硬解。</p>'+
 (permissions().allow_hdr!==false?sw('hdr','开启 HDR',v.hdr):'')+sw('playAudioLocal','电脑也播放声音',v.playAudioLocal)+sw('enterFullscreenOnStreamStart','首次触摸进入全屏',v.enterFullscreenOnStreamStart)+'</div>'+
 '<p class="help">档位中的 M 表示 Mbps。实际帧率取决于电脑、手机和网络。画面异常时可选「省流」并改用 H.264。</p>';
}
function fillRange(r){r.style.setProperty('--progress',(100*(r.valueAsNumber-r.min)/Math.max(1,r.max-r.min))+'%')}
function videoValues(){
 const foot=$('footer .hint');if(foot)foot.textContent=currentQuality();
 all('.recipes button').forEach((b,i)=>b.classList.toggle('sel',matchesSet(video,sets[i])));
 all('.fps button').forEach(b=>b.classList.toggle('sel',Number(b.textContent)===Number(video.fps)));
 $('#custom').hidden=video.videoSize!=='custom';
 $('#rate').value=video.bitrate;
 $('#mbits').textContent=(+video.bitrate>0?Number((+video.bitrate/1000).toFixed(3)):'—')+' Mbps';
 fillRange($('#rate'));
}
function saveVideo(reconnect){
 if(busy)return;
 const v=video,limit=maxRate();
 const valid=(v,lo,hi)=>Number.isInteger(+v)&&+v>=lo&&+v<=hi;
 const bad=(id,reason)=>{const el=$('#'+id);el.scrollIntoView({block:'center'});el.setAttribute('aria-invalid','true');tell(reason)};
 if(v.videoSize==='custom'){
  if(!valid(v.w,320,7680)||v.w%2)return bad('w','宽度需为 320 到 7680 之间的偶数');
  if(!valid(v.h,240,4320)||v.h%2)return bad('h','高度需为 240 到 4320 之间的偶数');
 }
 if(!valid(v.fps,15,240))return bad('fps','帧率需为 15 到 240 之间的整数');
 if(!valid(v.bitrate,Math.min(limit,500),limit))return bad('bitrate','请输入 '+Math.min(500,limit)+' 到 '+limit+' Kbps 的整数');
 if(!codecOptions().some(o=>o[0]===v.videoCodec)||!transportOptions().some(o=>o[0]===v.dataTransport)){
  tell('当前账号不支持所选编码或传输方式');return;
 }
 try{
  const m=readSettings();
  Object.assign(m,{videoSize:v.videoSize,fps:+v.fps,bitrate:+v.bitrate,videoCodec:v.videoCodec,dataTransport:v.dataTransport,
    playAudioLocal:v.playAudioLocal,enterFullscreenOnStreamStart:v.enterFullscreenOnStreamStart,hdr:v.hdr&&permissions().allow_hdr!==false});
  if(v.videoSize==='custom')m.videoSizeCustom={...m.videoSizeCustom,width:+v.w,height:+v.h};
  if(v.direct!==videoStored().direct||v.changeRenderer){
   m.canvasRenderer=!v.direct;m.forceVideoElementRenderer=false;
  }
  localStorage.setItem('mlSettings',JSON.stringify(m));
 }catch(_){tell('无法保存，已保留原来的设置');return}
 if(!reconnect){closePanel();tell('已保存画质，下次连接时生效');return}
 busy=true;stopSampling();
 const u=new URL(location.href);
 // These URL fields override local preferences. Preserve the current host and app.
 for(const k of ['bitrate','fps','videoSize','videoSizeCustom.width','videoSizeCustom.height','hdr','dataTransport','videoCodec','forceVideoElementRenderer','canvasRenderer','playAudioLocal','enterFullscreenOnStreamStart'])u.searchParams.delete(k);
 overlay.innerHTML='<div class="waiting"><span class="dot"></span>正在应用画质并重连…</div>';
 (async()=>{
  try{await Promise.race([stream()?.stop?.(),new Promise(resolve=>setTimeout(resolve,1000))])}catch(_){}
  location.replace(u.href);
 })();
}
