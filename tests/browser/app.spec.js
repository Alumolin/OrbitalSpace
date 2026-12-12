import { test, expect } from '@playwright/test';

const frozenFrames=async page=>{
  const canvas=page.locator('#viewport > canvas').first();
  await expect(canvas).toBeVisible();
  await expect(page.locator('#renderError')).toBeHidden();
  return canvas;
};

test('loads and renders all eleven scenes without WebGL shader or resource errors',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  await page.goto('/');
  await frozenFrames(page);
  const systems=['solar','earth','jupiter','saturn','uranus','neptune','trappist','alpha','kepler','black','pulsar'];
  await expect(page.locator('#system option')).toHaveCount(systems.length);
  await page.locator('#settingsTab').click();
  await page.locator('#quality').selectOption('low');
  for(const value of systems){
    await page.locator('#system').selectOption(value);
    await expect(page.locator('h1')).not.toBeEmpty();
    await page.waitForTimeout(150);
    await expect(page.locator('#renderError')).toBeHidden();
  }
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test('controls time, true scale, Moon demos, independent spin and quizzes',async({page})=>{
  await page.goto('/');
  await frozenFrames(page);
  await page.locator('#system').selectOption('earth');
  await page.locator('#settingsTab').click();
  await page.locator('#scale').selectOption('real');
  await expect(page.locator('#scaleBadge')).toHaveText('Реальный масштаб');
  await page.locator('#solarEclipse').click();
  await expect(page.locator('#eclipseStatus')).toContainText('Солнечное затмение');
  await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','true');
  await page.locator('#lunarEclipse').click();
  await expect(page.locator('#eclipseStatus')).toContainText('Лунное затмение');
  await page.locator('#experiment').check();
  await page.locator('#spin').fill('1');
  await expect(page.locator('#spinValue')).toHaveText('10×');
  await expect(page.locator('#spinHint')).toContainText('Экспериментальный период');
  await page.locator('#reverse').click();
  await expect(page.locator('#reverse')).toHaveAttribute('aria-pressed','true');
  const time=await page.locator('#clock').textContent();
  await page.locator('#pause').click();
  await expect.poll(()=>page.locator('#clock').textContent()).not.toBe(time);
  await page.locator('#moons').uncheck();
  await page.locator('#objectsTab').click();
  await expect(page.locator('#object option')).toHaveCount(1);
  await page.locator('#lessonsTab').click();
  await expect(page.locator('#lesson option')).toHaveCount(10);
  await page.locator('#quiz button').first().click();
  await expect(page.locator('#quiz [role=status]')).toContainText('Верно');
  await page.locator('#lesson').selectOption('7');
  await page.locator('#lessonDemo').click();
  await expect(page.locator('#system')).toHaveValue('black');
  await page.locator('#settingsTab').click();
  await expect(page.locator('#horizon')).toBeChecked();
  await page.locator('#language').click();
  await expect(page.locator('h1')).toHaveText('Light around a black hole');
});

test('phone viewport fits and zoom changes the rendered scene',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const page=await context.newPage();
  await page.goto('/');
  const canvas=await frozenFrames(page);
  await page.locator('#pause').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  const before=await canvas.screenshot();
  await page.locator('#zoomIn').click();
  await page.waitForTimeout(220);
  expect(Buffer.compare(before,await canvas.screenshot())).not.toBe(0);
  await page.locator('#top').click();
  await page.locator('#system').selectOption('uranus');
  await expect(page.locator('#object')).toHaveValue('uranus');
  await page.setViewportSize({width:844,height:390});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(844);
  await context.close();
});

test('Telegram launch calls the SDK and suspends model time while inactive',async({page})=>{
  let loaded=false;
  await page.route('https://telegram.org/js/telegram-web-app.js',route=>{
    loaded=true;
    return route.fulfill({contentType:'application/javascript',body:`
      const events = {};
      window.sdkState = { ready:0, expand:0, fullscreen:0, shared:null, events };
      window.Telegram = { WebApp: {
        isActive:true, isVersionAtLeast:()=>true,
        ready:()=>window.sdkState.ready++, expand:()=>window.sdkState.expand++,
        safeAreaInset:{top:19}, contentSafeAreaInset:{top:8},
        disableVerticalSwipes:()=>{}, onEvent:(key,fn)=>events[key]=fn,
        requestFullscreen:()=>window.sdkState.fullscreen++,
        openTelegramLink:url=>{window.sdkState.shared=url;},
      }};
    `});
  });
  await page.goto('/#tgWebAppPlatform=android&tgWebAppVersion=8.0');
  await expect.poll(()=>page.evaluate(()=>window.sdkState?.ready)).toBe(1);
  expect(loaded).toBe(true);
  expect(await page.evaluate(()=>window.sdkState.expand)).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--tg-top'))).toBe('27px');
  await page.locator('#full').click();
  expect(await page.evaluate(()=>window.sdkState.fullscreen)).toBe(1);
  await expect(page.locator('#share')).toHaveAccessibleName('Поделиться планетарием');
  await page.locator('#share').click();
  const shared=new URL(await page.evaluate(()=>window.sdkState.shared));
  expect(shared.origin+shared.pathname).toBe('https://t.me/share/url');
  expect(shared.searchParams.get('url')).toBe('https://t.me/OrbitalSpace_bot?startapp');
  expect(shared.searchParams.get('text')).toContain('планетарий');
  await page.evaluate(()=>window.sdkState.events.deactivated());
  const frozen=await page.locator('#clock').textContent();
  await page.waitForTimeout(350);
  expect(await page.locator('#clock').textContent()).toBe(frozen);
  await page.evaluate(()=>window.sdkState.events.activated());
  await expect.poll(()=>page.locator('#clock').textContent()).not.toBe(frozen);
});

test('share button uses a localized Telegram sharing link in a regular browser',async({page})=>{
  await page.addInitScript(()=>{window.open=(url)=>{window.sharedUrl=url;};});
  await page.goto('/?lang=en');
  await expect(page.locator('#share')).toHaveAccessibleName('Share planetarium');
  await page.locator('#share').click();
  const url=new URL(await page.evaluate(()=>window.sharedUrl));
  expect(url.origin+url.pathname).toBe('https://t.me/share/url');
  expect(url.searchParams.get('url')).toBe('https://t.me/OrbitalSpace_bot?startapp');
  expect(url.searchParams.get('text')).toContain('free interactive 3D planetarium');
});
