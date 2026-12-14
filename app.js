{
/* =========================================================
   Прототип: «Автоответы» · сценарий 1 (точка входа — список чатов и «+» в чате)
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nowT = () => { const d = new Date(); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
const screen = $('#screen'), phone = $('#phone');
const TOUCH = matchMedia('(pointer:coarse)').matches;
if (TOUCH) document.body.classList.add('touch');

/* ---------- Журнал событий (для будущей аналитики) ---------- */
const LOG = (window.__protoEvents = []);
const T0 = Date.now();
function track(name, data) {
  LOG.push({ t: Date.now() - T0, ...(data || {}), event: name });
  if (window.TL) TL.log(name, data ? Object.keys(data).map((k) => k + ':' + data[k]).join('|') : '');
}
/* Что сейчас видно на экране — для тепловой карты и screen_view */
window.PROTO_SCREEN = function () {
  if ($('#done').classList.contains('on')) return 'done';
  const top = S.stack[S.stack.length - 1]; if (!top) return 'app';
  let n = top.classList.contains('v-list') ? 'list' : top.classList.contains('v-chat') ? 'chat' : top.classList.contains('v-form') ? 'form' : top.classList.contains('v-obj') ? 'objects' : 'app';
  if (n === 'list' && typeof tipEl !== 'undefined' && tipEl && tipEl.isConnected) n += '+tip';
  if (curSheet) {
    const h = curSheet.querySelector('h3'); const t = h ? h.textContent : '';
    n += '+sheet_' + (!t ? 'plus' : /Шаблоны/.test(t) ? 'templates' : /Как работает/.test(t) ? 'how' : /Автоответы/.test(t) ? 'autoreplies' : 'other');
  }
  if ($('#kb').classList.contains('on')) n += '+kb';
  return n;
};

/* ---------- Данные ---------- */
const LISTINGS = [
  { title: '2-комн. кв., 60,7 м²', head: '2-комн. кв. ･ 60,7 м² ･ 8/17 этаж', addr: 'ул. Серпуховский Вал, 112', city: 'Москва, ул. Серпуховский Вал, 112', short: 'Серпуховский Вал', metro: 'Тульская', mc: '#999999', go: '7 мин.', img: 'assets/flat1.jpg' },
  { title: '1-комн. кв., 38 м²', head: '1-комн. кв. ･ 38 м² ･ 5/9 этаж', addr: 'ул. Шаболовская, 34', city: 'Москва, ул. Шаболовская, 34', short: 'Шаболовская', metro: 'Шаболовская', mc: '#F58631', go: '4 мин.', img: 'assets/flat2.jpg' },
  { title: 'Студия, 24 м²', head: 'Студия ･ 24 м² ･ 12/16 этаж', addr: 'Ленинский пр-т, 45', city: 'Москва, Ленинский пр-т, 45', short: 'Ленинский пр-т', metro: 'Ленинский проспект', mc: '#F58631', go: '9 мин.', img: 'assets/flat3.jpg' },
  { title: '2-комн. кв., 52 м²', head: '2-комн. кв. ･ 52 м² ･ 3/12 этаж', addr: 'ул. Генерала Кузнецова, 22', city: 'Москва, ул. Генерала Кузнецова, 22', short: 'Генерала Кузнецова', metro: 'Жулебино', mc: '#800080', go: '19 мин.', bus: true, img: 'assets/flat4.jpg' },
  { title: 'Апартаменты, 41 м²', head: 'Апартаменты ･ 41 м² ･ 21/40 этаж', addr: 'Пресненская наб., 8', city: 'Москва, Пресненская наб., 8', short: 'Пресненская наб.', metro: 'Выставочная', mc: '#0099CC', go: '5 мин.', img: 'assets/flat5.jpg' },
];
const VARS = ['Дата заезда', 'Время заезда', 'Адрес'];
const GEN = [
  'Здравствуйте! Спасибо за бронь — оплату получили, всё подтверждено. Ждём вас {Дата заезда} по адресу {Адрес}, заезд с {Время заезда}. Накануне пришлём, как забрать ключи.',
  'Добрый день! Бронь подтверждена, оплата прошла. Заезд {Дата заезда} с {Время заезда}, адрес: {Адрес}. Если появятся вопросы — пишите, ответим.',
  'Здравствуйте! Спасибо, что выбрали нашу квартиру, оплату получили. Подскажите, во сколько планируете заехать {Дата заезда}? Подготовим всё к вашему приезду.',
  'Спасибо за оплату! Ждём вас {Дата заезда} по адресу {Адрес}. Инструкцию по заселению и код от сейфа пришлём за день до заезда.',
];
const QUICK = ['Здравствуйте! Да, даты свободны — можно бронировать.', 'Заезд с 14:00, выезд до 12:00.', 'Ключи в сейфе у двери, код пришлю в день заезда.'];

const card = (l, dates) => ({ type: 'card', l, dates });
const CHATS = [
  { id: 'krz', name: 'Кшиштоф Кесьлёвский', l: 0, online: 'В сети', time: '11:05', unread: 1,
    msgs: [{ type: 'date', text: 'Вчера' }, card(0, '12–15 октября'), { type: 'date', text: 'Сегодня' },
      { type: 'in', text: 'Здравствуйте! Забронировал вашу квартиру на 12–15 октября, нас двое. Во сколько можно заехать и как забрать ключи?', time: '11:05' }] },
  { id: 'mar', name: 'Марина Ковалёва', l: 2, online: 'В сети', time: '10:52', unread: 1, payDates: '20–22 октября', payIn: '20 октября', g: 'f',
    msgs: [{ type: 'date', text: 'Сегодня' },
      { type: 'in', text: 'Добрый день! Студия свободна с 20 по 22 октября? Хотим приехать вдвоём', time: '10:42' },
      { type: 'out', text: 'Здравствуйте! Да, свободна. Подтвердил бронирование — можно оплачивать', time: '10:47' },
      { type: 'prepay', l: 2, dates: '20–22 октября', sum: '3 600 ₽' },
      { type: 'in', text: 'Спасибо! Оплачу сегодня. А во сколько можно заселиться?', time: '10:52' }] },
  { id: 'olg', name: 'Ольга Смирнова', l: 3, online: 'Была 5 мин. назад', time: '09:15', unread: 2, payDates: '18–20 октября', payIn: '18 октября', g: 'f',
    msgs: [{ type: 'date', text: 'Сегодня' }, { type: 'in', text: 'Здравствуйте!', time: '09:14' },
      { type: 'in', text: 'Есть рядом бесплатная парковка? И можно ли с ребёнком 3 лет?', time: '09:15' }] },
  { id: 'ale', name: 'Алексей Петров', l: 1, online: 'Был вчера', time: 'Вчера', unread: 0,
    msgs: [{ type: 'date', text: 'Вчера' }, card(1, '9–11 октября'),
      { type: 'out', text: 'Ключи в сейфе справа от двери, код 2580. Хорошего отдыха!', time: '13:40' },
      { type: 'in', text: 'Заселились, всё отлично! Спасибо 👍', time: '14:22' }] },
  { id: 'dmi', name: 'Дмитрий Орлов', l: 4, online: 'Был недавно', time: 'Вчера', unread: 0, payDates: '1–3 ноября', payIn: '1 ноября', g: 'm',
    msgs: [{ type: 'date', text: 'Вчера' }, { type: 'in', text: 'Добрый вечер! Апартаменты свободны с 1 по 3 ноября?', time: '21:10' },
      { type: 'out', text: 'Добрый вечер! Да, свободны, подтвердил бронирование', time: '21:16' },
      { type: 'prepay', l: 4, dates: '1–3 ноября', sum: '5 200 ₽' }] },
];
const SYS = [
  { name: 'Поддержка', text: 'Чем можем помочь? Напишите — ответим в течение 10 минут', time: '00:00', ava: `<div class="ava" style="background:#E6F0FF">${IC.support}</div>` },
  { name: 'Помощник по подбору', text: 'Найду вам недвижимость', time: '00:00', ava: '<div class="ava"><img src="assets/cube.png" alt=""></div>' },
  { name: 'Консультант по новостройкам', text: 'Подберёт квартиру по вашим параметрам и ответит на все вопросы', ava: '<div class="ava"><img src="assets/consultant.png" alt=""></div>' },
  { name: 'Консультант по ипотеке', text: 'Поможет выбрать подходящую квартиру и ответит на вопросы', ava: '<div class="ava"><img src="assets/mortgage.png" alt=""></div>' },
  { name: 'Посуточно', text: 'Вы подключили календарь ко всем объявлениям', time: '1 июля', ava: `<div class="ava" style="background:#0095FF">${IC.suitcase}</div>` },
  { name: 'Для собственников', text: 'Цена дома изменилась', time: '1 июля', ava: `<div class="ava" style="background:#5CC8FA">${IC.key}</div>` },
];

const S = { ars: [], nextId: 1, tipDone: false, fired: false, target: null, success: false, stack: [], replyIdx: 0 };

/* ---------- Подстановка переменных ---------- */
function fill(text, ctx) {
  const l = LISTINGS[ctx.l];
  return text.replace(/\{Дата заезда\}/g, ctx.date || '12 октября').replace(/\{Время заезда\}/g, '14:00')
    .replace(/\{Адрес\}/g, l.addr).replace(/ +([,.!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

/* ---------- Статус-бар, навигация ---------- */
const SB = `<div class="statusbar"><span class="t">9:41</span>${IC.statusRight}</div>`;
function mkView(cls, html) { const v = document.createElement('section'); v.className = 'view ' + cls; v.innerHTML = html; screen.insertBefore(v, $('#scrim')); return v; }
function push(v) {
  const top = S.stack[S.stack.length - 1];
  v.classList.add('off-right'); S.stack.push(v);
  requestAnimationFrame(() => requestAnimationFrame(() => { v.classList.remove('off-right'); if (top) top.classList.add('behind'); }));
}
function pop(n = 1) {
  hideKb();
  for (let i = 0; i < n && S.stack.length > 1; i++) {
    const v = S.stack.pop(); v.classList.remove('behind'); v.classList.add('off-right');
    setTimeout(() => v.remove(), 380);
  }
  const top = S.stack[S.stack.length - 1]; top.classList.remove('behind', 'hidden');
  if (top._onShow) top._onShow();
}
function popTo(v) { const i = S.stack.indexOf(v); if (i >= 0) pop(S.stack.length - 1 - i); }

/* ---------- Снекбар ---------- */
let snackT;
function snack(text, kind) {
  const el = $('#snack'); clearTimeout(snackT);
  $('#snackT').textContent = text;
  el.classList.toggle('info', kind === 'info');
  $('#snackI').innerHTML = kind === 'info' ? '<span style="color:#fff;font:600 14px/1 var(--font)">i</span>' : IC.check16('#163414');
  const top = S.stack[S.stack.length - 1];
  el.style.bottom = (top && top.classList.contains('v-list') ? 96 : top && top.classList.contains('v-chat') ? 92 : 132) + 'px';
  el.classList.add('on'); snackT = setTimeout(() => el.classList.remove('on'), 2800);
}
const soon = () => snack('В прототипе этот раздел недоступен', 'info');

/* ---------- Шторки ---------- */
let curSheet = null;
function openSheet(html, cls) {
  closeSheet(true); hideKb();
  const s = document.createElement('div'); s.className = 'sheet ' + (cls || ''); s.innerHTML = html;
  screen.insertBefore(s, $('#snack')); curSheet = s;
  $('#scrim').classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('on')));
  s.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
  return s;
}
function closeSheet(instant) {
  const s = curSheet; if (!s) return; curSheet = null;
  $('#scrim').classList.remove('on');
  if (instant) { s.remove(); return; }
  s.classList.remove('on'); setTimeout(() => s.remove(), 380);
}
$('#scrim').addEventListener('click', () => closeSheet());

/* =========================================================
   Экран 1 · Список чатов
   ========================================================= */
const listV = mkView('v-list', `${SB}
  <div class="cl-top"><button class="cbtn" id="arBtn" aria-label="Автоответы">${IC.chatRoundTime24}</button><button class="cbtn" data-soon aria-label="Ещё">${IC.more24}</button></div>
  <div class="cl-title">Сообщения ${IC.chevDown}</div>
  <div class="scroll" id="chatList"></div>
  <nav class="tabbar">
    <button class="tb" data-soon>${IC.tabFeed}Лента</button><button class="tb" data-soon>${IC.tabSearch}Искать</button>
    <button class="tb" data-soon>${IC.tabFav}Избранное</button><button class="tb on">${IC.tabChat}Сообщения</button>
    <button class="tb" data-soon>${IC.tabAccount}Кабинет</button>
  </nav><div class="home-ind vh"></div>`);
S.stack.push(listV);
listV._onShow = () => { renderList(); setTimeout(showTip, 500); };

function rowHTML(c) {
  const l = LISTINGS[c.l];
  const last = [...c.msgs].reverse().find((m) => m.type === 'in' || m.type === 'out');
  let prev = last ? esc(last.text) : 'Новое бронирование';
  if (last && last.type === 'out') prev = (last.auto ? `<span class="ac">${IC.chatRoundTime16('#7683A0')}</span>` : '<b>Вы: </b>') + prev;
  const read = last && last.type === 'out' ? IC.ticks('#7683A0') : '';
  return `<button class="row${c.fresh ? ' fresh' : ''}" data-chat="${c.id}"><div class="ava sq"><img src="${l.img}" alt=""></div>
    <div class="rb"><div class="rt"><span class="rn">${esc(c.name)}</span><span class="rtime">${read}${esc(c.time)}</span></div>
    <div class="rm"><span class="rp">${prev}</span>${c.unread ? `<span class="badge${c.fresh ? ' pop' : ''}">${c.unread}</span>` : ''}</div></div></button>`;
}
function renderList() {
  const order = [...CHATS].sort((a, b) => (b.top || 0) - (a.top || 0));
  $('#chatList').innerHTML = order.map(rowHTML).join('') + SYS.map((s) => `<button class="row" data-soon>${s.ava}
    <div class="rb"><div class="rt"><span class="rn">${esc(s.name)}</span><span class="rtime">${s.time || ''}</span></div>
    <div class="rm"><span class="rp">${esc(s.text)}</span></div></div></button>`).join('');
  CHATS.forEach((c) => (c.fresh = false));
  const dot = $('#arBtn .dot'); if (S.ars.length && !dot) $('#arBtn').insertAdjacentHTML('beforeend', '<i class="dot"></i>');
  if (!S.ars.length && dot) dot.remove();
}
renderList();
listV.addEventListener('click', (e) => {
  const r = e.target.closest('[data-chat]'); if (r) { openChat(r.dataset.chat, 'list'); return; }
  if (e.target.closest('#arBtn')) { hideTip(); track('entry_tap', { from: 'chat_list_button' }); openAutoreplies('list'); return; }
  if (e.target.closest('[data-soon]')) soon();
});

/* онбординг-подсказка у новой кнопки */
let tipEl, tipTimer;
function showTip() {
  if (S.tipDone) return;
  $('#arBtn').classList.add('pulse');
  tipEl = document.createElement('div'); tipEl.className = 'tip';
  tipEl.innerHTML = '<b>Новое — автоответы</b><span>Гость сразу получит ваше сообщение после оплаты брони</span><button class="x" aria-label="Закрыть">×</button>';
  tipEl.style.top = (listV.querySelector('#arBtn').getBoundingClientRect().bottom - screen.getBoundingClientRect().top) / (phone._scale || 1) + 10 + 'px';
  listV.appendChild(tipEl);
  tipEl.querySelector('.x').onclick = (e) => { e.stopPropagation(); track('tip_closed'); hideTip(); };
  tipTimer = setTimeout(hideTip, 8000);
  track('tip_shown');
}
function hideTip() {
  if (S.tipDone) return; S.tipDone = true; clearTimeout(tipTimer);
  $('#arBtn').classList.remove('pulse');
  if (tipEl) { tipEl.classList.add('out'); setTimeout(() => tipEl && tipEl.remove(), 260); }
}


/* =========================================================
   Экран 2 · Чат
   ========================================================= */
function msgHTML(m, c) {
  if (m.type === 'date') return `<div class="datechip">${esc(m.text)}</div>`;
  if (m.type === 'card') { const l = LISTINGS[m.l];
    return `<div class="card"><div class="ph" style="background-image:url(${m.l === 0 ? 'assets/booking.jpg' : l.img})"></div><div class="cb"><h4>Жильё забронировано</h4>
      <p>Даты: <span>${m.dates}</span></p><p>Адрес: <span>${esc(l.city)}</span></p><div class="lk">Подробности бронирования</div></div></div>`; }
  if (m.type === 'prepay') return `<div class="card"><div class="cb"><h4>Вы подтвердили запрос — гость внесёт предоплату в течение 12 часов</h4>
      <p>Даты: <span>${m.dates}</span></p><p>Предоплата: <span>${m.sum}</span></p><div class="lk">Подробности бронирования</div></div></div>`;
  if (m.type === 'onb') return arFor(c.l) ? '' : `<div class="onb"><b>Настройте автоответ после оплаты брони</b><span>Так гости будут уверены, что всё в порядке</span><button data-onb>${IC.chatRoundTime16("#0468FF")}Настроить</button></div>`;
  if (m.type === 'typing') return '<div class="typing"><i></i><i></i><i></i></div>';
  const tm = `<span class="tm">${esc(m.time)}${m.type === 'out' ? IC.ticks('rgba(255,255,255,.85)') : ''}</span>`;
  if (m.imgs && !m.text) return `<div class="m out" style="width:236px">${`<div style="display:grid;grid-template-columns:repeat(${Math.min(m.imgs.length, 2)},1fr);gap:4px">${m.imgs.map((s) => `<img src="${s}" style="width:100%;height:120px;object-fit:cover;border-radius:12px">`).join('')}</div>`}</div>`;
  const imgs = m.imgs ? `<div style="display:grid;grid-template-columns:repeat(${Math.min(m.imgs.length, 2)},1fr);gap:4px;margin-bottom:4px">${m.imgs.map((s) => `<img src="${s}" style="width:100%;height:110px;object-fit:cover;border-radius:12px">`).join('')}</div>` : '';
  return `<div class="m ${m.type}">${imgs}<div class="bb"><span class="tx">${esc(m.text)}</span>${tm}</div>${m.auto ? `<div class="autonote">${IC.clock12()} Автоответ</div>` : ''}</div>`;
}
let chatV = null;
function openChat(id, from) {
  const c = CHATS.find((x) => x.id === id); if (!c) return;
  closeSheet(true); hidePush();
  if (chatV && S.stack.includes(chatV)) popTo(listV);
  const l = LISTINGS[c.l];
  chatV = mkView('v-chat', `<div class="ch-head">${SB}
    <div class="ch-nav"><button class="ib" data-back aria-label="Назад">${IC.arrowLeft}</button><div class="tg"><b>${esc(c.name)}</b><span>${esc(c.online)}</span></div><button class="ib" data-soon aria-label="Ещё">${IC.navMore}</button></div>
    <div class="item"><img src="${l.img}" alt=""><div><b>${l.head}</b><div class="d"><span>${IC.metro(l.mc)}${l.metro}</span><span>${l.bus ? IC.bus : IC.walk}${l.go}</span></div></div></div></div>
    <div class="msgs" id="msgs"></div><div id="plaque"></div>
    <div class="composer"><div class="cbar"><button data-plus aria-label="Действия">${IC.plus16grey.replace('width="32" height="32"', 'width="32" height="32" style="display:block"')}</button>
      <div class="cfield"><textarea id="cin" rows="1" placeholder="Написать"></textarea><button class="bolt" data-tpl aria-label="Шаблоны">${IC.bolt()}</button></div>
      <button class="send" data-send aria-label="Отправить">${IC.arrowUp()}</button></div><div class="home-ind"></div></div>`);
  chatV._chat = c;
  c.unread = 0;
  if (!c.onbAdded && !arFor(c.l)) { c.onbAdded = true; c.msgs.push({ type: 'onb' }); track('onboarding_shown', { chat: id }); }
  renderMsgs();
  push(chatV);
  track('chat_open', { chat: id, from });
  chatV.querySelector('[data-plus]').style.background = 'none';
  const cin = chatV.querySelector('#cin');
  cin.addEventListener('input', () => { cin.style.height = '24px'; cin.style.height = Math.min(cin.scrollHeight, 104) + 'px'; chatV.querySelector('[data-send]').classList.toggle('on', !!cin.value.trim()); chatV.querySelector('[data-send]').innerHTML = IC.arrowUp(cin.value.trim() ? '#fff' : '#737A8E'); });
  cin.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendOwn(); } });
  chatV.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) { pop(); return; }
    if (e.target.closest('[data-plus]')) { openPlus(); return; }
    if (e.target.closest('[data-tpl]')) { openTemplates(); return; }
    if (e.target.closest('[data-send]')) { sendOwn(); return; }
    if (e.target.closest('[data-onb]')) { track('entry_tap', { from: 'chat_onboarding' }); openForm(null, 'chat_onboarding', chatV._chat.l); return; }
    if (e.target.closest('[data-edit-ar]')) { track('entry_tap', { from: 'chat_plaque' }); openForm(arFor(chatV._chat.l), 'chat'); return; }
    if (e.target.closest('[data-soon]')) soon();
  });
  checkSuccess();
}
function renderMsgs(scroll = true) {
  if (!chatV) return; const c = chatV._chat; const box = chatV.querySelector('#msgs');
  box.innerHTML = c.msgs.map((m) => msgHTML(m, c)).join('');
  if (scroll) { box.scrollTop = box.scrollHeight; setTimeout(() => (box.scrollTop = box.scrollHeight), 60); setTimeout(() => (box.scrollTop = box.scrollHeight), 350); }
  const on = !!arFor(c.l);
  chatV.querySelector('#plaque').innerHTML = on ? `<div class="plaque">${IC.clock12()} Для объекта настроен автоответ <button data-edit-ar>Изменить</button></div>` : '';
}
async function sendOwn() {
  const cin = chatV.querySelector('#cin'); const t = cin.value.trim(); if (!t) return;
  const c = chatV._chat; c.msgs.push({ type: 'out', text: t, time: nowT() }); c.time = nowT();
  cin.value = ''; cin.dispatchEvent(new Event('input')); renderMsgs(); track('message_sent', { chat: c.id });
  const view = chatV; await wait(1200); if (chatV !== view) return;
  c.msgs.push({ type: 'typing' }); renderMsgs(); await wait(1600);
  c.msgs = c.msgs.filter((m) => m.type !== 'typing');
  const R = ['Спасибо!', 'Хорошо, поняла 👍', 'Отлично, договорились'];
  c.msgs.push({ type: 'in', text: R[S.replyIdx++ % R.length], time: nowT() }); if (chatV === view) renderMsgs();
}

/* «+» — действия в чате */
function openPlus() {
  track('plus_open');
  const s = openSheet(`<div class="sh-head left"><button data-close aria-label="Закрыть">${IC.close24}</button></div>
    <div class="menu">
      <button class="mi" data-a="soon">${IC.photo16}<span class="lab">Камера</span></button>
      <button class="mi" data-a="soon">${IC.image16}<span class="lab">Галерея</span></button>
      <button class="mi" data-a="tpl">${IC.bolt('#707A95')}<span class="lab">Шаблоны</span></button>
      <button class="mi" data-a="ar">${IC.chatRoundTime16()}<span class="lab">Автоответы</span>${S.ars.length ? '' : '<span class="new">Новое</span>'}</button>
      <button class="mi" data-a="soon">${IC.doc16}<span class="lab">Документ</span></button>
      <button class="mi" data-a="soon">${IC.folder16}<span class="lab">Моё объявление</span></button>
    </div><div class="home-ind"></div>`);
  s.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'ar') { track('entry_tap', { from: 'chat_plus_menu' }); openAutoreplies('chat'); }
    else if (b.dataset.a === 'tpl') openTemplates(); else { closeSheet(); soon(); } });
}
function openTemplates() {
  const s = openSheet(`<div class="sh-head"><button data-close aria-label="Закрыть">${IC.close24}</button><h3>Шаблоны ответов</h3></div>
    <div class="sh-body"><div class="tpl-list"><span class="tpl-cap">Нажмите, чтобы вставить в сообщение</span>${QUICK.map((q, i) => `<button class="tpl" data-q="${i}">${esc(q)}</button>`).join('')}</div></div><div class="home-ind"></div>`);
  s.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b || !chatV) return;
    const cin = chatV.querySelector('#cin'); cin.value = QUICK[b.dataset.q]; cin.dispatchEvent(new Event('input')); closeSheet(); });
}

/* Вход в автоответы: нет сохранённого → сразу форма, есть → список */
const arFor = (l) => S.ars.find((a) => a.sel.includes(l));
function openAutoreplies(from) {
  if (!S.ars.length) { closeSheet(true); openForm(null, from); return; }
  const cards = S.ars.map((a) => `<div class="ar-card" role="button" data-open="${a.id}"><b>${esc(a.name)}</b><span class="t">${a.text.replace(/\{([^}]+)\}/g, '<u>$1</u>')}</span>
      <span class="o">${IC.chatRoundTime16('#0468FF')} ${a.sel.length} ${plural(a.sel.length, 'объект', 'объекта', 'объектов')}</span><button class="del" data-del="${a.id}" aria-label="Удалить">${IC.trash16}</button></div>`).join('');
  const s = openSheet(`<div class="sh-head"><button data-close aria-label="Закрыть">${IC.close24}</button><h3>Автоответы после оплаты брони</h3></div>
    <div class="sh-body" style="padding-top:8px">${cards}</div>
    <div class="sh-foot"><button class="btn sc" data-new>Создать новый</button></div><div class="home-ind"></div>`);
  s.addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]');
    if (d) { S.ars = S.ars.filter((a) => a.id !== +d.dataset.del); closeSheet(); renderList(); if (chatV) renderMsgs(false); snack('Автоответ удалён'); track('autoreply_deleted'); return; }
    const o = e.target.closest('[data-open]');
    if (o) { closeSheet(true); openForm(S.ars.find((a) => a.id === +o.dataset.open), from); return; }
    if (e.target.closest('[data-new]')) { closeSheet(true); track('create_new'); openForm(null, from); }
  });
}
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };

/* =========================================================
   Экран 3 · Форма «Автоответ»
   ========================================================= */
function tokHTML(t) { return esc(t).replace(/\{(Дата заезда|Время заезда|Адрес)\}/g, '<span class="tok" contenteditable="false" data-v="$1">$1</span>'); }
function readTok(node) {
  let out = '';
  node.childNodes.forEach((n) => {
    if (n.nodeType === 3) out += n.nodeValue;
    else if (n.nodeName === 'BR') out += '\n';
    else if (n.classList && n.classList.contains('tok')) out += `{${n.dataset.v}}`;
    else if (n.nodeName === 'DIV' || n.nodeName === 'P') out += (out && !out.endsWith('\n') ? '\n' : '') + readTok(n);
    else out += readTok(n);
  });
  return out.replace(/ /g, ' ');
}
const visLen = (t) => t.replace(/\{([^}]+)\}/g, '$1').replace(/\s+$/, '').length;

function openForm(existing, from, lIdx) {
  closeSheet(true);
  const defName = lIdx != null ? `Автоответ после брони (м. ${LISTINGS[lIdx].metro})` : S.ars.length ? 'Оплата бронирования ' + (S.ars.length + 1) : 'Оплата бронирования';
  const F = { id: existing ? existing.id : null, sel: existing ? [...existing.sel] : [], text: existing ? existing.text : GEN[0], gen: existing ? 0 : 1, ai: !existing, photos: existing ? [...existing.photos] : [], name: existing ? existing.name : defName, edit: !!existing };
  track('form_open', { from, edit: F.edit });
  const v = mkView('v-form', `${SB}
    <div class="nav"><button class="ib" data-back aria-label="Назад">${IC.arrowLeft}</button><h1>Автоответ</h1><span class="ib"></span></div>
    <div class="scroll" id="fs"><div class="fbody">
      <div class="steps">
        <div class="st"><i>${IC.wallet}</i>Гость оплатил бронь</div><div class="st-l"></div>
        <div class="st"><i>${IC.chatRoundTime24}</i>Гостю ушло сообщение</div><div class="st-l"></div>
        <div class="st"><i>${IC.success24}</i>Сообщение можно менять</div>
      </div>
      <button class="entry" id="entry"></button>
      <div class="grp" id="tgrp">
        <div class="ai-row"><span class="ai-lab" id="aiLab">${IC.highDemand} Составлено сервисом</span><button class="chip" id="regen">${IC.reload} Другой вариант</button></div>
        <div class="ta" id="ta"><div class="ce" id="ce" contenteditable="true" data-ph="Текст сообщения" role="textbox" aria-multiline="true"></div><div class="counter" id="cnt"></div></div>
        <div class="vars inline" id="varsIn">${VARS.map((x) => `<button class="var" data-var="${x}">+ ${x}</button>`).join('')}</div>
      </div>
      <div class="grp"><span class="lbl">Фото к сообщению</span><div class="photos" id="photos"></div><span class="hint">Например, вход в подъезд, сейф с ключами и всё такое — до 6 фото</span></div>
      <div><div class="in-t">Название автоответа</div><input class="inp" id="nm" maxlength="60"></div>
      <button class="btn sc" id="how">${IC.help16} Как это работает</button>
    </div></div>
    <div class="acc" id="acc"><div class="vars">${VARS.map((x) => `<button class="var" data-var="${x}">+ ${x}</button>`).join('')}</div><div class="vars-cap">Эти данные подтянем в сообщение из объявления</div></div>
    <div class="ffoot"><button class="btn pr" id="save">Сохранить автоответ</button><button class="btn sc" id="cancel">Отмена</button><div class="home-ind" style="margin:-12px -20px -16px"></div></div>`);
  v._F = F; v._from = from;
  const ce = v.querySelector('#ce');
  ce.innerHTML = tokHTML(F.text); v.querySelector('#nm').value = F.name;
  const renderEntry = () => {
    const e = v.querySelector('#entry'); const n = F.sel.length;
    e.innerHTML = n ? `<img src="${LISTINGS[F.sel[0]].img}" alt=""><span class="eb"><b>Отправлять по объектам</b><span>${n === LISTINGS.length ? 'Все объекты и новые' : F.sel.map((i) => LISTINGS[i].short).join(', ')}</span></span><span class="cnt">${n}</span>${IC.chevRight16}`
      : `<span class="eb"><b>Отправлять по объектам</b><span>Не выбрано</span></span>${IC.chevRight16}`;
  };
  const renderPhotos = () => { v.querySelector('#photos').innerHTML = F.photos.map((s, i) => `<span class="pimg"><img src="${s}" alt=""><button data-rm="${i}" aria-label="Удалить">×</button></span>`).join('') + (F.photos.length < 6 ? `<button class="padd" id="padd">${IC.plus24}<span>Фото</span></button>` : ''); };
  const sync = () => { v.querySelector('#cnt').textContent = visLen(F.text) + '/300'; v.querySelector('#aiLab').style.visibility = F.ai ? 'visible' : 'hidden'; };
  renderEntry(); renderPhotos(); sync();
  v._renderEntry = renderEntry;

  let range = null;
  document.addEventListener('selectionchange', () => { const sel = document.getSelection(); if (sel.rangeCount && ce.contains(sel.anchorNode)) range = sel.getRangeAt(0).cloneRange(); });
  ce.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertParagraph') { e.preventDefault(); document.execCommand('insertLineBreak'); return; }
    if (e.inputType.startsWith('insert') && visLen(F.text) >= 300) e.preventDefault();
  });
  ce.addEventListener('input', () => { let t = readTok(ce); if (!t.trim()) { t = ''; if (ce.innerHTML) ce.innerHTML = ''; } F.text = t; F.ai = false; sync(); v.querySelector('#ta').classList.remove('err'); });
  ce.addEventListener('focus', () => { v.querySelector('#ta').classList.add('focus'); v.querySelector('#varsIn').classList.add('on'); if (!TOUCH) v.querySelector('#acc').classList.add('on'); track('text_focus'); });
  ce.addEventListener('blur', () => { v.querySelector('#ta').classList.remove('focus'); setTimeout(() => { if (document.activeElement !== ce) { v.querySelector('#varsIn').classList.remove('on'); v.querySelector('#acc').classList.remove('on'); } }, 150); });
  v.querySelector('#nm').addEventListener('input', (e) => (F.name = e.target.value));
  function insertVar(name) {
    ce.focus(); const sel = document.getSelection();
    let r = range && ce.contains(range.startContainer) ? range : null;
    if (!r) { r = document.createRange(); r.selectNodeContents(ce); r.collapse(false); }
    sel.removeAllRanges(); sel.addRange(r); r.deleteContents();
    const sp = document.createElement('span'); sp.className = 'tok'; sp.contentEditable = 'false'; sp.dataset.v = name; sp.textContent = name;
    const after = document.createTextNode(' '); r.insertNode(after); r.insertNode(sp);
    const nr = document.createRange(); nr.setStartAfter(after); nr.collapse(true); sel.removeAllRanges(); sel.addRange(nr); range = nr.cloneRange();
    F.text = readTok(ce); F.ai = false; sync(); track('variable_insert', { variable: name });
  }
  v.addEventListener('mousedown', (e) => { if (e.target.closest('.var')) e.preventDefault(); });
  v.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-back]') || t.closest('#cancel')) { track('form_cancel'); pop(); return; }
    if (t.closest('.var')) { insertVar(t.closest('.var').dataset.var); return; }
    if (t.closest('#entry')) { openObjects(v); return; }
    if (t.closest('#padd')) { $('#pick').onchange = (ev) => { [...ev.target.files].slice(0, 6 - F.photos.length).forEach((f) => F.photos.push(URL.createObjectURL(f))); ev.target.value = ''; renderPhotos(); track('photo_added'); }; $('#pick').click(); return; }
    const rm = t.closest('[data-rm]'); if (rm) { F.photos.splice(+rm.dataset.rm, 1); renderPhotos(); return; }
    if (t.closest('#how')) { openHow(F); return; }
    const rg = t.closest('#regen');
    if (rg && !rg.classList.contains('busy')) {
      rg.classList.add('busy'); track('regenerate'); await wait(800); rg.classList.remove('busy');
      F.text = GEN[F.gen++ % GEN.length]; F.ai = true; ce.innerHTML = tokHTML(F.text); ce.classList.remove('gen'); void ce.offsetWidth; ce.classList.add('gen'); sync(); return;
    }
    if (t.closest('#save')) save();
  });
  function save() {
    let ok = true;
    if (!F.sel.length) { const en = v.querySelector('#entry'); en.classList.remove('err'); void en.offsetWidth; en.classList.add('err'); ok = false; }
    if (!F.text.trim()) { v.querySelector('#ta').classList.add('err'); ok = false; }
    if (!ok) { snack(!F.sel.length ? 'Выберите объекты, по которым отправлять автоответ' : 'Добавьте текст сообщения', 'info'); v.querySelector('#fs').scrollTo({ top: 0, behavior: 'smooth' }); track('save_error', { noObjects: !F.sel.length, noText: !F.text.trim() }); return; }
    const first = !S.fired;
    const ar = { id: F.id || S.nextId++, sel: [...F.sel].sort(), text: F.text.trim(), photos: F.photos, name: F.name.trim() || defName };
    const idx = S.ars.findIndex((a) => a.id === ar.id); if (idx >= 0) S.ars[idx] = ar; else S.ars.push(ar);
    track('autoreply_saved', { objects: ar.sel.length, aiText: F.ai, edited: F.edit, total: S.ars.length });
    pop(); renderList(); if (chatV) renderMsgs(false);
    setTimeout(() => snack('Автоответ сохранён'), 250);
    if (!S.success) { S.success = true; track('task_complete'); setTimeout(showDone, 2600); }
  }
  push(v);
}

/* =========================================================
   Экран 4 · Объекты
   ========================================================= */
function openObjects(form) {
  const F = form._F;
  const taken = new Set(S.ars.filter((a) => a.id !== F.id).flatMap((a) => a.sel));
  const avail = LISTINGS.map((_, i) => i).filter((i) => !taken.has(i));
  const sel = new Set(F.sel.filter((i) => !taken.has(i)));
  const isAll = () => avail.length > 0 && avail.every((i) => sel.has(i));
  track('objects_open', { taken: taken.size });
  const v = mkView('v-obj', `${SB}
    <div class="nav"><button class="ib" data-back aria-label="Назад">${IC.arrowLeft}</button><h1>Объекты</h1><span class="ib"></span></div>
    <div class="scroll"><div class="tg-row"><div class="tt"><b>Отправлять для всех объектов</b><span>Для опубликованных объявлений и новых</span></div><button class="sw" id="sw" role="switch" aria-label="Все объекты"></button></div>
      <div id="obl"></div></div>
    <div class="ffoot"><button class="btn pr" id="ok">Готово</button><div class="home-ind" style="margin:-12px -20px -16px"></div></div>`);
  const row = (i, dis) => { const l = LISTINGS[i]; return `<button class="ob${dis ? ' dis' : ''}" ${dis ? 'aria-disabled="true"' : `data-i="${i}"`}><img src="${l.img}" alt=""><span class="obb"><span class="ot"><b>${l.title}</b><span>${l.addr}</span></span><span class="cbx${dis ? ' lock' : sel.has(i) ? ' on' : ''}">${IC.check16(dis ? '#B1BAD2' : undefined)}</span></span></button>`; };
  const render = () => {
    v.querySelector('#sw').classList.toggle('on', isAll()); v.querySelector('#sw').setAttribute('aria-checked', isAll());
    v.querySelector('#obl').innerHTML = `<div class="obg">${avail.map((i) => row(i)).join('')}</div>` +
      (taken.size ? `<div class="ob-h">Привязаны к другим автоответам</div><div class="obg">${[...taken].sort().map((i) => row(i, true)).join('')}</div>` : '');
  };
  render();
  v.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) { pop(); return; }
    if (e.target.closest('#sw')) { const on = !isAll(); avail.forEach((i) => (on ? sel.add(i) : sel.delete(i))); render(); return; }
    const o = e.target.closest('[data-i]'); if (o) { const i = +o.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); render(); return; }
    if (e.target.closest('.ob.dis')) { snack('Этот объект уже привязан к другому автоответу', 'info'); return; }
    if (e.target.closest('#ok')) { F.sel = [...sel].sort(); form._renderEntry(); form.querySelector('#entry').classList.remove('err'); track('objects_done', { count: sel.size }); pop(); }
  });
  push(v);
}

/* =========================================================
   «Как это работает»
   ========================================================= */
function openHow(F) {
  track('how_it_works');
  const l = F.sel.length ? F.sel[0] : 0;
  const text = F.text.trim() ? fill(F.text, { l, date: '12 октября' }) : 'Здравствуйте! Спасибо за бронь — оплату получили, всё подтверждено.';
  openSheet(`<div class="sh-head"><button data-close aria-label="Закрыть">${IC.close24}</button><h3>Как работает автоответ</h3></div>
    <div class="sh-body"><div class="how">
      <div class="hs"><div class="num"><i>1</i></div><div class="hc"><h5>Гость оплачивает бронь</h5><p>В любое время — даже ночью или в день заезда</p>
        <span class="mini-book"><img src="${LISTINGS[l].img}" alt=""><span><b>Жильё забронировано</b><span>Оплачено · 12–15 октября</span></span></span></div></div>
      <div class="hs"><div class="num"><i>2</i></div><div class="hc"><h5>Ему уходит сообщение</h5><p>Это происходит автоматически — вам ничего не нужно делать. Дата, время заезда и адрес сами подставятся из объявления.</p>
        <div class="mini-bub">${esc(text)}<span class="tm">11:05 ${IC.ticks()}</span></div></div></div>
      <div class="hs"><div class="num"><i>3</i></div><div class="hc"><h5>Вы видите сообщение в чате</h5><p>Изменить или выключить автоответ можно в любой момент</p>
        <span class="mini-pl">${IC.clock12()} Для объекта настроен автоответ <em>Изменить</em></span></div></div>
    </div></div>
    <div class="sh-foot"><button class="btn sc" data-close>Закрыть</button></div><div class="home-ind"></div>`);
}

/* =========================================================
   Срабатывание: гость оплачивает бронь → уходит автоответ
   ========================================================= */
function pickTarget(ar) {
  const sel = ar.sel;
  for (const id of ['mar', 'dmi', 'olg']) { const c = CHATS.find((x) => x.id === id); if (sel.includes(c.l)) return c; }
  const l = sel[0];
  const c = { id: 'new', name: 'Елена Соколова', l, online: 'В сети', time: nowT(), unread: 0, payDates: '24–26 октября', payIn: '24 октября', g: 'f', msgs: [{ type: 'date', text: 'Сегодня' }] };
  CHATS.push(c); return c;
}
async function scheduleBooking(id) {
  S.fired = true;
  await wait(4200);
  const ar = S.ars.find((a) => a.id === id);
  if (!ar) { S.fired = false; return; }
  const c = pickTarget(ar); S.target = c;
  const text = fill(ar.text, { l: c.l, date: c.payIn });
  c.msgs.push(card(c.l, c.payDates));
  if (ar.photos.length) c.msgs.push({ type: 'out', text: '', imgs: ar.photos.slice(0, 4), time: nowT() });
  c.msgs.push({ type: 'out', text, time: nowT(), auto: true });
  c.time = nowT(); c.top = Date.now(); c.fresh = true;
  const inChat = chatV && S.stack.includes(chatV) && chatV._chat === c && S.stack[S.stack.length - 1] === chatV;
  if (!inChat) c.unread += 1;
  renderList();
  if (chatV && chatV._chat === c) renderMsgs();
  track('autoreply_fired', { chat: c.id });
  const who = c.g === 'm' ? 'оплатил' : 'оплатила';
  showPush('Автоответ отправлен', `${c.name} ${who} бронь · ${LISTINGS[c.l].title}. Гостю ушло: «${text}»`, c.id);
  if (inChat) checkSuccess();
}
let pushT;
function showPush(title, body, chatId) {
  const p = $('#push');
  p.innerHTML = `<span class="ai">${IC.chatRoundTime16('#fff').replace('width="16" height="16"', 'width="22" height="22"')}</span><span class="pb"><span class="ph"><span>Сообщения</span><span>сейчас</span></span><b>${esc(title)}</b><p>${esc(body)}</p></span>`;
  p.onclick = () => { track('push_tap'); hidePush(); openChat(chatId, 'push'); };
  p.classList.add('on'); clearTimeout(pushT); pushT = setTimeout(hidePush, 8000);
  track('push_shown');
}
function hidePush() { $('#push').classList.remove('on'); }

/* =========================================================
   Финал: пользователь увидел автоответ в чате
   ========================================================= */
function checkSuccess() {
  if (S.success || !S.target || !chatV || chatV._chat !== S.target) return;
  const view = chatV;
  setTimeout(() => { if (S.success || S.stack[S.stack.length - 1] !== view) return; S.success = true; track('task_complete'); showDone(); }, 2600);
}
function showDone() {
  hideKb(); closeSheet(true); hidePush();
  const d = $('#done'); d.classList.add('on'); confetti();
  if (window.TL) { TL.finish('autoreplies:' + S.ars.length); const m = TL.summary(); $('#doneMeta').textContent = `${m.group} · ${m.duration} · тапов ${m.counts.tap || 0} · ${m.sessionId}`; }
}
$('#doneBtn').addEventListener('click', () => $('#done').classList.remove('on'));
function confetti() {
  const cv = $('#confetti'); const ctx = cv.getContext('2d');
  const W = (cv.width = cv.clientWidth * 2), H = (cv.height = cv.clientHeight * 2);
  const C = ['#006CFD', '#2DA44E', '#FFB800', '#FF5A5F', '#8729FF', '#5CC8FA'];
  const P = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.36, vx: (Math.random() - 0.5) * 22, vy: -Math.random() * 26 - 8, r: Math.random() * 7 + 5, c: C[(Math.random() * C.length) | 0], a: Math.random() * 6, s: (Math.random() - 0.5) * 0.3 }));
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, W, H);
    P.forEach((p) => { p.vy += 0.7; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.a += p.s; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
    if (++f < 200) requestAnimationFrame(tick); else ctx.clearRect(0, 0, W, H);
  })();
}

/* =========================================================
   Клавиатура iOS (только на компьютере; на телефоне — системная)
   ========================================================= */
const kb = $('#kb'); let shift = true;
const ROWS = ['йцукенгшщзх', 'фывапролджэ', 'ячсмитьбю'];
function renderKb() {
  const k = (ch) => `<button class="k" data-k="${ch}">${shift ? ch.toUpperCase() : ch}</button>`;
  kb.innerHTML = `<div class="sug"><span>«При»</span><span>Привет</span><span>Приятно</span></div>
    <div class="r">${[...ROWS[0]].map(k).join('')}</div><div class="r">${[...ROWS[1]].map(k).join('')}</div>
    <div class="r"><button class="k f" data-k="shift">⇧</button>${[...ROWS[2]].map(k).join('')}<button class="k f" data-k="bs">⌫</button></div>
    <div class="r"><button class="k f" data-k="num">123</button><button class="k f" data-k=",">,</button><button class="k sp" data-k=" ">Пробел</button><button class="k ok" data-k="done">Готово</button></div>
    <div class="bot"><span>🌐</span><span>🎙</span></div>`;
}
renderKb();
const KBH = 291;
function editable(el) { return el && (el.matches('textarea,input.inp') || el.isContentEditable) && screen.contains(el); }
function showKb() { if (TOUCH) return; kb.classList.add('on'); phone.classList.add('kb-open'); const v = S.stack[S.stack.length - 1]; if (v) v.style.paddingBottom = KBH + 'px'; const m = v && v.querySelector('#msgs'); if (m) m.scrollTop = m.scrollHeight; }
function hideKb() { kb.classList.remove('on'); phone.classList.remove('kb-open'); S.stack.forEach((v) => (v.style.paddingBottom = '')); if (editable(document.activeElement)) document.activeElement.blur(); }
document.addEventListener('focusin', (e) => { if (editable(e.target)) showKb(); });
document.addEventListener('focusout', () => setTimeout(() => { if (!editable(document.activeElement)) { kb.classList.remove('on'); phone.classList.remove('kb-open'); S.stack.forEach((v) => (v.style.paddingBottom = '')); } }, 60));
kb.addEventListener('mousedown', (e) => e.preventDefault());
kb.addEventListener('click', (e) => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; const el = document.activeElement; if (!editable(el)) return;
  if (k === 'done') { hideKb(); return; }
  if (k === 'shift') { shift = !shift; renderKb(); return; }
  if (k === 'num') return;
  if (k === 'bs') { document.execCommand('delete'); return; }
  document.execCommand('insertText', false, shift ? k.toUpperCase() : k);
  if (shift) { shift = false; renderKb(); }
});

/* =========================================================
   Размер: телефон целиком на компьютере, во весь экран на телефоне
   ========================================================= */
function fit() {
  const full = innerWidth <= 520;
  phone.classList.toggle('full', full); $('#stage').classList.toggle('full', full);
  if (full) { phone.style.transform = ''; phone._scale = 1; return; }
  const s = Math.min(1, (innerHeight - 40) / 812, (innerWidth - 40) / 375);
  phone.style.transform = s < 1 ? `scale(${s})` : ''; phone._scale = s;
}
addEventListener('resize', fit); fit();
track('start', { touch: TOUCH, w: innerWidth });
phone.classList.add('noanim'); openChat('krz', 'start'); setTimeout(() => phone.classList.remove('noanim'), 400);
}
