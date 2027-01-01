/* סל התוכניות · טופס המנהלים (28.12.26). כניסה בקוד למייל, מול השרת של נוער, אבל ההרשאה היא לסל בלבד (נאכף בשרת, Sal.js). אין כאן נתונים.
   ממלאים כמה תוכניות שרוצים ושולחים פעם אחת. מה שלא נשלח נשמר כטיוטה בדפדפן הזה.
   ביצוע נשמר מיד, כל הסימונים בפנייה אחת (salDoneMany). שינוי ותוכנית חדשה מחכים לאישור המפקח/ת (salChange).
   אדמין, מטה ומפקחים: תצוגה מקדימה של הטופס, בלי שמירה */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycby5B1DZNqxs35dAZdDQIdh6PNzYHQ1MWQAqhDsxji_WnYKd8SXU_nR6Bj2zqS5eAX777Q/exec';
  var KEY = 'noar_session', DRAFT = 'sal_draft_', DAY_MIN = '2026-07-01', PLAN_MAX = '2027-08-31';
  var U = window.SalUI, esc = U.esc, APP = document.getElementById('app'), token = '', semel = '';
  var D = null, drafts = {}, comp = 'a', cur = '', parked = {}, preview = false, schools = [], busy = false;
  /* ?s=<סמל> מהמייל: פותח את בית הספר הזה, אם הוא ברשימה של מי שנכנס */
  var asked = (/[?&]s=(\d{5})(?:&|$)/.exec(location.search) || [])[1] || '';
  function has(list, s) { return list.some(function (x) { return x.semel === s; }); }
  function $(s) { return document.querySelector(s); }
  var ERR = { network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', badmail: 'כתובת המייל לא תקינה.', notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.', closed: 'הכניסה עוד לא נפתחה. נעדכן במייל כשתיפתח.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת הקודים להיום. מנסים שוב מחר.', expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.' };
  function errText(r) { return ERR[r && r.error] || 'משהו השתבש. מנסים שוב בעוד רגע.'; }
  function api(action, data) {
    var body = JSON.stringify(Object.assign({ action: action, token: token }, data || {}));
    return (window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API)).then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    }).then(function (r) { return r.json(); }).catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; }).then(function (r) {
      if (r && r.error === 'badsession') { logout(); U.toast('הכניסה פגה. נכנסים שוב. מה שמילאתם נשמר כטיוטה.'); throw new Error('session'); }
      return r || { ok: false };
    });
  }
  function session() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.token && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function logout() { try { localStorage.removeItem(KEY); } catch (e) {} token = ''; semel = ''; D = null; drafts = {}; busy = false; login(); }
  $('#out').onclick = logout;
  $('#viewSel').onchange = function () { if (busy) { this.value = semel; return; } semel = this.value; load(); };

  function login() {
    $('#userBar').hidden = true; $('#hs').textContent = '';
    document.body.classList.add('at-login');
    APP.innerHTML = '<div class="gate-head"><img src="../noar/logo-minhal.png" alt="משרד העבודה · מינהל הכשרות מקצועיות ופיתוח כוח אדם"><div class="gate-name"><b style="font-size:clamp(2rem,7vw,2.8rem)">סל התוכניות</b><small>למנהלי ולמנהלות בתי הספר</small></div></div>' +
      '<div class="card login"><h1>כניסה</h1><p class="lead">כותבים את כתובת המייל שלך. נשלח אליה קוד כניסה.</p>' +
      '<form id="lf"><label class="f"><span>מייל</span><input type="email" id="le" class="ltr" dir="ltr" autocomplete="email" inputmode="email" required></label><button class="btn" id="lb">שליחת קוד</button></form>' +
      '<form id="lc" hidden><label class="f"><span>הקוד שהגיע במייל</span><input id="lcode" class="code ltr" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><div class="btns"><button class="btn" id="lcb">כניסה</button><button type="button" class="btn ghost" id="lagain">שליחה מחדש</button></div></form><p class="msg" id="lmsg" role="status"></p></div>';
    var em = '', msg = function (t, bad) { var m = $('#lmsg'); m.textContent = t; m.classList.toggle('err', !!bad); };
    var first = function () { $('#lc').hidden = true; $('#lf').hidden = false; };
    $('#lf').onsubmit = function (e) {
      e.preventDefault(); em = $('#le').value.trim(); $('#lb').disabled = true; msg('שולחים…');
      api('codeSend', { email: em }).then(function (r) {
        $('#lb').disabled = false;
        if (!r.ok && r.error !== 'cooldown') return msg(errText(r), true);
        $('#lf').hidden = true; $('#lc').hidden = false; msg(r.ok ? 'הקוד נשלח ל-' + em + '. בודקים גם בספאם.' : errText(r)); $('#lcode').focus();
      });
    };
    $('#lagain').onclick = function () { first(); msg(''); };
    $('#lc').onsubmit = function (e) {
      e.preventDefault(); $('#lcb').disabled = true;
      api('codeVerify', { email: em, code: $('#lcode').value }).then(function (r) {
        $('#lcb').disabled = false;
        if (!r.ok) { msg(errText(r), true); if (r.error === 'expired' || r.error === 'toomany') first(); return; }
        try { localStorage.setItem(KEY, JSON.stringify({ token: r.token, exp: r.exp, me: r.me })); } catch (err) {}
        start({ token: r.token, me: r.me });
      });
    };
  }

  /* ===== טעינה ===== */
  function start(s) {
    token = s.token; schools = []; preview = !!(s.me && !s.me.sal && (s.me.views || []).length);
    load();
  }
  function fetchData() {
    if (!preview) return api('salMine', semel ? { semel: semel } : {}).then(function (r) {
      var s = asked; asked = '';
      return r.ok && !semel && s && s !== r.school.semel && has(r.schools, s) ? api('salMine', { semel: s }) : r;
    });
    /* בית ספר ידוע (מהקישור או מהבחירה): הוא נטען קודם, ורשימת בתי הספר מגיעה ברקע */
    var first = semel || asked;
    if (first) return api('salView', { semel: first }).then(function (v) {
      if (!v.ok && !semel) { asked = ''; return fetchData(); }
      if (v.ok && !schools.length) moreSchools(token);
      return Object.assign(v, { schools: schools, name: 'תצוגה מקדימה' });
    });
    var list = schools.length ? Promise.resolve({ ok: true, schools: schools }) : api('salAll', {});
    return list.then(function (r) {
      if (!r.ok) return r;
      setSchools(r.schools);
      if (!semel) semel = schools[0].semel;
      return api('salView', { semel: semel }).then(function (v) { return Object.assign(v, { schools: schools, name: 'תצוגה מקדימה' }); });
    });
  }
  function setSchools(l) { schools = l.map(function (x) { return { semel: x.semel, name: x.name }; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); }); }
  function moreSchools(tk) {
    api('salAll', {}).then(function (r) { if (r.ok && token === tk && D) { setSchools(r.schools); D.schools = schools; pickSchool(); } }).catch(function () {});
  }
  function pickSchool() {
    $('#viewSw').hidden = D.schools.length < 2;
    $('#viewSel').innerHTML = D.schools.map(function (s) { return '<option value="' + esc(s.semel) + '"' + (s.semel === semel ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('');
  }
  function load() {
    document.body.classList.remove('at-login');
    APP.innerHTML = '<div class="loading">טוען…</div>';
    fetchData().then(function (r) {
      if (!r.ok) { APP.innerHTML = '<div class="state">' + U.ic('info') + '<div><b>' + esc(errText(r)) + '</b><div class="btns"><button type="button" class="btn ghost" id="re">לנסות שוב</button></div></div></div>'; $('#re').onclick = load; return; }
      D = r; semel = r.school.semel; readDrafts();
      $('#userBar').hidden = false; $('#who').textContent = r.name; $('#hs').textContent = r.school.name;
      D.schools = schools.length ? schools : r.schools; pickSchool();
      comp = (U.COMP.filter(function (c) { return items(c[0]).length; })[0] || U.COMP[0])[0]; cur = '';
      draw(); window.scrollTo(0, 0);
    }).catch(function () {});
  }

  /* ===== טיוטה =====
     drafts[id] = { m: 'mark', dn, day, start, used, plan, paid, ok, go } סימון · drafts['e:' + id] = { m: 'edit', ... } בקשה לשינוי · { m: 'new', k, n, c, g, d, again } תוכנית חדשה.
     אותן שאלות כמו בוועדה המלווה (מיטל, 28.12.26), והתשובות מוצגות שם.
     ביצוע (מיטל, 29.12.26): בוצע / התחיל ונמצא בתהליך + תאריך התחלה / לא בוצע + מתוכנן ל / בקשת שינוי (פותח את הבקשה, ולא נשמר כסימון).
     בתהליך נפתחת גם טבלה: כמה נוצל מתוך הסכום המאושר (מיטל, 31.12.26). רשות, ולא משנה את אחוז הביצוע.
     "עדיין לא" (w) מסימונים קודמים מוצג כ"לא בוצע" */
  function dnOf(p) { return p.dn === 'w' ? 'n' : p.dn || ''; }
  function pidOf(id) { return id.replace(/^e:/, ''); }
  function readDrafts() {
    drafts = {}; parked = {};
    if (preview) return;
    try { drafts = JSON.parse(localStorage.getItem(DRAFT + semel) || '{}') || {}; } catch (e) { drafts = {}; }
    Object.keys(drafts).forEach(function (id) { if (drafts[id].m !== 'new' && !((drafts[id].m === 'mark' || (drafts[id].m === 'edit' && /^e:/.test(id))) && prog(pidOf(id)))) delete drafts[id]; });
    dropSent();
  }
  function keep() {
    if (preview) return;
    try { if (Object.keys(drafts).length) localStorage.setItem(DRAFT + semel, JSON.stringify(drafts)); else localStorage.removeItem(DRAFT + semel); } catch (e) {}
  }
  /* תשובה שאבדה בדרך: מה שהשרת כבר קיבל לא נשלח שוב */
  function dropSent() {
    var eq = function (w, x) { return w && w.n === x.n && w.c === x.c && (w.g || '') === x.g && (w.d || '') === x.d; };
    Object.keys(drafts).forEach(function (id) {
      var d = drafts[id], p = prog(pidOf(id)), got = false;
      if (d.m === 'new') { var w = want(d); got = D.fresh.some(function (f) { return f.status === 'open' && f.want.k === d.k && eq(f.want, w); }); }
      else if (d.m === 'mark') got = same(d, p);
      else if (d.m === 'edit') got = !!p.req && eq(p.req.want, want(d));
      if (got) delete drafts[id];
    });
    keep();
  }
  /* הסימון בטיוטה זהה למה ששמור */
  function same(d, p) {
    var y = d.dn === 'y';
    if (d.dn === 'p' && ((p.start || '') !== (d.start || '') || usedOf(p.used) !== usedOf(d.used))) return false;
    if (dnOf(d) === 'n' && (p.plan || '') !== (d.plan || '')) return false;
    return dnOf(p) === dnOf(d) && (p.go || '') === (d.go || '') && (!y || ((p.day || '') === (d.day || '') && p.paid === money(d.paid) && (p.ok || '') === (d.ok || '')));
  }
  /* כמה נוצל: null = לא מולא, -1 = לא סכום תקין */
  function usedOf(v) { if (clean(v) === '') return null; var n = money(v); return n === null || n > 5000000 ? -1 : n; }
  function leftText(c, v) { var u = usedOf(v); return u === null || u < 0 || typeof c !== 'number' ? '–' : u > c ? U.nis(u - c) + ' מעל המאושר' : U.nis(c - u); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function want(d) { return { k: d.k, n: clean(d.n), g: clean(d.g), d: clean(d.d), c: money(d.c) }; }
  function money(v) { var s = String(v == null ? '' : v).replace(/[,\s₪]/g, ''); return /^\d+(\.\d+)?$/.test(s) ? Math.round(Number(s)) : null; }
  function today() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function prog(id) { return D.progs.filter(function (p) { return p.id === id; })[0]; }
  /* מה יש ברכיב: תוכניות בסל, תוכניות שנשלחו לאישור, ותוכניות חדשות בטיוטה */
  function items(k) {
    var again = Object.keys(drafts).map(function (id) { return drafts[id].again; });
    return D.progs.filter(function (p) { return p.k === k; }).map(function (p) { return { id: p.id, n: p.n, t: 'prog', p: p }; })
      .concat(D.fresh.filter(function (f) { return f.want.k === k && again.indexOf(f.id) < 0; }).map(function (f) { return { id: f.id, n: f.want.n, t: 'fresh', f: f }; }))
      .concat(Object.keys(drafts).filter(function (id) { return drafts[id].m === 'new' && drafts[id].k === k; }).map(function (id) { return { id: id, n: drafts[id].n || 'תוכנית חדשה', t: 'new' }; }));
  }
  function check(id) {
    var d = drafts[id], p = prog(pidOf(id));
    /* סומן במעגל לפני שהיה תאריך: אפשר לשמור גם בלי להשלים */
    var noDay = d.m === 'mark' && p.done && !p.day && !d.day;
    if (d.m === 'mark' && d.dn === 'p') return !d.start || d.start > today() || d.start < DAY_MIN ? 'בוחרים את תאריך ההתחלה. תאריך עתידי לא מתקבל.' : usedOf(d.used) === -1 ? 'כמה נוצל: כותבים סכום במספרים בלבד, או משאירים ריק.' : '';
    if (d.m === 'mark' && dnOf(d) === 'n') return d.plan && d.plan !== p.plan && (d.plan < today() || d.plan > PLAN_MAX) ? 'בוחרים מועד מהיום ועד סוף אוגוסט 2027.' : '';
    if (d.m === 'mark') return d.dn !== 'y' ? '' : !noDay && (!d.day || d.day > today() || d.day < DAY_MIN) ? 'בוחרים את תאריך הביצוע. תאריך עתידי לא מתקבל.' : !money(d.paid) ? 'כותבים כמה שולם, במספרים בלבד.' : '';
    if (!clean(d.n)) return 'כותבים את שם התוכנית.';
    if (!money(d.c)) return 'כותבים סכום בשקלים, במספרים בלבד.';
    if (d.m === 'edit') { var w = want(d); if (w.n === p.n && w.c === p.c && w.g === p.g && w.d === p.d) return 'לא נעשה שינוי בפרטי התוכנית.'; }
    return '';
  }

  /* ===== הטופס ===== */
  function inp(l, name, v, x) { return '<label>' + l + '<input name="' + name + '" value="' + esc(v) + '" ' + (x || '') + '></label>'; }
  function fields(d) {
    return inp('שם התוכנית', 'n', d.n, 'maxlength="200" autocomplete="off"') + inp('סכום (₪)', 'c', d.c, 'inputmode="numeric" autocomplete="off"') + inp('שכבות (רשות)', 'g', d.g, 'maxlength="60" autocomplete="off"') +
      '<label>פירוט (רשות)<textarea name="d" maxlength="600">' + esc(d.d) + '</textarea></label>';
  }
  function head(n, sub, c) { return '<div class="sm-h"><div class="sm-t"><h2>' + esc(n) + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="sm-c">' + U.nis(c) + '</div></div>'; }
  function card(it) {
    var d = drafts[it.id];
    if (it.t === 'new') return '<h2>תוכנית חדשה</h2><div class="nform sm-f">' + fields(d) + '<div class="btns"><button type="button" class="link" data-act="drop">מחיקת התוכנית</button></div></div>';
    if (it.t === 'fresh') { var f = it.f;
      return head(f.want.n, [f.want.g, f.want.d].filter(Boolean).map(esc).join(' · '), f.want.c) + (f.status === 'open' ? '<div class="sm-req"><b>הועברה לאישור המפקח/ת</b><div class="btns"><button type="button" class="link" data-act="cancel" data-req="' + esc(f.id) + '">ביטול הבקשה</button></div></div>' :
        '<div class="sm-req"><b>נשמח להשלמה</b><p>' + esc(f.note) + '</p><div class="btns"><button type="button" class="btn ghost" data-act="again">תיקון התוכנית</button></div></div>'); }
    var p = it.p, x = d || seed(p), ed = drafts['e:' + p.id], back = !p.req && p.last && p.last.status === 'back' ? p.last : null;
    /* בקשת שינוי פתוחה בטיוטה מסומנת בשאלה, אלא אם יש גם סימון ביצוע חדש */
    var sel = ed && dnOf(x) === dnOf(p) ? 'c' : dnOf(x);
    var ask = function (t, name, opts) { return '<fieldset class="tf-m' + (opts.length === 3 ? '' : ' two') + '"><legend>' + t + '</legend>' + opts.map(function (o) { return '<label class="tf-o"><input type="radio" name="' + name + '" value="' + o[0] + '"' + ((name === 'dn' ? sel : x[name]) === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</fieldset>'; };
    var h = head(p.n, [p.g, p.d].filter(Boolean).map(esc).join(' · '), p.c);
    if (p.req) h += '<div class="sm-req"><b>השינוי הועבר לאישור המפקח/ת</b>' + U.diff(p.req) + '<div class="btns"><button type="button" class="link" data-act="cancel" data-req="' + esc(p.req.id) + '">ביטול הבקשה</button></div></div>';
    if (back) h += '<div class="sm-req"><b>נשמח להשלמה</b><p>' + esc(back.note) + '</p></div>';
    h += ask('ביצוע', 'dn', [['y', 'בוצע'], ['p', 'התחיל ונמצא בתהליך'], ['n', 'לא בוצע'], ['c', 'בקשת שינוי']]);
    if (sel === 'p') h += '<div class="nform sm-f">' + inp('תאריך התחלה', 'start', x.start || '', 'type="date" min="' + DAY_MIN + '" max="' + today() + '"') +
      '<table class="tf-used"><caption>כמה נוצל עד עכשיו? (רשות)</caption><thead><tr><th scope="col">נוצל (₪)</th><th scope="col">מתוך</th><th scope="col">נשאר</th></tr></thead><tbody><tr><td><input name="used" value="' + esc(x.used == null ? '' : x.used) + '" inputmode="numeric" autocomplete="off" aria-label="כמה נוצל עד עכשיו, בשקלים (רשות)"></td><td>' + (typeof p.c === 'number' ? U.nis(p.c) : '–') + '</td><td id="usedLeft">' + leftText(p.c, x.used) + '</td></tr></tbody></table></div>';
    if (sel === 'n') h += '<div class="nform sm-f">' + inp('מתוכנן ל- (אם כבר נקבע מועד)', 'plan', x.plan || '', 'type="date" min="' + today() + '" max="' + PLAN_MAX + '"') + '</div>';
    if (ed) h += '<div class="nform sm-f tf-ed" data-edit><b>בקשה לשינוי התוכנית</b>' + fields(ed) + '<label>הסבר קצר לשינוי (רשות)<textarea name="reason" maxlength="600">' + esc(ed.reason) + '</textarea></label><div class="btns"><button type="button" class="link" data-act="unedit">ביטול השינוי</button></div></div>';
    /* מוצג גם לפני שסימנו ביצוע, כדי שיראו את כל השאלות (מיטל, 29.12.26). מילוי שלו מסמן "בוצע" */
    if (sel === 'y' || !sel) h += (sel ? '' : '<p class="muted tf-if">אם התוכנית בוצעה, ממלאים גם:</p>') + '<div class="nform sm-f">' + inp('מתי התוכנית בוצעה?', 'day', x.day || '', 'type="date" min="' + DAY_MIN + '" max="' + today() + '"') + inp('כמה שולם בפועל? (₪)', 'paid', x.paid == null ? '' : x.paid, 'inputmode="numeric" autocomplete="off"') + '</div>' +
      ask('הצלחה', 'ok', [['y', 'מוצלח'], ['n', 'פחות מוצלח']]);
    h += ask('המשך לשנה הבאה (תשפ"ח)', 'go', [['y', 'מבקשים להמשיך'], ['n', 'לא ממשיכים']]);
    return h;
  }
  function seed(p) { return { m: 'mark', dn: dnOf(p), day: p.day || '', start: p.start || '', used: p.used == null ? '' : p.used, plan: p.plan || '', paid: p.done ? p.paid : p.c == null ? '' : p.c, ok: p.ok || '', go: p.go || '' }; }
  function mark(it) { return drafts[it.id] || drafts['e:' + it.id] ? '● ' : it.t === 'prog' && U.counted(it.p) ? '✓ ' : it.t === 'fresh' || (it.p && it.p.req) ? '… ' : ''; }
  function draw() {
    var l = items(comp), i = l.map(function (x) { return x.id; }).indexOf(cur);
    if (i < 0) { i = 0; cur = l.length ? l[0].id : ''; }
    var h = (preview ? '<div class="sm-note tf-prev">תצוגה מקדימה: כך המנהלים רואים את הטופס. שום דבר לא נשמר.</div>' : '') +
      '<div class="page-head"><h1>' + esc(D.school.name) + '</h1></div>';
    h += execNote();
    h += '<div class="sm-tabs" role="group" aria-label="רכיב בסל">' + U.COMP.map(function (c) { var x = items(c[0]), n = x.filter(function (y) { return y.p && U.counted(y.p); }).length, pr = x.some(function (y) { return y.p && y.p.dn === 'p'; }); return '<button type="button" data-comp="' + c[0] + '" aria-pressed="' + (c[0] === comp) + '"><b>' + c[1] + '</b><span>' + (x.length ? n + ' מתוך ' + x.length + (pr ? ' בוצעו ובתהליך' : ' בוצעו') : 'אין תוכניות') + '</span></button>'; }).join('') + '</div>';
    if (l.length) h += '<label class="tf-pick"><span>תוכנית <span class="n">' + (i + 1) + '</span> מתוך <span class="n">' + l.length + '</span></span><select id="pick">' + l.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + '>' + mark(x) + esc(x.n) + '</option>'; }).join('') + '</select></label>' +
      '<section class="sm-p tf-card" id="card">' + card(l[i]) + '<p class="msg err" id="cmsg" role="alert"></p></section>' +
      '<div class="tf-nav"><button type="button" class="btn ghost" data-act="prev"' + (i ? '' : ' disabled') + '>הקודמת</button><button type="button" class="btn ghost" data-act="next"' + (i < l.length - 1 ? '' : ' disabled') + '>הבאה</button></div>';
    else h += '<p class="muted">' + (D.canAdd ? 'עוד אין תוכניות ברכיב הזה.' : 'אין תוכניות ברכיב הזה.') + '</p>';
    if (D.canAdd) h += '<div class="btns"><button type="button" class="btn ghost" data-act="add">' + U.ic('plus') + 'הוספת תוכנית</button></div>';
    APP.innerHTML = h + '<div class="tf-send"><span id="cnt" role="status"></span><div class="btns"><button type="button" class="btn ghost" id="send">שליחה</button><button type="button" class="btn" id="finish">סיימנו למלא, להעביר לאישור המפקח/ת</button></div><p class="small muted tf-fin" id="finHint"></p></div>';
    count();
  }
  /* אישור הביצוע (מיטל, 29.12.26): "סיימנו למלא" מעביר את הסל למפקח/ת, והתשובה חוזרת במייל ומוצגת כאן */
  function execNote() {
    var x = D.exec || { state: '' }, fix = D.stage.state === 'fix';
    if (x.state === 'back' || fix) return '<div class="sm-note warn"><b>הביצוע עוד לא אושר. הסיבה:</b> ' + esc(fix ? D.stage.back.note : x.note) + '<div class="small">אחרי התיקון לוחצים על "סיימנו למלא".</div></div>';
    if (x.stale) return '<div class="sm-note warn">עדכנתם את הסל אחרי שהועבר לאישור. לוחצים שוב על "סיימנו למלא", כדי שהמפקח/ת יאשרו גם את העדכון.</div>';
    if (x.state === 'wait') return '<div class="sm-note">הביצוע ממתין לאישור המפקח/ת (הועבר ב-<span class="n">' + U.date(x.at) + '</span>).</div>';
    if (x.state === 'ok') return '<div class="sm-note">הביצוע אושר: ' + esc(x.name) + ' · <span class="n">' + U.date(x.at) + '</span></div>';
    return '';
  }
  /* תוכניות בלי סימון, אחרי הטיוטה */
  function unmarked() { return D.progs.filter(function (p) { var d = drafts[p.id]; return !(d ? d.dn : p.dn) && !drafts['e:' + p.id] && !p.req; }).length; }
  function canFinish() {
    var x = D.exec || { state: '' };
    if (Object.keys(drafts).length) return true;
    return (D.sum.nMark > 0 || D.progs.some(function (p) { return p.req; }) || D.fresh.some(function (f) { return f.status === 'open'; })) && (x.stale || D.stage.state === 'fix' || (x.state !== 'wait' && x.state !== 'ok'));
  }
  function count() {
    var n = Object.keys(drafts).length;
    $('#cnt').textContent = n ? (n === 1 ? 'עדכון אחד מוכן לשליחה' : n + ' עדכונים מוכנים לשליחה') : 'עוד לא מילאתם עדכון';
    $('#send').disabled = !n; $('#finish').disabled = !canFinish();
    var u = unmarked();
    $('#finHint').textContent = u ? (u === 1 ? 'תוכנית אחת עוד לא סומנה.' : u + ' תוכניות עוד לא סומנו.') : '';
  }
  function setDn(v) {
    var p = prog(cur), e = 'e:' + cur;
    /* מעבר בין התשובות: מה שהוקלד נשמר בצד וחוזר אם חוזרים אליה, אבל נשלחת רק התשובה המסומנת */
    if (v === 'c') {
      var m = drafts[cur];
      if (m) { parked[cur] = m; drafts[cur] = Object.assign(seed(p), { go: m.go }); if (same(drafts[cur], p)) delete drafts[cur]; }
      return openEdit();
    }
    if (drafts[e]) { parked[e] = drafts[e]; delete drafts[e]; if (parked[cur]) { parked[cur].go = (drafts[cur] || seed(p)).go; drafts[cur] = parked[cur]; delete parked[cur]; } }
    var d = drafts[cur] || (drafts[cur] = seed(p));
    d.dn = v; if (v !== 'y') d.ok = '';
    if (same(d, p)) delete drafts[cur];
    keep(); draw();
    var el = $('#card input[name="dn"]:checked'); if (el) el.focus({ preventScroll: true });
  }
  function openEdit() {
    var p = prog(cur), w = p.req ? p.req.want : p.last && p.last.status === 'back' ? p.last.want : p;
    drafts['e:' + cur] = parked['e:' + cur] || { m: 'edit', k: p.k, n: w.n || '', c: w.c == null ? '' : w.c, g: w.g || '', d: w.d || '', reason: '' };
    keep(); draw();
    var el = $('[data-edit] input'); if (el) el.focus({ preventScroll: true });
  }
  function go(id, focus) { cur = id; draw(); if (focus) { var f = $('#card .nform input'); if (f) f.focus({ preventScroll: true }); $('#card').scrollIntoView({ block: 'nearest' }); } }
  function addNew(from) { var id = 'new' + Date.now().toString(36); drafts[id] = Object.assign({ m: 'new', k: comp, n: '', c: '', g: '', d: '' }, from || {}); keep(); go(id, true); }

  APP.addEventListener('input', function (e) {
    var t = e.target;
    if (!D || !t.name || t.name === 'dn' || !t.closest('#card')) return;
    var p = prog(cur);
    var id = t.closest('[data-edit]') ? 'e:' + cur : cur;
    if (!drafts[id] && p) drafts[id] = seed(p);
    drafts[id][t.name] = t.value;
    if (t.name === 'used') $('#usedLeft').innerHTML = leftText(p.c, t.value);
    if (drafts[id].m === 'mark' && !drafts[id].dn && t.value && (t.name === 'day' || t.name === 'paid' || t.name === 'ok')) { drafts[id].dn = 'y'; var y = $('#card input[name="dn"][value="y"]'), q = $('#card .tf-if'); if (y) y.checked = true; if (q) q.hidden = true; }
    if (drafts[id].m === 'mark' && same(drafts[id], p)) delete drafts[id];
    keep(); count(); $('#cmsg').textContent = '';
  });
  APP.addEventListener('change', function (e) {
    if (!D || busy) return;
    if (e.target.id === 'pick') go(e.target.value);
    else if (e.target.name === 'dn') setDn(e.target.value);
  });
  APP.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !D || busy) return;
    if (b.dataset.comp) { comp = b.dataset.comp; cur = ''; draw(); $('[data-comp="' + comp + '"]').focus({ preventScroll: true }); return; }
    if (b.id === 'send' || b.id === 'finish') return send(b.id === 'finish');
    if (b.id === 'more') { draw(); window.scrollTo(0, 0); return; }
    var a = b.dataset.act, ids = items(comp).map(function (x) { return x.id; }), i = ids.indexOf(cur);
    if (a === 'prev' || a === 'next') { go(ids[i + (a === 'next' ? 1 : -1)]); var nb = $('[data-act="' + a + '"]'); if (nb && !nb.disabled) nb.focus({ preventScroll: true }); $('.tf-pick').scrollIntoView({ block: 'nearest' }); }
    else if (a === 'add') addNew();
    else if (a === 'unedit') { delete drafts['e:' + cur]; keep(); draw(); $('#card input[name="dn"]').focus({ preventScroll: true }); }
    else if (a === 'drop') { delete drafts[cur]; keep(); draw(); }
    else if (a === 'again') { var f = D.fresh.filter(function (x) { return x.id === cur; })[0]; addNew({ n: f.want.n, c: f.want.c, g: f.want.g || '', d: f.want.d || '', again: f.id }); }
    else if (a === 'cancel') {
      if (preview) return U.toast('זו תצוגה מקדימה. לא נשמר כלום.');
      busy = true; b.disabled = true;
      api('salCancel', { semel: semel, own: true, id: b.dataset.req }).then(function (r) {
        busy = false; b.disabled = false;
        if (!r.ok) return U.toast(U.errText(r));
        take(r); draw(); U.toast('הבקשה בוטלה');
      }).catch(function () { busy = false; });
    }
  });
  function take(r) { ['school', 'sum', 'stage', 'exec', 'progs', 'fresh', 'canAdd'].forEach(function (k) { D[k] = r[k]; }); }

  /* ===== שליחה: כל סימוני הביצוע בפנייה אחת, ואחריהם הבקשות אחת אחת. מה שנשמר יורד מהטיוטה, ומה שנכשל נשאר ===== */
  function markOut(id) { var d = drafts[id], y = d.dn === 'y'; return { id: id, dn: d.dn, paid: y ? money(d.paid) : 0, day: y ? d.day : '', start: d.dn === 'p' ? d.start : undefined, used: d.dn === 'p' ? (usedOf(d.used) === null ? '' : usedOf(d.used)) : undefined, plan: dnOf(d) === 'n' ? d.plan || '' : undefined, ok: y ? d.ok : '', go: d.go }; }
  function showErr(id, t) {
    var pid = pidOf(id), k = (prog(pid) || drafts[id]).k; if (k) comp = k;
    go(pid); $('#cmsg').textContent = t; $('#card').scrollIntoView({ block: 'center' });
  }
  /* fin = "סיימנו למלא": קודם נשמר כל מה שבטיוטה, ורק אחרי שהכול נשמר הסל עובר למפקח/ת */
  function send(fin) {
    var ids = Object.keys(drafts), bad = ids.filter(check)[0];
    if (bad) return showErr(bad, check(bad));
    if (preview) return U.toast('זו תצוגה מקדימה. לא נשמר כלום.');
    busy = true;
    var btn = $(fin ? '#finish' : '#send'), n = 0, ok = { done: 0, ask: 0 };
    $('#send').disabled = $('#finish').disabled = true; btn.classList.add('busy');
    APP.querySelectorAll('input,select,textarea').forEach(function (x) { x.disabled = true; });
    var fail = function (id, r) {
      if (r.error !== 'network') { busy = false; keep(); if (drafts[id]) showErr(id, (n ? 'חלק מהעדכונים נשלחו. ' : '') + U.errText(r)); return; }
      return fetchData().then(function (x) { busy = false; if (x.ok) { take(x); dropSent(); } if (!Object.keys(drafts).length && !fin) return thanks(ok); draw(); U.toast('אין חיבור לשרת. מה שלא נשלח נשמר כאן, ואפשר ללחוץ שוב.'); });
    };
    var marks = ids.filter(function (id) { return drafts[id].m === 'mark'; });
    ids = ids.filter(function (id) { return drafts[id].m !== 'mark'; });
    var sendMarks = function () {
      if (!marks.length) return next();
      $('#cnt').textContent = marks.length === 1 ? 'שולחים עדכון אחד' : 'שולחים ' + marks.length + ' עדכונים';
      return api('salDoneMany', { semel: semel, own: true, list: marks.map(markOut) }).then(function (r) {
        if (!r.ok) return fail(marks[0], r);
        take(r);
        marks.forEach(function (id) { if (!r.bad.some(function (b) { return b.id === id; })) { delete drafts[id]; ok.done++; n++; } });
        keep();
        if (r.bad.length) { if (ok.done) api('salSync', { semel: semel, own: true }).catch(function () {}); return fail(r.bad[0].id, r.bad[0]); }
        return next();
      });
    };
    var next = function () {
      var id = ids.shift();
      if (!id) {
        keep();
        var sync = function () { busy = false; if (ok.done || ok.fin) api('salSync', { semel: semel, own: true }).catch(function () {}); return thanks(ok); };
        if (!fin) return sync();
        $('#cnt').textContent = 'מעבירים לאישור';
        return api('salStage', { semel: semel, own: true, act: 'finish' }).then(function (r) {
          if (r.ok) { take(r); ok.fin = true; return sync(); }
          busy = false; if (ok.done) api('salSync', { semel: semel, own: true }).catch(function () {});
          draw(); U.toast(r.error === 'empty' ? 'עוד לא סומנה אף תוכנית.' : (ok.done || ok.ask ? 'העדכונים נשמרו, אבל הסל עוד לא הועבר לאישור. ' : '') + U.errText(r));
        });
      }
      n++; $('#cnt').textContent = 'שולחים ' + n + ' מתוך ' + (n + ids.length);
      var d = drafts[id], base = { semel: semel, own: true }, x = { want: want(d), reason: clean(d.reason) };
      if (d.m === 'edit') x.id = pidOf(id);
      if (d.again) x.again = d.again;
      return api('salChange', Object.assign(base, x)).then(function (r) {
        if (!r.ok) { n--; return fail(id, r); }
        take(r); delete drafts[id]; keep(); ok.ask++;
        return next();
      });
    };
    sendMarks().catch(function () { busy = false; });
  }
  function thanks(ok) {
    var li = [];
    if (ok.fin) li.push('הסל הועבר לאישור ' + (D.school.sups && D.school.sups.length ? esc(D.school.sups.join(', ')) : 'המפקח/ת') + '. נעדכן במייל כשתגיע תשובה.');
    if (ok.done) li.push(ok.done === 1 ? 'עדכון ביצוע אחד נשמר.' : ok.done + ' עדכוני ביצוע נשמרו.', 'מה שמילאתם יופיע גם בוועדה המלווה.');
    if (ok.ask) li.push((ok.ask === 1 ? 'בקשה אחת הועברה' : ok.ask + ' בקשות הועברו') + ' לאישור המפקח/ת.' + (ok.fin ? '' : ' נעדכן במייל כשתגיע תשובה.'));
    if (!ok.fin && canFinish()) li.push('סיימתם את כל הסל? חוזרים לטופס ולוחצים על "סיימנו למלא", והמפקח/ת יקבלו מייל לאישור הביצוע.');
    APP.innerHTML = '<section class="card tf-ok"><span class="tf-v">' + U.ic('check') + '</span><h1 tabindex="-1">תודה, התקבל</h1>' + li.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '<div class="btns"><button type="button" class="btn ghost" id="more">חזרה לטופס</button></div></section>';
    window.scrollTo(0, 0); $('.tf-ok h1').focus({ preventScroll: true });
  }

  var s = session();
  if (s) start(s); else login();
})();
