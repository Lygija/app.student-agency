/* Student Agency: web-only install hint; never installs without a user click. */
(() => {
  const HOME = '/app.student-agency/';
  const DELAY = 1500;
  const KEY = 'sa.pwa.install.v1';
  const agent = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(agent) || (/Macintosh/i.test(agent) && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(agent);
  const chromiumAndroid = android && /Chrome|Chromium|EdgA|SamsungBrowser|OPR/i.test(agent);
  if (!ios && !android) return;
  const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const state = read();
  // Chromium emits beforeinstallprompt only when installable; an old local marker can survive uninstall.
  if (installed() || (!chromiumAndroid && state.installed)) return;
  let deferred, panel, done = false;
  let ready = false;
  const onHome = () => location.pathname.replace(/\/$/, '') === HOME.replace(/\/$/, '');
  const remove = () => { if(panel) panel.remove(); panel = undefined; };
  const finish = (accepted) => { done = true; save(accepted ? {installed:true} : {dismissedAt:Date.now()}); remove(); };
  const style = document.createElement('style'); style.textContent =
    '#sa-install-offer{position:fixed;z-index:90;top:calc(env(safe-area-inset-top,0px) + 12px);left:50%;transform:translateX(-50%);box-sizing:border-box;width:min(440px,calc(100% - 24px));display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#fff;color:#152436;border:1px solid #D7E2EA;border-radius:16px;box-shadow:0 6px 24px #17273826;font:14px/1.45 system-ui,sans-serif;}#sa-install-offer p{flex-basis:100%;margin:2px 0 4px}#sa-install-offer strong{font-size:13px;font-weight:600}#sa-install-offer .sa-install-actions{display:flex;gap:4px;align-items:center;justify-content:flex-end;flex-wrap:wrap}#sa-install-offer button{font:600 14px system-ui;min-height:44px;border-radius:8px;padding:4px 8px;border:0;cursor:pointer}#sa-install-primary{background:#256D9D;color:#fff}#sa-install-dismiss{background:#EAF1F6;color:#253C50}@media(prefers-color-scheme:dark){#sa-install-offer{background:#182432;color:#F1F5F9;border-color:#34485A}#sa-install-dismiss{background:#24374A;color:#EAF1F6}}';
  document.head.append(style);
  const button = (label,id) => { const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;return b; };
  const render = () => {
    if (!ready || done || installed() || (chromiumAndroid && !deferred) || !onHome() || document.visibilityState === 'hidden') {remove();return;}
    if(panel) return;
    panel=document.createElement('aside');panel.id='sa-install-offer';panel.setAttribute('aria-label','Установить Student Agency');
    const title=document.createElement('strong');title.textContent='Student Agency';
    const desc=document.createElement('p');desc.textContent='Добавьте ярлык, чтобы быстро открывать приложение.';desc.hidden=true;
    const actions=document.createElement('div');actions.className='sa-install-actions';
    const dismiss=button('×','sa-install-dismiss');dismiss.setAttribute('aria-label','Не сейчас');dismiss.addEventListener('click',()=>finish(false));
    const action=button(deferred?'Установить':'Как установить','sa-install-primary');
    action.addEventListener('click',async()=>{
      if(deferred){
        const event=deferred;deferred=undefined;
        try {await event.prompt();const choice=await event.userChoice;finish(choice?.outcome==='accepted');return;}catch {}
      }
      desc.hidden=false;desc.textContent=ios?'В Safari нажмите «Поделиться», затем «На экран «Домой»».':'Откройте меню браузера ⋮ и выберите «Установить приложение» или «Добавить на главный экран».';
      action.hidden=true;
    });
    actions.append(action,dismiss);panel.append(title,desc,actions);document.body.append(panel);
  };
  window.addEventListener('beforeinstallprompt',(e)=>{e.preventDefault();deferred=e;remove();render();});
  window.addEventListener('appinstalled',()=>finish(true));
  document.addEventListener('visibilitychange',render);
  window.addEventListener('popstate',render);
  // Expo uses client-side history; only show on home, never interrupt forms/chats.
  setInterval(()=>{if(!done && ready)render();},1000);
  setTimeout(()=>{ready=true;render();},DELAY);
})();
