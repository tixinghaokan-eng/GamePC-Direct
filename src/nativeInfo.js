const samples=[];
const dataRecent=()=>clock()-lastRead<3600&&sampleSource===getTransport()?latest:{};
let cpuInfo={},inventory=null,lastInspect='',lastInspectAt=-1e4,lastWatch=false,lastLean=true;
function uiMessage(text){try{haptic?.postMessage(text)}catch(_){}}
function onNative(e){
 let p;
 try{p=JSON.parse(e.data)}catch(_){return}
 if(!p||typeof p!=='object')return;
 if(typeof p.route==='string'){chooseRoute(p);return}
 if(typeof p.cpu==='number')cpuInfo={...p,at:clock()};
 if(Array.isArray(p.codecs)&&p.size===lastInspect){
  inventory={size:p.size,read:p.read===true,items:p.codecs.filter(i=>typeof i?.name==='string'&&/^[a-zA-Z0-9._-]{1,100}$/.test(i.name)).slice(0,32)};
 }
 paintPerf();
}
function recordSize(){
 const v=stream()?.getStreamerSize?.(),s=stream()?.settings, dims=input()?.streamSize;
 const live=dataRecent();
 const w=live.width||v?.[0]||dims?.[0],h=live.height||v?.[1]||dims?.[1];
 const fps=Number(s?.fps||60);
 if(![w,h,fps].every(x=>Number.isInteger(x)&&x>0))return '';
 return w+'x'+h+'@'+fps;
}
function nativeDemand(){
 if(!haptic)return;
 const visible=!document.hidden&&shown()&&!busy;
 const want=visible&&tab==='perf';
 if(want!==lastWatch){lastWatch=want;uiMessage(want?'watch':'rest')}
 if(lastLean!==prefs.lean){lastLean=prefs.lean;uiMessage(prefs.lean?'lean':'regular')}
 // Status needs the same codec inventory. Keep CPU monitoring exclusive to Performance.
 if(visible&&(tab==='stats'||tab==='perf')){
  const size=recordSize();
  if(size&&inventory?.size!==size&&clock()-lastInspectAt>1550){
   lastInspectAt=clock();lastInspect=size;uiMessage('inspect:'+size);
  }
 }
}
