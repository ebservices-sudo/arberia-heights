/* Arbëria Heights: page logic. Plain JS, no framework. Reads window.SITE (config.js),
 * apartments.json and window.Plans (plans.js). */
(function () {
  'use strict';
  var S = window.SITE, P = window.Plans;
  var doc = document, $ = function (s, r) { return (r || doc).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  doc.documentElement.classList.add('js');

  var EUR = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var eur = function (n) { return '\u20AC' + EUR.format(n); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var get = function (path) { return path.split('.').reduce(function (o, k) { return o && o[k]; }, S); };
  var ICON = {
    area: '<svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12"/><path d="M2 6h3M6 2v3"/></svg>',
    floor: '<svg viewBox="0 0 16 16"><path d="M2 14h12M3 14V5l5-3 5 3v9M6 14V9h4v5"/></svg>',
    bed: '<svg viewBox="0 0 16 16"><path d="M1.5 12.5v-8M1.5 9.5h13v3M14.5 9.5V8a2 2 0 0 0-2-2H7v3.5"/><rect x="3" y="6.5" width="2.6" height="2" rx=".6"/></svg>',
    bath: '<svg viewBox="0 0 16 16"><path d="M1.5 8.5h13v1.5a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3zM3.5 8.5V3.6a1.6 1.6 0 0 1 3 -.6M4.5 13l-1 1.5M11.5 13l1 1.5"/></svg>',
    arrow: '<svg viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    chev: '<svg class="arr" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>',
    check: '<svg viewBox="0 0 16 16"><path d="M3 8.5l3 3 7-7"/></svg>'
  };
  function pic(name, sizes, widths, alt, cls, eager) {
    widths = widths || [640, 1024, 1600];
    var set = function (ext) { return widths.map(function (w) { return 'assets/img/' + name + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', '); };
    var mid = widths[Math.floor(widths.length / 2)];
    return '<picture><source type="image/avif" srcset="' + set('avif') + '" sizes="' + sizes + '"><source type="image/webp" srcset="' + set('webp') + '" sizes="' + sizes + '">' +
      '<img src="assets/img/' + name + '-' + mid + '.jpg" alt="' + esc(alt || '') + '"' + (cls ? ' class="' + cls + '"' : '') + (eager ? '' : ' loading="lazy"') + ' decoding="async"></picture>';
  }
  var IMGW = { bluehour: [960, 1440, 2048, 2560, 3200], 'progress-1': [640, 960, 1280, 1920], 'progress-2': [640, 960, 1280, 1920], 'progress-3': [640, 960, 1280, 1920], 'project-1': [640, 960, 1280, 1920], 'project-2': [640, 960, 1280, 1920], 'project-3': [640, 960, 1280, 1920], balcony: [640, 1024, 1600, 2048, 2560], lobby: [640, 1024, 1600, 2048, 2560], courtyard: [640, 1024, 1600, 2048, 2560] };
  var widthsOf = function (n) { return IMGW[n] || [640, 1024, 1600]; };
  var largest = function (n) { var w = widthsOf(n); return 'assets/img/' + n + '-' + w[w.length - 1] + '.webp'; };
  var ALT = {
    living: 'Living room with oak wall panelling and large windows', living2: 'Bright apartment living room with a dining table and city view',
    living3: 'Open living and dining room with large windows', kitchen: 'Kitchen in white and oak with matte black pendant lights',
    bedroom: 'Calm bedroom with an oak bed frame', bedroom2: 'Bedroom with a large window and soft light',
    bathroom: 'Bathroom with a glass shower and black fittings', bathroom2: 'White bathroom with a freestanding bathtub',
    balcony: 'Balcony view over Prishtina toward the Gërmia hills at sunset', bluehour: 'Arbëria Heights at blue hour with warm lights in the windows',
    lobby: 'The lobby entrance under the slim canopy', courtyard: 'The courtyard garden with a wooden playground and young trees',
    'progress-3': 'The building site in November 2026'
  };

  /* ---------- config → page ---------- */
  var root = doc.documentElement.style;
  Object.keys(S.colors).forEach(function (k) { root.setProperty('--' + k, S.colors[k]); });
  if (S.fonts) { root.setProperty('--f-head', "'" + S.fonts.heading + "', 'Inter', system-ui, sans-serif"); root.setProperty('--f-body', "'" + S.fonts.body + "', system-ui, sans-serif"); }
  $$('[data-c]').forEach(function (el) { var v = get(el.getAttribute('data-c')); if (v != null) el.textContent = v; });
  $$('[data-wm]').forEach(function (el) { el.textContent = S.project.wordmark[+el.getAttribute('data-wm')]; });
  $$('[data-tel]').forEach(function (a) { a.href = 'tel:' + S.contact.phoneHref; });
  $('#ct-mail').href = 'mailto:' + S.contact.email;
  var wa = function (text) { return 'https://wa.me/' + S.contact.whatsapp + '?text=' + encodeURIComponent(text); };
  $('#ct-wa').href = wa('Hello, I would like to visit the ' + S.project.name + ' sales office.');
  $('#dir-link').href = 'https://www.google.com/maps/dir/?api=1&destination=' + S.contact.map.lat + ',' + S.contact.map.lng;

  /* ---------- nav ---------- */
  var nav = $('#nav');
  var onScroll = function () { nav.classList.toggle('scrolled', scrollY > 8); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var dd = $('.dd'), ddBtn = $('.dd-btn');
  function ddSet(open) { dd.classList.toggle('open', open); ddBtn.setAttribute('aria-expanded', open); }
  ddBtn.addEventListener('click', function (e) { e.stopPropagation(); ddSet(!dd.classList.contains('open')); });
  dd.addEventListener('mouseenter', function () { if (finePointer.matches) ddSet(true); });
  dd.addEventListener('mouseleave', function () { if (finePointer.matches) ddSet(false); });
  doc.addEventListener('click', function (e) { if (!dd.contains(e.target)) ddSet(false); });
  dd.addEventListener('keydown', function (e) { if (e.key === 'Escape') { ddSet(false); ddBtn.focus(); } });
  var mBtn = $('#menu-btn'), mm = $('#mmenu');
  function mmSet(open) { mm.hidden = !open; mBtn.setAttribute('aria-expanded', open); mBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); doc.body.style.overflow = open ? 'hidden' : ''; doc.documentElement.classList.toggle('mm-open', open); mBtn.innerHTML = open ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6h16M2 14h16"/></svg>'; }
  mBtn.addEventListener('click', function () { mmSet(mm.hidden); });
  $$('#mmenu a').forEach(function (a) { a.addEventListener('click', function () { mmSet(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mm.hidden) { mmSet(false); mBtn.focus(); } });

  /* ---------- static sections from config ---------- */
  // key facts
  $('#facts').innerHTML = S.keyFacts.map(function (f) {
    return '<li class="reveal"><span class="n"' + (f.n != null ? ' data-count="' + f.n + '">0' : '>' + esc(f.text)) + '</span><span class="l">' + esc(f.label) + '</span></li>';
  }).join('');
  $('#facts').classList.add('stagger');

  // specs
  $('#specs').innerHTML = S.specs.map(function (s, i) { return '<li><span>' + String(i + 1).padStart(2, '0') + '</span>' + esc(s) + '</li>'; }).join('');
  // distances
  $('#dist').innerHTML = S.distances.map(function (d) { return '<li>' + esc(d[0]) + '<span>' + d[1] + ' min</span></li>'; }).join('');
  // progress
  var pr = S.progress;
  $('#tl').style.setProperty('--p', pr.percent / 100);
  $('#tl-steps').innerHTML = pr.steps.map(function (s) {
    var cls = s.state === 'done' ? 'done' : s.state === 'current' ? 'cur' : 'todo';
    return '<li class="' + cls + '"><div class="s">' + (s.state === 'done' ? ICON.check : '') + esc(s.t) + '</div><div class="n">' + (s.state === 'done' ? 'Done' : s.note ? esc(s.note) + (s.state === 'current' ? ', current' : '') : '&nbsp;') + '</div></li>';
  }).join('');
  $('#prog-photos').innerHTML = pr.photos.map(function (p) {
    return '<figure class="pcard"><div class="pimg img-r">' + pic(p.img, '(min-width: 760px) 33vw, 100vw', widthsOf(p.img), 'Building site, ' + p.date + ': ' + p.cap) + '</div><figcaption>' + esc(p.date) + '<span>' + esc(p.cap) + '</span></figcaption></figure>';
  }).join('');
  $('#prog-photos').classList.add('stagger');
  // developer
  $('#dev-about').textContent = S.developer.about;
  $('#dev-stats').innerHTML = S.developer.stats.map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('');
  $('#dev-cards').innerHTML = S.developer.projects.map(function (p) {
    return '<article class="card"><div class="cimg">' + pic(p.img, '(min-width: 1040px) 22vw, (min-width: 760px) 33vw, 100vw', widthsOf(p.img), p.name + ', a completed residential building in ' + p.place) + '</div>' +
      '<div class="cb"><div class="r1"><span>' + esc(p.name) + '</span><span class="pr">' + p.year + '</span></div><div class="r2">' + esc(p.place) + '</div>' +
      '<div class="r3"><span>' + ICON.floor + p.apartments + ' apartments</span><span>Completed ' + p.year + '</span></div></div></article>';
  }).join('');
  $('#dev-cards').classList.add('stagger');
  // interiors gallery
  var galItems = S.interiors.map(function (g) { return { src: largest(g.img), alt: g.alt, img: g.img }; });
  $('#gal').innerHTML = S.interiors.map(function (g, i) {
    var sizes = i === 0 ? '(min-width: 1280px) 1280px, 100vw' : '(min-width: 760px) 50vw, 50vw';
    return '<button class="g' + i + ' img-r" data-lb="gal" data-i="' + i + '" aria-label="Open image: ' + esc(g.alt) + '">' + pic(g.img, sizes, widthsOf(g.img), g.alt) + '</button>';
  }).join('');
  // footer columns
  var typeKeys = Object.keys(S.types);
  $('#foot-cols').innerHTML =
    '<div><h4>Apartments</h4><ul>' + typeKeys.map(function (k) { return '<li><a href="#choose/' + S.types[k].slug + '">' + esc(S.types[k].label) + '</a></li>'; }).join('') + '<li><a href="#choose">All floors</a></li></ul></div>' +
    '<div><h4>Building</h4><ul><li><a href="#building">Specifications</a></li><li><a href="#interiors">Interiors</a></li><li><a href="#location">Location</a></li><li><a href="#progress">Construction progress</a></li></ul></div>' +
    '<div><h4>Company</h4><ul><li><a href="#developer">' + esc(S.developer.name) + '</a></li><li><a href="#process">How buying works</a></li></ul></div>' +
    '<div><h4>Contact</h4><ul><li><a href="tel:' + S.contact.phoneHref + '">' + esc(S.contact.phone) + '</a></li><li><a href="mailto:' + S.contact.email + '">' + esc(S.contact.email) + '</a></li><li>' + esc(S.contact.office) + '</li><li>' + esc(S.contact.hours) + '</li></ul></div>';
  // form select + min date
  $('#form-type').insertAdjacentHTML('beforeend', typeKeys.map(function (k) { return '<option value="' + k + '">' + esc(S.types[k].label) + '</option>'; }).join(''));
  var tmr = new Date(Date.now() + 864e5); $('#form-date').min = tmr.toISOString().slice(0, 10);

  /* ---------- data ---------- */
  var APTS = [], BYID = {}, BYFLOOR = {};
  var state = { floor: null, type: '', minArea: 50, avail: false };

  fetch('apartments.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    APTS = d.apartments;
    APTS.forEach(function (a) { BYID[a.id] = a; (BYFLOOR[a.floor] = BYFLOOR[a.floor] || []).push(a); });
    buildDataViews();
    // the Interiors link opens a real available 3-bedroom in 3D
    var demo = APTS.filter(function (x) { return x.type === '3+1' && x.status === 'available'; }).sort(function (p, q) { return q.floor - p.floor; })[0];
    if (demo) $('#int-3d').href = '#apartment/' + demo.id + '/3d';
    route();
  }).catch(function (e) {
    $('#flist').innerHTML = '<li><p class="label" style="padding:16px 0">Apartment data could not load. Please refresh, or call ' + esc(S.contact.phone) + '.</p></li>';
    console.warn('apartments.json', e);
  });

  var floorsTop = function () { var a = []; for (var f = S.project.floors; f >= 1; f--) a.push(f); return a; };
  var availOn = function (f, type) { return (BYFLOOR[f] || []).filter(function (a) { return a.status === 'available' && (!type || a.type === type); }).length; };
  var typeBySlug = function (slug) { for (var k in S.types) if (S.types[k].slug === slug) return k; return ''; };

  function buildDataViews() {
    // dropdown
    $('#dd-panel').innerHTML = typeKeys.map(function (k) {
      var n = APTS.filter(function (a) { return a.type === k && a.status === 'available'; }).length;
      return '<a role="menuitem" href="#choose/' + S.types[k].slug + '">' + esc(S.types[k].label) + '<span>' + n + ' available</span></a>';
    }).join('') + '<a role="menuitem" class="all" href="#choose">All floors<span>' + APTS.filter(function (a) { return a.status === 'available'; }).length + ' available</span></a>';
    $$('#dd-panel a').forEach(function (a) { a.addEventListener('click', function () { ddSet(false); }); });

    // type cards
    $('#type-cards').innerHTML = typeKeys.map(function (k) {
      var t = S.types[k];
      return '<button class="card" data-type="' + t.slug + '" aria-label="' + esc(t.label + ', from ' + eur(t.from) + '. Show available ' + t.label + ' apartments') + '"><div class="cimg">' + pic(t.img, '(min-width: 1100px) 300px, (min-width: 760px) 50vw, 100vw', widthsOf(t.img), '') + '</div>' +
        '<div class="cb"><div class="r1"><span>' + esc(t.label) + '</span><span class="pr">from ' + eur(t.from) + '</span></div><div class="r2">' + esc(t.line) + '</div>' +
        '<div class="r3"><span>' + ICON.area + t.area[0] + '\u2013' + t.area[1] + ' m\u00B2</span><span>' + ICON.bed + t.beds + (t.beds > 1 ? ' bedrooms' : ' bedroom') + '</span><span>' + ICON.bath + t.baths + (t.baths > 1 ? ' bathrooms' : ' bathroom') + '</span></div>' +
        '<span class="cta">See available floors ' + ICON.arrow + '</span></div></button>';
    }).join('');
    $('#type-cards').classList.add('stagger');
    $$('#type-cards .card').forEach(function (c) { c.addEventListener('click', function () { go('#choose/' + c.dataset.type); }); });
    observe($('#type-cards'));

    drawFloorPolys($('#hero-floors'));
    var hav = $('#hero-av'); if (hav) hav.textContent = APTS.filter(function (a) { return a.status === 'available'; }).length;
    waveHint();
    buildExplorer();
    drawFloorPolys($('#sel-floors'));
    renderFloorList();
    renderProcess();
  }

  /* ---------- building: floor polygons + floor list ---------- */
  var SHORT = { '1+1': '1-bed', '2+1': '2-bed', '3+1': '3-bed', PH: 'Penthouse' };
  var cap = function (t) { return t[0].toUpperCase() + t.slice(1); };
  var lastPick = null;
  function drawFloorPolys(svg) {
    // a decorative copy (aria-hidden) stays out of the tab order; the floor list next to it is the keyboard path
    var hidden = svg.getAttribute('aria-hidden') === 'true';
    svg.innerHTML = S.hero.floors.map(function (pts, i) {
      var f = i + 1, av = availOn(f);
      return '<polygon class="fl' + (av ? '' : ' soldout') + '" data-floor="' + f + '" points="' + pts + '"' + (hidden ? ' tabindex="-1"' : ' tabindex="0" role="button" aria-label="Floor ' + f + ', ' + (av ? av + ' available' : 'sold out') + '"') + '/>';
    }).join('');
    $$('.fl', svg).forEach(function (p) {
      var f = +p.dataset.floor;
      p.addEventListener('mouseenter', function () { hotFloor(f, true); showTag(p, f); });
      p.addEventListener('mouseleave', function () { hotFloor(f, false); hideTag(); });
      p.addEventListener('click', function () { hideTag(); pickFloor(f, p); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickFloor(f, p); } });
      p.addEventListener('focus', function () { hotFloor(f, true); });
      p.addEventListener('blur', function () { hotFloor(f, false); });
    });
  }
  // remember where the click came from: the explorer opens out of that exact spot
  function pickFloor(f, el) {
    lastPick = { rect: el.getBoundingClientRect() };
    $$('.fl.pick').forEach(function (p) { p.classList.remove('pick'); });
    if (el.classList.contains('fl')) el.classList.add('pick');
    go('#floor/' + f);
  }
  // the tag that slides in beside a hovered floor: floor number, what is free, "View floor"
  var ftag = $('#ftag');
  function showTag(poly, f) {
    var r = poly.getBoundingClientRect(), list = BYFLOOR[f] || [], av = availOn(f, state.type);
    $('.ftag-n', ftag).textContent = f;
    $('.ftag-t', ftag).textContent = list.length + (P.layoutForFloor(f).id === 'P' ? ' penthouses' : ' apartments') + ' \u00B7 ' + (av ? av + (state.type ? ' ' + S.types[state.type].label : '') + ' available' : 'sold out');
    ftag.classList.add('on');
    var w = ftag.offsetWidth, h = ftag.offsetHeight, x = r.right + 18, y = r.top + r.height / 2 - h / 2;
    if (x + w > innerWidth - 12) x = r.left - w - 18;
    y = Math.max(12, Math.min(innerHeight - h - 12, y));
    var tf = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    ftag.style.setProperty('--tf', tf); ftag.style.transform = tf;
    ftag.classList.remove('in'); void ftag.offsetWidth; ftag.classList.add('in');
  }
  function hideTag() { ftag.classList.remove('on', 'in'); }
  addEventListener('scroll', function () { if (ftag.classList.contains('on')) hideTag(); }, { passive: true });
  // once per visit: the floors light up bottom to top, so it is obvious they can be clicked
  function waveHint() {
    if (reduce.matches || sessionStorage.getItem('ah-wave')) return;
    if ($('#top').classList.contains('intro')) { setTimeout(waveHint, 700); return; }
    setTimeout(function () {
      var svg = $('#hero-floors');
      if (!svg || scrollY > 40 || svg.getBoundingClientRect().height === 0) return;
      $$('.fl', svg).forEach(function (p, i) { p.style.setProperty('--d', (i * 0.055) + 's'); });
      svg.classList.add('wave'); sessionStorage.setItem('ah-wave', '1');
      setTimeout(function () { svg.classList.remove('wave'); }, 16 * 55 + 900);
    }, 2200);
  }
  function hotFloor(f, on) {
    $$('.fl[data-floor="' + f + '"]').forEach(function (p) { p.classList.toggle('hot', on); });
    var b = $('#flist button[data-floor="' + f + '"]'); if (b) b.classList.toggle('hot', on);
  }
  function renderFloorList() {
    var t = state.type;
    $('#flist-type').textContent = t ? S.types[t].label + ' available' : 'Available';
    $('#flist').innerHTML = floorsTop().map(function (f) {
      var av = availOn(f, t), L = P.layoutForFloor(f);
      var desc = L.id === 'P' ? 'Penthouses' : (BYFLOOR[f] || []).length + ' apartments';
      return '<li><button data-floor="' + f + '" aria-label="Floor ' + f + ', ' + av + ' available"><span class="fn">' + f + '</span><span class="fd">' + desc + '</span><span class="fa' + (av ? '' : ' zero') + '">' + (av ? av + ' available' : (t ? 'None' : 'Sold out')) + '</span>' + ICON.chev + '</button></li>';
    }).join('');
    $$('#flist button').forEach(function (b) {
      var f = +b.dataset.floor;
      b.addEventListener('click', function () { var poly = $('#sel-floors .fl[data-floor="' + f + '"]'); pickFloor(f, poly && poly.getBoundingClientRect().height ? poly : b); });
      b.addEventListener('mouseenter', function () { hotFloor(f, true); });
      b.addEventListener('mouseleave', function () { hotFloor(f, false); });
    });
    // highlight matching floors when a type is chosen
    $$('.fl').forEach(function (p) { p.classList.toggle('match', !!t && availOn(+p.dataset.floor, t) > 0); });
  }

  /* =====================================================================
     EXPLORER: opens out of the floor you clicked. Floor plan → apartment → 3D.
     ===================================================================== */
  var xp = $('#xp'), xpWin = $('#xp-win'), xpOpen = false, xpView = '', xpTrigger = null;
  var curFloor = 0, curApt = null, filt = { type: '', avail: false };
  var EASE = 'cubic-bezier(.76,0,.24,1)';
  var px = function (v) { return Math.round(v) + 'px'; };

  function buildExplorer() {
    $('#xp-floors').innerHTML = floorsTop().map(function (f) {
      return '<li><button data-floor="' + f + '" class="' + (availOn(f) ? '' : 'zero') + '" aria-label="Floor ' + f + '">' + f + '</button></li>';
    }).join('');
    $$('#xp-floors button').forEach(function (b) { b.addEventListener('click', function () { go('#floor/' + b.dataset.floor, true); }); });
    $('#xp-chips').innerHTML = '<button data-t="" aria-pressed="true">All</button>' + typeKeys.map(function (k) { return '<button data-t="' + k + '" aria-pressed="false">' + esc(S.types[k].label) + '</button>'; }).join('');
    $$('#xp-chips button').forEach(function (b) { b.addEventListener('click', function () { filt.type = b.dataset.t; applyXpFilters(); }); });
    $('#xp-av').addEventListener('change', function (e) { filt.avail = e.target.checked; applyXpFilters(); });
  }
  function rectOfFloor(f) {
    // a floor of the building that is on screen right now, to fly back into on close
    var els = $$('.fl[data-floor="' + f + '"]');
    for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.height > 2 && r.bottom > 0 && r.top < innerHeight) return r; }
    return null;
  }
  function insetOf(r) { return 'inset(' + px(r.top) + ' ' + px(innerWidth - r.right) + ' ' + px(innerHeight - r.bottom) + ' ' + px(r.left) + ' round 8px)'; }
  function openXp() {
    if (xpOpen) return;
    xpOpen = true; xpTrigger = doc.activeElement; xpView = '';
    xp.hidden = false; doc.documentElement.classList.add('xp-lock');
    preload3d(); cineNext = true;
    var r = lastPick && lastPick.rect; lastPick = null;
    if (!reduce.matches && xpWin.animate) {
      var from = r ? insetOf(r) : 'inset(30% 25% 30% 25% round 24px)';
      var gd = r ? 680 : 480; growEnd = performance.now() + gd;
      // transform + opacity run on the compositor: the model can be built during this without a single dropped frame
      var W0 = innerWidth, H0 = innerHeight, t0 = r ? 'translate(' + px(r.left) + ',' + px(r.top) + ') scale(' + Math.max(.02, r.width / W0).toFixed(4) + ',' + Math.max(.012, r.height / H0).toFixed(4) + ')' : 'translate(' + px(W0 * .2) + ',' + px(H0 * .25) + ') scale(.6,.5)';
      xpWin.style.transformOrigin = '0 0';
      xpWin.animate([{ transform: t0, opacity: r ? 1 : 0, borderRadius: '8px' }, { transform: 'none', opacity: 1, borderRadius: '0px' }], { duration: gd, easing: 'cubic-bezier(.65, 0, .25, 1)' });
      $('#xp-x').animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: gd + 200, easing: 'linear' });
    }
    setTimeout(function () { $('#xp-x').focus({ preventScroll: true }); }, 30);
  }
  function closeXp() {
    if (!xpOpen) return;
    xpOpen = false;
    var done = function () {
      xp.hidden = true; doc.documentElement.classList.remove('xp-lock'); close3d(); disposeFloor3d(); endCine(); xp.classList.remove('vfloor'); floorOpened = false; xpView = ''; curApt = null; curFloor = 0;
      $$('.fl.pick').forEach(function (p) { p.classList.remove('pick'); });
    };
    var r = curFloor && rectOfFloor(curFloor);
    if (reduce.matches || !xpWin.animate) done();
    else xpWin.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }, { clipPath: r ? insetOf(r) : 'inset(30% 25% 30% 25% round 24px)', opacity: r ? 0.6 : 0 }], { duration: r ? 520 : 360, easing: EASE }).onfinish = done;
    if (xpTrigger && xpTrigger.focus && xpTrigger !== doc.body) xpTrigger.focus({ preventScroll: true });
  }
  function exitXp() { history.replaceState(null, '', location.pathname + location.search); route(); }
  $('#xp-x').addEventListener('click', exitXp);
  $('#xp-cr0').addEventListener('click', exitXp);
  $('#xp-cr1').addEventListener('click', function () { if (curFloor) go('#floor/' + curFloor); });
  $('#xp-up').addEventListener('click', function () { go('#floor/' + Math.min(S.project.floors, curFloor + 1), true); });
  $('#xp-down').addEventListener('click', function () { go('#floor/' + Math.max(1, curFloor - 1), true); });
  addEventListener('keydown', function (e) {
    if (!xpOpen || !$('#lb').hidden) return;
    if (e.key === 'Escape') { if (xpView === 'apt' && curApt) go('#floor/' + curApt.floor); else exitXp(); }
    else if (xpView === 'floor' && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && !/INPUT|SELECT/.test((doc.activeElement || {}).tagName)) {
      e.preventDefault(); go('#floor/' + Math.max(1, Math.min(S.project.floors, curFloor + (e.key === 'ArrowUp' ? 1 : -1))), true);
    }
    else if (e.key === 'Tab') {   // keep focus inside the explorer
      var f = $$('a[href], button:not(:disabled), input, [tabindex="0"]', xpWin).filter(function (el) { return el.offsetParent !== null; }), i = f.indexOf(doc.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  function setView(v) {
    if (xpView === v) return;
    var prev = xpView; xpView = v;
    var show = $(v === 'floor' ? '#xp-floor' : '#xp-apt'), hide = $(v === 'floor' ? '#xp-apt' : '#xp-floor');
    hide.hidden = true; show.hidden = false; xp.classList.toggle('vfloor', v === 'floor'); if (v !== 'floor') endCine();
    if (prev && !reduce.matches) { show.classList.remove('come'); void show.offsetWidth; show.classList.add('come'); }
    if (v === 'floor') close3d();
    $('.xp-main').scrollTop = 0;
  }
  function crumbs(f, id) {
    $('#xp-cr1').textContent = 'Floor ' + f;
    $('#xp-cr1').classList.toggle('cur', !id);
    $$('.xp-cr2w').forEach(function (el) { el.style.display = id ? '' : 'none'; });
    if (id) $('#xp-cr2').textContent = id;
    $('#xp-title').textContent = id ? 'Apartment ' + id : 'Floor ' + f;
  }

  /* floor */
  function showFloor(f) {
    var dir = curFloor && xpView === 'floor' && f !== curFloor ? (f > curFloor ? 'up' : 'down') : '';
    curFloor = f; curApt = null;
    setView('floor'); crumbs(f, null);
    if (cineNext) { cineNext = false; if (!reduce.matches && floorView === '3d') { xp.classList.add('cine'); clearTimeout(cineT); cineT = setTimeout(reveal, 9000); } }
    var L = P.layoutForFloor(f), list = (BYFLOOR[f] || []).slice().sort(function (p, q) { return p.unit - q.unit; }), info = {};
    list.forEach(function (a) { info[a.unit] = { id: a.id, type: SHORT[a.type], area: a.net + ' m\u00B2', note: a.status === 'sold' ? 'Sold' : a.status === 'reserved' ? 'Reserved' : eur(a.price), status: a.status }; });
    floorInfo = info; unitIdOf = {}; list.forEach(function (a) { unitIdOf[a.unit] = a.id; });
    var box = $('#xp-plan');
    box.innerHTML = P.renderFloor(L, { info: info, title: 'Floor ' + f + ', one block per apartment' });
    box.classList.remove('slide-up', 'slide-down');
    if (!reduce.matches) { if (dir) { void box.offsetWidth; box.classList.add('slide-' + dir); } else $('svg', box).classList.add('enter'); }
    $('#xp-fnum').textContent = f; $('#xp-fword').textContent = L.id === 'P' ? 'Penthouse floor' : 'Floor';
    var av = availOn(f);
    $('#xp-fsum').textContent = list.length + (L.id === 'P' ? ' penthouses' : ' apartments') + ' \u00B7 ' + (av ? av + ' available' : 'all sold');
    $('#xp-up').disabled = f >= S.project.floors; $('#xp-down').disabled = f <= 1;
    $$('#xp-floors button').forEach(function (b) { b.setAttribute('aria-current', +b.dataset.floor === f ? 'true' : 'false'); });
    $('#xp-units').innerHTML = list.map(function (a) {
      return '<li><button data-id="' + a.id + '" class="' + a.status + '"><span class="t">' + esc(a.typeLabel) + ' \u00B7 ' + a.net + ' m\u00B2</span><span class="p">' + (a.status === 'sold' ? 'Sold' : eur(a.price)) + '</span>' +
        '<span class="d">' + a.id + ' \u00B7 ' + esc(a.orientation) + '</span><span class="s">' + cap(a.status) + '</span></button></li>';
    }).join('');
    $$('#xp-plan .s-unit[data-id], #xp-units button').forEach(function (el) {
      var id = el.dataset.id, a = BYID[id];
      if (el.tagName === 'g') el.setAttribute('aria-label', a.id + ', ' + a.typeLabel + ', ' + a.net + ' square metres, ' + a.status + (a.status !== 'sold' ? ', ' + eur(a.price) : ''));
      el.addEventListener('mouseenter', function () { hotUnit(id, true); });
      el.addEventListener('mouseleave', function () { hotUnit(id, false); });
      el.addEventListener('click', function () { pickUnit(id); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickUnit(id); } });
    });
    setFloorView(floorView, dir);
    applyXpFilters();
  }
  function hotUnit(id, on) {
    $$('#xp-plan .s-unit[data-id="' + id + '"], #xp-units button[data-id="' + id + '"]').forEach(function (el) { el.classList.toggle('hot', on); });
    if (m3f && floorView === '3d') m3f.setHot(on && BYID[id] ? BYID[id].unit : null);
  }

  /* the floor in 3D: it opens level with the building, as the band you clicked, then swings up */
  var m3f = null, m3fKey = '', floorView = '3d', floorOpened = false, nextStartView = null, floorInfo = {}, unitIdOf = {};
  function setFloorView(v, dir) {
    floorView = v === '2d' ? '2d' : '3d';
    if (floorView === '2d') reveal();
    $('#xp-fv3d').setAttribute('aria-selected', floorView === '3d'); $('#xp-fv2d').setAttribute('aria-selected', floorView === '2d');
    $('#xp-fstage').classList.toggle('is3d', floorView === '3d');
    if (floorView === '3d') ensureFloor3d(dir);
  }
  function ensureFloor3d(dir) {
    var f = curFloor, L = P.layoutForFloor(f), box = $('#xp-f3d');
    if (m3f && m3fKey === L.id) {   // same layout: keep the model, update prices and status
      m3f.setInfo(floorInfo); m3f.setHot(null);
      if (dir && !reduce.matches) { box.classList.remove('swap-up', 'swap-down'); void box.offsetWidth; box.classList.add('swap-' + dir); }
      else m3f.resetView();
      return;
    }
    disposeFloor3d(); m3fKey = L.id;
    var first = !floorOpened; floorOpened = true;
    var load = $('#xp-fload'), t = setTimeout(function () { load.hidden = false; }, 900), key = L.id;
    preload3d().then(function (mod) {
      setTimeout(function () {   // let the panel finish growing out of the building first
        if (m3fKey !== key || !xpOpen || xpView !== 'floor') return;
        m3f = mod.mount(box, L, null, {
          floor: f, info: floorInfo, from: 'front', duration: first ? 1500 : 850, holdUntil: growEnd, frame: xp.classList.contains('cine') ? null : floorFrame(),
          onIntroEnd: function () { setTimeout(reveal, 150); },
          onReady: function () { clearTimeout(t); load.hidden = true; box.classList.add('on'); if (xp.classList.contains('cine')) { clearTimeout(cineT); cineT = setTimeout(reveal, 6000); } },
          onPick: function (no) { if (unitIdOf[no]) pickUnit(unitIdOf[no]); },
          onHover: function (no) {
            $$('#xp-units button.hot').forEach(function (b) { b.classList.remove('hot'); });
            var b = no != null && unitIdOf[no] && $('#xp-units button[data-id="' + unitIdOf[no] + '"]'); if (b) b.classList.add('hot');
          }
        });
        applyXpFilters();
      }, first ? 40 : 0);   // building starts right away, during the (compositor) grow; the fly-in waits for the grow to end
    }).catch(function (e) {
      console.warn(e); clearTimeout(t); load.hidden = true; m3fKey = ''; reveal();
      $('#xp-fv3d').disabled = true; setFloorView('2d');
    });
  }
  // first view of a floor: only the model (.cine), then the panels arrive and the model glides into the space they leave
  var cineNext = false, cineT = 0, growEnd = 0;
  function floorFrame() {
    var st = $('#xp-fstage'), W = st.clientWidth, H = st.clientHeight, rail = $('#xp-rail'), side = $('.xp-side'), fh = $('.xp-fhead');
    if (!W || !H) return {};
    if (side.offsetLeft < W / 2) return { l: 8, r: 8, t: Math.max(rail.offsetTop + rail.offsetHeight, fh.offsetTop + fh.offsetHeight) + 6, b: H - side.offsetTop + 6 };
    return { l: rail.offsetLeft + rail.offsetWidth + 12, r: W - side.offsetLeft + 12, t: fh.offsetTop + fh.offsetHeight + 4, b: 64 };
  }
  function endCine() { clearTimeout(cineT); xp.classList.remove('cine'); }
  function reveal() {
    if (!xp.classList.contains('cine')) return;
    endCine();
    if (m3f) m3f.setFrame(floorFrame(), 1000);
  }
  function refit() { if (m3f && xpView === 'floor' && !xp.classList.contains('cine')) m3f.setFrame(floorFrame()); }
  addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe($('.xp-side'));
  function disposeFloor3d() {
    if (m3f) { m3f.dispose(); m3f = null; }
    m3fKey = ''; var box = $('#xp-f3d'); box.classList.remove('on'); box.innerHTML = '';
  }
  $('#xp-fv3d').addEventListener('click', function () { setFloorView('3d'); });
  $('#xp-fv2d').addEventListener('click', function () { setFloorView('2d'); });

  function pickUnit(id) {
    var a = BYID[id];
    if (floorView === '3d' && m3f && a && !reduce.matches) {   // fly into that apartment, then the apartment carries on from the same angle
      m3f.focus(a.unit).then(function (v) { nextStartView = v; go('#apartment/' + id); });
      return;
    }
    var svg = $('#xp-plan svg'), g = svg && $('.s-unit[data-id="' + id + '"]', svg);
    if (g && !reduce.matches) { svg.classList.add('picking'); g.classList.add('pick'); setTimeout(function () { go('#apartment/' + id); }, 240); }
    else go('#apartment/' + id);
  }
  function applyXpFilters() {
    $$('#xp-chips button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === filt.type ? 'true' : 'false'); });
    $('#xp-av').checked = filt.avail;
    var dim = {};
    (BYFLOOR[curFloor] || []).forEach(function (a) {
      var ok = (!filt.type || a.type === filt.type) && (!filt.avail || a.status === 'available');
      $$('#xp-plan .s-unit[data-id="' + a.id + '"], #xp-units button[data-id="' + a.id + '"]').forEach(function (el) { el.classList.toggle('off', !ok); });
      dim[a.unit] = !ok;
    });
    if (m3f) m3f.setDimmed(dim);
  }

  /* apartment */
  function showApt(a, view) {
    var same = curApt && curApt.id === a.id;
    curApt = a; curFloor = a.floor;
    setView('apt'); crumbs(a.floor, a.id);
    if (!same) {
      renderInfo(a);
      $('#xp-2d').innerHTML = P.renderUnit(P.layoutForFloor(a.floor), a.unit, { title: 'Floor plan of apartment ' + a.id });
    }
    setAptView(view);
    var top = S.project.floors;
    $('#xp-lift').hidden = a.floor >= top;
    if (liftOut) { liftOut.cancel(); liftOut = null; }
    if (liftIn && !reduce.matches) { liftIn = false; $('#xp-apt').animate([{ transform: 'translateY(-9%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  }
  // one tap up to the penthouse: the apartment sinks away like a lift leaving the floor, the penthouse arrives from above
  var liftIn = false, liftOut = null;
  function penthouse() {
    var top = S.project.floors, list = (BYFLOOR[top] || []).slice().sort(function (p, q) { return p.unit - q.unit; });
    var ph = list.filter(function (x) { return x.status === 'available'; })[0] || list[0];
    if (!ph) return;
    var goPh = function () { liftIn = true; go('#apartment/' + ph.id, true); };
    if (reduce.matches) return goPh();
    liftOut = $('#xp-apt').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(9%)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }); liftOut.onfinish = goPh;
  }
  $('#xp-lift').addEventListener('click', penthouse);
  // every apartment layout has a photoreal render made from its 3D model (assets/img/render-<layout><unit>-*)
  var renderKey = function (a) { return P.layoutForFloor(a.floor).id + a.unit; };
  function setAptView(v) {
    var view = v === 'plan' || v === 'photo' ? v : '3d';
    $('#xp-vph').setAttribute('aria-selected', view === 'photo'); $('#xp-v3d').setAttribute('aria-selected', view === '3d'); $('#xp-v2d').setAttribute('aria-selected', view === 'plan');
    $('#xp-apt').classList.toggle('flat', view !== '3d');
    var ph = $('#xp-photo');
    ph.hidden = view !== 'photo';
    if (view === 'photo') {
      var key = renderKey(curApt);
      if (ph.dataset.key !== key) {
        ph.dataset.key = key;
        var set = function (ext) { return [1024, 1600, 2048].map(function (w) { return 'assets/img/render-' + key + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', '); };
        ph.innerHTML = '<div class="pv" aria-label="Photoreal view, scroll or pinch to zoom, drag to move"><div class="pv-card intro"><picture><source type="image/avif" srcset="' + set('avif') + '" sizes="(max-width: 860px) 200vw, 140vw"><source type="image/webp" srcset="' + set('webp') + '" sizes="(max-width: 860px) 200vw, 140vw">' +
          '<img src="assets/img/render-' + key + '-1600.webp" alt="Photoreal view of apartment ' + curApt.id + ', furnished, seen from above with the walls cut away" decoding="async" draggable="false"></picture></div></div>' +
          '<div class="pv-ctl"><button type="button" class="pv-in" aria-label="Zoom in">+</button><button type="button" class="pv-out" aria-label="Zoom out">\u2212</button><button type="button" class="pv-reset">Reset</button></div>' +
          '<p class="pv-hint">Scroll or pinch to zoom \u00B7 drag to move \u00B7 double-click to look closer</p>' +
          '<button class="xp-go3d" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5l6 3.2v6.6L8 14.5l-6-3.2V4.7z M2 4.7l6 3.3 6-3.3 M8 8v6.5"/></svg>Explore in 3D</button>' +
          '<p class="xp-note">Illustration of the furnished apartment. Furniture is not included.</p>';
        $('.xp-go3d', ph).addEventListener('click', function () { go('#apartment/' + curApt.id, true); });
        photoViewer(ph);
      } else { var c0 = $('.pv-card', ph); if (c0 && !reduce.matches) { c0.classList.remove('intro'); void c0.offsetWidth; c0.classList.add('intro'); } }
      nextStartView = null;
      close3d(); $('#xp-2d').classList.add('gone'); $('#xp-load').hidden = true;
    } else if (view === '3d') open3d();
    else { close3d(); $('#xp-2d').classList.remove('gone'); $('#xp-3d').classList.remove('on'); $('#xp-load').hidden = true; }
  }
  // the photo you can handle: wheel / pinch / double-click to zoom, drag to move when zoomed, drag to tilt when not
  function photoViewer(ph) {
    var vp = $('.pv', ph), card = $('.pv-card', ph), img = $('img', ph);
    var st = { s: 1, x: 0, y: 0, rx: 0, ry: 0 }, pts = new Map(), pinch0 = 0, s0 = 1, raf = 0, dragging = false;
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    function fit() {
      var r = vp.getBoundingClientRect(), ar = (img.naturalWidth || 1) / (img.naturalHeight || 1);
      var w = Math.min(r.width, r.height * ar); card.style.width = w + 'px'; card.style.height = (w / ar) + 'px';
    }
    if (img.complete) fit(); img.addEventListener('load', fit);
    new ResizeObserver(fit).observe(vp);
    function apply() { raf = 0; card.style.transform = 'translate3d(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px,0) scale(' + st.s.toFixed(3) + ') rotateX(' + st.rx.toFixed(2) + 'deg) rotateY(' + st.ry.toFixed(2) + 'deg)'; ph.classList.toggle('zoomed', st.s > 1.01); }
    function req(ease) { card.classList.toggle('ease', !!ease); if (!raf) raf = requestAnimationFrame(apply); }
    function bounds() { var r = card.getBoundingClientRect(), v = vp.getBoundingClientRect(), w = parseFloat(card.style.width) || r.width, h = parseFloat(card.style.height) || r.height; st.x = clamp(st.x, -Math.max(0, (w * st.s - v.width) / 2 + 40), Math.max(0, (w * st.s - v.width) / 2 + 40)); st.y = clamp(st.y, -Math.max(0, (h * st.s - v.height) / 2 + 40), Math.max(0, (h * st.s - v.height) / 2 + 40)); }
    function zoomAt(ns, cx, cy, ease) {
      var v = vp.getBoundingClientRect(); ns = clamp(ns, 1, 3);
      var px = cx - v.left - v.width / 2, py = cy - v.top - v.height / 2;
      st.x = px - (px - st.x) * ns / st.s; st.y = py - (py - st.y) * ns / st.s; st.s = ns;
      if (ns <= 1.001) { st.x = st.y = 0; st.s = 1; }
      st.rx = st.ry = 0; bounds(); req(ease);
    }
    vp.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(st.s * Math.exp(-e.deltaY * .0016), e.clientX, e.clientY, false); }, { passive: false });
    vp.addEventListener('dblclick', function (e) { zoomAt(st.s > 1.5 ? 1 : 2.4, e.clientX, e.clientY, true); });
    vp.addEventListener('pointerdown', function (e) {
      vp.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); dragging = true; card.classList.remove('intro');
      if (pts.size === 2) { var a = Array.from(pts.values()); pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); s0 = st.s; }
    });
    vp.addEventListener('pointermove', function (e) {
      if (!pts.has(e.pointerId)) return;
      var p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { var a = Array.from(pts.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); zoomAt(s0 * d / pinch0, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, false); return; }
      if (st.s > 1.01) { st.x += dx; st.y += dy; bounds(); req(false); }
    });
    function up(e) { pts.delete(e.pointerId); if (!pts.size) { dragging = false; if (st.s <= 1.01) { st.rx = st.ry = 0; req(true); } } }
    vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
    vp.addEventListener('pointerleave', function () { if (!dragging && st.s <= 1.01) { st.rx = st.ry = 0; req(true); } });
    $('.pv-in', ph).addEventListener('click', function () { var v = vp.getBoundingClientRect(); zoomAt(st.s * 1.5, v.left + v.width / 2, v.top + v.height / 2, true); });
    $('.pv-out', ph).addEventListener('click', function () { var v = vp.getBoundingClientRect(); zoomAt(st.s / 1.5, v.left + v.width / 2, v.top + v.height / 2, true); });
    $('.pv-reset', ph).addEventListener('click', function () { st = { s: 1, x: 0, y: 0, rx: 0, ry: 0 }; req(true); });
  }
  var curView = function () { return $('#xp-v2d').getAttribute('aria-selected') === 'true' ? '/plan' : $('#xp-vph').getAttribute('aria-selected') === 'true' ? '/photo' : ''; };
  $('#xp-vph').addEventListener('click', function () { if (curApt) go('#apartment/' + curApt.id + '/photo', true); });
  $('#xp-v3d').addEventListener('click', function () { if (curApt) go('#apartment/' + curApt.id, true); });
  $('#xp-v2d').addEventListener('click', function () { if (curApt) go('#apartment/' + curApt.id + '/plan', true); });
  function renderInfo(a) {
    var sib = (BYFLOOR[a.floor] || []).slice().sort(function (p, q) { return p.unit - q.unit; }), i = sib.indexOf(a);
    [['#xp-prev', sib[i - 1]], ['#xp-next', sib[i + 1]]].forEach(function (x) {
      var b = $(x[0]); b.disabled = !x[1]; $('span', b).textContent = x[1] ? x[1].id : '';
      b.onclick = x[1] ? function () { go('#apartment/' + x[1].id + curView(), true); } : null;
    });
    $('#ap-kicker').textContent = 'Floor ' + a.floor + ' \u00B7 ' + a.orientation;
    $('#ap-id').textContent = a.id;
    $('#ap-type').textContent = a.typeLabel;
    var st = $('#ap-status'); st.className = 'chip ' + a.status; st.textContent = cap(a.status);
    $('#ap-price').textContent = a.status === 'sold' ? 'Sold' : eur(a.price);
    $('#ap-facts').innerHTML = [[a.net + ' m\u00B2', 'Net area'], [a.bedrooms, a.bedrooms > 1 ? 'Bedrooms' : 'Bedroom'], [a.bathrooms, a.bathrooms > 1 ? 'Bathrooms' : 'Bathroom']]
      .map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    var rows = [
      ['Gross area', a.gross + ' m\u00B2'], [a.type === 'PH' ? 'Roof terrace' : 'Balcony', a.balcony + ' m\u00B2'],
      ['Floor', a.floor + ' of ' + S.project.floors], ['View', a.view],
      ['Parking', 'Spaces on levels \u22121 and \u22122'], ['Storage', 'Private storage unit available']
    ];
    $('#ap-specs').innerHTML = rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');
    $('#ap-wa').href = wa('Hello, I\u2019m interested in apartment ' + a.id + ' at ' + S.project.name + '.');
    $('#ap-book').classList.toggle('btn-ghost', a.status === 'sold');
    $('#ap-book').textContent = a.status === 'sold' ? 'Ask about similar' : 'Book a viewing';
    var gal = S.types[a.type].gallery;
    $('#ap-thumbs').innerHTML = gal.map(function (g, i) { return '<button data-lb="ap" data-i="' + i + '" aria-label="Open image: ' + esc(ALT[g] || g) + '">' + pic(g, '120px', [640, 1024], ALT[g]) + '</button>'; }).join('');
    $('#ap-thumbs').dataset.items = JSON.stringify(gal.map(function (g) { return { src: largest(g), alt: ALT[g] || '' }; }));
  }
  // booking from inside the explorer: fill the form, close, glide to it
  function bookFromXp(e) {
    e.preventDefault();
    if (curApt) { $('#form-apt').value = curApt.id; $('#form-type').value = curApt.type; }
    xpOpen && (xpOpen = false, xp.hidden = true, doc.documentElement.classList.remove('xp-lock'), close3d(), xpView = '', curApt = null);
    history.replaceState(null, '', '#contact');
    lastRoute = 'contact';
    var top = $('#contact').getBoundingClientRect().top + scrollY - 60;
    scrollTo({ top: top, behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  $('#ap-book').addEventListener('click', bookFromXp);
  $('#xp-book-top').addEventListener('click', bookFromXp);

  // the 3D module (and Three.js) start loading the moment the explorer opens
  var m3d = null, m3dFor = '', m3dMod = null;
  (function warm3d() {
    var go = function () {
      try { preload3d().catch(function () {}); } catch (e) {}
      // material photos into the browser cache, so the first 3D frame already has them
      ['oak', 'stone', 'deck', 'walnut', 'whiteoak', 'linen'].forEach(function (n) { var i = new Image(); i.crossOrigin = 'anonymous'; i.src = 'assets/img/tex-' + n + '.jpg'; });
      go = function () {};
    };
    addEventListener('load', function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(go, { timeout: 2500 }); }, { once: true });
    addEventListener('pointerdown', go, { once: true, passive: true });
  })();
  function preload3d() {
    if (!m3dMod) m3dMod = import(new URL('assets/js/model3d.js?v=' + (window.ASSET_V || '1'), doc.baseURI).href).catch(function (e) { m3dMod = null; throw e; });
    return m3dMod;
  }
  function open3d() {
    var a = curApt; if (!a) return;
    if (m3d && m3dFor === a.id) { $('#xp-2d').classList.add('gone'); $('#xp-3d').classList.add('on'); return; }
    close3d(); m3dFor = a.id;
    var box = $('#xp-3d'), load = $('#xp-load');
    var cont = nextStartView; nextStartView = null;
    if (!cont) $('#xp-2d').classList.remove('gone');   // from a link: the plan shows first, then lifts into 3D
    else $('#xp-2d').classList.add('gone');
    var t = setTimeout(function () { load.hidden = false; }, 250);
    preload3d().then(function (mod) {
      if (m3dFor !== a.id || xpView !== 'apt') return;
      m3d = mod.mount(box, P.layoutForFloor(a.floor), a.unit, {
        id: a.id, startView: cont, noGrow: !!cont, duration: cont ? 750 : 1900, labels: $('#xp-names').getAttribute('aria-pressed') === 'true', spin: $('#xp-spin').getAttribute('aria-pressed') === 'true', fullWalls: $('#xp-walls').getAttribute('aria-pressed') === 'true',
        onReady: function () { clearTimeout(t); load.hidden = true; box.classList.add('on'); $('#xp-2d').classList.add('gone'); },
        onIntroEnd: function () { if (m3dFor === a.id && xpView === 'apt') $('#xp-gophoto').hidden = false; }
      });
    }).catch(function (e) {
      console.warn(e); clearTimeout(t); load.hidden = true; m3dFor = '';
      $('#xp-v3d').disabled = true; setAptView('photo');
    });
  }
  function close3d() {
    $('#xp-gophoto').hidden = true;
    if (m3d) { m3d.dispose(); m3d = null; }
    m3dFor = ''; $('#xp-3d').classList.remove('on'); $('#xp-3d').innerHTML = '';
  }
  function toggleBtn(id, fn) { $(id).addEventListener('click', function () { var on = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', on); if (m3d) fn(on); }); }
  toggleBtn('#xp-spin', function (on) { m3d.setSpin(on); });
  toggleBtn('#xp-names', function (on) { m3d.setLabels(on); });
  toggleBtn('#xp-walls', function (on) { m3d.setFullWalls(on); });
  $('#xp-top').addEventListener('click', function () { if (m3d) m3d.top(); });
  $('#xp-gophoto').addEventListener('click', function () { if (curApt) go('#apartment/' + curApt.id + '/photo', true); });
  $('#xp-reset').addEventListener('click', function () { if (m3d) m3d.reset(); });

  // PDF of the plan (jsPDF + svg2pdf, loaded only when asked)
  function loadScript(src) { return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; doc.head.appendChild(s); }); }
  $('#ap-pdf').addEventListener('click', function () {
    var a = curApt; if (!a) return;
    var btn = this; btn.textContent = 'Preparing PDF\u2026';
    (window.jspdf ? Promise.resolve() : loadScript('assets/vendor/jspdf.umd.min.js').then(function () { return loadScript('assets/vendor/svg2pdf.umd.min.js'); })).then(function () {
      var jsPDF = window.jspdf.jsPDF, pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      var holder = doc.createElement('div'); holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:1000px';
      holder.innerHTML = P.renderUnit(P.layoutForFloor(a.floor), a.unit, {});
      doc.body.appendChild(holder);
      var svg = holder.querySelector('svg');
      inlineStyles(svg); svg.setAttribute('font-family', 'helvetica');
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(20); pdf.text(a.id, 14, 18);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10.5);
      var info = [a.typeLabel, a.net + ' m2 net / ' + a.gross + ' m2 gross', (a.type === 'PH' ? 'Terrace ' : 'Balcony ') + a.balcony + ' m2', 'Floor ' + a.floor, a.orientation, a.status === 'sold' ? 'Sold' : 'EUR ' + EUR.format(a.price)];
      pdf.text(info.join('   |   '), 14, 25);
      var vb = svg.viewBox.baseVal, maxW = 269, maxH = 160, sc = Math.min(maxW / vb.width, maxH / vb.height);
      return pdf.svg(svg, { x: 14 + (maxW - vb.width * sc) / 2, y: 32, width: vb.width * sc, height: vb.height * sc }).then(function () {
        pdf.setFontSize(8.5); pdf.setTextColor(110);
        pdf.text(S.project.name + ' \u00B7 ' + S.contact.phone + ' \u00B7 ' + S.contact.email + '. ' + S.project.disclaimer + ' Areas are approximate.', 14, 200);
        pdf.save(S.project.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\W+/g, '-') + '-' + a.id + '.pdf');
        holder.remove(); btn.textContent = 'Download floor plan (PDF)';
      });
    }).catch(function (e) { console.warn(e); btn.textContent = 'PDF not available, please try again'; });
  });
  function inlineStyles(svg) {
    // copy the computed presentation of plan elements into attributes so svg2pdf sees them
    $$('*', svg).forEach(function (el) {
      var cs = getComputedStyle(el);
      ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'font-size', 'font-weight', 'text-anchor'].forEach(function (p) {
        var v = cs.getPropertyValue(p); if (v && v !== 'normal') el.setAttribute(p, p === 'font-size' || p === 'stroke-width' ? parseFloat(v) : v);
      });
      if (el.tagName === 'text') { el.setAttribute('font-family', 'helvetica'); el.setAttribute('font-weight', +cs.fontWeight >= 600 ? 'bold' : 'normal'); }
    });
  }

  /* ---------- router: #choose[/type] · #floor/N · #apartment/ID[/plan] ---------- */
  function go(hash, replace) {
    if (location.hash === hash) { route(); return; }
    if (replace) { history.replaceState(null, '', hash); route(); } else location.hash = hash;
  }
  var lastRoute = '';
  function route() {
    if (!APTS.length) return;
    var h = decodeURIComponent(location.hash.slice(1)), parts = h.split('/'), prev = lastRoute.split('/')[0];
    lastRoute = h;
    if (parts[0] === 'floor' && +parts[1] >= 1 && +parts[1] <= S.project.floors) { openXp(); showFloor(+parts[1]); return; }
    if (parts[0] === 'apartment' && BYID[parts[1]]) { openXp(); showApt(BYID[parts[1]], parts[2] || '3d'); return; }
    var wasXp = xpOpen; if (xpOpen) closeXp();
    if (parts[0] === 'choose') {
      state.type = typeBySlug(parts[1] || ''); filt.type = state.type; renderFloorList();
      if (!wasXp && prev !== 'floor' && prev !== 'apartment') {
        var top = $('#choose .sh').getBoundingClientRect().top + scrollY - 70;
        scrollTo({ top: top, behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    }
  }
  addEventListener('hashchange', route);


  /* ---------- process (auto-advance while visible, stops on interaction) ---------- */
  var pIdx = 0, pTimer = null, pVisible = false, pStopped = false;
  function renderProcess() {
    var steps = S.process;
    $('#proc-steps').innerHTML = steps.map(function (s, i) { return '<li><button data-i="' + i + '">' + esc(s.t) + '</button></li>'; }).join('');
    $('#proc-imgs').innerHTML = steps.map(function (s, i) { return pic(s.img, '(min-width: 900px) 60vw, 100vw', widthsOf(s.img), ALT[s.img] || '', i === 0 ? 'on' : ''); }).join('');
    var L = P.LAYOUTS.A;
    $('#proc-inset').innerHTML = P.renderUnit(L, 4, {}) + '<p class="inset-l"><span>3-bedroom \u00B7 ' + P.unitInfo(L, L.units[3]).net + ' m\u00B2</span><span>Plan</span></p>';
    $$('#proc-steps button').forEach(function (b) { b.addEventListener('click', function () { pStopped = true; clearInterval(pTimer); $('#proc-steps').classList.add('stopped'); setStep(+b.dataset.i); }); });
    setStep(0, true);
    new IntersectionObserver(function (es) { pVisible = es[0].isIntersecting; tickProc(); }, { threshold: .35 }).observe($('#proc'));
  }
  function setStep(i, first) {
    pIdx = i; var s = S.process[i], txt = $('.proc-text');
    var swap = function () { $('#proc-t').textContent = s.t; $('#proc-p').textContent = s.p; txt.classList.remove('fade'); };
    if (first || reduce.matches) swap(); else { txt.classList.add('fade'); setTimeout(swap, 350); }
    $$('#proc-steps button').forEach(function (b, j) { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $$('#proc-imgs img').forEach(function (im, j) { im.classList.toggle('on', j === i); });
  }
  function tickProc() {
    clearInterval(pTimer);
    $('#proc-steps').classList.toggle('stopped', pStopped || reduce.matches);
    $('#proc-steps').classList.toggle('paused', !pVisible);
    if (pVisible && !pStopped && !reduce.matches) pTimer = setInterval(function () { setStep((pIdx + 1) % S.process.length); }, 6000);
  }

  /* ---------- lightbox ---------- */
  var lb = $('#lb'), lbItems = [], lbI = 0, lbReturn = null;
  function lbOpen(items, i, from) {
    lbItems = items; lbReturn = from; lb.hidden = false; lbShow(i); doc.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { lb.classList.add('on'); }); $('#lb-x').focus();
  }
  function lbShow(i) { lbI = (i + lbItems.length) % lbItems.length; var it = lbItems[lbI]; $('#lb-img').src = it.src; $('#lb-img').alt = it.alt; $('#lb-cap').textContent = it.alt; $('#lb-count').textContent = (lbI + 1) + ' / ' + lbItems.length; }
  function lbClose() { lb.classList.remove('on'); setTimeout(function () { lb.hidden = true; }, reduce.matches ? 0 : 200); doc.body.style.overflow = ''; if (lbReturn) lbReturn.focus(); }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lb]'); if (!b) return;
    var items = b.dataset.lb === 'gal' ? galItems : JSON.parse($('#ap-thumbs').dataset.items || '[]');
    lbOpen(items, +b.dataset.i, b);
  });
  $('#lb-x').addEventListener('click', lbClose);
  $('#lb-prev').addEventListener('click', function () { lbShow(lbI - 1); });
  $('#lb-next').addEventListener('click', function () { lbShow(lbI + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });
  addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose(); else if (e.key === 'ArrowLeft') lbShow(lbI - 1); else if (e.key === 'ArrowRight') lbShow(lbI + 1);
    else if (e.key === 'Tab') { var f = $$('button', lb), i = f.indexOf(doc.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1)); tx = null; });

  /* ---------- form ---------- */
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, ok = true;
    ['name', 'phone'].forEach(function (n) { var el = f.elements[n], bad = !el.value.trim(); el.setAttribute('aria-invalid', bad); if (bad) ok = false; });
    $('#ferr').hidden = ok;
    if (!ok) { f.querySelector('[aria-invalid="true"]').focus(); return; }
    $('#fok').hidden = false; $('#fok').focus();   // demo: nothing is sent anywhere
  });

  /* ---------- reveals, counters, timeline, map ---------- */
  function countUp(el) {
    var to = +el.dataset.count, t0 = performance.now(), d = 700;
    if (reduce.matches) { el.textContent = to; return; }
    (function step(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target; el.classList.add('in'); io.unobserve(el);
      if (el.classList.contains('stagger')) setTimeout(function () { el.classList.add('done'); }, 1100);
      $$('[data-count]', el).forEach(countUp);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
  function observe(el) { io.observe(el); }
  // headlines rise word by word
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + esc(w) + '</span></span>'; }).join(' ');
  }
  $$('.split').forEach(splitWords);
  $$('.sh .h2').forEach(function (h) { h.classList.add('split'); splitWords(h); });
  /* ---------- hero arrival: the camera comes down through the clouds onto the tower (once per visit) ---------- */
  (function heroIntro() {
    var heroEl = $('#top'), vid = $('#hero-intro');
    var showCopy = function () { $('#hero-h').classList.add('in'); };
    var conn = navigator.connection || {};
    var play = vid && !reduce.matches && !sessionStorage.getItem('ah-intro') && !/^#(floor|apartment)/.test(location.hash) && scrollY < 40 && !conn.saveData;
    if (!play) { requestAnimationFrame(function () { setTimeout(showCopy, 160); }); return; }
    sessionStorage.setItem('ah-intro', '1');
    heroEl.classList.add('intro', 'introed');
    var ended = false, skipEvents = ['wheel', 'keydown', 'touchmove', 'pointerdown'];
    function finish(fast) {
      if (ended) return; ended = true;
      skipEvents.forEach(function (ev) { removeEventListener(ev, skip, true); });
      heroEl.classList.remove('intro');
      setTimeout(showCopy, fast ? 0 : 150);
      setTimeout(function () { vid.pause(); vid.src = ''; }, 1000);
    }
    function skip() { finish(true); }
    skipEvents.forEach(function (ev) { addEventListener(ev, skip, { capture: true, passive: true }); });
    vid.defaultPlaybackRate = 1.15;
    vid.src = 'assets/video/intro-descent.mp4';
    vid.addEventListener('loadedmetadata', function () { vid.playbackRate = 1.15; });
    vid.addEventListener('ended', function () { finish(); });
    var pr = vid.play(); if (pr && pr.catch) pr.catch(skip);
    setTimeout(function () { if (!ended && vid.currentTime < .15) skip(); }, 3200);   // slow network: just show the tower
    setTimeout(function () { if (!ended) finish(); }, 9000);
  })();

  /* ---------- turn the tower: drag sideways on the photo, it swings round to the corner and back ---------- */
  (function heroSpin() {
    var heroEl = $('#top'), media = $('#hero-media'), cv = $('#hero-spin'); if (!cv || !media) return;
    var N = 39, frames = [], loading = false, cur = 0, target = 0, raf = 0, drag = null, moved = false, idleT = 0, ctx = cv.getContext('2d'), shown = -1;
    function load() {
      if (loading) return; loading = true;
      for (var i = 0; i < N; i++) (function (i) { var im = new Image(); im.decoding = 'async'; im.onload = function () { im.ok = true; if (Math.round(cur) === i) kick(); }; im.src = 'assets/img/spin/s' + (i < 10 ? '0' : '') + i + '.webp'; frames[i] = im; })(i);
    }
    function nearest(i) { for (var d = 0; d < N; d++) { if (frames[i - d] && frames[i - d].ok) return i - d; if (frames[i + d] && frames[i + d].ok) return i + d; } return -1; }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick() {
      raf = 0;
      cur += (target - cur) * (drag ? .35 : .12);
      if (Math.abs(target - cur) < .02) cur = target;
      var j = nearest(Math.max(0, Math.min(N - 1, Math.round(cur))));
      if (j >= 0 && j !== shown) { ctx.drawImage(frames[j], 0, 0, cv.width, cv.height); shown = j; }
      if (cur !== target) kick();
      else if (!drag && target === 0) heroEl.classList.remove('spinning');
    }
    function back() { clearTimeout(idleT); idleT = setTimeout(function () { target = 0; kick(); }, 2200); }
    media.addEventListener('pointerenter', load, { once: true });
    addEventListener('load', function () { setTimeout(load, 4000); }, { once: true });
    media.addEventListener('pointerdown', function (e) {
      if (heroEl.classList.contains('intro') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.pointerType === 'mouse') e.preventDefault();   // no native image drag, no text selection
      load(); drag = { x: e.clientX, y: e.clientY, from: cur, w: media.clientWidth || 1, id: e.pointerId, on: false }; moved = false;
    });
    addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 12) drag = null; return; }
        drag.on = true; moved = true; clearTimeout(idleT); heroEl.classList.add('spinning'); hideTag();
        $$('.floors-svg .fl.hot').forEach(function (f) { f.classList.remove('hot'); });
      }
      // pulling the tower to the left turns it: the whole swing is just under half the photo's width
      target = Math.max(0, Math.min(N - 1, drag.from - dx / (drag.w * .45) * (N - 1)));
      kick();
    }, { passive: true });
    function end() { if (!drag) return; var was = drag.on; drag = null; if (was) back(); }
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    // a drag must not count as a click on the floor under the finger
    media.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  })();
  // hero: as you scroll past, the tower settles back and the words lift away (one CSS variable)
  var hero = $('#top'), hsTick = false;
  function heroScroll() { hsTick = false; var h = hero.offsetHeight || 1, k = Math.max(0, Math.min(1, scrollY / h)); hero.style.setProperty('--hs', k.toFixed(3)); }
  addEventListener('scroll', function () { if (!hsTick && scrollY < innerHeight * 1.5) { hsTick = true; requestAnimationFrame(heroScroll); } }, { passive: true });
  $$('.gal .g0, .bspec-img, .pcard .pimg').forEach(function (el) { el.classList.add('par'); });
  $$('.reveal, .stagger, .img-r, .tl, .sh').forEach(observe);

  // parallax: a few big photos drift slightly against the scroll (transform only, rests off-screen)
  var parEls = $$('.par, .proc-imgs'), parTick = false;
  function parallax() {
    parTick = false;
    if (reduce.matches) return;
    var vh = innerHeight;
    parEls.forEach(function (el) {
      var host = el.classList.contains('proc-imgs') ? el.parentNode : el, r = host.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var d = (r.top + r.height / 2 - vh / 2) / vh, py = Math.max(-36, Math.min(36, -d * 44));
      var v = py.toFixed(1) + 'px'; if (el._py !== v) { el._py = v; el.style.setProperty('--py', v); }
    });
  }
  addEventListener('scroll', function () { if (!parTick) { parTick = true; requestAnimationFrame(parallax); } }, { passive: true });
  parallax();

  // the nav steps aside while you scroll down, and comes back as soon as you scroll up
  var lastY = scrollY;
  addEventListener('scroll', function () {
    var y = scrollY, dy = y - lastY; lastY = y;
    if (Math.abs(dy) < 4) return;
    nav.classList.toggle('tuck', dy > 0 && y > 700 && mm.hidden && !dd.classList.contains('open'));
  }, { passive: true });

  var mapDone = false;
  new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting || mapDone) return; mapDone = true; o.disconnect();
    var css = doc.createElement('link'); css.rel = 'stylesheet'; css.href = 'assets/vendor/leaflet.css'; doc.head.appendChild(css);
    loadScript('assets/vendor/leaflet.js').then(function () {
      var c = S.contact.map, m = L.map('map', { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([c.lat, c.lng], c.zoom);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
      L.marker([c.lat, c.lng], { icon: L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), keyboard: false, title: S.project.name }).addTo(m)
        .bindTooltip(S.project.name, { permanent: true, direction: 'right', offset: [12, 0], className: 'pin-l' });
      $('.map-ph') && $('.map-ph').remove();
    }).catch(function () { $('.map-ph').textContent = 'The map could not load. ' + S.contact.office; });
  }, { rootMargin: '400px' }).observe($('#map'));

  // pause looping work on hidden tabs
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) clearInterval(pTimer); else tickProc(); });
})();
