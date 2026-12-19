const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const name of ['iPhone 13', 'Pixel 7']) {
    const ctx = await b.newContext({ ...devices[name] });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
    p.on('requestfailed', r => errs.push('reqfail ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
    await p.goto('http://localhost:8080/?v=' + Date.now(), { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const st = await p.evaluate(() => ({
      w: innerWidth, h: innerHeight,
      film: getComputedStyle(document.getElementById('film')).display, hero: getComputedStyle(document.querySelector('.hero')).display,
      scrollH: document.body.scrollHeight, scrollW: document.documentElement.scrollWidth,
      heroImg: document.querySelector('.hero-img').currentSrc, heroImgH: document.querySelector('.hero-img').getBoundingClientRect().height,
      flist: document.querySelectorAll('#flist button').length, navTuck: document.getElementById('nav').className
    }));
    console.log(name, JSON.stringify(st));
    await p.screenshot({ path: `${process.env.OUT || "shots"}/phone-${name.replace(/ /g, '')}-top.png` });
    // scroll through the page with touch-like steps
    for (let y = 0; y < st.scrollH; y += 700) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
    // tap a floor in the list → plan → apartment → 3D
    await p.locator('#flist button[data-floor="12"]').tap(); await p.waitForTimeout(1500);
    console.log(' floor', await p.evaluate(() => location.hash), 'units', await p.locator('#ulist button').count());
    await p.screenshot({ path: `${process.env.OUT || "shots"}/phone-${name.replace(/ /g, '')}-floor.png` });
    await p.locator('#ulist button').first().tap(); await p.waitForTimeout(1500);
    console.log(' apt', await p.evaluate(() => location.hash));
    await p.screenshot({ path: `${process.env.OUT || "shots"}/phone-${name.replace(/ /g, '')}-apt.png` });
    await p.locator('#tab-3d').tap(); await p.waitForTimeout(4000);
    console.log(' 3d canvas', await p.locator('#m3d canvas').count(), await p.locator('#m3d').innerText());
    await p.screenshot({ path: `${process.env.OUT || "shots"}/phone-${name.replace(/ /g, '')}-3d.png` });
    console.log(' issues:', errs.length ? '\n  ' + errs.join('\n  ') : 'none');
    await ctx.close();
  }
  await b.close();
})();
