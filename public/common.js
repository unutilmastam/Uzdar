'use strict';
/* Shared by the site and the admin panel */
const $ = id => document.getElementById(id);
const nf = n => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// keep short prepositions with the next word
const tie = s => String(s ?? '').replace(/(^|[\s(])([а-яё]{1,2}) /gi, '$1$2\u00a0');
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
// one icon family: 28px grid, 1.7 line, a single accent part (class "a")
const ICONS = {
  plaster: '<path d="M4 5h20l-6 8h-8z"/><path d="M11 13v5h6v-5"/><path class="a" d="M14 18v3c0 3-7 1-7 5"/><path d="M20 22h4"/>',
  screed: '<path d="M4 10l10-5 10 5-10 5z"/><path class="a" d="M4 15l10 5 10-5"/><path d="M4 20l10 5 10-5"/>',
  plumb: '<path d="M4 9h11a5 5 0 0 1 5 5v2"/><path d="M4 14h11v2"/><path d="M14 16h7M10 9V5M7 5h6"/><path class="a" d="M17.500 20c1.700 2 2.300 2.900 2.300 3.900a2.300 2.300 0 0 1-4.600 0c0-1 .6-1.900 2.300-3.900z"/>',
  electro: '<rect x="4" y="4" width="20" height="20" rx="3"/><path class="a" d="M15 8l-5 7h4l-1 5 5-7h-4z"/>',
  heat: '<path d="M4 23h20"/><path d="M4 19h20"/><path class="a" d="M8 15c-2-3 2-4 0-8M14 15c-2-3 2-4 0-8M20 15c-2-3 2-4 0-8"/>',
  putty: '<path d="M5 14h18l-3 9H8z"/><path d="M12 14V5h4v9"/><path class="a" d="M10 18.500h8"/>',
  paint: '<rect x="4" y="4" width="17" height="7" rx="1.500"/><path d="M21 7.500h3V14H14v3"/><path class="a" d="M12 17h4v7h-4z"/>',
  wallpaper: '<path d="M8 5h15v18H8"/><path d="M8 5a3 3 0 0 0 0 6v12"/><path class="a" d="M13 9v10M18 9v10"/>',
  tile: '<path d="M4 4h9v9H4zM15 4h9v9h-9zM4 15h9v9H4z"/><path class="a" d="M17 17l6-1 1 6-6 1z"/>',
  laminate: '<path d="M4 6h20M4 12h20M4 18h20M4 24h20"/><path d="M11 6v6M18 12v6M9 18v6"/><path class="a" d="M17 6v6"/>',
  vinyl: '<path d="M14 4l9 4v6c0 5-4 8.500-9 10-5-1.500-9-5-9-10V8z"/><path class="a" d="M14 10c2.500 3 3.500 4.300 3.500 5.800a3.500 3.500 0 0 1-7 0c0-1.500 1-2.800 3.500-5.800z"/>',
  ceiling: '<path d="M3 5h22"/><path d="M5 5c3 4 15 4 18 0"/><path class="a" d="M10 13h8l3 10H7z"/><path d="M12 13v-2h4v2"/>',
  door: '<path d="M7 24V4h14v20"/><path d="M4 24h20"/><path class="a" d="M17 13v3"/>',
  phone: '<path d="M9 4l3 6-3 2c1 3 4 6 7 7l2-3 6 3c0 3-2 5-5 5C11 23 5 17 4 9c0-3 2-5 5-5z"/>',
  telegram: '<path d="M4 13l20-8-4 19-6-5-3 4v-6z"/><path class="a" d="M11 17l9-8"/>',
  chat: '<path d="M4 6h20v14H13l-5 4v-4H4z"/><path class="a" d="M9 11h10M9 15h6"/>',
  area: '<path d="M5 5h18v18H5z"/><path class="a" d="M10 18l8-8M13 10h5v5"/>',
  time: '<circle cx="14" cy="14" r="10"/><path class="a" d="M14 8v6l4 3"/>',
  price: '<path d="M10 24V5h6a5 5 0 0 1 0 10H7"/><path class="a" d="M7 19h9"/>',
  work: '<path d="M4 24V12l10-8 10 8v12z"/><path class="a" d="M10 17l3 3 6-6"/>',
  look: '<path d="M3 14c5-9 17-9 22 0-5 9-17 9-22 0z"/><circle class="a" cx="14" cy="14" r="3.500"/>',
  photo: '<path d="M4 8h5l2-3h6l2 3h5v15H4z"/><circle class="a" cx="14" cy="15" r="4"/>',
  arrow: '<path d="M5 14h18M16 7l7 7-7 7"/>',
  close: '<path d="M6 6l16 16M22 6L6 22"/>',
  sun: '<circle class="a" cx="14" cy="14" r="5"/><path d="M14 3v3M14 22v3M3 14h3M22 14h3M6 6l2 2M20 20l2 2M22 6l-2 2M8 20l-2 2"/>',
  bulb: '<path d="M10 20c0-3-4-4-4-9a8 8 0 0 1 16 0c0 5-4 6-4 9z"/><path class="a" d="M11 24h6"/>',
  star: '<path d="M14 3.500l3.200 6.800 7.300 1-5.300 5.200 1.300 7.400L14 20.300l-6.500 3.600 1.300-7.400-5.300-5.200 7.300-1z"/><path class="a" d="M14 9v7"/>',
  people: '<circle cx="14" cy="9" r="4"/><path d="M6.500 23c0-5 3-7.500 7.500-7.500s7.500 2.500 7.500 7.500z"/><path class="a" d="M5.500 12.500a3 3 0 1 1 1.500-5.500M22.500 12.500a3 3 0 1 0-1.500-5.500M3 20c0-2 .8-3.500 2.500-4.200M25 20c0-2-.8-3.500-2.500-4.200"/>',
  gem: '<path d="M8 5h12l5 7-11 12L3 12z"/><path class="a" d="M3 12h22M10 12l4 12 4-12-4-7z"/>',
  shield: '<path d="M14 3l9 3.500V13c0 6-4 9.500-9 12-5-2.500-9-6-9-12V6.500z"/><path class="a" d="M9.500 13.500l3.500 3.500 5.500-6"/>',
  like: '<path d="M9 24V12l5-9c2.500 0 3.500 2 3 4.500L16 11h6.500c2 0 2.800 1.500 2.400 3l-2 8c-.3 1.300-1.300 2-2.600 2z"/><path class="a" d="M4 12v12"/>',
  home: '<path d="M4 13L14 4l10 9v11H4z"/><path class="a" d="M11 24v-7h6v7"/>',
  play: '<path d="M9 5l14 9-14 9z"/>',
  moon: '<path d="M23 17A10 10 0 1 1 11 5a8 8 0 0 0 12 12z"/><path class="a" d="M20 5v4M18 7h4"/>',
  hands: '<path d="M2.500 9l5-3 5 2 3-1.500 4 .500 6 3.500-3 8-2.500.5M5 17l-2.500-8"/><path class="a" d="M12.500 8L9 13c1.500 1.800 3.500 1.500 5-.5l1.500-1 6.500 6.500c1 1.500-1 3-2.300 1.800.6 1.700-1.400 2.900-2.700 1.700-.3 1.500-2.300 1.800-3.300.5L6 16.500"/>',
  headset: '<path d="M5 16v-2a9 9 0 0 1 18 0v2"/><path d="M5 15h3v6H6.500A2.500 2.500 0 0 1 4 18.500V16a1 1 0 0 1 1-1zM23 15h-3v6h1.500a2.500 2.500 0 0 0 2.500-2.500V16a1 1 0 0 0-1-1z"/><path class="a" d="M21 21c0 2.500-2 3.500-5 3.500M13 24.500h3"/>',
  cup: '<path d="M8 4h12v7a6 6 0 0 1-12 0z"/><path d="M8 6H4c0 4 1.500 6 4.500 6.500M20 6h4c0 4-1.500 6-4.500 6.500"/><path class="a" d="M14 17v4M9 24h10M11 21h6"/>',
  towers: '<path d="M5 24V9l8-3v18M13 24V12l10 3v9M3 24h22"/><path class="a" d="M8.500 12v.01M8.500 16v.01M8.500 20v.01M17 18v.01M17 21v.01M20 19v.01M20 21.500v.01"/>',
  grid: '<path d="M4 4h8v8H4zM16 4h8v8h-8zM4 16h8v8H4z"/><path class="a" d="M16 16h8v8h-8z"/>',
  pin: '<path d="M14 25c-5-6-8-9.500-8-13.500a8 8 0 0 1 16 0c0 4-3 7.500-8 13.500z"/><circle class="a" cx="14" cy="11.500" r="3"/>',
  check: '<path d="M5 14.500l6 6L23 8"/>',
  menu: '<path d="M4 9h20M4 19h20"/>',
  plus: '<path d="M14 5v18M5 14h18"/>',
  up: '<path d="M14 23V5M7 12l7-7 7 7"/>',
  down: '<path d="M14 5v18M7 16l7 7 7-7"/>',
  trash: '<path d="M5 8h18M11 8V5h6v3M7 8l1 16h12l1-16"/><path class="a" d="M12 12v8M16 12v8"/>',
  inbox: '<path d="M4 16l4-10h12l4 10v7H4z"/><path class="a" d="M4 16h6l1.500 3h5l1.500-3h6"/>',
  calc: '<rect x="5" y="3" width="18" height="22" rx="2"/><path class="a" d="M9 8h10"/><path d="M10 14h.01M14 14h.01M18 14h.01M10 19h.01M14 19h.01M18 19h.01"/>',
  list: '<path d="M10 7h14M10 14h14M10 21h14"/><path class="a" d="M4 7h2M4 14h2M4 21h2"/>',
  text: '<path d="M5 8V5h18v3M14 5v18"/><path class="a" d="M10 23h8"/>',
  toggle: '<rect x="3" y="8" width="22" height="12" rx="6"/><circle class="a" cx="19" cy="14" r="3"/>',
  lock: '<rect x="5" y="12" width="18" height="12" rx="2"/><path d="M9 12V9a5 5 0 0 1 10 0v3"/><path class="a" d="M14 17v3"/>',
  steps: '<path d="M4 23h6v-6h6v-6h6V5"/><path class="a" d="M4 17l12-12"/>',
  exit: '<path d="M12 5H5v18h7"/><path class="a" d="M11 14h13M19 9l5 5-5 5"/>',
};
const ico = n => `<svg class="ico" viewBox="0 0 28 28" aria-hidden="true">${ICONS[n] || ICONS.work}</svg>`;

/* Data access. On the real site everything goes to server.js.
   demo.js (preview copy only) replaces this object with browser storage. */
const Store = window.Store || (() => {
  const call = async (method, url, data, raw) => {
    const r = await fetch('api/' + url, { method, headers: { 'X-Site': '1', ...(data !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}) }, body: raw ? data : data === undefined ? undefined : JSON.stringify(data) });
    const v = await r.json().catch(() => ({ error: 'Сервер не отвечает' }));
    if (!r.ok) throw Object.assign(new Error(v.error || 'Ошибка сервера'), { status: r.status });
    return v;
  };
  return {
    content: () => call('GET', 'content'), lead: v => call('POST', 'lead', v),
    me: () => call('GET', 'me').then(v => v.ok), login: password => call('POST', 'login', { password }), logout: () => call('POST', 'logout', {}),
    save: c => call('PUT', 'content', c), upload: blob => call('POST', 'upload', blob, true).then(v => v.src),
    leads: () => call('GET', 'leads'), setLead: (id, state) => call('POST', 'leads', { id, state }), password: (old, next) => call('POST', 'password', { old, next }),
  };
})();
