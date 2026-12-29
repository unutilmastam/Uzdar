'use strict';
/* Admin panel. Every field carries data-p, the path of its value in the content object. */
(() => {
  const root = $('adm');
  const NAV = [['leads', 'inbox', 'Заявки'], ['works', 'price', 'Работы и цены'], ['objects', 'photo', 'Объекты и фото'], ['calc', 'calc', 'Калькулятор'], ['home', 'home', 'Главный экран'], ['steps', 'steps', 'Этапы'], ['faq', 'chat', 'Вопросы'], ['reviews', 'star', 'Отзывы'], ['texts', 'text', 'Тексты и контакты'], ['show', 'toggle', 'Разделы сайта'], ['pass', 'lock', 'Пароль']].filter(n => n[0] !== 'pass' || Store.password);
  let C, leads = [], view = 'works', dirty = false, busy = false, edit = null; // edit: {list, id}
  const q = s => root.querySelector(s);
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const get = p => p.split('.').reduce((o, k) => o?.[k], C);
  const set = (p, v) => { const k = p.split('.'), l = k.pop(); k.reduce((o, x) => o[x], C)[l] = v; };

  // ---- small parts
  const sw = (p, label, hide) => `<label class="sw"><input type="checkbox" role="switch" data-p="${p}"${get(p) ? ' checked' : ''}${hide ? ` aria-label="${esc(label)}"` : ''}>${hide ? '' : `<span>${esc(label)}</span>`}</label>`;
  const field = (p, label, o = {}) => `<label class="f${o.wide ? ' wide' : ''}"><span>${label}</span>${o.area ? `<textarea data-p="${p}" rows="${o.area}" maxlength="1500">${esc(get(p))}</textarea>` : `<input data-p="${p}" value="${esc(get(p))}"${o.num ? ` data-n type="number" min="${o.min ?? 0}" step="${o.step || 1}"` : ` maxlength="200"${o.list ? ` list="${o.list}"` : ''}`}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
  const act = (a, icon, label, x = '') => `<button type="button" class="ib" data-a="${a}" ${x} aria-label="${esc(label)}" title="${esc(label)}">${ico(icon)}</button>`;
  const move = (list, id) => act('up', 'up', 'Выше', `data-l="${list}" data-id="${esc(id)}"`) + act('down', 'down', 'Ниже', `data-l="${list}" data-id="${esc(id)}"`);
  const del = (list, id, word = 'Удалить') => `<button type="button" class="del" data-a="del" data-l="${list}" data-id="${esc(id)}">${ico('trash')}<span>${word}</span></button>`;
  const thumb = (src, alt = '') => src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">` : `<i>${ico('photo')}</i>`;
  const pick = (to, label, multi) => `<label class="pick">${ico('photo')}<span>${label}</span><input type="file" accept="image/*" data-up="${to}"${multi ? ' multiple' : ''}></label>`;
  const title = (h, p, btn = '') => `<div class="ttl"><div><h1>${h}</h1><p>${p}</p></div>${btn}</div>`;
  const days = w => w.speed > 0 ? Math.round(C.calc.start / w.speed * 10) / 10 : '';

  // ---- pages
  const P = {
    leads: () => {
      const names = { new: 'Новая', work: 'В работе', done: 'Закрыта' };
      return title('Заявки', 'Здесь появляются все, кто оставил телефон на сайте.') + (leads.length ? `<ul class="leads">${leads.map(l => `<li class="${esc(l.state)}"><div><b>${esc(l.name)}</b><time>${new Date(l.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</time></div><a href="tel:${esc(l.phone.replace(/[^\d+]/g, ''))}">${esc(l.phone)}</a><p>${esc(l.work)}${l.calc ? `<br>${esc(l.calc)}` : ''}</p><div class="r"><select data-lead="${esc(l.id)}" aria-label="Статус заявки">${Object.entries(names).map(([k, v]) => `<option value="${k}"${k === l.state ? ' selected' : ''}>${v}</option>`).join('')}</select>${del('leads', l.id)}</div></li>`).join('')}</ul>` : `<div class="none">${ico('inbox')}<h2>Заявок пока нет</h2><p>Отправьте пробную заявку с сайта, она сразу появится здесь.</p></div>`);
    },
    works: () => title('Работы и цены', `Меняйте цену и срок прямо в строке. Срок указан в днях на ${C.calc.start} м².`, `<button type="button" class="btn line2" data-a="addCat">${ico('plus')}Категория</button>`) +
      C.cats.map((c, i) => `<section class="cat${c.on ? '' : ' off'}"><div class="ch"><input class="big" data-p="cats.${i}.name" value="${esc(c.name)}" maxlength="80" aria-label="Название категории">${sw(`cats.${i}.on`, 'На сайте')}${move('cats', c.id)}${C.works.some(w => w.cat === c.id) ? '' : del('cats', c.id)}<button type="button" class="add" data-a="addWork" data-id="${esc(c.id)}">${ico('plus')}Добавить работу</button></div><ul class="works">${C.works.map((w, n) => [w, n]).filter(x => x[0].cat === c.id).map(([w, n]) => `<li class="${w.on ? '' : 'off'}"><button type="button" class="wk" data-a="edit" data-l="works" data-id="${esc(w.id)}"><figure>${thumb(w.photo)}</figure><b>${esc(w.name)}</b><span>Изменить</span></button><div class="cell"><label><span>Цена, ₽ за ${esc(w.unit)}</span><input data-p="works.${n}.price" data-n type="number" min="0" value="${w.price}"></label>${sw(`works.${n}.priceOn`, 'Показывать цену: ' + w.name, 1)}</div><div class="cell"><label><span>Срок, дней</span><input data-days="${n}" type="number" min="0" step="0.5" value="${days(w)}"></label>${sw(`works.${n}.timeOn`, 'Показывать срок: ' + w.name, 1)}</div><div class="two">${sw(`works.${n}.calcOn`, 'В калькуляторе')}${sw(`works.${n}.on`, 'На сайте')}</div><div class="mv">${move('works', w.id)}</div></li>`).join('') || '<li class="empty">В этой категории пока нет работ.</li>'}</ul></section>`).join(''),
    objects: () => title('Объекты и фото', 'Добавляйте фотографии с готовых объектов. Первое фото станет обложкой.', `<button type="button" class="btn" data-a="addObject">${ico('plus')}Новый объект</button>`) +
      `<ul class="cards">${C.objects.map((o, i) => `<li class="${o.on ? '' : 'off'}"><button type="button" class="cv" data-a="edit" data-l="objects" data-id="${esc(o.id)}"><figure>${thumb(o.photos[0]?.src)}</figure><b>${esc(o.title || 'Без названия')}</b><span>${esc([o.type, o.area].filter(Boolean).join(', '))}. ${o.photos.length} ${plural(o.photos.length, 'фото', 'фото', 'фото')}</span></button><div class="r">${sw(`objects.${i}.on`, 'На сайте')}${move('objects', o.id)}</div></li>`).join('')}</ul>${C.objects.length ? '' : `<div class="none">${ico('photo')}<h2>Объектов пока нет</h2><p>Добавьте первый и загрузите фотографии.</p></div>`}`,
    calc: () => {
      const a = C.calc.start, on = C.works.filter(w => w.on && w.calcOn && w.factor > 0 && C.cats.some(c => c.id === w.cat && c.on));
      const sum = on.reduce((s, w) => s + Math.max(1, Math.round(a * w.factor)) * w.price, 0), d = on.reduce((s, w) => s + (w.speed > 0 ? a / w.speed : 0), 0);
      return title('Калькулятор', 'Здесь решаете, что считать и по каким объёмам.', sw('show.calc', 'Калькулятор на сайте')) +
        `<div class="res"><div><span>Все работы на ${a} м²</span><b>${nf(sum)} ₽</b></div><div><span>За 1 м²</span><b>${nf(sum / a)} ₽</b></div><div><span>Срок</span><b>${Math.ceil(d / C.calc.days - 1e-6)} нед.</b></div></div>
        <div class="grid">${field('calc.min', 'Самая маленькая площадь, м²', { num: 1, min: 1 })}${field('calc.max', 'Самая большая площадь, м²', { num: 1, min: 2 })}${field('calc.start', 'Площадь при открытии, м²', { num: 1, min: 1 })}${field('calc.days', 'Рабочих дней в неделе', { num: 1, min: 1 })}${field('calc.note', 'Текст под суммой', { wide: 1, area: 2 })}</div>
        <h2>Объём каждой работы</h2><p class="sub">Сколько единиц работы приходится на 1 м² пола. Для стен обычно 2,7. Для дверей 0,067: одна дверь на 15 м².</p>
        <ul class="fac">${C.works.map((w, n) => `<li class="${w.calcOn ? '' : 'off'}">${ico(w.icon)}<b>${esc(w.name)}</b><input data-p="works.${n}.factor" data-n type="number" min="0" step="0.001" value="${w.factor}" aria-label="Объём на 1 м² пола: ${esc(w.name)}"><span>${esc(w.unit)}</span>${sw(`works.${n}.calcOn`, 'В калькуляторе')}${sw(`works.${n}.checked`, 'Отмечено сразу')}</li>`).join('')}</ul>`;
    },
    home: () => title('Главный экран', 'Первое, что видит клиент: заголовок, цифры, преимущества.') +
      (Store.oneTheme ? '' : `<h2>Дизайн сайта</h2><div class="themes">${[['red', 'Чёрный с красным'], ['dark', 'Чёрный с жёлтым'], ['light', 'Винный с белым']].map(([k, n]) => `<label><input type="radio" name="theme" data-p="theme" value="${k}"${C.theme === k ? ' checked' : ''}><i class="${k}"><b></b><b></b><b></b></i><span>${n}</span></label>`).join('')}</div>`) +
      `<p class="sub">Блоки ниже видны в двух чёрных дизайнах.</p><div class="grid">${field('home.title', 'Заголовок')}${field('home.accent', 'Конец заголовка, цветом')}${field('home.lead', 'Текст под заголовком', { wide: 1, area: 2 })}${field('home.tagline', 'Подпись под логотипом')}${field('home.badge', 'Значок справа', { hint: 'Для чёрного с жёлтым. Пусто: значка не будет' })}${field('home.pill', 'Строка над заголовком', { hint: 'Для чёрного с красным' })}</div>
      <h2>Цифры</h2><p class="sub">Ставьте только свои настоящие цифры. Пустая цифра на сайте не показывается.</p><div class="quad">${C.home.stats.map((x, i) => `<div>${ico(x.icon)}${field(`home.stats.${i}.num`, 'Цифра')}${field(`home.stats.${i}.text`, 'Подпись')}</div>`).join('')}</div>
      <h2>О компании</h2><div class="rows one"><li><figure>${thumb(C.home.about.photo)}${pick('home.about.photo', 'Сменить фото')}</figure><div class="grid">${field('home.about.h', 'Заголовок', { wide: 1 })}${field('home.about.p', 'Текст', { wide: 1, area: 4 })}${C.home.about.points.map((x, i) => field(`home.about.points.${i}`, `Пункт ${i + 1}, для чёрного с красным`)).join('')}</div></li></div>
      <h2>Преимущества</h2><div class="quad">${C.home.perks.map((x, i) => `<div>${ico(x.icon)}${field(`home.perks.${i}.text`, 'Текст')}</div>`).join('')}</div>
      <h2>Дополнительные услуги</h2><p class="sub">Для чёрного с красным. Карточка открывает заявку.</p><ul class="rows">${C.home.combo.map((x, i) => `<li class="${x.on ? '' : 'off'}"><figure>${thumb(x.photo)}${pick(`home.combo.${i}.photo`, 'Сменить фото')}</figure><div class="grid">${field(`home.combo.${i}.name`, 'Название', { wide: 1 })}</div><div class="r">${sw(`home.combo.${i}.on`, 'На сайте')}</div></li>`).join('')}</ul>
      <h2>Карточка команды</h2><p class="sub">Для чёрного с красным, видна на телефоне.</p><div class="grid">${field('home.team.h', 'Заголовок')}${field('home.team.p', 'Текст')}</div>
      <h2>Жёлтая карточка</h2><div class="grid">${field('home.offer.h', 'Заголовок')}${field('home.offer.p', 'Текст')}</div>`,
    reviews: () => title('Отзывы', 'Пока отзывов нет, раздел на сайте не показывается.', `<button type="button" class="btn" data-a="addReview">${ico('plus')}Новый отзыв</button>`) + (C.reviews.length ? `<ul class="rows">${C.reviews.map((s, i) => `<li class="nof${s.on ? '' : ' off'}"><div class="grid">${field(`reviews.${i}.name`, 'Имя клиента')}${field(`reviews.${i}.object`, 'Объект', { ph: 'Квартира 86 м²' })}${field(`reviews.${i}.stars`, 'Оценка от 1 до 5', { num: 1, min: 0 })}${field(`reviews.${i}.text`, 'Отзыв', { wide: 1, area: 3 })}</div><div class="r">${sw(`reviews.${i}.on`, 'На сайте')}${move('reviews', s.id)}${del('reviews', s.id)}</div></li>`).join('')}</ul>` : `<div class="none">${ico('star')}<h2>Отзывов пока нет</h2><p>Попросите первого клиента написать пару слов.</p></div>`),
    steps: () => title('Этапы', 'Как проходит ремонт от замера до сдачи.', `<button type="button" class="btn" data-a="addStep">${ico('plus')}Новый этап</button>`) + `<ul class="rows">${C.steps.map((s, i) => `<li class="${s.on ? '' : 'off'}"><figure>${thumb(s.photo)}${pick(`steps.${i}.photo`, 'Сменить фото')}</figure><div class="grid">${field(`steps.${i}.title`, 'Название')}${field(`steps.${i}.time`, 'Срок', { ph: '2–3 недели' })}${field(`steps.${i}.text`, 'Описание', { wide: 1, area: 2 })}</div><div class="r">${sw(`steps.${i}.on`, 'На сайте')}${move('steps', s.id)}${del('steps', s.id)}</div></li>`).join('')}</ul>`,
    faq: () => title('Вопросы', 'Частые вопросы и ответы на них.', `<button type="button" class="btn" data-a="addFaq">${ico('plus')}Новый вопрос</button>`) + `<ul class="rows">${C.faq.map((s, i) => `<li class="nof${s.on ? '' : ' off'}"><div class="grid">${field(`faq.${i}.q`, 'Вопрос', { wide: 1 })}${field(`faq.${i}.a`, 'Ответ', { wide: 1, area: 3 })}</div><div class="r">${sw(`faq.${i}.on`, 'На сайте')}${move('faq', s.id)}${del('faq', s.id)}</div></li>`).join('')}</ul>`,
    texts: () => title('Тексты и контакты', 'Название, телефон, мессенджеры и заголовки сайта.') +
      `<h2>Контакты</h2><div class="grid">${field('site.name', 'Название компании')}${field('site.phone', 'Телефон')}${field('site.telegram', 'Telegram', { ph: '@name', hint: 'Пусто: кнопки не будет' })}${field('site.max', 'Ссылка на MAX', { ph: 'https://', hint: 'Пусто: кнопки не будет' })}${field('site.hours', 'Время работы')}${field('site.address', 'Адрес', { hint: 'Для чёрного с красным. Пусто: строки не будет' })}${field('site.note', 'Строка внизу сайта')}</div>
      <h2>Первый экран</h2><div class="grid">${field('site.title', 'Заголовок', { wide: 1 })}${field('site.lead', 'Текст рядом', { wide: 1, area: 2 })}</div>
      <h2>Фото «До и после»</h2><div class="duo">${['before', 'after'].map((k, i) => `<figure>${thumb(C.compare[k])}${pick('compare.' + k, i ? 'Фото после' : 'Фото до')}</figure>`).join('')}</div><p class="sub">Снимайте с одного места, тогда стены совпадут.</p>
      <h2>Заголовки разделов</h2>${[['services', 'Услуги'], ['objects', 'Объекты'], ['steps', 'Этапы'], ['calc', 'Калькулятор'], ['faq', 'Вопросы'], ['contact', 'Заявка'], ['room', 'Точки на фото'], ['reviews', 'Отзывы'], ['perks', 'Преимущества'], ['help', 'Остались вопросы']].map(([k, n]) => `<div class="grid pair">${field(`heads.${k}.h`, `${n}: заголовок`)}${field(`heads.${k}.p`, `${n}: текст`, { area: 2 })}</div>`).join('')}`,
    show: () => title('Разделы сайта', 'Выключенный раздел сразу пропадает с сайта и из меню. Данные остаются.') + `<ul class="tog">${[['prices', 'price', 'Цены', 'Цены у всех работ. Калькулятор выключается отдельно'], ['times', 'time', 'Сроки', 'Сроки работ, этапов и объектов'], ['calc', 'calc', 'Калькулятор', 'Расчёт стоимости по площади'], ['objects', 'photo', 'Готовые объекты', 'Галерея с фотографиями'], ['film', 'work', '3D: комната', 'Анимация сборки гостиной'], ['bath', 'tile', '3D: ванная', 'Анимация сборки ванной'], ['compare', 'look', 'До и после', 'Сравнение двух фотографий'], ['steps', 'steps', 'Этапы', 'Как проходит ремонт'], ['faq', 'chat', 'Вопросы', 'Частые вопросы'], ['form', 'phone', 'Нижний блок с заявкой', 'Большой призыв и контакты']].map(([k, i, n, t]) => `<li>${ico(i)}<div><b>${n}</b><span>${t}</span></div>${sw('show.' + k, n, 1)}</li>`).join('')}</ul>`,
    pass: () => title('Пароль', 'После смены пароля все другие устройства выйдут из панели.') + `<form class="login pw"><label class="f"><span>Текущий пароль</span><input type="password" name="old" autocomplete="current-password" required></label><label class="f"><span>Новый пароль, от 12 символов</span><input type="password" name="next" autocomplete="new-password" minlength="12" required></label><button class="btn">Сменить пароль</button></form>`,
  };

  // ---- side window
  const ICON_SET = ['plaster', 'screed', 'plumb', 'electro', 'heat', 'putty', 'paint', 'wallpaper', 'tile', 'laminate', 'vinyl', 'ceiling', 'door', 'work', 'look', 'area', 'sun', 'bulb'];
  const E = {
    works: i => { const w = C.works[i]; return `<h2>${esc(w.name || 'Новая работа')}</h2>
      <div class="focal" data-focal="${i}" style="--fx:${w.pos.split(' ')[0]};--fy:${w.pos.split(' ')[1]}">${thumb(w.photo)}${w.photo ? '<i class="dot"></i>' : ''}</div>${w.photo ? '<p class="sub">Нажмите на самое важное место фото, оно всегда останется в кадре.</p>' : ''}${pick(`works.${i}.photo`, w.photo ? 'Заменить фото' : 'Загрузить фото')}
      <div class="grid">${field(`works.${i}.name`, 'Название', { wide: 1 })}${field(`works.${i}.text`, 'Описание', { wide: 1, area: 3 })}
      <label class="f"><span>Категория</span><select data-p="works.${i}.cat">${C.cats.map(c => `<option value="${esc(c.id)}"${c.id === w.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>${field(`works.${i}.unit`, 'Единица', { ph: 'м² стен' })}
      ${field(`works.${i}.price`, 'Цена, ₽', { num: 1 })}<label class="f"><span>Срок на ${C.calc.start} м², дней</span><input data-days="${i}" type="number" min="0" step="0.5" value="${days(w)}"></label>${field(`works.${i}.factor`, 'Объём на 1 м² пола', { num: 1, step: .001 })}</div>
      <div class="sws">${sw(`works.${i}.on`, 'Показывать на сайте')}${sw(`works.${i}.card`, 'Большая карточка с фото')}${sw(`works.${i}.priceOn`, 'Показывать цену')}${sw(`works.${i}.timeOn`, 'Показывать срок')}${sw(`works.${i}.calcOn`, 'Считать в калькуляторе')}</div>
      <fieldset class="icons"><legend>Иконка</legend>${ICON_SET.map(n => `<button type="button" data-a="icon" data-n="${n}" aria-pressed="${n === w.icon}" aria-label="${n}">${ico(n)}</button>`).join('')}</fieldset>${del('works', w.id, 'Удалить работу')}`; },
    objects: i => { const o = C.objects[i]; return `<h2>${esc(o.title || 'Новый объект')}</h2>
      <label class="drop">${ico('photo')}<b>Загрузить фото с объекта</b><span>Можно выбрать сразу несколько или перетащить сюда</span><input type="file" accept="image/*" multiple data-up="photos"></label>
      <ul class="ph">${o.photos.map((p, n) => `<li><figure>${thumb(p.src)}${n ? '' : '<em>Обложка</em>'}</figure><input data-p="objects.${i}.photos.${n}.cap" value="${esc(p.cap)}" placeholder="Подпись" maxlength="80" aria-label="Подпись к фото ${n + 1}"><div class="r">${act('phUp', 'up', 'Выше', `data-n="${n}"`)}${act('phDown', 'down', 'Ниже', `data-n="${n}"`)}${act('phDel', 'trash', 'Убрать фото', `data-n="${n}"`)}</div></li>`).join('')}</ul>
      <div class="grid">${field(`objects.${i}.title`, 'Название', { wide: 1, ph: 'Квартира с гостиной 40 м²' })}${field(`objects.${i}.type`, 'Категория', { list: 'types', hint: 'Выберите или впишите новую' })}${field(`objects.${i}.scope`, 'Что делали', { ph: 'Под ключ' })}${field(`objects.${i}.area`, 'Площадь', { ph: '86 м²' })}${field(`objects.${i}.time`, 'Срок', { ph: '4 месяца' })}${field(`objects.${i}.text`, 'Описание', { wide: 1, area: 4 })}</div>
      <datalist id="types">${[...new Set(C.objects.map(x => x.type).filter(Boolean))].map(t => `<option value="${esc(t)}">`).join('')}</datalist>
      <div class="sws">${sw(`objects.${i}.on`, 'Показывать на сайте')}</div>${del('objects', o.id, 'Удалить объект')}`; },
  };
  const at = () => C[edit.list].findIndex(x => x.id === edit.id);
  const panel = () => { const d = q('.ed'), y = d.scrollTop; q('.edb').innerHTML = E[edit.list](at()); if (!d.open) d.showModal(); d.scrollTop = d.dataset.id === edit.id ? y : 0; d.dataset.id = edit.id; };
  const closePanel = () => { edit = null; q('.ed').close(); draw(); };

  // ---- frame
  const badge = () => { const n = leads.filter(l => l.state === 'new').length, b = q('[data-v=leads] i'); b.textContent = n || ''; b.hidden = !n; };
  const draw = () => {
    q('.page').innerHTML = P[view]();
    root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-current', b.dataset.v === view));
    badge();
  };
  const go = v => { view = v; draw(); scrollTo({ top: 0, behavior: 'instant' }); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) q('.page').animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.75,.2,1)' }); };
  const mark = v => { dirty = v; q('.save').classList.toggle('on', v); };
  let hide;
  const say = (t, bad) => { const e = q('.toast'); e.textContent = t; e.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(hide); hide = setTimeout(() => { e.className = 'toast'; }, bad ? 6000 : 2600); const d = q('.ed'); (d.open ? d : q('.shell')).append(e); };
  const wrong = e => { if (e.status === 401) login('Сессия закончилась. Войдите снова, несохранённые изменения на месте.'); else say(e.message, 1); };

  const save = async () => {
    if (busy) return;
    if (!(C.calc.min < C.calc.max && C.calc.start >= C.calc.min && C.calc.start <= C.calc.max && C.calc.days > 0)) { say('Проверьте калькулятор: площадь при открытии должна быть между самой маленькой и самой большой', 1); return go('calc'); }
    busy = true; mark(false);
    const b = q('.save .btn'); b.disabled = true;
    try { C.version = (await Store.save(C)).version; saved = true; say('Сохранено. Сайт уже обновлён.'); } catch (e) { mark(true); wrong(e); }
    busy = false; b.disabled = false;
  };
  let saved = false;

  // photos: shrink in the browser; this also removes the place where a photo was taken
  const shrink = async f => {
    let im; try { im = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw new Error(`Не удалось открыть «${f.name}». Подойдут JPG, PNG или WebP.`); }
    const k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); im.close();
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Фото не обработалось')), 'image/jpeg', .86));
  };
  const upload = async (to, files) => {
    const target = to === 'photos' ? C.objects[at()] : null;
    let n = 0;
    for (const f of files) {
      say(files.length > 1 ? `Загружаю ${++n} из ${files.length}…` : 'Загружаю фото…');
      try {
        const src = await Store.upload(await shrink(f));
        if (target) target.photos.push({ src, cap: '' }); else set(to, src);
        mark(true); if (edit) panel(); else draw();
      } catch (e) { wrong(e); return; }
    }
    say('Готово. Не забудьте сохранить.');
  };

  const shell = () => {
    root.innerHTML = `<div class="shell"><aside><a class="logo" href="./" data-site><svg viewBox="0 0 34 34" aria-hidden="true"><path fill="#fff" d="M0 0h34v14H0z"/><path fill="#ff5a36" d="M0 18h34v16H0z"/></svg><span>${esc(C.site.name)}</span></a><nav aria-label="Разделы панели">${NAV.map(([v, i, n]) => `<button type="button" data-v="${v}">${ico(i)}<span>${n}</span>${v === 'leads' ? '<i hidden></i>' : ''}</button>`).join('')}</nav><div class="out"><a href="./" data-site>${ico('look')}Открыть сайт</a>${Store.logout ? `<button type="button" data-a="logout">${ico('exit')}Выйти</button>` : ''}</div></aside><div class="page"></div>
      <div class="save"><span>Есть несохранённые изменения</span><button type="button" class="undo" data-a="undo">Отменить</button><button type="button" class="btn" data-a="save">Сохранить</button></div><div class="toast" role="status"></div></div>
      <dialog class="panel ed" aria-label="Редактирование"><button type="button" class="x round" data-a="close" aria-label="Закрыть">${ico('close')}</button><div class="edb"></div><div class="edf"><button type="button" class="btn line2" data-a="close">Закрыть</button><button type="button" class="btn" data-a="save">Сохранить</button></div></dialog>`;
    q('.ed').addEventListener('cancel', e => { e.preventDefault(); closePanel(); });
    q('.ed').addEventListener('click', e => { if (e.target === e.currentTarget) closePanel(); });
    draw(); mark(dirty);
  };
  const login = msg => {
    root.innerHTML = `<div class="enter"><form class="login"><svg viewBox="0 0 34 34" aria-hidden="true"><path fill="#fff" d="M0 0h34v14H0z"/><path fill="#ff5a36" d="M0 18h34v16H0z"/></svg><h1>Управление сайтом</h1><p>${esc(msg || 'Введите пароль, чтобы менять цены, фото и тексты.')}</p><label class="f"><span>Пароль</span><input type="password" name="password" autocomplete="current-password" required autofocus></label><p class="err" role="alert"></p><button class="btn">Войти</button></form></div>`;
  };
  const load = async () => { C ??= await Store.content(); C.heads ??= {}; leads = await Store.leads(); shell(); };

  // ---- events, one set for the whole panel
  root.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, v = Object.fromEntries(new FormData(f)), b = f.querySelector('.btn');
    b.disabled = true;
    try { if (f.matches('.pw')) { await Store.password(v.old, v.next); f.reset(); say('Пароль изменён'); } else { await Store.login(v.password); await load(); } }
    catch (x) { const p = f.querySelector('.err'); if (p) p.textContent = x.message; else say(x.message, 1); }
    b.disabled = false;
  });
  root.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.days) { const d = +t.value; C.works[t.dataset.days].speed = d > 0 ? C.calc.start / d : 0; return mark(true); }
    if (!t.dataset.p) return;
    set(t.dataset.p, t.type === 'checkbox' ? t.checked : 'n' in t.dataset ? Math.max(0, +t.value || 0) : t.value);
    mark(true);
  });
  root.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.up) { const f = [...t.files]; t.value = ''; return f.length && upload(t.dataset.up, f); }
    if (t.dataset.lead) { try { leads = await Store.setLead(t.dataset.lead, t.value); draw(); } catch (x) { wrong(x); } return; }
    if (t.type === 'checkbox' && t.dataset.p) {
      const m = /^works\.(\d+)\.calcOn$/.exec(t.dataset.p), w = m && C.works[m[1]];
      if (w && t.checked && !w.factor) { w.factor = 1; say(`«${w.name}»: объём поставлен 1 на 1 м² пола. Проверьте в разделе «Калькулятор».`); }
    }
    if (t.dataset.p && !edit && (t.type === 'checkbox' || view === 'calc')) { const p = t.dataset.p; draw(); q(`[data-p="${p}"]`)?.focus({ preventScroll: true }); }
  });
  for (const ev of ['dragover', 'drop']) root.addEventListener(ev, e => { const d = e.target.closest('.drop'); if (!d) return; e.preventDefault(); if (ev === 'drop') upload('photos', [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); });

  const make = {
    addCat: () => { C.cats.push({ id: uid('c'), name: 'Новая категория', on: true }); draw(); const i = root.querySelectorAll('.big'); i[i.length - 1].focus(); i[i.length - 1].select(); },
    addWork: b => { const w = { id: uid('w'), cat: b.dataset.id, name: '', icon: 'work', photo: '', pos: '50% 50%', price: 0, unit: 'м²', factor: 1, speed: 10, text: '', card: false, on: true, priceOn: true, timeOn: true, calcOn: false, checked: false }; C.works.push(w); edit = { list: 'works', id: w.id }; panel(); },
    addObject: () => { const o = { id: uid('o'), type: C.objects[0]?.type || 'Квартиры', title: '', area: '', time: '', scope: 'Под ключ', text: '', photos: [], on: true }; C.objects.unshift(o); edit = { list: 'objects', id: o.id }; panel(); },
    addStep: () => { C.steps.push({ id: uid('s'), time: '', title: 'Новый этап', text: '', photo: 'assets/img/empty.jpg', on: true }); draw(); },
    addReview: () => { C.reviews.unshift({ id: uid('r'), name: '', object: '', text: '', stars: 0, on: true }); draw(); },
    addFaq: () => { C.faq.unshift({ id: uid('q'), q: 'Новый вопрос', a: '', on: true }); draw(); },
  };
  const swap = (a, i, j) => { if (i < 0 || j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; mark(true); };
  root.addEventListener('click', async e => {
    const site = e.target.closest('[data-site]');
    if (site && dirty) { e.preventDefault(); return say('Сначала сохраните изменения или отмените их', 1); }
    if (site && window.leaveAdmin) { e.preventDefault(); return window.leaveAdmin(saved); }
    const fo = e.target.closest('[data-focal]');
    if (fo && fo.querySelector('img')) {
      const r = fo.getBoundingClientRect(), pc = (v, s) => Math.round(Math.min(1, Math.max(0, v / s)) * 100) + '%', x = pc(e.clientX - r.left, r.width), y = pc(e.clientY - r.top, r.height);
      C.works[fo.dataset.focal].pos = `${x} ${y}`; fo.style.setProperty('--fx', x); fo.style.setProperty('--fy', y); return mark(true);
    }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v) return go(b.dataset.v);
    const a = b.dataset.a, l = b.dataset.l, id = b.dataset.id;
    if (make[a]) { make[a](b); mark(true); }
    else if (a === 'edit') { edit = { list: l, id }; panel(); }
    else if (a === 'close') closePanel();
    else if (a === 'save') save();
    else if (a === 'icon') { C.works[at()].icon = b.dataset.n; mark(true); panel(); }
    else if (a === 'undo') { try { C = await Store.content(); mark(false); draw(); say('Изменения отменены'); } catch (x) { wrong(x); } }
    else if (a === 'logout') { if (dirty) return say('Сначала сохраните изменения или отмените их', 1); try { await Store.logout(); C = undefined; login(); } catch (x) { wrong(x); } }
    else if (a === 'phDel') { C.objects[at()].photos.splice(+b.dataset.n, 1); mark(true); panel(); }
    else if (a === 'phUp' || a === 'phDown') { const n = +b.dataset.n; swap(C.objects[at()].photos, n, a === 'phUp' ? n - 1 : n + 1); panel(); }
    else if (a === 'up' || a === 'down') {
      const arr = C[l], i = arr.findIndex(x => x.id === id), s = a === 'up' ? -1 : 1; let j = i + s;
      if (l === 'works') while (arr[j] && arr[j].cat !== arr[i].cat) j += s;
      swap(arr, i, j); draw(); q(`[data-a="${a}"][data-l="${l}"][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    }
    else if (a === 'del') {
      if (!b.classList.contains('sure')) { b.classList.add('sure'); b.querySelector('span').textContent = 'Точно удалить?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('sure'); b.querySelector('span').textContent = 'Удалить'; } }, 3500); return; }
      if (l === 'leads') { try { leads = await Store.setLead(id, 'delete'); draw(); } catch (x) { wrong(x); } return; }
      C[l] = C[l].filter(x => x.id !== id); mark(true); if (edit) closePanel(); else draw();
    }
  });
  addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
  setInterval(async () => { if (!C || document.hidden || !q('.shell')) return; try { const n = await Store.leads(); if (JSON.stringify(n) !== JSON.stringify(leads)) { const more = n.length > leads.length; leads = n; if (view === 'leads') draw(); else badge(); if (more) say('Новая заявка: ' + n[0].name); } } catch { /* next time */ } }, 30000);

  (async () => {
    root.innerHTML = '<div class="enter"><p>Загружаю…</p></div>';
    try { if (await Store.me()) await load(); else login(); } catch (e) { root.innerHTML = `<div class="enter"><div class="login"><h1>Панель не открылась</h1><p>${esc(e.message)}</p></div></div>`; }
  })();
})();
