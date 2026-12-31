package io.github.tixinghaokan_eng.gamepc;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.PowerManager;
import android.hardware.display.DisplayManager;
import android.view.*;
import android.widget.*;
import android.webkit.*;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
public class Main extends Activity {
 String home="";
 Button route;
 String labels, styles, deck, deckStyle;
 WebMessagePort taps;
 final boolean op13=ScreenPolicy.onePlus13(Build.MODEL);
 boolean foreground, entered, watching;
 int targetHz;
 float preferred;
 String reported="";
 DisplayManager displays;
 PowerManager power;
 boolean observeCpu, heatLimit, lowLoad=true, originalTouch, originalSavings;
 int heat=-1;
 long previousCpu,previousTick,lastProbe;
 String lastProfile="";
 final java.util.concurrent.ExecutorService codecThread=java.util.concurrent.Executors.newSingleThreadExecutor();
 boolean inspecting;
 android.media.AudioManager audio;
 boolean probingOutput, audioWatching;
 String lastOutput="";
 long lastSettings, lastUp;
 final Runnable readOutput=()->{
  if(!foreground||probingOutput||taps==null||isDestroyed()||!streamPage(this.w.getUrl()))return;
  final int g=this.generation;
  probingOutput=true;
  codecThread.execute(()->{
   String output=PhoneAudio.read(audio);
   runOnUiThread(()->{
    probingOutput=false;
    if(!foreground||taps==null||isDestroyed())return;
    if(g!=this.generation){queueOutput(50);return;}
    if(!output.equals(lastOutput)){lastOutput=output;reply(output);}
   });
  });
 };
 void queueOutput(int ms){
  if(foreground&&taps!=null&&w!=null&&!isDestroyed()){
   w.removeCallbacks(readOutput);w.postDelayed(readOutput,ms);
  }
 }
 final android.media.AudioDeviceCallback outputs=new android.media.AudioDeviceCallback(){
  public void onAudioDevicesAdded(android.media.AudioDeviceInfo[] list){queueOutput(350);}
  public void onAudioDevicesRemoved(android.media.AudioDeviceInfo[] list){queueOutput(350);}
 };
 void bluetoothPanel(){
  long now=android.os.SystemClock.uptimeMillis();
  if(!w.hasWindowFocus()||lastUp==0||now-lastUp>1100||now-lastSettings<2000)return;
  lastSettings=now;lastUp=0;
  try{startActivity(new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS));}
  catch(RuntimeException e){Toast.makeText(this,"可在手机设置中打开蓝牙",Toast.LENGTH_SHORT).show();}
 }
 private void reply(String data){
  if(taps==null||!foreground||!streamPage(w.getUrl()))return;
  try{taps.postMessage(new WebMessage(data));}catch(RuntimeException ignored){}
 }
 private void inspect(int[] v,int page){
  long t=android.os.SystemClock.elapsedRealtime();
  if(inspecting||t-lastProbe<900)return;
  inspecting=true;lastProbe=t;
  codecThread.execute(()->{
   android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
   String result=PhoneStats.inspect(v[0],v[1],v[2]);
   runOnUiThread(()->{
    inspecting=false;
    if(page==generation&&!isDestroyed())reply(result);
   });
  });
 }
 final Runnable sample=new Runnable(){
  public void run(){
   if(!foreground||taps==null||!streamPage(w.getUrl()))return;
   int level=PhoneStats.thermal(power);
   if(level!=heat){
    heat=level;
    if(heat>=3)heatLimit=true;
    else if(heat<=1)heatLimit=false;
    updatePanel();
   }
   if(observeCpu){
    long cpu=android.os.Process.getElapsedCpuTime(),now=android.os.SystemClock.elapsedRealtime();
    int usage=previousTick!=0&&now-previousTick>=700?(int)Math.round(100.0*(cpu-previousCpu)/(now-previousTick)):-1;
    previousCpu=cpu;previousTick=now;
    reply("{\"cpu\":"+usage+",\"thermal\":"+heat+",\"limit\":"+heatLimit+",\"ui\":"+w.isHardwareAccelerated()+"}");
   }else previousTick=0;
   queueOutput(80);
   w.postDelayed(this,observeCpu?2000:6000);
  }
 };
 void restartSampling(){
  w.removeCallbacks(sample);
  if(foreground&&taps!=null)w.post(sample);
 }
 void windowPolicy(boolean live,boolean saving){
  boolean active=live&&targetHz>0;
  boolean save=active&&(saving||heatLimit||lowLoad&&targetHz<=60);
  String key=active+"-"+save;
  if(key.equals(lastProfile))return;
  lastProfile=key;
  try{
   if(Build.VERSION.SDK_INT>=35){
    getWindow().setFrameRateBoostOnTouchEnabled(save?false:originalTouch);
    getWindow().setFrameRatePowerSavingsBalanced(save||originalSavings);
   }
   if(Build.VERSION.SDK_INT>=30)getWindow().setPreferMinimalPostProcessing(active&&!saving&&!heatLimit);
  }catch(RuntimeException ignored){}
 }
 final DisplayManager.DisplayListener displayListener=new DisplayManager.DisplayListener(){
  public void onDisplayChanged(int id){if(foreground)updatePanel();}
  public void onDisplayAdded(int id){}
  public void onDisplayRemoved(int id){}
 };
 final BroadcastReceiver powerListener=new BroadcastReceiver(){
  public void onReceive(Context context,Intent intent){if(foreground)updatePanel();}
 };
 void updatePanel(){
  if(w==null||isFinishing()||isDestroyed())return;
  Display d=w.getDisplay();
  if(d==null)d=getWindowManager().getDefaultDisplay();
  boolean live=foreground && taps!=null && streamPage(w.getUrl());
  boolean saving=power!=null&&power.isPowerSaveMode();
  float hz=0;
  int reportedHz=0,width=0,height=0;
  if(d!=null&&live){
   Display.Mode current=d.getMode();
   width=current.getPhysicalWidth();height=current.getPhysicalHeight();
   reportedHz=Math.round(d.getRefreshRate());
   Display.Mode[] modes=d.getSupportedModes();
   float[] rates=new float[modes.length];
   for(int j=0;j<modes.length;j++){
    Display.Mode m=modes[j];
    if(m.getPhysicalWidth()==width&&m.getPhysicalHeight()==height)rates[j]=m.getRefreshRate();
   }
   int requested=ScreenPolicy.thermalTarget(targetHz,heat,heatLimit);
   hz=ScreenPolicy.pick(requested,true,saving,Build.VERSION.SDK_INT>=34,op13,rates);
  }
  windowPolicy(live,saving);
  if(preferred!=hz){
   WindowManager.LayoutParams a=getWindow().getAttributes();
   a.preferredRefreshRate=hz;
   getWindow().setAttributes(a);
   preferred=hz;
   if(Build.VERSION.SDK_INT>=35){
    try{w.setRequestedFrameRate(hz>0?hz:View.REQUESTED_FRAME_RATE_CATEGORY_DEFAULT);}
    catch(RuntimeException ignored){}
   }
  }
  if(!live){reported="";return;}
  String state=op13+","+reportedHz+","+Math.round(hz)+","+saving+","+Math.max(width,height)+","+Math.min(width,height);
  if(!reported.equals(state)){
   reported=state;
   w.evaluateJavascript("window.__gameDeck32 && window.__gameDeck32.device("+state+")",null);
  }
 }
 int generation;
 long lastPulse;
 private boolean streamPage(String page) {return onHome(page)&&"/stream.html".equals(Uri.parse(page).getPath());}
 private void resetChannel(){
  generation++;
  if(taps!=null){try{ taps.close(); }catch(Exception ignored){} taps=null;}
  targetHz=0;entered=false;reported="";
  observeCpu=false;previousTick=0;lowLoad=true;
  lastOutput="";lastUp=0;
  if(w!=null){w.removeCallbacks(sample);w.removeCallbacks(readOutput);if(!isDestroyed())updatePanel();}
 }
 // Only fixed UI commands from this stream. Never expose a general Java bridge.
 private void connectTaps(WebView v, String origin, int page){
  if(taps!=null || page!=generation || !streamPage(v.getUrl()))return;
  try{
   WebMessagePort[] ports=v.createWebMessageChannel();
   taps=ports[0];
   taps.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
    public void onMessage(WebMessagePort port, WebMessage message) {
     if(page!=generation || port!=taps || !streamPage(v.getUrl()))return;
     String data=message.getData();
     if(data==null||data.length()>40)return;
     if("watch".equals(data)||"rest".equals(data)){
      boolean ask="watch".equals(data);
      if(observeCpu!=ask){observeCpu=ask;restartSampling();}
      return;
     }
     if("lean".equals(data)||"regular".equals(data)){
      lowLoad="lean".equals(data);updatePanel();return;
     }
     int hz=ScreenPolicy.request(data);
     if(hz>=0){if(targetHz!=hz){targetHz=hz;updatePanel();}return;}
     if(!foreground)return;
     if("bluetooth".equals(data)){bluetoothPanel();return;}
     if(data.startsWith("inspect:")){
      int[] query=ScreenPolicy.query(data);
      if(query!=null)inspect(query,page);
      return;
     }
     if("wide".equals(data)){
      if(!entered&&v.getWidth()>v.getHeight()){entered=true;if(!immersive)show(false);}
      return;
     }
     if(!"tap".equals(data)||!v.hasWindowFocus())return;
     long now=android.os.SystemClock.uptimeMillis();
     if(now-lastPulse>=35){lastPulse=now;v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);}
    }
   });
   v.postWebMessage(new WebMessage("gamepc-ui-33", new WebMessagePort[]{ports[1]}),Uri.parse(origin));
   restartSampling();updatePanel();
  }catch(RuntimeException ignore){resetChannel();}
 }
 void setupControls(WebView v) {
  if(!streamPage(v.getUrl()) || deck.isEmpty())return;
  int page=generation;
  String origin=home.substring(0,home.length()-1);
  v.evaluateJavascript("("+deck+")("+JSONObject.quote(origin)+","+JSONObject.quote(deckStyle)+")",result->{
   if("true".equals(result)&&page==generation){connectTaps(v,origin,page);syncDisplay();}
  });
 }
 void controls(){
  if(!onHome(w.getUrl())){Toast.makeText(this,"请先进入 Moonlight",Toast.LENGTH_SHORT).show();return;}
  if(streamPage(w.getUrl())) setupControls(w);
  w.evaluateJavascript("(function(){if(window.__gameDeck32)return window.__gameDeck32.toggle();var b=document.querySelector('.open-settings');if(b){b.click();return true;}return !!document.querySelector('#language');})()",r->{
   if(!"true".equals(r))Toast.makeText(this,"请在串流页面打开调节面板",Toast.LENGTH_SHORT).show();
  });
 }
 String readAsset(String file) {
  try(InputStream in=getAssets().open(file); ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[4096]; int n;
   while((n=in.read(buf))!=-1) out.write(buf,0,n);
   return new String(out.toByteArray(),StandardCharsets.UTF_8);
  }catch(IOException ex){return "";}
 }
 boolean onHome(String page) {
  if(page==null||home.isEmpty())return false;
  Uri u=Uri.parse(page);
  String host=Uri.parse(home).getHost();
  String authority=u.getEncodedAuthority();
  return "https".equals(u.getScheme()) && host!=null && authority!=null
    && (host.equalsIgnoreCase(authority)||(host+":443").equalsIgnoreCase(authority));
 }
 String languageKey(String site){return "languageSet.v1."+site;}
 void localize(WebView view) {
  final String site=home;
  if(!onHome(view.getUrl()) || labels.isEmpty())return;
  String origin=site.substring(0,site.length()-1);
  String script="("+labels+")("+JSONObject.quote(origin)+","+JSONObject.quote(styles)+")";
  view.evaluateJavascript(script,result->{
   if("true".equals(result) && !getPreferences(0).getBoolean(languageKey(site),false))
    getPreferences(0).edit().putBoolean(languageKey(site),true).apply();
  });
 }
 void settings(){
  EditText e=new EditText(this);
  e.setSingleLine();e.setHint("https://stream.example.com");e.setText(home);
  AlertDialog d=new AlertDialog.Builder(this).setTitle("连接到你的电脑")
   .setMessage("填写可信的 Moonlight Web 服务器地址。仅支持 HTTPS 默认端口，不需要填写账号密码。")
   .setView(e).setCancelable(false)
   .setNegativeButton(home.isEmpty()?"退出":"取消",(x,i)->{if(home.isEmpty())finish();})
   .setPositiveButton("连接",null).create();
  d.show();
  d.getButton(-1).setOnClickListener(v->{
   String server=Server.parse(e.getText().toString());
   if(server==null){e.setError("请输入 HTTPS 域名或 IPv4 地址，不含路径、端口或账号");return;}
   d.dismiss();connect(server);
  });
 }
 void connect(String server){
  resetChannel(); w.stopLoading();
  if(!home.equals(server))w.clearHistory();
  home=server;route.setText("服务器 ▾");
  getPreferences(0).edit().putString("server.v1",server).apply();launch();
 }
 WebView w; LinearLayout bar,root; View video; WebChromeClient.CustomViewCallback cb;
 boolean immersive;
 int cutLeft,cutRight,cutTop,cutBottom;
 void syncDisplay(){
  if(w==null||!streamPage(w.getUrl()))return;
  w.evaluateJavascript("window.__gameDeck32 && window.__gameDeck32.full("+immersive+","+cutLeft+","+cutRight+","+cutTop+","+cutBottom+")",null);
 }
 void launch(){
 if(home.isEmpty()){settings();return;}
 String path=getPreferences(0).getString("desktop."+home,"");
 // The first direct launch can start streaming before WebView finishes loading.
 if(path.startsWith("stream.html?") && !getPreferences(0).getBoolean(languageKey(home),false))
  path+="&language=zh-CN";
 w.loadUrl(home+path);
 }
 void remember(String url){
 if(!streamPage(url))return;
 Uri u=Uri.parse(url);
 String h=u.getQueryParameter("hostId"),a=u.getQueryParameter("appId");
 if(h==null||a==null||!h.matches("[0-9]{1,12}")||!a.matches("[0-9]{1,12}"))return;
 String path="stream.html?hostId="+h+"&appId="+a;
 if(getPreferences(0).contains("desktop."+home))return;
 getPreferences(0).edit().putString("desktop."+home,path).apply();
 Toast.makeText(this,"已记住首次选择，下次打开自动连接",1).show();
 }
 void show(boolean visible){
 if(visible)entered=true;
 immersive=!visible;
 bar.setVisibility(visible?0:8);
 if(immersive)root.setPadding(0,0,0,0);
 if(android.os.Build.VERSION.SDK_INT>=30){
  WindowInsetsController controller=getWindow().getInsetsController();
  if(controller!=null){
   controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
   if(visible)controller.show(WindowInsets.Type.systemBars());else controller.hide(WindowInsets.Type.systemBars());
  }
 }else getWindow().getDecorView().setSystemUiVisibility(visible?0:5894);
 root.requestApplyInsets();
 syncDisplay();
 }
 void button(String s,View.OnClickListener f){
 Button b=new Button(this);b.setText(s);b.setPadding(0,0,0,0);b.setTextSize(13);b.setTextColor(0xff64efda);b.setBackgroundColor(0xff091930);b.setOnClickListener(f);
 bar.addView(b,new LinearLayout.LayoutParams(0,-2,1));
 }
 void closeVideo(){if(video!=null){((ViewGroup)video.getParent()).removeView(video);video=null;cb.onCustomViewHidden();show(true);}}
 public void onCreate(Bundle state){
 super.onCreate(state);
 displays=(DisplayManager)getSystemService(Context.DISPLAY_SERVICE);
 power=(PowerManager)getSystemService(Context.POWER_SERVICE);
 audio=(android.media.AudioManager)getSystemService(Context.AUDIO_SERVICE);
 if(Build.VERSION.SDK_INT>=35){
  originalTouch=getWindow().getFrameRateBoostOnTouchEnabled();
  originalSavings=getWindow().isFrameRatePowerSavingsBalanced();
 }
 setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
 labels=readAsset("labels.js"); styles=readAsset("mobile.css");
 deck=readAsset("deck.js");deckStyle=readAsset("deck.css");
 if(android.os.Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
 if(android.os.Build.VERSION.SDK_INT>=28){
  WindowManager.LayoutParams lp=getWindow().getAttributes();
  lp.layoutInDisplayCutoutMode=android.os.Build.VERSION.SDK_INT>=30?WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS:WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
  getWindow().setAttributes(lp);
 }
 root=new LinearLayout(this);root.setOrientation(1);root.setBackgroundColor(0xff091930);
 bar=new LinearLayout(this);root.addView(bar,-1,-2);
 w=new WebView(this);root.addView(w,-1,-1);setContentView(root);
 w.setOnTouchListener((view,event)->{
  if(event.getActionMasked()==MotionEvent.ACTION_UP)lastUp=android.os.SystemClock.uptimeMillis();
  return false;
 });
 root.setOnApplyWindowInsetsListener((v,i)->{
  int l=0,r=0,t=0,b=0;
  if(android.os.Build.VERSION.SDK_INT>=28&&i.getDisplayCutout()!=null){
   l=i.getDisplayCutout().getSafeInsetLeft();r=i.getDisplayCutout().getSafeInsetRight();
   t=i.getDisplayCutout().getSafeInsetTop();b=i.getDisplayCutout().getSafeInsetBottom();
  }
  if(Build.VERSION.SDK_INT>=30)b=Math.max(b,i.getInsets(WindowInsets.Type.mandatorySystemGestures()).bottom);
  if(l!=cutLeft||r!=cutRight||t!=cutTop||b!=cutBottom){cutLeft=l;cutRight=r;cutTop=t;cutBottom=b;syncDisplay();}
  if(immersive)v.setPadding(0,0,0,0);
  else v.setPadding(Math.max(l,i.getSystemWindowInsetLeft()),i.getSystemWindowInsetTop(),Math.max(r,i.getSystemWindowInsetRight()),i.getSystemWindowInsetBottom());
  return i;
 });
 button("线路",v->settings());route=(Button)bar.getChildAt(0);
 button("直连",v->launch());
 button("调节",v->controls());
 button("重选",v->new AlertDialog.Builder(this).setMessage("清除启动目标，返回列表重新选择？").setNegativeButton("取消",null).setPositiveButton("重选",(d,i)->{getPreferences(0).edit().remove("desktop."+home).apply();launch();}).show());
 button("浏览器",v->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(home)));}catch(Exception e){Toast.makeText(this,"未找到浏览器",0).show();}});
 button("全屏",v->{show(false);Toast.makeText(this,"按返回键退出全屏",0).show();});
 WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
 s.setSupportMultipleWindows(false);w.setKeepScreenOn(true);
 w.setWebViewClient(new WebViewClient(){
 public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError err){
  if(r.isForMainFrame())Toast.makeText(Main.this,"无法连接，请检查服务器地址、证书和网络",1).show();
 }
 public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
  resetChannel();
  if(!onHome(url))v.stopLoading();
 }
 public void onPageCommitVisible(WebView v,String url){if(onHome(url)){localize(v);setupControls(v);}}
 public void onPageFinished(WebView view,String url){
  if(!onHome(url))return;
  localize(view);setupControls(view);remember(url);CookieManager.getInstance().flush();
 }
 public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
  return !onHome(req.getUrl().toString());
 }});
 w.setWebChromeClient(new WebChromeClient(){
 public void onShowCustomView(View v,CustomViewCallback c){if(video!=null){c.onCustomViewHidden();return;}video=v;cb=c;show(false);addContentView(v,new ViewGroup.LayoutParams(-1,-1));}
 public void onHideCustomView(){closeVideo();}
 });
 String saved=Server.parse(getPreferences(0).getString("server.v1",""));if(saved==null)settings();else connect(saved);
 }
 void goBack(){if(video!=null)closeVideo();else if(bar.getVisibility()!=0)show(true);else if(w.canGoBack())w.goBack();else finish();}
 public void onBackPressed(){
  if(!streamPage(w.getUrl())){goBack();return;}
  w.evaluateJavascript("!!(window.__gameDeck32 && window.__gameDeck32.back())",r->{if(!isFinishing()&&!"true".equals(r))goBack();});
 }
 protected void onResume(){
  super.onResume();foreground=true;
  lastOutput="";
  if(audio!=null&&!audioWatching){
   try{audio.registerAudioDeviceCallback(outputs,null);audioWatching=true;}catch(RuntimeException ignored){}
  }
  if(displays!=null)displays.registerDisplayListener(displayListener,null);
  IntentFilter f=new IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED);
  if(Build.VERSION.SDK_INT>=33)registerReceiver(powerListener,f,Context.RECEIVER_NOT_EXPORTED);
  else registerReceiver(powerListener,f);
  watching=true;restartSampling();updatePanel();
 }
 protected void onPause(){
  foreground=false;previousTick=0;lastUp=0;w.removeCallbacks(sample);w.removeCallbacks(readOutput);
  if(audioWatching){
   try{audio.unregisterAudioDeviceCallback(outputs);}catch(RuntimeException ignored){}
   audioWatching=false;
  }
  if(displays!=null)displays.unregisterDisplayListener(displayListener);
  if(watching){unregisterReceiver(powerListener);watching=false;}
  updatePanel();
  if(w!=null && streamPage(w.getUrl()))w.evaluateJavascript("window.__gameDeck32 && window.__gameDeck32.release()",null);
  CookieManager.getInstance().flush();super.onPause();
 }
 protected void onDestroy(){
  resetChannel();codecThread.shutdownNow();
  if(w!=null){
   w.stopLoading();
   w.setWebChromeClient(null);w.setWebViewClient(null);
   w.setOnTouchListener(null);
   if(w.getParent() instanceof ViewGroup)((ViewGroup)w.getParent()).removeView(w);
   w.destroy();
  }
  super.onDestroy();
 }
}
