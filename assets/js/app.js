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
  var IMGW = { bluehour: [960, 1440, 2048], 'progress-1': [640, 960, 1280], 'progress-2': [640, 960, 1280], 'progress-3': [640, 960, 1280], 'project-1': [640, 960, 1280], 'project-2': [640, 960, 1280], 'project-3': [640, 960, 1280], balcony: [640, 1024, 1600, 2048] };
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
  function mmSet(open) { mm.hidden = !open; mBtn.setAttribute('aria-expanded', open); mBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); doc.body.style.overflow = open ? 'hidden' : ''; mBtn.innerHTML = open ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6h16M2 14h16"/></svg>'; }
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

    // filter select
    $('#f-type').insertAdjacentHTML('beforeend', typeKeys.map(function (k) { return '<option value="' + k + '">' + esc(S.types[k].label) + '</option>'; }).join(''));

    drawFloorPolys($('#hero-floors'));
    drawFloorPolys($('#film-floors'));
    syncHeroView(); addEventListener('resize', syncHeroView);
    waveHint();
    drawFloorPolys($('#sel-floors'));
    renderFloorList();
    renderProcess();
  }

  /* ---------- building: floor polygons + floor list ---------- */
  var fcard = $('#fcard');
  function floorLabel(f) {
    var list = BYFLOOR[f] || [], av = availOn(f, state.type);
    var lab = '<b>Floor ' + f + '</b> \u00B7 ' + list.length + ' apartments \u00B7 ';
    if (state.type) lab += av ? av + ' ' + S.types[state.type].label + ' available' : 'no ' + S.types[state.type].label + ' available';
    else lab += av ? av + ' available' : 'Sold out';
    return lab;
  }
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
      p.addEventListener('click', function () { hideTag(); go('#floor/' + f); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('#floor/' + f); } });
      p.addEventListener('focus', function () { hotFloor(f, true); });
      p.addEventListener('blur', function () { hotFloor(f, false); });
    });
  }
  // the hero SVG shows exactly the crop window the CSS uses for the photo
  var lastVB = '';
  function syncHeroView() {
    var cs = getComputedStyle($('#hero-stage')), vx = parseFloat(cs.getPropertyValue('--vx')) || 0, vw = parseFloat(cs.getPropertyValue('--vw')) || S.hero.width;
    var vb = vx + ' 0 ' + vw + ' ' + S.hero.height;
    if (vb !== lastVB) { $('#hero-floors').setAttribute('viewBox', vb); lastVB = vb; }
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
    setTimeout(function () {
      var svg = [$('#film-floors'), $('#hero-floors')].filter(function (s) { return s && s.getBoundingClientRect().height > 0; })[0];
      if (!svg || scrollY > 40) return;
      $$('.fl', svg).forEach(function (p, i) { p.style.setProperty('--d', (i * 0.055) + 's'); });
      svg.classList.add('wave'); sessionStorage.setItem('ah-wave', '1');
      setTimeout(function () { svg.classList.remove('wave'); }, 16 * 55 + 900);
    }, 1700);
  }
  function placeCard(el, x, y) {
    var w = el.offsetWidth, h = el.offsetHeight, nx = x + 18, ny = y + 18;
    if (nx + w > innerWidth - 8) nx = x - w - 14;
    if (ny + h > innerHeight - 8) ny = y - h - 14;
    el.style.transform = 'translate(' + nx + 'px,' + ny + 'px)';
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
      b.addEventListener('click', function () { go('#floor/' + f); });
      b.addEventListener('mouseenter', function () { hotFloor(f, true); });
      b.addEventListener('mouseleave', function () { hotFloor(f, false); });
    });
    // highlight matching floors when a type is chosen
    $$('.fl').forEach(function (p) { p.classList.toggle('match', !!t && availOn(+p.dataset.floor, t) > 0); });
  }

  /* ---------- floor plan view ---------- */
  var utip = $('#utip');
  function aptMatches(a) {
    return (!state.type || a.type === state.type) && a.net >= state.minArea && (!state.avail || a.status === 'available');
  }
  function statusMap(f) { var m = {}, ids = {}; (BYFLOOR[f] || []).forEach(function (a) { m[a.unit] = a.status; ids[a.unit] = a.id; }); return { m: m, ids: ids }; }
  function renderFloor(f, crossfade) {
    var L = P.layoutForFloor(f), sm = statusMap(f), box = $('#plan-box');
    var paint = function () {
      box.innerHTML = P.render(L, { status: sm.m, ids: sm.ids, title: 'Floor plan, floor ' + f });
      $('#fp-title').textContent = 'Floor ' + f + (L.id === 'P' ? ' \u00B7 Penthouses' : '');
      $('#fp-up').disabled = f >= S.project.floors; $('#fp-down').disabled = f <= 1;
      renderUnitList(f);
      applyFilters();
      $$('#plan-box .unit').forEach(function (g) {
        var a = BYID[g.dataset.id];
        g.setAttribute('aria-label', a.id + ', ' + a.typeLabel + ', ' + a.net + ' square metres, ' + a.status + (a.status !== 'sold' ? ', ' + eur(a.price) : ''));
        g.addEventListener('mouseenter', function () { utip.innerHTML = tipText(a); utip.classList.add('on'); hotUnit(a.id, true); });
        g.addEventListener('mousemove', function (e) { placeCard(utip, e.clientX, e.clientY); });
        g.addEventListener('mouseleave', function () { utip.classList.remove('on'); hotUnit(a.id, false); });
        g.addEventListener('click', function () { utip.classList.remove('on'); go('#apartment/' + a.id); });
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('#apartment/' + a.id); } });
      });
      box.classList.remove('fade');
    };
    if (crossfade && !reduce.matches) { box.classList.add('fade'); setTimeout(paint, 250); } else paint();
  }
  function tipText(a) {
    return '<b>' + a.id + '</b> \u00B7 ' + a.typeLabel + ' \u00B7 ' + a.net + ' m\u00B2 \u00B7 ' + (a.status === 'sold' ? '<span class="muted">Sold</span>' : eur(a.price) + (a.status === 'reserved' ? ' <span class="muted">(reserved)</span>' : ''));
  }
  function hotUnit(id, on) {
    var g = $('#plan-box .unit[data-id="' + id + '"]'); if (g) g.classList.toggle('hot', on);
    var b = $('#ulist button[data-id="' + id + '"]'); if (b) b.classList.toggle('hot', on);
  }
  function renderUnitList(f) {
    var list = (BYFLOOR[f] || []).slice().sort(function (p, q) { return p.unit - q.unit; });
    $('#ulist').innerHTML = list.map(function (a) {
      return '<li><button data-id="' + a.id + '"><i class="dot ' + a.status + '" aria-hidden="true"></i><span class="u-id">' + a.id + '</span><span class="u-p">' + (a.status === 'sold' ? 'Sold' : eur(a.price)) + '</span>' +
        '<span class="u-d">' + a.typeLabel + ' \u00B7 ' + a.net + ' m\u00B2 \u00B7 ' + a.orientation + (a.status === 'reserved' ? ' \u00B7 Reserved' : '') + '</span></button></li>';
    }).join('');
    $$('#ulist button').forEach(function (b) {
      b.addEventListener('click', function () { go('#apartment/' + b.dataset.id); });
      b.addEventListener('mouseenter', function () { hotUnit(b.dataset.id, true); });
      b.addEventListener('mouseleave', function () { hotUnit(b.dataset.id, false); });
    });
  }
  function applyFilters() {
    var f = state.floor; if (!f) return;
    var n = 0;
    (BYFLOOR[f] || []).forEach(function (a) {
      var ok = aptMatches(a); if (ok) n++;
      var g = $('#plan-box .unit[data-id="' + a.id + '"]'); if (g) g.classList.toggle('off', !ok);
      var fill = $$('#plan-box .ufill')[a.unit - 1]; if (fill) fill.style.opacity = ok ? 1 : .25;
      var b = $('#ulist button[data-id="' + a.id + '"]'); if (b) b.classList.toggle('off', !ok);
    });
    $('#fp-count').textContent = n + ' of ' + (BYFLOOR[f] || []).length + ' apartments match';
  }
  $('#f-type').addEventListener('change', function (e) { state.type = e.target.value; applyFilters(); renderFloorList(); });
  $('#f-area').addEventListener('input', function (e) { state.minArea = +e.target.value; $('#f-area-out').textContent = state.minArea + ' m\u00B2'; applyFilters(); });
  $('#f-av').addEventListener('change', function (e) { state.avail = e.target.checked; applyFilters(); });
  $('#fp-up').addEventListener('click', function () { go('#floor/' + Math.min(S.project.floors, state.floor + 1), true); });
  $('#fp-down').addEventListener('click', function () { go('#floor/' + Math.max(1, state.floor - 1), true); });
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.go); }); });

  /* ---------- apartment view ---------- */
  var current = null;
  function renderApartment(a) {
    current = a;
    if ($('#tab-3d').getAttribute('aria-selected') === 'true') setTimeout(open3d, 0); else close3d();
    var L = P.layoutForFloor(a.floor), sm = statusMap(a.floor);
    $('#ap-plan').innerHTML = P.render(L, { status: sm.m, ids: {}, focus: a.unit, title: 'Floor plan of apartment ' + a.id });
    $('#ap-id').textContent = a.id;
    $('#ap-kicker').textContent = 'Floor ' + a.floor + ' \u00B7 Apartment ' + a.unit;
    $('#ap-type').textContent = a.typeLabel;
    var st = $('#ap-status'); st.className = 'chip ' + a.status; st.textContent = a.status[0].toUpperCase() + a.status.slice(1);
    $('#ap-price').textContent = a.status === 'sold' ? 'Sold' : eur(a.price);
    $('#ap-back-l').textContent = 'Floor ' + a.floor;
    var rows = [
      ['Net area', a.net + ' m\u00B2'], ['Gross area', a.gross + ' m\u00B2'], [a.type === 'PH' ? 'Roof terrace' : 'Balcony', a.balcony + ' m\u00B2'],
      ['Floor', a.floor + ' of ' + S.project.floors], ['Orientation', a.orientation + ', ' + a.view.toLowerCase()],
      ['Bedrooms', a.bedrooms], ['Bathrooms', a.bathrooms],
      ['Parking', 'Spaces on levels \u22121 and \u22122'], ['Storage', 'Private storage unit available']
    ];
    $('#ap-specs').innerHTML = rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('');
    $('#ap-wa').href = wa('Hello, I\u2019m interested in apartment ' + a.id + ' at ' + S.project.name + '.');
    $('#ap-book').onclick = function () { $('#form-apt').value = a.id; $('#form-type').value = a.type; };
    $('#ap-book').classList.toggle('btn-ghost', a.status === 'sold');
    $('#ap-book').textContent = a.status === 'sold' ? 'Ask about similar apartments' : 'Book a viewing';
    var gal = S.types[a.type].gallery;
    $('#ap-thumbs').innerHTML = gal.map(function (g, i) { return '<button data-lb="ap" data-i="' + i + '" aria-label="Open image: ' + esc(ALT[g] || g) + '">' + pic(g, '120px', [640, 1024], ALT[g]) + '</button>'; }).join('');
    $('#ap-thumbs').dataset.items = JSON.stringify(gal.map(function (g) { return { src: largest(g), alt: ALT[g] || '' }; }));
  }
  $('#ap-back').addEventListener('click', function () { if (current) go('#floor/' + current.floor); });

  // Plan / 3D tabs. The 3D module (and Three.js) load only when someone asks for it.
  var m3d = null, m3dFor = '';
  function setTab(which) {
    var is3d = which === '3d';
    $('#tab-plan').setAttribute('aria-selected', !is3d); $('#tab-3d').setAttribute('aria-selected', is3d);
    $('#ap-plan').hidden = is3d; $('#ap-3d').hidden = !is3d;
    if (is3d) open3d(); else close3d();
  }
  function close3d() { if (m3d) { m3d.dispose(); m3d = null; m3dFor = ''; } }
  function open3d() {
    var a = current; if (!a || m3dFor === a.id) return;
    close3d(); m3dFor = a.id;
    var box = $('#m3d'); box.innerHTML = '<p class="m3d-load">Building the 3D model\u2026</p>';
    import(new URL('assets/js/model3d.js', doc.baseURI).href).then(function (mod) {
      if (m3dFor !== a.id) return;
      box.innerHTML = '';
      m3d = mod.mount(box, P.layoutForFloor(a.floor), a.unit, { id: a.id });
    }).catch(function (e) { console.warn(e); box.innerHTML = '<p class="m3d-load">3D is not available in this browser. The floor plan has every detail.</p>'; m3dFor = ''; });
  }
  $('#tab-plan').addEventListener('click', function () { setTab('plan'); });
  $('#tab-3d').addEventListener('click', function () { setTab('3d'); });
  $('#m3d-reset').addEventListener('click', function () { if (m3d) m3d.reset(); });
  $('.ap-tabs').addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var t = $('#tab-3d').getAttribute('aria-selected') === 'true' ? 'plan' : '3d'; setTab(t); $(t === '3d' ? '#tab-3d' : '#tab-plan').focus(); } });

  // PDF of the plan (jsPDF + svg2pdf, loaded only when asked)
  function loadScript(src) { return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; doc.head.appendChild(s); }); }
  $('#ap-pdf').addEventListener('click', function () {
    var a = current; if (!a) return;
    var btn = this; btn.textContent = 'Preparing PDF\u2026';
    (window.jspdf ? Promise.resolve() : loadScript('assets/vendor/jspdf.umd.min.js').then(function () { return loadScript('assets/vendor/svg2pdf.umd.min.js'); })).then(function () {
      var jsPDF = window.jspdf.jsPDF, pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      var L = P.layoutForFloor(a.floor), sm = statusMap(a.floor);
      var holder = doc.createElement('div'); holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:1000px';
      holder.innerHTML = P.render(L, { status: {}, ids: {}, focus: a.unit });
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
    $$('.l-units, .l-dim', svg).forEach(function (g) { if (g.classList.contains('l-units')) g.remove(); });
  }

  /* ---------- router: #choose[/type] · #floor/N · #apartment/ID ---------- */
  function go(hash, replace) {
    if (location.hash === hash) { route(); return; }
    if (replace) { history.replaceState(null, '', hash); route(); } else location.hash = hash;
  }
  function show(step) {
    ['a', 'b', 'c'].forEach(function (s) { var el = $('#step-' + s); el.hidden = s !== step; });
    if (step !== 'c') close3d();
  }
  var lastRoute = '';
  function route() {
    if (!APTS.length) return;
    var h = decodeURIComponent(location.hash.slice(1)), parts = h.split('/');
    var scroll = h !== lastRoute && h !== '' && /^(choose|floor|apartment)/.test(h);
    var prevStep = lastRoute.split('/')[0];
    if (parts[0] === 'floor' && +parts[1] >= 1 && +parts[1] <= S.project.floors) {
      var f = +parts[1], sameFloorView = prevStep === 'floor';
      state.floor = f; show('b'); renderFloor(f, sameFloorView);
      $('#f-type').value = state.type;
    } else if (parts[0] === 'apartment' && BYID[parts[1]]) {
      var a = BYID[parts[1]]; state.floor = a.floor; show('c'); renderApartment(a);
      if (parts[2] === '3d') setTab('3d');
    } else if (parts[0] === 'choose') {
      state.type = typeBySlug(parts[1] || ''); state.floor = null; show('a'); renderFloorList();
    } else if (h === '' && lastRoute) {
      show('a');
    } else { lastRoute = h; return; }   // a normal in-page anchor: leave the selector as it is
    if (scroll && !(prevStep === 'floor' && parts[0] === 'floor')) {
      var navh = parseInt(getComputedStyle(doc.documentElement).getPropertyValue('--navh')) || 76;
      var top = (parts[0] === 'choose' ? $('#choose .sh') : $('#sel')).getBoundingClientRect().top + scrollY - navh - 16;
      scrollTo({ top: top, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    lastRoute = h;
  }
  addEventListener('hashchange', route);

  /* ---------- process (auto-advance while visible, stops on interaction) ---------- */
  var pIdx = 0, pTimer = null, pVisible = false, pStopped = false;
  function renderProcess() {
    var steps = S.process;
    $('#proc-steps').innerHTML = steps.map(function (s, i) { return '<li><button data-i="' + i + '">' + esc(s.t) + '</button></li>'; }).join('');
    $('#proc-imgs').innerHTML = steps.map(function (s, i) { return pic(s.img, '(min-width: 900px) 60vw, 100vw', widthsOf(s.img), ALT[s.img] || '', i === 0 ? 'on' : ''); }).join('');
    var L = P.LAYOUTS.A;
    $('#proc-inset').innerHTML = P.render(L, { status: {}, ids: {}, focus: 4, labels: true }) + '<p class="inset-l"><span>3-bedroom \u00B7 ' + P.unitInfo(L, L.units[3]).net + ' m\u00B2</span><span>Plan</span></p>';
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
  requestAnimationFrame(function () { setTimeout(function () { $$('#film-h, #hero-h').forEach(function (h) { h.classList.add('in'); }); }, 120); });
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
    nav.classList.toggle('tuck', dy > 0 && y > 500 && mm.hidden && !dd.classList.contains('open'));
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
