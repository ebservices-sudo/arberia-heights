/* Arbëria Heights: everything a client rebrand touches lives here (plus apartments.json).
 * Edit, save, reload. No build step. See README.md for the one-hour rebrand checklist. */
window.SITE = {
  /* the two websites. These two lines are the only place where the addresses stand */
  links: {
    site: 'https://arberia-heights-web.ebservices-agency.workers.dev',   // the website, for a client: https://www.client.com
    tour: 'https://arberia-heights-3d.ebservices-agency.workers.dev'     // the 3D, for a client: https://3d.client.com
  },

  project: {
    name: 'Arbëria Heights',
    place: 'Dragodan, Prishtina',
    wordmark: ['ARBËRIA', 'HEIGHTS'],          // two stacked lines in the logo
    shortId: 'A',                              // apartment id prefix: A-07-03
    title: 'Arbëria Heights · Apartments in Dragodan, Prishtina',
    description: 'Arbëria Heights is a 16-floor residential tower in Dragodan, Prishtina. 90 apartments, underground parking and a quiet courtyard, ready in 2027.',
    floors: 16,
    apartments: 90,
    parkingSpaces: 110,
    completion: 'Q4 2027',
    completionYear: 2027,
    disclaimer: 'Arbëria Heights is a concept project created for demonstration purposes.',
    copyright: '© 2026 EB Services. All rights reserved. The design, 3D model, pictures, text and code of this website may not be copied, reused or republished without written permission.',
    year: 2026
  },

  colors: {
    bg: '#F6F6F4', panel: '#FFFFFF', text: '#111111', muted: '#5E5E5E', line: '#E5E5E1',
    accent: '#7A6A55', available: '#4E7D5B', reserved: '#C08A2E', sold: '#9A9A96'
  },

  // fonts are self-hosted in assets/fonts; swap the files and the family names together
  fonts: { heading: 'Inter Tight', body: 'Inter' },

  contact: {
    phone: '+383 44 123 456',
    phoneHref: '+38344123456',
    whatsapp: '38344123456',                   // digits only, used for wa.me links
    email: 'sales@arberiaheights.com',
    office: 'Rr. Arbëria 12, Prishtina',
    hours: 'Mon to Sat, 09:00 to 18:00',
    map: { lat: 42.6566, lng: 21.1418, zoom: 15 }
  },

  developer: {
    name: 'Linea Development',
    about: 'Linea Development has been building in Prishtina for 12 years. Arbëria Heights is our fifth residential project, after four completed buildings in the city. The same team that designs the building manages the site and hands over the keys.',
    stats: [['12', 'years in construction'], ['4', 'completed projects']],
    projects: [
      { name: 'Linea Ulpiana', year: 2016, apartments: 42, place: 'Ulpiana, Prishtina', img: 'project-1' },
      { name: 'Linea Kodra e Diellit', year: 2019, apartments: 56, place: 'Kodra e Diellit, Prishtina', img: 'project-2' },
      { name: 'Linea Mati', year: 2022, apartments: 64, place: 'Mati 1, Prishtina', img: 'project-3' }
    ]
  },

  types: {
    '1+1': { label: '1-bedroom', slug: '1-bedroom', from: 84000, area: [56, 56], beds: 1, baths: 1, line: 'Floors 1 to 14, city or hill views', img: 'living2', gallery: ['living2', 'bedroom2', 'bathroom2'] },
    '2+1': { label: '2-bedroom', slug: '2-bedroom', from: 121000, area: [80, 87], beds: 2, baths: 1, line: 'Floors 1 to 14, two balconies, corner units', img: 'living3', gallery: ['living3', 'bedroom2', 'bedroom', 'bathroom2'] },
    '3+1': { label: '3-bedroom', slug: '3-bedroom', from: 172500, area: [113, 120], beds: 3, baths: 2, line: 'Floors 1 to 14, two bathrooms, loggia', img: 'living', gallery: ['living', 'kitchen', 'bedroom', 'bathroom', 'bathroom2'] },
    PH: { label: 'Penthouse', slug: 'penthouse', from: 310000, area: [165, 198], beds: 3, baths: 2, line: 'Floors 15 and 16, private roof terrace', img: 'penthouse', gallery: ['penthouse', 'balcony', 'penthouse2', 'bedroom', 'bathroom2'] }
  },

  copy: {
    heroH1: 'Your home, above Prishtina',
    heroP: 'Arbëria Heights is a 16-floor residential tower in one of Prishtina\u2019s greenest neighborhoods. 90 apartments, underground parking and a quiet courtyard, ready in 2027.',
    heroBtn: 'Book a viewing',
    selectorH: 'Choose your apartment, floor by floor',
    selectorP: 'Hover over the building to see what is available on every floor. Click a floor to open its plan.',
    typesH: 'Apartments for every stage of life',
    typesP: 'From a first home to a family apartment with room to grow. Every apartment has a balcony and underfloor heating, and you can add a parking space and a storage unit.',
    processH: 'How buying works',
    processP: 'Five clear steps from your first visit to your keys. We walk you through each one and put every payment in writing.',
    interiorsH: 'Inside the apartments',
    interiorsP: 'Warm oak, light stone and brass fittings. Large windows, and a balcony or loggia in every apartment.',
    buildingH: 'Built properly, from the ground up',
    buildingP: 'What goes into the walls matters more than what goes on them. These are the specifications in our contract.',
    locationH: 'Close to everything, quiet when you get home',
    locationP: 'Arbëria is a quiet, green neighborhood on the hill above the city center. Everything you need is a short drive away.',
    progressH: 'Construction progress',
    progressP: 'The structure has reached floor 9. Handover is planned for Q4 2027, and you can see the site from the sales office.',
    developerH: 'Built by Linea Development',
    listH: 'Choose your apartment',
    exploreH: 'Walk through it today',
    exploreP: 'Turn the tower, choose a floor and walk through your home, room by room, at any time of day.',
    contactH: 'Visit the sales office',
    contactP: 'See the floor plans on paper, the finish samples in your hand and the site from the window. Or ask us anything by phone or WhatsApp.'
  },

  keyFacts: [
    { n: 16, label: 'floors' },
    { n: 90, label: 'apartments' },
    { n: 110, label: 'parking spaces' },
    { text: 'Q4 2027', label: 'ready' }
  ],

  process: [
    { t: 'Choose your apartment', p: 'Pick a floor and a plan on this site or at the sales office. Every price and every status is shown here.', img: 'bluehour', inset: 'plan' },
    { t: 'Reserve with \u20AC2,000', p: 'A \u20AC2,000 reservation takes the apartment off the market while you prepare the contract. It counts toward the price.', img: 'lobby', inset: 'plan' },
    { t: 'Sign the contract', p: 'The contract names your apartment, its floor plan, the specifications and the handover date.', img: 'courtyard', inset: 'plan' },
    { t: 'Pay in installments', p: '30% at signing, 40% in installments during construction, 30% at handover. Mortgages through partner banks.', img: 'living', inset: 'plan' },
    { t: 'Get your keys', p: 'Handover is planned for Q4 2027. We walk through the apartment with you before you sign for the keys.', img: 'balcony', inset: 'plan' }
  ],

  payment: [[30, 'at signing'], [40, 'in installments during construction'], [30, 'at handover']],

  specs: [
    'Earthquake-resistant reinforced-concrete frame',
    '10 cm facade insulation, ventilated stone facade',
    'Triple-glazed aluminium windows',
    'Underfloor heating with heat pumps',
    'Two Schindler elevators',
    'Video intercom and 24/7 cameras',
    'Underground garage with EV chargers',
    'Courtyard garden and children\u2019s playground'
  ],

  distances: [
    ['Mother Teresa Boulevard', 6], ['Gërmia Park', 12], ['University of Prishtina', 7],
    ['American Hospital', 9], ['Prishtina Airport', 20]
  ],

  progress: {
    percent: 45,
    floor: 9,                                  // the structure has reached this floor
    steps: [
      { t: 'Permit', state: 'done' }, { t: 'Foundations', state: 'done' },
      { t: 'Structure', state: 'current', note: '45%' }, { t: 'Facade' }, { t: 'Interiors' }, { t: 'Handover', note: 'Q4 2027' }
    ]
  },

  interiors: [
    { img: 'living', alt: 'Corner living room with a cream sofa, a dining table and two balcony doors' },
    { img: 'kitchen', alt: 'Walnut kitchen with a stone wall and brass tap' },
    { img: 'bedroom', alt: 'Main bedroom with a walnut wall and soft evening light' },
    { img: 'bathroom', alt: 'Bathroom in light stone with a glass shower and brass fittings' },
    { img: 'balcony', alt: 'Penthouse living room with a stone island and doors to the terrace' }
  ],

  // Hero photo and the hand-traced floor outlines (pixel coordinates of the 2560 x 1593 master).
  // Regenerate with tools/trace_floors.py when the photo changes.
  hero: {
    img: 'hero', width: 2560, height: 1593,
    alt: 'Arbëria Heights, a 16-floor residential tower of light stone and glass balconies in Dragodan, Prishtina, in late-afternoon light',
    floors: ["1231,1294 1230,1302 1238,1325 1239,1334 1231,1337 1232,1354 1230,1357 1786,1357 1785,1354 1764,1351 1784,1348 1785,1331 1770,1328 1774,1317 1786,1294", "1231,1230 1231,1242 1238,1262 1238,1271 1230,1273 1231,1294 1786,1294 1786,1268 1770,1265 1787,1230", "1230,1167 1231,1178 1237,1198 1237,1207 1230,1210 1232,1213 1231,1230 1787,1230 1787,1204 1770,1201 1781,1178 1784,1175 1786,1167", "1230,1103 1229,1109 1239,1144 1230,1147 1230,1167 1786,1167 1786,1164 1782,1161 1785,1144 1788,1141 1768,1138 1788,1106 1787,1103", "1230,1040 1229,1046 1239,1080 1230,1083 1231,1089 1246,1092 1231,1095 1230,1103 1787,1103 1785,1098 1786,1089 1784,1086 1785,1080 1788,1077 1768,1075 1788,1043 1787,1040", "1230,977 1232,997 1237,1014 1237,1017 1231,1020 1231,1026 1246,1028 1231,1031 1231,1034 1246,1037 1230,1040 1787,1040 1785,1031 1786,1017 1789,1014 1772,1011 1775,1008 1775,1000 1782,991 1784,982 1787,979 1786,977", "1230,913 1230,922 1239,951 1231,954 1241,956 1231,959 1242,962 1231,965 1231,971 1242,974 1230,977 1786,977 1784,971 1785,951 1771,948 1778,945 1772,942 1786,916 1786,913", "1231,850 1230,858 1238,882 1239,890 1231,893 1232,910 1230,913 1786,913 1785,910 1764,907 1784,905 1785,887 1770,884 1774,873 1786,850", "1231,786 1231,798 1238,818 1238,827 1230,830 1231,850 1786,850 1786,824 1770,821 1787,786", "1230,723 1231,735 1237,755 1237,763 1230,766 1232,769 1231,786 1787,786 1787,760 1770,758 1781,735 1784,732 1786,723", "1230,660 1229,665 1239,700 1230,703 1230,723 1786,723 1786,720 1782,717 1785,700 1788,697 1768,694 1788,662 1787,660", "1230,596 1229,602 1239,637 1230,639 1231,645 1246,648 1231,651 1230,660 1787,660 1785,654 1786,645 1784,642 1785,637 1788,634 1768,631 1788,599 1787,596", "1230,533 1232,553 1237,570 1237,573 1231,576 1231,582 1246,585 1231,588 1231,590 1246,593 1230,596 1787,596 1785,588 1786,573 1789,570 1772,567 1775,564 1775,556 1782,547 1784,539 1787,536 1786,533", "1231,469 1230,481 1236,510 1231,513 1233,527 1230,530 1230,533 1786,533 1784,524 1784,507 1769,504 1782,478 1785,475 1785,469", "1233,406 1232,418 1234,420 1239,446 1231,449 1231,469 1785,469 1787,467 1783,464 1785,455 1784,452 1786,449 1785,446 1768,443 1770,435 1784,412 1785,406", "1246,343 1246,403 1233,406 1785,406 1786,400 1765,397 1765,392 1768,389 1782,386 1783,380 1765,377 1764,343"]
  }
};
