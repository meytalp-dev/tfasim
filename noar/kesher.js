/* אנשי קשר ומיילים: דף לאדמין של נוער. מאגר ציבורי: אין כאן שמות או כתובות, הכול מגיע מהשרת (Kesher.js) אחרי כניסת אדמין.
     #/kesher           האנשים לפי תפקיד או לפי בית ספר, ובחירת נמענים
     #/kesher/mail      כתיבה, בדיקה ושליחה
     #/kesher/log       מה נשלח ולמי
   השרת שולח רק לכתובות שברשימה, ומדלג על מי שכבר קיבל את אותו משלוח. */
(function () {
  'use strict';
  var X = null, D = null, PICK = {}, F = { tab: 'men', q: '', net: '', dist: '', sec: '', ped: '', school: '', all: false };
  var M = { subject: '', body: '', job: null }, GEN = 0;
  var TABS = [['men', 'מנהלים'], ['ped', 'פיקוח פדגוגי'], ['ther', 'מערך טיפולי'], ['pro', 'פיקוח מקצועי'], ['rep', 'נציגי רשתות'], ['school', 'לפי בית ספר']];
  var ONE = { men: 'מנהל.ת', ped: 'פיקוח פדגוגי', ther: 'מערך טיפולי', pro: 'פיקוח מקצועי', rep: 'נציג.ת רשת' };
  var SHOW = 12, STEP = 5;
  var ERR = { mailquota: 'מכסת המיילים להיום נגמרה. ממשיכים מחר.', mailfail: 'המייל לא יצא. מנסים שוב בעוד רגע.', notlisted_mail: 'אחת הכתובות כבר לא ברשימה. מרעננים את הדף ובוחרים שוב.', bad: 'חסרים נושא או תוכן, או שהטקסט ארוך מדי.', network: 'אין חיבור לשרת. אפשר להמשיך את השליחה, ומי שכבר קיבל לא יקבל שוב.' };
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(s) { return X.esc(s); }
  function err(r) { return ERR[r && r.error] || 'משהו השתבש בשרת. מנסים שוב בעוד רגע.'; }
  function norm(t) { return String(t || '').replace(/["'`׳״’‘“”]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function n(k, one, many) { return k === 1 ? one : '<span class="n">' + k + '</span> ' + many; }

  function load(force) {
    if (D && !force) return Promise.resolve(D);
    var g = GEN;
    return X.api('adminKesher').then(function (r) {
      if (!r.ok) throw r;
      if (g !== GEN) throw new Error('session');
      D = r; D.by = {}; D.sc = {};
      D.schools.forEach(function (s) { D.sc[s.semel] = s; });
      D.people.forEach(function (p, i) { p.i = i; if (p.m && !D.by[p.m]) D.by[p.m] = p; });
      return D;
    });
  }
  function picked() { return Object.keys(PICK).filter(function (m) { return PICK[m] && D.by[m]; }); }
  function schoolOk(s) { return (!F.net || s.net === F.net) && (!F.dist || s.dist === F.dist) && (!F.sec || s.sec === F.sec) && (!F.ped || s.ped.indexOf(Number(F.ped)) > -1); }
  function hits(g) {
    var toks = norm(F.q).split(' ').filter(Boolean), any = F.net || F.dist || F.sec || F.ped;
    return D.people.filter(function (p) {
      if (p.g !== g) return false;
      var ss = p.s.map(function (x) { return D.sc[x]; }).filter(schoolOk);
      if (any && !ss.length) return false;
      p.vis = ss;
      if (!toks.length) return true;
      var hay = norm([p.n, p.m].concat(ss.map(function (s) { return s.name + ' ' + s.semel + (g === 'pro' ? ' ' + megOf(p, s).join(' ') : ''); })).join(' '));
      return toks.every(function (t) { return hay.indexOf(t) > -1; });
    }).sort(function (a, b) { return a.n < b.n ? -1 : 1; });
  }
  function megOf(p, s) { return s.meg.filter(function (m) { return m[1].indexOf(p.i) > -1; }).map(function (m) { return m[0]; }); }

  /* ===== חלקים ===== */
  function nav(on) {
    return '<div class="page-head"><h1>אנשי קשר ומיילים</h1></div><div class="seg kc-nav">' + [['', 'אנשי קשר'], ['/mail', 'כתיבת מייל'], ['/log', 'מה נשלח']].map(function (x) {
      return '<button type="button" data-kc-go="' + x[0] + '"' + (x[0] === on ? ' class="on" aria-current="page"' : '') + '>' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  function mailLine(p) {
    return p.m ? '<button type="button" class="kc-m n" dir="ltr" data-kc-copy="' + esc(p.m) + '" title="העתקת הכתובת" aria-label="העתקת הכתובת ' + esc(p.m) + '">' + esc(p.m) + '</button>' : '<span class="kc-no">אין מייל</span>';
  }
  function box(p, extra) {
    var id = 'kc' + p.i + (extra || '');
    return '<input type="checkbox" id="' + id + '" data-kc-p="' + p.i + '"' + (p.m ? (PICK[p.m] ? ' checked' : '') : ' disabled') + ' aria-label="בחירת ' + esc(p.n) + '">';
  }
  function row(p) {
    var ss = p.vis, sub = p.g === 'men' ? ss.map(function (s) { return esc(s.name) + ' · ' + esc(s.net); }).join(', ') : '';
    var h = '<li class="kc-r' + (p.m && PICK[p.m] ? ' on' : '') + '"><label class="kc-c">' + box(p) + '</label><div class="kc-t"><b>' + esc(p.n) + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + mailLine(p);
    if (!sub) h += '<details><summary>' + n(ss.length, 'בית ספר אחד', 'בתי ספר') + '</summary><ul>' + ss.map(function (s) {
      var mg = p.g === 'pro' ? megOf(p, s) : [];
      return '<li>' + esc(s.name) + (mg.length ? '<small>' + mg.map(esc).join('<br>') + '</small>' : '') + '</li>';
    }).join('') + '</ul></details>';
    return h + '</div></li>';
  }
  function opt(list, cur, all) { return '<option value="">' + all + '</option>' + list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(cur) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
  function uniq(k) { var o = {}; D.schools.forEach(function (s) { o[s[k]] = 1; }); return Object.keys(o).sort().map(function (x) { return [x, x]; }); }
  function bar() {
    var c = picked().length;
    return '<div class="kc-bar" id="kcBar"' + (c ? '' : ' hidden') + '><span role="status">' + n(c, 'נבחר נמען אחד', 'נמענים נבחרו') + '</span><button type="button" class="btn" data-kc-go="/mail">כתיבת מייל</button><button type="button" class="link" data-kc="clear">ניקוי</button></div>';
  }
  function redrawBar() { var b = $('#kcBar'); if (b) b.outerHTML = bar(); }

  /* ===== הרשימה ===== */
  function listHtml() {
    if (F.tab === 'school') return schoolHtml();
    var L = hits(F.tab), can = L.filter(function (p) { return p.m; }), on = can.length && can.every(function (p) { return PICK[p.m]; }), vis = F.all ? L : L.slice(0, SHOW);
    if (!L.length) return '<p class="empty-v">לא נמצאו אנשי קשר.</p>';
    return '<label class="kc-all"><input type="checkbox" data-kc="all"' + (on ? ' checked' : '') + (can.length ? '' : ' disabled') + '><span>בחירת כולם: ' + n(can.length, 'נמען אחד', 'נמענים') + (L.length > can.length ? ' · ' + n(L.length - can.length, 'אחד בלי מייל', 'בלי מייל') : '') + '</span></label>' +
      '<ul class="kc-l">' + vis.map(row).join('') + '</ul>' + (vis.length < L.length ? '<div class="btns"><button type="button" class="btn ghost" data-kc="more">הצגת כל ה-' + L.length + '</button></div>' : '');
  }
  function schoolHtml() {
    var L = D.schools.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }), s = D.sc[F.school];
    var h = '<div class="filters"><select id="kcSchool" aria-label="בית ספר">' + opt(L.map(function (x) { return [x.semel, x.name + ' · ' + x.semel]; }), F.school, 'בחירת בית ספר') + '</select></div>';
    if (!s) return h;
    var seen = {}, line = function (i, sub) { var p = D.people[i]; return '<li class="kc-r' + (p.m && PICK[p.m] ? ' on' : '') + '"><label class="kc-c">' + box(p, 's' + (seen[i] = (seen[i] || 0) + 1)) + '</label><div class="kc-t"><b>' + esc(p.n) + '</b><small>' + sub + '</small>' + mailLine(p) + '</div></li>'; };
    h += '<h2 class="section-title">' + esc(s.name) + '</h2><p class="kc-meta"><span class="n">' + esc(s.semel) + '</span> · ' + [s.net, s.dist, s.sec].filter(Boolean).map(esc).join(' · ') + '</p>';
    var ids = [], ul = '';
    ['men', 'ped', 'ther', 'rep'].forEach(function (g) { s[g].forEach(function (i) { ids.push(i); ul += line(i, ONE[g]); }); });
    var pro = {}, order = [];
    s.meg.forEach(function (m) { m[1].forEach(function (i) { if (!pro[i]) { pro[i] = []; order.push(i); } pro[i].push(m[0] + (m[2] ? ' (' + m[2] + ')' : '')); }); });
    order.forEach(function (i) { ids.push(i); ul += line(i, ONE.pro + '<br>' + pro[i].map(esc).join('<br>')); });
    var can = ids.filter(function (i) { return D.people[i].m; });
    h += '<label class="kc-all"><input type="checkbox" data-kc="allschool"' + (can.length && can.every(function (i) { return PICK[D.people[i].m]; }) ? ' checked' : '') + '><span>בחירת כל אנשי הקשר של בית הספר</span></label><ul class="kc-l">' + ul + '</ul>';
    var no = s.meg.filter(function (m) { return !m[1].length; });
    if (no.length) h += '<p class="kc-meta">בלי מפקח.ת מקצועי.ת: ' + no.map(function (m) { return esc(m[0]); }).join(' · ') + '</p>';
    return h;
  }
  function people() {
    var peds = D.people.filter(function (p) { return p.g === 'ped'; }).map(function (p) { return [p.i, p.n]; }).sort(function (a, b) { return a[1] < b[1] ? -1 : 1; });
    var every = Object.keys(D.by).length;
    X.app.innerHTML = '<div class="kc">' + nav('') +
      '<div class="seg kc-tabs" role="group" aria-label="חלוקה">' + TABS.map(function (t) {
        var c = D.people.filter(function (p) { return p.g === t[0]; }).length;
        return '<button type="button" data-kc-tab="' + t[0] + '" aria-pressed="' + (F.tab === t[0]) + '"' + (F.tab === t[0] ? ' class="on"' : '') + '>' + t[1] + (c ? '&nbsp;<span class="n">' + c + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      (F.tab === 'school' ? '' : '<div class="filters"><input type="search" id="kcQ" placeholder="חיפוש שם, בית ספר או מגמה" aria-label="חיפוש" value="' + esc(F.q) + '">' +
        '<select data-kc-f="net" aria-label="רשת">' + opt(uniq('net'), F.net, 'כל הרשתות') + '</select><select data-kc-f="dist" aria-label="מחוז">' + opt(uniq('dist'), F.dist, 'כל המחוזות') + '</select>' +
        '<select data-kc-f="sec" aria-label="מגזר">' + opt(uniq('sec'), F.sec, 'כל המגזרים') + '</select>' + (F.tab === 'ped' ? '' : '<select data-kc-f="ped" aria-label="מפקח.ת פדגוגי.ת">' + opt(peds, F.ped, 'כל המפקחים') + '</select>') + '</div>') +
      (F.tab === 'school' ? '' : '<div class="kc-every"><button type="button" class="link" data-kc="every">בחירת כל אנשי הקשר, מכל התפקידים (' + every + ')</button></div>') + '<div id="kcList">' + listHtml() + '</div>' + bar() + '</div>';
  }
  function redraw() { var el = $('#kcList'); if (el) el.innerHTML = listHtml(); redrawBar(); }

  /* ===== כתיבה ושליחה ===== */
  function fill(t, m) { return t.split('{שם}').join(D.by[m] ? D.by[m].n : ''); }
  function link(t) { return esc(t).replace(/https?:\/\/[^\s<]+/g, function (u) { var tail = (/(?:[.,;:!?)]|&quot;|&#39;)+$/.exec(u) || [''])[0], x = u.slice(0, u.length - tail.length); return '<a href="' + x + '" dir="ltr" target="_blank" rel="noopener">' + x + '</a>' + tail; }); }
  function preview() {
    var el = $('#kcPrev'); if (!el) return;
    var to = picked(), m = to[0];
    el.innerHTML = '<p class="kc-meta">מאת: ' + esc(D.from) + ' <span class="n" dir="ltr">' + esc(D.me) + '</span>' + (m ? '<br>אל: ' + esc(D.by[m].n) + (to.length > 1 ? ' (כך זה ייראה אצל הנמען הראשון)' : '') : '') + '</p><h3>' + (esc(fill(M.subject, m)) || '<span class="empty-v">בלי נושא</span>') + '</h3><div class="kc-body">' + link(fill(M.body, m)) + '</div><p class="kc-sign">' + esc(D.sign) + '</p>';
  }
  function compose() {
    var to = picked(), J = M.job, lock = J && J.state !== 'done';
    var h = '<div class="kc">' + nav('/mail');
    if (J) h += jobHtml();
    if (!to.length && !J) h += '<p>עוד לא נבחרו נמענים.</p><div class="btns"><button type="button" class="btn" data-kc-go="">לבחירת נמענים</button></div>';
    else if (!J || J.state === 'done' && to.length) h += '<details class="grp kc-to"><summary>' + n(to.length, 'נמען אחד', 'נמענים') + '</summary><ul class="kc-chips">' + to.map(function (m) {
      return '<li>' + esc(D.by[m].n) + '<button type="button" data-kc-del="' + esc(m) + '" aria-label="הסרת ' + esc(D.by[m].n) + '">' + X.ic('x') + '</button></li>';
    }).join('') + '</ul></details>';
    if (!lock && (to.length || !J)) h += '<div class="kc-two"><div class="kc-form"><label for="kcS">נושא</label><input id="kcS" maxlength="200" value="' + esc(M.subject) + '"><label for="kcB">תוכן</label><textarea id="kcB" rows="11" maxlength="8000">' + esc(M.body) + '</textarea>' +
      '<div class="btns"><button type="button" class="btn ghost" data-kc="name">הוספת שם הנמען</button></div></div><section class="card" aria-label="תצוגה מקדימה" id="kcPrev"></section></div>' +
      '<p class="kc-meta">כל נמען מקבל מייל נפרד. אפשר לשלוח היום עוד <b class="n">' + D.left + '</b> מיילים.</p>' +
      '<div class="btns"><button type="button" class="btn" data-kc="ask"' + (to.length ? '' : ' disabled') + '>שליחה ל' + (to.length === 1 ? 'נמען אחד' : '-' + to.length + ' נמענים') + '</button><button type="button" class="btn ghost" data-kc="test">שליחת בדיקה אליי</button></div><div id="kcAsk"></div>';
    X.app.innerHTML = h + '</div>';
    preview();
  }
  function jobHtml() {
    var J = M.job, c = { sent: 0, failed: 0, unsure: 0, quota: 0 };
    J.all.forEach(function (m) { if (J.res[m]) c[J.res[m]]++; });
    var names = function (k) { return J.all.filter(function (m) { return J.res[m] === k; }).map(function (m) { return esc(D.by[m].n); }).join(', '); };
    var h = '<section class="card kc-job" role="status"><h2>' + (J.state === 'run' ? 'שולחים' : J.state === 'done' ? 'השליחה הסתיימה' : 'השליחה נעצרה') + '</h2><progress max="' + J.all.length + '" value="' + c.sent + '"></progress><p>נשלחו <b class="n">' + c.sent + '</b> מתוך <b class="n">' + J.all.length + '</b></p>';
    if (J.state === 'run') return h + '<p class="kc-meta">לא סוגרים את הדף עד הסוף.</p></section>';
    if (J.err) h += '<p class="kc-err">' + esc(J.err) + '</p>';
    if (c.failed) h += '<p class="kc-err">לא נשלח אל: ' + names('failed') + '</p>';
    if (c.unsure) h += '<p class="kc-err">לא ידוע אם נשלח אל: ' + names('unsure') + '. לא נשלח אליהם שוב, כדי שלא יקבלו פעמיים.</p>';
    if (J.state !== 'done') h += '<div class="btns"><button type="button" class="btn" data-kc="resume">המשך השליחה</button><button type="button" class="btn ghost" data-kc="drop">סיום בלי להמשיך</button></div>';
    return h + '</section>';
  }
  function ready() {
    if (!M.subject.trim() || !M.body.trim()) { X.toast('כותבים נושא ותוכן לפני השליחה.'); return false; }
    return true;
  }
  function ask() {
    if (!ready()) return;
    var to = picked(), over = to.length > D.left;
    $('#kcAsk').innerHTML = '<div class="note' + (over ? '' : ' info') + '" role="alert"><p>' + (over ? 'נבחרו ' + to.length + ' נמענים, ואפשר לשלוח היום רק ' + D.left + '. מצמצמים את הבחירה או שולחים מחר.' :
      'לשלוח עכשיו את "' + esc(M.subject.trim()) + '" ל' + (to.length === 1 ? esc(D.by[to[0]].n) : '-' + to.length + ' נמענים') + '? אי אפשר לבטל אחרי השליחה.') + '</p>' +
      (over ? '' : '<div class="btns"><button type="button" class="btn" data-kc="send">כן, לשלוח</button><button type="button" class="btn ghost" data-kc="no">ביטול</button></div>') + '</div>';
    $('#kcAsk').scrollIntoView({ block: 'nearest' });
  }
  function start() {
    if (M.job && M.job.state !== 'done' || !ready()) return;
    var a = new Uint32Array(4); crypto.getRandomValues(a);
    M.job = { id: 'b' + Array.prototype.map.call(a, function (x) { return x.toString(36); }).join(''), all: picked(), res: {}, state: 'run', err: '', subject: M.subject.trim(), body: M.body.trim() };
    run();
  }
  function here(p) { return location.hash.replace(/^#\/?/, '') === 'kesher' + p; }
  function run() {
    var J = M.job, g = GEN; J.state = 'run'; J.err = ''; J.tried = {};
    if (here('/mail')) compose();
    var step = function () {
      if (g !== GEN) return;
      var next = J.all.filter(function (m) { return !J.tried[m] && (!J.res[m] || J.res[m] === 'failed' || J.res[m] === 'quota'); }).slice(0, STEP);
      if (!next.length) return J.all.some(function (m) { return J.res[m] === 'failed'; }) ? end('stop', 'חלק מהמיילים לא יצאו. אפשר לנסות שוב, ומי שכבר קיבל לא יקבל שוב.') : end('done');
      X.api('adminKesherSend', { batch: J.id, subject: J.subject, body: J.body, all: J.all, to: next }).then(function (r) {
        if (g !== GEN) return;
        if (!r.ok) return end('stop', err(r));
        if (typeof r.left === 'number') D.left = r.left;
        next.forEach(function (m) { J.tried[m] = true; J.res[m] = r.res[m] || 'unsure'; });
        if (r.stop && J.all.some(function (m) { return J.res[m] !== 'sent' && J.res[m] !== 'unsure'; }) || next.some(function (m) { return J.res[m] === 'quota'; })) return end('stop', ERR.mailquota);
        if (here('/mail')) compose();
        step();
      }).catch(function () { if (g === GEN) end('stop', ERR.network); });
    };
    var end = function (st, e) {
      J.state = st; J.err = e || '';
      if (st === 'done') { PICK = {}; M.subject = M.body = ''; D.log = null; X.toast('השליחה הסתיימה.'); }
      if (here('/mail')) compose();
    };
    step();
  }
  function test(b) {
    if (!ready()) return;
    b.disabled = true;
    X.api('adminKesherSend', { test: true, subject: M.subject.trim(), body: M.body.trim() }).then(function (r) {
      if (r.ok) D.left = r.left;
      X.toast(r.ok ? 'מייל בדיקה נשלח אל ' + D.me : err(r));
    }).catch(function () {}).then(function () { b.disabled = false; });
  }

  /* ===== מה נשלח ===== */
  function log() {
    var L = D.log || [], ul = function (t, a) { return a.length ? '<p><b>' + t + ' (' + a.length + '):</b> ' + a.map(esc).join(', ') + '</p>' : ''; };
    X.app.innerHTML = '<div class="kc">' + nav('/log') + (L.length ? L.map(function (b) {
      var all = b.sent.length + b.wait.length + b.not.length;
      return '<details class="grp"><summary><span class="kc-lt">' + esc(b.subject) + '<small><span class="n">' + X.fmtDate(b.at) + ' ' + esc(b.at.slice(11, 16)) + '</span> · נשלחו <span class="n">' + b.sent.length + '</span> מתוך <span class="n">' + all + '</span></small></span></summary><div class="kc-ld"><div class="kc-body">' + link(b.body) + '</div>' + ul('נשלח אל', b.sent) + ul('לא נשלח אל', b.not) + ul('לא ידוע אם נשלח אל', b.wait) + '</div></details>';
    }).join('') : '<p>עוד לא נשלחו מיילים מהדף הזה.</p>') + '</div>';
  }

  /* ===== אירועים ===== */
  function set(list, on) { list.forEach(function (p) { if (p.m) PICK[p.m] = on; }); }
  function change(e) {
    var t = e.target; if (!t.closest('.kc')) return;
    if (t.dataset.kcP) { var p = D.people[t.dataset.kcP]; PICK[p.m] = t.checked; $$('[data-kc-p]').forEach(function (b) { var q = D.people[b.dataset.kcP]; if (q.m === p.m) { b.checked = t.checked; b.closest('.kc-r').classList.toggle('on', t.checked); } }); syncAll(); return redrawBar(); }
    if (t.dataset.kc === 'all') { set(hits(F.tab), t.checked); return redraw(); }
    if (t.dataset.kc === 'allschool') { set($$('[data-kc-p]').map(function (b) { return D.people[b.dataset.kcP]; }), t.checked); return redraw(); }
    if (t.dataset.kcF) { F[t.dataset.kcF] = t.value; F.all = false; return redraw(); }
    if (t.id === 'kcSchool') { F.school = t.value; redraw(); }
  }
  function syncAll() {
    var a = $('[data-kc=all],[data-kc=allschool]'); if (!a) return;
    var L = (a.dataset.kc === 'all' ? hits(F.tab) : $$('[data-kc-p]').map(function (b) { return D.people[b.dataset.kcP]; })).filter(function (p) { return p.m; });
    a.checked = L.length > 0 && L.every(function (p) { return PICK[p.m]; });
  }
  function input(e) {
    var t = e.target;
    if (t.id === 'kcQ') { F.q = t.value; F.all = false; redraw(); }
    if (t.id === 'kcS') { M.subject = t.value; preview(); }
    if (t.id === 'kcB') { M.body = t.value; preview(); }
  }
  function click(e) {
    var b = e.target.closest('button'); if (!b || !b.closest('.kc')) return;
    var d = b.dataset;
    if (d.kcGo != null) { location.hash = '#/kesher' + d.kcGo; return; }
    if (d.kcTab) { F.tab = d.kcTab; F.all = false; if (F.tab === 'ped') F.ped = ''; return people(); }
    if (d.kcCopy) { (navigator.clipboard ? navigator.clipboard.writeText(d.kcCopy) : Promise.reject()).then(function () { X.toast('הכתובת הועתקה'); }, function () { window.prompt('להעתקה:', d.kcCopy); }); return; }
    if (d.kcDel) { PICK[d.kcDel] = false; compose(); if ($('.kc-to')) $('.kc-to').open = true; return; }
    if (d.kc === 'more') { F.all = true; redraw(); }
    if (d.kc === 'every') { Object.keys(D.by).forEach(function (m) { PICK[m] = true; }); redraw(); }
    if (d.kc === 'clear') { PICK = {}; redraw(); }
    if (d.kc === 'name') { var a = $('#kcB'), i = a.selectionStart || 0; a.setRangeText('{שם}', i, a.selectionEnd || i, 'end'); M.body = a.value; a.focus(); preview(); }
    if (d.kc === 'test') test(b);
    if (d.kc === 'ask') ask();
    if (d.kc === 'no') $('#kcAsk').innerHTML = '';
    if (d.kc === 'send') { b.disabled = true; start(); }
    if (d.kc === 'resume') run();
    if (d.kc === 'drop') { M.job.state = 'done'; D.log = null; compose(); }
  }

  window.NoarKesher = {
    init: function (x) {
      X = x;
      X.app.addEventListener('click', click); X.app.addEventListener('change', change); X.app.addEventListener('input', input);
      window.addEventListener('beforeunload', function (e) { if (M.job && M.job.state === 'run') { e.preventDefault(); e.returnValue = ''; } });
    },
    page: function (sub) {
      var g = GEN;
      return load(sub === 'log' && !(D && D.log)).then(function () { if (g !== GEN) return; if (sub === 'mail') compose(); else if (sub === 'log') log(); else people(); });
    },
    reset: function () { GEN++; D = null; PICK = {}; M = { subject: '', body: '', job: null }; F = { tab: 'men', q: '', net: '', dist: '', sec: '', ped: '', school: '', all: false }; }
  };
})();
