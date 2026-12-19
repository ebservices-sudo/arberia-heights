// Generates site/apartments.json from the floor plans in site/assets/js/plans.js.
// Areas come from the drawn plans, so the data and the drawings always agree.
// Run: node tools/gen-apartments.js
const fs = require('fs');
const path = require('path');
const Plans = require('../assets/js/plans.js');

// deterministic random
let seed = 20270415;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const TYPES = {
  '1+1': { label: '1-bedroom', base: 1500 },          // €/m² on floor 1
  '2+1': { label: '2-bedroom', base: 118000 / 78 },
  '3+1': { label: '3-bedroom', base: 165000 / 108 },
  PH:    { label: 'Penthouse', base: 310000 / 165 }
};
const VIEW = {
  'North-west': 'Hill view', North: 'Hill view', 'North-east': 'City and hill view',
  'South-east': 'City view', South: 'City view', 'South-west': 'City view', West: 'Hill view'
};

const list = [];
for (let floor = 1; floor <= 16; floor++) {
  const L = Plans.layoutForFloor(floor);
  L.units.forEach(u => {
    const info = Plans.unitInfo(L, u);
    const t = TYPES[u.type];
    const rate = u.type === 'PH' ? t.base + (floor - 15) * 20 : t.base + 3 * (floor - 1);
    list.push({
      id: `A-${String(floor).padStart(2, '0')}-${String(u.no).padStart(2, '0')}`,
      floor, unit: u.no, layout: L.id,
      type: u.type, typeLabel: t.label,
      bedrooms: u.beds, bathrooms: u.baths,
      net: info.net, gross: info.gross, balcony: info.balcony,
      orientation: u.pos, view: VIEW[u.pos] || 'City view',
      price: Math.round(info.net * rate / 500) * 500,
      status: 'available'
    });
  });
}

// status: ~30% sold, ~15% reserved, ~55% available; lower floors sell first
const n = list.length;
const nSold = Math.round(n * 0.30), nRes = Math.round(n * 0.15);
const ranked = list.map(a => ({ a, s: a.floor + rnd() * 11 + (a.type === "PH" ? 1 : 0) })).sort((p, q) => p.s - q.s);
ranked.forEach((r, i) => { r.a.status = i < nSold ? 'sold' : i < nSold + nRes ? 'reserved' : 'available'; });

const out = {
  project: 'Arbëria Heights',
  note: 'Demo data. Areas are taken from the floor plans in assets/js/plans.js.',
  apartments: list
};
fs.writeFileSync(path.join(__dirname, '../apartments.json'), JSON.stringify(out, null, 1));

// report
const by = s => list.filter(a => a.status === s).length;
console.log(`${n} apartments: ${by('available')} available, ${by('reserved')} reserved, ${by('sold')} sold`);
for (const k of Object.keys(TYPES)) {
  const xs = list.filter(a => a.type === k);
  console.log(k.padEnd(4), xs.length, 'net', Math.min(...xs.map(a => a.net)), '-', Math.max(...xs.map(a => a.net)),
    'price from', Math.min(...xs.map(a => a.price)), 'avail', xs.filter(a => a.status === 'available').length);
}
for (let f = 1; f <= 16; f++) {
  const xs = list.filter(a => a.floor === f);
  process.stdout.write(`F${f}:${xs.filter(a => a.status === 'available').length}/${xs.length} `);
}
console.log();
