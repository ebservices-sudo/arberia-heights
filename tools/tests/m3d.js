const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  for (const id of ['A-12-03', 'A-15-03', 'A-03-02']) {
    await p.goto('http://localhost:8080/#apartment/' + id, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    await p.click('#tab-3d'); await p.waitForTimeout(800);
    await p.locator('#m3d').screenshot({ path: `${process.env.OUT || "shots"}/m3d-${id}-intro.png` });
    await p.waitForTimeout(3500);
    await p.locator('#m3d').screenshot({ path: `${process.env.OUT || "shots"}/m3d-${id}.png` });
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
