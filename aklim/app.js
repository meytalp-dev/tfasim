/* מעקב מילוי שאלוני אקלים (31.12.26): מספר ואחוז. כניסה בקוד למייל מול השרת של נוער. ההרשאה נאכפת בשרת (Aklim.js), ולכאן מגיעים רק בתי הספר של מי שנכנס. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycby5B1DZNqxs35dAZdDQIdh6PNzYHQ1MWQAqhDsxji_WnYKd8SXU_nR6Bj2zqS5eAX777Q/exec';
  var KEY = 'aklim_session', APP = document.getElementById('app'), token = '';
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var ERR = { network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', source: 'קובץ המעקב לא נקרא כרגע. מנסים שוב בעוד כמה דקות.', badmail: 'כתובת המייל לא תקינה.', notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.', forbidden: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.', closed: 'הכניסה לדף הזה עוד לא נפתחה למייל שלך. אפשר ללחוץ "נתקלתם בבעיה?" למטה.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת הקודים להיום. מנסים שוב מחר.', expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.' };
  function errText(r) { return ERR[r && r.error] || 'משהו השתבש. מנסים שוב בעוד רגע.'; }
  function api(action, data) {
    var body = JSON.stringify(Object.assign({ action: action, token: token, app: 'aklim' }, data || {}));
    return (window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API)).then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    }).then(function (r) { return r.json(); }).catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; });
  }
  function session() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.token && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function logout() { try { localStorage.removeItem(KEY); } catch (e) {} token = ''; login(); }
  $('#out').onclick = logout;

  function login(note) {
    $('#userBar').hidden = true;
    document.body.classList.add('at-login');
    APP.innerHTML = '<div class="gate-head"><img src="../noar/logo-minhal.png" alt="משרד העבודה · מינהל הכשרות מקצועיות ופיתוח כוח אדם"><div class="gate-name"><b style="font-size:clamp(2rem,7vw,2.8rem)">שאלוני אקלים</b><small>מעקב מילוי · תשפ"ז</small></div></div>' +
      '<div class="card login"><h1>כניסה</h1><p class="lead">כותבים את כתובת המייל שלך. נשלח אליה קוד כניסה.</p>' +
      '<form id="lf"><label class="f"><span>מייל</span><input type="email" id="le" class="ltr" dir="ltr" autocomplete="email" inputmode="email" required></label><button class="btn" id="lb">שליחת קוד</button></form>' +
      '<form id="lc" hidden><label class="f"><span>הקוד שהגיע במייל</span><input id="lcode" class="code ltr" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><div class="btns"><button class="btn" id="lcb">כניסה</button><button type="button" class="btn ghost" id="lagain">שליחה מחדש</button></div></form><p class="msg" id="lmsg" role="status"></p></div>';
    var em = '', msg = function (t, bad) { var m = $('#lmsg'); m.textContent = t; m.classList.toggle('err', !!bad); };
    var first = function () { $('#lc').hidden = true; $('#lf').hidden = false; };
    if (note) msg(note, true);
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
        try { localStorage.setItem(KEY, JSON.stringify({ token: r.token, exp: r.exp })); } catch (err) {}
        token = r.token; load();
      });
    };
  }

  var NET = { 'עתיד': 'n-atid', 'אורט': 'n-ort', 'עמל': 'n-amal', 'דרור': 'n-dror', 'סכנין': 'n-sakh' };
  function pct(n, of) { return Math.round(n / of * 100); }
  /* ענו יותר מהמספר הכולל = המספר הכולל ישן. לא מחשבים ממנו אחוז */
  function known(x) { return !!x.of && (x.n || 0) <= x.of; }
  /* השורה עצמה נצבעת לפי האחוז */
  function line(x, k, title) {
    var p = known(x) && x.n != null ? pct(x.n, x.of) : null;
    return '<div class="ln ' + k + '"' + (p == null ? '' : ' style="--p:' + p + '%"') + '><span>' + title + '</span>' +
      (x.n == null ? '<b class="no">—</b><small>לא בקובץ</small>' : p == null ? '<b>' + x.n + '</b><small>ענו</small>' : '<b>' + p + '%</b><small>' + x.n + ' מתוך ' + x.of + '</small>') + '</div>';
  }
  function share(list, k) { var n = 0, of = 0; list.forEach(function (s) { if (known(s[k])) { n += s[k].n || 0; of += s[k].of; } }); return of ? pct(n, of) + '%' : '—'; }
  /* האחוז הכולל: רק בתי ספר שיש להם גם "מתוך כמה". מי שלא בקובץ נספר כאפס */
  function total(list, k, title) {
    var all = 0, n = 0, of = 0;
    list.forEach(function (s) { var x = s[k]; all += x.n || 0; if (known(x)) { n += x.n || 0; of += x.of; } });
    return '<div class="' + k + '"><b>' + (of ? pct(n, of) + '%' : all) + '</b><h2>' + title + '</h2><small>' + (of ? n.toLocaleString('he') + ' מתוך ' + of.toLocaleString('he') + (all > n ? '<br>ועוד ' + (all - n).toLocaleString('he') + ' בבתי ספר בלי מספר כולל' : '') : 'ענו') + '</small></div>';
  }
  function when(a) { var m = /^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)$/.exec(a || ''); return m ? Number(m[3]) + '.' + Number(m[2]) + ' בשעה ' + m[4] : ''; }
  function draw(r) {
    var l = r.schools.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); }), at = [r.at.t, r.at.s].filter(Boolean).sort()[0];
    $('#userBar').hidden = false; $('#who').textContent = r.name;
    $('#hs').textContent = l.length === 1 ? l[0].name : l.length + ' בתי ספר';
    var miss = l.some(function (s) { return s.t.n != null && !known(s.t) || s.s.n != null && !known(s.s); });
    /* כמה רשתות: בוחרים רשת, ורואים רק את בתי הספר שלה. הצבע כמו במנור */
    var size = {}; l.forEach(function (s) { size[s.network] = (size[s.network] || 0) + 1; });
    var key = function (s) { return NET[s.network] && size[s.network] > 1 ? s.network : 'נוספות'; }, groups = [];
    l.forEach(function (s) { var g = groups.filter(function (x) { return x.k === key(s); })[0]; if (!g) groups.push(g = { k: key(s), l: [] }); g.l.push(s); });
    groups.sort(function (a, b) { return (a.k === 'נוספות') - (b.k === 'נוספות') || b.l.length - a.l.length; });
    var tabs = groups.length < 2 ? '' : '<div class="ak-nets" role="group" aria-label="בחירת רשת">' + groups.map(function (g, i) {
      return '<button type="button" data-i="' + i + '" class="' + (NET[g.k] || 'n-o') + '"><b>' + esc(g.k) + '</b><small>' + (g.l.length === 1 ? 'בית ספר אחד' : g.l.length + ' בתי ספר') + '</small><small>מורים ' + share(g.l, 't') + '</small><small>תלמידים ' + share(g.l, 's') + '</small></button>'; }).join('') + '</div>';
    APP.innerHTML = '<h1 class="ak-h">מילוי שאלוני אקלים <span>תשפ"ז</span></h1>' + (l.length > 1 ? '<div class="ak-sum">' + total(l, 't', 'מהמורים ענו') + total(l, 's', 'מהתלמידים ענו') + '</div>' : '') +
      tabs + '<div id="akList"></div>' +
      '<p class="ak-src">עודכן ב-' + when(at) + '. אחוז התלמידים מחושב מנוכחות נובמבר, ואחוז המורים ממספר המורים בתשפ"ו.' + (miss ? ' כשאין מספר כולל מעודכן, מוצג רק כמה ענו.' : '') + '</p>';
    var show = function (i) {
      var g = groups[i];
      $('#akList').innerHTML = '<ul class="ak-g ' + (NET[g.k] || 'n-o') + (g.l.length === 1 ? ' one' : '') + '">' + g.l.map(function (s) { return '<li><h3>' + esc(s.name) + '</h3>' + line(s.t, 't', 'מורים') + line(s.s, 's', 'תלמידים') + '</li>'; }).join('') + '</ul>';
      [].forEach.call(document.querySelectorAll('.ak-nets button'), function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
    };
    [].forEach.call(document.querySelectorAll('.ak-nets button'), function (b) { b.onclick = function () { show(Number(b.dataset.i)); }; });
    show(0);
  }
  function load() {
    document.body.classList.remove('at-login');
    APP.innerHTML = '<div class="loading">טוען…</div>';
    api('aklimGet').then(function (r) {
      if (r.ok) return draw(r);
      if (r.error === 'badsession' || r.error === 'forbidden') { logout(); return login(r.error === 'forbidden' ? errText(r) : 'הכניסה פגה. נכנסים שוב.'); }
      APP.innerHTML = '<div class="state"><div><b>' + esc(errText(r)) + '</b><div class="btns"><button type="button" class="btn ghost" id="re">לנסות שוב</button></div></div></div>'; $('#re').onclick = load;
    });
  }
  var s = session();
  if (s) { token = s.token; load(); } else login();
})();
