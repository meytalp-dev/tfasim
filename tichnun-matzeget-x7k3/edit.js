/* מצב עריכה למצגת השלבים (25.12.26). נטען רק בקישור האישי (?e=...), והשרת בודק את המפתח.
   כל טקסט בשקופית נערך במקום, נשמר לבד, ו"שליחת השינויים" שולחת את כולם ל-merhav. בלי הקישור רואים את המצגת הרגילה. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbxScusi6mYnIlIt_nLPnm3mcqT5IAglyNE4D5GSX6roOZuULzSj3wWVoGH7196fGh4PiA/exec';
  var KEY = (/[?&]e=([0-9a-f]{24})/.exec(location.search) || [])[1], LS = 'deck_edit_wait', H = 52;
  var nodes = {}, wait = {}, timer = null, busy = false, bar, msg, btn, undo, cur = null, unsent = false;

  function post(op, items) {
    var body = JSON.stringify({ action: 'deckEdit', k: KEY, op: op, items: items || [] });
    var route = window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API);
    return route.then(function (u) { return fetch(u, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }); })
      .then(function (r) { return r.json(); })
      .catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; });
  }
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  function say(t, c) { msg.textContent = t; msg.className = c || ''; }
  function count() { return Object.keys(nodes).filter(function (k) { return nodes[k].val !== nodes[k].before; }).length; }
  function paint() {
    var n = count(); btn.textContent = n ? 'שליחת השינויים (' + n + ')' : 'שליחת השינויים';
    btn.disabled = busy || !unsent;
    undo.hidden = !(cur && nodes[cur].val !== nodes[cur].before);
  }
  function mark(o) { o.el.classList.toggle('chg', o.val !== o.before); o.el.classList.toggle('gone', !o.val); }
  function keep() { try { localStorage.setItem(LS, JSON.stringify(wait)); } catch (e) {} }
  function list(w) { return Object.keys(w).map(function (k) { return { id: k, title: nodes[k].title, before: nodes[k].before, after: w[k] }; }); }

  function change(id, v) {
    var o = nodes[id]; if (o.val === v) return;
    o.val = v; wait[id] = v; unsent = true; keep(); mark(o); paint(); say('שומר…');
    clearTimeout(timer); timer = setTimeout(save, 900);
  }
  /* שומרים מה ששונה; שינוי שנעשה תוך כדי השמירה נשאר בתור */
  function save() {
    clearTimeout(timer);
    if (busy) { timer = setTimeout(save, 600); return Promise.resolve(false); }
    var w = {}; Object.keys(wait).forEach(function (k) { w[k] = wait[k]; });
    if (!Object.keys(w).length) return Promise.resolve(true);
    busy = true; paint();
    return post('save', list(w)).then(function (r) {
      busy = false;
      if (!r.ok) { say('לא נשמר. ניסיון נוסף בעוד רגע', 'bad'); timer = setTimeout(save, 6000); paint(); return false; }
      Object.keys(w).forEach(function (k) { if (wait[k] === w[k]) delete wait[k]; });
      keep(); paint();
      if (Object.keys(wait).length) { timer = setTimeout(save, 300); return false; }
      say('נשמר', 'ok'); return true;
    });
  }
  function send() {
    if (busy) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    save().then(function (ok) {
      if (!ok) { say('השינויים עוד נשמרים. לנסות לשלוח שוב בעוד רגע', 'bad'); return; }
      busy = true; paint(); say('שולח…');
      post('send').then(function (r) {
        busy = false;
        if (r.ok) { unsent = Object.keys(wait).length > 0; say('השינויים נשלחו. תודה!', 'ok'); }
        else if (r.error === 'nothing') { unsent = false; say('אין שינויים חדשים לשליחה'); }
        else say(r.error === 'quota' ? 'השינויים שמורים, אבל לא ניתן לשלוח היום. לנסות מחר' : 'השינויים שמורים, אבל השליחה לא הצליחה. לנסות שוב', 'bad');
        paint();
      });
    });
  }

  function wrap() {
    document.querySelectorAll('.slide').forEach(function (sl, i) {
      var h = sl.querySelector('h1,h2'), title = h ? norm(h.textContent) : '', n = 0, all = [], t;
      var w = document.createTreeWalker(sl, NodeFilter.SHOW_TEXT, { acceptNode: function (x) { return norm(x.nodeValue) && !x.parentElement.closest('style,script,svg,.st > i') ? 1 : 2; } });
      while ((t = w.nextNode())) all.push(t);
      all.forEach(function (x) {
        var id = (i + 1) + '.' + (++n), raw = x.nodeValue, el = document.createElement('ed-t');
        var a = /^\s*/.exec(raw)[0], z = /\s*$/.exec(raw)[0], before = norm(raw);
        el.textContent = before; el.tabIndex = 0; el.spellcheck = false;
        el.setAttribute('role', 'textbox'); el.setAttribute('aria-label', 'עריכת טקסט: ' + before.slice(0, 60));
        el.contentEditable = 'true';
        x.parentNode.insertBefore(document.createTextNode(a), x); x.parentNode.insertBefore(el, x); x.parentNode.insertBefore(document.createTextNode(z), x); x.remove();
        nodes[id] = { el: el, before: before, val: before, title: title };
        el.addEventListener('click', function (e) { if (el.closest('a')) e.preventDefault(); });
        el.addEventListener('focus', function () { cur = id; paint(); });
        el.addEventListener('input', function () { change(id, norm(el.textContent)); });
        el.addEventListener('blur', function () { el.textContent = nodes[id].val; if (Object.keys(wait).length) save(); });
        el.addEventListener('paste', function (e) { e.preventDefault(); document.execCommand('insertText', false, norm((e.clipboardData || window.clipboardData).getData('text'))); });
        el.addEventListener('drop', function (e) { e.preventDefault(); });
        /* מקשי המצגת (רווח, חיצים, מחיקה) לא מחליפים שקופית בזמן כתיבה */
        el.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); el.blur(); } });
      });
    });
  }
  function put(id, v) { var o = nodes[id]; o.val = v; o.el.textContent = v; mark(o); }
  function fit() { document.documentElement.style.setProperty('--ez', String((innerHeight - H) / innerHeight)); }

  function ui() {
    var st = document.createElement('style');
    st.textContent = '.deck{transform-origin:50% 100%;transform:scale(var(--ez,1))}.bar{display:none}' +
      '#ebar{position:fixed;top:0;right:0;left:0;height:' + H + 'px;background:#FDF1E6;border-bottom:2px solid #E07B24;display:flex;align-items:center;gap:12px;padding:0 14px;z-index:9;font:500 15px/1.3 var(--f);color:#5A300A}' +
      '#ebar b{font-weight:700;white-space:nowrap}#ebar .hint{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ebar output{white-space:nowrap}#ebar output.ok{color:#1D5B33}#ebar output.bad{color:#84211D}' +
      '#ebar button{font:600 15px var(--f);border-radius:6px;padding:8px 14px;border:1px solid #13315C;background:#13315C;color:#fff;cursor:pointer;white-space:nowrap}#ebar button.alt{background:#fff;color:#13315C}#ebar button:disabled{opacity:.45;cursor:default}#ebar [hidden]{display:none}' +
      'ed-t{cursor:text;border-radius:3px;outline:1px dashed transparent;outline-offset:3px;min-width:1em}ed-t:hover{outline-color:#E07B24}ed-t:focus{outline:2px solid #E07B24;background:#FFF7EE;color:#0F1E2E}ed-t.chg{box-shadow:inset 0 -.14em 0 #E07B24}ed-t.gone{display:inline-block;min-width:3em;height:1.1em;background:#FCEBEA}' +
      '@media(max-width:900px){#ebar .hint{display:none}#ebar output{flex:1;overflow:hidden;text-overflow:ellipsis}#ebar{gap:8px;padding:0 8px;font-size:13px}#ebar button{font-size:13px;padding:8px 9px}}' +
      '@media print{#ebar{display:none}.deck{transform:none}ed-t.chg{box-shadow:none}}';
    document.head.appendChild(st);
    bar = document.createElement('div'); bar.id = 'ebar'; bar.setAttribute('dir', 'rtl');
    bar.innerHTML = '<b>מצב עריכה</b><span class="hint">לחיצה על טקסט לעריכה. השינויים נשמרים אוטומטית</span><output aria-live="polite">טוען…</output><button type="button" class="alt" hidden>לנוסח המקורי</button><button type="button" disabled>שליחת השינויים</button>';
    document.body.appendChild(bar);
    msg = bar.querySelector('output'); undo = bar.children[3]; btn = bar.children[4];
    undo.addEventListener('mousedown', function (e) { e.preventDefault(); });
    undo.addEventListener('click', function () { var o = nodes[cur]; o.el.textContent = o.before; change(cur, o.before); });
    btn.addEventListener('click', send);
    fit(); addEventListener('resize', fit);
    addEventListener('beforeunload', function (e) { if (Object.keys(wait).length || busy) { e.preventDefault(); e.returnValue = ''; } });
  }
  function start() {
    post('load').then(function (r) {
      if (r.error === 'forbidden') return;                       /* מפתח שגוי: המצגת הרגילה, בלי סימן לעריכה */
      ui();
      if (!r.ok) { say('אין חיבור לשרת. לרענן את הדף', 'bad'); btn.hidden = true; return; }
      wrap();
      r.items.forEach(function (x) { var o = nodes[x.id]; if (o && o.before === x.before) { put(x.id, x.after); if (!x.sent) unsent = true; } });
      var old = {}; try { old = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) {}
      Object.keys(old).forEach(function (k) { if (nodes[k]) { put(k, String(old[k])); wait[k] = String(old[k]); unsent = true; } });
      say(count() ? 'השינויים הקודמים נטענו' : ''); paint();
      if (Object.keys(wait).length) save();
    });
  }
  var s = document.createElement('script'); s.src = 'https://pedagogiamh.co.il/api-route.js'; s.onload = s.onerror = start; document.head.appendChild(s);
})();
