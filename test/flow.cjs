require('./harness.cjs')('flow',async({login,assert,p,errors,extra,go,target,get,tap,shot})=>{
 login();
 await p.setViewportSize({width:792,height:360});
 await go(target);
 await p.evaluate(()=>localStorage.setItem('mlSettings',JSON.stringify({videoSize:'custom',videoSizeCustom:{width:3168,height:1440},fps:60,bitrate:32000})));
 await go(target);
 await p.evaluate(()=>{
  const c=new MessageChannel();window.msgs=[];window.testRemote=c.port1;
  testRemote.onmessage=e=>{
   msgs.push(e.data);
   if(e.data.startsWith('inspect:'))testRemote.postMessage(JSON.stringify({size:e.data.slice(8),read:true,codecs:[
    {name:'c2.qti.avc.decoder',codec:'h264',hw:true,sw:false,alias:false,fits:true},
    {name:'OMX.qcom.video.decoder.avc',codec:'h264',hw:true,sw:false,alias:true,fits:true}]}));
  };
  window.dispatchEvent(new MessageEvent('message',{data:'gamepc-ui-33',origin:'',ports:[c.port2]}));
  window.__gameDeck32.device(true,120,120,false,3168,1440);
  let seq=0;
  window.v={type:'inbound-rtp',kind:'video',ssrc:4,id:'v1',codecId:'avc',frameWidth:1920,frameHeight:1080,packetsLost:0,framesDropped:0};
  window.rx=23;window.dec=23;window.ren=23;
  const peer={connectionState:'connected',async getStats(){
    const i=++seq;
    return new Map([['path',{type:'transport',selectedCandidatePairId:'pair'}],
     ['pair',{type:'candidate-pair',state:'succeeded',currentRoundTripTime:.02}],
     ['avc',{type:'codec',mimeType:'video/H264'}],
     ['v',{timestamp:i*2000,framesReceived:rx*2*i,framesDecoded:dec*2*i,framesRendered:ren*2*i,
      framesPerSecond:dec,totalDecodeTime:i*dec*2*.0128,packetsReceived:i*1000,bytesReceived:i*2000000,...v}]]);
  }};
  app.getStream().transport={implementationName:'webrtc',peer};
 });
 const text=id=>get('#'+id).textContent();
 const wait=(id,label)=>p.waitForFunction(([id,x])=>document.querySelector('#gamepc-deck').shadowRoot.querySelector('#'+id)?.textContent.includes(x),[id,label]);
 await tap('toggle');await tap('stats');
 await wait('flowHint','接收帧率已低于');
 assert.equal(await text('requestSize'),'3168 × 1440');
 assert.equal(await text('actualSize'),'1920 × 1080');
 assert.equal(await text('handsetHz'),'120 Hz');
 assert.deepEqual(await Promise.all(['targetFps','receiveFps','decodeFps','renderFps'].map(text)),['60','23','23','23']);
 assert.equal(await text('decode'),'12.8 ms');
 assert.equal(await text('measuredRate'),'8.00 Mbps');
 assert.equal(await text('quickCode'),'未确认');
 assert.match(await text('quickReason'),/没有提供/);
 assert.equal(await text('quickPower'),'未提供');
 assert.equal(await text('quickImpl'),'未提供');
 assert.equal(await p.evaluate(()=>msgs.includes('watch')),false);
 await p.waitForFunction(()=>msgs.includes('inspect:1920x1080@60'));
 await wait('flowWindow','10 秒');
 await shot('flow');
 console.log('Request vs received dimensions, decode cost, rolling 23 FPS, no decoder evidence OK');
 await p.evaluate(()=>window.v.decoderImplementation='ExternalDecoder (OMX.qcom.video.decoder.avc)');
 await wait('quickCode','硬件解码');
 await p.evaluate(()=>window.v.decoderImplementation='MediaCodec');
 await wait('quickCode','未确认');assert.match(await text('quickReason'),/通用接口/);
 await p.evaluate(()=>window.v.powerEfficientDecoder=true);
 await wait('quickCode','可能硬解');assert.equal(await text('quickPower'),'是');
 await p.evaluate(()=>{window.v.powerEfficientDecoder=false;window.v.decoderImplementation='FFmpegVideoDecoder'});
 await wait('quickCode','软件解码');
 await p.evaluate(()=>{v.decoderImplementation='c2.qti.avc.decoder';v.powerEfficientDecoder=true});
 await wait('quickCode','硬件解码');
 console.log('Status-only lookup without CPU watch, hardware alias, generic, energy, explicit software OK');
 for(const [width,height] of [[400,880],[320,680],[720,325]]){
  await p.setViewportSize({width,height});
  await p.waitForTimeout(120);
  const bad=await get('.scroll').evaluate(el=>[el,...el.querySelectorAll('.flowCard,.flowSteps div,.row,.card,.line')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>x.className+' '+x.scrollWidth+'/'+x.clientWidth));
  assert.deepEqual(bad,[]);
  if(width===320)await shot('flow-narrow');
 }
 await p.evaluate(()=>{v.ssrc=6;v.frameWidth=v.frameHeight=undefined;v.framesRendered=undefined;rx=60;dec=23});
 await wait('actualSize','尺寸未报告');assert.equal(await text('receiveFps'),'—');
 await wait('flowHint','解码帧率低于');assert.equal(await text('renderFps'),'—');
 await p.evaluate(()=>{app.getStream().transport.peer.connectionState='disconnected'});
 await wait('quickCode','等待数据');assert.equal(await text('actual'),'—');assert.equal(await text('receiveFps'),'—');
 await p.evaluate(()=>{app.getStream().transport.peer.connectionState='connected';v.framesRendered=undefined;dec=60});
 await wait('decodeFps','60');
 assert.equal(await text('actualSize'),'尺寸未报告');assert.equal(await text('renderFps'),'—');
 assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);
 console.log('PASS no stale readings on track change or disconnect, narrow and landscape layout');
}).catch(e=>{console.error(e);process.exitCode=1});
