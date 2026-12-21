/* תוכנית עבודה למפקחים (מיטל, 21.12.26). השרת: רויטל\noar-gas (Plan.js). הכניסה של נוער: מי שכבר בתוך נוער, נכנס ישר.
   מאגר ציבורי: אין כאן נתון על בית ספר, אדם או מייל. dash.js נוצר מ-noar/app.js (אותן קוביות של "סיכום בית הספר").
   ניתוב: #/ החודש שלי (מטה: מעקב) · #/schools · #/s/<סמל>/<חלק> — כל חלק בדף משלו, מהתפריט */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycby5B1DZNqxs35dAZdDQIdh6PNzYHQ1MWQAqhDsxji_WnYKd8SXU_nR6Bj2zqS5eAX777Q/exec';
  var KEY = 'noar_session', AS_KEY = 'tochnit_as', SEM_KEY = 'tochnit_semel', SUP_KEY = 'tochnit_sup';
  var D = window.NoarDash, esc = D.esc;
  var APP = document.getElementById('app'), SIDE = document.getElementById('side');
  var S = { token: '', me: null, as: '', home: null, plan: null, schools: {}, sem: '', sup: '', month: '', loadP: null };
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
    S = { token: '', me: null, as: '', home: null, plan: null, schools: {}, sem: '', sup: '', month: '', loadP: null };
    $('#saved').textContent = '';
    if (silent) toast('הכניסה פגה. נכנסים שוב.');
    if (location.hash && location.hash !== '#/') location.hash = '#/'; else route();
  }

  /* ===== נתוני התוכנית ===== */
  var PARTS = [['matzav', 'תמונת מצב', 'chart'], ['gaps', 'חוסרים', 'alert'], ['goals', 'המטרות שלי', 'target'], ['visits', 'ביקורים', 'walk'], ['vaada', 'ועדות מלוות', 'users'], ['proj', 'צפייה בפרויקטים', 'eye'], ['staff', 'הנהלה וצוות', 'chat']];
  var KIND_PART = { visit: 'visits', vaada: 'vaada', proj: 'proj', staff: 'staff', action: 'goals' };
  var ORD = { 1: 'ראשונה', 2: 'שנייה' }, WHO = { 1: 'הנהלה', 2: 'צוות' };
  var MONTHS = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08'];
  var MN = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  function monthName(m) { return MN[+m.slice(5) - 1] + ' ' + m.slice(0, 4); }
  function dayName(d) { return ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'][new Date(d + 'T12:00:00').getDay()]; }
  function edit() { return !!(S.plan && S.plan.canEdit); }
  function supObj() { var a = (S.plan && S.plan.sups) || []; return edit() ? a[0] : a.filter(function (x) { return x.id === S.sup; })[0] || null; }
  function schoolOf(semel) { return ((S.home && S.home.schools) || []).filter(function (x) { return x.semel === semel; })[0] || null; }
  function mySchools(sup) { sup = sup || supObj(); return sup ? sup.semels.map(schoolOf).filter(Boolean).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); }) : []; }
  function items(semel, kind, supId) {
    var id = supId || (supObj() || {}).id;
    return ((S.plan && S.plan.items) || []).filter(function (x) { return x.by === id && (!semel || x.semel === semel) && (!kind || x.kind === kind); });
  }
  function byDate(a, b) { return (a.date || '9') < (b.date || '9') ? -1 : (a.date || '9') > (b.date || '9') ? 1 : 0; }
  function noVaada(semel) { return S.plan.noVaada.indexOf(semel) > -1; }
  /* מה חסר כדי שהתוכנית של בית הספר תהיה מלאה */
  function status(semel, supId) {
    var its = items(semel, '', supId), n = function (k) { return its.filter(function (x) { return x.kind === k && x.date; }).length; }, noV = noVaada(semel);
    var o = { goals: its.some(function (g) { return g.kind === 'goal' && g.text; }) && n('action') > 0, visits: n('visit') > 0, vaada: noV || n('vaada') >= 2, proj: n('proj') >= 2, staff: n('staff') > 0 };
    var t = { goals: n('action'), visits: n('visit'), vaada: n('vaada') + '/2', proj: n('proj') + '/2', staff: n('staff') };
    if (noV) t.vaada = 'אין השנה';
    var miss = [];
    PARTS.forEach(function (p) { if (p[0] in o && !o[p[0]]) miss.push(p[1]); });
    return { ok: o, txt: t, miss: miss, started: its.some(function (x) { return x.text || x.date; }) };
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
  SIDE.addEventListener('change', function (e) { if (e.target.id === 'pick' && e.target.value) { var h = hash(); openSide(false); location.hash = '#/s/' + e.target.value + '/' + (h[0] === 's' && h[2] || 'matzav'); } });

  function hash() { return location.hash.replace(/^#\/?/, '').split('/'); }
  function menu() {
    if (!S.plan) return;
    if (document.activeElement && document.activeElement.id === 'pick') return;
    var h = hash(), on = function (x) { return x ? ' class="on" aria-current="page"' : ''; }, sup = supObj(), o = '<div class="side-head"><b>תפריט</b><button type="button" class="icon-btn" data-close aria-label="סגירת התפריט">' + I.x + '</button></div><nav class="nav">';
    if (!edit()) o += '<a href="#/"' + on(!h[0]) + '>' + I.list + 'מעקב</a>';
    if (sup) {
      o += '<a href="' + (edit() ? '#/' : '#/month') + '"' + on(edit() ? !h[0] || h[0] === 'month' : h[0] === 'month') + '>' + I.cal + (edit() ? 'החודש שלי' : 'החודש') + '</a>';
      o += '<a href="#/schools"' + on(h[0] === 'schools') + '>' + I.school + 'בתי הספר</a>';
      o += '<label class="pick"><span>בית ספר</span><select id="pick"><option value="">בחירה מהרשימה</option>' + mySchools().map(function (s) { return '<option value="' + esc(s.semel) + '"' + (s.semel === S.sem ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>';
      if (S.sem && schoolOf(S.sem)) {
        var st = status(S.sem), link = function (p) {
          var k = p[0], t = k in st.ok ? (st.ok[k] ? I.check : esc(typeof st.txt[k] === 'string' ? st.txt[k] : 'חסר')) : '';
          return '<a href="#/s/' + esc(S.sem) + '/' + k + '"' + on(h[0] === 's' && h[2] === k) + '>' + I[p[2]] + esc(p[1]) + (t ? '<span class="st">' + t + '</span>' : '') + '</a>';
        };
        o += PARTS.slice(0, 3).map(link).join('') + '<details class="nav-group" open><summary>הלוז שלי</summary>' + PARTS.slice(3).map(link).join('') + '</details>';
      }
    }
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
      S.home = r[0]; S.plan = r[1]; S.me = r[0].me || S.me; header();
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
  function render(top) {
    var h = hash();
    if (!edit() && !supObj() && h[0]) { location.replace('#/'); return; }
    if (h[0] === 's') {
      var ok = mySchools().some(function (s) { return s.semel === h[1]; }), part = PARTS.filter(function (p) { return p[0] === h[2]; })[0];
      if (!ok) { location.replace('#/'); return; }
      if (!part) { location.replace('#/s/' + h[1] + '/matzav'); return; }
      S.sem = h[1]; store(SEM_KEY, S.sem); menu();
      VIEW[h[2]](schoolOf(h[1]), part);
    } else { menu(); if (h[0] === 'schools') schoolsView(); else if (!edit() && h[0] !== 'month') trackView(); else monthView(); }
    if (top) { window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', function () { flush(); route(); });

  function roBar() { return edit() ? '' : '<div class="ro"><span>התוכנית של ' + esc(supObj().name) + ' · לקריאה בלבד</span><a href="#/">חזרה למעקב</a></div>'; }
  function head(sc, part, note) { return roBar() + '<div class="page-head"><p class="where">' + esc(sc.name) + '</p><h1>' + esc(part[1]) + '</h1>' + (note ? '<div class="meta">' + note + '</div>' : '') + '</div>'; }

  /* ===== החודש שלי ===== */
  function label(x) {
    if (x.kind === 'action') return x.text || 'פעולה';
    var t = { visit: 'ביקור', vaada: 'ועדה מלווה ' + ORD[x.slot], proj: 'צפייה בפרויקט', staff: 'פגישה עם ה' + WHO[x.slot || 1] }[x.kind];
    return t + (x.text ? ' · ' + x.text : '');
  }
  function mline(x) {
    var sc = schoolOf(x.semel), late = !x.done && x.date < S.plan.today;
    return '<li class="' + (x.done ? 'done' : late ? 'late' : '') + '"><label class="ck"><input type="checkbox" data-id="' + esc(x.id) + '" data-f="done"' + (x.done ? ' checked' : '') + (edit() ? '' : ' disabled') + ' aria-label="בוצע: ' + esc(label(x)) + '"></label>' +
      '<span class="d">' + x.date.slice(8) + '.' + x.date.slice(5, 7) + '<small>' + dayName(x.date) + '</small></span><a href="#/s/' + esc(x.semel) + '/' + KIND_PART[x.kind] + '"><b>' + esc(label(x)) + '</b><span class="small muted">' + esc(sc ? sc.name : '') + '</span></a></li>';
  }
  function monthView() {
    var cur = S.plan.today.slice(0, 7);
    if (!S.month) S.month = MONTHS.indexOf(cur) > -1 ? cur : MONTHS[0];
    var i = MONTHS.indexOf(S.month), sems = supObj().semels, all = items().filter(function (x) { return x.kind !== 'goal' && x.date && sems.indexOf(x.semel) > -1; }).sort(byDate);
    var list = all.filter(function (x) { return x.date.slice(0, 7) === S.month; }), old = S.month === cur ? all.filter(function (x) { return !x.done && x.date.slice(0, 7) < cur; }) : [];
    var done = list.filter(function (x) { return x.done; }).length;
    APP.innerHTML = roBar() + '<div class="page-head"><h1>' + (edit() ? 'החודש שלי' : 'החודש') + '</h1></div>' +
      '<div class="mnav"><button type="button" class="btn ghost" data-m="-1"' + (i <= 0 ? ' disabled' : '') + '>הקודם</button><h2>' + monthName(S.month) + '</h2><button type="button" class="btn ghost" data-m="1"' + (i >= MONTHS.length - 1 ? ' disabled' : '') + '>הבא</button></div>' +
      (list.length ? '<div class="card"><p class="count-line">בוצעו ' + done + ' מתוך ' + list.length + '</p><ul class="mlist">' + list.map(mline).join('') + '</ul></div>' :
        '<div class="state">' + I.cal + '<div><b>אין פעולות או ביקורים בחודש הזה</b><div class="small">כל תאריך שנכתב בתוכנית של בית ספר מופיע כאן לבד.</div>' + (edit() ? '<div class="btns"><a class="btn" href="#/schools">לבתי הספר</a></div>' : '') + '</div></div>') +
      (old.length ? '<h2 class="section-title">פתוח מחודשים קודמים</h2><div class="card"><ul class="mlist">' + old.map(mline).join('') + '</ul></div>' : '');
    $$('[data-m]', APP).forEach(function (b) { b.onclick = function () { S.month = MONTHS[i + +b.dataset.m]; monthView(); }; });
  }

  /* ===== בתי הספר ===== */
  function schoolsView() {
    var L = mySchools(), full = L.filter(function (s) { return !status(s.semel).miss.length; }).length;
    APP.innerHTML = roBar() + '<div class="page-head"><h1>בתי הספר</h1><div class="meta">תוכנית מלאה ב-' + full + ' מתוך ' + L.length + '</div></div><div class="grid">' + L.map(function (s) {
      var st = status(s.semel);
      return '<a class="stile" href="#/s/' + esc(s.semel) + '/matzav"><span class="nm">' + esc(s.name) + (s.red ? ' <span class="tag red">בית ספר אדום</span>' : '') + '</span><span class="sub">' + (st.miss.length ? (st.started ? 'חסר: ' + esc(st.miss.join(', ')) : 'טרם התחיל') : 'התוכנית מלאה') + '</span></a>';
    }).join('') + '</div>';
  }

  /* ===== מטה: מעקב ===== */
  function trackView() {
    var L = S.plan.sups.map(function (s) { return { s: s, st: supStatus(s) }; }).sort(function (a, b) { return a.s.name.localeCompare(b.s.name, 'he'); });
    var not = L.filter(function (x) { return x.st.full < x.st.all; });
    APP.innerHTML = '<div class="page-head"><h1>מעקב</h1><div class="meta">השלימו את התוכנית: ' + (L.length - not.length) + ' מתוך ' + L.length + '</div></div>' +
      (not.length ? '<div class="btns" style="margin:0 0 14px"><button type="button" class="btn ghost" id="copy">העתקת מי שטרם השלימו (' + not.length + ')</button></div>' : '') +
      '<div class="grid">' + L.map(function (x) {
        return '<a class="stile" href="#/schools" data-sup="' + esc(x.s.id) + '"><span class="nm">' + esc(x.s.name) + ' <span class="tag ' + (x.st.full === x.st.all ? 'green' : x.st.started ? 'amber' : 'grey') + '">' + (x.st.full === x.st.all ? 'הושלמה' : x.st.started ? 'בתהליך' : 'טרם התחיל') + '</span></span><span class="sub">תוכנית מלאה ב-' + x.st.full + ' מתוך ' + x.st.all + ' בתי ספר</span></a>';
      }).join('') + '</div>';
    $$('[data-sup]', APP).forEach(function (a) { a.addEventListener('click', function () { S.sup = a.dataset.sup; S.sem = ''; S.month = ''; store(SUP_KEY, S.sup); store(SEM_KEY, null); }); });
    if ($('#copy')) $('#copy').onclick = function () { copy(not.map(function (x) { return x.s.name; }).join('\n')); };
  }
  function copy(t) {
    var old = function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); toast(ok ? 'הועתק' : 'ההעתקה לא הצליחה'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('הועתק'); }, old); else old();
  }

  /* ===== בית ספר: נתונים ===== */
  var SECS = ['talmidim', 'tichnunGap', 'maarachot', 'rasmi', 'aklim', 'chosarim', 'hatmada', 'mipui', 'chanichut'];
  function school(semel) {
    if (S.schools[semel]) return Promise.resolve(S.schools[semel]);
    return api('school', { semel: semel, sections: SECS }).then(function (r) { if (!r.ok) throw r; S.schools[semel] = r; return r; });
  }
  function withSchool(sc, part, note, fn) {
    var here = location.hash;
    APP.innerHTML = head(sc, part, note) + '<div id="body"><div class="loading">טוען…</div></div>';
    school(sc.semel).then(function (r) { if (location.hash === here && $('#body')) $('#body').innerHTML = fn(r); }, function (e) { if (e && e.message !== 'session' && location.hash === here && $('#body')) $('#body').innerHTML = D.stateBox('info', errText(e), ''); });
  }
  function sys(r, id) { return ((r.sections.maarachot && r.sections.maarachot.rows) || []).filter(function (x) { return x.sub === id && x.data; }).map(function (x) { return x.data; })[0] || null; }

  var VIEW = {
    matzav: function (sc, part) {
      withSchool(sc, part, '', function (r) {
        var m = D.metricsSlide(r.sections.hatmada, sc.semel, sc.network);
        return (sc.red ? '<div class="card"><div class="tags">' + D.redTags(sc.red, sc.semel, sc.network) + '</div></div>' : '') + D.dashRow(r.school, r.sections) +
          (m ? '<details class="grp"><summary>מדדי צמיחה והתמדה</summary><div class="in">' + m + '</div></details>' : '') +
          '<div class="btns"><a class="btn ghost" href="../noar/#/s/' + esc(sc.semel) + '/sikum" target="_blank" rel="noopener">לסיכום המלא של בית הספר</a></div>';
      });
    },
    gaps: function (sc, part) {
      withSchool(sc, part, '', function (r) {
        var n = sys(r, 'nispach'), miss = n && Array.isArray(n.missing) ? n.missing.map(function (x) { return x && x[0]; }).filter(function (x) { return x && !(r.school.noChanichut && x === 'רכז.ת חניכות'); }) : [];
        var other = ((r.sections.chosarim && r.sections.chosarim.rows) || []).filter(function (x) { var d = x.data || {}; return !d.closedAt && d.status !== 'סגור' && !/nispach/.test(x.sub); });
        var ul = function (a) { return '<ul class="list">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
        return '<h2 class="section-title">בעלי תפקידים</h2><div class="card">' + (!n ? 'אין עדיין נתון מהנספח.' : !n.sent ? '<span class="miss">נספח בעלי התפקידים טרם הוגש.</span>' : miss.length ? '<p class="count-line">לא אוישו ' + miss.length + '</p>' + ul(miss) : 'כל התפקידים אוישו.') + '</div>' +
          '<h2 class="section-title">נתוני גמר</h2><div class="card">' + D.renderRasmi(r.sections.rasmi || { rows: [] }, r.school, r.sections.chanichut, false, true) + '</div>' +
          '<h2 class="section-title">חוסרים נוספים</h2><div class="card">' + (other.length ? ul(other.map(function (x) { return x.data && x.data.text || x.sub; })) : 'אין חוסרים פתוחים במערכות המחוברות.') + '</div>';
      });
    },
    goals: function (sc, part) {
      var gs = items(sc.semel, 'goal');
      if (!gs.length && edit()) gs = [add({ semel: sc.semel, kind: 'goal' })];
      APP.innerHTML = head(sc, part, 'לכל מטרה כותבים את הפעולות, ולכל פעולה תאריך.') + (gs.length ? gs.map(function (g, i) {
        var as = items(sc.semel, 'action').filter(function (a) { return a.goal === g.id; }).sort(byDate);
        return '<section class="card goalc"><h2>מטרה ' + (i + 1) + (edit() ? delBtn(g, 'מחיקת המטרה והפעולות שלה') : '') + '</h2>' + area(g, 'מה המטרה שלי בבית הספר', 'goal-t', 'מטרה ' + (i + 1)) +
          '<p class="sub-h">פעולות</p><ul class="rows">' + as.map(function (a) { return row(a, area(a, 'מה הפעולה', '', 'הפעולה')); }).join('') + '</ul>' + (edit() ? addBtn('action', 'הוספת פעולה', g.id) : as.length ? '' : '<p class="muted">אין פעולות.</p>') + '</section>';
      }).join('') : empty()) + (edit() ? '<div class="btns">' + addBtn('goal', 'הוספת מטרה') + '</div>' : '');
    },
    visits: function (sc, part) { free(sc, part, 'visit', 'לפי הנחיות התפקיד: ' + (sc.red ? 'בבית ספר אדום, ביקור אחת לחודש.' : 'ביקור אחת לחודש וחצי. אצל מנהל.ת חדש.ה, אחת לחודש.'), 'הוספת ביקור', function (x) { return area(x, 'מטרת הביקור', '', 'מטרת הביקור'); }); },
    staff: function (sc, part) {
      free(sc, part, 'staff', 'מתי תתקיים כל פגישה, עם מי ועל מה.', 'הוספת פגישה', function (x) {
        return '<select class="who2" data-id="' + esc(x.id) + '" data-f="slot" aria-label="עם מי"' + (edit() ? '' : ' disabled') + '>' + [1, 2].map(function (k) { return '<option value="' + k + '"' + (x.slot === k ? ' selected' : '') + '>' + WHO[k] + '</option>'; }).join('') + '</select>' + area(x, 'עם מי ועל מה', '', 'עם מי ועל מה');
      });
    },
    vaada: function (sc, part) {
      if (noVaada(sc.semel)) { APP.innerHTML = head(sc, part) + D.stateBox('info', 'אין ועדה מלווה השנה בבית הספר הזה', ''); return; }
      slots(sc, part, 'vaada', 'שתי ועדות בשנה. כותבים מתי תתקיים כל אחת.', function (k) { return 'ועדה ' + ORD[k]; }, 'הערות');
      /* מועד שכבר נקבע במעגל: מוצע, לא נכתב לבד */
      if (!edit()) return;
      var here = location.hash;
      school(sc.semel).then(function (r) {
        var v = sys(r, 'vaada');
        if (!v || location.hash !== here) return;
        [1, 2].forEach(function (k) {
          var d = v[k === 1 ? 'a' : 'b'] && v[k === 1 ? 'a' : 'b'].date, el = $('[data-hint="' + k + '"]'), it = items(sc.semel, 'vaada').filter(function (x) { return x.slot === k; })[0];
          if (!d || !el || !it || it.date === d) return;
          el.innerHTML = 'במעגל רשום המועד ' + D.fmtDate(d) + ' <button type="button" class="link">להשתמש בתאריך הזה</button>';
          $('button', el).onclick = function () { it.date = d; touch(it, true); render(); };
        });
      }, function () {});
    },
    proj: function (sc, part) { slots(sc, part, 'proj', 'צפייה בשני פרויקטים בשנה. כותבים מתי תתקיים כל אחת.', function (k) { return 'צפייה ' + ORD[k]; }, 'שם הפרויקט, מגמה או כיתה'); }
  };
  function empty() { return D.stateBox('info', 'עוד לא מולא', ''); }
  function free(sc, part, kind, note, addT, body) {
    var L = items(sc.semel, kind).sort(byDate);
    if (!L.length && edit()) L = [add({ semel: sc.semel, kind: kind, slot: kind === 'staff' ? 1 : 0 })];
    APP.innerHTML = head(sc, part, esc(note)) + (L.length ? '<div class="card"><ul class="rows">' + L.map(function (x) { return row(x, body(x)); }).join('') + '</ul></div>' : empty()) + (edit() ? '<div class="btns">' + addBtn(kind, addT) + '</div>' : '');
  }
  function slots(sc, part, kind, note, name, ph) {
    var L = [1, 2].map(function (k) { return items(sc.semel, kind).filter(function (x) { return x.slot === k; })[0] || (edit() ? add({ semel: sc.semel, kind: kind, slot: k }) : null); });
    APP.innerHTML = head(sc, part, esc(note)) + L.map(function (x, i) {
      return '<section class="card"><h2>' + name(i + 1) + '</h2>' + (x ? '<ul class="rows">' + row(x, area(x, ph, '', ph) + '<div class="maagal" data-hint="' + (i + 1) + '"></div>', true) + '</ul>' : '<p class="muted">עוד לא נקבע תאריך.</p>') + '</section>';
    }).join('');
  }
  function area(x, ph, cls, lab) { return '<textarea rows="1" maxlength="1000" class="' + (cls || '') + '" data-id="' + esc(x.id) + '" data-f="text" aria-label="' + esc(lab) + '" placeholder="' + esc(ph) + '"' + (edit() ? '' : ' readonly') + '>' + esc(x.text) + '</textarea>'; }
  function delBtn(x, t) { return '<button type="button" class="del" data-del="' + esc(x.id) + '" aria-label="' + esc(t) + '" title="' + esc(t) + '">' + I.trash + '</button>'; }
  function addBtn(kind, t, goal) { return '<button type="button" class="btn ghost" data-add="' + kind + '"' + (goal ? ' data-goal="' + esc(goal) + '"' : '') + '>' + I.plus + esc(t) + '</button>'; }
  function row(x, body, fixed) {
    return '<li class="' + (x.done ? 'done' : '') + '"><label class="ck" title="בוצע"><input type="checkbox" data-id="' + esc(x.id) + '" data-f="done"' + (x.done ? ' checked' : '') + (edit() ? '' : ' disabled') + ' aria-label="בוצע"></label>' +
      '<div class="dt"><input type="date" min="2026-08-01" max="2027-08-31" data-id="' + esc(x.id) + '" data-f="date" value="' + esc(x.date) + '" aria-label="תאריך"' + (x.date ? '' : ' class="need"') + (edit() ? '' : ' disabled') + '></div><div class="txt">' + body + '</div>' + (edit() && !fixed ? delBtn(x, 'מחיקה') : '<span class="del" aria-hidden="true"></span>') + '</li>';
  }

  /* ===== אירועים של כל הטפסים ===== */
  function change(el, now) {
    var it = find(el.dataset.id), f = el.dataset.f;
    if (!it || !edit()) return;
    if (f === 'done') { it.done = el.checked ? S.plan.today : ''; el.closest('li').classList.toggle('done', el.checked); }
    else if (f === 'slot') it.slot = +el.value;
    else if (f === 'date') {
      if (el.validity && (el.validity.rangeUnderflow || el.validity.rangeOverflow)) { if (now) toast('התאריך צריך להיות בין אוגוסט 2026 לאוגוסט 2027.'); return; }
      if (it.date === el.value) return;
      it.date = el.value; el.classList.toggle('need', !el.value);
    } else { if (it.text === el.value) return; it.text = el.value; }
    touch(it, now && f !== 'text');
    /* המונה בראש החודש מתעדכן מיד */
    if (f === 'done' && $('.mnav')) { var c = $('.mlist'), n = $('.count-line'); if (c && n) n.textContent = 'בוצעו ' + $$('input:checked', c).length + ' מתוך ' + $$('li', c).length; }
  }
  APP.addEventListener('input', function (e) { if (e.target.dataset.f === 'text') change(e.target, false); });
  APP.addEventListener('change', function (e) { if (e.target.dataset.f) change(e.target, true); });
  APP.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]'), d = e.target.closest('[data-del]');
    if (a) {
      var it = add({ semel: S.sem, kind: a.dataset.add, goal: a.dataset.goal || '', slot: a.dataset.add === 'staff' ? 1 : 0 });
      render();
      var el = $('[data-id="' + it.id + '"][data-f="' + (it.kind === 'goal' ? 'text' : 'date') + '"]'); if (el) el.focus();
    } else if (d) {
      var x = find(d.dataset.del); if (!x) return;
      var full = x.text || x.date || items(x.semel, 'action').some(function (y) { return y.goal === x.id; });
      if (!full || confirm(x.kind === 'goal' ? 'למחוק את המטרה ואת הפעולות שלה?' : 'למחוק?')) { d.disabled = true; remove(x).then(function () { d.disabled = false; }); }
    }
  });

  $('#help').href = 'mailto:merhav@pedagogiamh.co.il?subject=' + encodeURIComponent('תוכנית עבודה למפקחים: נתקלתי בבעיה') + '&body=' + encodeURIComponent('שלום,\nבית הספר: \nמה ניסיתי לעשות: \nמה קרה: \n');
  route();
})();
