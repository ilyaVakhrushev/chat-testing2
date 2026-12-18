/*
 * Логгер юзтеста (скилл prototype-user-test), мобильная рамка без сборки. API: window.TL.
 * Отправка в Google-таблицу — только если в URL есть ?r=<когорта>. ?log=1 — оверлей событий.
 * Тап → событие tap, data «экран|x|y|элемент», x и y — доли 0..1 от экрана телефона (#screen).
 */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbytzISuC_AMybdqIZzSuJyqgrIWxwSK7M9Un8noBoIbZkUr1o7yBNPmaoTpBR_uvE2U7Q/exec';
  var qs = new URLSearchParams(location.search);
  var COHORT = qs.get('r') || '';
  var SEND = COHORT !== '' && /^https:\/\//.test(ENDPOINT);
  var startedAt = Date.now();
  var sessionId = 's' + startedAt.toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  var group = 'S2v2' + (COHORT ? '·' + COHORT : '');
  var events = [], queue = [], screen = '', finishedAt = null;

  function flush(beacon) {
    if (!SEND || !queue.length) return;
    var batch = queue.splice(0, queue.length);
    var body = JSON.stringify({ sessionId: sessionId, group: group, startedAt: startedAt, events: batch });
    try {
      if (beacon && navigator.sendBeacon) { navigator.sendBeacon(ENDPOINT, body); return; }
      fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: body })
        .catch(function () { queue.unshift.apply(queue, batch); });
    } catch (e) { queue.unshift.apply(queue, batch); }
  }
  if (SEND) {
    setInterval(flush, 4000);
    addEventListener('pagehide', function () { flush(true); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(true); });
  }

  function log(type, data) {
    var ev = { t: Date.now() - startedAt, type: type, data: data == null ? '' : String(data) };
    events.push(ev); queue.push(ev);
    try { localStorage.setItem('testlog-' + sessionId, JSON.stringify(events)); } catch (e) {}
    overlay();
  }
  function cur() { try { return window.PROTO_SCREEN ? window.PROTO_SCREEN() : 'app'; } catch (e) { return 'app'; } }
  function setScreen(name) { if (name && name !== screen) { screen = name; log('screen_view', name); } }
  setInterval(function () { setScreen(cur()); }, 250);

  // ── Тапы для тепловой карты ──
  var down = null;
  addEventListener('pointerdown', function (e) { if (e.isPrimary) down = { x: e.clientX, y: e.clientY, id: e.pointerId, scr: cur() }; }, { capture: true, passive: true });
  addEventListener('pointercancel', function () { down = null; }, { capture: true, passive: true });
  addEventListener('pointerup', function (e) {
    if (!down || e.pointerId !== down.id) return;
    var d = down; down = null;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    var root = document.getElementById('screen'); if (!root) return;
    var r = root.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setScreen(d.scr);
    log('tap', d.scr + '|' + x.toFixed(3) + '|' + y.toFixed(3) + '|' + label(e.target));
  }, { capture: true, passive: true });

  function label(t) {
    if (!t || !t.closest) return '';
    var el = t.closest('[data-heat]'); if (el) return el.getAttribute('data-heat');
    if (t.closest('#push')) return 'push';
    if (t.closest('#kb')) return 'keyboard';
    if (t.closest('.tip')) return 'tip';
    var row = t.closest('[data-chat]'); if (row) return 'chat_row:' + row.getAttribute('data-chat');
    var pa = t.closest('[data-a]'); if (pa) return 'plus_menu:' + pa.getAttribute('data-a');
    var idEl = t.closest('#arBtn,#entry,#sw,#ok,#regen,#how,#save,#cancel,#padd,#ce,#nm,#doneBtn,[data-var],[data-back],[data-plus],[data-close],[data-edit-ar],[data-onb],[data-new],[data-del]');
    if (idEl) return idEl.id ? 'id:' + idEl.id : 'act:' + (idEl.getAttribute('data-var') ? 'var_' + idEl.getAttribute('data-var') : [].slice.call(idEl.attributes).filter(function (a) { return /^data-/.test(a.name); })[0].name.slice(5));
    var btn = t.closest('button, [role="button"], a, label, input, textarea, [contenteditable]');
    var raw = btn ? (btn.getAttribute('aria-label') || btn.textContent || btn.getAttribute('placeholder') || btn.id || '') : (t.textContent || '');
    var txt = raw.trim().replace(/\s+/g, ' ');
    txt = btn ? txt.slice(0, 30) : txt.length <= 30 ? txt : '';
    return txt ? 'ui:' + txt : '';
  }
  function fmt(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function finish(detail) {
    if (finishedAt !== null) return;
    finishedAt = Date.now();
    log('test_finish', fmt(finishedAt - startedAt) + (detail ? '|' + detail : ''));
    flush();
  }
  function summary() {
    var c = {}; events.forEach(function (e) { c[e.type] = (c[e.type] || 0) + 1; });
    return { sessionId: sessionId, group: group, duration: fmt((finishedAt || Date.now()) - startedAt), counts: c };
  }

  var box = null;
  function overlay() {
    if (!qs.has('log')) return;
    if (!document.body) return;
    if (!box) {
      box = document.createElement('pre');
      box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;max-width:440px;max-height:40vh;overflow:auto;margin:0;padding:8px 10px;background:rgba(0,0,0,.82);color:#9effa8;font:11px/1.4 ui-monospace,Menlo,monospace;border-radius:8px;pointer-events:none;white-space:pre-wrap';
      document.body.appendChild(box);
    }
    box.textContent = (SEND ? 'SEND ON · ' : 'send off (нет ?r) · ') + group + ' · ' + sessionId + '\n' +
      events.slice(-14).map(function (e) { return (e.t / 1000).toFixed(1) + 's ' + e.type + ' ' + e.data; }).join('\n');
  }

  window.TL = { log: log, finish: finish, summary: summary, sessionId: sessionId, group: group, send: SEND };
  log('app_start', 'vw:' + window.innerWidth + '|vh:' + window.innerHeight + '|dpr:' + (window.devicePixelRatio || 1) + '|touch:' + (matchMedia('(pointer:coarse)').matches ? 1 : 0));
  addEventListener('DOMContentLoaded', overlay);
})();
