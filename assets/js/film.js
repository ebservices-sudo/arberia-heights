/* Arbëria Heights: the scroll film in the hero (desktop only).
 * Phase A (0 to 0.205): the hero photo pushes in toward the 12th-floor balcony.
 * A warm bloom covers the hand-over to the video.
 * Phase B (0.205 to 1): the video scrubs from the facade, through the balcony door, into the living room.
 * Engineering: video fetched as a streamed Blob (works on hosts without Range support), the displayed
 * time eases toward the scroll with a frame-rate-independent lerp, seeks are gated so they never pile up,
 * DOM writes only happen on change, and the loop rests when converged or off-screen. */
(function () {
  'use strict';
  var doc = document, $ = function (s) { return doc.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(doc.querySelectorAll(s)); };
  // MUST match the media query in site.css character for character
  var SCRUB_Q = '(min-width: 721px) and (prefers-reduced-motion: no-preference) and (orientation: landscape) and (pointer: fine), (min-width: 721px) and (prefers-reduced-motion: no-preference) and (orientation: landscape) and (min-height: 561px), (min-width: 1025px) and (prefers-reduced-motion: no-preference) and (orientation: portrait) and (pointer: fine)';
  var VIDEO_URL = 'assets/film.mp4', VIDEO_BYTES = 6812919;
  var HAND = 0.205;                 // progress where the photo hands over to the video
  var PUSH = 1.18;                  // extra scale reached by the photo push

  var film = $('#film'); if (!film) return;
  var stage = $('#film-stage'), push = $('#film-push'), video = $('#film-video'), bloom = $('.film-bloom');
  var copy = $('#film-copy'), hint = $('#film-hint'), bar = $('#film-bar'), ring = $('#film-ring'), floors = $('#film-floors'), fallback = $('.film-fallback');
  var bands = $$('.film-bands .band').map(function (el) {
    var t = el.querySelector('.band-t'), words = t.textContent.trim().split(/\s+/);
    var full = t.textContent.trim().replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; });
    t.innerHTML = '<span class="sr">' + full + '</span>' + words.map(function (w) { return '<span class="w" aria-hidden="true"><span>' + w + '</span></span>'; }).join(' ');
    return { el: el, a: +el.dataset.a, b: +el.dataset.b, op: -1, k: -1, words: Array.prototype.slice.call(t.querySelectorAll('.w > span')) };
  });

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var smooth = function (p, a, b) { var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- progress through the pinned section ---------- */
  var top = 0, range = 1;
  function measure() { var r = film.getBoundingClientRect(); top = r.top + scrollY; range = Math.max(1, film.offsetHeight - innerHeight); }
  function progress() { return clamp((scrollY - top) / range, 0, 1); }

  /* ---------- video: streamed Blob with an honest ring ---------- */
  var ready = false, failed = false, started = false;
  function startFetch() {
    if (started) return; started = true;
    loadBlob().catch(fail);
  }
  function loadBlob() {
    var ctrl = new AbortController(), dog = setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(VIDEO_URL, { signal: ctrl.signal, priority: 'low' }).then(function (res) {
      if (!res.ok || !res.body) throw new Error('video ' + res.status);
      var total = Number(res.headers.get('Content-Length')) || VIDEO_BYTES, reader = res.body.getReader(), chunks = [], got = 0, last = 0;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) return;
          clearTimeout(dog); dog = setTimeout(function () { ctrl.abort(); }, 20000);
          chunks.push(r.value); got += r.value.length;
          var now = performance.now();
          if (now - last > 100) { last = now; ring.style.setProperty('--ld', Math.round(126 * (1 - Math.min(1, got / total)))); }
          return pump();
        });
      }
      return pump().then(function () {
        clearTimeout(dog);
        ring.style.setProperty('--ld', 0);
        video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
        video.load();
        video.addEventListener('loadeddata', function () { ready = true; ring.classList.add('done'); kick(); }, { once: true });
      });
    });
  }
  function fail() { failed = true; ring.classList.add('done'); fallback.style.backgroundImage = "url('assets/img/film-end-1920.jpg')"; kick(); }
  video.addEventListener('error', function () { seekBusy = false; pending = null; if (!ready) fail(); });

  /* ---------- gated seeks ---------- */
  var seekBusy = false, pending = null;
  function seek(t) {
    if (!ready || !video.duration) return;
    if (seekBusy) { pending = t; return; }
    if (Math.abs(video.currentTime - t) < 0.01) return;
    seekBusy = true; video.currentTime = t;
  }
  video.addEventListener('seeked', function () { seekBusy = false; if (pending !== null) { var t = pending; pending = null; seek(t); } });

  /* ---------- the drive loop (eases, writes only on change, rests) ---------- */
  var target = 0, shown = 0, raf = 0, lastT = 0, onScreen = true;
  var cache = {};
  function set(el, prop, val, key) { key = key || prop; var k = el.__c || (el.__c = {}); if (k[key] !== val) { k[key] = val; el.style.setProperty(prop, val); } }
  function render(p) {
    // phase A: the photo push toward the balcony
    var e = smooth(p, 0, HAND);
    set(push, 'transform', 'scale(' + (1 + PUSH * e * e * (0.6 + 0.4 * e)).toFixed(4) + ')');
    var vOp = failed ? 0 : (ready ? smooth(p, HAND - 0.004, HAND + 0.004) : 0);
    set(video, 'opacity', vOp.toFixed(3));
    if (failed) set(fallback, 'opacity', smooth(p, HAND - 0.02, HAND + 0.02).toFixed(3));
    var bl = Math.max(0, 1 - Math.abs(p - HAND) / 0.04); bl = Math.pow(bl, 1.35) * 0.96;
    set(bloom, 'opacity', bl.toFixed(3));
    var out = 1 - smooth(p, 0.0, 0.055);
    set(copy, 'opacity', out.toFixed(3)); set(copy, 'transform', 'translateY(' + (30 * (1 - out)).toFixed(1) + 'px)');
    set(hint, 'opacity', (1 - smooth(p, 0, 0.02)).toFixed(3));
    var fOp = 1 - smooth(p, 0.004, 0.025);
    set(floors, 'opacity', fOp.toFixed(3)); floors.style.pointerEvents = fOp > 0.9 ? '' : 'none';
    copy.style.pointerEvents = out > 0.6 ? '' : 'none';
    set(bar, 'transform', 'scaleX(' + p.toFixed(4) + ')');
    // video time
    if (ready && p >= HAND - 0.015) seek(clamp((p - HAND) / (1 - HAND), 0, 1) * (video.duration - 0.05));
    // caption bands, paced in scroll distance with eased edges
    bands.forEach(function (b, i) {
      var f = Math.min(0.025, (b.b - b.a) / 3);
      var op = smooth(p, b.a, b.a + f) * (i === bands.length - 1 ? 1 : 1 - smooth(p, b.b - f, b.b));
      var k = clamp((p - b.a) / 0.03, 0, 1);
      op = Math.round(op * 1000) / 1000; k = Math.round(k * 125) / 125;
      if (op !== b.op) { b.op = op; b.el.style.opacity = op; b.el.style.transform = 'translateY(' + ((1 - op) * 24).toFixed(1) + 'px)'; b.el.classList.toggle('live', op > 0.6); }
      if (k !== b.k) { b.k = k; b.words.forEach(function (w, j) { var kk = clamp(k * 1.6 - j * 0.09, 0, 1); w.style.transform = 'translateY(' + ((1 - kk) * 105).toFixed(1) + '%)'; }); }
    });
  }
  function tick(now) {
    raf = 0;
    var dt = Math.min(100, now - (lastT || now)); lastT = now;
    shown += (target - shown) * (1 - Math.pow(1 - 0.14, dt / 16.667));
    if (Math.abs(target - shown) < 0.0004) { shown = target; lastT = 0; }
    else if (onScreen) raf = requestAnimationFrame(tick);
    render(shown);
  }
  function kick() { if (!raf && on) raf = requestAnimationFrame(tick); }
  function onScroll() { target = progress(); kick(); }

  /* ---------- live gate: arm and disarm with the media query ---------- */
  var on = false, io = null;
  var mql = matchMedia(SCRUB_Q);
  function enable() {
    if (on) return; on = true;
    measure(); target = shown = progress();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    io = io || new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) kick(); }, { rootMargin: '200px' });
    io.observe(film);
    // the poster wins the bandwidth race; the film streams in after it
    var img = $('.film-poster');
    if (img.complete) setTimeout(startFetch, 300); else { img.addEventListener('load', function () { setTimeout(startFetch, 300); }, { once: true }); setTimeout(startFetch, 4000); }
    bands.forEach(function (b) { b.op = -1; b.k = -1; });
    render(shown); kick();
  }
  function disable() {
    if (!on) return; on = false;
    removeEventListener('scroll', onScroll); removeEventListener('resize', onResize);
    if (raf) cancelAnimationFrame(raf); raf = 0;
    if (io) io.unobserve(film);
  }
  function onResize() { measure(); onScroll(); }
  function apply() { if (mql.matches) enable(); else disable(); }
  mql.addEventListener('change', apply);
  addEventListener('load', function () { if (on) { measure(); onScroll(); } });
  apply();
  window.__film = { progress: function () { return shown; }, ready: function () { return ready; }, failed: function () { return failed; } };
})();
