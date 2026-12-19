const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8080/', { waitUntil: 'load' }); await p.waitForFunction(() => window.__film && (window.__film.ready() || window.__film.failed()), null, { timeout: 60000 }); await p.waitForTimeout(800);
  console.log('ready', await p.evaluate(() => window.__film && window.__film.ready()));
  await p.screenshot({ path: (process.env.OUT || 'shots') + '/live-film-00.png' });
  // hover a floor at rest
  const bb = await p.locator('#film-floors polygon[data-floor="10"]').boundingBox();
  await p.mouse.move(bb.x + bb.width * .5, bb.y + bb.height / 2); await p.waitForTimeout(450);
  await p.screenshot({ path: (process.env.OUT || 'shots') + '/live-film-hover.png' });
  await p.mouse.move(5, 500);
  const H = await p.evaluate(() => document.getElementById('film').offsetHeight - innerHeight);
  const top = await p.evaluate(() => document.getElementById('film').getBoundingClientRect().top + scrollY);
  for (const pr of [0.1, 0.19, 0.205, 0.24, 0.35, 0.5, 0.62, 0.78, 0.9, 1.0]) {
    await p.evaluate(y => scrollTo(0, y), Math.round(top + pr * H)); await p.waitForTimeout(1600);
    await p.screenshot({ path: `${process.env.OUT || "shots"}/live-film-${String(Math.round(pr * 1000)).padStart(4, '0')}.png` });
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
