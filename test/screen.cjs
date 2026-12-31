require('./harness.cjs')('screen',async({login,assert,p,path,errors,extra,install,target,deck,get,tap,shot})=>{
 login();await p.setViewportSize({width:880,height:400});await p.goto(target,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>!!window.testInfo);await install();
 await p.evaluate(()=>{
   const s=window.app.getStream();
   const el=window.audioPlayer.audioElement;
   window.blocked=true;window.waiting=true;window.retryCount=0;
   Object.defineProperty(el,'paused',{get:()=>waiting});
   el.play=()=>{retryCount++;if(blocked)return Promise.reject(Error('NotAllowedError'));waiting=false;return Promise.resolve()};
   window.audioPlayer.mount(document.getElementById('root'));
   window.aCtx={state:'suspended',resume(){this.state='running';return Promise.resolve()}};
   window.audioPlayer.audioContext=aCtx;
   s.getAudioPlayer=()=>window.audioPlayer;
   const v=document.createElement('video');
   v.className='video-stream';document.getElementById('root').appendChild(v);
   for(const [k,x] of Object.entries({videoWidth:1920,videoHeight:1080}))Object.defineProperty(v,k,{get:()=>x});
   window.energy=2;window.signal=true;window.inc=0;window.ms=.061;
   s.transport={implementationName:'webrtc',peer:{connectionState:'connected',async getStats(){
    if(window.signal)window.energy+=.23;
    return new Map([['path',{type:'transport',selectedCandidatePairId:'pair'}],
     ['bad',{type:'candidate-pair',state:'succeeded',nominated:true,currentRoundTripTime:9.6}],
     ['pair',{type:'candidate-pair',state:'succeeded',currentRoundTripTime:window.ms}],
     ['vid',{type:'inbound-rtp',id:'v',kind:'video',framesPerSecond:58,packetsLost:4}],
     ['snd',{type:'inbound-rtp',id:'a',kind:'audio',packetsReceived:++window.inc,totalAudioEnergy:window.energy}]])
   }}};
   window.testInfo({type:'connectionComplete',capabilities:{touch:true}});
 });
 assert.equal(await p.evaluate(()=>window.audioPlayer.audioElement.muted),true);
 await p.evaluate(deck);
 const frame=()=>p.evaluate(()=>{const v=window.app.getStreamRect();return [v.x,v.y,v.width,v.height].map(Math.round)});
 const sendPoint=(x,y)=>p.evaluate(([x,y])=>{app.getStream().getInput().sendMousePositionClientCoordinates(x,y,app.getStreamRect());return output.pop()},[x,y]);
 const rr=async()=>get('#ms').textContent();
 assert.equal(await rr(),'61 ms');assert.match(await get('#fpsLabel').textContent(),/58 FPS/);
 assert.deepEqual(await frame(),[84,0,711,400]);
 await p.evaluate(()=>window.__gameDeck32.full(true,43,0));
 assert.deepEqual(await frame(),[0,0,880,400]);assert.equal((await sendPoint(440,200)).x,2048);
 assert.equal((await sendPoint(660,300)).y,3072);
 assert.equal(await p.evaluate(()=>window.aCtx.state),'running');
 assert.equal(await p.evaluate(()=>window.audioPlayer.audioElement.muted),false);
 await get('#cue').waitFor();
 await shot('blocked');await p.evaluate(()=>window.blocked=false);await tap('unmute');await get('#cue').waitFor({state:'hidden'});
 assert.equal(await p.evaluate(()=>window.audioPlayer.audioElement.paused),false);
 console.log('AudioElementPlayer initial mute, blocked play, user recovery and context resume OK');
 await tap('toggle');await tap('display');await shot('dis');
 await tap('aspect-cover');assert.deepEqual(await frame(),[0,-47,880,495]);
 await tap('aspect-fit');assert.deepEqual(await frame(),[84,0,711,400]);
 await tap('aspect-fill');
 const rng=(sel,n)=>get('#'+sel).evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},n);
 await rng('zoom',150);assert.deepEqual(await frame(),[-220,-100,1320,600]);await rng('y',100);assert.deepEqual(await frame(),[-220,-200,1320,600]);
 await p.setViewportSize({width:400,height:880});await p.waitForTimeout(140);assert.deepEqual(await frame(),[0,328,400,225]);
 await p.setViewportSize({width:880,height:400});await p.waitForTimeout(140);assert.deepEqual(await frame(),[-220,-200,1320,600]);
 await tap('restore-display');assert.deepEqual(await frame(),[0,0,880,400]);
 await p.evaluate(()=>{const v=document.querySelector('video.video-stream'),c=document.createElement('canvas');c.width=1280;c.height=720;c.className='video-stream';v.replaceWith(c);window.__gameDeck32.full(true,0,0)});
 assert.deepEqual(await frame(),[0,0,880,400]);
 console.log('16:9 -> 2.2:1, rotation, zoom, canvas and absolute touch mapping OK');
 await tap('sound');await shot('audio');
 assert.match(await get('#audState').textContent(),/已收到有声信号/);
 await rng('volume',34);assert.equal(await p.evaluate(()=>document.querySelector('audio').volume),.34);
 await rng('volume',0);assert.equal(await get('#audState').textContent(),'串流已静音');await get('#overlay [data-do=unmute]').tap();
 assert.equal(await p.evaluate(()=>document.querySelector('audio').volume),.6);
 await p.evaluate(()=>{window.signal=false;window.ms=.127});
 await p.waitForTimeout(1200);assert.equal(await rr(),'127 ms');assert.match(await get('#audState').textContent(),/无声/);
 await tap('stats');await shot('network');
 await get('#latency').tap();assert(await get('#hud').isHidden());await get('#latency').tap();
 await p.evaluate(()=>window.app.getStream().transport={implementationName:'web_socket',ws:{readyState:1},getStats:async()=>({relayToClientRttMs:53.2,hostToRelayRttMs:29})});
 await p.waitForTimeout(1200);assert.equal(await rr(),'53 ms');assert.equal(await get('#actualProtocol').textContent(),'WebSocket');
 await p.evaluate(()=>window.app.getStream().transport=null);await p.waitForTimeout(1200);assert.equal(await rr(),'—');
 console.log('WebRTC selected pair, updates, WebSocket, missing data and silence OK');
 assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);console.log('SCREEN AUDIO HUD PASS');
}).catch(e=>{console.error(e);process.exitCode=1});
