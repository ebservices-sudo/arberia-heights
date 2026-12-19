const { chromium, devices } = require('playwright');
const U = process.argv[2] || 'http://localhost:8080/';
(async () => {
  const b = await chromium.launch();
  for (const name of ['iPhone 13', 'Pixel 7']) {
    const ctx = await b.newContext({ ...devices[name] });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(U + '?v=' + Date.now(), { waitUntil: 'load' });
    await p.waitForFunction(() => window.__film && (window.__film.ready() || window.__film.failed()), null, { timeout: 60000 });
    await p.waitForTimeout(800);
    const tag = name.replace(/ /g, '');
    console.log(name, 'film', await p.evaluate(() => getComputedStyle(document.getElementById('film')).display), 'ready', await p.evaluate(() => window.__film.ready()));
    await p.addStyleTag({ content: '#film-floors .fl:nth-child(odd){fill:rgba(255,0,0,.25)!important}' });
    await p.screenshot({ path: `${process.env.OUT || "shots"}/pf-${tag}-align.png` });
    await p.addStyleTag({ content: '#film-floors .fl:nth-child(odd){fill:transparent!important}' });
    const H = await p.evaluate(() => document.getElementById('film').offsetHeight - innerHeight);
    for (const pr of [0, 0.12, 0.35, 0.62, 0.9, 1]) {
      await p.evaluate(y => scrollTo(0, y), Math.round(pr * H)); await p.waitForTimeout(1500);
      await p.screenshot({ path: `${process.env.OUT || "shots"}/pf-${tag}-${Math.round(pr * 100)}.png` });
    }
    // tap a floor at rest
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1200);
    const bb = await p.locator('#film-floors polygon[data-floor="9"]').boundingBox();
    await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(1500);
    console.log(' tap floor 9 →', await p.evaluate(() => location.hash));
    console.log(' issues:', errs.join(' | ') || 'none');
    await ctx.close();
  }
  await b.close();
})();
