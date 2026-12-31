(function moonlightChinese(origin, css) {
  'use strict';
  // Only the WebView's selected server and the three Moonlight entry points.
  if (window !== window.top || location.protocol !== 'https:' ||
      location.origin !== origin || !/^\/(?:(?:index|stream|admin)\.html)?$/.test(location.pathname)) return false;
  const root = document.getElementById('root');
  const modal = document.getElementById('modal-parent');
  const notices = document.getElementById('notification-list') || document.getElementById('error-list');
  const sidebar = document.getElementById('sidebar-root');
  if (!root || !modal || !notices || !document.getElementById('modal-overlay') ||
      !(sidebar || document.getElementById('context-menu'))) return false;
  if (window.__gamePcZhInstalled) return true;

  // Moonlight merges partial settings with the user's role defaults. Only change
  // the language once for each origin. The web UI can change it again later.
  let lang, changed = false, stored = false;
  try {
    const raw = localStorage.getItem('mlSettings');
    const prefs = raw === null ? {} : JSON.parse(raw);
    if (prefs === null || Array.isArray(prefs) || typeof prefs !== 'object') return false;
    const marker = 'gamepc.language.initialized.1';
    if (localStorage.getItem(marker) !== 'yes' || !prefs.language) {
      if (!prefs.language || prefs.language === 'en') {
        prefs.language = 'zh-CN';
        localStorage.setItem('mlSettings', JSON.stringify(prefs));
        changed = true;
      }
      localStorage.setItem(marker, 'yes');
    }
    lang = prefs.language;
    stored = true;
  } catch (_) {
    // A malformed or unavailable settings store must not be replaced.
    lang = sidebar && new URLSearchParams(location.search).get('language');
  }
  if (!['zh-CN','zh_CN','zh'].includes(lang)) return stored;
  window.__gamePcZhInstalled = true;
  const html = document.documentElement;
  // Never refresh a stream or interrupt any open form, even after focus moves.
  if (!sidebar && changed && html.lang !== 'zh-CN' && !modal.querySelector('form') &&
      !document.activeElement?.matches('input,textarea,select')) {
    location.reload();
    return stored;
  }
  html.lang = 'zh-CN';
  html.setAttribute('data-gamepc-zh','');
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const fixed = new Map([
    ['Credentials are not Valid','用户名或密码不正确，请重新输入。'],
    ["Login was successful but authentication doesn't work!",'已登录，但身份验证未通过。请重新登录。'],
    ['The stream was gracefully closed!','串流已正常结束。'],
    ['The stream closed with an ungracefully!','串流意外中断，请重新连接。'],
    ['The stream connection was lost','串流连接已断开，请重新连接。'],
    ['Tried all configured transport options but no connection was possible','所有可用的串流方式都连接失败。请检查主机和网络。'],
    ['Failed to establish WebRTC connection. Falling back to Web Socket transport.','WebRTC 连接失败，正在尝试 WebSocket。'],
    ['Failed to start stream because no compatible video renderer was found','找不到兼容的视频渲染器，无法开始串流。'],
    ["Couldn't find any supported video format. Change the codec option to H264 in the settings if you're unsure which codecs are supported.",'设备不支持当前视频格式。请在「设置」中把视频编码改为 H.264。'],
    ['The stream may experience increased latency, as modern browser APIs are not currently supported.','浏览器缺少部分功能，串流延迟可能偏高。'],
    ['Av1 stream translator is not implemented currently!','当前版本暂不支持转换 AV1 视频流。'],
    ['Failed to configure VideoDecoder because of missing config','缺少视频参数，无法启动解码器。'],
    ['failed to get sidebar','无法打开侧边栏。'],
    ['Setting new transport','正在建立连接…'], ['Closing old transport','正在关闭上一次连接…'],
    ['Trying WebRTC transport','正在尝试 WebRTC…'], ['Trying Web Socket transport','正在尝试 WebSocket…'],
    ['Received WebRTC Config, Creating Transport','正在建立 WebRTC 连接…'],
    ['Sending Offer and waiting for Answer','正在等待主机响应…'], ['Got Response','已收到主机响应。'],
    ['connected successfully, creating video and audio pipelines','已连接，正在准备画面和声音…'],
    ['Connecting','正在连接…'], ['Show Logs','显示日志'], ['Hide Logs','隐藏日志'],
    ['Close','关闭'],['Ok','确定'],['OK','确定'],['Cancel','取消'],['Login','登录'],
    ['Username','用户名'],['Password','密码'],['Password as File','从文件读取密码'],['Open File','打开文件']
  ]);
  const paths = new Map([['/user','用户信息'],['/role','角色权限'],['/authenticate','登录状态'],
    ['/host','主机信息'],['/hosts','主机列表'],['/apps','应用列表'],['/app','应用'],
    ['/login','登录'],['/logout','退出登录'],['/pair','主机配对'],['/cancel','结束会话']]);
  function localMessage(line) {
    const s = line.trim();
    if (fixed.has(s)) return fixed.get(s);
    let m = s.match(/^(?:\w*Error: )?failed to fetch (\w+) at (\/[^ \n]+) (.+)$/i);
    if (m) {
      const name = paths.get(m[2]) || '网络';
      const detail = m[3];
      if (/timeout|timed out/i.test(detail)) return name+'请求超时。请检查网络和电脑端的 Moonlight Web。';
      const code = detail.match(/^with (\d{3})\b/i);
      if (code) return name+'请求失败（HTTP '+code[1]+'）'+({401:'，请重新登录。',403:'，当前账号没有权限。',502:'，请检查电脑端服务。'}[code[1]] || '。');
      if (/Failed to fetch|NetworkError/i.test(detail)) return name+'请求失败，请确认手机能连到电脑。';
    }
    m = s.match(/^(?:Error: )?failed to fetch (\w+) at (\/[^ ]+): host error (-?\d+)(.*)$/i);
    if (m) return '主机返回错误 '+m[3]+m[4];
    if (/^failed to connect using webrtc because /i.test(s)) return 'WebRTC 连接失败，详细原因见日志。';
    if (/^Permissions: \{/.test(s)) return '正在检查串流权限…';
    return s.replace(/^Host failed with code /,'主机错误码 ')
      .replace(/^Using transport: auto$/,'正在自动选择传输方式…')
      .replace(/^Using transport: /,'当前传输方式　')
      .replace(/^Using video pipeline: /,'视频处理方式　').replace(/^Using audio pipeline: /,'音频处理方式　')
      .replace(/^VideoDecoder has an error /,'视频解码失败　').replace(/^AudioDecoder has an error /,'音频解码失败　')
      .replace(/^web socket connection failed: /i,'WebSocket 连接失败　').replace(/^webrtc connection failed: /i,'WebRTC 连接失败　');
  }

  // Leave form values, host and game names, and the original diagnostic log intact.
  function changeText(el, convert) {
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !node.data.trim()) continue;
      const text = node.data.split('\n').map(convert).join('\n');
      if (text !== node.data) node.data = text;
    }
  }
  function refreshModal() {
    modal.querySelectorAll(':scope > p,.modal-video-connect > p,form h3,form label,form button,form .file-label,:scope > button')
      .forEach(el=>changeText(el,localMessage));
  }
  function watch(target, refresh) {
    if (!target) return;
    refresh();
    new MutationObserver(refresh).observe(target,{childList:true,subtree:true});
  }
  watch(modal,refreshModal);
  watch(notices,()=>notices.querySelectorAll('.notification-message').forEach(el=>changeText(el,localMessage)));

  if (!sidebar) {
    const captions = [
      ['.top-line-actions .logout-button','退出登录'], ['.top-line-actions .login-button','登录'],
      ['.top-line-actions .admin-button','管理'], ['.top-line-actions .user-button','首页'],
      ['.actions-list .host-add','添加主机'], ['.actions-list .open-settings','设置']
    ];
    function dashboard() {
      for (const [selector,name] of captions) {
        const button = root.querySelector(selector);
        if (!button || button.hasAttribute('data-zh-action')) continue;
        button.setAttribute('data-zh-action','');
        button.setAttribute('aria-label',name);
        button.textContent = name;
      }
      const title = root.querySelector('.top-line h1');
      if (title && title.textContent === 'Moonlight Web Admin') title.textContent = 'Moonlight 管理';
      const standard = root.querySelector('select#pageStyle option[value="standard"]');
      if (standard && standard.textContent==='Standard') standard.textContent='标准';
    }
    watch(root,dashboard);
    return stored;
  }

  document.getElementById('sidebar-button')?.setAttribute('aria-label','展开或收起串流菜单');
  const statsNames = new Map(Object.entries({
    stats:'串流统计', 'video pipeline':'视频处理', 'audio pipeline':'音频处理',
    codec:'视频编码',resolution:'分辨率',framesDecoded:'已解码帧数',framesDropped:'丢帧数',
    keyFramesDecoded:'关键帧数',packetsLost:'丢包数',packetsReceived:'已收数据包',
    nackCount:'重传请求数',pliCount:'图像丢失反馈数',firCount:'关键帧请求数',
    fecPacketsReceived:'已收纠错包',decodeTimePerFrameMs:'每帧解码耗时',currentFps:'当前帧率',
    codecSdpFmtpLine:'编码参数',hostToRelayRttMs:'主机到中继往返延迟',
    hostToRelayRttVarianceMs:'主机到中继延迟波动',relayToClientRttMs:'中继到手机往返延迟',
    audioContextBaseLatencyMs:'音频基础延迟',audioContextOutputLatencyMs:'音频输出延迟'
  }));
  function stat(s) {
    const p=s.indexOf(':');
    if (p<0 || !statsNames.has(s.slice(0,p))) return s;
    const k=s.slice(0,p);
    let v = s.slice(p+1).trim().replace(/^Width: (\d+), Height: (\d+)(?:, Fps: (\d+))?$/,
      (_,width,height,fps)=>width+' × '+height+(fps?' · '+fps+' 帧/秒':''));
    if (/^(?:null|undefined|NaN|Infinity)(?:ms)?$/.test(v)) v='—';
    return statsNames.get(k)+(v?'　'+v:'');
  }
  const findStats = new MutationObserver(observeStats);
  function observeStats() {
    const stats=root.querySelector('.video-stats');
    if (!stats) return;
    findStats.disconnect();
    // The app updates only this small text block while Stats is enabled.
    watch(stats,()=>changeText(stats,stat));
  }
  findStats.observe(root,{childList:true,subtree:true});
  observeStats();
  return stored;
})
