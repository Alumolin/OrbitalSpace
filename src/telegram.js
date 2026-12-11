export function connectTelegram(onActivity) {
  const inside = /(?:^|[?#&])tgWebApp(?:Platform|Data|Version)=/.test(location.search+location.hash);
  if (!inside && !window.Telegram?.WebApp) return;
  const initialize = () => {
    const app=window.Telegram?.WebApp;
    if (!app) return;
    app.ready();
    app.expand();
    if (app.isVersionAtLeast?.('7.7')) app.disableVerticalSwipes?.();
    const updateInsets=()=>{
      for (const side of ['top','bottom','left','right']) {
        const inset=(app.safeAreaInset?.[side]??0)+(app.contentSafeAreaInset?.[side]??0);
        document.documentElement.style.setProperty('--tg-'+side,inset+'px');
      }
    };
    if (app.isVersionAtLeast?.('8.0')) {
      app.onEvent('safeAreaChanged',updateInsets);
      app.onEvent('contentSafeAreaChanged',updateInsets);
      app.onEvent('activated',()=>onActivity(true));
      app.onEvent('deactivated',()=>onActivity(false));
      updateInsets();
      onActivity(app.isActive!==false);
    }
  };
  if(window.Telegram?.WebApp) initialize();
  else {
    const script=document.createElement('script');
    script.src='https://telegram.org/js/telegram-web-app.js';
    script.async=true;
    script.onload=initialize;
    document.head.append(script);
  }
}

export async function toggleFullscreen() {
  const app=window.Telegram?.WebApp;
  if(app?.isVersionAtLeast?.('8.0') && app.requestFullscreen){
    if(app.isFullscreen) app.exitFullscreen();
    else app.requestFullscreen();
  } else if(document.fullscreenElement) await document.exitFullscreen();
  else if(document.querySelector('.app').requestFullscreen) await document.querySelector('.app').requestFullscreen();
  else throw new Error('Fullscreen API unavailable');
}
