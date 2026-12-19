const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  await p.goto('http://localhost:8080/#apartment/A-12-03', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#ap-pdf')]);
  const path = (process.env.OUT || 'shots') + '/' + dl.suggestedFilename(); await dl.saveAs(path);
  console.log('saved', path, require('fs').statSync(path).size, 'bytes');
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
