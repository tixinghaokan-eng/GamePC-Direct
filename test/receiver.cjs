require('./harness.cjs')('receiver',async({login,assert,p,errors,extra,go,target,deck,tap})=>{
 login();await go(target);
 const inSound=()=>p.waitForFunction(()=>document.querySelector('#gamepc-deck').shadowRoot.querySelector('#soundPlan')?.textContent.includes('ms'));
 await p.evaluate(async()=>{
   const peer=new RTCPeerConnection({iceServers:[]});
   const receiver=kind=>peer.addTransceiver(kind,{direction:'recvonly'}).receiver;
   window.actualAudio=receiver('audio');window.actualVideo=receiver('video');
   window.pc=peer;
   app.getStream().transport={implementationName:'webrtc',peer};
   for(const r of peer.getReceivers()){
    r.jitterBufferTarget=0;
    if('playoutDelayHint'in r)r.playoutDelayHint=0;
   }
 });
 await tap('toggle');await tap('sound');await inSound();
 const read=()=>p.evaluate(()=>[actualAudio,actualVideo].map(r=>['jitterBufferTarget' in RTCRtpReceiver.prototype?r.jitterBufferTarget:null,'playoutDelayHint' in RTCRtpReceiver.prototype?r.playoutDelayHint:null]));
 const verify=async n=>{
  const r=await read();console.log(n,r);
  assert.ok(r[0][0]===n||Math.abs(r[0][1]-n/1000)<.001);
  assert.ok(!r[1][0]&&!r[1][1]);
 };
 await verify(30);await tap('snd-steady');await verify(75);
 await tap('snd-original');await verify(0);
 await tap('snd-auto');await verify(30);
 await p.evaluate(()=>pc.close());
 assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);
 console.log('Real local RTCRtpReceiver API passed. No packets transferred.');
}).catch(e=>{console.error(e);process.exitCode=1});
