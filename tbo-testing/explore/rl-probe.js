const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
  await p.goto('https://sit.bhaskardev.in/register'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(2000);
  const dump = async () => p.evaluate(() => [...document.querySelectorAll('input,select,textarea,button,a[role=button],[role=radio],[role=dialog]')].filter(e=>e.offsetParent||e.type==='checkbox'||e.type==='radio').map(e => `${e.tagName} id=${e.id} name=${e.name||''} type=${e.type||''} ph=${e.placeholder||''} max=${e.maxLength||''} aria=${e.getAttribute('aria-label')||''} dis=${e.disabled} txt=${(e.innerText||'').trim().slice(0,50)}`).join('\n'));
  console.log(await dump());
  console.log('---TEXT---\n' + (await p.locator('body').innerText()).slice(0, 3000));
  await p.screenshot({ path: process.env.TEMP + '/rl/reg.png', fullPage: true });
  await p.getByRole('radio', { name: /Individual/ }).click().catch(e=>console.log('noind', e.message));
  await p.waitForTimeout(800); console.log('---AFTER IND---\n' + await dump());
  await p.getByRole('button', { name: 'Log in', exact: true }).click(); await p.locator('#username').waitFor({timeout:20000});
  console.log('LOGIN URL', p.url()); console.log(await dump()); console.log((await p.locator('body').innerText()).slice(0,1500));
  await p.screenshot({ path: process.env.TEMP + '/rl/login.png', fullPage: true });
  await b.close();
})();
