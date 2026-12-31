require('./harness.cjs')('perf',async({login,assert,p,path,origin,errors,extra,go,target,deck,get,tap,shot,lang})=>{
 login();await go(target);
 const waitFor=(sel,needle)=>p.waitForFunction(([s,n])=>document.querySelector('#gamepc-deck').shadowRoot.querySelector(s)?.textContent.includes(n),[sel,needle]);
 const val=s=>get(s).textContent();
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('gamepc.touch.v1')));
 await p.evaluate(()=>{
   window.messages=[];const c=new MessageChannel();window.remote=c.port1;
   remote.onmessage=e=>{
    messages.push(e.data);
    if(e.data==='watch')remote.postMessage(JSON.stringify({cpu:38,thermal:1,limit:false,ui:true}));
    if(e.data.startsWith('inspect:'))remote.postMessage(JSON.stringify({size:e.data.slice(8),read:true,
      codecs:[{name:'c2.qti.avc.decoder',codec:'h264',hw:true,sw:false,low:true,fits:true},
      {name:'c2.android.av1.decoder',codec:'av1',hw:false,sw:true,fits:true}]}))
   };
   const s=app.getStream();s.settings.fps=60;window.counter=0;window.impl='c2.qti.avc.decoder';
   window.energy=true;window.gap=true;window.lowPower=undefined;
   window.ac={track:{kind:'audio',readyState:'live',getSettings:()=>({channelCount:2,sampleRate:48000})},jitterBufferTarget:0,playoutDelayHint:0};
   window.vc={track:{kind:'video',readyState:'live'},jitterBufferTarget:0,playoutDelayHint:0};
   const el=document.createElement('audio');el.className='audio-stream';document.getElementById('root').appendChild(el);
   Object.defineProperty(el,'paused',{get:()=>false});window.el=el;
   window.ap={audioElement:el,implementationName:'audio_element'};s.getAudioPlayer=()=>window.ap;
   window.vName='video_element';s.getVideoRenderer=()=>({implementationName:window.vName,getStreamRect:()=>new DOMRect(0,0,1920,1080)});
   window.sent=0;window.cs={currentPressedKeys:new Set(),remoteKeyStates:new Set(),sendKeysCompact(){sent++}};
   window.rtc={implementationName:'webrtc',controlStream:cs,peer:{connectionState:'connected',getReceivers:()=>[vc,ac],async getStats(){
     const i=++counter;
     return new Map([['path',{type:'transport',selectedCandidatePairId:'pair'}],['pair',{type:'candidate-pair',state:'succeeded',currentRoundTripTime:.046}],
     ['codec',{type:'codec',mimeType:'video/H264'}],['sndcodec',{type:'codec',mimeType:'audio/opus',clockRate:48000}],['rtx',{type:'codec',mimeType:'video/rtx'}],
     ['r',{type:'inbound-rtp',id:'wrong',kind:'video',codecId:'rtx',decoderImplementation:'ffmpeg'}],
     ['v',{type:'inbound-rtp',id:'v',ssrc:78,kind:'video',codecId:'codec',decoderImplementation:impl,powerEfficientDecoder:lowPower,frameWidth:1920,frameHeight:1080,
       timestamp:1000*i,framesPerSecond:60,packetsLost:3,framesDecoded:60*i,framesDropped:0,packetsReceived:i*1200,totalDecodeTime:.15*i,bytesReceived:1250000*i,jitter:.009,
       jitterBufferDelay:i*.9,jitterBufferEmittedCount:i*60}],
     ['s',{type:'inbound-rtp',id:'s',ssrc:79,kind:'audio',codecId:'sndcodec',timestamp:i*1000,packetsReceived:200*i,packetsLost:gap?i:0,bytesReceived:16000*i,totalSamplesReceived:48000*i,concealedSamples:gap?960*i:0,
       jitter:gap?.032:.005,jitterBufferDelay:1728*i,jitterBufferEmittedCount:48000*i,totalAudioEnergy:i*.1}]])
   }}};
   s.transport=rtc;
   window.dispatchEvent(new MessageEvent('message',{data:'gamepc-ui-33',origin:'',ports:[c.port2]}));
   window.__gameDeck32.device(true,60,60,false,3168,1440);
   window.routeSim=(type,enco=true)=>remote.postMessage(JSON.stringify({route:type,enco,spatial:2}));
   routeSim('classic');
 });
 await tap('toggle');await tap('perf');await waitFor('#verdict','硬件解码');await waitFor('#liveCost','2.5 ms');
 assert.equal(await val('#chain'),'WebRTC · Video 元素');assert.equal(await val('#appLoad'),'38%');
 assert.equal(await val('#realRate'),'10.00 Mbps');assert.equal(await val('#videoBuf'),'15.0 ms');
 assert.equal(await val('#packetLoss'),'0.00%');assert.match(await val('#hwh264'),/支持低延迟/);
 assert.equal(await val('#hwav1'),'未列出硬解');
 await shot('perf');await p.waitForFunction(()=>ac.jitterBufferTarget>=45);
 assert.equal(await p.evaluate(()=>vc.jitterBufferTarget),0);
 console.log('RTC interval math, Android inventory, implementation match, adaptive audio only OK');
 const checkKeys=()=>p.evaluate(()=>{
  sent=0;for(let i=0;i<15;i++)cs.sendKeysCompact();const idle=sent;
  cs.currentPressedKeys.add(87);cs.sendKeysCompact();cs.currentPressedKeys.clear();cs.sendKeysCompact();cs.sendKeysCompact();
  return [idle,sent-idle];
 });
 const results=await checkKeys();assert.ok(results[0]<=1);assert.equal(results[1],3);
 await get('#lean').uncheck();assert.deepEqual(await checkKeys(),[15,3]);
 await get('#lean').check();await p.evaluate(()=>window.impl='FFmpegVideoDecoder');await waitFor('#verdict','软件解码');
 await p.evaluate(()=>window.impl=undefined);await waitFor('#verdict','未确认');
 await p.evaluate(()=>window.lowPower=true);await waitFor('#verdict','可能硬解');
 console.log('idle keyboard coalescing, release redundancy, fallback/unknown decoder OK');
 await tap('sound');await waitFor('#earName','Enco X3');await waitFor('#aFill','2.00%');
 assert.equal(await val('#aDelay'),'36.0 ms');assert.equal(await val('#aJitter'),'32.0 ms');
 assert.equal(await val('#streamBps'),'128 kbps');assert.match(await val('#streamShape'),/48 kHz · 双声道/);
 await tap('snd-steady');assert.deepEqual(await p.evaluate(()=>[ac.jitterBufferTarget,ac.playoutDelayHint,vc.jitterBufferTarget]),[75,.075,0]);
 await shot('audioNew');await get('#headroom').check();assert.ok(Math.abs((await p.evaluate(()=>el.volume))-.70795)<.001);
 await tap('mark-noise');assert.match(await val('#noiseNote'),/音频缺口/);await shot('mark');
 await tap('bt-settings');await p.waitForFunction(()=>messages.includes('bluetooth'));
 await p.evaluate(()=>{window.gap=false;routeSim('le')});await waitFor('#mediaRoute','LE Audio');
 assert.equal(await p.evaluate(()=>ac.jitterBufferTarget),18);assert.equal(await p.evaluate(()=>el.volume),1);
 await tap('snd-original');assert.equal(await p.evaluate(()=>ac.jitterBufferTarget),0);
 await p.evaluate(()=>routeSim('classic'));await waitFor('#mediaRoute','A2DP');assert.equal(await p.evaluate(()=>ac.jitterBufferTarget),75);
 assert.equal(await get('#headroom').isChecked(),true);assert.ok((await saved()).routeSettings.classic.headroom);
 await p.evaluate(()=>routeSim('speaker',false));await waitFor('#mediaRoute','扬声器');
 assert.equal(await p.evaluate(()=>ac.jitterBufferTarget),30);
 assert.equal(await p.evaluate(()=>el.volume),1);
 await p.evaluate(()=>routeSim('le'));await waitFor('#mediaRoute','LE Audio');
 assert.equal(await p.evaluate(()=>ac.jitterBufferTarget),0);
 console.log('earphone settings, LE / A2DP / speaker isolation, headroom, mark-noise OK');
 await tap('snd-auto');
 await tap('perf');await tap('lean-video');
 assert.equal(await get('#videoCodec').inputValue(),'h264');assert.equal(await get('#fps').inputValue(),'60');
 assert.equal(await get('#direct').isChecked(),true);
 await tap('save-video');assert.equal((await lang()).canvasRenderer,false);assert.equal((await lang()).forceVideoElementRenderer,false);
 await tap('toggle');await tap('sound');
 await p.evaluate(()=>{
   window.pcmOut=[];window.tm={currentTime:1};
   window.pcm={base:{getAudioContext:()=>tm},nextAudioPlayTime:0.85,hadUserInteraction:true,sampleRate:48000,
   playPcm(unit){pcmOut.push([this.nextAudioPlayTime,unit.channelData[0][0]]);this.nextAudioPlayTime+=.02}};
   window.ap=pcm;window.app.getStream().transport={implementationName:'web_socket',getStats:async()=>({relayToClientRttMs:50,codec:'H264'})};
   window.vName='openh264 -> canvas';window.unit={channelData:[new Float32Array(960).fill(.5)]};
 });
 await waitFor('#soundPlan','PCM');
 const pcmReport=await p.evaluate(()=>{
    pcm.playPcm(unit);pcm.playPcm(unit);pcm.nextAudioPlayTime=1.26;pcm.playPcm(unit);
    return [pcmOut,unit.channelData[0][0]]
 });
 assert.equal(pcmReport[0].length,2);assert.equal(pcmReport[0][0][1],0);assert.equal(pcmReport[1],.5);
 assert.ok(pcmReport[0][1][0]>pcmReport[0][0][0]);
 await waitFor('#wsAudio','1 / 1');
 await tap('perf');await waitFor('#verdict','软件解码');await tap('sound');
 await p.evaluate(()=>{
  window.packet=(id)=>({id,durationMicroseconds:10000});window.received=[];
  window.ap={implementationName:'audio_decoder -> audio_media_stream_track_generator -> element',decodeAndPlay(unit){received.push(unit.id)}};
 });
 await tap('snd-steady');await waitFor('#soundPlan','Opus');
 await p.evaluate(()=>{for(let i=0;i<5;i++)ap.decodeAndPlay(packet(i))});
 await p.waitForFunction(()=>received.length===5);
 assert.deepEqual(await p.evaluate(()=>received),[0,1,2,3,4]);
 await p.evaluate(()=>{
  for(let i=5;i<10;i++)ap.decodeAndPlay(packet(i));
  document.querySelector('#gamepc-deck').shadowRoot.querySelector('[data-do=snd-original]').click();
  ap.decodeAndPlay(packet(10));
 });
 await p.waitForTimeout(230);
 assert.deepEqual(await p.evaluate(()=>received),Array.from({length:11},(_,i)=>i));
 assert.equal(await p.evaluate(()=>messages.filter(x=>x==='watch').length),await p.evaluate(()=>messages.filter(x=>x==='rest').length));
 assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);
 console.log('bounded PCM, underrun, trim, no duplicate Opus after mode change, native watch reset OK');
}).catch(e=>{console.error(e);process.exitCode=1});
