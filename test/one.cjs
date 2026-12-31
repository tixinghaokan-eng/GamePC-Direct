require('./harness.cjs')('one',async({login,assert,p,path,origin,errors,extra,go,target,deck,get,tap,set,shot,lang,out,center,event,keyEvents})=>{
 login();await go(target);
 // Simulate the saved v3.2 preferences, including an edited key and an unrelated setting.
 await tap('toggle');await get('#enabled').tap();await tap('close');
 await p.evaluate(()=>{
  const x=JSON.parse(localStorage.getItem('gamepc.touch.v1'));x.layers.pop();x.layouts.pop();x.layouts[0][0][0].binds=['KeyR'];x.sensitivity=71;
  localStorage.setItem('gamepc.touch.v1',JSON.stringify(x));
  localStorage.setItem('mlSettings',JSON.stringify({language:'zh-CN',videoSize:'1080p',bitrate:12000,fps:60,playAudioLocal:true,extra:'untouched'}));
 });
 await go(target);
 assert.equal(await get('.ctrl[data-i="0"]').textContent(),'R');
 const bridge=async()=>{
  await p.evaluate(()=>{
   window.messages=[];
   const c=new MessageChannel();window.mockBridge=c;
   c.port1.onmessage=e=>{window.messages.push(e.data);if(e.data==='wide')window.__gameDeck32.full(true,146,0,0,65)};
   window.dispatchEvent(new MessageEvent('message',{data:'gamepc-ui-33',origin:'',ports:[c.port2]}));
   window.__gameDeck32.device(true,120,60,false,3168,1440);
   window.__gameDeck32.full(false,146,0,0,65);
   const v=document.createElement('video');v.className='video-stream';
   for(const [k,x] of Object.entries({videoWidth:1920,videoHeight:1080}))Object.defineProperty(v,k,{get:()=>x});
   document.getElementById('root').appendChild(v);
   window.__gameDeck32.full(false,146,0,0,65);
  });
 };
 const waitmsg=async msg=>p.waitForFunction(msg=>messages.includes(msg),msg);
 await bridge();await waitmsg('hz60');
 await tap('toggle');assert.equal(await get('#sensitivity').inputValue(),'71');
 await set('profile','3');await tap('display');await shot('opdisplay');
 assert.equal(await get('#screenHz').textContent(),'系统 120 Hz');
 await set('refresh','boost');await waitmsg('hz120');
 await set('refresh','system');await waitmsg('hz0');
 await set('refresh','match');
 await get('#autoWide').tap();await tap('close');
 await waitmsg('wide');
 await p.waitForTimeout(2400);
 const msgs=await p.evaluate(()=>messages);
 assert.deepEqual(msgs,['hz60','hz120','hz0','hz60','wide']);
 console.log('Saved keys and settings upgraded; display bridge:',msgs);
 const geom=async()=>p.evaluate(()=>{
  const root=document.querySelector('#gamepc-deck').shadowRoot;
  const round=e=>{const a=e.getBoundingClientRect();return [a.left,a.top,a.right,a.bottom].map(Math.round)};
  return [round(document.querySelector('video.video-stream')),round(root.querySelector('#pill')),round(root.querySelector('#hud')),Array.from(root.querySelectorAll('.ctrl')).map(round),window.devicePixelRatio];
 });
 for(const left of [true,false]){
  await p.evaluate(l=>window.__gameDeck32.full(true,l?146:0,l?0:146,0,65),left);
  const [frame,pill,hud,controls,dpr]=await geom();
  console.log({frame,pill,hud,controls,dpr,left});
  assert.deepEqual(frame,[84,0,796,400]);assert.equal(controls.length,8);
  assert(Math.abs(dpr-3.6)<.0001);assert(pill[2]<=880-(left?10:40));assert(hud[0]>=(left?40:10));
  for(const [i,rect] of controls.entries()){
    assert(rect[0]>=(left?40:10));assert(rect[2]<=880-(left?10:40));
    assert(rect[3]<=382);assert(rect[1]>=10);
    if(i<4)assert(rect[2]<=frame[0]+1);else assert(rect[0]>=frame[2]-1);
    assert(rect[3]<pill[1]||rect[1]>pill[3]||rect[2]<pill[0]||rect[0]>pill[2],'floating control overlaps a key');
  }
  if(!left)await shot('opr');
 }
 const esc=await center(get('.ctrl[data-i="0"]')),mouse=await center(get('.ctrl[data-i="5"]'));
 await out();await event('Start',esc);await event('Start',esc,mouse);await event('End',{...mouse,id:2});await event('End');
 assert.deepEqual(keyEvents(await out()),[['Keyboard',27,'d'],['MouseButton','L','d'],['MouseButton','L','u'],['Keyboard',27,'u']]);
 await tap('toggle');await tap('video');
 await tap('shape-one');await shot('opwide');
 for(const [idx,w,h,fps,rate] of [[0,1584,720,60,6000],[1,2376,1080,60,14000],[3,3168,1440,60,32000],[2,2112,960,120,22000]]){
  await tap('recipe'+idx);
  const actual=await Promise.all(['w','h','fps','bitrate'].map(x=>get('#'+x).inputValue().then(Number)));
  assert.deepEqual(actual,[w,h,fps,rate]);
  assert.equal(await get('footer .hint').textContent(),'下次连接　'+w+' × '+h+' · '+fps+' 帧 · '+(rate/1000)+' Mbps');
  assert.equal((await lang()).fps,60);
 }
 const reload=p.waitForEvent('load');await tap('reconnect');await reload;await go();
 const current=await p.evaluate(()=>[app.getStream().getStreamerSize(),app.getStream().settings.fps,app.getStream().settings.bitrate]);
 assert.deepEqual(current,[[2112,960],120,22000]);
 assert.equal((await lang()).extra,'untouched');
 assert.equal((await lang()).playAudioLocal,true);
 await bridge();await waitmsg('hz120');await waitmsg('wide');
 await tap('toggle');await tap('stats');assert.equal(await get('#handsetHz').textContent(),'120 Hz');
 assert.equal(await get('#handsetMode').textContent(),'3168 × 1440');
 await p.evaluate(()=>{
  let counter=0;
  app.getStream().transport={implementationName:'webrtc',peer:{connectionState:'connected',async getStats(){
   ++counter;return new Map([['path',{type:'transport',selectedCandidatePairId:'pair'}],
    ['pair',{type:'candidate-pair',state:'succeeded',currentRoundTripTime:.027}],
    ['vid',{type:'inbound-rtp',id:'v',kind:'video',framesPerSecond:119,framesDecoded:counter*119,totalDecodeTime:counter*.238,framesDropped:counter*2,packetsLost:4}]])
  }}};
 });
 await p.waitForFunction(()=>document.querySelector('#gamepc-deck').shadowRoot.querySelector('#decode')?.textContent==='2.0 ms');
 assert.equal(await get('#actual').textContent(),'119 FPS');
 assert.equal(await get('#decodeFps').textContent(),'119');
 assert.equal(await get('#decodeLabel').textContent(),'实时解码');
 assert.equal(await get('#receiveFps').textContent(),'—');
 assert.equal(await get('#dropFrames').textContent(),'2 帧');
 await shot('opstat');
 await tap('display');await p.evaluate(()=>window.__gameDeck32.device(true,60,0,true,2376,1080));
 assert.match(await get('#rateNote').textContent(),/省电模式/);assert.match(await get('#screenHz').textContent(),/60 Hz/);
 await p.setViewportSize({width:400,height:880});await p.evaluate(()=>window.__gameDeck32.full(true,0,0,135,72));
 await p.waitForTimeout(150);const a=await get('.panel').boundingBox();assert(a.y>37);assert(a.y+a.height<860);
 await tap('video');await shot('opphone');
 await p.evaluate(()=>{app.getStream().permissions.maximum_bitrate_kbps=9500});
 await tap('recipe3');assert.equal(await get('#bitrate').inputValue(),'9500');
 await tap('shape-pc');await tap('recipe1');assert.equal(await get('#videoSize').inputValue(),'1080p');assert.equal(await get('#fps').inputValue(),'60');
 await tap('shape-one');await set('videoSize','720p');
 assert.equal(await get('.shapes .sel').textContent(),'电脑 16∶9');assert.match(await get('footer .hint').textContent(),/1280 × 720/);
 await tap('close');assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);
 console.log('OP13 SIMULATION PASSED');
}).catch(e=>{console.error(e);process.exitCode=1});
