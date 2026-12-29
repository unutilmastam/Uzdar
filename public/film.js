'use strict';
/* Frame player. Frames are packed into sheets, two across; only the sheets around
   the current frame stay decoded, so memory stays small on phones too. */
const phone = innerWidth < 820;
const size = name => phone ? { dir: 's', w: 854, h: 480, per: 10 } : ['hero', 'room', 'dusk'].includes(name) ? { dir: 'l', w: 1600, h: 900, per: 6 } : { dir: 'l', w: 1280, h: 720, per: 6 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const player = (canvas, name, total) => {
  const SET = size(name), cx = canvas.getContext('2d'), sheets = new Map(), files = new Map(), n = Math.ceil(total / SET.per);
  canvas.width = SET.w; canvas.height = SET.h;
  let last = -1, live = false;
  const blob = s => { // compressed bytes are kept, decoding happens near the viewer
    if (!files.has(s)) files.set(s, fetch(`frames/${SET.dir}/${name}-${String(s).padStart(2, '0')}.webp`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).catch(() => { files.delete(s); return null; }));
    return files.get(s);
  };
  const need = s => {
    if (s < 0 || s >= n || sheets.has(s)) return;
    sheets.set(s, null);
    blob(s).then(b => b && createImageBitmap(b)).then(im => {
      if (!im) sheets.delete(s);
      else if (live && sheets.has(s)) { sheets.set(s, im); last = -1; } else { im.close(); sheets.delete(s); }
    }, () => sheets.delete(s));
  };
  const put = (i, a) => {
    const im = sheets.get(Math.floor(i / SET.per));
    if (!im) return false;
    const k = i % SET.per;
    cx.globalAlpha = a;
    cx.drawImage(im, k % 2 * SET.w, (k >> 1) * SET.h, SET.w, SET.h, 0, 0, SET.w, SET.h);
    return true;
  };
  return {
    draw(f) {
      live = true;
      const s = Math.floor(f / SET.per);
      need(s); need(s + 1); need(s - 1);
      for (const [k, im] of sheets) if (Math.abs(k - s) > 1) { im?.close(); sheets.delete(k); }
      if (Math.abs(f - last) < .01) return;
      const i = Math.floor(f), r = f - i;
      if (!put(i, 1)) return;
      if (r > .04 && i + 1 < total) put(i + 1, r); // blend neighbours: reads as motion blur
      last = f;
    },
    preload() { let s = 0; const next = () => { if (s < n) blob(s++).then(next); }; for (let k = 0; k < 3; k++) next(); },
    rest() { if (!live) return; live = false; last = -1; for (const im of sheets.values()) im?.close(); sheets.clear(); },
  };
};
const inView = (el, m = 200) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < innerHeight + m; };

const film = (id, name, total, stages) => {
  const root = $(id), p = player(root.querySelector('canvas'), name, total);
  const h = root.querySelector('h2'), text = root.querySelector('.cap p'), list = root.querySelector('.list'), line = root.querySelector('.line i');
  let cur = 0, stage = -1;
  list.innerHTML = stages.map(s => `<li><button type="button">${s[1]}</button></li>`).join('');
  const top = () => document.querySelector('header').offsetHeight;
  const span = () => root.offsetHeight - innerHeight + top();
  const loop = () => {
    if (inView(root)) {
      const t = Math.min(1, Math.max(0, (top() - root.getBoundingClientRect().top) / span()));
      const goal = Math.min(1, t / .94) * (total - 1); // hold the finished room at the end
      cur += (goal - cur) * (calm ? 1 : .14);
      if (Math.abs(goal - cur) < .02) cur = goal;
      p.draw(cur);
      const f = cur / (total - 1);
      line.style.transform = `scaleX(${f})`;
      let s = 0;
      stages.forEach((x, i) => { if (f >= x[0]) s = i; });
      if (s !== stage) {
        stage = s; h.textContent = stages[s][1]; text.textContent = tie(stages[s][2]);
        if (!calm) for (const el of [h, text]) el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
        [...list.children].forEach((li, i) => { li.className = i < s ? 'ok' : i === s ? 'now' : ''; });
      }
    } else p.rest();
    requestAnimationFrame(loop);
  };
  list.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = [...list.children].indexOf(b.parentNode), next = stages[i + 1] ? stages[i + 1][0] : 1.06;
    scrollTo({ top: root.offsetTop - top() + (stages[i][0] + (next - stages[i][0]) * .75) * .94 * span(), behavior: calm ? 'auto' : 'smooth' });
  });
  new IntersectionObserver((es, o) => { if (es.some(x => x.isIntersecting)) { o.disconnect(); p.preload(); } }, { rootMargin: '120%' }).observe(root);
  loop();
};

// hero: the camera follows the pointer; on touch screens it drifts by itself
const hero = () => {
  const root = $('hero'), cv = root.querySelector('canvas'), N = +cv.dataset.n || 31, p = player(cv, cv.dataset.seq || 'hero', N), sw = $('light'), off = root.querySelector('.off');
  const p2 = off.matches('canvas') && player(off, off.dataset.seq, N); // the same view with the light off
  const MID = (N - 1) / 2;
  let aim = MID, cur = MID, dark = false;
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim = (1 - e.clientX / innerWidth) * (N - 1); });
  sw.addEventListener('click', () => {
    dark = !dark; root.classList.add('used'); sw.setAttribute('aria-pressed', !dark); sw.querySelector('span').textContent = dark ? sw.dataset.b || 'Включить свет' : sw.dataset.a || 'Выключить свет';
    if (!dark) off.classList.remove('on');
  });
  const loop = now => {
    if (inView(root, 0) && cv.clientWidth) {
      const touch = matchMedia('(hover: none)').matches;
      const goal = dark && !p2 || calm ? MID : touch ? MID + MID * .75 * Math.sin(now / 5200) : aim;
      cur += (goal - cur) * (dark && !p2 ? .12 : .045);
      if (dark && (p2 || Math.abs(cur - MID) < .25)) off.classList.add('on');
      const f = Math.max(0, Math.min(N - 1, cur));
      p.draw(f); if (p2) p2.draw(f);
      root.style.setProperty('--sy', Math.min(1, scrollY / innerHeight));
    } else { p.rest(); if (p2) p2.rest(); if (!cv.clientWidth) off.classList.toggle('on', dark); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};

// the same film as a short clip that plays by itself, in a window
const clip = (dlg, name, total, stages) => {
  const p = player(dlg.querySelector('canvas'), name, total), h = dlg.querySelector('h3'), bar = dlg.querySelector('.line i'), pause = dlg.querySelector('.pause');
  let f = 0, on = false, last = 0;
  const loop = now => {
    if (!dlg.open) { on = false; p.rest(); return; }
    if (on) f = Math.min(total - 1, f + (now - last) / 1000 * 9);
    last = now; p.draw(f);
    const t = f / (total - 1); let s = 0;
    stages.forEach((x, i) => { if (t >= x[0]) s = i; });
    if (h.textContent !== stages[s][1]) h.textContent = stages[s][1];
    bar.style.transform = `scaleX(${t})`;
    if (t >= 1 && on) { on = false; label(); }
    requestAnimationFrame(loop);
  };
  const label = () => { pause.textContent = on ? 'Пауза' : f >= total - 1 ? 'Смотреть ещё раз' : 'Продолжить'; };
  pause.addEventListener('click', () => { if (f >= total - 1) f = 0; on = !on; label(); });
  return () => { f = 0; on = true; last = performance.now(); label(); dlg.showModal(); p.preload(); requestAnimationFrame(loop); };
};
