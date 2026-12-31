require('./harness.cjs')('stress',async({login,assert,p,path,raw,ts,web,errors,extra,go,target,deck,tap,set,out})=>{
 login();await go(target);await tap('toggle');await tap('perf');
 const loops=await p.evaluate(async()=>{
   const io=app.getStream().getInput();
   const el=document.querySelector('#gamepc-deck').shadowRoot.querySelector('#lean');
   const wait=async n=>{for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))};
   const oldT=io.onTouchUpdate.bind(io),oldG=io.onGamepadUpdate.bind(io);
   let nt=0,ng=0;
   io.onTouchUpdate=(...args)=>{nt++;return oldT(...args)};
   io.onGamepadUpdate=(...args)=>{ng++;return oldG(...args)};
   for(let i=0;i<41;i++)el.click();
   await wait(4);nt=ng=0;await wait(15);const regular=[nt,ng];
   el.click();await wait(5);nt=ng=0;await wait(15);const lean=[nt,ng];
   io.touchTracker.set(114,{});window.dispatchEvent(new Event('touchstart'));await wait(6);const awake=nt;
   io.touchTracker.clear();window.dispatchEvent(new Event('touchend'));await wait(4);nt=0;await wait(7);const sleep=nt;
   io.onTouchUpdate=oldT;io.onGamepadUpdate=oldG;
   return {regular,lean,awake,sleep};
 });
 console.log('Frame loop counts for 15 frames after toggling 42 times:',loops);
 assert.ok(loops.regular.every(i=>i>=14&&i<=16));assert.deepEqual(loops.lean,[0,0]);
 assert.ok(loops.awake>=5&&loops.awake<=7);assert.equal(loops.sleep,0);
 await tap('sound');
 const pcmScript=ts.transpileModule(raw(path.join(web,'stream/audio/audio_buffer_pipe.ts')),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 await p.evaluate(script=>{
   const mod={};new Function('exports','require',script)(mod,()=>({addPipePassthrough:()=>{}}));
   window.mk=()=>{
    const ctx=new OfflineAudioContext(2,48000,48000);
    const pl=new mod.AudioBufferPipe({implementationName:'audio_context',getAudioContext:()=>ctx,setSource:node=>node.connect(ctx.destination)});
    pl.setup({channels:2,sampleRate:48000});pl.onUserInteraction();
    return [pl,ctx];
   };
   window.runTest=async ([pl,ctx])=>{
    const channels=[new Float32Array(480).fill(.60),new Float32Array(480).fill(.30)];
    for(let i=0;i<24;i++)pl.playPcm({channelData:channels});
    const out=await ctx.startRendering();
    return [...[0,1].map(ch=>Math.max(...out.getChannelData(ch))),out.getChannelData(0).filter(x=>x>.1).length];
   };
   window.protectedPlayer=mk();
   const s=app.getStream();s.transport={implementationName:'web_socket',getStats:async()=>({relayToClientRttMs:50})};
   s.getAudioPlayer=()=>protectedPlayer[0];
 },pcmScript);
 await p.waitForFunction(()=>document.querySelector('#gamepc-deck').shadowRoot.querySelector('#soundPlan')?.textContent.includes('PCM'));
 const peaks=await p.evaluate(async()=>({before:await runTest(mk()),after:await runTest(protectedPlayer)}));
 console.log('OfflineAudioContext test burst 24 x 10ms. Raw left and right peak before and after:',peaks);
 assert.ok(peaks.before[0]>1);assert.ok(Math.abs(peaks.after[0]-.60)<.001&&Math.abs(peaks.after[1]-.30)<.001);
 assert.equal(peaks.after[2],24*480);
 await p.evaluate(()=>{
   const s=app.getStream();window.codes=[];window.pl={implementationName:'audio_decoder -> audio_media_stream_track_generator',decodeAndPlay:y=>codes.push(y.id)};
   s.getAudioPlayer=()=>pl;
   window.changeFocus=value=>{Object.defineProperty(document,'hidden',{configurable:true,value});document.dispatchEvent(new Event('visibilitychange'))};
 });
 await tap('snd-steady');
 await p.evaluate(()=>{
  for(let i=0;i<10;i++)pl.decodeAndPlay({durationMicroseconds:10000,id:i});
  changeFocus(true);
 });
 await p.waitForTimeout(240);assert.deepEqual(await p.evaluate(()=>codes),[]);
 await p.evaluate(()=>{changeFocus(false);pl.decodeAndPlay({durationMicroseconds:10000,id:11})});
 await p.waitForTimeout(200);
 assert.deepEqual(await p.evaluate(()=>codes),[11]);
 console.log('pending audio discarded in background, foreground audio delivered once');
 for(const size of [[390,847],[745,315],[320,690],[880,400]]){
  await p.setViewportSize({width:size[0],height:size[1]});
  for(const tab of ['sound','perf','stats','video','keys']){
   await tap(tab);
   const report=await p.evaluate(()=>{
    const shadow=document.querySelector('#gamepc-deck').shadowRoot;
    return ['.panel','.right','.scroll','nav'].map(k=>{
      const e=shadow.querySelector(k);return e.scrollWidth-e.clientWidth;
    })
   });
   assert.ok(report.every(n=>n<=1),JSON.stringify([size,tab,report]));
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(extra,[]);
 console.log('compact, tall and landscape panel widths OK');
}).catch(e=>{console.error(e);process.exitCode=1});
