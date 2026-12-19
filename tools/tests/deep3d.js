const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const href = await p.getAttribute('#int-3d', 'href'); console.log('link', href);
  await p.click('#int-3d'); await p.waitForTimeout(5000);
  console.log('hash', await p.evaluate(() => location.hash), '3d visible', await p.isVisible('#ap-3d'), 'canvas', await p.locator('#m3d canvas').count());
  await p.locator('#ap-3d').screenshot({ path: (process.env.OUT || 'shots') + '/deep3d.png' });
  console.log(errs.join('|') || 'no errors');
  await b.close();
})();
