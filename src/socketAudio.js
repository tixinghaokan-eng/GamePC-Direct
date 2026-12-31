// Only known 3.1.1 WebSocket paths are touched. Audio elements remain the sole sink.
function detachSound(flush){
 if(wsDetach)wsDetach(!!flush);
 wsDetach=null;wsMode='';audioAttach=null;
}
function attachSound(force=false){
 const p=stream()?.getAudioPlayer?.();
 if(!force&&p===audioAttach)return;
 const same=p===audioAttach;
 detachSound(same);
 if(!same){wsGap=wsTrim=0}
 if(!p||getTransport()?.implementationName!=='web_socket'||prefs.soundMode==='original')return;
 let pcm=null,opus=null;
 try{
  for(let n=p,i=0;n&&i++<12;n=n.getBase?.()){
   if(typeof n.playPcm==='function'&&'nextAudioPlayTime' in n&&n.base?.getAudioContext)pcm=n;
   if(typeof n.decodeAndPlay==='function'&&n.implementationName?.startsWith('audio_decoder -> audio_media_stream_track_generator'))opus=n;
  }
 }catch(_){return}
 if(pcm){
  const native=pcm.playPcm;
  let trimming=false;
  const play=function(unit){
   const ctx=pcm.base.getAudioContext();
   if(!ctx||!pcm.hadUserInteraction)return native.call(pcm,unit);
   const now=ctx.currentTime,tail=pcm.nextAudioPlayTime;
   const target=prefs.soundMode==='steady' ? .155 : .12;
   if(tail!=null&&tail-now>.236){
    // At 250 ms the upstream scheduler rewinds the playhead, mixing two chunks.
    // Use the same GainNode and timeline for short bursts instead of discarding
    // the next few frames or creating a competing output. Bound long backlogs.
    const count=unit?.channelData?.[0]?.length;
    if(pcm.node&&pcm.channels===unit?.channelData?.length&&count>0&&
       pcm.sampleRate>0&&tail-now+count/pcm.sampleRate<=.4001&&ctx.createBufferSource){
     try{
      const data=ctx.createBuffer(pcm.channels,count,pcm.sampleRate);
      unit.channelData.forEach((ch,k)=>data.copyToChannel(ch,k));
      const src=ctx.createBufferSource();
      src.buffer=data;src.connect(pcm.node);
      src.onended=()=>src.disconnect();
      src.start(tail);pcm.nextAudioPlayTime=tail+data.duration;
      trimming=false;return;
     }catch(_){}
    }
    if(!trimming)wsTrim++;
    trimming=true;return;
   }
   trimming=false;
   if(tail==null||tail<now){
    if(tail!=null)wsGap++;
    pcm.nextAudioPlayTime=now+target;
    if(tail!=null&&unit?.channelData?.length&&pcm.sampleRate>0){
     // Tiny fade at a new start after an underrun. Never modify a shared PCM buffer.
     unit={...unit,channelData:unit.channelData.map(ch=>{
      const data=ch.slice(),len=Math.min(ch.length,Math.round(pcm.sampleRate*.002));
      for(let i=0;i<len;i++)data[i]*=i/len;
      return data;
     })};
    }
   }
   return native.call(pcm,unit);
  };
  pcm.playPcm=play;wsMode='pcm';audioAttach=p;
  wsDetach=()=>{if(pcm.playPcm===play)pcm.playPcm=native};
 }else if(opus&&prefs.soundMode==='steady'){
  // Pace bursty TCP input. One bounded compressed Opus queue, no raw-audio copy.
  const original=opus.decodeAndPlay,queue=[];
  let timer=0,due=null,queued=0,closed=false,lastSent=0;
  function submit(frame){
   if(opus.errored||opus.decoder?.state==='closed')return false;
   try{original.call(opus,frame.unit);return true}catch(_){return false}
  }
  function schedule(){
   if(timer||closed||!queue.length)return;
   timer=setTimeout(pump,Math.max(1,Math.min(75,due-clock())));
  }
  function pump(){
   timer=0;if(closed)return;
   if(document.hidden||stream()?.getAudioPlayer?.()!==p){detachSound(false);return}
   const now=clock();
   if(now-due>90){due=now;wsGap++}
   while(queue.length&&due<=now+4){
    const frame=queue.shift();queued-=frame.ms;
    if(!submit(frame)){detachSound(false);return}
    due+=frame.ms;lastSent=due;
   }
   schedule();
  }
  function accept(unit){
   if(closed||document.hidden)return original.call(opus,unit);
   const ms=unit.durationMicroseconds/1000;
   if(!Number.isFinite(ms)||ms<1||ms>120){detachSound(true);return original.call(opus,unit)}
   const now=clock();
   if(!queue.length&&(!lastSent||now>lastSent+12)){
    if(lastSent)wsGap++;
    due=now+55;
   }
   queue.push({unit,ms});queued+=ms;
   if(queued>185||queue.length>64){
    while(queue.length>1&&(queued>85||queue.length>48))queued-=queue.shift().ms;
    due=now+5;wsTrim++;clearTimeout(timer);timer=0;
   }
   schedule();
  }
  opus.decodeAndPlay=accept;wsMode='paced';audioAttach=p;
  wsDetach=(flush)=>{
   closed=true;clearTimeout(timer);
   if(opus.decodeAndPlay===accept)opus.decodeAndPlay=original;
   if(flush)for(const item of queue)if(!submit(item))break;
   queue.length=0;
  };
 }else audioAttach=p;
}
