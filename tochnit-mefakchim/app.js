/* תוכנית עבודה למפקחים (מיטל, 21.12.26). השרת: רויטל\noar-gas (Plan.js). הכניסה של נוער: מי שכבר בתוך נוער, נכנס ישר.
   מאגר ציבורי: אין כאן נתון על בית ספר, אדם או מייל. dash.js נוצר מ-noar/app.js (אותן קוביות של "סיכום בית הספר").
   ניתוב: #/ ו-#/s/<סמל> דשבורד של בית ספר (מטה: מעקב) · #/luz לוז וגאנט · #/goals/<סמל> מטרות · #/check צ'ק ליסט חודשי (kit.js) */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycby5B1DZNqxs35dAZdDQIdh6PNzYHQ1MWQAqhDsxji_WnYKd8SXU_nR6Bj2zqS5eAX777Q/exec';
  var KEY = 'noar_session', AS_KEY = 'tochnit_as', SEM_KEY = 'tochnit_semel', SUP_KEY = 'tochnit_sup';
  var D = window.NoarDash, esc = D.esc;
  var APP = document.getElementById('app'), SIDE = document.getElementById('side');
  var S = { token: '', me: null, as: '', home: null, plan: null, schools: {}, sem: '', sup: '', month: '', cm: '', loadP: null };
  function $(q, r) { return (r || document).querySelector(q); }
  function $$(q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4500); }
  function store(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function stored(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var I = {
    cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'), school: D.ic('school'), chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    alert: D.ic('alert'), target: D.ic('target'), walk: svg('<path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'), users: D.ic('users'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'), chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
    tick: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.3l2.5 2.5 4.7-5"/>'),
    list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>')
  };
  var ERR = {
    network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', server: 'משהו השתבש בשרת. מנסים שוב בעוד רגע.', bad: 'הפרטים לא תקינים. מרעננים את הדף ומנסים שוב.',
    forbidden: 'אין הרשאה לדף הזה.', notfound: 'הפריט לא נמצא.', badmail: 'כתובת המייל לא תקינה.', full: 'יש יותר מדי פריטים בבית הספר הזה.',
    notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.', closed: 'הכניסה לתפקיד שלך עוד לא נפתחה.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת הקודים להיום. מנסים שוב מחר.', expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.'
  };
  function errText(r) { return r && r.hint === 'gmail' ? 'כתובת משרד העבודה לא ברשימה. מפקחים נכנסים עם כתובת הג\'ימייל שלהם.' : ERR[r && r.error] || ERR.server; }

  function api(action, data) {
    var body = JSON.stringify(Object.assign({ action: action, token: S.token }, S.as ? { as: S.as } : {}, data || {}));
    return (window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API)).then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    }).then(function (r) { return r.json(); }).catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; })
      .then(function (r) { if (r && r.error === 'badsession') { logout(true); throw new Error('session'); } return r || { ok: false, error: 'server' }; });
  }
  function readSession() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.token && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function logout(silent) {
    try { localStorage.removeItem(KEY); } catch (e) {}
    [AS_KEY, SEM_KEY, SUP_KEY].forEach(function (k) { store(k, null); });
    Object.keys(TM).forEach(function (k) { clearTimeout(TM[k]); }); TM = {}; DIRTY = {};
    S = { token: '', me: null, as: '', home: null, plan: null, schools: {}, sem: '', sup: '', month: '', cm: '', loadP: null };
    $('#saved').textContent = '';
    if (silent) toast('הכניסה פגה. נכנסים שוב.');
    if (location.hash && location.hash !== '#/') location.hash = '#/'; else route();
  }

  /* ===== נתוני התוכנית ===== */
  /* סוגי הפריטים בלוז: סוג, מספר מקום, שם. צבע לכל סוג, מהפלטה של מנור */
  /* מיטל, 22.12.26: לוז של חודש וחצי. 5 ביקורים ו-2 ועדות, לכל אחד חלון זמן. ביוני: מפגש סיכום שנה ומסיבת סיום לכל בית ספר */
  var KINDS = [
    ['visit', 1, 'ביקור 1'], ['visit', 2, 'ביקור 2'], ['vaada', 1, 'ועדה מלווה ראשונה'], ['visit', 3, 'ביקור 3'], ['visit', 4, 'ביקור 4'], ['visit', 5, 'ביקור 5'], ['vaada', 2, 'ועדה מלווה שנייה'],
    ['sum', 1, 'מפגש סיכום שנה'], ['party', 1, 'מסיבת סיום'],
    ['proj', 1, 'צפייה בפרויקט ראשון'], ['proj', 2, 'צפייה בפרויקט שני'], ['staff', 1, 'פגישת הנהלה'], ['staff', 2, 'פגישת צוות'], ['task', 0, 'משימה אחרת']];
  /* חלון הזמן: מתאריך, עד תאריך, שם קצר לשורת החלונות בלוח */
  var WIN = {
    visit1: ['2026-09-01', '2026-10-15', 'ביקור 1'], visit2: ['2026-10-16', '2026-11-15', 'ביקור 2'], vaada1: ['2026-11-16', '2026-12-31', 'ועדה 1'],
    visit3: ['2027-01-01', '2027-02-15', 'ביקור 3'], visit4: ['2027-02-16', '2027-03-31', 'ביקור 4'], visit5: ['2027-04-01', '2027-05-15', 'ביקור 5'],
    vaada2: ['2027-05-16', '2027-06-30', 'ועדה 2'], sum1: ['2027-06-01', '2027-06-30', 'סיכום וסיום'], party1: ['2027-06-01', '2027-06-30', '']
  };
  function win(k) { return WIN[k[0] + k[1]] || null; }
  function dm(d) { return +d.slice(8) + '.' + +d.slice(5, 7); }
  function winTxt(w) { return dm(w[0]) + '–' + dm(w[1]); }
  function outWin(k, d) { var w = win(k); return !!(w && d && (d < w[0] || d > w[1])); }
  var LEG = [['visit', 'ביקורים'], ['vaada', 'ועדות מלוות'], ['sum', 'סיכום שנה'], ['party', 'מסיבת סיום'], ['proj', 'צפייה בפרויקטים'], ['staff', 'הנהלה וצוות'], ['task', 'משימות אחרות'], ['action', 'דד ליין של מטרות']];
  var DOW = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
  var YEAR = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08'];
  var MN = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  function monthShort(m) { return MN[+m.slice(5) - 1]; }
  function monthName(m) { return monthShort(m) + ' ' + m.slice(0, 4); }
  function days(m) { return new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(); }
  function dow(d) { return new Date(d + 'T12:00:00').getDay(); }
  function dayName(d) { return ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'][dow(d)]; }
  function diff(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  function inDays(d) { var n = diff(S.plan.today, d); return n === 0 ? 'היום' : n === 1 ? 'מחר' : n === 2 ? 'בעוד יומיים' : 'בעוד ' + n + ' ימים'; }
  function edit() { return !!(S.plan && S.plan.canEdit); }
  function supObj() { var a = (S.plan && S.plan.sups) || []; return edit() ? a[0] : a.filter(function (x) { return x.id === S.sup; })[0] || null; }
  function schoolOf(semel) { return ((S.home && S.home.schools) || []).filter(function (x) { return x.semel === semel; })[0] || null; }
  function mySchools(sup) { sup = sup || supObj(); return sup ? sup.semels.map(schoolOf).filter(Boolean).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); }) : []; }
  function items(semel, kind, supId) {
    var id = supId || (supObj() || {}).id;
    return ((S.plan && S.plan.items) || []).filter(function (x) { return x.by === id && (semel == null || x.semel === semel) && (!kind || x.kind === kind); });
  }
  function byDate(a, b) { return (a.date || '9') < (b.date || '9') ? -1 : (a.date || '9') > (b.date || '9') ? 1 : 0; }
  function noVaada(semel) { return S.plan.noVaada.indexOf(semel) > -1; }
  function kindOf(x) { return KINDS.filter(function (k) { return k[0] === x.kind && (!k[1] || k[1] === x.slot); })[0]; }
  function label(x) {
    if (x.kind === 'action') return x.text || 'פעולה';
    if (x.kind === 'task') return x.text || 'משימה';
    return kindOf(x)[2] + (x.text ? ': ' + x.text : '');
  }
  /* כל מה שיש לו תאריך: הלוז והדד ליין של הפעולות */
  function dated() { return items().filter(function (x) { return x.date && x.kind !== 'goal' && x.kind !== 'check'; }).sort(byDate); }
  /* מה חסר כדי שהתוכנית של בית הספר תהיה מלאה */
  function status(semel, supId) {
    var its = items(semel, '', supId), n = function (k) { return its.filter(function (x) { return x.kind === k && x.date; }).length; }, miss = [];
    if (!(its.some(function (g) { return g.kind === 'goal' && g.text; }) && n('action'))) miss.push('מטרות');
    if (n('visit') < 5) miss.push('ביקורים');
    if (!noVaada(semel) && n('vaada') < 2) miss.push('ועדות');
    if (!n('sum') || !n('party')) miss.push('סיכום וסיום');
    if (n('proj') < 2) miss.push('פרויקטים');
    if (!n('staff')) miss.push('הנהלה וצוות');
    return { miss: miss, started: its.some(function (x) { return x.text || x.date; }) };
  }
  function supStatus(sup) {
    var full = 0, started = false;
    sup.semels.forEach(function (s) { var st = status(s, sup.id); if (!st.miss.length) full++; if (st.started) started = true; });
    return { full: full, all: sup.semels.length, started: started };
  }

  /* ===== שמירה: פריט אחד בכל פעם, אוטומטית ===== */
  var TM = {}, DIRTY = {}, BUSY = {};
  function saved(t, bad) { var el = $('#saved'); el.textContent = t; el.classList.toggle('err', !!bad); }
  function newId() { var s = ''; while (s.length < 18) s += Math.random().toString(36).slice(2); return s.slice(0, 18); }
  function add(o) { var it = Object.assign({ id: newId(), slot: 0, goal: '', date: '', text: '', done: '', by: supObj().id, _new: true }, o); S.plan.items.push(it); return it; }
  function find(id) { return S.plan.items.filter(function (x) { return x.id === id; })[0]; }
  function touch(it, now) {
    DIRTY[it.id] = it; clearTimeout(TM[it.id]); saved('שומר…');
    TM[it.id] = setTimeout(function () { push(it); }, now ? 0 : 900);
  }
  function push(it) {
    if (it._gone) return Promise.resolve();
    clearTimeout(TM[it.id]);
    if (BUSY[it.id]) return BUSY[it.id].then(function () { return DIRTY[it.id] ? push(it) : null; });
    /* פעולה חדשה נשמרת רק אחרי שהמטרה שלה נשמרה */
    var g = it.kind === 'action' ? find(it.goal) : null;
    if (g && g._new) return push(g).then(function () { return g._new ? null : push(it); });
    delete DIRTY[it.id];
    var sent = { id: it.id, kind: it.kind, slot: it.slot, goal: it.goal, date: it.date, text: it.text, done: !!it.done };
    var p = api('planSave', { semel: it.semel, item: sent }).then(function (r) {
      delete BUSY[it.id];
      if (!r.ok) { DIRTY[it.id] = it; saved('לא נשמר', true); toast(errText(r) + ' מה שכתבת עוד כאן.'); clearTimeout(TM[it.id]); TM[it.id] = setTimeout(function () { push(it); }, 15000); return; }
      delete it._new;
      if (r.item.id !== it.id) { if (DIRTY[it.id]) { DIRTY[r.item.id] = it; delete DIRTY[it.id]; clearTimeout(TM[it.id]); TM[r.item.id] = setTimeout(function () { push(it); }, 900); } $$('[data-id="' + it.id + '"]').forEach(function (e) { e.dataset.id = r.item.id; }); it.id = r.item.id; }
      if (r.item.done) it.done = it.done ? r.item.done : '';
      if (!Object.keys(DIRTY).length) saved('נשמר');
      menu();
    }, function () { delete BUSY[it.id]; });
    BUSY[it.id] = p;
    return p;
  }
  window.addEventListener('beforeunload', function (e) { if (Object.keys(DIRTY).length || Object.keys(BUSY).length) { e.preventDefault(); e.returnValue = ''; } });
  function flush() { Object.keys(DIRTY).forEach(function (k) { push(DIRTY[k]); }); }
  function remove(it) {
    var gone = function () { it._gone = true; clearTimeout(TM[it.id]); delete DIRTY[it.id]; S.plan.items = S.plan.items.filter(function (x) { if (x.goal === it.id) { x._gone = true; clearTimeout(TM[x.id]); delete DIRTY[x.id]; } return x !== it && x.goal !== it.id; }); };
    return (BUSY[it.id] || Promise.resolve()).then(function () {
      if (it._new) { gone(); return render(); }
      saved('שומר…');
      return api('planDel', { semel: it.semel, id: it.id }).then(function (r) {
        if (!r.ok && r.error !== 'notfound') { saved('לא נשמר', true); toast(errText(r)); return; }
        gone(); saved('נשמר'); render();
      }, function () {});
    });
  }

  /* ===== כותרת ותפריט ===== */
  function header() {
    var me = S.me, vs = (me && me.views || []).filter(function (v) { return v.role === 'mateh' || v.role === 'mefakeach'; });
    $('#userBar').hidden = !me; $('#menuBtn').hidden = !me;
    if (!me) { SIDE.hidden = true; return; }
    $('#who').textContent = me.name || '';
    $('#viewSw').hidden = vs.length < 2;
    $('#viewSel').innerHTML = vs.map(function (v) { return '<option value="' + esc(v.role) + '"' + (v.role === S.as ? ' selected' : '') + '>' + esc(v.label) + ' · ' + esc(v.scopeLabel) + '</option>'; }).join('');
  }
  $('#viewSel').onchange = function () { flush(); S.as = this.value; S.home = S.plan = null; S.schools = {}; S.sup = ''; S.sem = ''; store(AS_KEY, S.as); store(SUP_KEY, null); store(SEM_KEY, null); if (location.hash === '#/' || !location.hash) route(); else location.hash = '#/'; };
  $('#out').onclick = function () { if (Object.keys(DIRTY).length && !confirm('יש שינוי שעוד לא נשמר. לצאת?')) return; logout(false); };
  function openSide(on) { SIDE.classList.toggle('open', on); $('#scrim').hidden = !on; $('#menuBtn').setAttribute('aria-expanded', on ? 'true' : 'false'); }
  $('#menuBtn').onclick = function () { openSide(!SIDE.classList.contains('open')); };
  $('#scrim').onclick = function () { openSide(false); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') openSide(false); });
  SIDE.addEventListener('click', function (e) { if (e.target.closest('a,[data-close]')) openSide(false); });

  function hash() { return location.hash.replace(/^#\/?/, '').split('/'); }
  function page() { var h = hash(); if (['luz', 'goals', 'check'].indexOf(h[0]) > -1) return h[0]; return h[0] === 's' || edit() ? 'dash' : 'track'; }
  function menu() {
    if (!S.plan) return;
    var p = page(), sup = supObj(), o = '<div class="side-head"><b>תפריט</b><button type="button" class="icon-btn" data-close aria-label="סגירת התפריט">' + I.x + '</button></div><nav class="nav">';
    var a = function (href, k, icon, t) { return '<a class="m-' + k + (p === k ? ' on' : '') + '" href="' + href + '"' + (p === k ? ' aria-current="page"' : '') + '>' + icon + '<span>' + t + '</span></a>'; };
    if (!edit()) o += a('#/', 'track', I.list, 'מעקב');
    if (sup) o += a('#/s/' + esc(S.sem), 'dash', I.chart, 'דשבורד') + '<p class="nav-h">תוכנית עבודה</p>' + a('#/luz', 'luz', I.cal, 'לוז') + a('#/goals/' + esc(S.sem), 'goals', I.target, 'המטרות שלי') + a('#/check', 'check', I.tick, 'צ\'ק ליסט חודשי');
    SIDE.innerHTML = o + '</nav>'; SIDE.hidden = false;
  }

  /* ===== כניסה ===== */
  function loginView() {
    SIDE.hidden = true; document.body.classList.add('at-login');
    APP.innerHTML = '<div class="gate-head"><img src="logo-minhal.png" alt="משרד העבודה · מינהל הכשרות מקצועיות ופיתוח כוח אדם"><div class="gate-name"><b>תוכנית עבודה</b><small>למפקחים · תשפ"ז</small></div></div>' +
      '<div class="card login"><h1>כניסה</h1><p class="lead">כותבים את כתובת המייל שלך. נשלח אליה קוד כניסה.</p>' +
      '<form id="lf"><label class="f"><span>מייל</span><input type="email" id="le" class="ltr" dir="ltr" autocomplete="email" inputmode="email" required></label><button class="btn" id="lb">שליחת קוד</button></form>' +
      '<form id="lc" hidden><label class="f"><span>הקוד שהגיע במייל</span><input id="lcode" class="code ltr" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><div class="btns"><button class="btn" id="lcb">כניסה</button><button type="button" class="btn ghost" id="lagain">שליחה מחדש</button></div></form>' +
      '<p class="msg" id="lmsg" role="status"></p></div>';
    var em = '', msg = function (t, bad) { var m = $('#lmsg'); m.textContent = t; m.classList.toggle('err', !!bad); }, swap = function (code) { $('#lf').hidden = code; $('#lc').hidden = !code; };
    $('#lf').onsubmit = function (e) {
      e.preventDefault(); em = $('#le').value.trim(); $('#lb').disabled = true; msg('שולחים…');
      api('codeSend', { email: em }).then(function (r) { $('#lb').disabled = false; if (!r.ok && r.error !== 'cooldown') return msg(errText(r), true); swap(true); msg(r.ok ? 'הקוד נשלח ל-' + em + '. בודקים גם בספאם.' : errText(r)); $('#lcode').focus(); }).catch(function () {});
    };
    $('#lagain').onclick = function () { swap(false); msg(''); };
    $('#lc').onsubmit = function (e) {
      e.preventDefault(); $('#lcb').disabled = true;
      api('codeVerify', { email: em, code: $('#lcode').value }).then(function (r) {
        $('#lcb').disabled = false;
        if (!r.ok) { msg(errText(r), true); if (r.error === 'expired' || r.error === 'toomany') swap(false); return; }
        try { localStorage.setItem(KEY, JSON.stringify({ token: r.token, exp: r.exp, me: r.me })); } catch (x) {}
        S.token = r.token; S.me = r.me; route();
      }).catch(function () {});
    };
  }

  /* ===== טעינה וניתוב ===== */
  function load() {
    if (S.home && S.plan) return Promise.resolve();
    if (!S.loadP) S.loadP = Promise.all([api('home'), api('planGet')]).then(function (r) {
      S.loadP = null;
      if (!r[0].ok) throw r[0]; if (!r[1].ok) throw r[1];
      D.splitRed(r[0]); S.home = r[0]; S.plan = r[1]; S.me = r[0].me || S.me; header();
    }).catch(function (e) { S.loadP = null; throw e; });
    return S.loadP;
  }
  function route() {
    if (!S.token) { var s = readSession(); if (s) { S.token = s.token; S.me = s.me || null; S.as = stored(AS_KEY); S.sem = stored(SEM_KEY); S.sup = stored(SUP_KEY); } }
    if (!S.token) { header(); return loginView(); }
    /* מפקח.ת שיש לו.ה גם מבט מטה: נפתחת קודם התוכנית שלו.ה */
    var vs = ((S.me && S.me.views) || []).map(function (v) { return v.role; });
    if (S.me && vs.indexOf(S.as) < 0) S.as = vs.indexOf('mefakeach') > -1 ? 'mefakeach' : vs.indexOf('mateh') > -1 ? 'mateh' : '';
    header(); document.body.classList.remove('at-login'); openSide(false);
    if (!S.home) APP.innerHTML = '<div class="loading">טוען…</div>';
    load().then(function () { render(true); }).catch(function (e) {
      if (e && e.message === 'session') return;
      APP.innerHTML = '<div class="state">' + I.alert + '<div><b>' + esc(errText(e)) + '</b><div class="btns"><button type="button" class="btn ghost" id="retry">ניסיון נוסף</button></div></div></div>';
      $('#retry').onclick = route;
    });
  }
  /* בית הספר הנוכחי: מהכתובת, אחר כך האחרון שנפתח, ובפעם הראשונה בית ספר אדום אם יש */
  function pickSchool(L, semel) {
    if (L.some(function (s) { return s.semel === semel; })) S.sem = semel;
    if (!L.some(function (s) { return s.semel === S.sem; })) S.sem = L.length ? (L.filter(function (s) { return s.red; })[0] || L[0]).semel : '';
    store(SEM_KEY, S.sem);
  }
  function render(top) {
    var h = hash(), sup = supObj();
    if (!edit() && !sup) { if (h[0]) { location.replace('#/'); return; } menu(); trackView(); return; }
    pickSchool(mySchools(), h[0] === 's' || h[0] === 'goals' ? h[1] : '');
    var p = page(); menu();
    if (p !== 'track' && !S.sem) APP.innerHTML = D.stateBox('info', 'אין בתי ספר בהיקף שלך', '');
    else ({ dash: dashView, luz: luzView, goals: goalsView, check: checkView, track: trackView })[p]();
    if (top) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { flush(); closeDlg(); route(); });

  function roBar() { return edit() ? '' : '<div class="ro"><span>התוכנית של ' + esc(supObj().name) + '. במבט מטה אפשר רק לצפות. הוספה ושינוי נעשים במבט המפקח.ת.</span><a href="#/">חזרה למעקב</a></div>'; }
  function title(t, note) { return roBar() + '<div class="ph"><div><h1>' + t + '</h1>' + (note ? '<p>' + note + '</p>' : '') + '</div></div>'; }
  /* שורת בתי הספר: לחיצה מחליפה בית ספר באותו דף */
  function schoolBar(base) {
    return '<nav class="sbar" aria-label="בתי הספר שלי">' + mySchools().map(function (s) { var on = s.semel === S.sem; return '<a style="--ln:' + lineOf(s.semel) + '" href="' + base + esc(s.semel) + '" class="' + (on ? 'on' : '') + (s.red ? ' isred' : s.orange ? ' isorange' : '') + '"' + (on ? ' aria-current="true"' : '') + (s.red ? ' title="בית ספר אדום"' : s.orange ? ' title="בית ספר כתום"' : '') + '>' + esc(s.name) + '</a>'; }).join('') + '</nav>';
  }
  function center(sel) { var a = $(sel), p = a && a.parentNode; if (p && p.scrollWidth > p.clientWidth) { var x = a.getBoundingClientRect(), y = p.getBoundingClientRect(); p.scrollLeft += x.left + x.width / 2 - y.left - y.width / 2; } }

  /* צבע קבוע לכל בית ספר, לפי מקומו ברשימה של המפקח.ת */
  var LINES = ['#2F86C5', '#8E5FA3', '#4F8F5B', '#D9960F', '#D9603F', '#168C8C', '#B5487A', '#6B7FD1', '#83932A', '#C27432', '#4A5F9E', '#2C7566', '#A05A5A', '#5B8FA8'];
  function lineOf(sem) { var i = mySchools().map(function (s) { return s.semel; }).indexOf(sem); return i < 0 ? '#4F6E7A' : LINES[i % LINES.length]; }
  /* השנה של בית הספר בשורה אחת: חודש לעמודה, וכל מועד במקומו */
  function yearStrip(sem) {
    var all = dated().filter(function (x) { return x.semel === sem && x.kind !== 'action'; }), cur = S.plan.today.slice(0, 7);
    return '<div class="yr" tabindex="0" role="region" aria-label="המועדים השנה">' + YEAR.map(function (m) {
      return '<div class="yr-m' + (m === cur ? ' now' : m < cur ? ' past' : '') + '"><small>' + monthShort(m) + '</small><span>' + all.filter(function (x) { return x.date.slice(0, 7) === m; }).map(function (x) {
        var t = esc(label(x) + ', ' + D.fmtDate(x.date));
        return '<button type="button" class="mk k-' + x.kind + (x.done ? ' done' : x.date < S.plan.today ? ' late' : '') + '" data-yr="' + esc(x.id) + '" title="' + t + '" aria-label="' + t + '">' + (+x.date.slice(8)) + '</button>';
      }).join('') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ===== דשבורד של בית ספר ===== */
  var SECS = ['talmidim', 'tichnunGap', 'maarachot', 'rasmi', 'aklim', 'chosarim', 'hatmada', 'chanichut'];
  function school(semel) {
    if (S.schools[semel]) return Promise.resolve(S.schools[semel]);
    return api('school', { semel: semel, sections: SECS }).then(function (r) { if (!r.ok) throw r; D.cleanSchool(r); S.schools[semel] = r; return r; });
  }
  function sys(r, id) { return ((r.sections.maarachot && r.sections.maarachot.rows) || []).filter(function (x) { return x.sub === id && x.data; }).map(function (x) { return x.data; })[0] || null; }
  function dots(a) { return '<ul class="dots">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
  function dashView() {
    var sc = schoolOf(S.sem), sem = S.sem, next = dated().filter(function (x) { return x.semel === sem && !x.done && x.date >= S.plan.today; });
    var goals = items(sem, 'goal').filter(function (g) { return g.text; }), nx = next.filter(function (x) { return x.kind !== 'action'; })[0];
    APP.innerHTML = roBar() + schoolBar('#/s/') +
      '<section class="hero' + (sc.red ? ' hred' : sc.orange ? ' horange' : '') + '" style="--ln:' + lineOf(sem) + '"><div class="h-name"><h1>' + esc(sc.name) + '</h1><p>' + esc([sc.network, sc.district].filter(Boolean).join(' · ')) + '</p>' + (sc.red ? '<span class="redflag">בית ספר אדום</span>' : sc.orange ? '<span class="redflag orange">בית ספר כתום</span>' : '') + '</div>' +
      '<a class="nextv" href="#/luz"><small>הבא בלוז</small>' + (nx ? '<b>' + nx.date.slice(8) + '.' + nx.date.slice(5, 7) + '</b><span>' + esc(nx.kind === 'task' ? label(nx) : kindOf(nx)[2]) + ' · ' + inDays(nx.date) + '</span>' : '<b>—</b><span>לא נקבע</span>') + '</a>' + (edit() ? '<button type="button" class="btn addv" data-addv>' + I.plus + 'הוספת פגישה</button>' : '') + yearStrip(sem) + '</section>' +
      '<div id="body"><div class="loading">טוען…</div></div>' +
      '<div class="two"><section class="card c-sage"><h2>' + I.target + 'המטרות שלי כאן</h2>' + (goals.length ? dots(goals.map(function (g) { return g.text; })) : '<p class="muted">עוד לא נכתבו מטרות.</p>') + '<a class="more" href="#/goals/' + esc(sem) + '">למטרות ולפעולות</a></section>' +
      '<section class="card c-sky"><h2>' + I.cal + 'מה מתוכנן כאן</h2>' + (next.length ? '<ul class="mlist">' + next.slice(0, 4).map(function (x) { return mline(x, true); }).join('') + '</ul>' : '<p class="muted">אין תאריכים קרובים.</p>') + '<a class="more" href="#/luz">ללוז המלא</a></section></div>';
    center('.sbar .on'); center('.yr .now');
    $$('[data-yr]', APP).forEach(function (b) { b.onclick = function () { openDlg(find(b.dataset.yr)); }; });
    /* הביקור הבא שעוד אין לו תאריך */
    if ($('[data-addv]')) $('[data-addv]').onclick = function () {
      var k = KINDS.map(function (x, i) { return i; }).filter(function (i) { var x = KINDS[i]; return x[0] === 'visit' && !items(sem, 'visit').some(function (y) { return y.slot === x[1] && y.date; }); })[0];
      NEW = { k: k == null ? 0 : k, semel: sem, date: '', text: '' }; location.hash = '#/luz';
    };
    school(sem).then(function (r) {
      if (S.sem !== sem || page() !== 'dash' || !$('#body')) return;
      var n = sys(r, 'nispach'), miss = n && Array.isArray(n.missing) ? n.missing.map(function (x) { return x && x[0]; }).filter(function (x) { return x && !(r.school.noChanichut && x === 'רכז.ת חניכות'); }) : [];
      var other = ((r.sections.chosarim && r.sections.chosarim.rows) || []).filter(function (x) { var d = x.data || {}; return !d.closedAt && d.status !== 'סגור' && !/nispach/.test(x.sub); }).map(function (x) { return x.data && x.data.text || x.sub; });
      var m = D.metricsSlide(r.sections.hatmada, sc.semel, sc.network);
      $('#body').innerHTML = '<h2 class="d-h">המצב בבית הספר</h2>' + D.dashRow(r.school, r.sections).replace(/<a class="kn/g, '<a target="_blank" rel="noopener" class="kn') +
        (sc.red || sc.orange ? '<section class="card ' + (sc.red ? 'c-coral' : 'c-sand') + '"><h2>' + I.alert + 'למה בית הספר ' + (sc.red ? 'אדום' : 'כתום') + '</h2><div class="tags">' + D.redTags(sc.red || sc.orange, sc.semel, sc.network) + '</div></section>' : '') +
        '<div class="two"><section class="card c-coral"><h2>' + I.users + 'בעלי תפקידים שחסרים</h2>' + (!n ? '<p class="muted">אין עדיין נתון.</p>' : !n.sent ? '<p class="miss">רשימת בעלי התפקידים טרם הוגשה.</p>' : miss.length ? '<div class="pills">' + miss.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '<p class="good">כל התפקידים אוישו.</p>') + '</section>' +
        '<section class="card c-sand"><h2>' + I.alert + 'חוסרים נוספים</h2>' + (other.length ? dots(other) : '<p class="muted">אין חוסרים פתוחים במערכות המחוברות.</p>') + '</section></div>' +
        '<section class="card c-lilac"><details class="fold"><summary><h2>' + D.ic('cap') + 'נתוני גמר</h2></summary>' + D.renderRasmi(r.sections.rasmi || { rows: [] }, r.school, r.sections.chanichut, false, true) + '</details></section>' +
        (m ? '<section class="card c-sky"><details class="fold"><summary><h2>' + D.ic('trend') + 'מדדי צמיחה והתמדה</h2></summary>' + m + '</details></section>' : '');
      /* אחוז מוצג גם כמקום על קו מ-0 עד 100 */
      $$('#body .kn', APP).forEach(function (k) {
        var v = $('.v', k), m = v && /^\s*(\d{1,3})%/.exec(v.textContent);
        if (m && +m[1] <= 100) { k.classList.add('pct'); k.insertAdjacentHTML('beforeend', '<i class="trk" aria-hidden="true"><s style="right:' + m[1] + '%"></s></i>'); }
      });
    }, function (e) { if (e && e.message !== 'session' && S.sem === sem && $('#body')) $('#body').innerHTML = D.stateBox('info', errText(e), ''); });
  }

  /* ===== לוז: טופס קטן ולוח גאנט ===== */
  var OFF = {}, NEW = { k: 0, semel: '', date: '', text: '' };
  function luzView() {
    var L = mySchools(), all = dated().filter(function (x) { return !x.semel || schoolOf(x.semel); }), n = {};
    all.forEach(function (x) { n[x.kind] = (n[x.kind] || 0) + 1; });
    var need = { visit: 5 * L.length, vaada: 2 * L.filter(function (s) { return !noVaada(s.semel); }).length, sum: L.length, party: L.length, proj: 2 * L.length };
    var form = edit() ? '<form class="quick" id="qf" novalidate><h2 class="q-h">הוספת פגישה, ביקור או משימה</h2><label><span>מה</span><select id="qk">' + KINDS.map(function (k, i) { var w = win(k); return '<option value="' + i + '"' + (i === NEW.k ? ' selected' : '') + '>' + k[2] + (w ? ' (' + winTxt(w) + ')' : '') + '</option>'; }).join('') + '</select></label>' +
      '<label><span>בית ספר</span><select id="qs"><option value="">בחירה</option>' + L.map(function (s) { return '<option value="' + esc(s.semel) + '"' + (s.semel === NEW.semel ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>' +
      '<label><span>מתי</span><input type="date" id="qd" min="2026-08-01" max="2027-08-31" value="' + esc(NEW.date) + '"></label>' +
      '<label class="w"><span>פירוט</span><input type="text" id="qt" maxlength="300" value="' + esc(NEW.text) + '"></label><button class="btn">' + I.plus + 'הוספה</button><p class="hint" id="qh" role="status"></p></form>' : '';
    APP.innerHTML = title('הלוז שלי', edit() ? 'מוסיפים תאריך והוא מופיע בלוח. לחיצה על סימון בלוח פותחת אותו לשינוי.' : '') + form +
      '<div class="gbar"><div class="legend">' + LEG.map(function (l) { return '<button type="button" class="lg k-' + l[0] + '" data-leg="' + l[0] + '" aria-pressed="' + !OFF[l[0]] + '"><i></i>' + l[1] + ' <b>' + (n[l[0]] || 0) + (need[l[0]] ? ' מתוך ' + need[l[0]] : '') + '</b></button>'; }).join('') + '</div>' +
      '<div class="zoom"><button type="button" data-z aria-pressed="' + !S.month + '">כל השנה</button><select id="zm" aria-label="תצוגת חודש"><option value="">לפי חודש</option>' + YEAR.map(function (m) { return '<option value="' + m + '"' + (m === S.month ? ' selected' : '') + '>' + monthName(m) + '</option>'; }).join('') + '</select></div></div>' + gantt(L, all);
    center('.g-today');
    $$('[data-leg]', APP).forEach(function (b) { b.onclick = function () { OFF[b.dataset.leg] = !OFF[b.dataset.leg]; keep(); luzView(); }; });
    $('[data-z]', APP).onclick = function () { S.month = ''; keep(); luzView(); };
    $('#zm').onchange = function () { S.month = this.value; keep(); luzView(); };
    $$('.gantt [data-it]', APP).forEach(function (b) { b.onclick = function () { openDlg(find(b.dataset.it)); }; });
    if (!edit()) return;
    /* לחיצה על משבצת ריקה ממלאת את הטופס */
    $$('.gantt [data-cell]', APP).forEach(function (c) { c.onclick = function (e) {
      if (e.target.closest('[data-it]')) return;
      var p = c.dataset.cell.split('|'); keep(); NEW.semel = p[0]; if (p[1]) NEW.date = p[1]; if (!p[0]) NEW.k = KINDS.length - 1;
      luzView(); $('#qf').scrollIntoView({ block: 'center' }); $(p[1] ? '#qt' : '#qd').focus();
    }; });
    $('#qf').onsubmit = function (e) { e.preventDefault(); addQuick(); };
    $('#qk').onchange = $('#qs').onchange = $('#qd').onchange = function () { keep(); hint(); };
    hint();
  }
  function keep() { if ($('#qf')) NEW = { k: +$('#qk').value, semel: $('#qs').value, date: $('#qd').value, text: $('#qt').value }; }
  /* ועדה: אין השנה / כבר נקבעה / מועד שרשום במעגל (מוצע, לא נכתב לבד) */
  function hint() {
    var k = KINDS[NEW.k], el = $('#qh'), sem = NEW.semel, w = win(k);
    el.textContent = outWin(k, NEW.date) ? 'שימו לב: התאריך מחוץ לחלון של ' + k[2] + ' (' + winTxt(w) + ').' : w ? k[2] + ': בין ' + winTxt(w) + '.' : '';
    if (!sem || !k[1] || k[0] === 'staff') return;
    if (k[0] === 'vaada' && noVaada(sem)) { el.textContent = 'בבית הספר הזה אין ועדה מלווה השנה.'; return; }
    var was = items(sem, k[0]).filter(function (x) { return x.slot === k[1] && x.date; })[0];
    if (was) { el.textContent += ' כבר נקבע ל-' + D.fmtDate(was.date) + '. תאריך חדש יחליף אותו.'; return; }
    if (k[0] === 'vaada') school(sem).then(function (r) {
      var v = sys(r, 'vaada'), o = v && v[k[1] === 1 ? 'a' : 'b'], d = o && o.date;
      if (!d || NEW.semel !== sem || KINDS[NEW.k] !== k || !$('#qh')) return;
      $('#qh').innerHTML = 'במעגל רשום ' + D.fmtDate(d) + ' <button type="button" class="link">להשתמש בתאריך הזה</button>';
      $('#qh button').onclick = function () { $('#qd').value = d; keep(); };
    }, function () {});
  }
  function okDate(d) { return /^\d{4}-\d\d-\d\d$/.test(d) && d >= '2026-08-01' && d <= '2027-08-31'; }
  function addQuick() {
    keep(); var k = KINDS[NEW.k], say = function (t, f) { $('#qh').textContent = t; $(f).focus(); };
    if (k[0] !== 'task' && !NEW.semel) return say('בוחרים בית ספר.', '#qs');
    if (k[0] === 'task' && !NEW.text.trim()) return say('כותבים מה המשימה.', '#qt');
    if (!okDate(NEW.date)) return say('בוחרים תאריך, בין אוגוסט 2026 לאוגוסט 2027.', '#qd');
    if (k[0] === 'vaada' && noVaada(NEW.semel)) return;
    var it = k[1] && k[0] !== 'staff' ? items(NEW.semel, k[0]).filter(function (x) { return x.slot === k[1]; })[0] : null;
    if (it) { it.date = NEW.date; if (NEW.text.trim()) it.text = NEW.text.trim(); } else it = add({ kind: k[0], slot: k[1], semel: NEW.semel, date: NEW.date, text: NEW.text.trim() });
    touch(it, true); NEW.date = ''; NEW.text = ''; OFF[k[0]] = false;
    if (outWin(k, it.date)) toast('נשמר. שימו לב: ' + k[2] + ' מתוכנן בין ' + winTxt(win(k)) + '.');
    if (S.month && YEAR.indexOf(it.date.slice(0, 7)) > -1) S.month = it.date.slice(0, 7);
    luzView(); var b = $('[data-it="' + it.id + '"]'); if (b) b.classList.add('pop');
  }
  /* הלוח: שורה לבית ספר. כל השנה = עמודה לחודש; חודש = עמודה ליום. הסימון בצבע של הסוג, ובתצוגת שנה כתוב בו היום בחודש */
  var MKI = { visit: I.walk, vaada: I.users, proj: I.eye, staff: I.chat, action: I.target, task: I.tick, sum: I.list, party: I.check };
  /* שורת החלונות מעל בתי הספר: איזה ביקור או ועדה מתוכננים בכל חודש (בתצוגת חודש: בכל יום) */
  function winRow(cols, m) {
    return '<div class="g-row g-win"><div class="g-name">חלון זמן</div>' + cols.map(function (c) {
      var a = m ? c : c + '-01', b = m ? c : c + '-' + days(c);
      var hit = Object.keys(WIN).filter(function (key) { var w = WIN[key]; return w[2] && w[0] <= b && w[1] >= a; });
      return '<div class="g-cell">' + hit.map(function (key) { return '<span class="wn k-' + key.replace(/\d/, '') + '" title="' + esc(WIN[key][2] + ': ' + winTxt(WIN[key])) + '">' + esc(m ? WIN[key][2].replace(/[^\d]/g, '') || '★' : WIN[key][2]) + '</span>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function gantt(L, all) {
    var m = S.month, cols = m ? Array.apply(null, Array(days(m))).map(function (_, i) { return m + '-' + ('0' + (i + 1)).slice(-2); }) : YEAR, today = S.plan.today;
    var vis = all.filter(function (x) { return !OFF[x.kind]; }), tcol = cols.indexOf(m ? today : today.slice(0, 7));
    var mark = function (x) {
      var late = !x.done && x.date < today, sc = schoolOf(x.semel), t = esc(label(x) + (sc ? ', ' + sc.name : '') + ', ' + D.fmtDate(x.date) + (x.done ? ', בוצע' : late ? ', עוד לא סומן' : ''));
      return '<button type="button" class="mk k-' + x.kind + (x.done ? ' done' : late ? ' late' : '') + '" data-it="' + esc(x.id) + '" title="' + t + '" aria-label="' + t + '">' + (m ? (x.done ? I.check : MKI[x.kind]) : +x.date.slice(8)) + '</button>';
    };
    var cls = function (c, i) { return 'g-cell' + (i === tcol ? ' now' : '') + (m && dow(c) > 4 ? ' we' : ''); };
    var line = function (sem, name, red) {
      return '<div class="g-row" style="--ln:' + lineOf(sem) + '"><div class="g-name' + (red ? ' ' + red : '') + '">' + (sem ? '<a href="#/s/' + esc(sem) + '">' + esc(name) + '</a>' : esc(name)) + '</div>' + cols.map(function (c, i) {
        return '<div class="' + cls(c, i) + '" data-cell="' + esc(sem) + '|' + (m ? c : '') + '">' + vis.filter(function (x) { return x.semel === sem && (m ? x.date === c : x.date.slice(0, 7) === c); }).map(mark).join('') + '</div>';
      }).join('') + '</div>';
    };
    return '<div class="gantt ' + (m ? 'bym' : 'byy') + '" style="--n:' + cols.length + '" tabindex="0" role="region" aria-label="לוח גאנט"><div class="g-row g-head"><div class="g-name">בית ספר</div>' + cols.map(function (c, i) { return '<div class="' + cls(c, i) + (i === tcol ? ' g-today' : '') + '">' + (m ? '<small>' + DOW[dow(c)] + '</small>' + +c.slice(8) : monthShort(c)) + '</div>'; }).join('') + '</div>' + winRow(cols, m) +
      L.map(function (s) { return line(s.semel, s.name, s.red ? 'isred' : s.orange ? 'isorange' : ''); }).join('') + line('', 'משימות אחרות') + '</div>';
  }
  /* חלונית לשינוי פריט */
  function closeDlg() { var d = $('#dlg'); if (d) d.remove(); }
  function openDlg(x) {
    closeDlg(); var sc = schoolOf(x.semel), d = document.createElement('dialog'), ro = edit() ? '' : ' disabled'; d.id = 'dlg'; d.className = 'k-' + x.kind;
    d.innerHTML = '<h2>' + esc(x.kind === 'action' ? 'פעולה מתוך מטרה' : kindOf(x)[2]) + '</h2><p class="muted">' + (sc ? esc(sc.name) + ' · ' : '') + 'יום ' + dayName(x.date) + '</p>' +
      '<label><span>תאריך</span><input type="date" id="dd" min="2026-08-01" max="2027-08-31" value="' + esc(x.date) + '"' + ro + '></label><label><span>פירוט</span><textarea id="dt" rows="2" maxlength="1000"' + ro + '>' + esc(x.text) + '</textarea></label>' +
      '<label class="line"><input type="checkbox" id="dc"' + (x.done ? ' checked' : '') + ro + '> בוצע</label><div class="btns">' + (edit() ? '<button type="button" class="btn" id="dsave">שמירה</button><button type="button" class="btn ghost" id="ddel">מחיקה</button>' : '') + '<button type="button" class="btn ghost" id="dx">סגירה</button></div>';
    document.body.appendChild(d); d.showModal();
    d.addEventListener('close', closeDlg); d.addEventListener('click', function (e) { if (e.target === d) closeDlg(); });
    $('#dx').onclick = closeDlg;
    if (!edit()) return;
    $('#dsave').onclick = function () {
      if (!okDate($('#dd').value)) { toast('התאריך צריך להיות בין אוגוסט 2026 לאוגוסט 2027.'); return; }
      x.date = $('#dd').value; x.text = $('#dt').value.trim(); x.done = $('#dc').checked ? x.done || S.plan.today : ''; touch(x, true); closeDlg(); render();
      var k = kindOf(x); if (k && outWin(k, x.date)) toast('נשמר. שימו לב: ' + k[2] + ' מתוכנן בין ' + winTxt(win(k)) + '.');
    };
    $('#ddel').onclick = function () { if (confirm('למחוק?')) { closeDlg(); remove(x); } };
  }

  /* ===== המטרות שלי ===== */
  function goalsView() {
    var gs = items(S.sem, 'goal');
    if (!gs.length && edit()) gs = [add({ semel: S.sem, kind: 'goal' })];
    APP.innerHTML = title('המטרות שלי', 'מה אני רוצה לקדם בבית הספר, מה עושים ועד מתי.') + schoolBar('#/goals/') + (gs.length ? '<div class="goals">' + gs.map(function (g, i) {
      var as = items(S.sem, 'action').filter(function (a) { return a.goal === g.id; }), dn = as.filter(function (a) { return a.done; }).length;
      return '<section class="goalc g' + i % 4 + '"><div class="g-top"><span class="num">' + (i + 1) + '</span>' + area(g, 'המטרה שלי בבית הספר', 'goal-t', 'מטרה ' + (i + 1)) + (edit() ? delBtn(g, 'מחיקת המטרה והפעולות שלה') : '') + '</div>' +
        (as.length ? '<div class="bar" title="בוצעו ' + dn + ' מתוך ' + as.length + '"><i style="width:' + Math.round(100 * dn / as.length) + '%"></i></div><div class="a-h"><span>פעולות</span><span>דד ליין</span></div><ul class="acts">' + as.map(function (a) {
          return '<li class="' + (a.done ? 'done' : a.date && a.date < S.plan.today ? 'late' : '') + '"><label class="ck"><input type="checkbox" data-id="' + esc(a.id) + '" data-f="done"' + (a.done ? ' checked' : '') + (edit() ? '' : ' disabled') + ' aria-label="בוצע"></label>' + area(a, 'מה הפעולה', '', 'הפעולה') +
            '<input type="date" min="2026-08-01" max="2027-08-31" data-id="' + esc(a.id) + '" data-f="date" value="' + esc(a.date) + '" aria-label="דד ליין" class="' + (a.date ? '' : 'need') + '"' + (edit() ? '' : ' disabled') + '>' + (edit() ? delBtn(a, 'מחיקה') : '') + '</li>';
        }).join('') + '</ul>' : '') + (edit() ? '<button type="button" class="addl" data-add="action" data-goal="' + esc(g.id) + '">' + I.plus + 'פעולה</button>' : '') + '</section>';
    }).join('') + '</div>' : D.stateBox('info', 'עוד לא נכתבו מטרות', '')) + (edit() ? '<button type="button" class="btn" data-add="goal">' + I.plus + 'מטרה חדשה</button>' : '');
    center('.sbar .on');
  }
  function area(x, ph, cls, lab) { return '<textarea rows="1" maxlength="1000" class="' + (cls || '') + '" data-id="' + esc(x.id) + '" data-f="text" aria-label="' + esc(lab) + '" placeholder="' + esc(ph) + '"' + (edit() ? '' : ' readonly') + '>' + esc(x.text) + '</textarea>'; }
  function delBtn(x, t) { return '<button type="button" class="del" data-del="' + esc(x.id) + '" aria-label="' + esc(t) + '" title="' + esc(t) + '">' + I.trash + '</button>'; }

  /* ===== צ'ק ליסט חודשי: סעיפי ערכת הפיקוח (kit.js), ומה שיש בלוז ובמטרות באותו חודש ===== */
  function mline(x, noSchool) {
    var sc = schoolOf(x.semel), late = !x.done && x.date < S.plan.today;
    return '<li class="k-' + x.kind + (x.done ? ' done' : late ? ' late' : '') + '"><label class="ck"><input type="checkbox" data-id="' + esc(x.id) + '" data-f="done"' + (x.done ? ' checked' : '') + (edit() ? '' : ' disabled') + ' aria-label="בוצע: ' + esc(label(x)) + '"></label>' +
      '<span class="d">' + x.date.slice(8) + '.' + x.date.slice(5, 7) + '</span><span class="t"><b>' + esc(label(x)) + '</b>' + (noSchool || !sc ? '' : '<small>' + esc(sc.name) + '</small>') + '</span></li>';
  }
  function kitRow(k) { return items('', 'check').filter(function (x) { return x.goal === k[0]; })[0]; }
  /* לאילו בתי ספר הסעיף שייך: ועדה לפי מגזר, ולא בבית ספר שאין בו ועדה השנה */
  function kitSems(k) { return mySchools().filter(function (s) { return !(k[4] && (k[4] === 'ערבי') !== (s.sector === 'ערבי')) && !(/ועדות מלוות/.test(k[2]) && noVaada(s.semel)); }).map(function (s) { return s.semel; }); }
  function kitDone(k) { var r = kitRow(k), t = r ? r.text : ''; if (!k[3]) return t === 'all' ? ['all'] : []; var ok = kitSems(k); return t.split(',').filter(function (s) { return ok.indexOf(s) > -1; }); }
  function kitSet(k, arr) { var r = kitRow(k) || add({ kind: 'check', semel: '', goal: k[0] }); r.text = arr.join(','); touch(r); }
  function kitOf(m) { return window.PLAN_KIT.filter(function (k) { return k[1].split(',').indexOf(m) > -1 && (!k[3] || kitSems(k).length); }); }
  function kitBy(id) { return window.PLAN_KIT.filter(function (k) { return k[0] === id; })[0]; }
  function prog(m) {
    var a = 0, b = 0;
    kitOf(m).forEach(function (k) { a += kitDone(k).length; b += k[3] ? kitSems(k).length : 1; });
    dated().forEach(function (x) { if (x.date.slice(0, 7) === m) { b++; if (x.done) a++; } });
    return b ? Math.round(100 * a / b) : 0;
  }
  function ring(p) { return '<svg class="ring" width="44" height="44" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle class="v" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="' + p + ' 100" transform="rotate(-90 18 18)"' + (p ? '' : ' visibility="hidden"') + '/></svg>'; }
  var OPEN = {};
  function checkView() {
    var cur = S.plan.today.slice(0, 7), m = S.cm = S.cm || (YEAR.indexOf(cur) > -1 ? cur : YEAR[0]), own = dated().filter(function (x) { return x.date.slice(0, 7) === m; }), p = prog(m);
    var old = m === cur ? dated().filter(function (x) { return !x.done && x.date.slice(0, 7) < cur; }) : [], ro = edit() ? '' : ' disabled';
    APP.innerHTML = title('צ\'ק ליסט חודשי', '') + '<nav class="months" aria-label="חודשים">' + YEAR.map(function (x) { return '<button type="button" data-m="' + x + '" class="' + (x === m ? 'on' : '') + (x === cur ? ' cur' : '') + '"' + (x === m ? ' aria-current="true"' : '') + '>' + monthShort(x) + '</button>'; }).join('') + '</nav>' +
      '<div class="mhead">' + ring(p) + '<div><h2>' + monthName(m) + '</h2><p>' + p + '% בוצע</p></div></div>' +
      '<div class="two wide"><section class="card c-lilac"><h2>' + I.tick + 'משימות הפיקוח</h2><ul class="kit">' + kitOf(m).map(function (k) {
        var sems = kitSems(k), d = kitDone(k), all = k[3] ? d.length >= sems.length : d.length > 0;
        return '<li class="' + (all ? 'done' : '') + '"><label class="ck"><input type="checkbox" data-kit="' + k[0] + '"' + (all ? ' checked' : '') + ro + ' aria-label="' + esc(k[2]) + '"></label><div><span class="kt">' + esc(k[2]) + '</span>' +
          (k[3] ? '<button type="button" class="cnt" data-open="' + k[0] + '" aria-expanded="' + !!OPEN[k[0]] + '">' + d.length + ' מתוך ' + sems.length + ' בתי ספר</button>' : '') +
          (k[3] && OPEN[k[0]] ? '<div class="spick">' + sems.map(function (s) { var o = d.indexOf(s) > -1; return '<button type="button" data-ks="' + k[0] + '|' + esc(s) + '" aria-pressed="' + o + '"' + ro + '>' + (o ? I.check : '') + esc(schoolOf(s).name) + '</button>'; }).join('') + '</div>' : '') + '</div></li>';
      }).join('') + '</ul></section><div><section class="card c-sky"><h2>' + I.cal + 'מהלוז ומהמטרות שלי</h2>' + (own.length ? '<ul class="mlist">' + own.map(function (x) { return mline(x); }).join('') + '</ul>' : '<p class="muted">אין תאריכים בחודש הזה.</p><a class="more" href="#/luz">ללוז</a>') + '</section>' +
      (old.length ? '<section class="card c-coral"><details class="fold"' + (S.oldOpen ? ' open' : '') + ' id="oldB"><summary><h2>' + I.alert + 'לא סומנו מחודשים קודמים (' + old.length + ')</h2></summary><ul class="mlist">' + old.map(function (x) { return mline(x); }).join('') + '</ul></details></section>' : '') + '</div></div>';
    center('.months .on');
    if ($('#oldB')) $('#oldB').ontoggle = function () { S.oldOpen = this.open; };
    $$('[data-m]', APP).forEach(function (b) { b.onclick = function () { S.cm = b.dataset.m; checkView(); }; });
    $$('[data-open]', APP).forEach(function (b) { b.onclick = function () { OPEN[b.dataset.open] = !OPEN[b.dataset.open]; checkView(); }; });
    $$('[data-kit]', APP).forEach(function (b) { b.onchange = function () { var k = kitBy(b.dataset.kit); kitSet(k, b.checked ? (k[3] ? kitSems(k) : ['all']) : []); checkView(); }; });
    $$('[data-ks]', APP).forEach(function (b) { b.onclick = function () { var a = b.dataset.ks.split('|'), k = kitBy(a[0]), d = kitDone(k), i = d.indexOf(a[1]); if (i > -1) d.splice(i, 1); else d.push(a[1]); kitSet(k, d); checkView(); }; });
  }

  /* ===== מטה: מעקב ===== */
  function trackView() {
    var L = S.plan.sups.map(function (s) { return { s: s, st: supStatus(s) }; }).sort(function (a, b) { return a.s.name.localeCompare(b.s.name, 'he'); });
    var not = L.filter(function (x) { return x.st.full < x.st.all; });
    APP.innerHTML = '<div class="ph"><div><h1>מעקב</h1><p>השלימו את התוכנית: ' + (L.length - not.length) + ' מתוך ' + L.length + '</p></div>' + (not.length ? '<button type="button" class="btn ghost" id="copy">העתקת מי שטרם השלימו (' + not.length + ')</button>' : '') + '</div>' +
      '<div class="sups">' + L.map(function (x, i) {
        return '<a class="supc g' + i % 4 + '" href="#/luz" data-sup="' + esc(x.s.id) + '">' + ring(Math.round(100 * x.st.full / (x.st.all || 1))) + '<span><b>' + esc(x.s.name) + '</b><small>תוכנית מלאה ב-' + x.st.full + ' מתוך ' + x.st.all + ' בתי ספר · ' + (x.st.full === x.st.all ? 'הושלמה' : x.st.started ? 'בתהליך' : 'טרם התחיל') + '</small></span></a>';
      }).join('') + '</div>';
    $$('[data-sup]', APP).forEach(function (a) { a.addEventListener('click', function () { S.sup = a.dataset.sup; S.sem = ''; S.month = ''; store(SUP_KEY, S.sup); store(SEM_KEY, null); }); });
    if ($('#copy')) $('#copy').onclick = function () { copy(not.map(function (x) { return x.s.name; }).join('\n')); };
  }
  function copy(t) {
    var old = function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); toast(ok ? 'הועתק' : 'ההעתקה לא הצליחה'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('הועתק'); }, old); else old();
  }

  /* ===== אירועים של כל הטפסים ===== */
  function change(el, now) {
    var it = find(el.dataset.id), f = el.dataset.f;
    if (!it || !edit()) return;
    if (f === 'done') { it.done = el.checked ? S.plan.today : ''; touch(it, true); render(); return; }
    if (f === 'date') {
      if (el.value && !okDate(el.value)) { if (now) toast('התאריך צריך להיות בין אוגוסט 2026 לאוגוסט 2027.'); return; }
      if (it.date === el.value) return;
      it.date = el.value; el.classList.toggle('need', !el.value);
    } else { if (it.text === el.value) return; it.text = el.value; }
    touch(it, now && f !== 'text');
  }
  APP.addEventListener('input', function (e) { if (e.target.dataset.f === 'text') change(e.target, false); });
  APP.addEventListener('change', function (e) { if (e.target.dataset.f) change(e.target, true); });
  APP.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]'), d = e.target.closest('[data-del]');
    if (a) {
      var it = add({ semel: S.sem, kind: a.dataset.add, goal: a.dataset.goal || '' });
      render(); var el = $('[data-id="' + it.id + '"][data-f="text"]'); if (el) el.focus();
    } else if (d) {
      var x = find(d.dataset.del); if (!x) return;
      var full = x.text || x.date || items(x.semel, 'action').some(function (y) { return y.goal === x.id; });
      if (!full || confirm(x.kind === 'goal' ? 'למחוק את המטרה ואת הפעולות שלה?' : 'למחוק?')) { d.disabled = true; remove(x).then(function () { d.disabled = false; }); }
    }
  });

  $('#help').href = 'mailto:merhav@pedagogiamh.co.il?subject=' + encodeURIComponent('תוכנית עבודה למפקחים: נתקלתי בבעיה') + '&body=' + encodeURIComponent('שלום,\nבית הספר: \nמה ניסיתי לעשות: \nמה קרה: \n');
  route();
})();
