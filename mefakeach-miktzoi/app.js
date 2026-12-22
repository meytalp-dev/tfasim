/* הדף האישי של המפקח.ת המקצועי.ת (11.12.26, לבקשת רויטל).
   השרת: Downloads\רויטל\mefakchim-miktzoiim\gas (merhav) — דרך ApiRoute ברשת המשרד.
   כניסה בקישור אישי: #k=<מפתח> (נשמר בדפדפן ונמחק מהכתובת).
   ריפו ציבורי: אין כאן שמות, מיילים או מקצועות — הכול מגיע מהשרת לפי המפתח.
   קובץ עולה בחתיכות של ~2MB (התחנה מגבילה בקשה ל-4MB): start → chunk×N → done. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbzk95_NH5p1Hcrj2IuCnJUI89LrygHUPYsYLZCthNbDLCLMy9jZd96uDp_9CQQTKEE/exec';
  if (window.MEF_API) API = window.MEF_API;              // בדיקות מקומיות בלבד
  var KEY = 'mefakeach_miktzoi_k';
  var APP = document.getElementById('app');
  var GRADES = [['ט', 'ט׳'], ['י', 'י׳'], ['יא', 'י״א'], ['יב', 'י״ב']];
  var MAX_FILE = 20 * 1024 * 1024;
  var EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'odp', 'jpg', 'jpeg', 'png', 'zip', 'txt'];
  var TEXT_ONLY = { idea: 1, wish: 1, course: 1, tour: 1 };
  var S = { k: '', me: null, file: null, busy: false, subj: 'en', code: '', hist: [], sugg: null, added: {} };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4500); }
  function heDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Number(m[3]) + '.' + Number(m[2]) + '.' + m[1].slice(2) : ''; }
  function mb(n) { return (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + 'MB'; }

  var IC = {
    program: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
    tour: '<path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
    course: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4.5"/>',
    deck: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 12l3-3 2 2 4-4"/>',
    idea: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    wish: '<path d="M12 4v12M6 10l6-6 6 6"/><path d="M4 20h16"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    up: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6M9 11h5"/>',
    file: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    save: '<path d="M5 12l4.5 4.5L19 7"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  var ERR = {
    network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', server: 'משהו השתבש בשרת. מנסים שוב בעוד רגע.',
    busy: 'השרת עסוק. מנסים שוב בעוד רגע.', key: 'הקישור האישי לא תקין. פותחים שוב את הקישור מהמייל.',
    rate: 'הועלו הרבה פריטים בשעה האחרונה. אפשר להמשיך בעוד שעה.', item: 'הפריט לא נמצא. מרעננים את הדף.',
    missing: 'חלק מהקובץ לא הגיע. מנסים להעלות שוב.', size: 'הקובץ לא הגיע שלם. מנסים להעלות שוב.',
    'bot-day': 'העוזר סיים את המכסה להיום. אפשר להוסיף מושגים ידנית.', 'bot-user': 'הגעת למכסת ההצעות להיום. אפשר להוסיף מושגים ידנית.',
    'bot-off': 'העוזר עוד לא פעיל. אפשר להוסיף מושגים ידנית.', 'bot-fail': 'העוזר לא הצליח לענות. מנסים שוב.'
  };
  var FIELD = {
    kind: 'בוחרים סוג חומר.', megamot: 'בוחרים מקצוע אחד לפחות.', grades: 'בוחרים שכבה אחת לפחות.',
    title: 'כותבים כותרת.', link: 'הקישור לא תקין. מעתיקים כתובת שמתחילה ב-https://',
    'file-type': 'סוג הקובץ לא נתמך. אפשר PDF, Word, PowerPoint, Excel, תמונה או ZIP.',
    'file-size': 'הקובץ גדול מ-20MB. מעלים אותו לדרייב ומדביקים כאן קישור.', 'file-empty': 'הקובץ ריק.',
    'need-file-or-link': 'מצרפים קובץ או מדביקים קישור.', desc: 'כותבים כמה מילים, מצרפים קובץ או מדביקים קישור.'
  };

  function api(a, data) {
    var body = JSON.stringify(Object.assign({ action: a, k: S.k }, data || {}));
    var route = window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API);
    return route.then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    })
      .then(function (r) { return r.json(); })
      .catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; })
      .then(function (r) { return r || { ok: false, error: 'server' }; });
  }
  function errText(r) { return ERR[r && r.error] || ERR.server; }

  /* ===== כניסה ===== */
  function boot() {
    var m = /[#&]k=([\w-]{10,})/.exec(location.hash);
    if (m) {
      S.k = m[1];
      try { localStorage.setItem(KEY, S.k); } catch (e) {}
      history.replaceState(null, '', location.pathname + location.search);
    } else {
      try { S.k = localStorage.getItem(KEY) || ''; } catch (e) { S.k = ''; }
    }
    if (!S.k) return gate();
    load();
  }
  function gate(msg) {
    $('#who').textContent = '';
    APP.innerHTML = '<div class="gate"><div class="gate-head"><img src="logo-minhal.png" alt="משרד העבודה · מינהל הכשרות מקצועיות ופיתוח כוח אדם"><div class="gate-name"><b>הדף שלי</b><small>מפקחים מקצועיים</small></div></div>' +
      '<p>' + esc(msg || 'הדף נפתח מהקישור האישי שנשלח אליך במייל.') + '</p>' +
      '<p class="small">אם הקישור לא עובד, לוחצים למטה על "נתקלתם בבעיה?" ונשלח קישור חדש.</p></div>';
  }
  function load(keepOpen) {
    return api('me').then(function (r) {
      if (!r.ok) {
        if (r.error === 'key') { try { localStorage.removeItem(KEY); } catch (e) {} return gate(ERR.key); }
        APP.innerHTML = '<div class="card"><p>' + esc(errText(r)) + '</p><div class="btns"><button class="btn" id="retry">מנסים שוב</button></div></div>';
        $('#retry').onclick = function () { APP.innerHTML = '<div class="loading">טוען…</div>'; load(); };
        return;
      }
      S.me = r;
      if (!S.code && r.megamot.length) S.code = r.megamot[0].code;
      render(keepOpen);
    });
  }

  /* ===== הדף ===== */
  function render(open) {
    var me = S.me;
    $('#who').textContent = me.name;
    var pend = me.items.filter(function (x) { return x.status === 'ממתין'; }).length;
    APP.innerHTML =
      '<div class="page-head hello"><h1>שלום ' + esc(me.name.split(' ')[0]) + '</h1>' +
      '<p class="meta">כאן מעלים חומרים מהמקצועות שלך: המלצות לקורסים עם תעודה נוספת, המלצות לסיורים מקצועיים, רעיונות לשדרוג המקצוע ומצגות, ובונים מילון מושגים לאנגלית ולמתמטיקה. ' +
      (me.requireApproval ? 'אחרי אישור החומר עולה לאתר המרחב הפדגוגי.' : 'מה שמעלים עולה לאתר המרחב הפדגוגי.') + '</p>' +
      '<p class="meta">אפשר להעלות בכל שלב כל חומר שתרצו, ולחזור לדף הזה בכל פעם.</p>' +
      '<div class="megs">' + me.megamot.map(function (m) { return '<span class="tag violet">' + esc(m.name) + '</span>'; }).join('') + '</div></div>' +
      sec('up', 'up', 'העלאת חומר', 'קובץ, קישור או כמה מילים', '', open === 'up' || !open) +
      sec('milon', 'book', 'מילון מושגים', 'מושגים שהתלמידים ייצאו איתם באנגלית ובמתמטיקה', me.terms.length ? '<span class="tag">' + me.terms.length + '</span>' : '', open === 'milon') +
      sec('mine', 'list', 'מה העליתי', me.items.length ? me.items.length + ' פריטים' + (pend ? ' · ' + pend + ' ממתינים לאישור' : '') : 'עוד לא הועלה חומר', '', open === 'mine');
    $('#sec-up .in').innerHTML = upHtml();
    $('#sec-milon .in').innerHTML = milonHtml();
    $('#sec-mine .in').innerHTML = mineHtml();
    $$('details.sec').forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) $$('details.sec').forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
    bindUp(); bindMilon(); bindMine();
  }
  function sec(id, icon, title, sub, extra, open) {
    return '<details class="sec" id="sec-' + id + '"' + (open ? ' open' : '') + '><summary><span class="ic">' + ic(icon) + '</span>' +
      '<span class="tt"><b>' + title + '</b><small>' + esc(sub) + '</small></span>' + (extra ? '<span class="cnt">' + extra + '</span>' : '') + '</summary><div class="in"></div></details>';
  }
  function chipsMeg(name, all) {
    var ms = S.me.megamot;
    if (ms.length === 1) return '<div class="chips"><label><input type="checkbox" name="' + name + '" value="' + esc(ms[0].code) + '" checked> ' + esc(ms[0].name) + '</label></div>';
    return '<div class="chips">' + (all ? '<label><input type="checkbox" name="' + name + '" value="all"> כל המקצועות שלי</label>' : '') +
      ms.map(function (m) { return '<label><input type="checkbox" name="' + name + '" value="' + esc(m.code) + '"> ' + esc(m.name) + '</label>'; }).join('') + '</div>';
  }
  function chipsGrades(name) {
    return '<div class="chips">' + GRADES.map(function (g) { return '<label><input type="checkbox" name="' + name + '" value="' + g[0] + '"> ' + g[1] + '</label>'; }).join('') +
      '<label><input type="checkbox" name="' + name + '" value="all"> כל השכבות</label></div>';
  }

  /* ===== העלאה ===== */
  function upHtml() {
    return '<form id="upf" novalidate>' +
      '<div class="fld" data-f="kind"><span class="lb">מה מעלים?</span><div class="kinds">' +
      /* תוכנית לימודים ירדה מהטופס (מיטל, 22.12.26). השרת עדיין מכיר את הסוג */
      S.me.kinds.filter(function (k) { return k.id !== 'program'; }).map(function (k) { return '<label><input type="radio" name="kind" value="' + k.id + '">' + ic(k.id) + '<span>' + esc(k.name) + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="fld" data-f="megamot"><span class="lb">לאיזה מקצוע?</span>' + chipsMeg('meg', true) + '</div>' +
      '<div class="fld" data-f="grades"><span class="lb">לאילו שכבות?</span>' + chipsGrades('gr') + '</div>' +
      '<div class="fld" data-f="title"><label class="lb" for="ttl">כותרת</label><input type="text" id="ttl" maxlength="140" placeholder="למשל: קורס הסמכה לרתך בשיתוף מכללה"></div>' +
      '<div class="fld" data-f="desc"><label class="lb" for="dsc">כמה מילים <span class="opt" id="dsc-opt">(לא חובה)</span></label><textarea id="dsc" maxlength="3000" placeholder="מה זה, למי זה מתאים, ומה כדאי לדעת"></textarea></div>' +
      '<div class="fld" data-f="file"><span class="lb">קובץ <span class="opt">(עד 20MB)</span></span>' +
      '<label class="drop" id="drop"><input type="file" id="fl" accept=".' + EXT.join(',.') + '">' + ic('file') + '<span id="fl-t">בוחרים קובץ מהמחשב או מהטלפון</span></label>' +
      '<div class="or">או</div></div>' +
      '<div class="fld" data-f="link"><label class="lb" for="lnk">קישור <span class="opt">(דרייב, יוטיוב, קנבה, אתר)</span></label><input type="url" id="lnk" dir="ltr" maxlength="600" placeholder="https://"></div>' +
      '<div class="prog" id="prog" hidden><i></i></div><div class="prog-t" id="prog-t" hidden></div>' +
      '<div class="btns"><button class="btn" type="submit" id="send">' + ic('up') + 'שליחה</button></div></form>';
  }
  function bindUp() {
    var f = $('#upf');
    $$('input[name=meg][value=all]', f).forEach(function (a) {
      a.addEventListener('change', function () { $$('input[name=meg]', f).forEach(function (x) { if (x !== a) x.checked = false; }); });
    });
    $$('input[name=meg]:not([value=all])', f).forEach(function (x) { x.addEventListener('change', function () { var a = $('input[name=meg][value=all]', f); if (a && x.checked) a.checked = false; }); });
    $$('input[name=gr]', f).forEach(function (x) {
      x.addEventListener('change', function () {
        if (!x.checked) return;
        if (x.value === 'all') $$('input[name=gr]', f).forEach(function (y) { if (y !== x) y.checked = false; });
        else $('input[name=gr][value=all]', f).checked = false;
      });
    });
    $$('input[name=kind]', f).forEach(function (x) {
      x.addEventListener('change', function () { $('#dsc-opt').textContent = TEXT_ONLY[x.value] ? '(או קובץ/קישור)' : '(לא חובה)'; clearErr('kind'); });
    });
    $('#fl').addEventListener('change', function () {
      var file = this.files && this.files[0];
      S.file = null; $('#drop').classList.remove('has'); $('#fl-t').textContent = 'בוחרים קובץ מהמחשב או מהטלפון';
      clearErr('file');
      if (!file) return;
      var ext = file.name.split('.').pop().toLowerCase();
      if (EXT.indexOf(ext) < 0) return showErr('file', FIELD['file-type']);
      if (file.size > MAX_FILE) return showErr('file', FIELD['file-size']);
      if (!file.size) return showErr('file', FIELD['file-empty']);
      S.file = file; $('#drop').classList.add('has');
      $('#fl-t').innerHTML = '<span class="fn">' + esc(file.name) + '</span> · ' + mb(file.size);
    });
    f.addEventListener('submit', function (e) { e.preventDefault(); if (!S.busy) send(); });
  }
  function checked(name) { return $$('#upf input[name=' + name + ']:checked').map(function (x) { return x.value; }); }
  function clearErr(k) { var el = $('#upf .fld[data-f="' + k + '"]'); if (!el) return; el.classList.remove('err'); var m = $('.msg', el); if (m) m.remove(); }
  function showErr(k, text) {
    var el = $('#upf .fld[data-f="' + (k.indexOf('file-') === 0 ? 'file' : k === 'need-file-or-link' ? 'file' : k) + '"]');
    if (!el) { toast(text); return; }
    el.classList.add('err');
    var m = $('.msg', el) || el.appendChild(document.createElement('div'));
    m.className = 'msg'; m.textContent = text;
  }
  function send() {
    $$('#upf .fld.err').forEach(function (el) { el.classList.remove('err'); var m = $('.msg', el); if (m) m.remove(); });
    var fl = S.file;
    var data = { kind: (checked('kind')[0] || ''), megamot: checked('meg'), grades: checked('gr'),
      title: $('#ttl').value, desc: $('#dsc').value, link: $('#lnk').value,
      file: fl ? { name: fl.name, size: fl.size, type: fl.type } : null };
    var local = [];
    if (!data.kind) local.push('kind');
    if (!data.megamot.length) local.push('megamot');
    if (!data.grades.length) local.push('grades');
    if (data.title.trim().length < 2) local.push('title');
    if (data.link.trim() && !/^https?:\/\/\S+\.\S+/i.test(data.link.trim())) local.push('link');
    if (data.kind && !fl && !data.link.trim()) {
      if (!TEXT_ONLY[data.kind]) local.push('need-file-or-link');
      else if (!data.desc.trim()) local.push('desc');
    }
    if (local.length) { local.forEach(function (k) { showErr(k, FIELD[k]); }); scrollErr(); return; }
    busy(true, fl ? 'מתחילים…' : 'שולחים…');
    api('start', { f: data }).then(function (r) {
      if (!r.ok) {
        busy(false);
        if (r.error === 'fields') { (r.fields || []).forEach(function (k) { showErr(k, FIELD[k] || ERR.server); }); scrollErr(); return; }
        return toast(errText(r));
      }
      if (!fl) return finished(r.status);
      upload(fl, r.id, r.chunks, r.chunkSize);
    });
  }
  function scrollErr() { var el = $('#upf .fld.err'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function busy(on, t) {
    S.busy = on; $('#send').disabled = on;
    $('#prog').hidden = !on || !S.file; $('#prog-t').hidden = !on;
    if (t) $('#prog-t').textContent = t;
  }
  function progress(done, total) {
    var p = Math.round(done / total * 100);
    $('#prog i').style.width = p + '%';
    $('#prog-t').textContent = 'מעלים… ' + p + '%';
  }
  function b64(buf) {
    var bytes = new Uint8Array(buf), s = '', step = 0x8000;
    for (var i = 0; i < bytes.length; i += step) s += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    return btoa(s);
  }
  function upload(file, id, n, size) {
    var i = 0, tries = 0, parts = [];
    progress(0, n + 1);
    function next() {
      if (i >= n) return finish();
      var blob = file.slice(i * size, Math.min(file.size, (i + 1) * size));
      blob.arrayBuffer().then(function (buf) {
        return api('chunk', { id: id, i: i, data: b64(buf) });
      }).then(function (r) {
        if (r.ok) { parts[i] = r.f || ''; i++; tries = 0; progress(i, n + 1); return next(); }
        if (++tries <= 3) return setTimeout(next, 1500 * tries);
        busy(false); toast(errText(r));
      });
    }
    function finish() {
      $('#prog-t').textContent = 'שומרים את הקובץ…';
      api('done', { id: id, parts: parts }).then(function (r) {
        if (r.ok) { progress(1, 1); return finished(r.status); }
        if (r.error === 'missing' && r.i >= 0 && tries < 3) { tries++; i = r.i; return next(); }   // חתיכה שלא נמצאה — שולחים שוב מאותה נקודה
        if (++tries <= 3 && (r.error === 'network' || r.error === 'busy')) return setTimeout(finish, 2500);
        busy(false); toast(errText(r));
      });
    }
    next();
  }
  function finished(status) {
    S.busy = false; S.file = null;
    toast(status === 'באתר' ? 'נשלח ועלה לאתר. תודה!' : 'נשלח. תודה!');
    load('mine');
  }

  /* ===== מה העליתי ===== */
  function stTag(s) {
    var c = { 'ממתין': 'amber', 'באתר': 'green', 'לא פורסם': 'red', 'הוסר': 'grey' }[s] || 'grey';
    var t = { 'ממתין': 'ממתין לאישור' }[s] || s;
    return '<span class="tag ' + c + '">' + esc(t) + '</span>';
  }
  function mineHtml() {
    var it = S.me.items;
    if (!it.length) return '<p class="empty">עוד לא העלית חומר. פותחים את "העלאת חומר" למעלה.</p>';
    return '<ul class="mine">' + it.map(function (x) {
      return '<li><span class="t">' + esc(x.title) + '</span>' + stTag(x.status) +
        '<span class="m">' + esc(x.kindName) + ' · ' + esc(x.megamot.join(', ')) + ' · ' + esc(x.grades) + ' · ' + heDate(x.createdAt) + '</span>' +
        (x.note ? '<span class="note">' + esc(x.note) + '</span>' : '') +
        '<span class="a">' +
        (x.file ? '<a href="' + esc(x.file.url) + '" target="_blank" rel="noopener">' + ic('file') + esc(x.file.name) + '</a>' : '') +
        (x.link ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + ic('link') + 'הקישור</a>' : '') +
        '<button type="button" class="link" data-del="' + esc(x.id) + '">' + (x.status === 'באתר' ? 'הורדה מהאתר ומחיקה' : 'מחיקה') + '</button></span></li>';
    }).join('') + '</ul>';
  }
  function bindMine() {
    $$('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('למחוק את הפריט?')) return;
        b.disabled = true;
        api('delItem', { id: b.getAttribute('data-del') }).then(function (r) {
          if (!r.ok) { b.disabled = false; return toast(errText(r)); }
          toast('נמחק.'); load('mine');
        });
      });
    });
  }

  /* ===== מילון ===== */
  function milonHtml() {
    var ms = S.me.megamot;
    var sel = ms.length > 1 ? '<div class="fld"><label class="lb" for="mcode">מקצוע</label><select id="mcode">' +
      ms.map(function (m) { return '<option value="' + esc(m.code) + '"' + (m.code === S.code ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select></div>' : '';
    var list = S.me.terms.filter(function (t) { return t.code === S.code && t.subject === S.subj; });
    var en = S.subj === 'en';
    return '<p class="muted small" style="margin:10px 0 0">מילים ומושגים שהיית רוצה שהתלמידים ייצאו איתם' + (en ? ' באנגלית' : ' במתמטיקה') + ', מתוך המקצוע.</p>' + sel +
      '<div class="tabs" role="group" aria-label="מקצוע"><button type="button" data-subj="en" aria-pressed="' + en + '">אנגלית</button><button type="button" data-subj="math" aria-pressed="' + !en + '">מתמטיקה</button></div>' +
      '<table class="terms"><thead><tr><th>' + (en ? 'המילה באנגלית' : 'המושג') + '</th><th>' + (en ? 'תרגום / הסבר' : 'איך משתמשים בו במקצוע') + '</th><th>שכבה</th><th></th></tr></thead><tbody>' +
      list.map(function (t) {
        return '<tr><td class="term"' + (en ? ' dir="ltr"' : '') + '>' + esc(t.term) + '</td><td>' + esc(t.explain) + '</td><td class="g">' + stTag(t.status) + '</td>' +
          '<td class="x"><button type="button" class="icon-btn sm" data-dt="' + esc(t.id) + '" aria-label="מחיקת ' + esc(t.term) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') +
      '</tbody><tbody id="newrows"></tbody></table>' +
      '<div class="btns"><button type="button" class="btn ghost sm" id="addrow">' + ic('plus') + 'עוד שורה</button><button type="button" class="btn" id="saveterms">' + ic('save') + 'שמירת המושגים</button></div>' +
      '<div class="bot"><h3>' + ic('spark') + 'רוצים הצעות?</h3>' +
      '<p class="small muted" style="margin:4px 0 0">העוזר מציע מושגים למקצוע, ומוסיפים בלחיצה את מה שמתאים.</p>' +
      '<div class="fld" style="margin-top:8px"><span class="lb" style="font-size:.9rem">לאילו שכבות?</span>' + chipsGrades('bgr') + '</div>' +
      '<div id="botout"></div>' +
      '<div class="btns"><button type="button" class="btn ghost" id="botgo">' + ic('spark') + (S.hist.length ? 'הצעות חדשות' : 'הצעות למושגים') + '</button></div></div>';
  }
  function termRow() {
    var en = S.subj === 'en';
    var tr = document.createElement('tr');
    tr.innerHTML = '<td><input type="text" class="nt" maxlength="80"' + (en ? ' dir="ltr" placeholder="English word"' : ' placeholder="המושג"') + ' aria-label="מושג"></td>' +
      '<td><input type="text" class="ne" maxlength="300" placeholder="' + (en ? 'תרגום / הסבר' : 'איך משתמשים בו במקצוע') + '" aria-label="הסבר"></td>' +
      '<td class="g"><select class="ng" aria-label="שכבה"><option value="all">כל השכבות</option>' + GRADES.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('') + '</select></td>' +
      '<td class="x"><button type="button" class="icon-btn sm" aria-label="הסרת השורה">' + ic('trash') + '</button></td>';
    $('.icon-btn', tr).onclick = function () { tr.remove(); };
    $('#newrows').appendChild(tr);
    return tr;
  }
  function bindMilon() {
    var nr = $('#newrows');
    for (var i = 0; i < 2; i++) termRow();
    $('#addrow').onclick = function () { $('.nt', termRow()).focus(); };
    $$('[data-subj]').forEach(function (b) { b.onclick = function () { S.subj = b.getAttribute('data-subj'); S.hist = []; S.sugg = null; rerenderMilon(); }; });
    var mc = $('#mcode'); if (mc) mc.onchange = function () { S.code = mc.value; S.hist = []; S.sugg = null; rerenderMilon(); };
    $('#saveterms').onclick = function () {
      var rows = $$('tr', nr).map(function (tr) { return { code: S.code, subject: S.subj, term: $('.nt', tr).value.trim(), explain: $('.ne', tr).value.trim(), grade: $('.ng', tr).value }; })
        .filter(function (t) { return t.term || t.explain; });
      var noTerm = rows.filter(function (t) { return !t.term; });
      if (noTerm.length) return toast('בכל שורה כותבים את המושג עצמו.');
      if (!rows.length) return toast('כותבים מושג אחד לפחות.');
      saveTerms(rows, $('#saveterms'));
    };
    $$('[data-dt]').forEach(function (b) {
      b.onclick = function () {
        b.disabled = true;
        api('delTerm', { id: b.getAttribute('data-dt') }).then(function (r) {
          if (!r.ok) { b.disabled = false; return toast(errText(r)); }
          S.me.terms = S.me.terms.filter(function (t) { return t.id !== b.getAttribute('data-dt'); });
          rerenderMilon();
        });
      };
    });
    $$('#sec-milon input[name=bgr]').forEach(function (x) {
      x.addEventListener('change', function () {
        if (!x.checked) return;
        if (x.value === 'all') $$('#sec-milon input[name=bgr]').forEach(function (y) { if (y !== x) y.checked = false; });
        else $('#sec-milon input[name=bgr][value=all]').checked = false;
      });
    });
    $('#botgo').onclick = function () { S.hist = []; askBot(); };
    if (S.sugg) drawSugg();
  }
  function rerenderMilon() { $('#sec-milon .in').innerHTML = milonHtml(); bindMilon(); var c = $('#sec-milon .cnt'); if (c) c.innerHTML = '<span class="tag">' + S.me.terms.length + '</span>'; }
  function saveTerms(rows, btn, after) {
    if (btn) btn.disabled = true;
    return api('addTerms', { terms: rows }).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok) return toast(errText(r));
      toast(r.added ? 'נשמרו ' + r.added + ' מושגים' + (r.dup ? ' (' + r.dup + ' כבר היו במילון)' : '') + '.' : 'המושגים כבר במילון.');
      return api('me').then(function (m) { if (m.ok) { S.me = m; } if (after) after(); else rerenderMilon(); });
    });
  }
  function askBot(text) {
    var grades = $$('#sec-milon input[name=bgr]:checked').map(function (x) { return x.value; });
    if (text) S.hist.push({ role: 'user', text: text });
    var out = $('#botout');
    out.innerHTML = '<p class="muted">חושב…</p>';
    $('#botgo').disabled = true;
    api('ask', { code: S.code, subject: S.subj, grades: grades.length ? grades : 'all', history: S.hist }).then(function (r) {
      $('#botgo').disabled = false;
      if (!r.ok) { out.innerHTML = '<p class="muted">' + esc(errText(r)) + '</p>'; return; }
      var rep = r.reply || {};
      S.hist.push({ role: 'assistant', text: JSON.stringify(rep).slice(0, 2900) });
      S.sugg = rep; drawSugg();
    });
  }
  function drawSugg() {
    var rep = S.sugg, en = S.subj === 'en', out = $('#botout');
    var have = {}; S.me.terms.forEach(function (t) { if (t.code === S.code && t.subject === S.subj) have[t.term.toLowerCase()] = 1; });
    var gl = { 'ט': 'ט׳', 'י': 'י׳', 'יא': 'י״א', 'יב': 'י״ב', all: 'כל השכבות' };
    out.innerHTML = (rep.intro ? '<p class="intro">' + esc(rep.intro) + '</p>' : '') +
      '<ul class="sugg">' + (rep.terms || []).map(function (t, i) {
        var done = have[String(t.term).toLowerCase()];
        return '<li' + (done ? ' class="added"' : '') + '><b' + (en ? ' dir="ltr"' : '') + '>' + esc(t.term) + '</b><small>' + esc(t.explain) + ' · ' + esc(gl[t.grade] || '') + '</small>' +
          '<button type="button" class="btn ghost sm" data-add="' + i + '"' + (done ? ' disabled' : '') + '>' + (done ? 'במילון' : ic('plus') + 'הוספה') + '</button></li>';
      }).join('') + '</ul>' +
      ((rep.terms || []).length > 1 ? '<div class="btns"><button type="button" class="btn sm" id="addall">' + ic('plus') + 'הוספת כולם</button></div>' : '') +
      ((rep.next || []).length ? '<div class="next">' + rep.next.map(function (q) { return '<button type="button" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '') +
      '<form class="ask" id="askf"><input type="text" id="askq" maxlength="600" placeholder="לבקש משהו אחר, למשל: מושגים של בטיחות"><button class="btn ghost" type="submit">שליחה</button></form>';
    function pick(list) {
      return list.map(function (t) { return { code: S.code, subject: S.subj, term: t.term, explain: t.explain, grade: t.grade }; });
    }
    $$('[data-add]', out).forEach(function (b) {
      b.onclick = function () { saveTerms(pick([rep.terms[Number(b.getAttribute('data-add'))]]), b, rerenderMilon); };
    });
    var all = $('#addall', out);
    if (all) all.onclick = function () {
      var list = (rep.terms || []).filter(function (t) { return !have[String(t.term).toLowerCase()]; });
      if (!list.length) return toast('כל ההצעות כבר במילון.');
      saveTerms(pick(list), all, rerenderMilon);
    };
    $$('[data-q]', out).forEach(function (b) { b.onclick = function () { askBot(b.getAttribute('data-q')); }; });
    $('#askf', out).onsubmit = function (e) { e.preventDefault(); var q = $('#askq').value.trim(); if (q) askBot(q); };
  }

  boot();
})();
