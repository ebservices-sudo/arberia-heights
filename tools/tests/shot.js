const { chromium } = require('playwright');
(async () => {
  const [,, w, h, out, hash, full] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('http://localhost:8080/' + (hash || ''), { waitUntil: 'load' });
  await p.waitForTimeout(1800);
  if (full === 'full') {
    const H = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < H; y += 500) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120); }
    await p.waitForTimeout(1200);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  }
  await p.screenshot({ path: out, fullPage: full === 'full' });
  console.log(errs.join('\n') || 'no console errors');
  await b.close();
})();
