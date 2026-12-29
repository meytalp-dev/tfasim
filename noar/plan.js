/* תוכנית העבודה של המפקחים בתוך נוער (מיטל, 27.12.26).
   השרת: noar-gas\Plan.js, אותו גיליון שהדף tochnit-mefakchim כותב אליו. מאגר ציבורי: אין כאן נתון על בית ספר, אדם או מייל.
   מפקח.ת: רק התוכנית שלו.ה, עם עריכה (השרת לא שולח תוכניות של אחרים). מטה: כל התוכניות, צפייה בלבד, ומבט ארצי.
   app.js קורא: init, sees, menu, page, tile, schoolPage, reset, pending. כל המחלקות ב-plan.css מתחילות ב-wp-.
   ניתוב:  מפקח.ת  #/tochnit/luz · goals · check
           מטה     #/tochnit (מבט ארצי) · #/tochnit/hodesh/<2026-12> · #/tochnit/m/<מזהה>/<all|luz|goals|check>/<חודש>
           שניהם   #/s/<סמל>/tochnit */
window.NoarPlan = (function () {
  'use strict';
  var F = window.NoarPlanForms;   /* הטפסים והיעדים של המפקח.ת: plan-forms.js */
  var X = null, GEN = 0, LOADED = '', LOADP = null;
  var ITEMS = [], SUPS = [], MYID = '', NOV = [], TODAY = '';
  var SID = '', SEM = '', CM = '', OPEN = {}, VIEW = null;
  var MIN = '2026-08-01', MAX = '2027-08-31';

  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var I = { plus: svg('<path d="M12 5v14M5 12h14"/>'), trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'), copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>') };
  /* סוג, מספר מקום, שם. החלונות: מיטל, 22.12.26 */
  var KINDS = [
    ['visit', 1, 'ביקור 1'], ['visit', 2, 'ביקור 2'], ['vaada', 1, 'ועדה מלווה ראשונה'], ['visit', 3, 'ביקור 3'], ['visit', 4, 'ביקור 4'], ['visit', 5, 'ביקור 5'], ['vaada', 2, 'ועדה מלווה שנייה'],
    ['sum', 1, 'מפגש סיכום שנה'], ['party', 1, 'מסיבת סיום'],
    ['proj', 1, 'צפייה בפרויקט ראשון'], ['proj', 2, 'צפייה בפרויקט שני'], ['staff', 1, 'פגישת הנהלה'], ['staff', 2, 'פגישת צוות'], ['task', 0, 'משימה אחרת']];
  var WIN = {
    visit1: ['2026-09-01', '2026-10-15'], visit2: ['2026-10-16', '2026-11-15'], vaada1: ['2026-11-16', '2026-12-31'],
    visit3: ['2027-01-01', '2027-02-15'], visit4: ['2027-02-16', '2027-03-31'], visit5: ['2027-04-01', '2027-05-15'],
    vaada2: ['2027-05-16', '2027-06-30'], sum1: ['2027-06-01', '2027-06-30'], party1: ['2027-06-01', '2027-06-30']
  };
  var SHORT = { visit1: 'ביקור 1', visit2: 'ביקור 2', vaada1: 'ועדה 1', visit3: 'ביקור 3', visit4: 'ביקור 4', visit5: 'ביקור 5', vaada2: 'ועדה 2', sum1: 'סיכום שנה', party1: 'מסיבת סיום' };
  var PAGES = [['luz', 'לוח מועדים', 'clock'], ['goals', 'יעדים', 'target'], ['check', 'צ׳ק ליסט חודשי', 'doc']];
  var MPAGES = [['all', 'מה נכתב']].concat(PAGES);   /* מטה: קודם מה שהמפקח.ת כתב.ה (28.12.26) */
  /* מה שנכתב עם תאריך, מקובץ לשורות במבט החודשי של המטה */
  var OWN = [['ביקורים בבתי הספר', ['visit']], ['ועדות מלוות', ['vaada']], ['פעולות מתוך היעדים', ['action']], ['פגישות ומשימות נוספות', ['proj', 'staff', 'task', 'sum', 'party']]];
  var YEAR = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08'];
  var MN = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var DAYN = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var ERR = { network: 'אין חיבור לשרת.', forbidden: 'אין הרשאה לתוכנית הזאת.', full: 'יש יותר מדי פריטים בבית הספר הזה.', bad: 'הפרטים לא תקינים.' };
  function errText(e) { return ERR[e] || 'משהו השתבש בשרת.'; }

  function esc(s) { return X.esc(s); }
  function q(s) { return document.querySelector(s); }
  function ms(m) { return MN[+m.slice(5) - 1]; }
  function mname(m) { return ms(m) + ' ' + m.slice(0, 4); }
  function dow(d) { return new Date(d + 'T12:00:00').getDay(); }
  function dm(d) { return +d.slice(8) + '.' + +d.slice(5, 7); }
  function win(k) { return WIN[k[0] + k[1]] || null; }
  function winTxt(w) { return dm(w[0]) + '–' + dm(w[1]); }
  function outWin(k, d) { var w = win(k); return !!(w && d && (d < w[0] || d > w[1])); }
  function okDate(d) { return /^\d{4}-\d\d-\d\d$/.test(d) && d >= MIN && d <= MAX; }
  function pct(a, b) { return b ? Math.floor(100 * a / b) : 0; }
  function curMonth() { var c = TODAY.slice(0, 7); return YEAR.indexOf(c) > -1 ? c : YEAR[0]; }
  function byName(a, b) { return nm(a).localeCompare(nm(b), 'he'); }
  function meter(a, b, t) { return '<div class="wp-meter"><div class="b"><i style="width:' + pct(a, b) + '%"></i></div><span>' + t + '</span></div>'; }
  function empty(t) { return '<p class="wp-empty">' + t + '</p>'; }

  /* ===== טעינה: פעם אחת לכל מבט ===== */
  function sees() { var r = X.role(); return X.open() && (r === 'mefakeach' || r === 'mateh'); }
  function load() {
    var role = X.role();
    if (LOADED === role) return Promise.resolve();
    if (LOADP && LOADP.role === role) return LOADP.p;
    var gen = ++GEN;
    var p = X.api('planGet', { as: role }).then(function (r) {
      if (gen !== GEN) return;
      LOADP = null;
      if (!r.ok) throw r;
      ITEMS = r.items; SUPS = r.sups; NOV = r.noVaada || []; TODAY = r.today; F.set(r.tofes);
      MYID = r.canEdit && r.sups[0] ? r.sups[0].id : '';
      LOADED = role;
    }, function (e) { LOADP = null; throw e; });
    LOADP = { role: role, p: p };
    return p;
  }
  /* החלפת מבט או יציאה: מה שעוד לא נשמר נשלח עכשיו, והזיכרון מתרוקן */
  function reset(expired) {
    if (!expired) flush();
    Object.keys(TM).forEach(function (k) { clearTimeout(TM[k]); }); TM = {}; DIRTY = {}; GEN++; LOADED = ''; LOADP = null; VIEW = null; closeDlg(); F.reset();
    ITEMS = []; SUPS = []; MYID = ''; NOV = []; SID = SEM = CM = SAVED = ''; OPEN = {};
  }

  /* ===== נתונים ===== */
  function find(id) { return ITEMS.filter(function (x) { return x.id === id; })[0]; }
  function supBy(id) { return SUPS.filter(function (s) { return s.id === id; })[0] || null; }
  function edit() { return !!MYID && SID === MYID; }
  function nm(semel) { var s = X.school(semel); return s ? s.name : 'סמל ' + semel; }
  function schools(sid) { var s = supBy(sid || SID); return s ? s.semels.slice().sort(byName) : []; }
  function items(semel, kind, sid) { sid = sid || SID; return ITEMS.filter(function (x) { return x.by === sid && (semel == null || x.semel === semel) && (!kind || x.kind === kind); }); }
  function byDate(a, b) { return (a.date || '9') < (b.date || '9') ? -1 : (a.date || '9') > (b.date || '9') ? 1 : 0; }
  function isDated(x) { return x.date && x.kind !== 'goal' && x.kind !== 'check'; }
  function dated(sid) { return items(null, '', sid).filter(isDated).sort(byDate); }
  function kindOf(x) { return KINDS.filter(function (k) { return k[0] === x.kind && (!k[1] || k[1] === x.slot); })[0]; }
  function label(x) { if (x.kind === 'action') return x.text || 'פעולה'; if (x.kind === 'task') return x.text || 'משימה'; return kindOf(x)[2] + (x.text ? ': ' + x.text : ''); }
  function lateOf(x) { return !x.done && x.date < TODAY; }
  /* כל המועדים של בית הספר נקבעו. היעדים הם של המפקח.ת והטפסים רשות, ולכן לא נספרים כאן */
  function full(semel, sid) {
    var its = items(semel, '', sid), n = function (k) { return its.filter(function (x) { return x.kind === k && x.date; }).length; };
    return n('visit') >= 5 && (NOV.indexOf(semel) > -1 || n('vaada') >= 2) && n('sum') > 0 && n('party') > 0 && n('proj') >= 2 && n('staff') > 0;
  }

  function fullN(s) { return { a: s.semels.filter(function (x) { return full(x, s.id); }).length, b: s.semels.length }; }

  /* ===== המשימות של חודש: מקור אחד למספרים, גם אצל המפקח.ת וגם במבט הארצי =====
     משימה לכל בית ספר נספרת לפי בתי ספר (9 מתוך 10, לא אפס). משימה כללית וכל מועד = 1 */
  function kitRow(k, sid) { return items('', 'check', sid).filter(function (x) { return x.goal === k[0]; })[0]; }
  function kitSems(k, sid) { return schools(sid).filter(function (s) { var r = X.school(s), ar = !!r && r.sector === 'ערבי'; return !(k[4] && (k[4] === 'ערבי') !== ar) && !(/ועדות מלוות/.test(k[2]) && NOV.indexOf(s) > -1); }); }
  function kitDone(k, sid) { var r = kitRow(k, sid), t = r ? r.text : ''; if (!k[3]) return t === 'all' ? ['all'] : []; var ok = kitSems(k, sid); return t.split(',').filter(function (s) { return ok.indexOf(s) > -1; }); }
  function kitN(k, sid) { return { a: kitDone(k, sid).length, b: k[3] ? kitSems(k, sid).length : 1 }; }
  function kitOf(m) { return window.PLAN_KIT.filter(function (k) { return k[1].split(',').indexOf(m) > -1; }); }
  function ownOf(m, sid, kinds) { return dated(sid).filter(function (x) { return x.date.slice(0, 7) === m && (!kinds || kinds.indexOf(x.kind) > -1); }); }
  function ownN(m, sid, kinds) { var o = ownOf(m, sid, kinds); return { a: o.filter(function (x) { return x.done; }).length, b: o.length }; }
  function sum(L) { return L.reduce(function (t, x) { return { a: t.a + x.a, b: t.b + x.b }; }, { a: 0, b: 0 }); }
  function monthN(m, sid) { return sum(kitOf(m).map(function (k) { return kitN(k, sid); }).concat(ownN(m, sid))); }

  /* ===== שמירה: פריט אחד בכל פעם, לבד ===== */
  var TM = {}, DIRTY = {}, BUSY = {}, SAVED = '';
  function saved(t, bad) { SAVED = t; var el = q('#wpSaved'); if (el) { el.textContent = t; el.classList.toggle('bad', !!bad); } }
  function pending() { return !!(Object.keys(DIRTY).length || Object.keys(BUSY).length || F.pending()); }
  function flush() { Object.keys(DIRTY).forEach(function (k) { push(DIRTY[k]); }); }
  function add(o) { var id = ''; while (id.length < 18) id += Math.random().toString(36).slice(2); var it = Object.assign({ id: id.slice(0, 18), slot: 0, goal: '', date: '', text: '', done: '', by: MYID, _new: true }, o); ITEMS.push(it); return it; }
  function touch(it, now) { DIRTY[it.id] = it; clearTimeout(TM[it.id]); saved('שומר…'); TM[it.id] = setTimeout(function () { push(it); }, now ? 0 : 900); }
  function push(it) {
    if (it._gone || !X.live()) return Promise.resolve();
    clearTimeout(TM[it.id]);
    if (BUSY[it.id]) return BUSY[it.id].then(function () { return DIRTY[it.id] ? push(it) : null; });
    var g = it.kind === 'action' ? find(it.goal) : null;   /* פעולה חדשה נשמרת רק אחרי המטרה שלה */
    if (g && g._new) return push(g).then(function () { return g._new ? null : push(it); });
    delete DIRTY[it.id];
    var was = it.id, gen = GEN;
    var p = X.api('planSave', { as: 'mefakeach', semel: it.semel, item: { id: it.id, kind: it.kind, slot: it.slot, goal: it.goal, date: it.date, text: it.text, done: !!it.done } }).then(function (r) {
      delete BUSY[was];
      if (gen !== GEN) { if (!r.ok) X.toast('שינוי אחד בתוכנית העבודה לא נשמר.'); return; }   /* המבט הוחלף: לא מנסים שוב בשם אחר */
      if (!r.ok) {
        DIRTY[was] = it; saved('לא נשמר', true); X.toast(errText(r.error) + ' מה שכתבת עוד כאן, וננסה לשמור שוב.');
        clearTimeout(TM[was]); TM[was] = setTimeout(function () { push(it); }, 15000); return;
      }
      delete it._new;
      if (r.item.id !== was) {   /* השרת מצא שורה קיימת לאותו מקום */
        if (DIRTY[was]) { DIRTY[r.item.id] = it; delete DIRTY[was]; clearTimeout(TM[was]); TM[r.item.id] = setTimeout(function () { push(it); }, 900); }
        [].forEach.call(document.querySelectorAll('[data-wpi="' + was + '"]'), function (e) { e.setAttribute('data-wpi', r.item.id); });
        ITEMS.forEach(function (x) { if (x.goal === was) x.goal = r.item.id; });
        it.id = r.item.id;
      }
      if (r.item.done) it.done = it.done ? r.item.done : '';
      if (!Object.keys(DIRTY).length) saved('נשמר');
    }, function () { delete BUSY[was]; });   /* הכניסה פגה: app.js כבר עבר למסך הכניסה */
    BUSY[was] = p; return p;
  }
  function remove(it) {
    function gone() { ITEMS = ITEMS.filter(function (x) { if (x !== it && x.goal !== it.id) return true; x._gone = true; clearTimeout(TM[x.id]); delete DIRTY[x.id]; return false; }); draw(); }
    return (BUSY[it.id] || Promise.resolve()).then(function () {
      if (it._new) return gone();
      saved('שומר…');
      return X.api('planDel', { as: 'mefakeach', semel: it.semel, id: it.id }).then(function (r) {
        if (!r.ok && r.error !== 'notfound') { saved('לא נשמר', true); X.toast(errText(r.error)); return; }
        saved('נשמר'); gone();
      }, function () {});
    });
  }
  window.addEventListener('beforeunload', function (e) { if (pending()) { e.preventDefault(); e.returnValue = ''; } });

  /* ===== ציור: רק התוכן שלנו, בלי לעבור בניתוב, כדי שהמיקום בדף והשדה הפעיל יישמרו ===== */
  function focusKey(el) {
    if (!el || !el.getAttribute || !el.closest('#wp')) return '';
    var a = ['data-ckf', 'data-wpkit', 'data-wpks', 'data-wpopen', 'data-wpm', 'data-wpstep', 'data-wpit', 'data-wpopenm'].filter(function (k) { return el.hasAttribute(k); })[0];
    return a ? '[' + a + '="' + el.getAttribute(a) + '"]' : el.hasAttribute('data-wpi') ? '[data-wpi="' + el.getAttribute('data-wpi') + '"][data-wpf="' + el.getAttribute('data-wpf') + '"]' : '';
  }
  function draw() {
    var box = q('#wp'); if (!VIEW || !box) return;
    var k = focusKey(document.activeElement);
    box.innerHTML = VIEW();
    [].forEach.call(box.querySelectorAll('.wp-scroll'), function (p) {
      var a = p.querySelector('.now,[aria-current=true]'); if (!a || p.scrollWidth <= p.clientWidth) return;
      var x = a.getBoundingClientRect(), y = p.getBoundingClientRect(); p.scrollLeft += x.left + x.width / 2 - y.left - y.width / 2;
    });
    if (k) { var el = box.querySelector(k); if (el) el.focus({ preventScroll: true }); }
  }
  function show(fn) { VIEW = fn; X.app.innerHTML = '<div id="wp"></div>'; draw(); window.scrollTo(0, 0); }
  function head(t, meta, back) {
    return (back || '') + '<div class="page-head wp-head"><div><h1>' + t + '</h1><div class="meta">' + meta + '</div></div><span class="wp-saved" id="wpSaved" role="status" aria-live="polite">' + esc(edit() ? SAVED : '') + '</span></div>';
  }
  function wait(hash, fn) {
    return load().then(function () { if (location.hash === hash) fn(); });
  }

  /* התפריט: אצל המפקח.ת שלושת חלקי התוכנית. אצל המטה הכותרת "פיקוח פדגוגי": תוכניות העבודה, ואיתן המיפוי הבית ספרי (mipui, קישור מוכן). מיטל, 29.12.26 */
  function menu(page, mipui) {
    mipui = mipui || '';
    if (!sees()) return mipui;
    var sup = X.role() === 'mefakeach', on = String(page || '').indexOf('tochnit') === 0 || (!sup && !!mipui && page === 'mipui');
    var L = sup ? PAGES.map(function (p) { return ['tochnit/' + p[0], p[1], p[2]]; }) : [['tochnit', 'תוכניות העבודה', 'grid'], ['tochnit/hodesh', 'משימות לפי חודש', 'doc']];
    return '<details class="nav-group"' + (on ? ' open' : '') + '><summary>' + (sup ? 'תוכנית העבודה שלי' : 'פיקוח פדגוגי') + '</summary>' + L.map(function (x) {
      return '<a href="#/' + x[0] + '"' + (page === x[0] ? ' class="on" aria-current="page"' : '') + '>' + X.ic(x[2]) + x[1] + '</a>';
    }).join('') + (sup ? '</details>' + mipui : mipui + '</details>');
  }
  function page(p) {
    var hash = location.hash, sup = X.role() === 'mefakeach';
    if (sup) {
      var sub = PAGES.some(function (x) { return x[0] === p[0]; }) ? p[0] : 'luz';
      X.side({ page: 'tochnit/' + sub });
      return wait(hash, function () { SID = MYID; pickSem(); show(function () { return planView(sub); }); });
    }
    if (p[0] === 'm') {
      X.side({ page: 'tochnit' });
      return wait(hash, function () {
        if (!supBy(p[1])) { location.replace('#/tochnit'); return; }
        var s = PAGES.some(function (x) { return x[0] === p[2]; }) ? p[2] : 'all';
        SID = p[1]; if (YEAR.indexOf(p[3]) > -1) CM = p[3]; pickSem(); show(function () { return planView(s); });
      });
    }
    if (p[0] === 'hodesh') {
      X.side({ page: 'tochnit/hodesh' });
      return wait(hash, function () { SID = ''; if (YEAR.indexOf(p[1]) > -1) CM = p[1]; show(monthView); });
    }
    X.side({ page: 'tochnit' });
    return wait(hash, function () { SID = ''; show(nationView); });
  }
  function pickSem() { var L = schools(); if (L.indexOf(SEM) < 0) SEM = L[0] || ''; }
  function planView(sub) {
    var L = schools(), ed = edit(), t = MPAGES.filter(function (x) { return x[0] === sub; })[0][1];
    var h = ed ? head(sub === 'goals' ? 'היעדים שלי' : t, 'תוכנית העבודה שלי · תשפ״ז · ' + L.length + ' בתי ספר')
      : head(esc(supBy(SID).name), 'תוכנית עבודה תשפ״ז · ' + L.length + ' בתי ספר · צפייה בלבד', X.back('#/tochnit', 'חזרה למבט הארצי')) +
        '<div class="seg th-nav" role="group" aria-label="חלקי התוכנית">' + MPAGES.map(function (x) { return '<a href="#/tochnit/m/' + esc(SID) + '/' + x[0] + '"' + (x[0] === sub ? ' class="on" aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</div>';
    if (!L.length) return h + empty('אין בתי ספר בתוכנית הזאת.');
    return h + (sub === 'all' ? wrote() : sub === 'goals' ? F.goalsPage(SID, ed, hasOld()) + goals() : sub === 'check' ? check() : luz());
  }

  /* ----- לוח מועדים (מיטל, 24.12.26: "פשוט וברור"): שורה לבית ספר, עמודה לכל מועד. בטלפון בוחרים בית ספר ----- */
  var STEPS = KINDS.filter(win), EXTRA = KINDS.filter(function (k) { return !win(k); });
  function opt(v, t, on) { return '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  function stepOf(list, k) { return list.filter(function (x) { return x.kind === k[0] && x.slot === k[1]; })[0]; }
  function stepsN(sem) { return STEPS.filter(function (k) { return !(k[0] === 'vaada' && NOV.indexOf(sem) > -1); }); }
  function cell(sem, k, list, ed) {
    if (k[0] === 'vaada' && NOV.indexOf(sem) > -1) return '<span class="wp-no">אין השנה</span>';
    var x = stepOf(list, k), on = x && x.date, st = !on ? '' : x.done ? 'done' : x.date < TODAY ? 'late' : x.date === TODAY ? 'today' : 'set';
    if (!on && !ed) return '<span class="wp-no">לא נקבע</span>';
    return '<button type="button" class="wp-cell ' + (st || 'none') + '" ' + (ed ? 'data-wpstep="' + esc(sem + '|' + k[0] + '|' + k[1]) : 'data-wpit="' + esc(x.id)) + '" aria-label="' + esc(k[2] + ', ' + nm(sem) + ', ' + (on ? X.fmtDate(x.date) + (st === 'done' ? ', בוצע' : st === 'late' ? ', עבר, עוד לא סומן שבוצע' : '') : 'קביעת תאריך')) + '">' +
      (on ? '<b>' + dm(x.date) + '</b>' + (st === 'done' ? '<small>בוצע</small>' : st === 'late' ? '<small>בוצע?</small>' : st === 'today' ? '<small>היום</small>' : '') : '<span>קביעת תאריך</span>') + '</button>';
  }
  function stepList(sem, list, ed) {
    return '<ul class="wp-steps">' + STEPS.map(function (k) { return '<li><div><b>' + k[2] + '</b><small>' + winTxt(win(k)) + '</small></div>' + cell(sem, k, list, ed) + '</li>'; }).join('') + '</ul>';
  }
  function luz() {
    var L = schools(), ed = edit(), next = dated().filter(function (x) { return !x.done && x.date >= TODAY && x.kind !== 'action'; }).slice(0, 4);
    var more = dated().filter(function (x) { return !win(kindOf(x) || ['action', 0]) && x.kind !== 'action'; });
    return '<section class="card"><h2>הקרובים</h2>' + (next.length ? '<ul class="wp-next">' + next.map(function (x) {
        return '<li><button type="button" data-wpit="' + esc(x.id) + '"><small>' + (x.date === TODAY ? 'היום' : 'יום ' + DAYN[dow(x.date)]) + '</small><b>' + dm(x.date) + '</b><span>' + esc(x.semel ? nm(x.semel) : label(x)) + '</span>' + (x.semel ? '<small>' + esc(x.kind === 'task' ? label(x) : kindOf(x)[2]) + '</small>' : '') + '</button></li>';
      }).join('') + '</ul>' : empty('אין מועדים קרובים.')) + '</section>' +
      stepsCard(L, ed) +
      '<section class="card"><div class="wp-xh"><h2>פגישות נוספות</h2>' + (ed ? '<button type="button" class="btn ghost" data-wpnew>' + I.plus + 'הוספת פגישה</button>' : '') + '</div>' +
      (lines(more) || empty('צפייה בפרויקטים, פגישות הנהלה וצוות ומשימות אחרות יופיעו כאן.')) + '</section>';
  }
  function stepsCard(L, ed) {
    return '<section class="card"><h2>הביקורים והוועדות השנה</h2>' + (ed ? '<p class="small muted wp-how">לוחצים על משבצת כדי לקבוע תאריך, לשנות אותו או לסמן שבוצע.</p>' : '') +
      '<div class="wp-tw" tabindex="0" role="region" aria-label="הביקורים והוועדות לפי בית ספר"><table class="wp-t"><thead><tr><th scope="col">בית ספר</th>' + STEPS.map(function (k) { return '<th scope="col">' + SHORT[k[0] + k[1]] + '<small>' + winTxt(win(k)) + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
      L.map(function (s) {
        var list = items(s);
        return '<tr><th scope="row"><a href="#/s/' + esc(s) + '/tochnit">' + esc(nm(s)) + '</a></th>' + STEPS.map(function (k) { return '<td>' + cell(s, k, list, ed) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="wp-one"><label class="wp-pick">בית ספר<select data-wpsem data-ckf="wp-ls">' + L.map(function (s) {
        var list = items(s), all = stepsN(s), n = all.filter(function (k) { var x = stepOf(list, k); return x && x.date; }).length; return opt(s, nm(s) + ' · נקבעו ' + n + ' מתוך ' + all.length, s === SEM);
      }).join('') + '</select></label>' + stepList(SEM, items(SEM), ed) + '</div></section>';
  }
  /* ----- מטה: כל מה שהמפקח.ת כתב.ה, בדף אחד: יעדים ומטרות, משימות מכל החודשים, ביקורים וועדות ----- */
  function hasOld() { return items(null, 'goal').some(function (g) { return g.text; }); }
  function oldGoals() {
    return schools().map(function (s) { return { s: s, g: items(s, 'goal').filter(function (g) { return g.text; }) }; }).filter(function (x) { return x.g.length; }).map(function (x) {
      return '<section class="card"><h2>' + esc(nm(x.s)) + '</h2>' + goalOl(items(x.s), x.g) + '</section>';
    }).join('');
  }
  function goalOl(list, gs) {
    return '<ol class="wp-gl">' + gs.map(function (g) {
      var a = list.filter(function (x) { return x.kind === 'action' && x.goal === g.id; });
      return '<li><b>' + esc(g.text) + '</b>' + (a.length ? '<ul>' + a.map(function (x) { return '<li class="' + (x.done ? 'done' : '') + '">' + esc(x.text) + (x.date ? ' <span class="small">עד ' + X.fmtDate(x.date) + '</span>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</li>';
    }).join('') + '</ol>';
  }
  function wrote() {
    var old = oldGoals(), T = dated().filter(function (x) { return x.kind !== 'action' && !win(kindOf(x)); }), next = T.filter(function (x) { return x.date >= TODAY; }), past = T.filter(function (x) { return x.date < TODAY; });
    return '<h2 class="section-title">יעדים ומטרות</h2>' + F.goalsPage(SID, false, !!old) + old +
      '<h2 class="section-title">משימות ופגישות</h2><section class="card">' + (next.length ? '<h2>הקרובות</h2>' + lines(next) : empty('אין משימות קרובות.')) + (past.length ? '<h3 class="wp-h3">שכבר עברו</h3>' + lines(past) : '') + '</section>' +
      '<h2 class="section-title">ביקורים וועדות</h2>' + stepsCard(schools(), false);
  }
  function lines(a, noSchool) {
    return a.length ? '<ul class="wp-lines">' + a.map(function (x) {
      return '<li class="' + (x.done ? 'done' : lateOf(x) ? 'late' : '') + '"><input type="checkbox" data-wpi="' + esc(x.id) + '" data-wpf="done"' + (x.done ? ' checked' : '') + (MYID && x.by === MYID ? '' : ' disabled') + ' aria-label="בוצע: ' + esc(label(x)) + '"><span class="d">' + dm(x.date) + '</span>' +
        '<button type="button" class="t" data-wpit="' + esc(x.id) + '"><b>' + esc(label(x)) + '</b>' + (noSchool || !x.semel ? '' : '<small>' + esc(nm(x.semel)) + '</small>') + '</button></li>';
    }).join('') + '</ul>' : '';
  }

  /* חלונית אחת לכל דבר: מועד קבוע, פגישה נוספת, פעולה ממטרה */
  function closeDlg() { var d = q('#wpDlg'); if (d) d.remove(); }
  function openStep(v) {
    var p = v.split('|'), k = STEPS.filter(function (s) { return s[0] === p[1] && s[1] === +p[2]; })[0];
    openDlg(stepOf(items(p[0], '', MYID), k) || { kind: k[0], slot: k[1], semel: p[0], date: '', text: '', done: '', by: MYID, _draft: true });
  }
  function openDlg(x) {
    closeDlg(); if (!x) return;
    var ed = !!MYID && x.by === MYID, ro = ed ? '' : ' disabled', fresh = !!x._draft, pick = fresh && !x.kind, pickS = fresh && !x.semel, k = pick ? null : kindOf(x), w = k && win(k), d = document.createElement('dialog');
    var mg = x.kind === 'vaada' ? X.vaadaDate(x.semel, x.slot) : '';
    d.id = 'wpDlg'; d.className = 'wp-dlg'; d.setAttribute('aria-labelledby', 'wpDh2');
    d.innerHTML = '<h2 id="wpDh2">' + esc(pick ? 'הוספת פגישה' : x.kind === 'action' ? 'פעולה בבית ספר' : k[2]) + '</h2>' + (x.kind === 'action' && F.goalOf(x.goal) ? '<p class="wp-ds">היעד: ' + esc(F.goalName(F.goalOf(x.goal))) + '</p>' : '') + (x.semel ? '<p class="wp-ds">' + esc(nm(x.semel)) + '</p>' : '') +
      (pick ? '<label>מה<select id="wpDk">' + EXTRA.map(function (e, i) { return opt(i, e[2]); }).join('') + '</select></label>' : '') + (pickS ? '<label>בית ספר<select id="wpDs">' + opt('', 'בחירה') + schools(MYID).map(function (s) { return opt(s, nm(s)); }).join('') + '</select></label>' : '') +
      '<label>תאריך<input type="date" id="wpDd" min="' + MIN + '" max="' + MAX + '" value="' + esc(x.date) + '"' + ro + '></label><p class="small wp-hint" id="wpDh" role="status"></p>' +
      (ed && mg && okDate(mg) && mg !== x.date ? '<button type="button" class="link" data-d="mg">במעגל רשום ' + X.fmtDate(mg) + '. להשתמש בתאריך הזה</button>' : '') +
      '<label>' + (x.kind === 'action' ? 'הפעולה' : 'הערה') + '<textarea id="wpDt" rows="2" maxlength="1000"' + ro + '>' + esc(x.text) + '</textarea></label>' +
      '<label class="ln"><input type="checkbox" id="wpDc"' + (x.done ? ' checked' : '') + ro + '>בוצע</label>' +
      '<div class="btns">' + (ed ? '<button type="button" class="btn" data-d="save">שמירה</button>' : '') + '<button type="button" class="btn ghost" data-d="x">' + (ed ? 'ביטול' : 'סגירה') + '</button>' + (ed && !fresh ? '<button type="button" class="link wp-fdel" data-d="del">מחיקה</button>' : '') + '</div>';
    document.body.appendChild(d); d.showModal();
    function say() { var v = q('#wpDd').value, h = q('#wpDh'), out = w && outWin(k, v); h.textContent = !w ? '' : out ? 'התאריך מחוץ לטווח המומלץ, ' + winTxt(w) + '. אפשר לשמור בכל זאת.' : 'הטווח המומלץ: ' + winTxt(w); h.classList.toggle('out', !!out); }
    say(); q('#wpDd').addEventListener('input', say);
    d.addEventListener('close', closeDlg);
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]'), a = b && b.getAttribute('data-d');
      if (e.target === d || a === 'x') return closeDlg();
      if (a === 'mg') { q('#wpDd').value = mg; say(); return; }
      if (a === 'del') { if (confirm(x.kind === 'action' ? 'למחוק את הפעולה?' : 'למחוק את המועד?')) { closeDlg(); remove(x); } return; }
      if (a !== 'save') return;
      var dt = q('#wpDd').value, tx = q('#wpDt').value.trim(), dn = q('#wpDc').checked, h = q('#wpDh'), no = function (t, f) { h.textContent = t; h.classList.add('out'); q(f).focus(); };
      var kind = x.kind, slot = x.slot, sm = x.semel;
      if (pick) {
        var c = EXTRA[+q('#wpDk').value]; kind = c[0]; slot = c[1]; sm = q('#wpDs').value;
        if (kind !== 'task' && !sm) return no('בוחרים בית ספר.', '#wpDs');
        if (kind === 'task' && !tx) return no('כותבים בהערה מה המשימה.', '#wpDt');
      } else if (pickS) { sm = q('#wpDs').value; if (!sm) return no('בוחרים בית ספר.', '#wpDs'); }
      if (kind === 'action' && !tx) return no('כותבים מה הפעולה.', '#wpDt');
      if (!okDate(dt) && (dt || kind !== 'action')) return no('בוחרים תאריך, בין אוגוסט 2026 לאוגוסט 2027.', '#wpDd');
      if (fresh) {
        var had = kind === 'proj' ? stepOf(items(sm, '', MYID), [kind, slot]) : null;   /* צפייה בפרויקט: מקום אחד לכל מספר */
        if (had && had.date && !confirm(kindOf(had)[2] + ' כבר נקבעה ל-' + X.fmtDate(had.date) + '. להחליף?')) return;
        x = had || add({ kind: kind, slot: slot, semel: sm, goal: kind === 'action' ? x.goal : '' });
      }
      x.date = dt; x.text = tx; x.done = dn ? x.done || TODAY : ''; touch(x, true); closeDlg(); draw();
    });
  }

  /* ----- מטרות שנכתבו לפי בית ספר, מהדף הקודם. מוצגות וניתנות לעריכה רק איפה שיש, ולא נוספות חדשות. היעדים של המפקח.ת: plan-forms.js ----- */
  function goals() {
    var ed = edit(), S = schools().filter(function (s) { return items(s, 'goal').some(function (g) { return g.text; }); });
    if (!S.length) return '';
    if (S.indexOf(SEM) < 0) SEM = S[0];
    var gs = items(SEM, 'goal');
    return '<h2 class="section-title">מטרות שנכתבו לפי בית ספר</h2><div class="card"><label class="wp-pick">בית ספר<select data-wpsem data-ckf="wp-gs">' + S.map(function (s) { var n = items(s, 'goal').filter(function (g) { return g.text; }).length; return opt(s, nm(s) + (n ? ' (' + n + ')' : ''), s === SEM); }).join('') + '</select></label>' +
      '<a class="wp-lnk" href="#/s/' + esc(SEM) + '">לתיק בית הספר</a></div>' +
      gs.map(function (g, i) {
        var as = items(SEM, 'action').filter(function (a) { return a.goal === g.id; }), dn = as.filter(function (a) { return a.done; }).length;
        return '<section class="card wp-goal"><div class="wp-gt"><span class="wp-num n">' + (i + 1) + '</span>' + area(g, 'המטרה שלי בבית הספר', 'מטרה ' + (i + 1)) + (ed ? del(g, 'מחיקת המטרה והפעולות שלה') : '') + '</div>' +
          (as.length ? meter(dn, as.length, 'בוצעו ' + dn + ' מתוך ' + as.length) + '<ul class="wp-acts">' + as.map(function (a) {
            return '<li class="' + (a.done ? 'done' : a.date && lateOf(a) ? 'late' : '') + '"><input type="checkbox" data-wpi="' + esc(a.id) + '" data-wpf="done"' + (a.done ? ' checked' : '') + (ed ? '' : ' disabled') + ' aria-label="בוצע">' + area(a, 'מה הפעולה', 'הפעולה') +
              '<label class="wp-dl"><span>עד מתי</span><input type="date" min="' + MIN + '" max="' + MAX + '" data-wpi="' + esc(a.id) + '" data-wpf="date" value="' + esc(a.date) + '"' + (ed ? '' : ' disabled') + '></label>' + (ed ? del(a, 'מחיקת הפעולה') : '') + '</li>';
          }).join('') + '</ul>' : '') + (ed ? '<button type="button" class="link wp-add" data-wpadd="action" data-wpgoal="' + esc(g.id) + '">' + I.plus + 'הוספת פעולה</button>' : '') + '</section>';
      }).join('');
  }
  function area(x, ph, lab) { return '<textarea rows="1" maxlength="1000" class="wp-ta" data-wpi="' + esc(x.id) + '" data-wpf="text" aria-label="' + esc(lab) + '" placeholder="' + esc(ph) + '"' + (edit() ? '' : ' readonly') + '>' + esc(x.text) + '</textarea>'; }
  function del(x, t) { return '<button type="button" class="wp-del" data-wpdel="' + esc(x.id) + '" aria-label="' + esc(t) + '" title="' + esc(t) + '">' + I.trash + '</button>'; }

  /* ----- צ'ק ליסט חודשי (plan-kit.js) ----- */
  function kitSet(k, a) { var r = kitRow(k) || add({ kind: 'check', semel: '', goal: k[0] }); r.text = a.join(','); touch(r); draw(); }
  function kitBy(id) { return window.PLAN_KIT.filter(function (k) { return k[0] === id; })[0]; }
  function months(m) { return '<nav class="wp-months wp-scroll" aria-label="חודשים">' + YEAR.map(function (x) { return '<button type="button" data-wpm="' + x + '"' + (x === m ? ' aria-current="true"' : '') + '>' + ms(x) + '</button>'; }).join('') + '</nav>'; }
  function check() {
    var cur = curMonth(), m = CM = CM || cur, ro = edit() ? '' : ' disabled', t = monthN(m, SID);
    var kit = kitOf(m).filter(function (k) { return kitN(k, SID).b; }), own = ownOf(m, SID), old = m === cur ? dated().filter(function (x) { return !x.done && x.date.slice(0, 7) < cur; }) : [];
    return months(m) + '<section class="card"><h2>' + mname(m) + '</h2>' + meter(t.a, t.b, 'בוצעו ' + t.a + ' מתוך ' + t.b + '. משימה שחוזרת בכל בית ספר נספרת לפי בתי ספר.') + '</section>' +
      '<div class="wp-two"><section class="card"><h2>משימות הפיקוח</h2><ul class="wp-kit">' + kit.map(function (k) {
        var s = kitSems(k), d = kitDone(k), all = k[3] ? d.length >= s.length : d.length > 0;
        return '<li class="' + (all ? 'done' : '') + '"><input type="checkbox" data-wpkit="' + k[0] + '"' + (all ? ' checked' : '') + ro + ' aria-label="' + esc(k[2]) + '"><div><span>' + esc(k[2]) + '</span>' +
          (k[3] ? '<button type="button" class="link" data-wpopen="' + k[0] + '" aria-expanded="' + !!OPEN[k[0]] + '">' + d.length + ' מתוך ' + s.length + ' בתי ספר</button>' : '') +
          (k[3] && OPEN[k[0]] ? '<div class="wp-pickers">' + s.map(function (x) { return '<button type="button" data-wpks="' + k[0] + '|' + esc(x) + '" aria-pressed="' + (d.indexOf(x) > -1) + '"' + ro + '>' + esc(nm(x)) + '</button>'; }).join('') + '</div>' : '') + F.checkBtn(k[0], SID, edit()) + '</div></li>';
      }).join('') + '</ul></section><div><section class="card"><h2>מהלוח ומהיעדים</h2>' + (lines(own) || empty('אין תאריכים בחודש הזה.')) + '</section>' +
      (old.length ? '<section class="card"><h2>לא סומנו מחודשים קודמים (' + old.length + ')</h2>' + lines(old) + '</section>' : '') + '</div></div>';
  }

  /* ===== מטה: המבט הארצי (מיטל, 27.12.26: "המשימות לפי מפקח והתקדמות במילוי, בעיקר בחודשים") =====
     שורה למפקח.ת, עמודה לחודש. חודש שעבר ולא הושלם = כתום, הושלם = ירוק, החודש הנוכחי = מסגרת, עתידי = אפור */
  function supsSorted() { return SUPS.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); }); }
  function mCls(m, n) { return !n.b ? 'nil' : n.a >= n.b ? 'ok' : m < TODAY.slice(0, 7) ? 'late' : m === TODAY.slice(0, 7) ? 'now' : n.a ? 'now' : 'next'; }
  function of(n) { return n.a + ' מתוך ' + n.b; }
  function nationView() {
    var L = supsSorted(), cur = curMonth(), m = CM = CM || cur;
    var row = function (s) {
      return '<tr><th scope="row"><a href="#/tochnit/m/' + esc(s.id) + '/all">' + esc(s.name) + '</a><small>' + s.semels.length + ' בתי ספר</small></th><td class="wp-fl n">' + of(fullN(s)) + '</td>' + YEAR.map(function (y) {
        var n = monthN(y, s.id);
        return '<td>' + (n.b ? '<a class="wp-pc ' + mCls(y, n) + '" href="#/tochnit/m/' + esc(s.id) + '/check/' + y + '" aria-label="' + esc(s.name + ', ' + ms(y) + ': בוצעו ' + of(n)) + '" title="בוצעו ' + of(n) + '"><b class="n">' + (mCls(y, n) === 'next' ? '—' : pct(n.a, n.b) + '%') + '</b></a>' : '<span class="wp-no">—</span>') + '</td>';
      }).join('') + '</tr>';
    };
    var tot = YEAR.map(function (y) { return sum(L.map(function (s) { return monthN(y, s.id); })); });
    var h = head('תוכניות העבודה: מבט ארצי', 'תשפ״ז · ' + L.length + ' מפקחים');
    if (!L.length) return h + empty('אין עדיין מפקחים פעילים.');
    return h + '<section class="card wp-wide"><h2>כמה מהמשימות בוצעו, לפי מפקח.ת וחודש</h2><p class="small muted wp-how">לחיצה על שם פותחת את מה שהמפקח.ת כתב.ה. לחיצה על חודש פותחת את המשימות שלו. לחיצה על אחוז פותחת את הצ׳ק ליסט של המפקח.ת באותו חודש.</p>' +
      '<div class="wp-tw" tabindex="0" role="region" aria-label="ביצוע לפי מפקח.ת וחודש"><table class="wp-t wp-nat"><thead><tr><th scope="col">מפקח.ת</th><th scope="col">המועדים נקבעו<small>בתי ספר</small></th>' + YEAR.map(function (y) { return '<th scope="col"' + (y === cur ? ' class="cur"' : '') + '><a href="#/tochnit/hodesh/' + y + '">' + ms(y) + '</a></th>'; }).join('') + '</tr></thead><tbody>' + L.map(row).join('') + '</tbody>' +
      '<tfoot><tr><th scope="row">כל המפקחים</th><td></td>' + tot.map(function (n) { return '<td class="n" title="בוצעו ' + of(n) + '">' + (n.b && (n.a || tot.indexOf(n) <= YEAR.indexOf(cur)) ? pct(n.a, n.b) + '%' : '—') + '</td>'; }).join('') + '</tr></tfoot></table></div>' +
      '<ul class="wp-key"><li class="ok">הושלם</li><li class="late">החודש עבר ונשארו משימות</li><li class="now">בעבודה</li><li class="next">עוד לא הגיע</li></ul>' +
      '<div class="wp-one">' + months(m) + supList(L, m) + '<a class="btn ghost" href="#/tochnit/hodesh/' + m + '">כל המשימות של ' + ms(m) + '</a></div></section>';
  }
  function supList(L, m) {
    return '<ul class="wp-track">' + L.map(function (s) {
      var n = monthN(m, s.id);
      return '<li><a href="#/tochnit/m/' + esc(s.id) + '/all/' + m + '"><b>' + esc(s.name) + '</b>' + (n.b ? meter(n.a, n.b, 'בוצעו ' + of(n)) : '<br><span class="wp-no">אין משימות בחודש הזה</span>') + '<span class="wp-no">כל המועדים נקבעו ב-' + of(fullN(s)) + ' בתי ספר</span></a></li>';
    }).join('') + '</ul>';
  }
  /* חודש אחד: כל משימה בשורה, וכמה כל מפקח.ת ביצע.ה */
  function monthView() {
    var L = supsSorted(), m = CM = CM || curMonth(), R = kitOf(m).map(function (k) { return { id: k[0], t: k[2], n: L.map(function (s) { return kitN(k, s.id); }) }; });
    OWN.forEach(function (o, i) { R.push({ id: 'own' + i, t: o[0], own: true, n: L.map(function (s) { return ownN(m, s.id, o[1]); }) }); });
    R = R.filter(function (r) { return sum(r.n).b; });
    var all = L.map(function (s) { return monthN(m, s.id); }), tot = sum(all), not = L.filter(function (s, i) { return all[i].b && all[i].a < all[i].b; }), past = m < TODAY.slice(0, 7);
    var h = head('משימות לפי חודש', 'תוכניות העבודה תשפ״ז · ' + L.length + ' מפקחים') + months(m);
    if (!R.length) return h + empty('אין משימות ב' + mname(m) + '.');
    var c = function (n) { return !n.b ? '<span class="wp-no">—</span>' : '<span class="wp-pc ' + mCls(m, n) + '"><b class="n">' + (n.b === 1 ? (n.a ? 'בוצע' : 'לא') : of(n)) + '</b></span>'; };
    return h + '<section class="card"><h2>' + mname(m) + '</h2>' + meter(tot.a, tot.b, 'בוצעו ' + of(tot)) +
      (not.length ? '<div class="wp-not"><p><b>' + (past ? 'נשארו משימות אצל' : 'עוד לא סיימו') + ':</b> ' + not.map(function (s) { return esc(s.name); }).join(', ') + '</p><button type="button" class="btn ghost" data-wpcopy>' + I.copy + 'העתקת הרשימה</button></div>' : '<p>כולם סיימו.</p>') + '</section>' +
      '<section class="card wp-wide"><h2>המשימות</h2><div class="wp-tw" tabindex="0" role="region" aria-label="המשימות לפי מפקח.ת"><table class="wp-t wp-mon"><thead><tr><th scope="col">משימה</th>' + L.map(function (s) { return '<th scope="col"><a href="#/tochnit/m/' + esc(s.id) + '/check/' + m + '">' + esc(s.name) + '</a></th>'; }).join('') + '</tr></thead><tbody>' +
      R.map(function (r) { return '<tr><th scope="row">' + (F.isTask(r.id) ? '<button type="button" class="link tf-task" data-tfread="' + r.id + '">' + esc(r.t) + '</button>' : esc(r.t)) + '</th>' + r.n.map(function (n) { return '<td>' + c(n) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<ul class="wp-one wp-mt">' + R.map(function (r) {
        var n = sum(r.n), op = OPEN['m' + r.id];
        return '<li><button type="button" data-wpopenm="' + r.id + '" aria-expanded="' + !!op + '"><b>' + esc(r.t) + '</b>' + meter(n.a, n.b, 'בוצעו ' + of(n)) + '</button>' + (op ? '<ul>' + L.map(function (s, i) { return r.n[i].b ? '<li><span>' + esc(s.name) + '</span>' + c(r.n[i]) + '</li>' : ''; }).join('') + '</ul>' + (F.isTask(r.id) ? '<button type="button" class="btn ghost" data-tfread="' + r.id + '">מה נכתב בטפסים</button>' : '') : '') + '</li>';
      }).join('') + '</ul></section>';
  }
  function copyNot(b) {
    var m = CM, t = SUPS.length ? supsSorted().map(function (s) { return { s: s, n: monthN(m, s.id) }; }).filter(function (x) { return x.n.b && x.n.a < x.n.b; }).map(function (x) { return x.s.name + ': בוצעו ' + of(x.n); }).join('\n') : '';
    copyText(t);
  }
  function copyText(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { X.toast('הרשימה הועתקה'); }, function () { window.prompt('להעתקה:', t); }); }

  /* ===== תיק בית הספר ===== */
  function tile(semel, on) {
    return !sees() ? '' : on == null ? '<a class="tile" href="#/s/' + esc(semel) + '/tochnit"><span class="ic">' + X.ic('doc') + '</span><b>תוכנית עבודה</b><span class="st">מועדים, יעדים וטפסים</span></a>'
      : '<a href="#/s/' + esc(semel) + '/tochnit"' + (on ? ' class="on" aria-current="page"' : '') + '>' + X.ic('doc') + 'תוכנית עבודה</a>';
  }
  function schoolPage(semel) {
    var hash = location.hash;
    return wait(hash, function () { SID = MYID; show(function () { return schoolBody(semel); }); });
  }
  function schoolBody(semel) {
    var L = SUPS.filter(function (s) { return s.semels.indexOf(semel) > -1; }), h = head('תוכנית עבודה', esc(nm(semel)) + ' · <span class="n">' + esc(semel) + '</span>', X.back('#/s/' + esc(semel), 'חזרה לתיק ' + nm(semel)));
    if (!L.length) return h + empty('אין לבית הספר מפקח.ת פעיל.ה בתוכנית העבודה.');
    return h + L.map(function (s) {
      var list = items(semel, '', s.id), ed = s.id === MYID, mine = F.schoolGoals(semel, s.id, ed), gs = list.filter(function (x) { return x.kind === 'goal' && x.text; }), more = list.filter(function (x) { return isDated(x) && x.kind !== 'action' && !win(kindOf(x)); }).sort(byDate);
      return (ed ? '' : '<h2 class="section-title">' + esc(s.name) + '</h2>') + '<div class="wp-two"><section class="card"><h2>המועדים</h2>' + stepList(semel, list, ed) + (more.length ? '<h3 class="wp-h3">פגישות נוספות</h3>' + lines(more, true) : '') + '</section>' +
        '<div>' + F.schoolCard(semel, s.id, ed) + '<section class="card"><h2>היעדים</h2>' + (mine ? '<ul class="tf-sg">' + mine + '</ul>' : '') + (gs.length ? (mine ? '<h3 class="wp-h3">מטרות שנכתבו לבית הספר</h3>' : '') + goalOl(list, gs) : mine ? '' : empty('אין יעד שבית הספר במוקד שלו.')) + (ed ? '<button type="button" class="btn ghost" data-wpgoals="' + esc(semel) + '">ליעדים שלי</button>' : '') + '</section></div></div>';
    }).join('');
  }

  /* ===== אירועים ===== */
  function change(el, now) {
    var it = find(el.getAttribute('data-wpi')), f = el.getAttribute('data-wpf'); if (!it || !MYID || it.by !== MYID) return;
    if (f === 'done') { it.done = el.checked ? TODAY : ''; touch(it, true); draw(); return; }
    if (f === 'date') { if (el.value && !okDate(el.value)) { if (now) X.toast('התאריך צריך להיות בין אוגוסט 2026 לאוגוסט 2027'); return; } if (it.date === el.value) return; it.date = el.value; }
    else { if (it.text === el.value) return; it.text = el.value; }
    touch(it);
  }
  document.addEventListener('input', function (e) { if (X && e.target.getAttribute && e.target.getAttribute('data-wpf') === 'text') change(e.target); });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!X || !t.hasAttribute) return;
    if (t.hasAttribute('data-wpf')) return change(t, true);
    if (t.hasAttribute('data-wpsem')) { SEM = t.value; return draw(); }
    if (t.hasAttribute('data-wpkit') && edit()) { var k = kitBy(t.getAttribute('data-wpkit')); kitSet(k, t.checked ? (k[3] ? kitSems(k) : ['all']) : []); }
  });
  document.addEventListener('click', function (e) {
    if (!X || !e.target.closest || (!e.target.closest('dialog') && F.click(e.target))) return;
    var b = e.target.closest('[data-wpit],[data-wpstep],[data-wpnew],[data-wpadd],[data-wpdel],[data-wpm],[data-wpopen],[data-wpopenm],[data-wpks],[data-wpgoals],[data-wpcopy]'), g = function (k) { return b.getAttribute(k); };
    if (!b) return;
    if (g('data-wpit')) openDlg(find(g('data-wpit')));
    else if (g('data-wpstep')) openStep(g('data-wpstep'));
    else if (b.hasAttribute('data-wpnew')) openDlg({ kind: '', slot: 0, semel: '', date: '', text: '', done: '', by: MYID, _draft: true });
    else if (g('data-wpadd')) { var it = add({ semel: SEM, kind: g('data-wpadd'), goal: g('data-wpgoal') || '' }); draw(); var el = q('[data-wpi="' + it.id + '"][data-wpf=text]'); if (el) el.focus(); }
    else if (g('data-wpdel')) {
      var x = find(g('data-wpdel')); if (!x) return;
      if (!(x.text || x.date || ITEMS.some(function (y) { return y.goal === x.id; })) || confirm(x.kind === 'goal' ? 'למחוק את המטרה ואת הפעולות שלה?' : 'למחוק?')) remove(x);
    }
    else if (g('data-wpm')) {
      CM = g('data-wpm');
      /* החודש נשמר בכתובת, כדי שחזרה אחורה וקישור יגיעו לאותו חודש */
      if (/^#\/tochnit\/hodesh/.test(location.hash)) history.replaceState(null, '', '#/tochnit/hodesh/' + CM);
      else if (/^#\/tochnit\/m\//.test(location.hash)) history.replaceState(null, '', '#/tochnit/m/' + SID + '/check/' + CM);
      draw();
    }
    else if (g('data-wpopen')) { OPEN[g('data-wpopen')] = !OPEN[g('data-wpopen')]; draw(); }
    else if (g('data-wpopenm')) { var o = 'm' + g('data-wpopenm'); OPEN[o] = !OPEN[o]; draw(); }
    else if (g('data-wpks')) { if (!edit()) return; var a = g('data-wpks').split('|'), k = kitBy(a[0]), d = kitDone(k), i = d.indexOf(a[1]); if (i > -1) d.splice(i, 1); else d.push(a[1]); kitSet(k, d); }
    else if (g('data-wpgoals')) { SEM = g('data-wpgoals'); location.hash = '#/tochnit/goals'; }
    else if (b.hasAttribute('data-wpcopy')) copyNot();
  });

  F.init({
    X: function () { return X; }, I: I, esc: esc, opt: opt, nm: nm, dm: dm, late: lateOf, draw: draw, openDlg: openDlg, schools: schools, copy: copyText,
    me: function () { return MYID; }, sid: function () { return SID; }, sups: supsSorted,
    newId: function () { var id = ''; while (id.length < 18) id += Math.random().toString(36).slice(2); return id.slice(0, 18); },
    actions: function (goal, by) { return items(null, 'action', by).filter(function (a) { return a.goal === goal; }).sort(byDate); },
    drop: function (ids) { ITEMS = ITEMS.filter(function (x) { if (ids.indexOf(x.id) < 0) return true; x._gone = true; clearTimeout(TM[x.id]); delete DIRTY[x.id]; return false; }); },
    kitSems: function (id, by) { return kitSems(kitBy(id), by); },
    kitMark: function (id, semel) { var k = kitBy(id), d = kitDone(k, MYID); if (kitSems(k, MYID).indexOf(semel) < 0 || d.indexOf(semel) > -1) return; var r = kitRow(k, MYID) || add({ kind: 'check', semel: '', goal: id }); r.text = d.concat(semel).join(','); touch(r, true); }
  });
  return { init: function (x) { X = x; }, sees: sees, menu: menu, page: page, tile: tile, schoolPage: schoolPage, reset: reset, pending: pending };
})();
