/* משימות דוח המבקר (28.12.26). עותק נפרד של תוכנית העבודה 2027, רק עם 65 ההמלצות של הדוח הסופי.
   מסכים: בית (מד התקדמות מול 40 הימים, ומד לכל אחראי) · לוח המשימות · מיילים לאחראים · פרק · משימה · בעל/ת תפקיד · ניהול.
   אין כאן שמות, מיילים או תוכן: הכול מגיע מהשרת לפי המפתח. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbyv5SvKCuJWhwhTRjuiXA7idZIc0UOcCdaDmYCfvpj-fWGewyBbZvAeNvtGuLT06Rje/exec';
  var KEY = 'mesimot_mevaker_k';
  var APP = document.getElementById('app');
  var SIDE = document.getElementById('side');
  var S = { k: '', me: null, year: '', title: '', org: '', people: [], topics: [], ms: [], dirty: {}, ctx: [], back: '#/', f: { t: '', p: '', st: '', audit: false, q: '' }, animT: '' };
  var STATUSES = ['לא התחיל', 'בתהליך', 'בוצע', 'נדחה'];
  var ST_CLASS = { 'לא התחיל': 'st-none', 'בתהליך': 'st-run', 'בוצע': 'st-done', 'נדחה': 'st-off' };
  var ONGOING = 'שוטף', AUDIT = 'מבקר';
  var SHOW_AUDIT = true;
  var MONTHS = ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יונ', 'יול', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'];
  /* צבע לכל תחום, לפי הסדר שלו (אותו צבע אצל כולם). כולם כהים מספיק לטקסט לבן */
  var PAL = [
    ['#1D6670', '#DDEEF0'], ['#A8461F', '#F6E3D9'], ['#574A94', '#E7E4F3'], ['#47702A', '#E4EEDA'], ['#973062', '#F4E0EA'],
    ['#2C5799', '#E0E8F5'], ['#7D5F0E', '#F2EAD3'], ['#0E6E52', '#DAEFE7'], ['#8E3434', '#F5E0E0'], ['#3F5868', '#E3E9ED']
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4000); }
  function isMonth(s) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(s || ''); }
  function heMonth(s) { return isMonth(s) ? Number(s.slice(5, 7)) + '/' + s.slice(0, 4) : (s || ''); }
  function thisMonth() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function heDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Number(m[3]) + '.' + Number(m[2]) + '.' + m[1].slice(2) : ''; }
  /* גאנט: אבן דרך עם מועד מדויק. "10.9.27" או "1.9–31.10.27" */
  function isDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); }
  function hasDate(m) { return isDay(m.date); }
  function dShort(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Number(m[3]) + '.' + Number(m[2]) : ''; }
  function whenDate(m) { return isDay(m.end) && m.end !== m.date ? (m.end.slice(0, 4) === m.date.slice(0, 4) ? dShort(m.date) : heDate(m.date)) + '–' + heDate(m.end) : heDate(m.date); }
  function ckCount(m) { var c = m.check || []; return c.length ? c.filter(function (x) { return x.d; }).length + '/' + c.length : ''; }
  /* לו"ז בכתיבה של התוכנית המקורית: 1-3/2027, 3/2027, שוטף */
  function when(m) {
    if (hasDate(m)) return whenDate(m);
    if (m.to === ONGOING) return ONGOING;
    if (!isMonth(m.to)) return '';
    if (isMonth(m.from) && m.from !== m.to) {
      if (m.from.slice(0, 4) === m.to.slice(0, 4)) return Number(m.from.slice(5, 7)) + '-' + heMonth(m.to);
      return heMonth(m.from) + '-' + heMonth(m.to);
    }
    return heMonth(m.to);
  }
  var IC = {
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    alert: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17h.01"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    save: '<path d="M5 12l4.5 4.5L19 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    slides: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3M8 20h8M7 9h6M7 12h10"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
    board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    next: '<path d="M15 6l-6 6 6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.3-5.5 6.500-5.500s5.500 2 6.500 5.500"/><path d="M15.500 5a3.500 3.500 0 0 1 0 6.500M18 14.800c1.800.8 3 2.500 3.500 5.200"/>',
    gantt: '<path d="M4 4v16h16"/><path d="M14 8h4M9 12h7M7 16h5"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  var ERR = {
    network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', server: 'משהו השתבש בשרת. מנסים שוב בעוד רגע.',
    busy: 'השרת עסוק. מנסים שוב בעוד רגע.', forbidden: 'השורה הזו לא באחריותך.', notfound: 'השורה לא נמצאה. מרעננים את הדף.',
    baddate: 'התאריך לא תקין.', order: 'סדר התאריכים לא תקין: ההתחלה מאוחרת מהסיום, או שההכנה מתחילה אחרי המועד.',
    nodate: 'כשיש זמן הכנה או תאריך סיום, ממלאים גם מועד.', empty: 'ממלאים לפחות משימה או אבן דרך.',
    filetype: 'אפשר להעלות PDF, Word, Excel, מצגת, טקסט או תמונה.', filesize: 'הקובץ ריק או גדול מ-10MB.', files: 'אפשר עד 5 קבצים לכל פעולה.', filepart: 'ההעלאה נקטעה. בוחרים את הקובץ שוב.', fileread: 'לא הצלחנו לקרוא את הקובץ.', nofile: 'הקובץ לא נמצא. מרעננים את הדף.',
    emptyback: 'כותבים לאחראי מה חסר.', undone: 'הסימון כבר בוטל או הוחזר.',
    noname: 'חסר שם לתחום.', emptyask: 'כותבים מה הבקשה.', askopen: 'יש כבר בקשה שמחכה לתשובה.', answered: 'הבקשה כבר נענתה או בוטלה.', badlink: 'הקישור למסמך צריך להתחיל ב-https://', emptysub: 'כותבים מה צריך לעשות.', full: 'הגעתם למספר המרבי של תת-משימות במשימה אחת.', bad: 'הבקשה לא תקינה. מרעננים את הדף ומנסים שוב.'
  };

  function api(a, data) {
    var body = JSON.stringify(Object.assign({ a: a, k: S.k }, data || {}));
    var route = window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API);
    return route.then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    })
      .then(function (r) { return r.json(); })
      .catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; })
      .then(function (r) { return r || { ok: false, error: 'server' }; });
  }

  /* ===== כניסה ===== */
  function boot() {
    var mv = /(?:^|[#&])mv=([^&]+)/.exec(location.hash);
    if (mv) { try { localStorage.setItem('mesimot_mevaker_mv', decodeURIComponent(mv[1])); } catch (e) {} history.replaceState(null, '', location.pathname + '#/'); }
    var m = /(?:^|[#&])k=([^&]+)/.exec(location.hash);
    if (m && m[1].length >= 16) {
      S.k = decodeURIComponent(m[1]);
      try { localStorage.setItem(KEY, S.k); } catch (e) {}
      var go = /[#&]m=([\w-]+)/.exec(location.hash);
      history.replaceState(null, '', location.pathname + location.search + '#/' + (go ? 'm/' + go[1] : ''));
    } else {
      try { S.k = localStorage.getItem(KEY) || ''; } catch (e) { S.k = ''; }
    }
    if (!S.k) return gate();
    load();
  }
  function gate(msg) {
    $('#out').hidden = true; $('#who').textContent = ''; SIDE.hidden = true; $('#menuBtn').hidden = true;
    document.body.classList.add('at-login');
    APP.innerHTML = '<div class="gate"><div class="gate-head"><img src="logo-minhal.png" alt="משרד העבודה · מינהל הכשרות מקצועיות ופיתוח כוח אדם"><div class="gate-name"><b>משימות דוח המבקר</b></div></div>' +
      (msg ? '<p class="msg err">' + esc(msg) + '</p>' : '') +
      '<p>הכניסה היא בקישור האישי שנשלח אליך במייל. פותחים את המייל ולוחצים על "למשימות שלי".</p>' +
      '<p>לא קיבלת קישור? לוחצים על "נתקלתם בבעיה?" למטה.</p></div>';
  }
  function load() {
    APP.innerHTML = '<div class="loading">טוען…</div>';
    api('me').then(function (r) {
      if (!r.ok) {
        if (r.error === 'nokey') { try { localStorage.removeItem(KEY); } catch (e) {} S.k = ''; return gate('הקישור הזה לא פעיל. משתמשים בקישור מהמייל האחרון.'); }
        APP.innerHTML = '<p class="msg err">' + esc(ERR[r.error] || ERR.server) + '</p><div class="btns"><button class="btn" id="retry">ניסיון נוסף</button></div>';
        $('#retry').onclick = load; return;
      }
      take(r);
      document.body.classList.remove('at-login');
      render(); moveIn();
    });
  }
  function moveIn() {
    var list; try { list = JSON.parse(localStorage.getItem('mesimot_mevaker_mv') || '[]'); } catch (e) { list = []; }
    if (!list.length || !S.me.admin) return;
    if (!confirm('להעביר לכאן ' + list.length + ' עדכונים מהקובץ שבמחשב?')) { localStorage.removeItem('mesimot_mevaker_mv'); return; }
    var bad = 0;
    list.reduce(function (p, x) { return p.then(function () { var m = byRec(x.rec); if (!m) { bad++; return; } var d = Object.assign({}, x, { id: m.id }); delete d.rec; return api('ms', d).then(function (r) { if (r.ok) take(r); else bad++; }); }); }, Promise.resolve())
      .then(function () { if (!bad) localStorage.removeItem('mesimot_mevaker_mv'); render(); toast(bad ? bad + ' עדכונים לא עברו. מרעננים את הדף ומנסים שוב.' : 'כל העדכונים עברו ונשמרו'); });
  }
  function take(r) {
    S.me = r.me; S.year = r.year; S.title = r.title || ('תוכנית עבודה ' + r.year); S.org = r.org; S.subs = r.subs || {}; S.have = r.have || []; S.remind = r.remind; S.usName = r.usName || ''; S.start = r.start; S.deadline = r.deadline;
    S.people = r.people || []; S.topics = r.topics || []; S.ms = (r.ms || []).filter(function (m) { return SHOW_AUDIT || !isAudit(m); }).map(function (m) { m.co = m.co || []; m.check = m.check || []; m.asks = m.asks || []; m.rv = m.rv || {}; return m; });
  }
  $('#out').onclick = function () { if (!leaveOk()) return; try { localStorage.removeItem(KEY); } catch (e) {} S.k = ''; S.me = null; S.dirty = {}; gate(); };
  window.addEventListener('beforeunload', function (e) { if (Object.keys(S.dirty).length || S.pend) { e.preventDefault(); e.returnValue = ''; } });

  /* ===== ניתוב ===== */
  var lastHash = location.hash;
  function leaveOk() {
    if (!Object.keys(S.dirty).length) return true;
    if (!confirm('יש שינויים שלא נשמרו. לצאת בלי לשמור?')) return false;
    S.dirty = {}; S.draft = {}; return true;
  }
  window.addEventListener('hashchange', function () {
    if (!S.me) return;
    if (/[#&]k=/.test(location.hash)) { boot(); return; }
    if (!leaveOk()) { history.replaceState(null, '', lastHash || '#/'); return; }
    closeMenu(); S.open = ''; S.sub = null;
    render(true);
  });
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), q = '';
    var qi = h.indexOf('?'); if (qi > -1) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var p = h.split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var qs = {}; q.split('&').forEach(function (kv) { if (!kv) return; var a = kv.split('='); qs[a[0]] = decodeURIComponent(a[1] || ''); });
    return { name: p[0] || '', id: p[1] || '', q: qs };
  }

  /* ===== עזרים לנתונים ===== */
  function person(role) { for (var i = 0; i < S.people.length; i++) if (S.people[i].role === role) return S.people[i]; return null; }
  function personName(role) { var p = person(role); return p ? (p.name || role) : (role || ''); }
  function topicById(id) { for (var i = 0; i < S.topics.length; i++) if (S.topics[i].id === id) return S.topics[i]; return null; }
  function msById(id) { for (var i = 0; i < S.ms.length; i++) if (S.ms[i].id === id) return S.ms[i]; return null; }
  function msOf(tid) { return S.ms.filter(function (m) { return m.topic === tid; }); }
  function ttl(m) { return isAudit(m) ? m.task : (m.step || m.task); }
  function isAudit(m) { return m.src === AUDIT; }
  function owners(m) { return (m.owner ? [m.owner] : []).concat(m.co || []); }
  function ownersText(m) { var o = owners(m); return o.length ? o.map(personName).join(', ') : ''; }
  function isSub(m, role) { return m.check.some(function (c) { return c.o === role; }); }
  function subDays(m) { return m.check.filter(function (c) { return !c.d && c.u; }).map(function (c) { return c.u; }).sort(); }
  function part(m, role) {
    if (owners(m).indexOf(role) > -1) return m;
    var ck = m.check.filter(function (c) { return c.o === role; }), n = ck.filter(function (c) { return c.d; }).length;
    var dates = ck.filter(function (c) { return !c.d; }).map(function (c) { return c.u || m.date; }).filter(Boolean).sort(), last = ck.map(function (c) { return c.u || m.date; }).sort().pop() || '';
    return Object.assign({}, m, { part: 1, check: ck, date: dates[0] || last, end: '', partners: '', status: m.status === 'נדחה' || m.status === 'בוצע' ? m.status : n === ck.length ? 'בוצע' : n ? 'בתהליך' : 'לא התחיל' });
  }
  function partsOf(role) { return S.ms.filter(function (m) { return owners(m).indexOf(role) > -1 || isSub(m, role); }).map(function (m) { return part(m, role); }); }
  function isMine(m) { return owners(m).indexOf(S.me.role) > -1; }
  function leads(t) { return !!S.me.role && t.owner === S.me.role; }
  function canEditTopic(t) { return S.me.admin || leads(t); }
  function canEditMs(t, m) { return S.me.admin || (t && leads(t)) || isMine(m); }
  /* מולא: בהמלצת מבקר — אחראי, לו"ז ותוכנית. במשימה רגילה — לו"ז ותוצר */
  function msFilled(m) { return isAudit(m) ? !!(owners(m).length && m.to && m.check.length) : !!((m.task || m.step) && m.to && m.kpi); }
  function topicFilled(t) { return !!(t.goal && msOf(t.id).length); }
  function active(m) { return m.status !== 'נדחה'; }
  /* איפה המשימה בזמן: באיחור / החודש / בהמשך / שוטף / בלי לו"ז / בוצע / נדחה */
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function lastDay(m) { return m.end || m.date; }
  function bucket(m) {
    if (m.status === 'בוצע') return 'done';
    if (m.status === 'נדחה') return 'off';
    if (m.to === ONGOING) return 'ongoing';
    if (!hasDate(m)) return isMonth(m.to) ? (m.to < thisMonth() ? 'late' : 'later') : 'nodate';
    var n = days(today(), [lastDay(m)].concat(subDays(m)).sort()[0]);
    return n < 0 ? 'late' : n <= 7 ? 'now' : n <= 21 ? 'soon' : 'later';
  }
  var BUCKETS = [['late', 'באיחור'], ['now', 'בשבוע הקרוב'], ['soon', 'בעוד 8 עד 21 ימים'], ['later', 'בהמשך'], ['ongoing', 'שוטף'], ['nodate', 'עוד בלי מועד'], ['done', 'בוצע'], ['off', 'נדחה']];
  /* מד התקדמות: משימות שבוצעו (מלא), בתהליך (בהיר), וקו שמראה כמה היו צריכות להסתיים עד היום לפי המועדים */
  function prog(list) {
    var act = list.filter(active), t = act.length, o = { t: t, done: 0, run: 0, exp: 0, st: 0, sd: 0 };
    act.forEach(function (m) {
      var dn = m.status === 'בוצע';
      if (dn) o.done++; else if (m.status === 'בתהליך' || m.check.some(function (c) { return c.d; })) o.run++;
      if (hasDate(m) && lastDay(m) < today()) o.exp++;
      o.st += m.check.length; o.sd += dn ? m.check.length : m.check.filter(function (c) { return c.d; }).length;
    });
    o.pct = t ? Math.round(o.done / t * 100) : 0;
    return o;
  }
  function meter(o, cls) {
    var w = function (n) { return (o.t ? n / o.t * 100 : 0).toFixed(1) + '%'; };
    return '<span class="mt-bar ' + (cls || '') + '" role="img" aria-label="' + o.done + ' בוצעו ו-' + o.run + ' בתהליך, מתוך ' + o.t + '"><i class="d" style="width:' + w(o.done) + '"></i><i class="r" style="width:' + w(o.run) + '"></i>' +
      (o.exp ? '<em style="inset-inline-start:' + w(o.exp) + '"></em>' : '') + '</span>';
  }
  function daysCard(o) {
    var total = days(S.start, S.deadline), left = days(today(), S.deadline), day = Math.max(0, Math.min(total, total - left)), gap = o.exp - o.done;
    return '<section class="pg-card"><div class="pg-top"><div><b class="pg-n">' + o.pct + '%</b><span>' + o.done + ' מתוך ' + o.t + ' משימות בוצעו' + (o.run ? ' · ' + o.run + ' בתהליך' : '') + '</span></div>' +
      '<div class="pg-left"><b class="pg-n">' + Math.max(0, left) + '</b><span>ימים נשארו, עד ' + heDate(S.deadline) + '</span></div></div>' +
      meter(o, 'big') +
      '<div class="pg-time"><span>עברו ' + day + ' מתוך ' + total + ' ימים</span><span class="mt-bar thin" aria-hidden="true"><i class="t" style="width:' + (day / total * 100).toFixed(1) + '%"></i></span></div>' +
      '<p class="pg-foot">' + o.sd + ' מתוך ' + o.st + ' פעולות סומנו. ' + (gap > 0 ? '<b class="warn">לפי המועדים, ' + (gap === 1 ? 'משימה אחת הייתה צריכה' : gap + ' משימות נוספות היו צריכות') + ' כבר להסתיים.</b>' : 'אין פיגור מול המועדים.') + '</p></section>';
  }
  function color(t) {
    var n = parseInt(t && t.ord, 10);
    var i = isNaN(n) ? Math.max(0, S.topics.indexOf(t)) : n - 1;
    return PAL[((i % PAL.length) + PAL.length) % PAL.length];
  }
  function tStyle(t) { var c = color(t); return '--tc:' + c[0] + ';--ts:' + c[1]; }
  function sevShort(s) { return /דחוף/.test(s) ? 'דחוף ביותר' : /מיידי/.test(s) ? 'מיידי' : /פחות/.test(s) ? 'פחות מהותי' : s ? 'ליישום' : ''; }
  function sevCls(s) { return /דחוף/.test(s) ? 'sev1' : /מיידי/.test(s) ? 'sev2' : /פחות/.test(s) ? 'sev4' : 'sev3'; }
  function progress(list) {
    var act = list.filter(active), done = act.filter(function (m) { return m.status === 'בוצע'; }).length;
    return { done: done, total: act.length, pct: act.length ? Math.round(done * 100 / act.length) : 0 };
  }
  /* משימות בתוך תחום, לפי סדר ההופעה הראשונה */
  function tasksOf(list) {
    var order = [], by = {};
    list.forEach(function (m) { var k = m.task || '—'; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(m); });
    return order.map(function (k) { return { task: k, rows: by[k] }; });
  }
  function auditTag(m) { return isAudit(m) ? '<span class="tag audit">המלצה ' + esc(m.rec) + '</span>' : ''; }

  /* מצב כטקסט עם סימן (אותם סימנים כמו במקרא של ציר השנה), לא כגלולה */
  function stTxt(m) {
    if (!msFilled(m) && m.status === 'לא התחיל') return '<span class="st st-miss"><i aria-hidden="true"></i>טרם מולא</span>';
    return '<span class="st ' + (ST_CLASS[m.status] || 'st-none') + '"><i aria-hidden="true"></i>' + esc(m.status) + '</span>' + (bucket(m) === 'late' ? '<span class="st late">באיחור</span>' : '');
  }

  /* ===== שורת משימה (בכל הרשימות): בכותרת המשימה, מי אחראי ועד מתי. לחיצה פותחת את הפעולות לסימון ===== */
  function mark(m) { return bucket(m) === 'late' ? '<span class="st late"><i aria-hidden="true"></i>' + (hasDate(m) && lastDay(m) >= today() ? 'תת-משימה באיחור' : 'באיחור') + '</span>' : '<span class="st ' + (ST_CLASS[m.status] || 'st-none') + '"><i aria-hidden="true"></i>' + esc(m.status) + '</span>'; }
  /* בשורה בלוח: מי עוד אחראי על תת-משימה פתוחה, מלבד אחראי המשימה */
  function subWho(m) {
    var o = owners(m), r = m.check.filter(function (c) { return c.o && !c.d && o.indexOf(c.o) < 0; }).map(function (c) { return c.o; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    return r.length ? '<small class="tk-sub">תת-משימה: ' + r.map(function (x) { return x === S.me.role ? '<b>באחריותך</b>' : esc(personName(x)); }).join(', ') + '</small>' : '';
  }
  function msRow(m, opt) {
    opt = opt || {};
    var t = topicById(m.topic), who = ownersText(m), on = S.open === m.id, w = when(m);
    return '<details class="tk' + (opt.noWho ? ' nowho' : '') + (m.status === 'בוצע' ? ' is-done' : '') + '" data-tk="' + esc(m.id) + '" style="' + tStyle(t) + '"' + (on ? ' open' : '') + '><summary>' +
      '<span class="tk-n"><span class="sr">המלצה </span>' + esc(m.rec || '') + '</span><span class="tk-t"><b>' + esc(ttl(m)) + '</b>' + (m.part ? '<small class="tk-part">' + (m.check.length === 1 ? 'תת-משימה אחת שלי' : m.check.length + ' תת-משימות שלי').replace('שלי', opt.whose || 'באחריותך') + ' · המשימה של ' + esc(who || 'מי שיהיה אחראי') + '</small>' : '') + askTag(m) + '</span>' +
      (opt.noWho ? '' : '<span class="tk-w"><span class="sr">אחריות: </span>' + (who ? esc(who) : '<b class="warn">בלי אחראי</b>') + subWho(m) + '</span>') +
      '<span class="tk-d"><span class="sr">עד </span>' + (w ? esc(w) : 'בלי מועד') + '</span><span class="tk-s">' + mark(m) + '</span>' +
      '<span class="tk-c">' + (m.check.length ? ckCount(m) + ' פעולות' : '') + '</span></summary><div class="tk-b">' + (on ? taskBody(msById(m.id)) : '') + '</div></details>';
  }
  function dhead(noWho) {
    return '<div class="tk-h' + (noWho ? ' nowho' : '') + '" aria-hidden="true"><span></span><span>משימה</span>' + (noWho ? '' : '<span>אחריות</span>') + '<span>עד</span><span>מצב</span><span>פעולות</span></div>';
  }
  function rowsHtml(list, opt) { return dhead(opt && opt.noWho) + '<div class="tk-list">' + list.map(function (m) { return msRow(m, opt); }).join('') + '</div>'; }
  function byDate(a, c) { return String(a.date || a.to || '9').localeCompare(String(c.date || c.to || '9')) || a.rec - c.rec; }
  function dayOf(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getDate() + '.' + (d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(2); }
  function askLast(m) { return m.asks[m.asks.length - 1]; }
  function askOpen(m) { var x = askLast(m); return !!x && !x.st; }
  function isBack(m) { return m.status !== 'בוצע' && m.status !== 'נדחה' && (m.check.some(function (c) { return c.r && !c.d; }) || !!(m.rv && m.rv.r && !m.part)); }
  function askTag(m) {
    return (isBack(m) ? '<small class="tk-ask"><b>הוחזר עם הערה</b></small>' : '') + askTag0(m);
  }
  function askTag0(m) {
    var x = askLast(m); if (!x || msById(m.id).status === 'בוצע') return '';
    var d = function (iso) { return iso ? ' · ' + dayOf(iso) : ''; };
    return !x.st ? '<small class="tk-ask wait">' + (S.me.role === HEAD ? 'מחכה לאישור שלך' : 'מחכה לאישור של ' + esc(personName(HEAD))) + d(x.at) + '</small>' : x.st === 'אושר' ? '<small class="tk-ask ok">הבקשה אושרה' + d(x.ra) + '</small>' : '<small class="tk-ask">הבקשה לא אושרה' + d(x.ra) + '</small>';
  }
  /* ---- בדיקת מנהלת האגף: מה שאחרים סימנו כבוצע, ועוד לא אישרה ---- */
  function rvWait(c) { return !!c.d && !c.v && (c.k ? c.k !== HEAD : !!c.w && c.w !== personName(HEAD)); }
  function rvTask(m) { return m.status === 'בוצע' && !!m.rv.k && m.rv.k !== HEAD && !m.rv.v; }
  function reviews() {
    var a = [];
    S.ms.forEach(function (m) {
      if (rvTask(m)) { a.push({ m: m, i: -1, x: m.rv }); return; }   /* משימה שלמה: פריט אחד, עם הפעולות שלה בתוכו */
      m.check.forEach(function (c, i) { if (rvWait(c)) a.push({ m: m, i: i, x: c }); });
    });
    return a.sort(function (p, q) { return String(q.x.a || '').localeCompare(String(p.x.a || '')) || p.m.rec - q.m.rec; });
  }
  function rvCtl(m, i, wait) {
    var key = m.id + '|' + i + '|' + (i < 0 ? '' : m.check[i].t), t = (S.rvT || {})[key], id = 'rv' + esc(m.id) + '_' + i;
    return '<div class="rv-c" data-rv="' + esc(key) + '"><div class="tk-x">' + (wait ? '<button type="button" class="btn sm ok" data-rvok>' + ic('save') + 'אישור</button>' : '') +
      '<button type="button" class="' + (wait ? 'btn ghost sm' : 'linkbtn') + '" data-rvopen aria-expanded="' + (t != null) + '">החזרה עם הערה</button></div>' +
      '<div class="rv-f"' + (t == null ? ' hidden' : '') + '><label for="' + id + '">מה חסר או צריך לתקן</label><textarea id="' + id + '" rows="2" maxlength="600">' + esc(t || '') + '</textarea>' +
      '<div class="tk-x"><button type="button" class="btn sm" data-rvback>' + ic('mail') + 'החזרה לאחראי</button><button type="button" class="linkbtn" data-rvcancel>ביטול</button><small class="muted">הסימון יבוטל, והאחראי יקבל מייל עם ההערה.</small></div></div></div>';
  }
  function backNote(r) { return r ? '<p class="bk-n"><b>הוחזר' + (r.a ? ' ב-' + heDate(r.a) : '') + ':</b> ' + esc(r.t) + '</p>' : ''; }
  function rvItem(o) {
    var m = o.m, c = o.x, w = o.i < 0;
    var doc = function (z) { return (z.n ? '<p>' + esc(z.n) + '</p>' : '') + docLink(z) + filesOf(m, z); };
    return '<li class="rv"><small class="muted">המלצה ' + esc(m.rec) + ' · ' + (w ? 'המשימה כולה' : esc(ttl(m))) + '</small><b class="rv-t"><a href="#/m/' + esc(m.id) + '">' + esc(w ? ttl(m) : c.t) + '</a></b>' +
      '<small>' + esc(doneBy({ d: 1, a: c.a, w: c.w }) || 'בוצע') + '</small>' + backNote(c.r) +
      (w ? (m.note ? '<p>' + esc(m.note) + '</p>' : '') + '<ul class="rv-s">' + m.check.map(function (z) { return '<li>' + (z.d ? '' : '<b class="warn">לא סומן: </b>') + esc(z.t) + doc(z) + '</li>'; }).join('') + '</ul>' : '<div class="act-n">' + (doc(c) || '<span class="muted">לא נכתב מה נעשה.</span>') + '</div>') +
      rvCtl(m, o.i, true) + '</li>';
  }
  function rvBox() {
    if (S.me.role !== HEAD) return '';
    var a = reviews(), n = a.length; if (!n) return '';
    return '<section class="rv-box"><h2><span class="rv-n">' + n + '</span> ' + (n === 1 ? 'הושלמה, ומחכה לבדיקה שלך' : 'הושלמו, ומחכות לבדיקה שלך') + '</h2><ul class="rv-l">' + a.slice(0, 5).map(rvItem).join('') + '</ul>' +
      (n > 5 ? '<details class="rv-m"' + (S.rvAll ? ' open' : '') + '><summary>עוד ' + (n - 5) + '</summary><ul class="rv-l">' + a.slice(5).map(rvItem).join('') + '</ul></details>' : '') + '</section>';
  }
  APP.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('rv-m')) S.rvAll = e.target.open; }, true);
  APP.addEventListener('input', function (e) { var b = e.target.closest('.rv-f'); if (b) { (S.rvT = S.rvT || {})[b.parentNode.getAttribute('data-rv')] = e.target.value; if (e.target.value.trim()) S.dirty.rv = 1; } });
  APP.addEventListener('click', function (e) {
    var x = e.target.closest('[data-rvok],[data-rvopen],[data-rvback],[data-rvcancel]'); if (!x) return;
    var b = x.closest('[data-rv]'), key = b.getAttribute('data-rv'), p = key.split('|'), f = $('.rv-f', b), ta = $('textarea', b); S.rvT = S.rvT || {};
    var clear = function () { delete S.rvT[key]; if (!Object.keys(S.rvT).some(function (k) { return S.rvT[k].trim(); })) delete S.dirty.rv; };
    if (x.hasAttribute('data-rvopen')) { f.hidden = false; S.rvT[key] = ta.value; $('[data-rvopen]', b).setAttribute('aria-expanded', 'true'); ta.focus(); return; }
    if (x.hasAttribute('data-rvcancel')) { clear(); ta.value = ''; f.hidden = true; $('[data-rvopen]', b).setAttribute('aria-expanded', 'false'); return; }
    var back = x.hasAttribute('data-rvback'), t = ta.value.trim();
    if (back && !t) { toast(ERR.emptyback); ta.focus(); return; }
    $$('button', b).forEach(function (y) { y.disabled = true; }); S.pend = (S.pend || 0) + 1;
    S.chain = (S.chain || Promise.resolve()).then(function () { return api('review', { id: p[0], i: +p[1], was: p.slice(2).join('|'), back: back ? 1 : 0, t: back ? t : '' }); }).then(function (r) {
      S.pend--;
      if (!r.ok) {
        toast('לא נשמר. ' + (ERR[r.error] || ERR.server)); $$('button', b).forEach(function (y) { y.disabled = false; });
        return r.error === 'undone' || r.error === 'notfound' ? api('me').then(function (v) { if (v.ok) { clear(); take(v); redraw(msById(p[0])); } }) : 0;
      }
      clear(); take(r); redraw(msById(p[0]));
      toast(!back ? 'אושר' : 'הוחזר לאחראי' + (r.mail === 'ok' ? ', והמייל נשלח' : r.mail === 'later' ? '. המייל יצא ביום ראשון' : '. המייל לא יצא'));
    });
  });
  /* בקשה לאישור: מי שעובד על המשימה כותב ושולח, מנהלת האגף עונה, והתשובה מופיעה כאן */
  function askBox(m, can) {
    var x = askLast(m), open = askOpen(m), head = S.me.role === HEAD, dr, id = esc(m.id), h = '';
    S.draft = S.draft || {}; if (S.draft[m.id] == null && m.askOld && !head) S.draft[m.id] = m.askOld;   /* נכתב לפני שהיו בקשות: טיוטה שעוד לא נשלחה */
    dr = S.draft[m.id] || '';
    if (open) h = '<div class="ask wait"><b>' + (head ? 'בקשה לאישור שלך' : 'בקשה שמחכה לאישור מנהלת האגף') + '</b><p>' + esc(x.t) + '</p><small>' + esc(personName(x.by)) + ' · ' + dayOf(x.at) + '</small>' +
      (head ? '<label for="qr' + id + '">תשובה (לא חובה)</label><textarea id="qr' + id + '" data-draft rows="2" maxlength="600">' + esc(dr) + '</textarea><div class="tk-x"><button type="button" class="btn sm ok" data-ans="אושר">' + ic('save') + 'אישור הבקשה</button><button type="button" class="btn ghost sm" data-ans="לא אושר">לא לאשר</button></div>'
        : (x.by === S.me.role || S.me.admin ? '<div class="tk-x"><button type="button" class="linkbtn" data-askcancel>ביטול הבקשה</button></div>' : '')) + '</div>';
    else if (can && !head) h = '<div class="tk-f"><label for="qa' + id + '">בקשה לאישור מנהלת האגף</label><textarea id="qa' + id + '" data-draft rows="2" maxlength="600" placeholder="למשל: אישור להפצת משובי המעסיקים">' + esc(dr) + '</textarea><div class="tk-x"><button type="button" class="btn ghost sm" data-asksend>' + ic('mail') + 'שליחה לאישור</button><small class="muted">המייל יוצא אליה מיד. התשובה תופיע כאן ותגיע גם במייל.</small></div></div>';
    var old = m.asks.filter(function (y) { return y.st; }).reverse().map(function (y) {
      return '<div class="ask ' + (y.st === 'אושר' ? 'yes' : 'no') + '"><b>' + esc(y.st) + ' · ' + dayOf(y.ra) + '</b><p>' + esc(y.t) + '</p>' + (y.re ? '<p><b>תשובה:</b> ' + esc(y.re) + '</p>' : '') + '<small>הבקשה מאת: ' + esc(personName(y.by)) + ' · התשובה מאת: ' + esc(personName(HEAD)) + '</small></div>';
    }).join('');
    return { top: open ? h : (old && x.st ? old : ''), bottom: open ? old : h };
  }
  /* הפעולות של משימה: מסמנים כל פעולה, וזה נשמר מיד */
  function noteFld(v) { return '<label class="fn">מה נעשה, או הערה<textarea data-sf="n" rows="3" maxlength="1000">' + esc(v.n) + '</textarea></label><label class="fn">קישור למסמך (לא חובה)<input type="url" data-sf="l" dir="ltr" maxlength="500" placeholder="https://" value="' + esc(v.l) + '"></label>' + fileFld(); }
  /* קבצים: נבחרים בטופס ועולים אחרי "שמירה". עד 10MB לקובץ, בחלקים של 2.4MB */
  var F_MAX = 10 * 1024 * 1024, F_PART = 2400000, F_EACH = 5, F_EXT = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt', 'jpg', 'jpeg', 'png', 'heic', 'webp'];
  function fSize(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }
  /* שם בעברית שנגמר במספר: "2026.xlsx" נשאר יחידה אחת משמאל לימין */
  function fName(n) { var x = /^(.*\s)([!-~]+)$/.exec(n); return '<bdi>' + (x && /[\u0590-\u05ff]/.test(x[1]) ? esc(x[1]) + '<bdi dir="ltr">' + esc(x[2]) + '</bdi>' : esc(n)) + '</bdi>'; }
  function hasDoc(c) { return !!(c.n || c.l || (c.f && c.f.length)); }
  function subFiles() { var m = S.sub && msById(S.sub.id), c = m && S.sub.i > -1 && m.check[S.sub.i]; return c && c.f || []; }
  function pickedHtml() {
    return subFiles().map(function (f) { return '<li>' + fName(f.n) + '<button type="button" class="linkbtn danger" data-filedel="' + esc(f.i) + '" aria-label="מחיקת הקובץ ' + esc(f.n) + '">מחיקה</button></li>'; }).join('') +
      (S.sub && S.sub.files || []).map(function (f, i) { return '<li>' + fName(f.name) + '<small>' + fSize(f.size) + ', יעלה בשמירה</small><button type="button" class="linkbtn" data-unpick="' + i + '" aria-label="הסרת הקובץ ' + esc(f.name) + '">הסרה</button></li>'; }).join('');
  }
  function fileFld() {
    return '<div class="fn ff"><span id="ffl">קבצים (לא חובה)</span><label class="btn ghost sm ff-b">' + ic('plus') + 'בחירת קובץ<input type="file" data-files multiple aria-describedby="ffh" accept="' + F_EXT.map(function (x) { return '.' + x; }).join(',') + '"></label>' +
      '<small class="muted" id="ffh">PDF, Word, Excel, מצגת או תמונה. עד 10MB לקובץ.</small><ul class="ff-l" aria-labelledby="ffl">' + pickedHtml() + '</ul></div>';
  }
  function filesOf(m, c) {
    var up = (S.ups || []).filter(function (u) { return u.id === m.id && u.t === c.t; });
    return (c.f || []).map(function (f) { return '<button type="button" class="linkbtn fl" data-file="' + esc(f.i) + '" aria-label="הורדת הקובץ ' + esc(f.n) + '">' + ic('doc') + '' + fName(f.n) + '</button>'; }).join('') +
      up.map(function (u) { return '<span class="fl-up' + (u.err ? ' warn' : '') + '">' + fName(u.n) + ': ' + (u.err ? 'לא עלה. ' + esc(u.err) : 'עולה…') + '</span>'; }).join('');
  }
  function b64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(blob); }); }
  function sendFile(id, i, t, f) {
    var up = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''), of = Math.ceil(f.size / F_PART);
    function go(p) {
      return b64(f.slice(p * F_PART, (p + 1) * F_PART)).then(function (d) { return api('file', { id: id, i: i, was: t, name: f.name, up: up, p: p, of: of, data: d }); }, function () { return { ok: false, error: 'fileread' }; })
        .then(function (r) { return r.ok && p < of - 1 ? go(p + 1) : r; });
    }
    return go(0);
  }
  function upFiles(m, i, t, files) {
    S.ups = (S.ups || []).filter(function (u) { return !(u.err && u.id === m.id && u.t === t); });
    files.forEach(function (f) {
      var u = { id: m.id, t: t, n: f.name }; S.ups.push(u); S.pend = (S.pend || 0) + 1;
      S.chain = (S.chain || Promise.resolve()).then(function () { return sendFile(m.id, i, t, f); }).then(function (r) {
        S.pend--;
        if (r.ok) S.ups.splice(S.ups.indexOf(u), 1); else u.err = ERR[r.error] || ERR.server;
        toast(r.ok ? 'הקובץ עלה' : 'הקובץ לא עלה. ' + u.err);
        if (r.ok && !S.pend) take(r);
        var ae = document.activeElement;
        if (!S.sub && !Object.keys(S.dirty).length && !(ae && /TEXTAREA|INPUT|SELECT/.test(ae.tagName) && ae.type !== 'checkbox')) redraw(msById(m.id));
      });
    });
  }
  APP.addEventListener('change', function (e) {
    if (!e.target.hasAttribute('data-files') || !S.sub) return;
    var q = S.sub, bad = ''; q.files = q.files || [];
    Array.prototype.forEach.call(e.target.files, function (f) {
      var x = (/\.([a-z]+)$/i.exec(f.name) || [])[1];
      if (!x || F_EXT.indexOf(x.toLowerCase()) < 0) bad = ERR.filetype; else if (!f.size || f.size > F_MAX) bad = ERR.filesize;
      else if (q.files.length + subFiles().length >= F_EACH) bad = ERR.files; else q.files.push(f);
    });
    e.target.value = ''; if (q.files.length) S.dirty['s' + q.id] = 1; if (bad) toast(bad);
    $('.ff-l', APP).innerHTML = pickedHtml();
  });
  APP.addEventListener('click', function (e) {
    var x = e.target.closest('[data-unpick],[data-filedel],[data-file]'); if (!x) return;
    if (x.hasAttribute('data-unpick')) { S.sub.files.splice(+x.getAttribute('data-unpick'), 1); $('.ff-l', APP).innerHTML = pickedHtml(); return; }
    var b = boxOf(x), rb = x.closest('.rv'), rk = !b && rb && $('[data-rv]', rb), id = b ? b.m.id : rk ? rk.getAttribute('data-rv').split('|')[0] : '';   /* באזור "הושלמו" המזהה נמצא בפקדי האישור */
    if (!id) return;
    if (x.hasAttribute('data-filedel')) {
      if (!confirm('למחוק את הקובץ?')) return;
      var q = S.sub, fid = x.getAttribute('data-filedel'); x.disabled = true; S.pend = (S.pend || 0) + 1;
      S.chain = (S.chain || Promise.resolve()).then(function () { return api('filedel', { id: id, i: q.i, was: q.was, f: fid }); }).then(function (r) {
        S.pend--; if (!r.ok) { x.disabled = false; toast('לא נמחק. ' + (ERR[r.error] || ERR.server)); return; }
        if (!S.pend) take(r); toast('הקובץ נמחק'); redraw(msById(id));
      });
      return;
    }
    x.disabled = true; toast('מוריד את הקובץ…');
    api('fileget', { id: id, f: x.getAttribute('data-file') }).then(function (r) {
      x.disabled = false; if (!r.ok) return toast(ERR[r.error] || ERR.server);
      var s = atob(r.data), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      var u = URL.createObjectURL(new Blob([a], { type: r.type })), l = document.createElement('a');
      l.href = u; l.download = r.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    });
  });
  function docLink(c) { return /^https?:\/\//.test(c.l || '') ? '<a href="' + esc(c.l) + '" target="_blank" rel="noopener">למסמך</a>' : ''; }
  function doneBy(c) { return c.d && c.a ? 'בוצע ' + heDate(c.a) + (c.w ? ' · ' + c.w : '') + (c.v && c.k !== HEAD ? ' · אושר' : '') : ''; }
  /* אחראי של תת-משימה במשימה של מישהו אחר: רק הערה */
  function noteForm(x) { return '<div class="subf"><b class="fn">' + esc(x.was) + '</b>' + noteFld(x.v) + '<div class="tk-x"><button type="button" class="btn sm" data-subsave>' + ic('save') + 'שמירה</button><button type="button" class="linkbtn" data-subcancel>ביטול</button></div></div>'; }
  /* טופס של תת-משימה אחת: מה לעשות, מי אחראי, עד מתי */
  function subForm(x) {
    var v = x.v, m = msById(x.id);
    return '<div class="subf"><label class="f1">מה צריך לעשות<input type="text" data-sf="t" maxlength="200" value="' + esc(v.t) + '"></label>' +
      '<label>מי אחראי<select data-sf="o"><option value="">אחראי המשימה' + (m.owner ? ' (' + esc(personName(m.owner)) + ')' : '') + '</option>' + S.people.filter(function (p) { return p.role !== m.owner; }).map(function (p) { return '<option value="' + esc(p.role) + '"' + (v.o === p.role ? ' selected' : '') + '>' + esc(p.name || p.role) + '</option>'; }).join('') + '</select></label>' +
      '<label>עד מתי<input type="date" data-sf="u" value="' + esc(v.u) + '"></label>' + noteFld(v) +
      '<div class="tk-x"><button type="button" class="btn sm" data-subsave>' + ic('save') + 'שמירה</button><button type="button" class="linkbtn" data-subcancel>ביטול</button>' + (x.i > -1 ? '<button type="button" class="linkbtn danger" data-subdel>מחיקה</button>' : '') + '</div></div>';
  }
  /* שינוי מהיר של המשימה עצמה, בתוך השורה. רק לניהול */
  function taskForm(x) {
    var v = x.v;
    return '<div class="subf tform"><label class="f1">המשימה<input type="text" data-sf="t" maxlength="300" value="' + esc(v.t) + '"></label>' +
      '<label>מי אחראי<select data-sf="o">' + ownerOptions(v.o, true) + '</select></label><label>עד מתי<input type="date" data-sf="u" value="' + esc(v.u) + '"></label>' +
      '<label class="f1">יחד עם<input type="text" data-sf="p" maxlength="400" value="' + esc(v.p) + '"></label>' +
      '<div class="tk-x"><button type="button" class="btn sm" data-subsave>' + ic('save') + 'שמירה</button><button type="button" class="linkbtn" data-subcancel>ביטול</button><a href="#/m/' + esc(x.id) + '?edit=1">כל הפרטים</a></div></div>';
  }
  function taskBody(m) {
    if (!m) return '';
    var t = topicById(m.topic), edit = canEditMs(t, m);
    var all = m.check.length && m.check.every(function (c) { return c.d; }), id = esc(m.id);
    var ab = askBox(m, edit || isSub(m, S.me.role)), se = S.sub && S.sub.id === m.id ? S.sub : null;
    var h = (m.status !== 'בוצע' ? backNote(m.rv.r) : S.me.role === HEAD && m.rv.k && m.rv.k !== HEAD ? '<div class="rv"><b class="rv-t">המשימה סומנה כבוצעה</b>' + rvCtl(m, -1, rvTask(m)) + '</div>' : '') + ab.top + (!S.me.admin ? '' : se && se.i === -2 ? taskForm(se) : '<button type="button" class="btn ghost sm act-m" data-sub="-2">' + ic('edit') + 'שינוי אחראי, מועד ונוסח</button>') + '<h3>מה צריך לעשות</h3>';
    h += '<ul class="acts">' + m.check.map(function (c, i) {
      if (se && se.i === i) return '<li class="ed">' + (edit ? subForm(se) : noteForm(se)) + '</li>';
      var mine = c.o && c.o === S.me.role, late = !c.d && c.u && c.u < today() && m.status !== 'בוצע' && m.status !== 'נדחה';
      var info = [c.o ? (mine ? '<b>באחריותך</b>' : esc(personName(c.o))) : '', c.u ? '<span' + (late ? ' class="warn"' : '') + '>עד ' + heDate(c.u) + (late ? ', באיחור' : '') + '</span>' : ''].filter(Boolean).join(' · ');
      return '<li class="' + (c.d ? 'on' : '') + (mine ? ' mine' : '') + '"><label><input type="checkbox" data-act="' + i + '"' + (c.d ? ' checked' : '') + (edit || mine ? '' : ' disabled') + '><span class="act-t">' + esc(c.t) + '</span></label>' +
        (info ? '<span class="act-i">' + info + '</span>' : '') + (edit || mine ? '<button type="button" class="linkbtn act-e' + (c.d && !hasDoc(c) ? ' todo' : '') + '" data-sub="' + i + '" aria-label="' + (edit ? 'אחראי, מועד והערה: ' : 'הערה: ') + esc(c.t) + '">' + (c.d && !hasDoc(c) ? 'לתעד מה נעשה' : !edit ? (hasDoc(c) ? 'עריכת התיעוד' : 'הערה או קובץ') : c.o || c.u || hasDoc(c) ? 'עריכה' : 'אחראי, מועד והערה') + '</button>' : '') + (hasDoc(c) || doneBy(c) || filesOf(m, c) ? '<div class="act-n">' + (c.n ? '<p>' + esc(c.n) + '</p>' : '') + '<small>' + [esc(doneBy(c)), docLink(c)].filter(Boolean).join(' · ') + '</small>' + filesOf(m, c) + '</div>' : '') + (c.r && !c.d ? backNote(c.r) : '') + (S.me.role === HEAD && c.d && (rvWait(c) || (c.k && c.k !== HEAD)) ? rvCtl(m, i, rvWait(c)) : '') + '</li>';
    }).join('') + (se && se.i === -1 ? '<li class="ed">' + subForm(se) + '</li>' : '') + '</ul>';
    if (edit && !(se && se.i === -1)) h += '<button type="button" class="btn ghost sm act-add" data-sub="-1">' + ic('plus') + 'הוספת תת-משימה</button>';
    if (edit && all && m.status !== 'בוצע') h += '<div class="all-ok"><span>כל הפעולות סומנו.</span><button type="button" class="btn sm" data-set="בוצע">' + ic('save') + 'המשימה בוצעה</button></div>';
    if (edit) h += '<div class="tk-st" role="group" aria-label="מצב המשימה"><b>מצב</b>' + STATUSES.map(function (s) { return '<button type="button" class="' + ST_CLASS[s] + (m.status === s ? ' on' : '') + '" data-set="' + esc(s) + '" aria-pressed="' + (m.status === s) + '"><i aria-hidden="true"></i>' + esc(s) + '</button>'; }).join('') + '</div>';
    if (isAudit(m)) h += '<div class="tk-q"><b>מה כתוב בדוח</b><p>' + esc(m.step) + '</p></div>';
    if (m.partners) h += '<p class="tk-p"><b>יחד עם:</b> ' + esc(m.partners) + '</p>';
    if (m.us && !m.usDone && !usBySub(m)) h += '<p class="tk-p"><b>' + US() + ':</b> ' + esc(m.us) + '</p>';
    if (edit) h += '<div class="tk-f"><label for="qn' + id + '">סיכום המשימה: מה נעשה ומה חסר (נכנס לסיכום לדיון)</label><textarea id="qn' + id + '" data-q="note" rows="2" maxlength="2000">' + esc(m.note) + '</textarea>' +
      '<div class="tk-x"><button type="button" class="btn sm" data-qsave>' + ic('save') + 'שמירת העדכון</button>' + 
      (route().name === 'm' ? '' : '<a href="#/m/' + id + '">עריכה ופרטים</a>') + '</div></div>';
    else if (m.note) h += '<p class="tk-p"><b>עדכון:</b> ' + esc(m.note) + '</p>';
    return h + ab.bottom;
  }
  /* שמירה מיידית. השינוי מוצג מיד, והשמירות יוצאות אחת אחרי השנייה */
  function quick(m, d, box) {
    if (box) $$('[data-q]', box).forEach(function (x) { var k = x.getAttribute('data-q'); if (d[k] == null && x.value !== m[k]) d[k] = x.value; });
    delete S.dirty['q' + m.id];
    var x = msById(m.id); Object.assign(x, d); redraw(x);
    queue(m, 'ms', d);
  }
  function queue(m, a, d) {
    var body = JSON.parse(JSON.stringify(Object.assign({ id: m.id }, d)));
    S.pend = (S.pend || 0) + 1;
    S.chain = (S.chain || Promise.resolve()).then(function () { return api(a, body); }).then(function (r) {
      S.pend--;
      if (!r.ok) { toast('לא נשמר. ' + (ERR[r.error] || ERR.server)); return api('me').then(function (v) { if (v.ok) { take(v); redraw(msById(m.id)); } }); }
      if (S.pend) return;
      var ae = document.activeElement, typing = S.sub || (ae && /TEXTAREA|INPUT|SELECT/.test(ae.tagName) && ae.type !== 'checkbox');
      take(r); toast('נשמר'); if (!typing && !Object.keys(S.dirty).length) redraw(msById(m.id));
    });
  }
  function keepNotes(b) { if (S.dirty['q' + b.m.id]) quick(b.m, {}, b.el); }
  function closeSub() { if (S.sub) delete S.dirty['s' + S.sub.id]; S.sub = null; }
  function redraw(m) {
    var y = window.scrollY, ae = document.activeElement, sel = ae && ae.hasAttribute && (ae.hasAttribute('data-act') ? '[data-act="' + ae.getAttribute('data-act') + '"]' : ae.hasAttribute('data-set') ? '.tk-st [data-set="' + ae.getAttribute('data-set') + '"]' : '');
    if (route().name === 'm') { var c = $('#qc'), md = $('#med'), op = md && md.open; if (c && m) c.innerHTML = taskBody(m); if (!Object.keys(S.dirty).length) { render(); if (op && $('#med')) $('#med').open = true; } } else render();
    window.scrollTo(0, y);
    var box = m && ($('#qc') || $('[data-tk="' + m.id + '"]')), f = sel && box && $(sel, box); if (f) f.focus({ preventScroll: true });
    var r = box && box.getBoundingClientRect(); if (r && (r.top > innerHeight - 80 || r.bottom < 80)) window.scrollTo(0, window.scrollY + r.top - 90);
  }
  function boxOf(el) { var b = el.closest && el.closest('[data-tk]'); return b ? { el: b, m: msById(b.getAttribute('data-tk')) } : null; }
  APP.addEventListener('toggle', function (e) {
    var d = e.target; if (!d.hasAttribute || !d.hasAttribute('data-tk') || d.tagName !== 'DETAILS') return;
    var m = msById(d.getAttribute('data-tk')); if (!m) return;
    if (d.open) {
      if (S.open !== m.id) { S.open = m.id; $$('details.tk[open]').forEach(function (o) { if (o !== d) o.open = false; }); }
      if (!$('.tk-b', d).innerHTML) $('.tk-b', d).innerHTML = taskBody(m);
    } else { if (S.open === m.id) S.open = ''; if (S.dirty['q' + m.id]) quick(m, {}, d); }
  }, true);
  APP.addEventListener('change', function (e) {
    if (!e.target.hasAttribute('data-act')) return;
    var b = boxOf(e.target), i = +e.target.getAttribute('data-act');
    var c = b.m.check[i], d = e.target.checked;
    keepNotes(b); c.d = d; c.a = d ? today() : ''; c.w = d ? (S.me.name || S.me.role) : ''; c.k = d ? S.me.role : ''; c.v = d && S.me.role === HEAD ? today() : ''; if (d && b.m.status === 'לא התחיל') b.m.status = 'בתהליך';
    redraw(b.m); queue(b.m, 'tick', { i: i, was: c.t, d: d });
  });
  function subInput(e) { var k = e.target.getAttribute('data-sf'); if (!k || !S.sub) return; S.sub.v[k] = e.target.value; S.dirty['s' + S.sub.id] = 1; }
  APP.addEventListener('input', subInput); APP.addEventListener('change', subInput);
  APP.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.getAttribute('data-sf') === 't') { e.preventDefault(); $('[data-subsave]', APP).click(); } });
  APP.addEventListener('click', function (e) {
    var x = e.target.closest('[data-sub],[data-subsave],[data-subcancel],[data-subdel]'); if (!x) return;
    var b = boxOf(x); if (!b) return;
    var m = b.m, q = S.sub;
    if (x.hasAttribute('data-sub')) {
      if (q && S.dirty['s' + q.id] && !confirm('יש תת-משימה שלא נשמרה. להמשיך בלי לשמור אותה?')) return;
      keepNotes(b); closeSub();
      var i = +x.getAttribute('data-sub'), c = m.check[i] || {};
      if (i === -2) S.sub = { id: m.id, i: i, v: { t: ttl(m), o: m.owner, u: m.date, p: m.partners } };
      else S.sub = { id: m.id, i: i, was: c.t || '', v: { t: c.t || '', o: c.o || '', u: c.u || '', n: c.n || '', l: c.l || '' } };
    } else if (x.hasAttribute('data-subcancel')) { keepNotes(b); closeSub(); }
    else {
      var del = x.hasAttribute('data-subdel'), v = q.v; v.t = v.t.replace(/\s+/g, ' ').trim();
      if (!del && !v.t) { toast(ERR.emptysub); $('[data-sf=t]', b.el).focus(); return; }
      if (!del && ((v.u && (v.u < '2026-12-01' || v.u > '2029-12-31')) || (q.i === -2 && m.date && !v.u))) { toast('בוחרים מועד תקין.'); $('[data-sf=u]', b.el).focus(); return; }
      if (!del) { v.n = (v.n || '').trim(); v.l = (v.l || '').trim(); if (v.l && !/^https?:\/\/\S+$/.test(v.l)) { toast(ERR.badlink); $('[data-sf=l]', b.el).focus(); return; } }
      if (q.i === -2) { closeSub(); var ch = { owner: v.o, date: v.u, partners: v.p }; ch[isAudit(m) || !m.step ? 'task' : 'step'] = v.t; quick(m, ch, b.el); return; }
      if (del && !confirm('למחוק את תת-המשימה?')) return;
      var fs = !del && q.files || [], ni = q.i > -1 ? q.i : m.check.length;
      keepNotes(b); closeSub();
      if (!canEditMs(topicById(m.topic), m)) { m.check[q.i].n = v.n; m.check[q.i].l = v.l; redraw(m); queue(m, 'subnote', { i: q.i, was: q.was, n: v.n, l: v.l }); if (fs.length) { upFiles(m, ni, q.was, fs); redraw(m); } return; }
      if (del) m.check.splice(q.i, 1);
      else { var n = Object.assign({ d: false }, m.check[q.i] || {}, { t: v.t, o: v.o, u: v.u, n: v.n, l: v.l }); if (q.i > -1) m.check[q.i] = n; else m.check.push(n); }
      redraw(m); queue(m, 'sub', del ? { i: q.i, was: q.was, del: 1 } : { i: q.i, was: q.was, t: v.t, o: v.o, u: v.u, n: v.n, l: v.l });
      if (fs.length) { upFiles(m, ni, v.t, fs); redraw(m); }
      return;
    }
    redraw(m);
    var box = $('#qc') || $('[data-tk="' + m.id + '"]'), f = box && ($('[data-sf=t]', box) || $('[data-sf=n]', box) || $('.act-add', box)); if (f) f.focus({ preventScroll: true });
  });
  APP.addEventListener('input', function (e) { if (e.target.hasAttribute('data-q')) S.dirty['q' + boxOf(e.target).m.id] = 1; });
  APP.addEventListener('click', function (e) {
    var x = e.target.closest('[data-set],[data-qsave]'); if (!x) return;
    var b = boxOf(x); if (!b) return;
    quick(b.m, x.hasAttribute('data-set') ? { status: x.getAttribute('data-set') } : {}, b.el);
  });
  APP.addEventListener('input', function (e) { if (e.target.hasAttribute('data-draft')) { var id = boxOf(e.target).m.id; (S.draft = S.draft || {})[id] = e.target.value; if (e.target.value.trim()) S.dirty['a' + id] = 1; else delete S.dirty['a' + id]; } });
  APP.addEventListener('click', function (e) {
    var x = e.target.closest('[data-asksend],[data-askcancel],[data-ans]'); if (!x) return;
    var b = boxOf(x); if (!b) return;
    var m = b.m, txt = ((S.draft || {})[m.id] || '').trim(), send = x.hasAttribute('data-asksend'), d;
    if (send) { if (!txt) { toast(ERR.emptyask); $('[data-draft]', b.el).focus(); return; } d = { t: txt }; }
    else if (x.hasAttribute('data-askcancel')) { if (!confirm('לבטל את הבקשה?')) return; d = { cancel: 1 }; }
    else d = { st: x.getAttribute('data-ans'), re: txt, at: askLast(m).at };
    x.disabled = true; keepNotes(b);
    S.pend = (S.pend || 0) + 1;
    S.chain = (S.chain || Promise.resolve()).then(function () { return api(d.st ? 'answer' : 'ask', Object.assign({ id: m.id }, d)); }).then(function (r) {
      S.pend--;
      if (!r.ok) { toast('לא נשלח. ' + (ERR[r.error] || ERR.server)); x.disabled = false; return r.error === 'answered' ? api('me').then(function (v) { if (v.ok) { take(v); redraw(msById(m.id)); } }) : 0; }
      if (!d.cancel) { delete S.draft[m.id]; delete S.dirty['a' + m.id]; }
      take(r); redraw(msById(m.id));
      toast(d.cancel ? 'הבקשה בוטלה' : (d.st ? 'התשובה נשמרה' : 'הבקשה נשמרה') + (r.mail === 'ok' ? ', והמייל נשלח' : r.mail === 'later' ? '. המייל יצא ביום ראשון' : '. המייל לא יצא, וננסה שוב מחר בבוקר'));
    });
  });
  /* רשימה לפי זמן. "בוצע" ו"נדחה" מקופלים */
  function bucketList(list, opt) {
    var by = {}; list.forEach(function (m) { var b = bucket(m); (by[b] = by[b] || []).push(m); });
    var ids = [], h = '';
    BUCKETS.forEach(function (b) {
      var rows = by[b[0]]; if (!rows || !rows.length) return;
      rows.sort(byDate);
      rows.forEach(function (m) { ids.push(m.id); });
      var inner = rowsHtml(rows, opt);
      if (b[0] === 'done' || b[0] === 'off' || (opt && opt.foldAll)) h += '<details class="grp bk bk-' + b[0] + '"><summary>' + esc(b[1]) + '<span class="c">' + rows.length + '</span></summary><div class="in">' + inner + '</div></details>';
      else h += '<h2 class="bkh bk-' + b[0] + '">' + esc(b[1]) + ' <span class="c">' + rows.length + '</span></h2>' + inner;
    });
    S.ctx = ids;
    return h || '<div class="state"><b>אין כאן משימות</b></div>';
  }

  /* ===== תפריט צד ===== */
  function myList() { return partsOf(S.me.role); }
  function hasMine() { return myList().length || S.topics.some(leads); }
  function navLink(href, icon, text, on, extra) {
    return '<a href="' + href + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + icon + '<span class="nt">' + esc(text) + '</span>' + (extra || '') + '</a>';
  }
  function renderSide(r) {
    var me = S.me, h = '<div class="side-head"><b>תפריט</b><button type="button" class="icon-btn" id="menuClose" aria-label="סגירת התפריט"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="nav">';
    if (me.admin) {
      var rn = me.role === HEAD ? reviews().length : 0;
      h += navLink('#/', ic('home'), 'בית', r.name === '', rn ? '<span class="cnt cnt-on" aria-label="' + rn + ' מחכות לבדיקה">' + rn + '</span>' : '');
      h += navLink('#/board', ic('board'), 'לוח המשימות', r.name === 'board');
      h += navLink('#/mails', ic('mail'), 'מיילים לאחראים', r.name === 'mails');
      h += navLink('#/report', ic('doc'), 'סיכום לדיון', r.name === 'report');
      if (me.role === MERHAV) h += navLink('#/have', ic('save'), 'מה אפשר כבר לסמן', r.name === 'have', '<span class="cnt">' + haveList().filter(haveOpen).length + '</span>');
      if (me.role === MERHAV || me.role === HEAD) h += navLink('#/me',ic('me'), US(), r.name === 'me', '<span class="cnt">' + meList().filter(function (x) { return !x.done; }).length + '</span>');
      if (hasMine()) h += navLink('#/mine', ic('me'), 'המשימות שלי', r.name === 'mine', '<span class="cnt">' + myList().filter(function (m) { return m.status !== 'בוצע'; }).length + '</span>');
    } else {
      h += navLink('#/', ic('me'), 'המשימות שלי', r.name === '' || r.name === 'mine');
    }
    if (me.admin) {
      h += '<details class="nav-group"' + (r.name === 'p' ? ' open' : '') + '><summary>אחראים</summary>';
      h += S.people.map(function (p, i) {
        var n = partsOf(p.role).filter(function (m) { return m.status !== 'בוצע'; }).length;
        return '<a href="#/p/' + i + '"' + (r.name === 'p' && +r.id === i ? ' class="on" aria-current="page"' : '') + '><span class="nt">' + esc(p.name || p.role) + (p.name ? '' : ' <small>(טרם הוזן שם)</small>') + '</span><span class="cnt">' + n + '</span></a>';
      }).join('') + '</details>';
      h += navLink('#/manage', ic('gear'), 'ניהול', r.name === 'manage');
    }
    SIDE.innerHTML = h + '</div>';
    SIDE.hidden = false;
    $('#menuBtn').hidden = false;
    $('#menuClose').onclick = closeMenu;
  }
  function openMenu() { SIDE.classList.add('open'); $('#scrim').hidden = false; $('#menuBtn').setAttribute('aria-expanded', 'true'); var a = $('a', SIDE); if (a) a.focus(); }
  function closeMenu() { SIDE.classList.remove('open'); $('#scrim').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); }
  $('#menuBtn').onclick = function () { if (SIDE.classList.contains('open')) closeMenu(); else openMenu(); };
  $('#scrim').onclick = closeMenu;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && SIDE.classList.contains('open')) { closeMenu(); $('#menuBtn').focus(); } });

  /* ===== חיפוש כללי בראש כל דף: מספר המלצה (46, או "המלצה 46") או מילה ===== */
  function recOf(q) { var x = /^(?:(?:המלצה|משימה)\s*)?(?:מס(?:פר|['׳])?\s*)?#?\s*(\d{1,3})$/.exec(String(q).trim()); return x ? String(+x[1]) : ''; }
  function findMs(q) {
    var n = recOf(q), w = String(q).trim().toLowerCase().split(/\s+/);
    if (n) return S.ms.filter(function (m) { return String(m.rec).indexOf(n) === 0; }).sort(function (a, b) { return a.rec - b.rec; });
    return S.ms.filter(function (m) {
      var t = [m.task, m.step, m.note, m.partners, ownersText(m)].concat((m.check || []).map(function (c) { return c.t; })).join(' ').toLowerCase();
      return w.every(function (x) { return t.indexOf(x) > -1; });
    });
  }
  function gsDraw() {
    var q = $('#gsq').value.trim(), box = $('#gsr'), l = q && S.me ? findMs(q) : [], max = 8;
    box.hidden = !q; if (!q) { box.innerHTML = ''; return; }
    box.innerHTML = l.length ? '<ul>' + l.slice(0, max).map(function (m) {
      return '<li><a href="#/m/' + esc(m.id) + '">' + (m.rec ? '<b class="gs-n">' + esc(m.rec) + '</b>' : '') + '<span><b>' + esc(ttl(m)) + '</b><small>' + esc([ownersText(m), m.status].filter(Boolean).join(' · ')) + '</small></span></a></li>';
    }).join('') + '</ul>' + (l.length > max ? '<p>ועוד ' + (l.length - max) + '. כדאי לכתוב מילה נוספת.</p>' : '') : '<p>' + (recOf(q) ? 'אין המלצה ' + esc(recOf(q)) + ' ברשימה שלך.' : 'לא נמצאה משימה עם המילה הזו.') + '</p>';
  }
  function gsClose(wipe) { if (wipe) $('#gsq').value = ''; $('#gsr').hidden = true; $('#gs').classList.remove('open'); $('#gsBtn').setAttribute('aria-expanded', 'false'); }
  $('#gsBtn').onclick = function () { if ($('#gs').classList.contains('open')) return gsClose(); $('#gs').classList.add('open'); this.setAttribute('aria-expanded', 'true'); $('#gsq').focus(); gsDraw(); };
  $('#gsq').oninput = gsDraw; $('#gsq').onfocus = gsDraw;
  $('#gs').addEventListener('keydown', function (e) {
    var a = $$('#gsr a'), i = a.indexOf(document.activeElement);
    if (e.key === 'Escape') { gsClose(true); if ($('#gsBtn').offsetParent) $('#gsBtn').focus(); }
    else if (e.key === 'Enter' && i < 0) { e.preventDefault(); if (a[0]) a[0].click(); }
    else if (e.key === 'ArrowDown' && a[i + 1]) { e.preventDefault(); a[i + 1].focus(); }
    else if (e.key === 'ArrowUp' && i > -1) { e.preventDefault(); (a[i - 1] || $('#gsq')).focus(); }
  });
  $('#gsr').addEventListener('click', function (e) { if (e.target.closest('a')) gsClose(true); });
  document.addEventListener('click', function (e) { if (!e.target.closest('#gs, #gsBtn')) gsClose(); });

  /* ===== ציור ===== */
  function render(nav) {
    var me = S.me, r = route();
    lastHash = location.hash;
    $('#who').textContent = (me.name || '') + (me.name && me.role && me.role !== me.name ? ' · ' + me.role : '');
    $('#out').hidden = false; $('#gs').hidden = $('#gsBtn').hidden = false;
    renderSide(r);
    var view = {
      '': me.admin ? viewHome : viewMine, mine: viewMine, board: viewBoard, t: viewTopic, mails: viewMails, me: viewMe, have: viewHave,
      m: viewMs, 'new': viewMs, p: viewPerson, report: viewReport, manage: viewManage, late: viewLate, updates: viewUpdates
    }[r.name] || viewHome;
    if ((view === viewReport || view === viewBoard || view === viewPerson || view === viewManage || view === viewLate || view === viewUpdates || view === viewMails || view === viewMe || view === viewHave) && !me.admin) view = viewMine;
    var title = view(r);
    document.title = (title ? title + ' · ' : '') + S.title;
    if (nav) { window.scrollTo(0, 0); APP.focus({ preventScroll: true }); }
  }
  function pageHead(h1, meta, side) {
    return '<div class="page-head ph"><div><h1>' + h1 + '</h1>' + (meta ? '<div class="meta">' + meta + '</div>' : '') + '</div>' + (side || '') + '</div>';
  }

  /* ---- בית: מד התקדמות מול 40 הימים, מצב, ומד לכל אחראי ---- */
  function prevSeen() {
    if (S.prevSeen != null) return S.prevSeen;
    var key = 'tn-seen-' + (S.me.role || S.me.name || ''), prev = '';
    try {
      prev = sessionStorage.getItem(key);
      if (prev == null) { prev = localStorage.getItem(key) || ''; sessionStorage.setItem(key, prev); localStorage.setItem(key, new Date().toISOString()); }
    } catch (e) { prev = ''; }
    return (S.prevSeen = prev);
  }
  function byOf(x) { return String(x.by || '').replace(/^'/, ''); }
  function atMs(x) { var t = Date.parse(x.at || ''); return isNaN(t) ? 0 : t; }
  /* עדכונים של אחרים (אבני דרך ותחומים), מהחדש לישן */
  function othersUpdates(days) {   /* בלי מספר ימים: מתחילת העבודה */
    var me = [S.me.name, S.me.role].filter(Boolean), from = days ? Date.now() - days * 864e5 : 1;
    var a = S.ms.map(function (m) { return { m: m, at: atMs(m), by: byOf(m) }; })
      .concat(S.topics.map(function (t) { return { t: t, at: atMs(t), by: byOf(t) }; }));
    return a.filter(function (x) { return x.at >= from && x.by && me.indexOf(x.by) < 0; }).sort(function (p, q) { return q.at - p.at; });
  }
  function newCount() {
    var p = Date.parse(prevSeen()), list = othersUpdates();
    return p ? list.filter(function (x) { return x.at > p; }).length : othersUpdates(7).length;
  }
  /* מד התקדמות דק בראש הבית: בוצע (מרווה) ובתהליך (לילך) מתוך כל הפעילות */
  function ownersWithTasks() { return S.people.filter(function (p) { return partsOf(p.role).length; }); }
  function needs(list) {
    var open = list.filter(function (m) { return m.status !== 'בוצע'; }).sort(byDate), f = function (fn) { return open.filter(fn); };
    return [['ask', S.me.role === HEAD ? 'מחכות לאישור שלך' : 'מחכות לאישור מנהלת האגף', f(askOpen)], ['late', 'באיחור', f(function (m) { return bucket(m) === 'late'; })],
      ['now', 'המועד השבוע, ועוד לא התחילו', f(function (m) { return bucket(m) === 'now' && m.status === 'לא התחיל'; })],
      ['who', 'בלי אחראי או בלי מועד', f(function (m) { return !owners(m).length || !when(m); })]];
  }
  function viewHome() {
    var act = S.ms.filter(active), o = prog(act);
    var nc = newCount();
    var h = pageHead('משימות דוח המבקר', '65 ההמלצות של הדוח הסופי, כל אחת עם אחראי, מועד ופעולות',
      '<a class="dk-upd' + (nc ? ' has' : '') + '" href="#/updates">' + ic('clock') + 'מה עודכן' + (nc ? '<span class="dk-badge">' + nc + '</span>' : '') + '</a>');
    h += rvBox() + daysCard(o);
    var hv = S.me.role === MERHAV ? haveList().filter(haveOpen).length : 0;
    if (hv) h += '<a class="hv-b" href="#/have">' + ic('save') + '<b>' + (hv === 1 ? 'המלצה אחת שאפשר כבר לסמן' : hv + ' המלצות שאפשר כבר לסמן') + '</b><span>לצפייה ולסימון</span></a>';
    var need = needs(act), nk = S.need && need.some(function (x) { return x[0] === S.need && (x[2].length || S.open); }) ? S.need : (need.filter(function (x) { return x[2].length; })[0] || [''])[0];
    h += '<section class="dk-sec"><div class="dk-hrow"><h2 class="dk-h">מה דורש התייחסות</h2></div><div class="need">' + need.map(function (x) {
      return '<button type="button" data-need="' + x[0] + '" class="nd-' + x[0] + (x[0] === nk ? ' on' : '') + '" aria-pressed="' + (x[0] === nk) + '"' + (x[2].length ? '' : ' disabled') + '><b>' + x[2].length + '</b><span>' + x[1] + '</span></button>';
    }).join('') + '</div>' + (nk || S.open ? rowsHtml(keepOpen(nk ? need.filter(function (x) { return x[0] === nk; })[0][2] : [], act).sort(byDate)) : '<p class="muted">אין כרגע משימות שדורשות התייחסות.</p>') + '</section>';
    h += '<section class="dk-sec"><div class="dk-hrow"><h2 class="dk-h">התקדמות לפי אחראי</h2><a href="#/mails">מיילים לאחראים</a></div><div class="ow-list">' + ownersWithTasks().map(function (p) {
      var mine = partsOf(p.role), x = prog(mine), lt = mine.filter(function (m) { return bucket(m) === 'late'; }).length;
      return '<a class="ow" href="#/p/' + S.people.indexOf(p) + '"><b>' + esc(p.name || p.role) + '</b>' + meter(x) + '<span class="n">' + x.done + ' מתוך ' + x.t + (lt ? ' <b class="warn">' + lt + ' באיחור</b>' : '') + '</span></a>';
    }).join('') + '</div></section>';
    APP.innerHTML = h; S.back = '#/';
    S.ctx = nk ? need.filter(function (x) { return x[0] === nk; })[0][2].map(function (m) { return m.id; }) : [];
    $$('[data-need]').forEach(function (b) { b.onclick = function () { S.need = b.getAttribute('data-need'); S.open = ''; render(); }; });
    return '';
  }
  /* ---- מה עודכן: מי שינה מה מתחילת העבודה, מה כבר נעשה ומה נשאר. מה שחדש מאז הכניסה הקודמת מסומן ---- */
  function updDid(c) { return c.d || c.n || (c.f && c.f.length); }
  function updBody(m) {
    var did = m.check.filter(updDid), left = m.status === 'בוצע' ? [] : m.check.filter(function (c) { return !c.d; }), own = owners(m);
    var links = function (c) { return docLink(c) + filesOf(m, c); }, rdy = function (c) { return c.l && !updDid(c); };
    left = left.filter(rdy).concat(left.filter(function (c) { return !rdy(c); }));   /* קודם מה שכבר מחכה עם מסמך */
    return '<div class="up-b" data-tk="' + esc(m.id) + '">' +
      '<div class="up-c did"><h3>מה נעשה</h3>' + (did.length || m.note ? '<ul>' + (m.note ? '<li><p>' + esc(m.note) + '</p></li>' : '') + did.map(function (c) {
        return '<li><b>' + esc(c.t) + '</b>' + (c.n ? '<p>' + esc(c.n) + '</p>' : '') + links(c) + '<small>' + (c.d ? esc(doneBy(c) || 'בוצע') : 'עוד לא סומן כבוצע') + '</small></li>';
      }).join('') + '</ul>' : '<p class="muted">עוד לא נכתב מה נעשה.</p>') + '</div>' +
      '<div class="up-c left"><h3>מה נשאר לעשות</h3>' + (left.length ? '<ul>' + left.map(function (c) {
        var mine = c.o ? c.o === S.me.role : own.indexOf(S.me.role) > -1, who = mine ? 'באחריותך' : c.o ? personName(c.o) : ownersText(m), u = c.u || m.date;
        return '<li><b>' + esc(c.t) + '</b>' + (updDid(c) ? '' : links(c)) + '<small>' + [esc(who), u ? 'עד ' + heDate(u) : ''].filter(Boolean).join(' · ') + '</small></li>';
      }).join('') + '</ul>' : '<p class="muted">לא נשארו פעולות.</p>') + '</div>' +
      '<a class="btn sm" href="#/m/' + esc(m.id) + '">לפתיחת המשימה</a></div>';
  }
  function viewUpdates() {
    var p = Date.parse(prevSeen()), list = othersUpdates(), fresh = p ? list.filter(function (x) { return x.at > p; }) : [], open = (fresh.length ? fresh : list).filter(function (x) { return x.m; }).slice(0, fresh.length ? 3 : 1);
    var h = pageHead('מה עודכן', p ? 'עדכונים של אחרים, מה נעשה ומה נשאר. מה שחדש מאז הכניסה הקודמת שלך (' + heDate(new Date(p).toISOString()) + ') מסומן.' : 'עדכונים של אחרים, מה נעשה ומה נשאר.');
    if (!list.length) { APP.innerHTML = h + '<div class="state"><b>עוד אין עדכונים מאחרים.</b></div>'; return 'מה עודכן'; }
    var day = '', ids = [];
    h += '<div class="up-list">' + list.map(function (x) {
      var dd = heDate(new Date(x.at).toISOString()), head = dd !== day ? '<h2 class="up-day">' + dd + '</h2>' : '';
      day = dd;
      var isNew = p ? x.at > p : false, body;
      if (x.m) {
        var t = topicById(x.m.topic); ids.push(x.m.id);
        body = '<details' + (open.indexOf(x) > -1 ? ' open' : '') + '><summary style="' + tStyle(t) + '"><i class="sq" aria-hidden="true"></i><span class="up-t"><b>' + (x.m.rec ? 'המלצה ' + esc(x.m.rec) + ': ' : '') + esc(ttl(x.m)) + '</b><small>' + esc(x.by) + ' · ' + esc(t ? t.name : '') + '</small></span><span class="dk-st">' + stTxt(x.m) + '</span></summary>' + updBody(x.m) + '</details>';
      } else {
        body = '<a href="#/t/' + esc(x.t.id) + '" style="' + tStyle(x.t) + '"><i class="sq" aria-hidden="true"></i><span class="up-t"><b>התחום "' + esc(x.t.name) + '"</b><small>' + esc(x.by) + ' · עדכון בפרטי התחום</small></span><span class="dk-st"></span></a>';
      }
      return head + '<div class="up-row' + (isNew ? ' new' : '') + '">' + (isNew ? '<span class="up-new">חדש</span>' : '') + body + '</div>';
    }).join('') + '</div>';
    APP.innerHTML = h;
    S.ctx = ids; S.back = '#/updates';
    return 'מה עודכן';
  }
  /* ---- מיילים: טיוטה מוכנה בתיבת המייל שלה (mailto), ונוסח מעוצב מימין לשמאל להעתקה ---- */
  function mailtoHref(emails, subj, body) {
    return 'mailto:' + emails.map(encodeURIComponent).join(',') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body.replace(/\n/g, '\r\n'));
  }
  function mailHtmlOf(text) {
    return '<div dir="rtl" style="direction:rtl;text-align:right;font-family:Arial,sans-serif;font-size:15px;line-height:1.6">' +
      text.split('\n\n').map(function (p) { return '<p dir="rtl" style="margin:0 0 12px;text-align:right">' + esc(p).replace(/\n/g, '<br>').replace(/(https?:\/\/\S+)/g, '<a href="$1">לתוכנית העבודה שלי</a>') + '</p>'; }).join('') + '</div>';
  }
  function copyRich(html, text) {
    var d = document.createElement('div');
    d.contentEditable = 'true'; d.setAttribute('dir', 'rtl');
    d.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;background:#ffffff';
    d.innerHTML = html; document.body.appendChild(d);
    var rg = document.createRange(); rg.selectNodeContents(d);
    var sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg);
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    sel.removeAllRanges(); d.remove();
    if (!ok && navigator.clipboard) { navigator.clipboard.writeText(text); ok = true; }
    return ok;
  }
  function sign() { return 'תודה,\n' + (S.me.role === MERHAV ? 'המרחב הפדגוגי · ' + S.org : (S.me.name || S.me.role) + '\n' + S.org); }
  var MERHAV = 'המרחב הפדגוגי', HEAD = 'מנהלת אגף חניכות ונוער';
  function first(p) { var a = String(p.name || '').split(' '); return /^ד"ר$/.test(a[0]) ? a[0] + ' ' + a[1] : a[0]; }
  function isPhone() { return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && innerWidth < 900); }
  /* נוסח המייל: לכל משימה מה כתוב בדוח, עד מתי ומה צריך לעשות. lvl: 2 מלא · 1 בלי נוסח הדוח · 0 כותרות ומועדים */
  function mailParts(p, list, late) {
    var one = list.length === 1;
    return { hi: 'שלום ' + first(p) + ',',
      open: late ? (one ? 'המשימה הזו מדוח המבקר עברה את המועד ועוד לא סומנה כבוצעה.' : list.length + ' משימות מדוח המבקר עברו את המועד ועוד לא סומנו כבוצעו.')
        : 'הדוח הסופי של המבקר על בתי הספר לנוער כולל 65 המלצות. ' + (one ? 'המשימה הזו באחריותך.' : list.length + ' מהן באחריותך.') + ' יש להשלים את כל המשימות עד ' + heDate(S.deadline) + ', לקראת הדיון אצל המנכ"ל.',
      end: 'אם האחריות או המועד לא מתאימים, או שמשהו מעכב, אפשר להשיב למייל הזה ונעדכן.' };
  }
  function steps(m) { return m.check.filter(function (c) { return !c.d; }).map(function (c) { var x = [c.o && !m.part ? 'אחריות: ' + personName(c.o) : '', c.u ? 'עד ' + heDate(c.u) : ''].filter(Boolean).join(', '); return c.t + (x ? ' (' + x + ')' : '') + (c.n ? '\nהערה: ' + c.n : ''); }); }
  function mailText(p, list, late, lvl) {
    var x = mailParts(p, list, late);
    return x.hi + '\n\n' + x.open + '\n\n' + list.map(function (m) {
      var s = steps(m);
      return (m.rec ? 'המלצה ' + m.rec + ': ' : '') + ttl(m) + '\nמועד: ' + (when(m) || 'טרם נקבע') +
        (lvl > 1 && isAudit(m) ? '\nמה כתוב בדוח: ' + m.step : '') +
        (lvl > 0 && s.length ? '\nמה צריך לעשות:\n' + s.map(function (t) { return '- ' + t.replace(/\n/g, '\n  '); }).join('\n') : '') +
        (lvl > 0 && m.partners ? '\nיחד עם: ' + m.partners : '');
    }).join('\n\n') + '\n\n' + (p.link ? (list.length === 1 ? 'לעדכון המשימה:\n' + p.link + '&m=' + list[0].id : 'לכל המשימות שלי:\n' + p.link) + '\n\n' : '') + x.end + '\n\n' + sign();
  }
  function mailBtn(href, text) { return '<table role="presentation" cellpadding="0" cellspacing="0" dir="rtl" style="margin:8px 0 0"><tr><td bgcolor="#26505E" style="border-radius:8px;padding:9px 18px"><a href="' + esc(href) + '" style="color:#ffffff;font-weight:bold;text-decoration:none">' + text + '</a></td></tr></table>'; }
  function mailRich(p, list, late) {
    var x = mailParts(p, list, late), P = function (t) { return '<p dir="rtl" style="margin:0 0 12px;text-align:right">' + esc(t).replace(/\n/g, '<br>') + '</p>'; };
    return '<div dir="rtl" style="direction:rtl;text-align:right;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#243B42">' + P(x.hi) + P(x.open) +
      list.map(function (m) {
        var s = steps(m);
        return '<div dir="rtl" style="text-align:right;margin:0 0 16px;padding:0 12px 0 0;border-right:3px solid #26505E"><b style="font-size:16px;color:#26505E">' + (m.rec ? 'המלצה ' + esc(m.rec) + ': ' : '') + esc(ttl(m)) + '</b><br><b>מועד:</b> ' + esc(when(m) || 'טרם נקבע') +
          (isAudit(m) ? '<br><b>מה כתוב בדוח:</b> ' + esc(m.step) : '') +
          (s.length ? '<br><b>מה צריך לעשות:</b><ul dir="rtl" style="margin:4px 0;padding:0 20px 0 0;text-align:right">' + s.map(function (t) { return '<li>' + esc(t).replace(/\n/g, '<br>') + '</li>'; }).join('') + '</ul>' : '<br>') +
          (m.partners ? '<b>יחד עם:</b> ' + esc(m.partners) : '') + (p.link ? mailBtn(p.link + '&m=' + m.id, 'לעדכון המשימה') : '') + '</div>';
      }).join('') + (p.link && list.length > 1 ? mailBtn(p.link, 'לכל המשימות שלי') + '<br>' : '') +
      P(x.end) + P(sign()) + '</div>';
  }
  /* כפתור: בטלפון mailto אמיתי שנבנה בציור. במחשב: הנוסח המעוצב מועתק ואז נפתחת טיוטת Gmail מ-merhav (לשאר: mailto) */
  var MAILS = [];
  function mailBtns(p, list, late, label) {
    var subj = 'דוח המבקר: ' + (list.length === 1 ? ttl(list[0]) : list.length + ' משימות ' + (late ? 'שעבר המועד שלהן' : 'באחריותך'));
    var lvl = 2, body = mailText(p, list, late, 2);
    while (lvl > 0 && encodeURIComponent(body).length > 14000) body = mailText(p, list, late, --lvl);
    var i = MAILS.push({ text: mailText(p, list, late, 2), html: mailRich(p, list, late), to: p.email, subj: subj }) - 1;
    var href = mailtoHref([p.email], subj, body), gm = !isPhone() && S.me.role === MERHAV;
    return '<span class="mailbtns"><a class="btn sm" ' + (gm ? 'data-gmail="' + i + '" ' : '') + 'href="' + esc(href) + '">' + ic('mail') + esc(label) + '</a>' +
      '<button type="button" class="linkbtn" data-copymail="' + i + '">העתקת הנוסח</button></span>' +
      (isPhone() && lvl < 2 ? '<small class="mail-n">' + (lvl ? 'בטלפון המייל נפתח בלי הציטוט מהדוח.' : 'הרשימה ארוכה, ולכן בטלפון נפתחים רק הכותרות והמועדים.') + ' לפירוט המלא: "העתקת הנוסח" והדבקה.</small>' : '');
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('[data-gmail]'), b = e.target.closest && e.target.closest('[data-copymail]');
    if (!g && !b) return;
    var x = MAILS[+(g || b).getAttribute(g ? 'data-gmail' : 'data-copymail')]; if (!x) return;
    var ok = copyRich(x.html, x.text);
    if (g) {
      e.preventDefault();
      window.open('https://mail.google.com/mail/?authuser=merhav@pedagogiamh.co.il&view=cm&fs=1&to=' + encodeURIComponent(x.to) + '&su=' + encodeURIComponent(x.subj), '_blank');
      toast(ok ? 'הנוסח הועתק. לוחצים בגוף המייל ומדביקים (Ctrl+V).' : 'הטיוטה נפתחה, אבל ההעתקה לא הצליחה. לוחצים "העתקת הנוסח".');
    } else toast(ok ? 'הנוסח המלא הועתק' : 'ההעתקה לא הצליחה');
  });

  /* ---- הפעולות של כניסת המרחב, ומה כבר קיים ואפשר לסמן. המלצות עם אותה פעולה מאוחדות לשורה אחת ---- */
  var ME_DOC = [4, 7, 9, 13, 15, 18, 22, 28, 29, 31, 33, 34, 35, 48, 54, 55, 61], ME_SYS = [27, 36, 37, 49, 50], ME_JOIN = { 30: 15, 23: 22 }, ME_LAW = [];
  function byRec(n) { for (var i = 0; i < S.ms.length; i++) if (S.ms[i].rec === String(n)) return S.ms[i]; return null; }
  function haveList() { return S.have.map(function (x) { return { m: byRec(x[0]), st: x[1], has: x[2], miss: x[3] }; }).filter(function (x) { return x.m; }); }
  function haveOpen(x) { return x.m.status === 'לא התחיל' || (x.st === 'בוצע' && x.m.status === 'בתהליך'); }
  function US() { return 'מה ' + (S.usName || 'המרחב הפדגוגי') + ' יכולה לעשות'; }
  /* השורה יורדת מהרשימה כשהמרחב סימן פעולה באותה המלצה (גם אם אינה על שמו), ואין תת-משימה פתוחה על שמו. הוחזרה, היא חוזרת */
  function usBySub(m) {
    var did = function (c) { return c.d && (c.o === MERHAV || c.k === MERHAV || (!c.k && !!c.w && c.w === personName(MERHAV))); };
    return m.check.some(did) && !m.check.some(function (c) { return c.o === MERHAV && !c.d; });
  }
  function meList() {
    return S.ms.filter(function (m) { return m.us && m.rec !== '2' && !ME_JOIN[m.rec]; }).map(function (m) {
      var n = +m.rec, all = [m]; Object.keys(ME_JOIN).forEach(function (k) { var o = byRec(k); if (ME_JOIN[k] === n && o) all.push(o); });
      return { m: m, all: all, sub: usBySub(m), done: !!m.usDone || usBySub(m), due: ME_LAW.indexOf(n) > -1 ? '2027-01-05' : (m.date || '9999-12-31'), kind: ME_DOC.indexOf(n) > -1 ? 'doc' : ME_SYS.indexOf(n) > -1 ? 'sys' : 'data' };
    }).sort(function (a, b) { return a.due.localeCompare(b.due) || a.m.rec - b.m.rec; });
  }
  function viewHave() { return viewMe({ q: { k: 'have' } }); }
  function viewMe(r) {
    var all = meList(), have = haveList(), k = r.q.k || 'now', tabs = [['now', 'הכי דחוף'], ['doc', 'לכתוב טיוטה'], ['data', 'להוציא נתונים'], ['sys', 'מערכת והדגמה']];
    var inTab = function (x, t) { return t === 'now' ? x.due <= '2027-01-14' : x.kind === t; };
    var cnt = function (t) { return t === 'have' ? have.filter(haveOpen).length : all.filter(function (x) { return inTab(x, t) && !x.done; }).length; };
    var h = k === 'have' ? pageHead('מה אפשר כבר לסמן', 'המלצות שכבר יש להן בסיס במערכות שלנו. לחיצה על הכפתור מעדכנת את המצב ואת מד ההתקדמות.') : pageHead(US(), 'פעולות שאפשר לקדם בלי לחכות לאחראים. בוצעו ' + all.filter(function (x) { return x.done; }).length + ' מתוך ' + all.length);
    if (k !== 'have') h += '<div class="seg" role="group" aria-label="סוג הפעולה">' + tabs.map(function (t) { var on = t[0] === k; return '<a href="#/me?k=' + t[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + t[1] + ' <span class="c">' + cnt(t[0]) + '</span></a>'; }).join('') + '</div>';
    if (k === 'have') {
      h += '<ul class="me-list">' + have.map(function (x) {
        return '<li><a class="me-t" href="#/m/' + esc(x.m.id) + '"><b>המלצה ' + esc(x.m.rec) + ': ' + esc(x.m.task) + '</b></a><p><b>כבר קיים:</b> ' + esc(x.has) + '</p><p><b>עוד חסר:</b> ' + esc(x.miss) + '</p>' +
          (haveOpen(x) ? '<button type="button" class="btn sm" data-mark="' + esc(x.m.id) + '" data-to="' + esc(x.st) + '">לסמן "' + esc(x.st) + '"</button>' : '<div class="me-ok">' + stTxt(x.m) + '</div>') + '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<ul class="me-list">' + all.filter(function (x) { return !x.sub && inTab(x, k); }).map(function (x) {
        var m = x.m;
        return '<li' + (x.done ? ' class="on"' : '') + '><label><input type="checkbox" data-me="' + esc(m.id) + '"' + (x.done ? ' checked' : '') + (S.me.role === MERHAV ? '' : ' disabled') + '><b>' + esc(m.us) + '</b></label>' +
          '<div class="me-s">' + (x.due < '9999' ? 'עד ' + heDate(x.due) + ' · ' : '') + 'בשביל ' + esc(ownersText(m) || 'מי שיהיה אחראי') + ' · <a href="#/m/' + esc(m.id) + '">המלצ' + (x.all.length > 1 ? 'ות ' + x.all.map(function (y) { return y.rec; }).join(' ו-') : 'ה ' + esc(m.rec)) + ': ' + esc(m.task) + '</a></div>' + x.all.map(askTag).join('') + '</li>';
      }).join('') + '</ul>';
    }
    APP.innerHTML = h; S.back = k === 'have' ? '#/have' : '#/me?k=' + k;
    S.ctx = (k === 'have' ? have : all.filter(function (x) { return !x.sub && inTab(x, k); })).map(function (x) { return x.m.id; });
    function send(el, d) { el.disabled = true; api('ms', d).then(function (res) { if (!res.ok) { toast(ERR[res.error] || ERR.server); return render(); } take(res); toast('נשמר'); render(); }); }
    $$('[data-me]').forEach(function (c) { c.onchange = function () { send(c, { id: c.getAttribute('data-me'), usDone: c.checked }); }; });
    $$('[data-mark]').forEach(function (b) { b.onclick = function () { send(b, { id: b.getAttribute('data-mark'), status: b.getAttribute('data-to') }); }; });
    return k === 'have' ? 'מה אפשר כבר לסמן' : US();
  }
  /* ---- מיילים לאחראים: מייל אחד לכל אחראי, עם כל המשימות הפתוחות שלו ומה צריך לעשות בכל אחת ---- */
  function viewMails(r) { return mailsPage(r, false); }
  function viewLate(r) { return mailsPage(r, true); }
  function mailsPage(r, late) {
    MAILS = [];
    var ids = [], h = pageHead(late ? 'תזכורות למי שבאיחור' : 'מיילים לאחראים', 'מייל אחד לכל אחראי, עם המועד והפעולות של כל משימה');
    h += '<div class="seg" role="group" aria-label="איזה מייל"><a href="#/mails" aria-pressed="' + !late + '"' + (late ? '' : ' class="on"') + '>כל המשימות הפתוחות</a><a href="#/late" aria-pressed="' + late + '"' + (late ? ' class="on"' : '') + '>רק באיחור</a></div>';
    h += '<p class="hint late-hint">' + (isPhone() ? 'הכפתור פותח טיוטה באפליקציית המייל. לפני השליחה בודקים בשורת "מאת" שהמייל יוצא מ-merhav.' : 'הכפתור פותח טיוטה ומעתיק את הנוסח. מדביקים בגוף המייל עם Ctrl+V. שום מייל לא נשלח לבד.') + '</p>';
    var body = S.people.map(function (p) {
      var list = partsOf(p.role).filter(function (m) { return active(m) && m.status !== 'בוצע' && (!late || bucket(m) === 'late'); });
      list.sort(function (a, b) { return String(a.date || '9').localeCompare(String(b.date || '9')) || a.rec - b.rec; });
      if (!list.length) return '';
      list.forEach(function (m) { ids.push(m.id); });
      return '<section class="late-p"><div class="lp-head"><h2>' + esc(p.name || p.role) + ' <small>' + esc(p.role) + '</small></h2>' + (p.email ? mailBtns(p, list, late, 'מייל ל' + first(p)) : '<span class="tag grey">אין מייל במערכת</span>') + '</div>' +
        '<details class="lp-d"><summary>' + (list.length === 1 ? 'משימה אחת' : list.length + ' משימות') + '</summary><ol class="lp-ms">' + list.map(function (m) { return '<li><a href="#/m/' + esc(m.id) + '">' + esc(ttl(m)) + '</a><span class="lp-sub">' + (m.rec ? 'המלצה ' + esc(m.rec) + ' · ' : '') + 'מועד ' + esc(when(m)) + '</span></li>'; }).join('') + '</ol></details></section>';
    }).join('');
    APP.innerHTML = h + (body ? '<div class="late-list">' + body + '</div>' : '<div class="state"><b>' + (late ? 'אין משימות באיחור.' : 'אין משימות פתוחות.') + '</b></div>');
    S.ctx = ids; S.back = late ? '#/late' : '#/mails';
    return 'מיילים לאחראים';
  }
  /* מייל על משימה אחת, במסך המשימה */
  function msMailBtn(m) {
    if (!S.me.admin || !m.id) return '';
    MAILS = [];
    var ps = owners(m).concat(m.check.map(function (c) { return c.o || ''; })).filter(function (r, i, a) { return r && r !== S.me.role && a.indexOf(r) === i; }).map(person).filter(function (p) { return p && p.email; });
    return ps.length ? '<div class="msmail">' + ps.map(function (p) { var x = part(m, p.role); return mailBtns(p, [x], bucket(x) === 'late', 'מייל ל' + first(p)); }).join('') + '</div>' : '';
  }
  /* ---- דשבורד של אחראי: מה חסר, מה באיחור, מה השבוע, מה הושלם ---- */
  /* משימה פתוחה נשארת במקומה גם אם הסימון האחרון העביר אותה לרשימה אחרת */
  function keepOpen(cur, all) { return !S.open || cur.some(function (m) { return m.id === S.open; }) ? cur.slice() : cur.concat(all.filter(function (m) { return m.id === S.open; })); }
  function dash(list, whose) {
    var act = list.filter(active), left = act.filter(function (m) { return m.status !== 'בוצע'; }), b = function (k) { return left.filter(function (m) { return bucket(m) === k; }); };
    var T = [['left', 'מה חסר', left], ['late', 'באיחור', b('late')], ['now', 'השבוע', b('now')], ['done', 'הושלם', act.filter(function (m) { return m.status === 'בוצע'; })]];
    var bk = left.filter(isBack); if (bk.length) T.unshift(['back', 'הוחזרו עם הערה', bk]);
    var k = T.some(function (t) { return t[0] === S.dash; }) ? S.dash : T[0][0], cur = T.filter(function (t) { return t[0] === k; })[0][2];
    cur = keepOpen(cur, act).sort(byDate);
    S.ctx = cur.map(function (m) { return m.id; });
    return '<div class="need">' + T.map(function (t) { return '<button type="button" data-dash="' + t[0] + '" class="nd-' + t[0] + (t[0] === k ? ' on' : '') + '" aria-pressed="' + (t[0] === k) + '"><b>' + t[2].length + '</b><span>' + t[1] + '</span></button>'; }).join('') + '</div>' +
      (cur.length ? rowsHtml(cur, { noWho: true, whose: whose }) : '<div class="state"><b>' + { left: 'כל המשימות הושלמו.', late: 'אין משימות באיחור.', now: 'אין משימות שהמועד שלהן השבוע.', done: 'עוד לא סומנו משימות שהושלמו.' }[k] + '</b></div>');
  }
  function bindDash() { $$('[data-dash]').forEach(function (b) { b.onclick = function () { S.dash = b.getAttribute('data-dash'); S.open = ''; render(); }; }); }
  /* ---- המשימות שלי ---- */
  function viewMine() {
    var list = myList(), led = S.topics.filter(leads);
    var h = pageHead('המשימות שלי', list.length ? list.filter(function (m) { return m.status !== 'בוצע'; }).length + ' פתוחות מתוך ' + list.length : '') + (list.length ? daysCard(prog(list)) : '');
    var noGoal = led.filter(function (t) { return !t.goal; });
    if (noGoal.length) h += noGoal.map(function (t) {
      return '<a class="nudge" href="#/te/' + esc(t.id) + '" style="' + tStyle(t) + '">' + ic('flag') + '<span><b>התחום "' + esc(t.name) + '" עוד בלי מטרה.</b> לחיצה כדי לכתוב אותה.</span></a>';
    }).join('');
    if (led.length) h += '<div class="ledrow">' + led.map(function (t) { return '<a class="chip" href="#/t/' + esc(t.id) + '" style="' + tStyle(t) + '"><i class="dot"></i>' + esc(t.name) + '</a>'; }).join('') + '</div>';
    if (!list.length && !led.length) h += '<div class="state"><b>עדיין לא שויכו אליך משימות.</b></div>';
    else if (!list.length) h += '<p class="muted">עדיין אין משימות על שמך. מוסיפים משימות במסך התחום.</p>';
    else h += dash(list);
    S.back = location.hash || '#/';
    APP.innerHTML = h; bindDash();
    return 'המשימות שלי';
  }

  /* ---- לוח המשימות: כפתור לכל תחום, ומתחתיו כל המשימות שלו עם אחראי ומועד ---- */
  function viewBoard(r) {
    var f = S.f, keys = ['st', 't', 'p'];
    if (keys.some(function (k) { return r.q[k] != null; })) { keys.forEach(function (k) { f[k] = r.q[k] || ''; }); f.q = ''; history.replaceState(null, '', '#/board'); lastHash = '#/board'; }
    else if (!S.boardSeen) f.t = S.topics.length ? S.topics[0].id : '';
    S.boardSeen = 1;
    var sel = function (v, l, cur) { return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(l) + '</option>'; };
    function tab(id, name, list, st) { var o = prog(list); return '<button type="button" class="dom' + (f.t === id ? ' on' : '') + '" data-t="' + esc(id) + '" aria-pressed="' + (f.t === id) + '" style="' + st + '"><b>' + esc(name) + '</b><span>' + o.done + ' מתוך ' + o.t + ' בוצעו</span></button>'; }
    var h = pageHead('לוח המשימות', 'בוחרים תחום. לחיצה על משימה פותחת את הפעולות שלה.', S.me.admin && f.t ? '<a class="btn ghost" href="#/new/' + esc(f.t) + '">' + ic('plus') + 'משימה חדשה</a>' : '');
    h += '<div class="doms" role="group" aria-label="תחומים">' + S.topics.map(function (t) { return tab(t.id, t.name.replace(/^פרק \d+ · /, ''), msOf(t.id), tStyle(t)); }).join('') + tab('', 'כל המשימות', S.ms, '--tc:#26505E;--ts:#E4EEF0') + '</div>';
    h += '<div class="filters" role="search"><input type="search" id="fq" placeholder="מספר המלצה או מילה" aria-label="חיפוש בלוח" value="' + esc(f.q) + '">' +
      '<select id="fp" aria-label="אחראי">' + sel('', 'כל האחראים', f.p) + sel('-', 'בלי אחראי', f.p) + S.people.map(function (p) { return sel(p.role, p.name || p.role, f.p); }).join('') + '</select>' +
      '<select id="fst" aria-label="מצב">' + [['', 'כל המצבים'], ['late', 'באיחור'], ['now', 'בשבוע הקרוב'], ['none', 'לא התחיל'], ['run', 'בתהליך'], ['done', 'בוצע']].map(function (x) { return sel(x[0], x[1], f.st); }).join('') + '</select></div><div id="blist"></div>';
    APP.innerHTML = h; S.back = '#/board';
    function draw() {
      var q = f.q.trim(), n = recOf(q), list = S.ms.filter(function (m) {
        if (f.t && !n && m.topic !== f.t) return false;
        if (f.p === '-' ? owners(m).length : (f.p && owners(m).indexOf(f.p) < 0 && !isSub(m, f.p))) return false;
        if ((f.st === 'late' || f.st === 'now') && bucket(m) !== f.st) return false;
        if (f.st && { run: 'בתהליך', none: 'לא התחיל', done: 'בוצע' }[f.st] && m.status !== { run: 'בתהליך', none: 'לא התחיל', done: 'בוצע' }[f.st]) return false;
        return !q || (n && String(m.rec) === n) || [m.task, m.step, m.note, m.partners].join(' ').indexOf(q) > -1;
      });
      list = keepOpen(list, S.ms).sort(byDate);
      S.ctx = list.map(function (m) { return m.id; });
      $('#blist').innerHTML = list.length ? rowsHtml(list) : '<div class="state"><b>אין משימות שמתאימות לבחירה.</b></div>';
    }
    $('#fq').oninput = function () { S.open = ''; f.q = this.value; draw(); };
    $('#fp').onchange = function () { S.open = ''; f.p = this.value; draw(); };
    $('#fst').onchange = function () { S.open = ''; f.st = this.value; draw(); };
    $$('[data-t]').forEach(function (b) { b.onclick = function () { f.t = b.getAttribute('data-t'); S.open = ''; render(); }; });
    draw();
    return 'לוח המשימות';
  }

  /* ---- תחום: שער צבעוני, טבעת התקדמות, ציר שנה, ומשימות מקופלות ---- */
  function ring(pct) {
    var R = 34, C = 2 * Math.PI * R;
    return '<svg class="ring" viewBox="0 0 80 80" role="img" aria-label="' + pct + '% בוצע"><circle cx="40" cy="40" r="' + R + '" class="rbg"/>' +
      '<circle cx="40" cy="40" r="' + R + '" class="rfg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pct / 100)).toFixed(1) + '" style="--c:' + C.toFixed(1) + '"/>' +
      '<text x="40" y="46" text-anchor="middle">' + pct + '%</text></svg>';
  }
  function viewTopic(r) {
    var t = topicById(r.id);
    if (!t) { APP.innerHTML = '<div class="state"><b>הפרק לא נמצא.</b></div>'; return ''; }
    var list = msOf(t.id), by = {}, order = [], ids = [], o = prog(list);
    list.forEach(function (m) { var k = m.ch || '-'; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(m); });
    var h = pageHead(esc(t.name), o.done + ' מתוך ' + o.t + ' בוצעו', canEditTopic(t) ? '<a class="btn ghost" href="#/new/' + esc(t.id) + '">' + ic('plus') + 'משימה חדשה</a>' : '') + meter(o, 'big');
    h += order.map(function (k) {
      var x = by[k], d = x.filter(function (m) { return m.status === 'בוצע'; }).length;
      x.forEach(function (m) { ids.push(m.id); });
      return '<details class="tgrp"' + (order.length <= 3 ? ' open' : '') + '><summary><span class="tn">' + (k === '-' ? 'משימות נוספות' : esc(k) + ' · ' + esc(S.subs[k] || '')) + '</span><span class="tsum">' + (x.length === 1 ? 'משימה אחת' : x.length + ' משימות') + ' · ' + d + ' בוצעו</span></summary>' + rowsHtml(x) + '</details>';
    }).join('');
    APP.innerHTML = h; S.ctx = ids; S.back = '#/t/' + t.id;
    return t.name;
  }
  function ownerOptions(sel, withNone) {
    return (withNone ? '<option value="">— בלי אחראי —</option>' : '') + S.people.map(function (p) {
      return '<option value="' + esc(p.role) + '"' + (sel === p.role ? ' selected' : '') + '>' + esc(p.name ? p.name + ' · ' + p.role : p.role) + '</option>';
    }).join('');
  }
  function fld(lb, input, id, hint) { return '<div class="fld"><label class="lb" for="' + id + '">' + esc(lb) + '</label>' + input + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>'; }
  function roField(lb, v, cls) { return '<div class="fld"><span class="lb">' + esc(lb) + '</span><div class="ro' + (cls ? ' ' + cls : '') + '">' + (v ? esc(v) : '<span class="muted">—</span>') + '</div></div>'; }
  function watchDirty(form, dk) { $$('[data-f]', form).forEach(function (i) { var f = function () { S.dirty[dk] = 1; }; i.addEventListener('input', f); i.addEventListener('change', f); }); }

  /* ---- משימה: עדכון מהיר (סטטוס + תוכנית ועדכונים), ופרטים מלאים למי שאחראי/ת על התחום ---- */
  function viewMs(r) {
    var isNew = r.name === 'new', t, m;
    if (isNew) {
      t = topicById(r.id);
      if (!t || !canEditTopic(t)) { location.hash = '#/'; return ''; }
      m = { id: '', topic: t.id, task: r.q.task || '', step: '', owner: t.owner, co: [], partners: '', from: '', to: '', kpi: '', status: 'לא התחיל', note: '', src: '' };
    } else {
      m = msById(r.id); t = m && topicById(m.topic);
      if (!m) { APP.innerHTML = '<a class="back" href="' + esc(S.back) + '">' + ic('back') + 'חזרה</a><div class="state"><b>המשימה לא נמצאה.</b></div>'; return ''; }
    }
    var edit = canEditMs(t, m), lead = S.me.admin || (t && leads(t)), adm = S.me.admin, aud = isAudit(m);
    var pos = isNew ? -1 : S.ctx.indexOf(m.id), prevId = pos > 0 ? S.ctx[pos - 1] : '', nextId = pos > -1 && pos < S.ctx.length - 1 ? S.ctx[pos + 1] : '';
    var h = '<div class="mnav"><a class="back" href="' + esc(isNew ? '#/t/' + t.id : S.back) + '">' + ic('back') + 'חזרה</a>' +
      (pos > -1 && S.ctx.length > 1 ? '<span class="pos">' + (pos + 1) + ' מתוך ' + S.ctx.length + '</span>' +
        '<span class="pn">' + (prevId ? '<a class="icon-btn" href="#/m/' + esc(prevId) + '" aria-label="הקודמת">' + ic('back') + '</a>' : '') +
        (nextId ? '<a class="icon-btn" href="#/m/' + esc(nextId) + '" aria-label="הבאה">' + ic('next') + '</a>' : '') + '</span>' : '') + '</div>';
    h += '<a class="band" href="#/t/' + esc(t.id) + '" style="' + tStyle(t) + '"><i class="dot"></i>' + esc(t.name) + '</a>';
    h += '<div class="mhead"><h1>' + (isNew ? 'משימה חדשה' : esc(ttl(m))) + '</h1>' + (isNew ? '' : askTag(m)) +
      (!isNew && !aud && m.step && m.task ? '<div class="meta">משימה: ' + esc(m.task) + '</div>' : '') +
      (aud ? '<div class="tags">' + auditTag(m) + (m.sev ? '<span class="tag ' + sevCls(m.sev) + '">' + esc(m.sev) + '</span>' : '') + '</div>' : '') + '</div>';
    if (aud && isNew) h += '<div class="card recq"><h2 class="sec">מה כתוב בדוח</h2><p>' + esc(m.step) + '</p><small>פרק ' + esc(m.ch) + ' · ' + esc(S.subs[m.ch] || '') + '</small></div>';
    if (m.us && isNew) h += '<div class="card usc"><h2 class="sec">' + ic('flag') + US() + '</h2><p>' + esc(m.us) + '</p></div>';

    if (!isNew) h += '<p class="mwho"><b>אחריות:</b> ' + (esc(ownersText(m)) || 'בלי אחראי') + ' · <b>עד:</b> ' + (esc(when(m)) || 'בלי מועד') + ' · ' + mark(m) + '</p><div class="card tk-b" id="qc" data-tk="' + esc(m.id) + '">' + taskBody(m) + '</div>' + msMailBtn(m);
    if (!edit) { APP.innerHTML = h; return ttl(m); }
    if (!isNew) h += '<details class="card more" id="med"' + (S.dirty[m.id] || r.q.edit ? ' open' : '') + '><summary>עריכת המשימה: מועד, אחראים ופרטים</summary>';
    var uid = m.id || 'new';
    h += '<form id="mform" class="mform" data-dk="' + esc(uid) + '" novalidate>';
    /* 1. סטטוס — כפתורים גדולים */
    if (isNew) h += '<fieldset class="card stpick"><legend>מה המצב?</legend><div class="stbtns">' + STATUSES.map(function (s) {
      return '<label class="' + ST_CLASS[s] + (m.status === s ? ' on' : '') + '"><input type="radio" name="st" value="' + esc(s) + '" data-f="status"' + (m.status === s ? ' checked' : '') + '><i aria-hidden="true"></i>' + esc(s) + '</label>';
    }).join('') + '</div></fieldset>';
    if (isNew) h += '<fieldset class="card ckl"><legend>הפעולות</legend><div id="ckl">' + (m.check || []).map(function (c, i) { return ckItem(c, i); }).join('') + '</div>' +
      '<button type="button" class="btn ghost" id="ckadd">' + ic('plus') + 'הוספת פעולה</button></fieldset>';
    h += '<div class="card">' + fld('מועד', '<input type="date" id="mdt" data-f="date" value="' + esc(m.date) + '">', 'mdt') + '</div>';
    /* 3. פרטי המשימה */
    var detailsOpen = isNew || (lead && !msFilled(m));
    h += '<details class="card more"' + (detailsOpen ? ' open' : '') + '><summary>אחראים ופרטים נוספים</summary>';
    if (aud) {
      h += (adm ? fld('המשימה (נושא בדוח)', '<input type="text" id="mt" data-f="task" value="' + esc(m.task) + '" maxlength="300">', 'mt') +
        fld('ההמלצה', '<textarea id="ms" data-f="step" rows="4" maxlength="1200">' + esc(m.step) + '</textarea>', 'ms') +
        (m.us == null || S.me.role !== MERHAV ? '' : fld(US() + ' (מוצג גם למנהלת האגף, לא לאחראים)', '<textarea id="mus" data-f="us" rows="2" maxlength="600">' + esc(m.us) + '</textarea>', 'mus')) +
        fld('התייחסות המינהל', '<textarea id="mr" data-f="resp" rows="3" maxlength="2000">' + esc(m.resp) + '</textarea>', 'mr')
        : (m.resp ? roField('התייחסות המינהל', m.resp) : ''));
    } else if (lead) {
      h += fld('משימה', '<input type="text" id="mt" data-f="task" value="' + esc(m.task) + '" maxlength="300" placeholder="למשל: הכשרת רכזי חניכות">', 'mt') +
        fld('אבן דרך', '<textarea id="ms" data-f="step" rows="2" maxlength="600" placeholder="צעד אחד: מה יקרה">' + esc(m.step) + '</textarea>', 'ms');
    } else h += roField('משימה', m.task) + roField('אבן דרך', m.step);
    if (lead) {
      h += fld('אחראי/ת', '<select id="mw" data-f="owner">' + ownerOptions(m.owner, true) + '</select>', 'mw') +
        '<fieldset class="fld cobox"><legend class="lb">אחראים נוספים</legend><div class="cos">' + S.people.map(function (p, i) {
          return '<label><input type="checkbox" data-co value="' + esc(p.role) + '"' + (m.co.indexOf(p.role) > -1 ? ' checked' : '') + '>' + esc(p.name || p.role) + '</label>';
        }).join('') + '</div></fieldset>';
    } else h += roField('אחראים', ownersText(m));
    h += fld('שותפים', '<input type="text" id="mp" data-f="partners" value="' + esc(m.partners) + '" maxlength="400" placeholder="מחלקות, ממונים, רשתות, גופים חיצוניים">', 'mp');
    if (adm && !isNew) h += fld('העברה לפרק אחר', '<select id="mv" data-f="moveTo">' + S.topics.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === m.topic ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>', 'mv');
    h += '</details>';
    h += '<div class="btns sticky-save"><button type="submit" class="btn">' + ic('save') + (isNew ? 'הוספה' : 'שמירה') + '</button>' +
      (nextId ? '<button type="submit" class="btn ghost" data-next>' + 'שמירה ומעבר לבאה' + '</button>' : '') +
      (!isNew && lead && !aud ? '<button type="button" class="btn ghost danger" id="mdel">' + ic('trash') + 'מחיקה</button>' : '') +
      (m.at ? '<span class="saved-line">נשמר ' + heDate(m.at) + (m.by ? ' · ' + esc(m.by) : '') + '</span>' : '') + '</div></form>' + (isNew ? '' : '</details>');
    APP.innerHTML = h;
    bindMsForm(m, t, isNew, nextId);
    return isNew ? 'משימה חדשה' : (ttl(m));
  }
  function kv(k, v) { return '<dt>' + esc(k) + '</dt><dd>' + (v ? esc(v) : '<span class="empty-v">—</span>') + '</dd>'; }
  function ckItem(c, i) {
    return '<div class="ck"' + (i == null ? '' : ' data-i="' + i + '"') + '>' +
      '<textarea class="ckt" rows="1" maxlength="200" placeholder="מה צריך לעשות" aria-label="פעולה">' + esc(c.t) + '</textarea>' +
      '<button type="button" class="icon-btn ckdel" aria-label="מחיקת הסעיף">' + ic('trash') + '</button></div>';
  }
  function bindCk(ckl, dk) {
    function fit(x) { x.style.height = 'auto'; x.style.height = x.scrollHeight + 2 + 'px'; }
    ckl.addEventListener('input', function (e) { if (e.target.classList.contains('ckt')) fit(e.target); S.dirty[dk] = 1; });
    $('#ckadd').onclick = function () { ckl.insertAdjacentHTML('beforeend', ckItem({ t: '', d: false })); S.dirty[dk] = 1; $('.ck:last-child .ckt', ckl).focus(); };
    ckl.addEventListener('click', function (e) { var b = e.target.closest('.ckdel'); if (b) { b.parentNode.remove(); S.dirty[dk] = 1; } });
  }
  function bindMsForm(m, t, isNew, nextId) {
    var form = $('#mform'), dk = m.id || 'new';
    watchDirty(form, dk);
    $$('[data-co]', form).forEach(function (c) { c.addEventListener('change', function () { S.dirty[dk] = 1; }); });
    var ckl = $('#ckl');
    if (ckl) bindCk(ckl, dk);
    $$('.stbtns input', form).forEach(function (r) { r.onchange = function () { $$('.stbtns label', form).forEach(function (l) { l.classList.toggle('on', $('input', l).checked); }); S.dirty[dk] = 1; }; });
    var goNext = false;
    var nb = $('[data-next]', form); if (nb) nb.onclick = function () { goNext = true; };
    var sb = $('button[type=submit]:not([data-next])', form); if (sb) sb.onclick = function () { goNext = false; };
    var del = $('#mdel');
    if (del) del.onclick = function () {
      if (!confirm('למחוק את המשימה?')) return;
      api('msdel', { id: m.id }).then(function (res) { if (!res.ok) return toast(ERR[res.error] || ERR.server); delete S.dirty[dk]; take(res); toast('נמחק'); location.hash = '#/t/' + t.id; });
    };
    form.onsubmit = function (e) {
      e.preventDefault();
      var g = function (f) { var i = $('[data-f=' + f + ']', form); return i ? i.value : null; };
      var st = $('[data-f=status]:checked', form);
      var data = { partners: g('partners') }; if (st) data.status = st.value;
      ['task', 'step', 'resp', 'us', 'date', 'owner', 'moveTo'].forEach(function (f) { var v = g(f); if (v != null) data[f] = v; });
      if ($('[data-co]', form)) data.co = $$('[data-co]', form).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (ckl) data.check = $$('.ck', ckl).map(function (c) { return { t: $('.ckt', c).value.replace(/\s+/g, ' ').trim(), d: false }; }).filter(function (c) { return c.t; });
      if (isNew && !String(data.task || '').trim() && !String(data.step || '').trim()) { toast(ERR.empty); return; }
      if (data.moveTo === m.topic) delete data.moveTo;
      if (isNew) data.topic = t.id; else data.id = m.id;
      var was = m.status, btns = $$('button', form); btns.forEach(function (b) { b.disabled = true; });
      api('ms', data).then(function (res) {
        btns.forEach(function (b) { b.disabled = false; });
        if (!res.ok) { toast(ERR[res.error] || ERR.server); return; }
        delete S.dirty[dk]; take(res);
        var doneNow = data.status === 'בוצע' && was !== 'בוצע';
        toast(doneNow ? 'נשמר. סומן כבוצע' + (S.me.admin ? '' : '') : 'נשמר');
        if (goNext && nextId) location.hash = '#/m/' + nextId;
        else if (isNew) location.hash = '#/t/' + t.id;
        else render();
      });
    };
  }

  function viewPerson(r) {
    var p = S.people[+r.id];
    if (!p) { location.hash = '#/'; return ''; }
    var list = partsOf(p.role), led = S.topics.filter(function (t) { return t.owner === p.role; });
    var h = pageHead(esc(p.name || p.role), esc(p.name ? p.role : 'טרם הוזן שם בלשונית "אחראים"'),
      p.link ? '<button type="button" class="btn ghost" id="plink">' + ic('copy') + 'העתקת הקישור האישי</button>' : '');
    if (!p.hasMail) h += '<p class="note">אין מייל בלשונית "אחראים", ולכן אין קישור ותזכורות.</p>';
    MAILS = [];
    var open = list.filter(function (m) { return active(m) && m.status !== 'בוצע'; });
    if (list.length) h += daysCard(prog(list));
    if (open.length && p.email) h += '<div class="msmail">' + mailBtns(p, open, false, 'מייל ל' + first(p)) + '</div>';
    if (led.length) h += '<div class="ledrow"><span class="muted">מוביל/ה:</span>' + led.map(function (t) { return '<a class="chip" href="#/t/' + esc(t.id) + '" style="' + tStyle(t) + '"><i class="dot"></i>' + esc(t.name) + '</a>'; }).join('') + '</div>';
    h += list.length ? dash(list, p.role === S.me.role ? '' : 'באחריות ' + first(p)) : '<div class="state"><b>אין משימות על שם בעל/ת התפקיד.</b></div>';
    APP.innerHTML = h; bindDash();
    S.back = location.hash;
    var pl = $('#plink'); if (pl) pl.onclick = function () { copy(p.link, 'הקישור הועתק'); };
    return p.name || p.role;
  }

  /* ---- סיכום לדיון: מסמך שנבנה ממה שתועד. להדפסה, ל-PDF או להעתקה ל-Word ---- */
  function moved(m) { return m.status === 'בוצע' || m.status === 'בתהליך' || !!m.note || m.check.some(function (c) { return c.d || hasDoc(c); }); }
  function repHtml(list) {
    var li = function (a) { return '<ul dir="rtl" style="margin:2px 0 6px;padding:0 22px 0 0">' + a.join('') + '</ul>'; }, o = prog(list);
    var h = '<h2 style="color:#26505E">יישום המלצות דוח המבקר</h2><p>נכון ל-' + heDate(today()) + ': ' + o.done + ' מתוך ' + o.t + ' המלצות בוצעו, ' + o.run + ' בתהליך. היעד: ' + heDate(S.deadline) + '.</p>';
    S.topics.forEach(function (t) {
      var x = list.filter(function (m) { return m.topic === t.id && (S.rep.all || moved(m)); }).sort(function (a, b) { return a.rec - b.rec; }); if (!x.length) return;
      h += '<h3 style="color:#26505E;border-bottom:2px solid #26505E;padding-bottom:4px">' + esc(t.name) + '</h3>' + x.map(function (m) {
        var dn = m.check.filter(function (c) { return c.d; }), op = m.check.filter(function (c) { return !c.d; }), ok = m.asks.filter(function (a) { return a.st === 'אושר'; });
        return '<div class="rp"><h4 style="margin:14px 0 2px">' + (m.rec ? 'המלצה ' + esc(m.rec) + ': ' : '') + esc(ttl(m)) + '</h4><p style="margin:0 0 6px"><b>מצב:</b> ' + esc(m.status) + ' · <b>אחריות:</b> ' + (esc(ownersText(m)) || 'טרם נקבעה') + (m.status === 'בוצע' ? '' : ' · <b>מועד:</b> ' + esc(when(m) || 'טרם נקבע')) + '</p>' +
          (isAudit(m) ? '<p style="margin:0 0 6px"><b>מה כתוב בדוח:</b> ' + esc(m.step) + '</p>' : '') +
          (m.note ? '<p style="margin:0 0 6px"><b>סיכום:</b> ' + esc(m.note).replace(/\n/g, '<br>') + '</p>' : '') +
          (dn.length ? '<b>מה נעשה</b>' + li(dn.map(function (c) { return '<li>' + esc(c.t) + (c.a ? ' (' + heDate(c.a) + ')' : '') + (c.n ? '. ' + esc(c.n).replace(/\n/g, '<br>') : '') + (docLink(c) ? ' ' + docLink(c) : '') + (c.f ? ' (קבצים: ' + c.f.map(function (f) { return '' + fName(f.n) + ''; }).join(', ') + ')' : '') + '</li>'; })) : '') +
          (ok.length ? '<b>אישורים של מנהלת האגף</b>' + li(ok.map(function (a) { return '<li>' + esc(a.t) + ' (' + dayOf(a.ra) + ')' + '</li>'; })) : '') +
          (op.length && m.status !== 'בוצע' && m.status !== 'נדחה' ? '<b>מה נשאר</b>' + li(op.map(function (c) { return '<li>' + esc(c.t) + (c.u ? ' (עד ' + heDate(c.u) + ')' : '') + '</li>'; })) : '') + '</div>';
      }).join('');
    });
    return h;
  }
  function viewReport() {
    S.rep = S.rep || { t: '', all: false };
    var base = S.ms.filter(function (m) { return !S.rep.t || m.topic === S.rep.t; }), n = base.filter(moved).length, miss = base.reduce(function (a, m) { return a + m.check.filter(function (c) { return c.d && !hasDoc(c); }).length; }, 0);
    var h = pageHead('סיכום לדיון', 'נבנה ממה שנכתב ליד כל פעולה ובסיכום של כל משימה');
    h += '<div class="filters rep-f"><select id="rt" aria-label="תחום"><option value="">כל התחומים</option>' + S.topics.map(function (t) { return '<option value="' + esc(t.id) + '"' + (S.rep.t === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select>' +
      '<select id="ra" aria-label="מה להציג"><option value="">רק מה שהתקדם (' + n + ')</option><option value="1"' + (S.rep.all ? ' selected' : '') + '>כל המשימות (' + base.length + ')</option></select></div>' +
      '<div class="btns rep-f"><button type="button" class="btn" id="rprint">' + ic('doc') + 'הדפסה או PDF</button><button type="button" class="btn ghost" id="rcopy">' + ic('copy') + 'העתקה ל-Word</button></div>' +
      (miss ? '<p class="rep-f warn">' + (miss === 1 ? 'פעולה אחת סומנה בלי תיעוד.' : miss + ' פעולות סומנו בלי תיעוד.') + '</p>' : '');
    var doc = n || S.rep.all ? repHtml(base) : '';
    APP.innerHTML = h + (doc ? '<article class="card report">' + doc + '</article>' : '<div class="state"><b>עוד לא תועדה התקדמות.</b></div>');
    $('#rt').onchange = function () { S.rep.t = this.value; render(); }; $('#ra').onchange = function () { S.rep.all = !!this.value; render(); };
    $('#rprint').onclick = function () { window.print(); };
    $('#rcopy').onclick = function () { var a = $('.report'); if (!a) return; toast(copyRich('<div dir="rtl" style="direction:rtl;text-align:right;font-family:Arial,sans-serif;font-size:12pt;line-height:1.5">' + a.innerHTML + '</div>', a.innerText) ? 'הסיכום הועתק. מדביקים ב-Word עם Ctrl+V.' : 'ההעתקה לא הצליחה'); };
    S.back = '#/report'; return 'סיכום לדיון';
  }

  /* ---- ניהול: מי טרם התחיל, והכתובות של האחראים ---- */
  function viewManage() {
    var list = ownersWithTasks().map(function (p) { return { p: p, o: prog(partsOf(p.role)) }; }).filter(function (x) { return x.o.t && !x.o.done && !x.o.run; });
    var h = pageHead('ניהול', '') + '<section class="card"><h2>' + ic('clock') + ' תזכורות במייל</h2><p>יומיים לפני המועד כל אחראי מקבל מייל עם המשימה ומה שנשאר לעשות בה. בשבת לא יוצאים מיילים.</p><p><b>' + (S.remind ? 'התזכורות פועלות.' : 'התזכורות כבויות.') + '</b></p><button type="button" class="btn' + (S.remind ? ' ghost' : '') + '" id="rem">' + (S.remind ? 'כיבוי התזכורות' : 'הפעלת התזכורות') + '</button></section>' + '<section class="card"><h2>' + ic('alert') + ' מי טרם התחיל</h2>' +
      (list.length ? '<ul class="who-list">' + list.map(function (x) { return '<li><a class="nm" href="#/p/' + S.people.indexOf(x.p) + '">' + esc(x.p.name || x.p.role) + '</a><span class="rl">' + esc(x.p.role) + '</span><span class="tag amber">' + x.o.t + ' משימות</span></li>'; }).join('') + '</ul><div class="btns"><button type="button" class="btn ghost" id="copyMissing">' + ic('copy') + 'העתקת הרשימה</button></div>' : '<p>כל האחראים התחילו.</p>') + '</section>' +
      '<section class="card"><h2>' + ic('users') + ' האחראים</h2><ul class="who-list">' + S.people.map(function (p) {
        return '<li><span class="nm">' + esc(p.name || p.role) + '</span><span class="rl">' + esc(p.role) + '</span>' + (p.email ? '<span class="rl" dir="ltr">' + esc(p.email) + '</span>' : '<span class="tag grey">אין מייל</span>') +
          (p.link ? '<span class="act"><button type="button" class="btn ghost sm" data-copylink="' + esc(p.link) + '">' + ic('copy') + 'העתקת קישור</button></span>' : '') + '</li>';
      }).join('') + '</ul></section>';
    APP.innerHTML = h;
    $$('[data-copylink]').forEach(function (b) { b.onclick = function () { copy(b.getAttribute('data-copylink'), 'הקישור הועתק'); }; });
    $('#rem').onclick = function () { var on = !S.remind; if (on && !confirm('מרגע ההפעלה יוצאים מיילים לאחראים, יומיים לפני כל מועד. להפעיל?')) return; api('remind', { on: on }).then(function (r) { if (!r.ok) return toast(ERR[r.error] || ERR.server); take(r); render(); toast(on ? 'התזכורות פועלות' : 'התזכורות כבויות'); }); };
    var cm = $('#copyMissing');
    if (cm) cm.onclick = function () { copy('דוח המבקר, מי טרם התחיל:\n' + list.map(function (x) { return '• ' + (x.p.name || x.p.role) + ': ' + x.o.t + ' משימות'; }).join('\n'), 'הרשימה הועתקה'); };
    return 'ניהול';
  }
  function copy(t, msg) {
    function fb() { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(msg); } catch (e) { toast('ההעתקה לא הצליחה'); } ta.remove(); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(msg); }, fb); else fb();
  }

  boot();
})();
