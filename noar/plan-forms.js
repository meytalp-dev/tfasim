/* הטפסים של משימות הפיקוח, חלק מתוכנית העבודה (מיטל, 27.12.26). השרת: Tofes.js. מאגר ציבורי: אין כאן נתון על בית ספר, אדם או מייל.
   הכול רשות: אין שדה חובה, ואפשר לסמן משימה כבוצעה גם בלי טופס. plan.js קורא: init, set, reset, goalsPage, checkBtn, schoolCard, schoolGoals, goalOf, click, pending, mateh. */
window.NoarPlanForms = (function () {
  'use strict';
  var P = null, FORMS = [], FILES = [], D = null;   /* D = הטופס שפתוח עכשיו */
  var YEAR = '5787', FILE_MAX = 6 * 1024 * 1024;
  /* איזו משימה בצ'ק ליסט פותחת איזה טופס (המפתחות מ-plan-kit.js) */
  var TASKS = { a2: ['tafkid', '5787'], f5: ['tafkid', '5788'], b3: ['hatmada', '1'], c8: ['hatmada', '2'], f4: ['hatmada', '3'] };
  var NAMES = { tafkid: { 5787: 'תוכניות עבודה של בעלי התפקידים', 5788: 'תוכניות עבודה של בעלי התפקידים לתשפ״ח' }, hatmada: { 1: 'ועדת התמדה, סבב 1', 2: 'ועדת התמדה, סבב 2', 3: 'ועדת התמדה אחרונה' } };
  /* מפתח, השם לתצוגה, איך התפקיד רשום בנספח */
  var ROLES = [['ped', 'רכז.ת פדגוגי.ת', /^רכז\.ת פדגוגי/], ['chan', 'רכז.ת חניכות', /^רכז\.ת חניכות/], ['yoetz', 'יועץ.ת', /^יועץ/], ['chev', 'רכז.ת חינוך חברתי', /^רכז\.ת חינוך חברתי/]];
  var ST = [['', 'בחירה'], ['none', 'אין עדיין'], ['ok', 'התקבלה'], ['fix', 'נדרש תיקון']], GS = [['', 'בחירה'], ['yes', 'הושג'], ['way', 'בדרך'], ['no', 'לא התקדם']];
  var WHO = [['menahel', 'מנהל.ת'], ['ped', 'רכז.ת פדגוגי.ת'], ['yoetz', 'יועץ.ת'], ['chan', 'רכז.ת חניכות'], ['mechanchim', 'מחנכים'], ['pikuah', 'פיקוח'], ['acher', 'אחר']];
  var ERR = { network: 'אין חיבור לשרת.', personal: 'יש בטקסט מייל, טלפון או מספר זהות. מוחקים אותו ושומרים שוב.', changed: 'הטופס נשמר בינתיים ממכשיר אחר. סוגרים, מרעננים את הדף ופותחים שוב.', size: 'הקובץ גדול מ-6MB.', type: 'אפשר להעלות PDF, Word, Excel, PowerPoint או תמונה.', fullfiles: 'אפשר עד שלושה קבצים לכל תפקיד.', files: 'הקובץ לא נשמר כי מאגר הקבצים לא זמין כרגע.', forbidden: 'אין הרשאה לטופס הזה.' };
  function err(r) { return ERR[r && r.error] || 'משהו השתבש בשרת.'; }
  function esc(s) { return P.esc(s); }
  function name(L, k) { var x = L.filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : ''; }
  function get(form, semel, round, by) { return FORMS.filter(function (f) { return f.form === form && f.semel === semel && f.round === round && f.by === by; })[0]; }
  function put(f) { FORMS = FORMS.filter(function (x) { return !(x.form === f.form && x.semel === f.semel && x.round === f.round && x.by === f.by); }).concat([f]); }
  function filesOf(semel, round, by, role) { return FILES.filter(function (f) { return f.semel === semel && f.round === round && f.by === by && (!role || f.role === role); }); }
  function has(form, semel, round, by) { return !!get(form, semel, round, by) || (form === 'tafkid' && filesOf(semel, round, by).length > 0); }
  function gotN(f) { return f ? ROLES.filter(function (r) { return ((f.data.r || {})[r[0]] || {}).s === 'ok'; }).length : 0; }
  function state(form, semel, round, by) {
    if (!has(form, semel, round, by)) return '';
    var f = get(form, semel, round, by);
    if (form === 'tafkid') { var n = gotN(f); return n === 1 ? 'התקבלה אחת' : 'התקבלו ' + n; }
    return f.sent ? 'נשלח' : 'טיוטה';
  }

  /* ===== היעדים של המפקח.ת ===== */
  function goalsRow(by) { return get('yeadim', '', YEAR, by); }
  function goalsList(by) { var f = goalsRow(by); return f ? f.data.g || [] : []; }
  function goalOf(id) { for (var i = 0; i < FORMS.length; i++) { var g = FORMS[i].form === 'yeadim' && (FORMS[i].data.g || []).filter(function (x) { return x.id === id; })[0]; if (g) return g; } return null; }
  function goalName(g) { return g.goal || g.c || 'יעד בלי כותרת'; }
  function act(a, ed, school) {
    return '<li class="' + (a.done ? 'done' : a.date && P.late(a) ? 'late' : '') + '"><input type="checkbox" data-wpi="' + esc(a.id) + '" data-wpf="done"' + (a.done ? ' checked' : '') + (ed ? '' : ' disabled') + ' aria-label="בוצע: ' + esc(a.text || 'פעולה') + '"><span class="d">' + (a.date ? P.dm(a.date) : '—') + '</span>' +
      '<button type="button" class="t" data-wpit="' + esc(a.id) + '"><b>' + esc(a.text || 'פעולה') + '</b>' + (school ? '<small>' + esc(P.nm(a.semel)) + '</small>' : '') + '</button></li>';
  }
  function goalsPage(by, ed) {
    var f = goalsRow(by), L = goalsList(by), h = '';
    if (ed && f && !f.sent) h += '<div class="card tf-bar"><p><span class="tag amber">טיוטה</span> רק לך. המטה יראה אחרי השליחה.</p><button type="button" class="btn" data-tfsend>שליחה למטה</button></div>';
    if (!L.length) h += '<div class="card"><p class="wp-empty">' + (ed ? 'כאן כותבים את האתגרים והיעדים שלך לשנה, עד שלושה. הכול רשות.' : 'עוד לא נשלחו יעדים.') + '</p></div>';
    h += L.map(function (g, i) {
      var as = P.actions(g.id, by), row = function (t, v) { return v ? '<div><dt>' + t + '</dt><dd>' + v + '</dd></div>' : ''; }, st = function (x) { return x && (x.s || x.t) ? (x.s ? '<span class="tag ' + ({ yes: 'green', way: 'amber', no: 'red' })[x.s] + '">' + name(GS, x.s) + '</span> ' : '') + esc(x.t) : ''; };
      return '<section class="card tf-goal"><div class="tf-gh"><span class="wp-num n">' + (i + 1) + '</span><h2>' + esc(goalName(g)) + '</h2>' + (ed ? '<button type="button" class="btn ghost" data-tfgoal="' + esc(g.id) + '">עריכה</button><button type="button" class="wp-del" data-tfdel="' + esc(g.id) + '" aria-label="מחיקת היעד" title="מחיקת היעד">' + P.I.trash + '</button>' : '') + '</div>' +
        '<dl class="tf-dl">' + row('האתגר', g.goal ? esc(g.c) : '') + row('מה אעשה', esc(g.act)) + row('עד מתי', g.by ? P.X().fmtDate(g.by) : '') + row('איך אדע שהצלחתי', esc(g.how)) + row('בתי הספר במוקד', (g.sch || []).map(function (s) { return esc(P.nm(s)); }).join(', ')) + row('באמצע השנה', st(g.mid)) + row('בסוף השנה', st(g.end)) + '</dl>' +
        (as.length ? '<h3 class="wp-h3">פעולות בבתי הספר</h3><ul class="wp-lines">' + as.map(function (a) { return act(a, ed, true); }).join('') + '</ul>' : '') +
        (ed ? '<button type="button" class="link wp-add" data-tfact="' + esc(g.id) + '">' + P.I.plus + 'פעולה בבית ספר</button>' : '') + '</section>';
    }).join('');
    if (ed && L.length < 3) h += '<button type="button" class="btn' + (L.length ? ' ghost' : '') + '" data-tfgoal="">' + (L.length ? P.I.plus + 'יעד נוסף' : 'כתיבת יעד') + '</button>';
    return h;
  }
  /* בתיק בית הספר: יעדים שבית הספר במוקד שלהם, או שיש תחתיהם פעולה כאן */
  function schoolGoals(semel, by, ed) {
    return goalsList(by).map(function (g) { return { g: g, as: P.actions(g.id, by).filter(function (a) { return a.semel === semel; }) }; }).filter(function (x) { return x.as.length || (x.g.sch || []).indexOf(semel) > -1; }).map(function (x) {
      return '<li><b>' + esc(goalName(x.g)) + '</b>' + (x.as.length ? '<ul class="wp-lines">' + x.as.map(function (a) { return act(a, ed); }).join('') + '</ul>' : '') + '</li>';
    }).join('');
  }

  /* ===== הכניסה לטופס: מהצ'ק ליסט, ומהתוכנית שבתיק בית הספר ===== */
  function checkBtn(kit, by, ed) {
    var t = TASKS[kit]; if (!t) return '';
    var n = P.kitSems(kit, by).filter(function (s) { return has(t[0], s, t[1], by); }).length;
    if (!ed) return n ? '<button type="button" class="link" data-tfread="' + kit + '">' + (n === 1 ? 'טופס אחד לצפייה' : n + ' טפסים לצפייה') + '</button>' : '';
    return '<button type="button" class="btn ghost tf-fill" data-tfopen="' + t[0] + '|' + t[1] + '|">מילוי טופס' + (n ? ' (' + (n === 1 ? 'מולא אחד' : 'מולאו ' + n) + ')' : '') + '</button>';
  }
  function schoolCard(semel, by, ed) {
    var L = [['tafkid', '5787'], ['hatmada', '1'], ['hatmada', '2'], ['hatmada', '3'], ['tafkid', '5788']].filter(function (t) { return ed || has(t[0], semel, t[1], by); });
    return '<section class="card"><h2>טפסים</h2>' + (L.length ? '<ul class="tf-list">' + L.map(function (t) {
      var s = state(t[0], semel, t[1], by);
      return '<li><button type="button" data-tfopen="' + t[0] + '|' + t[1] + '|' + esc(semel) + '|' + esc(by) + '"><b>' + NAMES[t[0]][t[1]] + '</b><span>' + (s || 'מילוי') + '</span></button></li>';
    }).join('') + '</ul>' : '<p class="wp-empty">עוד לא נשלחו טפסים.</p>') + '</section>';
  }

  /* ===== החלונית ===== */
  function shell(title, sub, body, foot) {
    close(true);
    var d = document.createElement('dialog'); d.id = 'tfDlg'; d.className = 'wp-dlg tf-dlg'; d.setAttribute('aria-labelledby', 'tfH');
    d.innerHTML = '<div class="tf-top"><div><h2 id="tfH">' + esc(title) + '</h2>' + (sub ? '<p class="small muted">' + esc(sub) + '</p>' : '') + '</div><button type="button" class="link" data-t="x">סגירה</button></div><div class="tf-body" id="tfB">' + body + '</div>' + (foot ? '<div class="tf-foot"><p id="tfMsg" role="status"></p><div class="btns">' + foot + '</div></div>' : '');
    document.body.appendChild(d); d.showModal();
    d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    d.addEventListener('click', onClick); d.addEventListener('input', onInput); d.addEventListener('change', onInput);
    return d;
  }
  function el(id) { return document.getElementById(id); }
  function msg(t, bad) { var m = el('tfMsg'); if (m) { m.textContent = t; m.classList.toggle('bad', !!bad); } }
  function close(force) {
    if (!force && D && D.busy) return false;
    if (!force && D && D.dirty && !confirm('מה שנכתב עוד לא נשמר. לסגור בלי לשמור?')) return false;
    var d = el('tfDlg'); if (d) d.remove(); D = null; return true;
  }
  function fld(label, path, kind, v) {
    var a = ' data-k="' + path + '"';
    return '<label>' + label + (kind === 'date' ? '<input type="date" min="2026-08-01" max="2027-08-31"' + a + ' value="' + esc(v) + '">' : kind === 'num' ? '<input type="number" inputmode="numeric" min="0" max="999" step="1"' + a + ' value="' + esc(v) + '">' :
      kind === 'line' ? '<input type="text" maxlength="150"' + a + ' value="' + esc(v) + '">' : '<textarea rows="2" maxlength="600"' + a + '>' + esc(v) + '</textarea>') + '</label>';
  }
  function sel(label, path, L, v) { return '<label>' + label + '<select data-k="' + path + '">' + L.map(function (x) { return P.opt(x[0], x[1], x[0] === (v || '')); }).join('') + '</select></label>'; }
  function picks(label, path, L, on) { return '<fieldset><legend>' + label + '</legend><div class="wp-pickers">' + L.map(function (x) { return '<button type="button" data-pick="' + path + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (on.indexOf(x[0]) > -1) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></fieldset>'; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  function openGoal(id) {
    var old = goalsList(P.me()).filter(function (g) { return g.id === id; })[0], g = old ? copy(old) : { id: P.newId(), c: '', goal: '', act: '', by: '', how: '', sch: [], mid: { s: '', t: '' }, end: { s: '', t: '' } };
    D = null;
    shell(old ? 'עריכת יעד' : 'יעד חדש', 'כל השדות רשות', fld('האתגר', 'c', '', g.c) + fld('היעד שלי', 'goal', '', g.goal) + fld('מה אעשה', 'act', '', g.act) + fld('עד מתי', 'by', 'date', g.by) + fld('איך אדע שהצלחתי', 'how', '', g.how) +
      picks('בתי הספר במוקד', 'sch', P.schools(P.me()).map(function (s) { return [s, P.nm(s)]; }), g.sch) +
      '<details class="tf-more"' + (g.mid.s || g.mid.t || g.end.s || g.end.t ? ' open' : '') + '><summary>איך התקדם היעד</summary>' + sel('באמצע השנה', 'mid.s', GS, g.mid.s) + fld('במשפט', 'mid.t', '', g.mid.t) + sel('בסוף השנה', 'end.s', GS, g.end.s) + fld('במשפט', 'end.t', '', g.end.t) + '</details>',
      '<button type="button" class="btn" data-t="save">שמירה</button>');
    D = { form: 'yeadim', semel: '', round: YEAR, by: P.me(), ed: true, data: g, goal: true };
  }
  function openForm(form, round, semel, by) {
    var ed = !by || by === P.me(), who = by || P.me(), L = P.schools(who), any = !semel;
    if (any) semel = L.filter(function (s) { return !has(form, s, round, who); })[0] || L[0];
    if (!semel) return;
    shell(NAMES[form][round], any ? '' : P.nm(semel), (any ? '<label>בית ספר<select id="tfSem">' + L.map(function (s) { var x = state(form, s, round, who); return P.opt(s, P.nm(s) + (x ? ' · ' + x : ''), s === semel); }).join('') + '</select></label>' : '') + '<div id="tfF"></div>',
      !ed ? '' : form === 'tafkid' ? '<button type="button" class="btn" data-t="save">שמירה</button>' : '<button type="button" class="btn" data-t="send">שליחה</button><button type="button" class="btn ghost" data-t="save" id="tfDraft">שמירת טיוטה</button>');
    load(form, round, semel, who, ed);
  }
  function load(form, round, semel, by, ed) {
    var f = get(form, semel, round, by), x = f ? copy(f.data) : {};
    if (form === 'tafkid') { x.r = x.r || {}; ROLES.forEach(function (r) { x.r[r[0]] = x.r[r[0]] || { s: '', n: '' }; }); }
    else { x = Object.assign({ d: '', who: [], n: '', need: '' }, x); x.dec = (x.dec || []).slice(); while (x.dec.length < 3) x.dec.push({ t: '', w: '', b: '' }); }
    var me = D = { form: form, round: round, semel: semel, by: by, ed: ed, data: x, miss: [], people: [], noChan: !!(P.X().school(semel) || {}).noChanichut };
    draw(); msg('');
    var dr = el('tfDraft'); if (dr) { dr.textContent = f && f.sent ? 'שמירה' : 'שמירת טיוטה'; dr.previousSibling.hidden = !!(f && f.sent); }
    /* הנתונים מהתיק מגיעים אחרי הטופס, ולא נוגעים במה שכבר נכתב */
    P.X().facts(semel, form === 'tafkid' ? 'maarachot' : 'hatmada').then(function (r) { if (D !== me) return; if (form === 'tafkid') staff(r); else drop(r); }, function () { if (D === me && el('tfData')) el('tfData').innerHTML = '<p class="small muted">הנתונים לא נטענו. אפשר למלא גם בלעדיהם.</p>'; });
  }
  function draw() { el('tfF').innerHTML = !D.ed ? readForm(D.form, D.semel, D.round, D.by) : D.form === 'tafkid' ? rolesForm() : dropForm(); }
  function roles() { return ROLES.filter(function (r) { return !(r[0] === 'chan' && D.noChan); }); }

  function fileRow(f, ed) { return '<li><button type="button" class="link" data-file="' + esc(f.id) + '">' + esc(f.name) + '</button>' + (ed ? '<button type="button" class="wp-del" data-fdel="' + esc(f.id) + '" aria-label="מחיקת הקובץ ' + esc(f.name) + '" title="מחיקת הקובץ">' + P.I.trash + '</button>' : '') + '</li>'; }
  function rolesForm() {
    return '<p class="small" id="tfData"></p>' + roles().map(function (r) {
      var x = D.data.r[r[0]];
      return '<section class="tf-role" data-role="' + r[0] + '"><h3>' + r[1] + ' <small></small></h3>' + sel('תוכנית העבודה', 'r.' + r[0] + '.s', ST, x.s) + fld('הערה', 'r.' + r[0] + '.n', '', x.n) + '<ul class="tf-files">' + filesOf(D.semel, D.round, D.by, r[0]).map(function (f) { return fileRow(f, true); }).join('') + '</ul>' +
        '<label class="tf-up btn ghost"><span>העלאת קובץ</span><input type="file" data-up="' + r[0] + '" accept=".pdf,.docx,.xlsx,.pptx,image/*"></label></section>';
    }).join('');
  }
  /* מי מאויש, לפי הנספח */
  function staff(r) {
    var n = r.nisp, box = el('tfData');
    D.miss = []; D.known = !!(n && n.sent);
    if (!D.ed || !box) return;
    if (!D.known) { box.textContent = 'בית הספר עוד לא הגיש את נספח בעלי התפקידים.'; return; }
    roles().forEach(function (x) {
      var p = (n.people || []).filter(function (y) { return x[2].test(y[0]) && y[2]; }), gone = !p.length && (n.missing || []).some(function (y) { return x[2].test(y[0]); }), sm = document.querySelector('#tfDlg [data-role=' + x[0] + '] small');
      if (gone) D.miss.push(x[0]);
      if (sm) { sm.textContent = gone ? 'לא מאויש' : p.map(function (y) { return y[2]; }).join(', '); sm.className = gone ? 'miss' : ''; }
    });
  }

  function dropForm() {
    var x = D.data, prev = ['1', '2', '3'].filter(function (r) { return r < D.round; }).map(function (r) { var f = get('hatmada', D.semel, r, D.by), L = f ? f.data.dec || [] : []; return L.length ? '<h4>' + NAMES.hatmada[r] + '</h4><ul>' + L.map(decLine).join('') + '</ul>' : ''; }).join('');
    return '<div class="tf-data" id="tfData"><p class="small muted">טוען את נתוני ההתמדה…</p></div>' + (prev ? '<div class="tf-prev"><h3>מה הוחלט בסבבים הקודמים</h3>' + prev + '</div>' : '') +
      fld('מתי התקיימה הוועדה', 'd', 'date', x.d) + picks('מי השתתף', 'who', WHO.filter(function (w) { return !(w[0] === 'chan' && D.noChan); }), x.who) + fld('על כמה תלמידים דיברתם', 'n', 'num', x.n) +
      '<p class="small tf-note">בלי שמות ופרטים של תלמידים.</p>' + x.dec.map(function (d, i) { return '<fieldset class="tf-dec"><legend>החלטה ' + (i + 1) + '</legend>' + fld('מה הוחלט', 'dec.' + i + '.t', '', d.t) + '<div class="tf-2">' + fld('באחריות (תפקיד)', 'dec.' + i + '.w', 'line', d.w) + fld('עד מתי', 'dec.' + i + '.b', 'date', d.b) + '</div></fieldset>'; }).join('') + fld('מה נדרש מהמטה', 'need', '', x.need);
  }
  function drop(r) { var b = el('tfData'); if (!b) return; b.innerHTML = r.drop.length ? '<h3>הנתונים היום</h3><dl class="tf-dl">' + r.drop.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd><b class="n">' + esc(x[1]) + '</b>' + (x[2] ? ' <span class="small muted">' + esc(x[2]) + '</span>' : '') + '</dd></div>'; }).join('') + '</dl>' + (r.dropDate ? '<p class="small muted">נכון ל-' + P.X().fmtDate(r.dropDate) + '</p>' : '') : '<p class="small muted">אין לבית הספר נתוני התמדה במערכת.</p>'; }
  function decLine(d) { return '<li>' + esc(d.t || 'החלטה') + (d.w || d.b ? ' <span class="small muted">' + [d.w ? esc(d.w) : '', d.b ? 'עד ' + P.X().fmtDate(d.b) : ''].filter(Boolean).join(' · ') + '</span>' : '') + '</li>'; }

  /* קריאה בלבד */
  function readForm(form, semel, round, by) {
    var f = get(form, semel, round, by), x = f ? f.data : {}, row = function (t, v) { return v ? '<div><dt>' + t + '</dt><dd>' + v + '</dd></div>' : ''; }, h;
    if (form === 'tafkid') h = ROLES.map(function (r) { var y = (x.r || {})[r[0]] || {}, L = filesOf(semel, round, by, r[0]); return y.s || y.n || L.length ? row(r[1], (y.s ? '<b>' + name(ST, y.s) + '</b> ' : '') + esc(y.n) + (L.length ? '<ul class="tf-files">' + L.map(function (z) { return fileRow(z, false); }).join('') + '</ul>' : '')) : ''; }).join('');
    else h = row('מתי התקיימה', x.d ? P.X().fmtDate(x.d) : '') + row('מי השתתף', (x.who || []).map(function (w) { return name(WHO, w); }).join(', ')) + row('על כמה תלמידים דיברו', x.n === '' || x.n == null ? '' : '<span class="n">' + x.n + '</span>') + row('מה הוחלט', (x.dec || []).length ? '<ul>' + x.dec.map(decLine).join('') + '</ul>' : '') + row('מה נדרש מהמטה', esc(x.need));
    return h ? '<dl class="tf-dl">' + h + '</dl>' : '<p class="wp-empty">הטופס נשלח בלי פרטים.</p>';
  }
  /* מטה: כל מה שנכתב למשימה אחת, לפי מפקח.ת ובית ספר. עם sid = רק מפקח.ת אחד.ת */
  var COPY = '';
  function mateh(kit, sid) {
    var t = TASKS[kit]; if (!t) return;
    var without = [], n = 0, all = 0, h = P.sups().filter(function (s) { return !sid || s.id === sid; }).map(function (s) {
      var L = P.kitSems(kit, s.id), on = L.filter(function (x) { return has(t[0], x, t[1], s.id); }), off = L.filter(function (x) { return on.indexOf(x) < 0; });
      n += on.length; all += L.length; if (off.length) without.push(s.name + ': ' + off.map(P.nm).join(', '));
      return on.length ? '<h3>' + esc(s.name) + '</h3>' + on.map(function (x) { return '<details class="tf-more"' + (sid && on.length === 1 ? ' open' : '') + '><summary>' + esc(P.nm(x)) + (t[0] === 'tafkid' ? ' · ' + state(t[0], x, t[1], s.id) : '') + '</summary>' + readForm(t[0], x, t[1], s.id) + '</details>'; }).join('') : '';
    }).join('');
    COPY = NAMES[t[0]][t[1]] + ', בלי טופס:\n' + without.join('\n');
    shell(NAMES[t[0]][t[1]], 'נכתבו ' + n + ' טפסים מתוך ' + all + ' בתי ספר. המילוי רשות', (h || '<p class="wp-empty">עוד לא נשלחו טפסים.</p>') +
      (without.length && !sid ? '<details class="tf-more tf-off"><summary>בלי טופס</summary><ul>' + without.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><button type="button" class="btn ghost" data-t="copy">' + P.I.copy + 'העתקת הרשימה</button></details>' : ''), '');
  }

  /* ===== שמירה ===== */
  function save(send) {
    var me = D; if (!me || me.busy) return;
    var data = me.data, prev = get(me.form, me.semel, me.round, me.by);
    if (me.goal) {
      var g = me.data; if (!(g.c || g.goal || g.act || g.how).trim()) return msg('עוד לא נכתב כאן כלום.', true);
      var L = copy(goalsList(me.by)), i = L.map(function (x) { return x.id; }).indexOf(g.id); if (i > -1) L[i] = g; else L.push(g); data = { g: L };
    }
    var bad = el('tfDlg').querySelector('input:invalid'); if (bad) { bad.focus(); return msg('יש תאריך או מספר שלא תקינים.', true); }
    me.busy = true; msg('שומר…'); lock(true);
    P.X().api('tofesSave', { as: 'mefakeach', form: me.form, semel: me.semel, round: me.round, rev: prev ? prev.rev : 0, sent: !!send, data: data }).then(function (r) {
      me.busy = false; if (D !== me) return; lock(false);
      if (!r.ok) return msg(err(r), true);
      put(r.form); me.dirty = false;
      if (me.form === 'hatmada' && send) mark(me);
      /* כל התפקידים המאוישים התקבלו: המשימה מסומנת לבד. אפשר לסמן ולבטל גם ידנית */
      if (me.form === 'tafkid' && me.known) { var need = roles().filter(function (x) { return me.miss.indexOf(x[0]) < 0; }); if (need.length && need.every(function (x) { return me.data.r[x[0]].s === 'ok'; })) mark(me); }
      close(true); P.draw(); P.X().toast(send && me.form === 'hatmada' ? 'הטופס נשלח, והמשימה סומנה כבוצעה' : 'נשמר');
    }, function () { me.busy = false; if (D === me) { lock(false); msg('לא נשמר.', true); } });
  }
  function mark(me) { Object.keys(TASKS).forEach(function (k) { if (TASKS[k][0] === me.form && TASKS[k][1] === me.round) P.kitMark(k, me.semel); }); }
  function lock(on) { var d = el('tfDlg'); if (d) [].forEach.call(d.querySelectorAll('.tf-foot button,[data-up],#tfSem'), function (b) { b.disabled = on; }); }
  function saveGoals(L, sent) {
    var f = goalsRow(P.me());
    return P.X().api('tofesSave', { as: 'mefakeach', form: 'yeadim', semel: '', round: YEAR, rev: f ? f.rev : 0, sent: !!sent, data: { g: L } }).then(function (r) { if (!r.ok) { P.X().toast(err(r)); return; } put(r.form); P.drop(r.gone || []); P.draw(); P.X().toast(sent ? 'היעדים נשלחו למטה' : 'נשמר'); }, function () {});
  }

  /* ===== קבצים ===== */
  function b64(b) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(b); }); }
  /* תמונה מהטלפון מוקטנת כאן ונשמרת כ-JPG (כמו בקבלות של סל התוכניות) */
  function shrink(f) {
    if (!/^image\//.test(f.type) && !/\.(heic|heif)$/i.test(f.name)) return Promise.resolve(f);
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { var k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), x; c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { if (b) ok(b); else no(); }, 'image/jpeg', 0.82); };
      im.onerror = function () { URL.revokeObjectURL(u); no(); }; im.src = u;
    });
  }
  function upload(inp) {
    var me = D, f = inp.files && inp.files[0], role = inp.getAttribute('data-up'); if (!f || me.busy) return;
    me.busy = true; lock(true); msg('מעלה את הקובץ…');
    var end = function (t, bad) { me.busy = false; if (D !== me) return; lock(false); inp.value = ''; msg(t, bad); };
    shrink(f).then(function (b) {
      if (b.size > FILE_MAX) return end(ERR.size, true);
      return b64(b).then(function (s) { return P.X().api('tofesFileAdd', { as: 'mefakeach', form: me.form, semel: me.semel, round: me.round, role: role, name: b === f ? f.name : f.name.replace(/\.[a-z]+$/i, '') + '.jpg', data: s }); }).then(function (r) {
        if (!r.ok) return end(err(r), true);
        FILES.push(r.file); end('הקובץ נשמר.'); if (D !== me) return;
        filesDraw(role);
        var x = me.data.r[role]; if (!x.s || x.s === 'none') { x.s = 'ok'; me.dirty = true; document.querySelector('#tfDlg [data-k="r.' + role + '.s"]').value = 'ok'; msg('הקובץ נשמר. התוכנית סומנה "התקבלה", וצריך עוד ללחוץ על שמירה.'); }
      });
    }).catch(function (e) { end(e && e.message === 'session' ? '' : ERR.type, true); });
  }
  function filesDraw(role) { var u = document.querySelector('#tfDlg [data-role=' + role + '] .tf-files'); if (u) u.innerHTML = filesOf(D.semel, D.round, D.by, role).map(function (f) { return fileRow(f, true); }).join(''); }
  function openFile(id, btn) {
    btn.disabled = true;
    P.X().api('tofesFileGet', { as: P.X().role(), file: id }).then(function (r) {
      btn.disabled = false; if (!r.ok) return P.X().toast(err(r));
      var bin = atob(r.data), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      var u = URL.createObjectURL(new Blob([a], { type: r.mime })), li = btn.closest('li'), old = li.querySelector('.tf-dlw'); if (old) old.remove();
      /* קישור אמיתי ללחיצה: חלון שנפתח אחרי המתנה לשרת נחסם בטלפון */
      li.insertAdjacentHTML('beforeend', '<span class="tf-dlw">' + (/pdf|image/.test(r.mime) ? '<a class="btn" target="_blank" rel="noopener" href="' + u + '">פתיחה</a>' : '') + '<a class="btn ghost" download="' + esc(r.name) + '" href="' + u + '">הורדה</a></span>');
    }, function () { btn.disabled = false; });
  }

  /* ===== אירועים בתוך החלונית ===== */
  function onInput(e) {
    var t = e.target, k = t.getAttribute('data-k'); if (!D) return;
    if (t.id === 'tfSem') { if (e.type !== 'change') return; if (D.dirty && !confirm('מה שנכתב עוד לא נשמר. לעבור לבית ספר אחר בלי לשמור?')) { t.value = D.semel; return; } return load(D.form, D.round, t.value, D.by, D.ed); }
    if (t.hasAttribute('data-up')) { if (e.type === 'change') upload(t); return; }
    if (!k || !D.ed) return;
    var p = k.split('.'), o = D.data; while (p.length > 1) o = o[p.shift()];
    if (o[p[0]] === t.value) return; o[p[0]] = t.value; D.dirty = true; msg('');
  }
  function onClick(e) {
    var b = e.target.closest('button'), v; if (e.target.id === 'tfDlg') return close(); if (!b) return;
    if ((v = b.getAttribute('data-t'))) { if (v === 'x') close(); else if (v === 'copy') P.copy(COPY); else save(v === 'send'); return; }
    if ((v = b.getAttribute('data-pick'))) { var L = D.data[v], x = b.getAttribute('data-v'), i = L.indexOf(x); if (i > -1) L.splice(i, 1); else L.push(x); b.setAttribute('aria-pressed', String(i < 0)); D.dirty = true; msg(''); return; }
    if ((v = b.getAttribute('data-file'))) return openFile(v, b);
    if ((v = b.getAttribute('data-fdel'))) {
      if (!confirm('למחוק את הקובץ?')) return; b.disabled = true;
      P.X().api('tofesFileDel', { as: 'mefakeach', file: v }).then(function (r) { b.disabled = false; if (!r.ok) return msg(err(r), true); var role = b.closest('[data-role]').getAttribute('data-role'); FILES = FILES.filter(function (f) { return f.id !== v; }); filesDraw(role); msg('הקובץ נמחק.'); }, function () { b.disabled = false; });
    }
  }
  /* אירועים מהדף עצמו. מחזיר true כשהלחיצה טופלה */
  function click(t) {
    var b = t.closest('[data-tfopen],[data-tfgoal],[data-tfdel],[data-tfsend],[data-tfact],[data-tfread]'), v; if (!b) return false;
    if ((v = b.getAttribute('data-tfopen'))) { v = v.split('|'); openForm(v[0], v[1], v[2], v[3]); }
    else if ((v = b.getAttribute('data-tfread'))) mateh(v, P.sid());
    else if (b.hasAttribute('data-tfgoal')) openGoal(b.getAttribute('data-tfgoal'));
    else if ((v = b.getAttribute('data-tfact'))) P.openDlg({ kind: 'action', slot: 0, goal: v, semel: '', date: '', text: '', done: '', by: P.me(), _draft: true });
    else if ((v = b.getAttribute('data-tfdel'))) { if (confirm(P.actions(v, P.me()).length ? 'למחוק את היעד ואת הפעולות שלו בבתי הספר?' : 'למחוק את היעד?')) saveGoals(goalsList(P.me()).filter(function (g) { return g.id !== v; })); }
    else saveGoals(goalsList(P.me()), true);
    return true;
  }
  return { init: function (p) { P = p; }, set: function (t) { FORMS = (t && t.forms) || []; FILES = (t && t.files) || []; }, reset: function () { close(true); FORMS = []; FILES = []; }, goalsPage: goalsPage, schoolGoals: schoolGoals, schoolCard: schoolCard, checkBtn: checkBtn, goalOf: goalOf, goalName: goalName, isTask: function (k) { return !!TASKS[k]; }, mateh: mateh, click: click, pending: function () { return !!(D && (D.dirty || D.busy)); } };
})();
