'use strict';
const $ = id => document.getElementById(id);
const nf = n => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
// keep short prepositions with the next word
const tie = s => s.replace(/(^|[\s(])([а-яё]{1,2}) /gi, '$1$2\u00a0');
const IMG = 'assets/img/';

const services = [
  ['plaster', 1, 'Механизированная штукатурка', 'от 650 ₽/м²', 'Гипсовая и цементная. Станция подаёт раствор под давлением, стены выводим по маякам.', '60% 50%'],
  ['screed', 0, 'Сухая стяжка', 'от 950 ₽/м²', 'Керамзитовая засыпка и гипсоволокнистые листы. Без воды и долгой сушки.', '60% 50%'],
  ['plumb', 0, 'Сантехника', 'от 1 700 ₽/м²', 'Трубы, коллекторы, тёплый пол, установка ванны, раковин и смесителей.', '50% 50%'],
  ['electro', 1, 'Электрика', 'от 1 900 ₽/м²', 'Проводка, розетки, освещение и сборка щита с подписанными автоматами.', '20% 40%'],
  ['kitchen', 1, 'Квартира под ключ', 'от 15 800 ₽/м²', 'Ведём объект от голых стен до уборки: черновые работы, отделка, двери, свет.', '50% 60%'],
  ['house', 0, 'Дом и коттедж под ключ', 'от 15 800 ₽/м²', 'Инженерные системы и внутренняя отделка загородных домов.', '60% 50%'],
];
$('serv').innerHTML = services.map(([i, big, t, p, d, pos]) =>
  `<li class="${big ? 'big' : ''}"><figure><img src="${IMG + i}.jpg" alt="${t}" style="object-position:${pos}" loading="lazy"></figure><div class="t"><h3>${tie(t)}</h3><span>${p}</span></div><p>${tie(d)}</p></li>`).join('');

const objects = [
  ['living4_b', 'Квартиры', 'Квартира с гостиной 40 м²', 'Приняли в бетоне. Сделали стены, полы, всю инженерию, реечную панель с подсветкой и встроенный стеллаж.', '86 м²', '4 месяца', 'Под ключ'],
  ['bath_b', 'Санузлы', 'Ванная с глазурованной плиткой', 'Разводка воды, скрытый смеситель, плитка, подсветка зеркала.', '14 м²', '5 недель', 'Под ключ'],
  ['kitchen_b', 'Квартиры', 'Кухня с каменным островом', 'Перенесли розетки и воду к острову, выровняли пол и стены.', '24 м²', '7 недель', 'Под ключ'],
  ['house_b', 'Дома', 'Дом с двусветной гостиной', 'Штукатурка, тёплый пол, электрика и чистовая отделка двух этажей.', '180 м²', '7 месяцев', 'Под ключ'],
  ['living2', 'Черновые работы', 'Инженерия в новостройке', 'Кабель в гофре, коллекторный шкаф и контуры тёплого пола.', '72 м²', '3 недели', 'Электрика, вода'],
];
const draw = f => {
  const list = objects.filter(o => f === 'Все' || o[1] === f);
  $('obj').innerHTML = list.map(([i, , t, d, a, s, w], n) =>
    `<li class="${n || (f !== 'Все' && list.length % 2 === 0) ? '' : 'first'}"><figure><img src="${IMG + i}.jpg" alt="${t}"></figure><div class="c"><h3>${tie(t)}</h3><p>${tie(d)}</p><dl><div><dt>Площадь</dt><dd>${a}</dd></div><div><dt>Срок</dt><dd>${s}</dd></div><div><dt>Работы</dt><dd>${w}</dd></div></dl></div></li>`).join('');
  $('chips').innerHTML = ['Все', ...new Set(objects.map(o => o[1]))].map(c => `<button type="button" aria-pressed="${c === f}">${c}</button>`).join('');
};
draw('Все');
$('chips').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = [...$('chips').children].indexOf(b);
  draw(b.textContent);
  $('chips').children[i].focus();
});

$('steps').innerHTML = [
  ['1–3 дня', 'Замер и смета', 'Проверяем стены и пол лазером, согласуем план и цену.'],
  ['2–3 недели', 'Электрика и вода', 'Прокладываем кабель и трубы, собираем щит и коллектор.'],
  ['2–3 недели', 'Штукатурка и стяжка', 'Выводим стены станцией, выравниваем пол и углы.'],
  ['5–8 недель', 'Чистовая отделка', 'Плитка, полы, покраска, двери и свет. Убираем и сдаём.'],
].map(([d, t, p], i) => `<li style="--i:${i}"><figure><img src="${IMG}living${i + 1}.jpg" alt="${t}" loading="lazy"></figure><div><b>${d}</b><h3>${tie(t)}</h3><p>${tie(p)}</p></div></li>`).join('');

// before / after
$('bar').addEventListener('input', e => $('ba').style.setProperty('--x', e.target.value + '%'));

// calculator: [name, unit, rate, quantity per m² of floor, m² of floor per day]
const WALL = 2.7;
const works = [
  ['Механизированная штукатурка', 'стен', 650, WALL, 15],
  ['Сухая стяжка', 'пола', 950, 1, 30],
  ['Электрика', 'пола', 1900, 1, 5],
  ['Сантехника', 'пола', 1700, 1, 6],
  ['Чистовая отделка', 'пола', 9500, 1, 1.1],
];
$('rows').innerHTML = works.map((w, i) => `<label class="row"><input type="checkbox" id="w${i}" checked><span>${w[0]}<small id="q${i}"></small></span><b id="s${i}"></b></label>`).join('');
const calc = () => {
  const a = +$('area').value;
  let sum = 0, days = 0;
  works.forEach(([, u, rate, k, speed], i) => {
    const q = Math.round(a * k), s = q * rate;
    $('q' + i).textContent = `${q} м² ${u} по ${nf(rate)} ₽`;
    $('s' + i).textContent = nf(s) + ' ₽';
    if ($('w' + i).checked) { sum += s; days += a / speed; }
  });
  const weeks = Math.ceil(days / 6);
  $('areaOut').textContent = a + ' м²';
  $('area').style.setProperty('--p', (a - 20) / 230 * 100 + '%');
  $('total').textContent = sum ? nf(sum) + ' ₽' : '0 ₽';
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
