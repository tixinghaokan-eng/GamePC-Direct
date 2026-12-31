function keyPage(){
 return '<div class="card">'+sw('enabled','开启虚拟按键',prefs.enabled)+
 '<label class="row"><span>按键布局</span>'+select('profile',profiles.map((s,i)=>[i,s]),prefs.profile,'按键布局')+'</label>'+
 '<div class="row"><span>当前图层</span><div class="segments layer">'+[0,1,2].map(i=>btn('layer'+i,(i+1)+(prefs.layouts[prefs.profile][i].length?'':' · 空'),i===layer()?'sel':'')).join('')+'</div></div>'+
 btn('edit',icon('edit')+'编辑布局','edit')+'</div>'+
 '<p class="help">横屏看 16∶9 桌面时，选「双侧快捷键」和「自动」显示，按键会放在画面两侧。可以在编辑布局里更改键位。</p>'+
 '<div class="card">'+meter('opacity','按键不透明度',10,100,prefs.opacity)+sw('buzz','按键振动',prefs.buzz)+meter('sensitivity','虚拟鼠标灵敏度',1,100,prefs.sensitivity)+'</div>'+
 '<p class="help">拖动控件可在编辑时调整位置。触控板轻点为左键，按住片刻再松开为右键。振动跟随手机的触感设置。</p>';
}
