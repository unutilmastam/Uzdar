'use strict';
const $ = id => document.getElementById(id);
const nf = n => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
// keep short prepositions with the next word
const tie = s => s.replace(/(^|[\s(])([а-яё]{1,2}) /gi, '$1$2\u00a0');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = 'assets/img/';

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
};
const ico = n => `<svg class="ico" viewBox="0 0 28 28" aria-hidden="true">${ICONS[n]}</svg>`;
document.querySelectorAll('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', ico(e.dataset.i)));
document.querySelectorAll('[data-go]').forEach(e => e.insertAdjacentHTML('beforeend', ico('arrow')));

const services = [
  ['plaster', 1, 'Механизированная штукатурка', 'от 650 ₽/м²', 'Станция подаёт раствор под давлением, стены выводим по маякам.', '65% 50%'],
  ['screed', 0, 'Сухая стяжка', 'от 950 ₽/м²', 'Керамзитовая засыпка и гипсоволокнистые листы. Без воды и долгой сушки.', '60% 50%'],
  ['plumb', 0, 'Сантехника', 'от 1 700 ₽/м²', 'Трубы, коллекторы, установка ванны, раковин и смесителей.', '50% 50%'],
  ['electro', 1, 'Электрика', 'от 1 900 ₽/м²', 'Проводка, розетки, освещение и сборка щита с подписанными автоматами.', '20% 40%'],
];
$('serv').innerHTML = services.map(([i, big, t, p, d, pos]) =>
  `<li class="${big ? 'big' : ''}"><figure class="rv"><img src="${IMG + i}.jpg" alt="${t}" style="object-position:${pos}" loading="lazy"></figure><div class="t"><h3>${ico(i)}${tie(t)}</h3><span>${p}</span></div><p>${tie(d)}</p></li>`).join('');

const finish = [
  ['heat', 'Тёплый пол', 'от 900 ₽/м²', '50% 100%'],
  ['putty', 'Шпаклёвка', 'от 450 ₽/м²', '60% 40%'],
  ['paint', 'Покраска', 'от 400 ₽/м²', '45% 40%'],
  ['wallpaper', 'Обои', 'от 400 ₽/м²', '100% 40%'],
  ['tile', 'Плитка', 'от 2 400 ₽/м²', '50% 50%'],
  ['laminate', 'Ламинат', 'от 550 ₽/м²', '50% 70%'],
  ['kitchen', 'Кварцвинил', 'от 550 ₽/м²', '60% 100%', 'vinyl'],
  ['ceiling', 'Натяжные потолки', 'от 900 ₽/м²', '50% 0%'],
  ['door', 'Установка дверей', 'от 6 000 ₽', '100% 50%'],
];
$('view').innerHTML = finish.map(([i, t, , pos], n) => `<img src="${IMG + i}.jpg" alt="${t}" style="object-position:${pos}" class="${n === 4 ? 'on' : ''}" loading="lazy">`).join('');
$('fin').innerHTML = finish.map(([i, t, p, , ic], n) => `<li><button type="button" aria-pressed="${n === 4}">${ico(ic || i)}<span>${t}</span><b>${p}</b></button></li>`).join('');
const pick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  [...$('fin').querySelectorAll('button')].forEach((x, n) => {
    x.setAttribute('aria-pressed', x === b);
    $('view').children[n].classList.toggle('on', x === b);
  });
};
for (const ev of ['pointerover', 'click', 'focusin']) $('fin').addEventListener(ev, pick);

const objects = window.OBJECTS;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const facts = o => `<dl><div><dt>Площадь</dt><dd>${esc(o.area)}</dd></div><div><dt>Срок</dt><dd>${esc(o.time)}</dd></div><div><dt>Работы</dt><dd>${esc(o.scope)}</dd></div></dl>`;
const draw = f => {
  const list = objects.filter(o => f === 'Все' || o.type === f);
  $('obj').innerHTML = list.map((o, n) => `<li class="${n || list.length % 2 === 0 ? '' : 'first'}"><button type="button" class="open" data-n="${objects.indexOf(o)}" aria-label="Открыть фото: ${esc(o.title)}"></button><figure class="rv"><img src="${IMG + esc(o.photos[0][0])}" alt="${esc(o.title)}"><span class="cnt">${ico('photo')}${o.photos.length}</span></figure><div class="c"><h3>${tie(esc(o.title))}</h3><p>${tie(esc(o.text))}</p>${facts(o)}</div></li>`).join('');
  $('chips').innerHTML = ['Все', ...new Set(objects.map(o => o.type))].map(c => `<button type="button" aria-pressed="${c === f}">${esc(c)}</button>`).join('');
};
draw('Все');
$('chips').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = [...$('chips').children].indexOf(b);
  draw(b.textContent);
  $('chips').children[i].focus();
});

// photo viewer for one object
{
  const dlg = $('viewer');
  let o, at = 0;
  const go = i => {
    at = (i + o.photos.length) % o.photos.length;
    const im = dlg.querySelector('.shot img');
    im.src = IMG + o.photos[at][0]; im.alt = o.photos[at][1];
    if (!still) im.animate([{ opacity: .2, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
    dlg.querySelector('.name').textContent = `${o.photos[at][1]}, ${at + 1} из ${o.photos.length}`;
    [...dlg.querySelectorAll('.th button')].forEach((b, n) => b.setAttribute('aria-current', n === at));
  };
  $('obj').addEventListener('click', e => {
    const b = e.target.closest('.open');
    if (!b) return;
    o = objects[b.dataset.n];
    dlg.querySelector('.info').innerHTML = `<h3>${tie(esc(o.title))}</h3><p>${tie(esc(o.text))}</p>${facts(o)}`;
    dlg.querySelector('.th').innerHTML = o.photos.map(([s, t]) => `<button type="button" aria-label="${esc(t)}"><img src="${IMG + esc(s)}" alt=""></button>`).join('');
    go(0); dlg.showModal();
  });
  dlg.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === dlg || b?.matches('.x')) dlg.close();
    else if (b?.matches('.prev')) go(at - 1);
    else if (b?.matches('.next')) go(at + 1);
    else if (b) go([...b.parentNode.children].indexOf(b));
    else if (e.target.closest('.info a')) dlg.close();
  });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(at - 1); if (e.key === 'ArrowRight') go(at + 1); });
}

$('steps').innerHTML = [
  ['1–3 дня', 'Замер и смета', 'Проверяем стены и пол лазером, согласуем план и цену.', 'empty'],
  ['2–3 недели', 'Электрика и вода', 'Прокладываем кабель и трубы, собираем щит и коллектор.', 'wires'],
  ['2–3 недели', 'Штукатурка и стяжка', 'Выводим стены станцией, выравниваем пол и углы.', 'putty'],
  ['5–8 недель', 'Чистовая отделка', 'Плитка, полы, покраска, двери и свет. Убираем и сдаём.', 'final'],
].map(([d, t, p, im], i) => `<li style="--i:${i}"><figure class="rv"><img src="${IMG + im}.jpg" alt="${t}" loading="lazy"></figure><div><b>${d}</b><h3>${tie(t)}</h3><p>${tie(p)}</p></div></li>`).join('');

// before / after
const wipe = v => $('ba').style.setProperty('--x', v + '%');
let touched = still;
$('bar').addEventListener('input', e => { touched = true; wipe(+e.target.value); });
{ // opening sweep: the bare room gives way to the finished one
  const t0 = performance.now(), T = 2600;
  const run = now => {
    if (touched) return;
    const p = Math.min(1, Math.max(0, (now - t0 - 500) / T)), e = 1 - (1 - p) ** 4;
    wipe(96 - 50 * e - 16 * Math.sin(Math.PI * e));
    if (p < 1) requestAnimationFrame(run);
  };
  if (!still) requestAnimationFrame(run);
}

// calculator: [name, unit, rate, units per m² of floor, m² of floor per day]
const WALL = 2.7;
const works = [ // same order as WI
  ['Механизированная штукатурка', 'м² стен', 650, WALL, 15],
  ['Сухая стяжка', 'м² пола', 950, 1, 30],
  ['Электрика', 'м² пола', 1900, 1, 5],
  ['Сантехника', 'м² пола', 1700, 1, 6],
  ['Тёплый пол', 'м²', 900, .5, 30],
  ['Шпаклёвка', 'м² стен', 450, WALL, 6],
  ['Покраска или обои', 'м² стен', 400, WALL, 8],
  ['Плитка', 'м²', 2400, .4, 4],
  ['Ламинат или кварцвинил', 'м²', 550, .8, 20],
  ['Натяжной потолок', 'м²', 900, 1, 30],
  ['Установка дверей', 'шт.', 6000, 1 / 15, 30],
];
const WI = ['plaster', 'screed', 'electro', 'plumb', 'heat', 'putty', 'paint', 'tile', 'laminate', 'ceiling', 'door'];
$('rows').innerHTML = works.map((w, i) => `<label class="row"><input type="checkbox" id="w${i}" checked>${ico(WI[i])}<span>${w[0]}<small id="q${i}"></small></span><b id="s${i}"></b></label>`).join('');
let shown = 0, tick = 0;
const count = to => {
  cancelAnimationFrame(tick);
  const from = shown, t0 = performance.now();
  const step = now => {
    const p = still ? 1 : Math.min(1, (now - t0) / 450);
    shown = p === 1 ? to : from + (to - from) * (1 - (1 - p) ** 3);
    $('total').textContent = nf(shown) + ' ₽';
    if (p < 1) tick = requestAnimationFrame(step);
  };
  step(t0);
};
const calc = () => {
  const a = +$('area').value;
  let sum = 0, days = 0;
  works.forEach(([, u, rate, k, speed], i) => {
    const q = Math.max(1, Math.round(a * k)), s = q * rate;
    $('q' + i).textContent = `${q} ${u} по ${nf(rate)} ₽`;
    $('s' + i).textContent = nf(s) + ' ₽';
    if ($('w' + i).checked) { sum += s; days += a / speed; }
  });
  const weeks = Math.ceil(days / 6);
  $('areaOut').textContent = a + ' м²';
  $('area').style.setProperty('--p', (a - 20) / 230 * 100 + '%');
  count(sum);
  $('per').textContent = nf(sum / a) + ' ₽';
  $('term').textContent = !sum ? 'выберите работы' : weeks < 2 ? 'до недели' : `около ${weeks} ${weeks % 10 === 1 && weeks % 100 !== 11 ? 'недели' : 'недель'}`;
  $('wall').textContent = Math.round(a * WALL) + ' м²';
};
$('ceny').addEventListener('input', calc);
calc();

// design mock-up: the form is not connected to anything yet
$('form').addEventListener('submit', e => {
  e.preventDefault();
  e.target.querySelector('button').textContent = 'Макет: заявка пока никуда не отправляется';
});

// scroll-driven 3D films
const film = (id, dir, total, stages) => {
  const root = $(id), cv = root.querySelector('canvas'), cx = cv.getContext('2d');
  const h = root.querySelector('h2'), p = root.querySelector('p'), list = root.querySelector('.list'), line = root.querySelector('.line i');
  const small = innerWidth < 820, frames = [];
  let cur = 0, drawn = -1, stage = -1, started = false;
  list.innerHTML = stages.map(s => `<li><button type="button">${s[1]}</button></li>`).join('');
  const top = () => document.querySelector('header').offsetHeight; // the film sticks under the header
  const span = () => root.offsetHeight - innerHeight + top();
  const show = i => {
    let k = i;
    for (let d = 0; d < total && !frames[k]; d++) k = frames[i - d] ? i - d : i + d; // nearest loaded frame
    if (!frames[k] || k === drawn) return;
    cx.drawImage(frames[k], 0, 0, cv.width, cv.height);
    drawn = k;
  };
  const load = i => new Promise(done => {
    const im = new Image();
    im.onload = async () => { try { await im.decode(); } catch {} frames[i] = im; done(); };
    im.onerror = done;
    im.src = `assets/seq/${dir}/${String(i).padStart(3, '0')}.webp`;
  });
  const loadAll = async () => {
    await load(0); show(0);
    const order = [];
    for (const step of small ? [16, 8, 4, 2] : [16, 8, 4, 2, 1]) for (let i = 0; i < total; i += step) if (!order.includes(i) && i) order.push(i);
    order.push(total - 1);
    let n = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (n < order.length) await load(order[n++]); }));
  };
  const loop = () => {
    const r = root.getBoundingClientRect();
    if (r.bottom > -200 && r.top < innerHeight + 200) {
      const t = Math.min(1, Math.max(0, (top() - r.top) / span()));
      const goal = Math.min(1, t / .94) * (total - 1); // hold the finished room at the end
      cur += (goal - cur) * (still ? 1 : .16);
      if (Math.abs(goal - cur) < .02) cur = goal;
      show(Math.round(cur));
      const f = cur / (total - 1);
      line.style.transform = `scaleX(${f})`;
      let s = 0;
      stages.forEach((x, i) => { if (f >= x[0]) s = i; });
      if (s !== stage) {
        stage = s;
        h.textContent = stages[s][1]; p.textContent = tie(stages[s][2]);
        for (const el of [h, p]) if (!still) el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
        [...list.children].forEach((li, i) => { li.className = i < s ? 'ok' : i === s ? 'now' : ''; });
      }
    }
    requestAnimationFrame(loop);
  };
  list.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = [...list.children].indexOf(b.parentNode), next = stages[i + 1] ? stages[i + 1][0] : 1.06;
    scrollTo({ top: root.offsetTop - top() + (stages[i][0] + (next - stages[i][0]) * .75) * .94 * span(), behavior: 'smooth' });
  });
  new IntersectionObserver((es, o) => { if (!started && es.some(x => x.isIntersecting)) { started = true; o.disconnect(); loadAll(); } }, { rootMargin: '150%' }).observe(root);
  loop();
};
film('build', 'build', 150, [
  [0, 'Голый бетон', 'Приезжаем, замеряем, проверяем стены и пол лазером.'],
  [.035, 'Электрика', 'Кабель в гофре, подрозетники, выводы под свет.'],
  [.13, 'Сантехника', 'Горячая и холодная вода, коллекторный шкаф.'],
  [.2, 'Штукатурка станцией', 'Станция подаёт раствор на стены, прячем проводку и выводим плоскость.'],
  [.363, 'Сухая стяжка', 'Листы ложатся на засыпку. Ждать высыхания не нужно.'],
  [.445, 'Тёплый пол', 'Раскладываем контуры и проверяем до закрытия пола.'],
  [.485, 'Шпаклёвка', 'Убираем поры и риски, готовим стены под отделку.'],
  [.545, 'Покраска и обои', 'Одна стена под покраску, другая под обои.'],
  [.6, 'Ламинат', 'Или кварцвинил, если нужна защита от воды.'],
  [.67, 'Натяжной потолок', 'Закрываем коммуникации, ставим точечный свет.'],
  [.742, 'Двери и панели', 'Ставим двери, реечную стену и стеллаж.'],
  [.815, 'Готово', 'Можно заносить мебель и включать свет.'],
]);
film('bath', 'bath', 70, [
  [0, 'Гидроизоляция', 'Закрываем стены и пол от воды.'],
  [.09, 'Плитка', 'Кладём по одной, держим ровный шов.'],
  [.48, 'Сантехника', 'Ставим ванну, смеситель, тумбу и раковину.'],
  [.78, 'Свет и зеркало', 'Подключаем подсветку. Ванная готова.'],
]);

// reveals: images wipe open, headings rise. Without JS everything is simply visible.
if (!still) {
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const kids = e.target.matches('.rv') ? 0 : 1;
    e.target.animate(kids ? [{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }]
      : [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: kids ? 700 : 1000, easing: 'cubic-bezier(.2,.75,.2,1)' });
  }), { threshold: .12 });
  document.querySelectorAll('.rv,.head h2,.head p,.quick a,.row,.sum,details,.faq aside,.con>div').forEach(x => seen.observe(x));
  // object cards lean towards the pointer
  $('obj').addEventListener('pointermove', e => {
    const c = e.target.closest('li');
    if (!c || e.pointerType !== 'mouse') return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = `perspective(1400px) rotateX(${-y * 4}deg) rotateY(${x * 4}deg)`;
  });
  $('obj').addEventListener('pointerout', e => { const c = e.target.closest('li'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
}
