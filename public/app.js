'use strict';
(async () => {
  document.querySelectorAll('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', ico(e.dataset.i)));
  document.querySelectorAll('[data-go]').forEach(e => e.insertAdjacentHTML('beforeend', ico('arrow')));
  let C;
  try { C = await Store.content(); } catch {
    $('uslugi').innerHTML = '<div class="head"><h2>Сайт обновляется</h2><p>Загляните через несколько минут.</p></div>';
    hero(); return;
  }
  const S = C.show, on = a => a.filter(x => x.on);
  const cats = on(C.cats), works = on(C.works).filter(w => cats.some(c => c.id === w.cat));
  const red = document.body.classList.contains('red');
  const small = u => u.startsWith('м²') ? '₽/м²' : '₽';
  const priced = w => S.prices && w.priceOn && w.price > 0, timed = w => S.times && w.timeOn && w.speed > 0;
  const price = w => `от ${nf(w.price)} ${small(w.unit)}`;
  const span = w => { const d = Math.max(1, Math.ceil(C.calc.start / w.speed - 1e-6)); return `${d} ${plural(d, 'день', 'дня', 'дней')} на ${C.calc.start} м²`; };

  // ---- texts and contacts
  const site = C.site, tel = 'tel:' + site.phone.replace(/[^\d+]/g, '');
  document.title = `${site.name}. ${site.title}`;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = tie(site[e.dataset.t]); if (!site[e.dataset.t]) e.closest('.adr')?.remove(); });
  document.querySelectorAll('[data-h]').forEach(e => { const [k, f] = e.dataset.h.split('.'); if (C.heads?.[k]) e.textContent = tie(C.heads[k][f]); });
  if (C.compare) for (const k of ['before', 'after']) if (C.compare[k]) $(k).src = C.compare[k];
  document.querySelectorAll('[data-tel]').forEach(a => { a.href = tel; const s = a.querySelector('span'); if (s) s.textContent = site.phone; });
  const word = /^(.*\S)(\s\S+|[A-ZА-ЯЁ][^A-ZА-ЯЁ\s]+)$/.exec(site.name); // BuildPro, Дом Мастер: the second part is coloured
  document.querySelectorAll('[data-brand]').forEach(e => { e.innerHTML = word ? `${esc(word[1])}<em>${esc(word[2])}</em>` : esc(site.name); e.style.setProperty('--fit', Math.min(1, 9 / site.name.length)); });
  const tg = site.telegram.trim().replace(/^@|^https?:\/\/t\.me\//, ''), mx = site.max.trim();
  $('ways').innerHTML = `<a href="${esc(tel)}">${ico('phone')}<span>${esc(site.phone)}</span></a>` +
    (tg ? `<a href="https://t.me/${encodeURIComponent(tg)}" target="_blank" rel="noopener">${ico('telegram')}<span>Telegram</span></a>` : '') +
    (/^https:\/\//.test(mx) ? `<a href="${esc(mx)}" target="_blank" rel="noopener">${ico('chat')}<span>MAX</span></a>` : '');
  const parts = { calc: 'ceny', film: 'build', bath: 'bath', objects: 'obekty', steps: 'etapy', faq: 'voprosy', compare: 'sravnenie', form: 'zayavka' };
  for (const [k, id] of Object.entries(parts)) if (S[k] === false) { $(id).remove(); document.querySelectorAll(`a[href="#${id}"]`).forEach(a => a.remove()); }
  const has = id => !!$(id);

  // ---- calculator maths, used by the quick answers too
  const calcWorks = works.filter(w => w.calcOn && w.factor > 0);
  const estimate = (a, list) => {
    let sum = 0, days = 0;
    for (const w of list) { sum += Math.max(1, Math.round(a * w.factor)) * w.price; if (w.speed > 0) days += a / w.speed; }
    return { sum, weeks: Math.ceil(days / C.calc.days - 1e-6) };
  };
  const base = estimate(C.calc.start, calcWorks), weeksText = n => n < 2 ? 'до недели' : `около ${n} ${plural(n, 'недели', 'недель', 'недель')}`;
  const quick = [
    ['work', 'Что вы делаете?', `${works.length} ${plural(works.length, 'вид', 'вида', 'видов')} работ: ${cats.map(c => c.name.toLowerCase()).join(', ')}.`, 'uslugi', 'Все услуги'],
    S.prices && base.sum && ['price', 'Сколько это стоит?', `Под ключ от ${nf(base.sum / C.calc.start)} ₽ за м². Свою сумму можно посчитать за минуту.`, 'ceny', 'Открыть калькулятор'],
    S.times && base.weeks && ['time', 'Сколько ждать?', `Квартира ${C.calc.start} м² занимает ${weeksText(base.weeks)}.`, 'etapy', 'Этапы и сроки'],
    ['look', 'Можно посмотреть работы?', 'Фото, площадь, срок и список работ по каждому объекту.', 'obekty', 'Готовые объекты'],
  ].filter(q => q && has(q[3]));
  if ($('quick')) $('quick').innerHTML = quick.map(([i, q, a, id, l]) => `<a href="#${id}">${ico(i)}<b>${q}</b><span>${tie(esc(a))}</span><u>${l}</u></a>`).join('');

  // ---- services
  // red design: an object on a dark card, until the owner uploads a photo of their own
  const CUTS = ['plaster', 'screed', 'plumb', 'electro', 'paint'];
  const tile = (name, src, pos, tag) => `<li>${tag}<figure class="${src.includes('/cut-') ? 'cut' : ''}"><img src="${esc(src)}" alt="" style="object-position:${esc(pos)}" loading="lazy"></figure><div class="t"><h3>${tie(esc(name))}</h3><i>${ico('arrow')}</i></div></li>`;
  const redCard = w => tile(w.name, CUTS.includes(w.id) && w.photo === `assets/img/${w.id}.jpg` ? `assets/img/cut-${w.id}.webp` : w.photo, w.pos, `<button type="button" class="open" data-w="${esc(w.id)}" aria-label="Подробнее: ${esc(w.name)}"></button>`);
  const combo = red ? on(C.home.combo || []).filter(x => x.name && x.photo) : [];
  const card = w => `<li><button type="button" class="open" data-w="${esc(w.id)}" aria-label="Подробнее: ${esc(w.name)}"></button><figure class="rv"><img src="${esc(w.photo)}" alt="${esc(w.name)}" style="object-position:${esc(w.pos)}" loading="lazy"></figure><div class="t"><h3>${ico(w.icon)}${tie(esc(w.name))}</h3>${priced(w) ? `<span>${price(w)}</span>` : ''}</div><p>${tie(esc(w.text))}</p></li>`;
  $('serv').innerHTML = works.filter(w => w.card && w.photo).map(red ? redCard : card).join('') + combo.map(x => tile(x.name, x.photo, '50% 50%', `<button type="button" class="open" data-ask data-work="${esc(x.name)}" aria-label="Оставить заявку: ${esc(x.name)}"></button>`)).join('');
  if (red) $('serv').style.setProperty('--n', [4, 7, 8].includes($('serv').children.length) ? 4 : 3);
  let shownCat = '';
  const list = id => { // works of one category
    shownCat = id;
    const a = id ? works.filter(w => w.cat === id) : works;
    $('cats').innerHTML = [{ id: '', name: 'Все работы' }, ...cats.filter(c => works.some(w => w.cat === c.id))].map(c => `<button type="button" data-c="${esc(c.id)}" aria-pressed="${c.id === id}">${esc(c.name)}<i>${c.id ? works.filter(w => w.cat === c.id).length : works.length}</i></button>`).join('');
    const pics = a.filter(w => w.photo), first = pics.find(w => w.id === 'tile') || pics[0];
    $('view').innerHTML = pics.map(w => `<img src="${esc(w.photo)}" alt="${esc(w.name)}" data-w="${esc(w.id)}" style="object-position:${esc(w.pos)}" class="${w === first ? 'on' : ''}" loading="lazy">`).join('');
    $('fin').innerHTML = a.map(w => `<li><button type="button" data-w="${esc(w.id)}" class="${w === first ? 'on' : ''}">${ico(w.icon)}<span>${esc(w.name)}</span>${priced(w) ? `<b>${price(w)}</b>` : ''}${ico('arrow')}</button></li>`).join('');
    if (!calm) [...$('fin').children].forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 28, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'backwards' }));
  };
  list('');
  $('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.c !== shownCat) { list(b.dataset.c); $('cats').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } });
  for (const ev of ['pointerover', 'focusin']) $('fin').addEventListener(ev, e => {
    const b = e.target.closest('button'); if (!b) return;
    $('fin').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    if ([...$('view').children].some(i => i.dataset.w === b.dataset.w)) [...$('view').children].forEach(i => i.classList.toggle('on', i.dataset.w === b.dataset.w));
  });

  // ---- dark design: first screen, numbers, about
  const H = C.home;
  if ($('stats')) {
    document.querySelectorAll('[data-m]').forEach(e => { const v = e.dataset.m.split('.').reduce((o, k) => o?.[k], H); e.textContent = tie(v); if (!v && e.closest('.badge')) e.closest('.badge').remove(); });
    $('aboutPic').src = H.about.photo || 'assets/img/living_b.jpg';
    const st = H.stats.filter(x => x.num);
    $('stats').innerHTML = st.map(x => `<li>${ico(x.icon)}<div><b>${esc(x.num)}</b><span>${tie(esc(x.text))}</span></div></li>`).join('');
    $('stats').hidden = !st.length;
    $('perks').innerHTML = H.perks.filter(x => x.text).map(x => `<li>${ico(x.icon)}<span>${tie(esc(x.text))}</span></li>`).join('');
    $('perks').style.setProperty('--n', $('perks').children.length);
    if (red) {
      $('feats').innerHTML = [...$('perks').children].slice(0, 3).map(x => x.outerHTML).join('');
      $('points').innerHTML = (H.about.points || []).filter(Boolean).map(t => `<li>${ico('check')}${tie(esc(t))}</li>`).join('');
      document.querySelectorAll('[data-tg]').forEach(a => { if (tg) Object.assign(a, { href: 'https://t.me/' + encodeURIComponent(tg), target: '_blank', rel: 'noopener' }); else { a.dataset.ask = ''; a.querySelector('span').textContent = 'Оставить заявку'; } });
      const me = $('hero'); if (!calm) me.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') me.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); });
      document.addEventListener('click', e => { const b = e.target.closest('[data-slide]'); if (!b) return; const l = $(b.dataset.slide), step = l.children[0].offsetWidth + 18, end = l.scrollWidth - l.clientWidth, to = l.scrollLeft + step * b.dataset.dir; l.scrollTo({ left: to < -9 ? end : to > end + step * .6 ? 0 : to, behavior: calm ? 'auto' : 'smooth' }); });
    }
    // points on the photo of the finished room; [work, left %, top %]
    const pts = [['ceiling', 31, 9], ['electro', 47, 26], ['paint', 19, 31], ['door', 88.5, 50], ['wallpaper', 80, 30], ['laminate', 72, 88], ['heat', 47, 91]].map(([id, x, y]) => [works.find(w => w.id === id), x, y]).filter(x => x[0]);
    $('dots').innerHTML = pts.map(([w, x, y], i) => `<button type="button" data-w="${esc(w.id)}" style="left:${x}%;top:${y}%;--d:${i * .35}s" class="${x > 62 ? 'lt' : ''}" aria-label="${esc(w.name)}"><i></i><span>${ico(w.icon)}<b>${esc(w.name)}</b>${priced(w) ? `<em>${price(w)}</em>` : ''}</span></button>`).join('');
    const rm = document.querySelector('.room'); rm.scrollLeft = (rm.scrollWidth - rm.clientWidth) * .55;
    const rv = on(C.reviews || []);
    if (!rv.length) { $('otzyvy').remove(); document.querySelectorAll('a[href="#otzyvy"]').forEach(a => a.remove()); }
    else $('reviews').innerHTML = rv.map(r => `<li>${red ? `<i>${esc(r.name.trim()[0] || '')}</i>` : ''}${r.stars > 0 ? `<div class="st" role="img" aria-label="Оценка ${Math.min(5, r.stars)} из 5">${ico('star').repeat(Math.min(5, r.stars))}</div>` : ''}<p>${tie(esc(r.text))}</p><b>${esc(r.name)}</b><span>${esc(r.object)}</span></li>`).join('');
  }

  // ---- windows: one closing behaviour for all of them
  const shut = (d, then = () => {}) => { if (calm || !d.open) { d.close(); return then(); } d.classList.add('bye'); setTimeout(() => { d.classList.remove('bye'); d.close(); then(); }, 240); };
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) shut(d); });
    d.addEventListener('cancel', e => { e.preventDefault(); shut(d); });
  });

  // work panel
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-w]'); if (!b) return;
    const w = works.find(x => x.id === b.dataset.w); if (!w) return;
    const inCalc = has('ceny') && calcWorks.includes(w);
    $('workBody').innerHTML = `${w.photo ? `<figure><img src="${esc(w.photo)}" alt="" style="object-position:${esc(w.pos)}"></figure>` : ''}<div class="in"><h3>${esc(w.name)}</h3><p>${tie(esc(w.text))}</p><dl>${priced(w) ? `<div><dt>${ico('price')}Цена</dt><dd>${price(w)}</dd></div>` : ''}${timed(w) ? `<div><dt>${ico('time')}Срок</dt><dd>${span(w)}</dd></div>` : ''}<div><dt>${ico('list')}Раздел</dt><dd>${esc(cats.find(c => c.id === w.cat).name)}</dd></div></dl><div class="acts">${has('zayavka') ? `<button type="button" class="btn" data-order="${esc(w.name)}">Заказать эту работу${ico('arrow')}</button>` : ''}${inCalc ? `<button type="button" class="btn line2" data-only="${esc(w.id)}">${ico('calc')}Посчитать только её</button>` : ''}</div></div>`;
    $('work').showModal();
  });
  $('work').addEventListener('click', e => {
    const o = e.target.closest('[data-order]'), c = e.target.closest('[data-only]');
    if (o) shut($('work'), () => ask(o.dataset.order));
    if (c) { calcWorks.forEach(w => { $('w-' + w.id).checked = w.id === c.dataset.only; }); count(); shut($('work'), () => { document.activeElement?.blur(); $('ceny').scrollIntoView(); }); }
  });

  // ---- objects
  if (has('obekty')) {
    const objects = on(C.objects).filter(o => o.photos.length);
    if (!objects.length) { $('obekty').remove(); document.querySelectorAll('a[href="#obekty"]').forEach(a => a.remove()); }
    else {
      const facts = o => `<dl>${[['area', 'Площадь', o.area], S.times && ['time', 'Срок', o.time], ['work', 'Работы', o.scope]].filter(x => x && x[2]).map(([, t, v]) => `<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
      const draw = f => {
        const a = objects.filter(o => !f || o.type === f), types = [...new Set(objects.map(o => o.type))];
        $('obj').innerHTML = a.map((o, n) => `<li class="${n || a.length % 2 === 0 ? '' : 'first'}"><button type="button" class="open" data-n="${objects.indexOf(o)}" aria-label="Открыть фото: ${esc(o.title)}"></button><figure class="rv"><img src="${esc(o.photos[0].src)}" alt="${esc(o.title)}" loading="lazy"><span class="cnt">${ico('photo')}${o.photos.length}</span></figure><div class="c"><h3>${tie(esc(o.title))}</h3><p>${tie(esc(o.text))}</p>${facts(o)}</div></li>`).join('');
        $('chips').innerHTML = ['', ...types].map(c => `<button type="button" data-c="${esc(c)}" aria-pressed="${c === f}">${esc(c || 'Все объекты')}</button>`).join('');
      };
      draw('');
      $('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { draw(b.dataset.c); $('chips').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); watch($('obj')); } });

      const dlg = $('viewer'), strip = dlg.querySelector('.strip');
      let o;
      const at = () => Math.round(strip.scrollLeft / strip.clientWidth);
      const go = i => strip.scrollTo({ left: ((i + o.photos.length) % o.photos.length) * strip.clientWidth, behavior: calm ? 'auto' : 'smooth' });
      const mark = () => {
        const k = Math.min(at(), o.photos.length - 1), p = o.photos[k];
        dlg.querySelector('.name').textContent = `${p.cap ? p.cap + ', ' : ''}${k + 1} из ${o.photos.length}`;
        [...dlg.querySelectorAll('.th button')].forEach((b, n) => b.setAttribute('aria-current', n === k));
      };
      strip.addEventListener('scroll', () => o && mark());
      $('obj').addEventListener('click', e => {
        const b = e.target.closest('.open'); if (!b) return;
        o = objects[b.dataset.n];
        dlg.querySelector('.info').innerHTML = `<h3>${tie(esc(o.title))}</h3><p>${tie(esc(o.text))}</p>${facts(o)}`;
        strip.innerHTML = o.photos.map(p => `<img src="${esc(p.src)}" alt="${esc(p.cap)}">`).join('');
        dlg.querySelector('.th').innerHTML = o.photos.map(p => `<button type="button" aria-label="${esc(p.cap || 'Фото')}"><img src="${esc(p.src)}" alt=""></button>`).join('');
        dlg.querySelectorAll('.nav').forEach(b => { b.hidden = o.photos.length < 2; });
        dlg.showModal(); strip.scrollLeft = 0; mark();
      });
      dlg.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.matches('.prev')) go(at() - 1); else if (b.matches('.next')) go(at() + 1); else if (b.closest('.th')) go([...b.parentNode.children].indexOf(b));
      });
      dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(at() - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(at() + 1); } });
    }
  }

  // ---- stages, questions
  if (has('etapy')) {
    const a = on(C.steps);
    $('steps').style.setProperty('--n', a.length);
    $('steps').innerHTML = a.map((s, i) => `<li style="--i:${i}"><figure class="rv"><img src="${esc(s.photo)}" alt="${esc(s.title)}" loading="lazy"></figure><div>${S.times && s.time ? `<b>${esc(s.time)}</b>` : ''}<h3>${tie(esc(s.title))}</h3><p>${tie(esc(s.text))}</p></div></li>`).join('');
  }
  if (has('voprosy') && !on(C.faq).length) { $('voprosy').remove(); document.querySelectorAll('a[href="#voprosy"]').forEach(a => a.remove()); }
  if (has('voprosy')) $('faq').innerHTML = on(C.faq).map((f, i) => `<details name="faq"${i ? '' : ' open'}><summary>${tie(esc(f.q))}</summary><p>${tie(esc(f.a))}</p></details>`).join('');

  // ---- calculator
  let count = () => {}, result = () => '';
  if (has('ceny')) {
    const K = C.calc, area = $('area');
    Object.assign(area, { min: K.min, max: K.max, value: K.start });
    $('calcNote').textContent = tie(K.note);
    $('rows').innerHTML = cats.map(c => [c, calcWorks.filter(w => w.cat === c.id)]).filter(x => x[1].length).map(([c, a]) => `<fieldset><legend>${esc(c.name)}</legend>${a.map(w => `<label class="row"><input type="checkbox" id="w-${esc(w.id)}"${w.checked ? ' checked' : ''}>${ico(w.icon)}<span>${esc(w.name)}<small></small></span><b></b></label>`).join('')}</fieldset>`).join('');
    let shown = 0, tick = 0;
    const roll = to => {
      cancelAnimationFrame(tick);
      const from = shown, t0 = performance.now();
      const step = now => {
        const p = calm ? 1 : Math.min(1, Math.max(0, now - t0) / 500);
        shown = p === 1 ? to : from + (to - from) * (1 - (1 - p) ** 3);
        $('total').textContent = nf(shown) + ' ₽';
        if (p < 1) tick = requestAnimationFrame(step);
      };
      step(t0);
    };
    const picked = () => calcWorks.filter(w => $('w-' + w.id).checked);
    count = () => {
      const a = +area.value, chosen = picked(), e = estimate(a, chosen);
      for (const w of calcWorks) {
        const q = Math.max(1, Math.round(a * w.factor)), r = $('w-' + w.id).closest('.row');
        r.querySelector('small').textContent = `${q} ${w.unit} по ${nf(w.price)} ₽`;
        r.querySelector('b').textContent = nf(q * w.price) + ' ₽';
      }
      $('areaOut').textContent = a + ' м²';
      area.style.setProperty('--p', (a - K.min) / (K.max - K.min) * 100 + '%');
      roll(e.sum);
      $('per').textContent = nf(e.sum / a) + ' ₽'; $('num').textContent = chosen.length;
      $('term').textContent = chosen.length ? weeksText(e.weeks) : 'выберите работы';
      $('termRow').hidden = !S.times;
      const all = Math.max(1, e.sum);
      $('split').innerHTML = cats.map(c => [c.name, chosen.filter(w => w.cat === c.id).reduce((s, w) => s + Math.max(1, Math.round(a * w.factor)) * w.price, 0)]).filter(x => x[1]).map(([n, v], i) => `<i style="flex:${v / all};--k:${i}" title="${esc(n)}: ${nf(v)} ₽"></i>`).join('');
      result = () => chosen.length ? `Расчёт на сайте: ${a} м², ${nf(e.sum)} ₽. ${chosen.map(w => w.name).join(', ')}` : '';
    };
    $('ceny').addEventListener('input', count);
    count();
  }

  // ---- request form
  let fromCalc = false;
  const ask = (work, withCalc) => {
    fromCalc = !!withCalc;
    $('sumLine').hidden = !fromCalc; $('sumLine').textContent = fromCalc ? result() : '';
    if (work && [...$('what').options].some(o => o.value === work)) $('what').value = work;
    $('askForm').hidden = false; $('askDone').hidden = true;
    $('ask').showModal();
  };
  $('what').innerHTML = ['Ремонт под ключ', 'Ремонт офиса', ...combo.map(x => x.name), ...works.map(w => w.name)].map(t => `<option>${esc(t)}</option>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) { e.preventDefault(); ask(b.dataset.work || '', b.dataset.ask === 'calc'); } });
  document.querySelectorAll('input[type=tel]').forEach(i => i.addEventListener('input', () => {
    if (!i.value.startsWith('+') || i.value.startsWith('+7')) {
      let d = i.value.replace(/\D/g, ''); if (!d) return;
      if (d[0] === '8') d = '7' + d.slice(1); else if (d[0] !== '7') d = '7' + d;
      if (i.selectionStart < i.value.length) return; // do not fight an edit in the middle
      i.value = '+7' + (d.length > 1 ? ' ' + d.slice(1, 4) : '') + (d.length > 4 ? ' ' + d.slice(4, 7) : '') + (d.length > 7 ? '-' + d.slice(7, 9) : '') + (d.length > 9 ? '-' + d.slice(9, 11) : '');
    }
  }));
  $('askForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, b = f.querySelector('.btn'), err = $('askErr'), v = Object.fromEntries(new FormData(f));
    err.textContent = '';
    if (v.phone.replace(/\D/g, '').length < 11) { err.textContent = 'Проверьте номер: нужно 11 цифр'; f.phone.focus(); return; }
    b.disabled = true;
    try { await Store.lead({ ...v, calc: fromCalc ? result() : '' }); f.reset(); f.hidden = true; $('askDone').hidden = false; $('askDone').focus(); }
    catch (x) { err.textContent = x.message; }
    b.disabled = false;
  });

  // ---- menu, header
  const head = document.querySelector('header');
  const solid = () => head.classList.toggle('solid', scrollY > innerHeight * .7);
  addEventListener('scroll', solid, { passive: true }); solid();
  $('menuBtn').addEventListener('click', () => $('menu').showModal());
  $('menu').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; $('menu').close(); if (a.hash) { e.preventDefault(); document.activeElement?.blur(); document.querySelector(a.hash)?.scrollIntoView(); } });

  const tabs = [...document.querySelectorAll('header nav a, .tabs a')];
  if ($('stats')) { // dark design marks the section you are in
    const ids = [...new Set(tabs.map(a => a.hash))].map(h => document.querySelector(h)).filter(Boolean).sort((a, b) => a.offsetTop - b.offsetTop);
    let now = '';
    const here = () => { const cur = '#' + (ids.filter(x => x.getBoundingClientRect().top < innerHeight * .4).pop() || ids[0]).id; if (cur !== now) { now = cur; tabs.forEach(a => a.classList.toggle('here', a.hash === cur)); } };
    addEventListener('scroll', here, { passive: true }); here();
  }

  // ---- films
  hero();
  const BUILD = [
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
  ];
  if (has('build')) film('build', 'build', 150, BUILD);
  if ($('clip') && !S.film) $('playBtn').remove(); else if ($('clip')) { const play = clip($('clip'), 'build', 150, BUILD); $('playBtn').addEventListener('click', play); }
  if (has('bath')) film('bath', 'bath', 70, [
    [0, 'Гидроизоляция', 'Закрываем стены и пол от воды.'],
    [.09, 'Плитка', 'Кладём по одной, держим ровный шов.'],
    [.48, 'Сантехника', 'Ставим ванну, смеситель, тумбу и раковину.'],
    [.78, 'Свет и зеркало', 'Подключаем подсветку. Ванная готова.'],
  ]);

  // ---- before / after
  if (has('sravnenie')) {
    const ba = $('ba'), wipe = v => ba.style.setProperty('--x', v + '%');
    let touched = calm;
    $('bar').addEventListener('input', e => { touched = true; wipe(+e.target.value); });
    if (!calm) new IntersectionObserver((es, o) => {
      if (!es.some(x => x.isIntersecting)) return;
      o.disconnect();
      const t0 = performance.now(), run = now => {
        if (touched) return;
        const p = Math.min(1, Math.max(0, now - t0) / 2400), k = 1 - (1 - p) ** 4;
        wipe(94 - 46 * k - 18 * Math.sin(Math.PI * k));
        if (p < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, { threshold: .45 }).observe(ba);
  }

  // ---- entrances. Everything is visible without them.
  const words = el => {
    if (el.dataset.cut) return; el.dataset.cut = 1;
    const t = el.textContent; el.setAttribute('aria-label', t);
    el.innerHTML = t.split(' ').map(w => `<span class="wd" aria-hidden="true"><span>${esc(w)}</span></span>`).join(' ');
  };
  const ease = 'cubic-bezier(.2,.75,.2,1)';
  const seen = calm ? null : new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const x = e.target; seen.unobserve(x);
    if (x.dataset.cut) x.querySelectorAll('.wd>span').forEach((w, i) => w.animate([{ transform: 'translateY(115%)' }, { transform: 'none' }], { duration: 850, delay: i * 70, easing: ease, fill: 'backwards' }));
    else if (x.matches('.rv')) {
      x.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1100, easing: ease });
      x.querySelector('img')?.animate([{ scale: 1.18 }, { scale: 1 }], { duration: 1500, easing: ease });
    } else x.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 750, easing: ease });
  }), { threshold: .12 });
  const watch = root => { if (seen) root.querySelectorAll('.rv').forEach(x => seen.observe(x)); };
  if (seen) {
    document.querySelectorAll('.head h2,.faq h2,.con h2').forEach(words);
    watch(document);
    document.querySelectorAll('.head h2,.faq h2,.con h2,.head p,.quick a,fieldset,.sum,details,.con .btn,.steps div').forEach(x => seen.observe(x));

    // a label follows the pointer over things that open
    const tag = $('tag');
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target.closest('.open'); tag.classList.toggle('on', !!t);
      if (t) tag.style.translate = `${e.clientX}px ${e.clientY}px`;
      const c = e.target.closest('#obj li');
      if (c) { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(1400px) rotateX(${-y * 3}deg) rotateY(${x * 3}deg)`; }
    });
    $('obj')?.addEventListener('pointerout', e => { const c = e.target.closest('li'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  }
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'auto' });
})();
