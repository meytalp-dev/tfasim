/* סל התוכניות · דף המנהלים (27.12.26). כניסה בקוד למייל, מול השרת של נוער, אבל ההרשאה היא לסל בלבד (נאכף בשרת, Sal.js). אין כאן נתונים */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycby5B1DZNqxs35dAZdDQIdh6PNzYHQ1MWQAqhDsxji_WnYKd8SXU_nR6Bj2zqS5eAX777Q/exec';
  var KEY = 'noar_session', U = window.SalUI, esc = U.esc, APP = document.getElementById('app'), token = '', semel = '';
  function $(s) { return document.querySelector(s); }
  var ERR = { network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', badmail: 'כתובת המייל לא תקינה.', notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.', closed: 'הכניסה עוד לא נפתחה. נעדכן במייל כשתיפתח.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת הקודים להיום. מנסים שוב מחר.', expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.' };
  function errText(r) { return ERR[r && r.error] || 'משהו השתבש. מנסים שוב בעוד רגע.'; }
  function api(action, data) {
    var body = JSON.stringify(Object.assign({ action: action, token: token }, data || {}));
    return (window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API)).then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    }).then(function (r) { return r.json(); }).catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; }).then(function (r) {
      if (r && r.error === 'badsession') { logout(); U.toast('הכניסה פגה. נכנסים שוב.'); throw new Error('session'); }
      return r || { ok: false };
    });
  }
  function session() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.token && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function logout() { try { localStorage.removeItem(KEY); } catch (e) {} token = ''; semel = ''; login(); }
  $('#out').onclick = logout;
  $('#viewSel').onchange = function () { semel = this.value; load(); };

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
  /* מפקחים ומטה: הסל שלהם בנוער */
  function start(s) {
    if (s.me && !s.me.sal && (s.me.views || []).length) { location.replace('../noar/#/sal'); return; }
    token = s.token; load();
  }
  function load() {
    document.body.classList.remove('at-login');
    APP.innerHTML = '<div class="loading">טוען…</div>';
    api('salMine', semel ? { semel: semel } : {}).then(function (r) {
      if (!r.ok) { APP.innerHTML = '<div class="state">' + U.ic('info') + '<div><b>' + esc(errText(r)) + '</b><div class="btns"><button type="button" class="btn ghost" id="re">לנסות שוב</button></div></div></div>'; $('#re').onclick = load; return; }
      semel = r.school.semel;
      $('#userBar').hidden = false; $('#who').textContent = r.name; $('#hs').textContent = r.school.name;
      $('#viewSw').hidden = r.schools.length < 2;
      $('#viewSel').innerHTML = r.schools.map(function (s) { return '<option value="' + s.semel + '"' + (s.semel === semel ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('');
      APP.innerHTML = '<p class="sm-lead">כדי לקבל את 35% הנותרים, עליכם להשלים ביצוע של 30% לפחות מסל התוכניות, לפני קבלת האישור לשלב הבא.</p><div class="page-head"><h1>' + esc(r.school.name) + '</h1></div><div id="board"></div>' + recs(r.recs);
      U.board($('#board'), r, api, { own: true, reload: load });
      window.scrollTo(0, 0);
    }).catch(function () {});
  }
  function recs(l) {
    if (!l.length) return '';
    return '<h2 class="section-title">המלצות מבתי ספר אחרים</h2>' + U.COMP.map(function (c) {
      var x = l.filter(function (r) { return r.k === c[0]; });
      return x.length ? '<details class="grp"><summary>' + c[1] + '<span class="c">' + (x.length === 1 ? 'המלצה אחת' : x.length + ' המלצות') + '</span></summary><div class="in sm-recs">' + x.map(function (r) {
        return '<article><h3>' + esc(r.n) + '</h3><div class="small muted">' + esc(r.school) + (r.g ? ' · ' + esc(r.g) : '') + '</div>' + (r.note ? '<p>' + esc(r.note) + '</p>' : '') + (r.d ? '<p class="small muted">' + esc(r.d) + '</p>' : '') + '</article>';
      }).join('') + '</div></details>' : '';
    }).join('');
  }
  var s = session();
  if (s) start(s); else login();
})();
