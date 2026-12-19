const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const w of [360, 768, 1024, 1280, 1440, 1920]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto('http://localhost:8080/', { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
    await p.addStyleTag({ content: '#hero-floors .fl{stroke:#ff2d2d!important;stroke-width:1!important;fill:rgba(255,0,0,.0)!important} #hero-floors .fl:nth-child(odd){fill:rgba(255,0,0,.18)!important}' });
    const box = await p.locator('#hero-floors').boundingBox();
    // crop to the tower's middle third so the slab lines are visible
    const t = await p.evaluate(() => { const r = document.querySelector('#hero-floors polygon[data-floor="9"]').getBoundingClientRect(); const r1 = document.querySelector('#hero-floors polygon[data-floor="1"]').getBoundingClientRect(); const r16 = document.querySelector('#hero-floors polygon[data-floor="16"]').getBoundingClientRect(); return { x: r.x, w: r.width, top: r16.top + scrollY, bot: r1.bottom + scrollY }; });
    const cw = Math.min(w, Math.max(t.w * 1.25, 200));
    await p.screenshot({ path: `${process.env.OUT || "shots"}/align-${w}.png`, fullPage: true, clip: { x: Math.max(0, t.x + t.w / 2 - cw / 2), y: t.top - 10, width: cw, height: Math.min(t.bot - t.top + 20, 1400) } });
    console.log(w, 'tower', Math.round(t.w), 'x', Math.round(t.bot - t.top));
    await p.close();
  }
  await b.close();
})();
