const { chromium } = require('playwright');
(async () => {
  const W = +process.argv[2] || 1440, H = +process.argv[3] || 900, tag = process.argv[4] || 'd';
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8080/', { waitUntil: 'load' }); await p.waitForTimeout(1800);
  // 1. hover floor 7 in the hero
  const sel = (await p.locator('#film-floors').isVisible()) ? '#film-floors' : '#hero-floors';
  const poly = p.locator(sel + ' polygon[data-floor="7"]');
  if (sel === '#hero-floors') { await p.evaluate(() => scrollTo(0, 300)); await p.waitForTimeout(300); }
  const bb2 = await poly.boundingBox();
  console.log(sel, 'floor7 box', JSON.stringify(bb2));
  await p.mouse.move(bb2.x + bb2.width * 0.6, bb2.y + bb2.height / 2); await p.waitForTimeout(400);
  console.log('tag:', (await p.locator('#ftag').innerText()).replace(/\n/g,' | '));
  await p.screenshot({ path: `${process.env.OUT || "shots"}/${tag}-hover.png` });
  // 2. click → floor plan
  await p.mouse.click(bb2.x + bb2.width * 0.6, bb2.y + bb2.height / 2); await p.waitForTimeout(1400);
  console.log('hash', await p.evaluate(() => location.hash));
  await p.screenshot({ path: `${process.env.OUT || "shots"}/${tag}-floor.png` });
  // hover a unit
  const u = p.locator('#plan-box .unit').nth(2); const ub = await u.boundingBox();
  await p.mouse.move(ub.x + ub.width / 2, ub.y + ub.height / 2); await p.waitForTimeout(300);
  console.log('tip:', await p.locator('#utip').innerText());
  await p.screenshot({ path: `${process.env.OUT || "shots"}/${tag}-floor-hover.png` });
  // 3. click unit → apartment
  await p.mouse.click(ub.x + ub.width / 2, ub.y + ub.height / 2); await p.waitForTimeout(1200);
  console.log('hash', await p.evaluate(() => location.hash));
  await p.screenshot({ path: `${process.env.OUT || "shots"}/${tag}-apt.png` });
  // back button twice
  await p.goBack(); await p.waitForTimeout(800); console.log('back →', await p.evaluate(() => location.hash), await p.locator('#fp-title').innerText());
  await p.goBack(); await p.waitForTimeout(800); console.log('back →', JSON.stringify(await p.evaluate(() => location.hash)));
  // filters on floor 12
  await p.goto('http://localhost:8080/#floor/12', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.selectOption('#f-type', '2+1'); await p.check('#f-av'); await p.waitForTimeout(400);
  console.log('count:', await p.locator('#fp-count').innerText());
  await p.screenshot({ path: `${process.env.OUT || "shots"}/${tag}-filter.png` });
  await p.click('#fp-up'); await p.waitForTimeout(700); console.log('up →', await p.evaluate(() => location.hash));
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
  await b.close();
})();
