/* סל התוכניות: הלוח המשותף לדף המנהלים (/sal/) ולנוער (/noar/#/sal). 27.12.26.
   אין כאן נתונים. הכול מהשרת (noar-gas/Sal.js), והכללים נאכפים שם. שם בית ספר וסכומים מגיעים רק אחרי כניסה.
   SalUI.board(root, data, api, opts): api(action, data) → Promise. opts.own = דף המנהלים */
window.SalUI = (function () {
  'use strict';
  var COMP = [['a', 'מקצוע וחניכות'], ['t', 'ייעוצי-טיפולי'], ['p', 'פדגוגיה חדשנית'], ['h', 'חברתי-ערכי']];
  var GATE = 0.3, DAY_MIN = '2026-07-01';
  var IC = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    star: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7l5.6-.7L12 4z"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'
  };
  var ERR = { used: 'כמה נוצל: כותבים סכום במספרים בלבד, או משאירים ריק.', start: 'בוחרים את תאריך ההתחלה. תאריך עתידי לא מתקבל.', plan: 'בוחרים מועד מהיום ועד סוף אוגוסט 2027.', day: 'בוחרים את תאריך הביצוע. תאריך עתידי לא מתקבל.', money: 'כותבים סכום בשקלים, במספרים בלבד.', name: 'כותבים את שם התוכנית.', kind: 'בוחרים רכיב.', same: 'לא נעשה שינוי בפרטי התוכנית.', note: 'כותבים הערה קצרה כדי שיהיה ברור מה להשלים.',
    personal: 'בלי מספרי טלפון, תעודות זהות או כתובות מייל בטקסט.', gate: 'האישור נפתח מ-30% ביצוע, ואחרי שניתן אי אפשר לרדת מתחתיו.', openreq: 'יש בקשה פתוחה לתוכנית הזו. קודם משיבים עליה.', changed: 'המצב השתנה בינתיים. הדף עודכן.',
    full: 'הגעתם למספר המרבי.', network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', forbidden: 'אין הרשאה לפעולה הזו.' };
  function errText(r) { return ERR[r && r.error] || 'משהו השתבש. מנסים שוב בעוד רגע.'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  function nis(v) { return typeof v === 'number' ? '<span class="n nis">' + Math.round(v).toLocaleString('he-IL') + ' ₪</span>' : '<span class="muted">לא צוין</span>'; }
  function pct(x) { return Math.floor(x * 100 + 1e-9) + '%'; }
  function date(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[3] + '.' + m[2] + '.' + m[1].slice(2) : ''; }
  /* היום, לפי השעון של המכשיר (לא toISOString, שמחזיר את אתמול אחרי חצות) */
  function today() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4500); }
  function compName(k) { return (COMP.filter(function (c) { return c[0] === k; })[0] || [])[1] || ''; }

  /* נספרת בביצוע: בוצעה, או התחילה ונמצאת בתהליך (מיטל, 29.12.26) */
  function counted(p) { return !!p.done || p.dn === 'p'; }
  /* כמה נוצל בתוכנית שבתהליך (מיטל, 31.12.26). רשות: לא מולא = לא מוצג */
  function usedTxt(p) { return typeof p.used !== 'number' ? '' : ' · נוצל ' + nis(p.used) + (typeof p.c === 'number' ? ' מתוך ' + nis(p.c) : ''); }
  function did(sum) { return sum.nProc ? 'בוצעו ובתהליך' : 'בוצעו'; }

  /* ===== מד ההתקדמות: קו ב-30% ===== */
  function meter(sum, slim) {
    var p = Math.min(1, sum.pct || 0), okk = sum.base > 0 && sum.done >= sum.base * GATE;
    return '<span class="sm-bar' + (okk ? ' ok' : '') + (slim ? ' slim' : '') + '" role="img" aria-label="' + did(sum) + ' ' + pct(sum.pct || 0) + ' מהסל. הסף לשלב ב\' הוא 30%">' + (p ? '<i style="width:' + (p * 100).toFixed(1) + '%"></i>' : '') + '<em style="inset-inline-start:30%"></em></span>';
  }
  var STATE = { work: ['בביצוע', 'grey'], sup: ['אצל המפקח/ת', 'amber'], fix: ['נשמח להשלמה', 'amber'], 'final': ['לאישור פעימה שנייה', 'violet'], done: ['הפעימה השנייה אושרה', 'green'] };
  /* אישור הביצוע (מיטל, 29.12.26). ביצוע שעוד לא אושר נספר באחוזים, ומסומן */
  function execTag(x, sum) {
    if (!x || !(sum.nMark > 0)) return '';
    if (x.stale) return '<span class="tag amber">עודכן אחרי ההעברה לאישור</span>';
    return x.state === 'ok' ? '<span class="tag green">הביצוע אושר</span>' : x.state === 'wait' ? '<span class="tag amber">הביצוע ממתין לאישור המפקח/ת</span>' : x.state === 'back' ? '<span class="tag amber">הביצוע לא אושר</span>' : '<span class="tag grey">הביצוע עוד לא הועבר לאישור</span>';
  }
  function stateTag(st) { var s = STATE[st.state]; return '<span class="tag ' + s[1] + '">' + s[0] + '</span>'; }

  function top(d, own) {
    var x = d.exec || { state: '' }, s = d.sum, st = d.stage, left = Math.max(0, Math.ceil(s.base * GATE - s.done));
    var step = function (t, on, now, sub) { return '<li class="' + (on ? 'on' : now ? 'now' : '') + '"><span class="dot">' + (on ? ic('check') : '') + '</span><div><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></li>'; };
    var by = function (x) { return x ? esc(x.name) + ' · <span class="n">' + date(x.at) + '</span>' + (x.pct ? ' · <span class="n">' + pct(x.pct) + '</span>' : '') : ''; };
    var h = '<section class="card sm-top"><div class="sm-nums"><div class="sm-pct n">' + pct(s.pct) + '</div><div><b>' + did(s) + ' ' + nis(s.done) + '</b><span class="muted"> מתוך ' + nis(s.base) + '</span>' +
      '<div class="small muted">' + (s.baseN ? 'סכום הסל: <span class="n">' + s.baseN + '</span> תלמידים × 3,400 ₪' : '') + '</div></div></div>' + meter(s) + '<div class="sm-scale small"><span style="inset-inline-start:30%">30%</span></div>';
    var et = execTag(d.exec, s);
    if (et) h += '<p class="sm-left">' + et + (x.state === 'ok' || x.state === 'wait' ? ' <span class="small muted">' + by(x) + '</span>' : '') + '</p>';
    if (x.state === 'back' && st.state !== 'fix' && !own) h += '<div class="sm-note warn"><b>הביצוע לא אושר. הסיבה:</b> ' + esc(x.note) + '</div>';
    if (st.state === 'work') h += '<p class="sm-left">' + (left ? 'נותרו עוד <b>' + nis(left) + '</b> עד 30%.' : '') + '</p>';
    h += '<ol class="sm-steps">' + step('ביצוע של 30%', st.gate, !st.gate, '') +
      step('אישור הפיקוח הפדגוגי', !!st.sup, st.state === 'sup' || st.state === 'fix', st.sup ? by(st.sup) : st.state === 'sup' ? 'הבקשה הועברה ל' + esc((d.school.sups || []).join(', ')) : '') +
      step('אישור הפעימה השנייה (35%)', !!st.fin, st.state === 'final', st.fin ? by(st.fin) : st.state === 'final' ? 'הבקשה הועברה לאישור' : '') + '</ol>';
    if (st.sup && st.sup.note && !own) h += '<div class="sm-note">הערת הפיקוח: ' + esc(st.sup.note) + '</div>';
    if (st.finBack && !own) h += '<div class="sm-note warn"><b>חזר להשלמה לפני הפעימה השנייה:</b> ' + esc(st.finBack.note) + '</div>';
    if (st.state === 'fix') h += '<div class="sm-note warn"><b>נשמח להשלמה:</b> ' + esc(st.back.note) + '<div class="small muted">' + esc(st.back.name) + ' · ' + date(st.back.at) + '</div>' + (own ? '<div class="btns"><button type="button" class="btn" data-act="again"' + (st.gate ? '' : ' disabled') + '>שליחה חוזרת לאישור</button></div>' : '') + '</div>';
    var ex = d.can.sup && x.state === 'wait' && st.state !== 'sup';
    if (ex) h += approveBox('exec', false, 'אישור הביצוע');
    if (d.can.sup && ((st.state === 'work' && !ex) || st.state === 'sup')) h += approveBox('sup', st.state === 'work', x.state === 'wait' ? 'אישור הביצוע והמעבר לשלב ב\'' : 'אישור מעבר לשלב ב\'');
    if (d.can.fin && st.state === 'final') h += approveBox('fin', false, 'אישור הפעימה השנייה');
    return h + '</section>';
  }
  function approveBox(who, locked, t) {
    return '<div class="sm-appr" data-appr="' + who + '">' + (locked ? '<div class="btns"><button type="button" class="btn" disabled>' + ic('lock') + t + '</button></div><p class="small muted">האישור ייפתח כשהביצוע יגיע ל-30%.</p>' :
      '<div class="btns"><button type="button" class="btn sm-green" data-act="' + who + 'Ok">' + ic('check') + t + '</button><button type="button" class="btn ghost" data-act="' + who + 'BackOpen">' + (who === 'fin' ? 'נשמח להשלמה' : 'לא מאשר/ת') + '</button></div>' +
      '<form class="nform sm-f" data-form="' + who + 'Back" hidden><label>' + (who === 'fin' ? 'מה להשלים?' : 'מה הסיבה?') + '<textarea required maxlength="600"></textarea></label><div class="btns"><button class="btn">שליחה</button></div></form>') + '</div>';
  }

  /* ===== היה / מבוקש ===== */
  var FIELDS = [['n', 'שם'], ['g', 'שכבות'], ['d', 'פירוט'], ['c', 'סכום']];
  function diff(r) {
    var v = function (o, f) { return f === 'c' ? nis(o.c) : o[f] ? esc(o[f]) : '<span class="muted">ריק</span>'; };
    if (r.type === 'new') return '<dl class="sm-diff new"><dt>רכיב</dt><dd>' + esc(compName(r.want.k)) + '</dd>' + FIELDS.filter(function (f) { return f[0] !== 'n' && r.want[f[0]]; }).map(function (f) { return '<dt>' + f[1] + '</dt><dd>' + v(r.want, f[0]) + '</dd>'; }).join('') + '</dl>';
    return '<table class="sm-diff"><thead><tr><th></th><th>היה</th><th>מבוקש</th></tr></thead><tbody>' + FIELDS.filter(function (f) { return (r.was[f[0]] == null ? '' : r.was[f[0]]) !== (r.want[f[0]] == null ? '' : r.want[f[0]]); }).map(function (f) {
      return '<tr><th>' + f[1] + '</th><td>' + v(r.was, f[0]) + '</td><td><b>' + v(r.want, f[0]) + '</b></td></tr>';
    }).join('') + '</tbody></table>';
  }
  function decide(r) {
    return '<div class="btns"><button type="button" class="btn sm-green" data-act="yes" data-req="' + r.id + '">' + ic('check') + 'אישור השינוי</button><button type="button" class="btn ghost" data-act="noOpen" data-req="' + r.id + '">נשמח להשלמה</button></div>' +
      '<form class="nform sm-f" data-form="no" data-req="' + r.id + '" hidden><label>מה להשלים?<textarea required maxlength="600"></textarea></label><div class="btns"><button class="btn">שליחה</button></div></form>';
  }
  function reqBox(r, can) {
    var who = '<div class="small muted">' + esc(r.by) + ' · ' + date(r.at) + '</div>';
    if (r.status === 'open') return '<div class="sm-req"><b>' + (can.own ? 'הבקשה הועברה למפקח/ת' : 'בקשה לשינוי') + '</b>' + diff(r) + (r.reason ? '<p>' + esc(r.reason) + '</p>' : '') + who + (can.sup ? decide(r) : '') + (can.own ? '<div class="btns"><button type="button" class="link" data-act="cancel" data-req="' + r.id + '">ביטול הבקשה</button></div>' : '') + '</div>';
    if (r.status === 'back') return '<div class="sm-req is-back"><b>נשמח להשלמה</b><p>' + esc(r.note) + '</p>' + diff(r) + '<div class="small muted">' + esc(r.decBy) + ' · ' + date(r.decAt) + '</div>' + (can.own && r.type === 'new' ? '<div class="btns"><button type="button" class="btn ghost" data-act="again-new" data-req="' + r.id + '">תיקון ושליחה מחדש</button><button type="button" class="link" data-act="cancel" data-req="' + r.id + '">ביטול הבקשה</button></div>' : '') + '</div>';
    return '';
  }

  /* ===== תוכנית ===== */
  function form(kind, p, own) {
    var inp = function (l, name, v, x) { return '<label>' + l + '<input name="' + name + '" value="' + esc(v == null ? '' : v) + '" ' + (x || '') + '></label>'; };
    if (kind === 'done') return '<form class="nform sm-f" data-form="done">' + inp('מתי התוכנית בוצעה?', 'day', p.day || '', 'type="date" min="' + DAY_MIN + '" max="' + today() + '" required') + inp('כמה שולם בפועל? (₪)', 'paid', p.paid || p.c || '', 'inputmode="numeric" required autocomplete="off"') + '<div class="btns"><button class="btn sm-green">' + ic('check') + 'סימון כבוצע</button><button type="button" class="btn ghost" data-act="close">סגירה</button>' + (p.done ? '<button type="button" class="link" data-act="undone">ביטול הסימון</button>' : '') + '</div></form>';
    if (kind === 'edit') { var w = p.req && p.req.want || (p.last && p.last.status === 'back' ? p.last.want : p);
      return '<form class="nform sm-f" data-form="edit">' + inp('שם התוכנית', 'n', w.n, 'required maxlength="200"') + inp('סכום (₪)', 'c', w.c, 'inputmode="numeric" required autocomplete="off"') + inp('שכבות', 'g', w.g, 'maxlength="60"') +
        '<label>פירוט<textarea name="d" maxlength="600">' + esc(w.d || '') + '</textarea></label>' + (own ? '<label>הסבר קצר לשינוי (רשות)<textarea name="reason" maxlength="600"></textarea></label>' : '') +
        '<div class="btns"><button class="btn">' + (own ? 'שליחה לאישור המפקח/ת' : 'שמירה') + '</button><button type="button" class="btn ghost" data-act="close">סגירה</button></div></form>'; }
    if (kind === 'rec') return '<form class="nform sm-f" data-form="rec"><label>מה כדאי לבתי ספר אחרים לדעת על התוכנית?<textarea name="note" maxlength="600" required>' + esc(p.recNote) + '</textarea></label><p class="small muted">ההמלצה תוצג למנהלים בבתי הספר האחרים, עם שם בית הספר.</p><div class="btns"><button class="btn">שמירת ההמלצה</button><button type="button" class="btn ghost" data-act="close">סגירה</button>' + (p.rec ? '<button type="button" class="link" data-act="unrec">הסרת ההמלצה</button>' : '') + '</div></form>';
    return '';
  }
  function prog(p, can, open) {
    var b = function (act, icon, t, cls) { return '<button type="button" class="sm-b' + (cls || '') + (open === act ? ' on' : '') + '" data-open="' + act + '" aria-expanded="' + (open === act) + '">' + ic(icon) + '<span>' + t + '</span></button>'; };
    var h = '<article class="sm-p' + (counted(p) ? ' done' : p.req ? ' wait' : '') + '" data-pid="' + p.id + '"><div class="sm-h"><div class="sm-t"><h3>' + esc(p.n) + '</h3>' + (p.g || p.d ? '<p>' + [p.g, p.d].filter(Boolean).map(esc).join(' · ') + '</p>' : '') + '</div><div class="sm-c">' + nis(p.c) + '</div></div>';
    var tags = (p.done ? '<span class="tag green">בוצע' + (p.day ? ' ב-<span class="n">' + date(p.day) + '</span>' : '') + ' · שולם ' + nis(p.paid) + '</span>' : '') + (p.done && !p.day ? '<span class="tag amber">חסר תאריך ביצוע</span>' : '') + (p.done && typeof p.c === 'number' && p.paid > p.c ? '<span class="tag amber">מעל הסכום המאושר</span>' : '') +
      (p.done && p.ok ? '<span class="tag ' + (p.ok === 'y' ? 'green">מוצלח' : 'amber">פחות מוצלח') + '</span>' : '') + (p.dn === 'p' ? '<span class="tag green">התחיל ונמצא בתהליך' + (p.start ? ' · מ-<span class="n">' + date(p.start) + '</span>' : '') + usedTxt(p) + '</span>' : p.dn === 'n' ? '<span class="tag ' + (p.plan ? 'grey' : 'red') + '">לא בוצע' + (p.plan ? ' · מתוכנן ל-<span class="n">' + date(p.plan) + '</span>' : '') + '</span>' : p.dn === 'w' ? '<span class="tag grey">עדיין לא בוצע</span>' : '') + (p.go === 'y' ? '<span class="tag violet">מבקשים להמשיך לשנה הבאה</span>' : p.go === 'n' ? '<span class="tag grey">לא ממשיכים לשנה הבאה</span>' : '') +
      (p.last && p.last.status === 'ok' ? '<span class="tag grey">שינוי אושר ' + date(p.last.decAt) + '</span>' : '') + (!can.own && p.rec ? '<span class="tag violet">מומלצת לבתי ספר אחרים</span>' : '');
    if (tags) h += '<div class="tags">' + tags + '</div>';
    if (!can.own && p.rec && p.recNote) h += '<p class="small">' + esc(p.recNote) + '</p>';
    if (p.req) h += reqBox(p.req, can); else if (p.last && p.last.status === 'back') h += reqBox(p.last, can);
    var bs = can.own ? b('done', 'check', p.done ? 'בוצע' : 'סימון שבוצע', p.done ? ' ok' : '') + b('edit', 'edit', 'רוצה לשנות') + b('rec', 'star', p.rec ? 'המלצתם' : 'המלצה לאחרים', p.rec ? ' ok' : '') :
      (can.sup && !p.req ? b('edit', 'edit', 'עריכה') : '');
    if (bs) h += '<div class="sm-bs' + (can.own ? '' : ' few') + '">' + bs + '</div>';
    if (open) h += form(open, p, can.own);
    return h + '</article>';
  }
  function addForm(w, id) {
    w = w || {};
    return '<form class="card nform sm-f" data-form="add"' + (id ? ' data-again="' + id + '"' : '') + '><h3>תוכנית חדשה</h3><label>רכיב<select name="k" required><option value="">בוחרים רכיב</option>' + COMP.map(function (c) { return '<option value="' + c[0] + '"' + (w.k === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>שם התוכנית<input name="n" required maxlength="200" value="' + esc(w.n || '') + '"></label><label>סכום (₪)<input name="c" inputmode="numeric" required autocomplete="off" value="' + esc(w.c || '') + '"></label><label>שכבות<input name="g" maxlength="60" value="' + esc(w.g || '') + '"></label><label>פירוט<textarea name="d" maxlength="600">' + esc(w.d || '') + '</textarea></label>' +
      '<div class="btns"><button class="btn">שליחה לאישור המפקח/ת</button><button type="button" class="btn ghost" data-act="closeAdd">סגירה</button></div></form>';
  }

  /* ===== הלוח ===== */
  var keep = {};   /* הרכיב הפתוח נשמר לכל בית ספר */
  function board(root, d, api, opts) {
    var own = !!opts.own, semel = d.school.semel, open = null, adding = null, busy = false;
    var call = function (a, x) { return api(a, Object.assign({ semel: semel }, own ? { own: true } : {}, x || {})); };
    var counts = function (k) { var l = d.progs.filter(function (p) { return p.k === k; }); return { n: l.length, done: l.filter(counted).length, proc: l.some(function (p) { return p.dn === 'p'; }) }; };
    if (!keep[semel]) keep[semel] = (COMP.filter(function (c) { return counts(c[0]).n; })[0] || COMP[0])[0];
    if (opts.comp) keep[semel] = opts.comp;
    function draw() {
      var k = keep[semel], list = d.progs.filter(function (p) { return p.k === k; });
      var h = (opts.head || '') + top(d, own);
      if (d.fresh.length) h += '<h2 class="section-title">תוכניות חדשות שהוגשו</h2>' + d.fresh.map(function (r) { return '<article class="sm-p wait"><div class="sm-h"><div class="sm-t"><h3>' + esc(r.want.n) + '</h3></div><div class="sm-c">' + nis(r.want.c) + '</div></div>' + reqBox(r, d.can) + '</article>'; }).join('');
      h += '<h2 class="section-title">התוכניות</h2>';
      if (d.canAdd && own) h += adding ? addForm(adding.want, adding.id) : '<div class="btns" style="margin-bottom:14px"><button type="button" class="btn" data-act="add">' + ic('plus') + 'הוספת תוכנית</button></div>';
      if (d.progs.length) {
        h += '<div class="sm-tabs" role="group" aria-label="רכיב בסל">' + COMP.map(function (c) { var x = counts(c[0]); return '<button type="button" data-comp="' + c[0] + '" aria-pressed="' + (c[0] === k) + '"><b>' + c[1] + '</b><span class="n">' + (x.n ? x.done + ' מתוך ' + x.n + (x.proc ? ' בוצעו ובתהליך' : ' בוצעו') : 'אין תוכניות') + '</span></button>'; }).join('') + '</div>';
        h += list.length ? '<div class="sm-list">' + list.map(function (p) { return prog(p, d.can, open && open.id === p.id ? open.kind : ''); }).join('') + '</div>' : '<p class="muted">אין תוכניות ברכיב הזה.</p>';
      } else if (!d.fresh.length) h += '<p class="muted">' + (own ? 'עוד אין תוכניות ברשימה. מוסיפים כל תוכנית, והיא נכנסת לסל אחרי אישור המפקח/ת.' : 'בית הספר עוד לא הוסיף תוכניות.') + '</p>';
      root.innerHTML = h;
    }
    function lock(on, el) { busy = on; if (el) { el.disabled = on; el.classList.toggle('busy', on); } root.setAttribute('aria-busy', on ? 'true' : 'false'); }
    function send(a, x, okText, el) {
      if (busy) return Promise.resolve();
      lock(true, el);
      return call(a, x).then(function (r) {
        lock(false, el);
        if (!r.ok) { toast(errText(r)); if (r.error === 'changed' && opts.reload) opts.reload(); return false; }
        d = r; open = null; adding = null; draw(); if (okText) toast(okText); if (opts.changed) opts.changed(d);
        return true;
      }, function (e) { lock(false, el); if (!e || e.message !== 'session') toast(errText({ error: 'network' })); });
    }
    var money = function (v) { var s = String(v).replace(/[,\s₪]/g, ''); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; };
    var pidOf = function (el) { var a = el.closest('[data-pid]'); return a ? a.dataset.pid : ''; };
    root.onclick = function (e) {
      var c = e.target.closest('[data-comp]'), o = e.target.closest('[data-open]'), a = e.target.closest('[data-act]');
      if (c) { keep[semel] = c.dataset.comp; open = null; draw(); var t = root.querySelector('[data-comp="' + c.dataset.comp + '"]'); if (t) t.focus({ preventScroll: true }); return; }
      if (o) { var id = pidOf(o), same = open && open.id === id && open.kind === o.dataset.open; open = same ? null : { id: id, kind: o.dataset.open }; draw(); var art = root.querySelector('[data-pid="' + id + '"]'); if (open && art) { var f = art.querySelector('.nform input,.nform textarea'); if (f) f.focus({ preventScroll: true }); art.scrollIntoView({ block: 'nearest' }); } return; }
      if (!a) return;
      var act = a.dataset.act, rq = a.dataset.req, pid = pidOf(a), fm;
      if (act === 'close') { open = null; draw(); }
      else if (act === 'add') { adding = {}; draw(); }
      else if (act === 'closeAdd') { adding = null; draw(); }
      else if (act === 'again-new') { var fr = d.fresh.filter(function (x) { return x.id === rq; })[0]; adding = { want: fr.want, id: rq }; draw(); var af = root.querySelector('[data-form="add"]'); if (af) af.scrollIntoView({ block: 'start' }); }
      else if (act === 'undone') send('salDone', { id: pid, on: false }, 'הסימון בוטל', a);
      else if (act === 'unrec') send('salRec', { id: pid, on: false }, 'ההמלצה הוסרה', a);
      else if (act === 'cancel') send('salCancel', { id: rq }, 'הבקשה בוטלה', a);
      else if (act === 'yes') send('salDecide', { id: rq, yes: true }, 'השינוי אושר, ובית הספר יקבל מייל', a);
      else if (act === 'noOpen') { fm = a.closest('.sm-req').querySelector('[data-form="no"]'); fm.hidden = !fm.hidden; if (!fm.hidden) fm.querySelector('textarea').focus(); }
      else if (act === 'supBackOpen' || act === 'finBackOpen' || act === 'execBackOpen') { fm = a.closest('.sm-appr').querySelector('form'); fm.hidden = !fm.hidden; if (!fm.hidden) fm.querySelector('textarea').focus(); }
      else if (act === 'supOk') send('salStage', { act: 'supOk' }, 'המעבר לשלב ב\' אושר והועבר לאישור הפעימה השנייה', a);
      else if (act === 'execOk') send('salStage', { act: 'execOk' }, 'הביצוע אושר, ובית הספר יקבל מייל', a);
      else if (act === 'finOk') send('salStage', { act: 'finOk' }, 'הפעימה השנייה אושרה, ובית הספר יקבל מייל', a);
      else if (act === 'again') send('salStage', { act: 'again' }, 'הבקשה נשלחה שוב לאישור', a);
    };
    root.onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, kind = f.dataset.form, g = function (n) { return f.elements[n] ? f.elements[n].value : ''; }, btn = f.querySelector('button.btn'), pid = pidOf(f), ta = f.querySelector('textarea');
      if (kind === 'done') { var m = money(g('paid')), dy = g('day'); if (!dy || dy > today() || dy < DAY_MIN) return toast(ERR.day); if (!m) return toast(ERR.money); send('salDone', { id: pid, on: true, paid: m, day: dy }, 'סומן שבוצע', btn); }
      else if (kind === 'edit' || kind === 'add') {
        var c = money(g('c')); if (!c) return toast(ERR.money);
        var x = { want: { n: g('n'), g: g('g'), d: g('d'), c: c }, reason: g('reason') };
        if (kind === 'edit') x.id = pid; else { x.want.k = g('k'); if (f.dataset.again) x.again = f.dataset.again; }
        send('salChange', x, own ? 'הבקשה הועברה למפקח/ת. עד האישור התוכנית הקיימת בתוקף' : 'השינוי נשמר', btn);
      }
      else if (kind === 'rec') send('salRec', { id: pid, on: true, note: g('note') }, 'תודה, ההמלצה נשמרה', btn);
      else if (kind === 'no') send('salDecide', { id: f.dataset.req, yes: false, note: ta.value }, 'ההערה נשלחה לבית הספר', btn);
      else if (kind === 'supBack' || kind === 'finBack' || kind === 'execBack') send('salStage', { act: kind, note: ta.value }, kind === 'finBack' ? 'ההערה נשלחה לפיקוח הפדגוגי' : 'ההערה נשלחה לבית הספר', btn);
    };
    draw();
  }

  /* ===== סיכום לאישור (מיטל, 29.12.26): מה שבית הספר כתב, ובתחתית מאשר/ת או לא מאשר/ת עם סיבה. לכאן מגיעים מהמייל ===== */
  function summary(root, data, api, opts) {
    var d = data, busy = false, no = false, semel = d.school.semel, shut = {};
    var OK = { y: 'מוצלח', n: 'פחות מוצלח' }, GO = { y: 'מבקשים להמשיך בתשפ"ח', n: 'לא ממשיכים בתשפ"ח' };
    var line = function (p) {
      var a = [compName(p.k)];
      if (p.done) a.push('שולם ' + nis(p.paid) + (p.day ? ' · ' + date(p.day) : ''));
      else if (p.dn === 'p') a.push('התחיל ב-' + date(p.start) + usedTxt(p));
      else if (p.plan) a.push('מתוכנן ל-' + date(p.plan));
      if (OK[p.ok]) a.push(OK[p.ok]);
      if (GO[p.go]) a.push(GO[p.go]);
      return '<li><div class="sm-h"><b>' + esc(p.n) + '</b><span>' + nis(p.c) + '</span></div><div class="small muted">' + a.join(' · ') + '</div></li>';
    };
    function draw() {
      var x = d.exec || { state: '' }, st = d.stage, wait = x.state === 'wait' || st.state === 'sup', gate = st.state === 'sup', can = d.can.sup && wait;
      var grp = function (k, t, l, body) { if (!l.length) return ''; var op = k in shut ? !shut[k] : k !== 'none' && k !== 'n'; return '<details class="grp" data-g="' + k + '"' + (op ? ' open' : '') + '><summary>' + t + '<span class="c n">' + l.length + '</span></summary><div class="in">' + (body || '<ul class="sm-sum">' + l.map(line).join('') + '</ul>') + '</div></details>'; };
      var P = d.progs, asks = P.filter(function (p) { return p.req; }).map(function (p) { return { r: p.req, n: p.n }; }).concat(d.fresh.filter(function (r) { return r.status === 'open'; }).map(function (r) { return { r: r, n: r.want.n }; }));
      var h = '<section class="card sm-top"><div class="sm-nums"><div class="sm-pct n">' + pct(d.sum.pct) + '</div><div><b>' + did(d.sum) + ' ' + nis(d.sum.done) + '</b><span class="muted"> מתוך ' + nis(d.sum.base) + '</span></div></div>' + meter(d.sum) + '<div class="sm-scale small"><span style="inset-inline-start:30%">30%</span></div>' +
        '<p class="sm-left">' + execTag(x, d.sum) + (x.at ? ' <span class="small muted">' + esc(x.name) + (x.name ? ' · ' : '') + '<span class="n">' + date(x.at) + '</span></span>' : '') + '</p>' +
        (x.state === 'back' ? '<div class="sm-note warn"><b>הסיבה:</b> ' + esc(x.note) + '</div>' : '') + (st.finBack && gate ? '<div class="sm-note warn"><b>חזר להשלמה לפני הפעימה השנייה:</b> ' + esc(st.finBack.note) + '</div>' : '') + '</section>';
      h += '<div class="card">' + grp('ask', 'בקשות שינוי', asks, asks.map(function (a) { return '<div class="sm-req"><b>' + esc(a.n) + '</b>' + diff(a.r) + (a.r.reason ? '<p>' + esc(a.r.reason) + '</p>' : '') + (d.can.sup ? decide(a.r) : '') + '</div>'; }).join('')) +
        grp('y', 'בוצע', P.filter(function (p) { return p.done; })) + grp('p', 'התחיל ונמצא בתהליך', P.filter(function (p) { return p.dn === 'p'; })) +
        grp('n', 'לא בוצע', P.filter(function (p) { return p.dn === 'n' || p.dn === 'w'; })) + grp('none', 'לא סומן', P.filter(function (p) { return !p.dn && !p.done && !p.req; })) + '</div>';
      if (can) h += '<div class="tf-send sm-dec"><span>' + (gate ? 'האישור הוא גם למעבר לשלב ב\'' : 'אישור הביצוע') + '</span><div class="btns"><button type="button" class="btn sm-green" data-act="ok">' + ic('check') + 'מאשר/ת</button><button type="button" class="btn ghost" data-act="no" aria-expanded="' + no + '">לא מאשר/ת</button></div>' +
        (no ? '<form class="nform sm-f" data-form="back"><label>מה הסיבה?<textarea required maxlength="600"></textarea></label><div class="btns"><button class="btn">שליחה לבית הספר</button></div></form>' : '') + '</div>';
      root.innerHTML = h;
      root.querySelectorAll('details').forEach(function (e) { e.ontoggle = function () { shut[e.dataset.g] = !e.open; }; });
    }
    function send(a, x, t, el) {
      if (busy) return; busy = true; el.disabled = true; el.classList.add('busy');
      api(a, Object.assign({ semel: semel }, x)).then(function (r) {
        busy = false; el.disabled = false; el.classList.remove('busy');
        if (!r.ok) { toast(errText(r)); if (r.error === 'changed' && opts.reload) opts.reload(); return; }
        d = r; no = false; draw(); toast(t); if (a === 'salStage') window.scrollTo(0, 0);
      }, function (e) { busy = false; el.disabled = false; el.classList.remove('busy'); if (!e || e.message !== 'session') toast(errText({ error: 'network' })); });
    }
    root.onclick = function (e) {
      var a = e.target.closest('[data-act]'); if (!a) return; var act = a.dataset.act, gate = d.stage.state === 'sup';
      if (act === 'ok') send('salStage', { act: gate ? 'supOk' : 'execOk' }, 'הביצוע אושר, ובית הספר יקבל מייל', a);
      else if (act === 'no') { no = !no; draw(); if (no) root.querySelector('[data-form="back"] textarea').focus(); }
      else if (act === 'yes') send('salDecide', { id: a.dataset.req, yes: true }, 'השינוי אושר, ובית הספר יקבל מייל', a);
      else if (act === 'noOpen') { var f = a.closest('.sm-req').querySelector('form'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('textarea').focus(); }
    };
    root.onsubmit = function (e) {
      e.preventDefault(); var f = e.target, note = f.querySelector('textarea').value, b = f.querySelector('button.btn');
      if (f.dataset.form === 'back') send('salStage', { act: d.stage.state === 'sup' ? 'supBack' : 'execBack', note: note }, 'הסיבה נשלחה לבית הספר', b);
      else send('salDecide', { id: f.dataset.req, yes: false, note: note }, 'ההערה נשלחה לבית הספר', b);
    };
    draw();
  }
  return { summary: summary, board: board, meter: meter, counted: counted, did: did, stateTag: stateTag, execTag: execTag, diff: diff, decide: decide, nis: nis, pct: pct, date: date, esc: esc, ic: ic, toast: toast, errText: errText, compName: compName, COMP: COMP };
})();
