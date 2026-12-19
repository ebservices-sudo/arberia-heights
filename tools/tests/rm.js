const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/', { waitUntil: 'load' }); await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const op = s => getComputedStyle(document.querySelector(s)).opacity;
    return { reveal: op('#types .sh'), gal: getComputedStyle(document.querySelector('.gal .g0 > picture')).clipPath, fill: getComputedStyle(document.querySelector('#tl-fill')).transform, anim: getComputedStyle(document.querySelector('#hero-stage')).animationName };
  });
  console.log(JSON.stringify(r));
  // form submit
  await p.fill('input[name=name]', 'Test'); await p.fill('input[name=phone]', '044 000 000');
  await p.click('#form button[type=submit]'); await p.waitForTimeout(200);
  console.log('form ok visible:', await p.isVisible('#fok'), await p.innerText('#fok'));
  // lightbox keyboard
  await p.click('.gal .g1'); await p.waitForTimeout(250); await p.keyboard.press('ArrowRight'); console.log('lb', await p.innerText('#lb-count')); await p.keyboard.press('Escape'); await p.waitForTimeout(100); console.log('lb hidden', await p.isHidden('#lb'));
  // overflow check at 360
  await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(300);
  console.log('scrollWidth@360', await p.evaluate(() => document.documentElement.scrollWidth));
  console.log(errs.join('|') || 'no errors');
  await b.close();
})();
