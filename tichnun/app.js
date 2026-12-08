/* מערכת התכנון — הדף (24.11.26). השרת: רויטל\tichnun-gas\Code.js. כל הנתונים נשלפים אחרי כניסה; אין כאן שום נתון אישי.
   ניתוב לפי hash:
   #                 מנהל.ת עם בית ספר אחד → כרטיס בית הספר · כל השאר → הלוח של כל בתי הספר
   #s/<סמל>          כרטיס בית הספר: מצב, סיכום, מה עכשיו, כרטיסייה לכל חלק, היסטוריה
   #s/<סמל>/<חלק>    info פרטים וסימונים · grades שכבות ותחזית · classes כיתות ומגמות · tracks מסלולים וחינוך מיוחד
                     acts פעילויות נוספות · send סיכום ושליחה / החלטה · hist היסטוריה */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbxScusi6mYnIlIt_nLPnm3mcqT5IAglyNE4D5GSX6roOZuULzSj3wWVoGH7196fGh4PiA/exec';
  var KEY = 'tichnun_session';
  var APP = document.getElementById('app');
  var S = { token: '', me: null, board: null, sc: null, d: null, filter: 'all', q: '' };

  /* ===== עזרים ===== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 3800); }
  function fmtAt(d) { var m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(d || ''); return m ? m[3] + '.' + m[2] + '.' + m[1].slice(2) + (m[4] ? ' ' + m[4] : '') : (d || ''); }
  function num(v) { return v === '' || v == null ? '' : Number(v); }
  function fmtN(v) { return v === '' || v == null ? '—' : Number(v).toLocaleString('he-IL'); }

  var ERR = {
    network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', server: 'משהו השתבש בשרת. מנסים שוב בעוד רגע.',
    forbidden: 'אין לחשבון הזה הרשאה לפעולה.', notfound: 'בית הספר לא נמצא.', locked: 'התכנון כבר נשלח ואי אפשר לערוך אותו. אם צריך לתקן, פונים למפקח.ת.',
    notyourturn: 'התכנון לא נמצא בשלב שלך.', changed: 'התכנון עבר שלב בינתיים. הדף נטען מחדש.', noreason: 'בדחייה חובה לכתוב סיבה.',
    smallopen: 'יש לאשר כל כיתה קטנה לפני האישור.', badnum: 'מספר התלמידים המאושר לא תקין.', toolong: 'התכנון ארוך מדי לשמירה. מקצרים את הפירוט.',
    empty: 'עדיין לא נשמר תכנון.', badmail: 'כתובת המייל לא תקינה.',
    notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת המיילים של היום. מנסים שוב מחר.',
    expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.'
  };
  function errText(e) { return ERR[e] || ERR.server; }

  function api(action, data) {
    var body = JSON.stringify(Object.assign({ action: action, token: S.token }, data || {}));
    /* ApiRoute: ברשת שחוסמת את גוגל (משרד העבודה) עוברים דרך api.pedagogiamh.co.il */
    var route = window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API);
    return route.then(function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }); })
      .then(function (r) { return r.json(); })
      .catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; })
      .then(function (r) {
        if (r && r.error === 'badsession') { logout(true); throw new Error('session'); }
        return r;
      });
  }
  function session() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function logout(silent) {
    try { localStorage.removeItem(KEY); } catch (e) {}
    S.token = ''; S.me = null; S.board = null; S.sc = null; S.d = null;
    if (!silent) location.hash = '';
    route();
  }

  /* ===== אייקונים (קו) ===== */
  var IC = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    grid: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4 18-7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  /* ===== קבועים של הטופס ===== */
  var GRADES = ['ט', 'י', 'יא', 'יב'];
  var PREV_G = { 'ט': 'ט', 'י': 'ט', 'יא': 'י', 'יב': 'יא' };
  var BASE_G = { 'ט': 'g9', 'י': 'g9', 'יא': 'g10', 'יב': 'g11' };
  var ACTS = [
    ['102', 'תגבורים לימודיים מערכתיים', 'פיצול כיתות, מרכזי למידה ותגבורים ייחודיים, עם יעדים מדידים.'],
    ['101', 'קליטה ושילוב עולים', 'שעות לעברית כשפה שנייה ולהשלמת פערים.'],
    ['110', 'בית ספר קטן / צומח', 'השלמת משרות בעלי תפקידים בבית ספר קטן או בצמיחה.'],
    ['113', 'העשרה לבית ספר עם פנימייה', 'תכניות חינוכיות וחברתיות לשעות אחר הצהריים.'],
    ['116', 'חינוך גופני לכיתה מפוצלת', 'ש"ש אחת לכל כיתה מעורבת של בנים ובנות.'],
    ['106', 'שיווק ופרסום', 'עד 100 אש"ח לבית ספר. הבקשה עוברת דרך המפקח.ת.'],
    ['119', 'רכז.ת חברתי.ת', 'עד 150 תלמידים: 4 ש"ש. מעל 150: 5 ש"ש.'],
    ['114', 'רב / ראש ישיבה', 'לימודי יהדות בבית ספר שאוכלוסייתו דתית או חרדית.'],
    ['118', 'רכז.ת פדגוגי.ת', 'לבתי ספר ברפורמת החינוך היוצר.'],
    ['117', 'עסק בית ספרי', 'הקמה או הפעלה של עסק בית ספרי (נספח ד\').']
  ];
  var H = window.TichnunHours;
  var TRACKS = [['59', '59 · כיתת המשך'], ['63', '63 · צל"ש'], ['64', '64 · אופק תעסוקתי']];
  var SECS = [
    ['info', 'פרטים וסימונים', 'info'],
    ['grades', 'שכבות ותחזית', 'layers'],
    ['classes', 'כיתות ומגמות', 'grid'],
    ['tracks', 'מסלולים וחינוך מיוחד', 'route'],
    ['acts', 'פעילויות נוספות', 'plus'],
    ['send', 'סיכום ושליחה', 'send'],
    ['hist', 'היסטוריה', 'clock']
  ];

  /* ===== כניסה ===== */
  function loginView(email) {
    APP.innerHTML = '<div class="login card"><h1>כניסה למערכת התכנון</h1>' +
      '<p class="lead">כותבים את כתובת המייל שלך.</p>' +
      '<form id="lf"><label class="f"><span>מייל</span><input type="email" id="le" class="ltr" autocomplete="email" required value="' + esc(email || '') + '"></label>' +
      '<button class="btn" id="lb">כניסה</button></form>' +
      '<form id="lc" hidden><label class="f"><span>הקוד שהגיע במייל</span><input id="lcode" inputmode="numeric" autocomplete="one-time-code" class="ltr" maxlength="6"></label>' +
      '<div class="btns"><button class="btn" id="lcb">כניסה</button><button type="button" class="btn ghost" id="lagain">שליחה מחדש</button></div></form>' +
      '<p class="muted" id="lmsg"></p></div>';
    var em = '';
    function enter(r) {
      try { localStorage.setItem(KEY, JSON.stringify({ token: r.token, exp: r.exp, me: r.me })); } catch (err) {}
      S.token = r.token; S.me = r.me; route();
    }
    /* כניסה פתוחה (זמנית, 7.12.26): קודם מנסים בלי קוד. אם השרת סגר אותה (closed), עוברים לשליחת קוד */
    $('#lf').onsubmit = function (e) {
      e.preventDefault(); em = $('#le').value.trim(); $('#lb').disabled = true; $('#lmsg').textContent = 'נכנס…';
      api('openLogin', { email: em }).then(function (o) {
        if (o.ok) return enter(o);
        if (o.error !== 'closed') { $('#lb').disabled = false; $('#lmsg').textContent = errText(o.error); return; }
        $('#lmsg').textContent = 'שולח קוד…';
        api('codeSend', { email: em }).then(codeSent);
      });
    };
    function codeSent(r) {
        $('#lb').disabled = false;
        if (!r.ok && r.error !== 'cooldown') { $('#lmsg').textContent = errText(r.error); return; }
        $('#lf').hidden = true; $('#lc').hidden = false; $('#lmsg').textContent = r.ok ? 'הקוד נשלח ל-' + em + '. בודקים גם בספאם.' : errText(r.error);
        $('#lcode').focus();
    }
    $('#lagain').onclick = function () { $('#lc').hidden = true; $('#lf').hidden = false; $('#lmsg').textContent = ''; };
    $('#lc').onsubmit = function (e) {
      e.preventDefault(); $('#lcb').disabled = true;
      api('codeVerify', { email: em, code: $('#lcode').value }).then(function (r) {
        $('#lcb').disabled = false;
        if (!r.ok) { $('#lmsg').textContent = errText(r.error); if (r.error === 'expired' || r.error === 'toomany') $('#lagain').click(); return; }
        enter(r);
      });
    };
  }

  function header() {
    var me = S.me;
    $('#who').hidden = !me; $('#out').hidden = !me;
    if (me) $('#who').textContent = me.name || me.email;
    $('#yearLbl').textContent = 'תכנון שנת הלימודים ' + (me ? me.year : '');
    viewBar();
  }
  /* מצב בדיקה: "מבט" — נכנסים בתור מנהל.ת, מפקח.ת, מטה, תקציבים או ספיאנס, ורואים בדיוק מה הם רואים */
  var VIEWS = null, VROLE = { 'מנהל': 'מנהלים', 'מפקח': 'מפקחים פדגוגיים', 'מטה': 'מטה', 'תקציבים': 'תקציבים', 'ספיאנס': 'הזנה לספיאנס', 'צפייה': 'צפייה' };
  function viewBar() {
    var bar = $('#viewbar'), me = S.me;
    if (!bar) return;
    /* כניסה ישנה שנשמרה בדפדפן לפני 8.12 לא כוללת me.test — "בדיקה" עצמה תמיד מצב בדיקה */
    if (!me || !(me.test || me.email === 'guest@tichnun')) { bar.hidden = true; return; }
    bar.hidden = false;
    if (!VIEWS) {
      bar.innerHTML = '<span>מצב בדיקה · טוען מבטים…</span>';
      VIEWS = [];
      api('views').then(function (r) { VIEWS = r.ok ? r.views : []; viewBar(); });
      return;
    }
    var cur = me.email === 'guest@tichnun' ? '' : me.name;
    var opts = '<option value="">בדיקה — כל ההרשאות</option>' + Object.keys(VROLE).map(function (role) {
      var list = VIEWS.filter(function (v) { return v.role === role; });
      if (!list.length) return '';
      return '<optgroup label="' + esc(VROLE[role]) + '">' + list.map(function (v) {
        return '<option value="' + v.id + '"' + (v.name === cur && me.roles.indexOf(role) > -1 ? ' selected' : '') + '>' + esc(v.name + (v.schools.length ? ' · ' + (v.schools.length > 2 ? v.schools.length + ' בתי ספר' : v.schools.join(', ')) : '')) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    bar.innerHTML = '<label for="vsel">מצב בדיקה · מבט:</label><select id="vsel">' + opts + '</select>';
    $('#vsel').onchange = function () {
      var v = this.value, sel = this; sel.disabled = true;
      flush().then(function () { return api('guest', v ? { as: v } : {}); }).then(function (g) {
        sel.disabled = false;
        if (!g.ok) { toast(errText(g.error)); return; }
        try { localStorage.setItem(KEY, JSON.stringify({ token: g.token, exp: g.exp, me: g.me })); } catch (err) {}
        S.token = g.token; S.me = g.me; S.board = null; S.sc = null; S.d = null; S.filter = 'all';
        if (location.hash && location.hash !== '#') location.hash = ''; else route();
      });
    };
  }

  /* ===== ניתוב ===== */
  function route() {
    header();
    if (!S.token) {
      var s = session();
      if (s) { S.token = s.token; S.me = s.me; header(); }
      else {
        /* מצב בדיקה בלי כניסה (8.12.26): אם השרת פתוח, נכנסים מיד. אחרת מסך הכניסה */
        return api('guest', {}).then(function (g) {
          if (!g.ok) return loginView();
          try { localStorage.setItem(KEY, JSON.stringify({ token: g.token, exp: g.exp, me: g.me })); } catch (err) {}
          S.token = g.token; S.me = g.me; route();
        });
      }
    }
    var h = location.hash.replace(/^#/, '').split('/');
    if (h[0] === 's' && h[1]) return schoolRoute(h[1], h[2] || '');
    var onlyPrincipal = S.me && !S.me.all && !S.me.supOf.length && S.me.principalOf.length === 1;
    if (onlyPrincipal && h[0] !== 'd') { location.replace('#s/' + S.me.principalOf[0]); return; }
    boardView();
  }
  window.addEventListener('hashchange', function () { flush().then(route); });
  $('#out').onclick = function () { logout(); };

  /* ===== הלוח ===== */
  function stageLabel(st, started) {
    if (st === 'draft' && !started) return '<span class="st st-new">טרם התחיל</span>';
    var s = (S.board || S.sc).stages.filter(function (x) { return x.key === st; })[0];
    return '<span class="st st-' + st + '">' + esc(s ? s.label : st) + '</span>';
  }
  function tagChips(t) {
    if (!t) return '';
    return '<span class="tags">' + String(t).split(/,\s*/).map(function (x) {
      var c = x === 'בצמיחה' ? 'grow' : x === 'פנימייתי' ? 'board' : x === 'עם רב' ? 'rabbi' : '';
      return '<span class="tag ' + c + '">' + esc(x) + '</span>';
    }).join('') + '</span>';
  }
  function boardView() {
    APP.innerHTML = '<div class="loading">טוען את בתי הספר…</div>';
    api('board').then(function (r) {
      if (!r.ok) { APP.innerHTML = '<div class="bad">' + esc(errText(r.error)) + '</div>'; return; }
      S.board = r; S.me = r.me; header();
      if (r.rows.length === 1 && !r.me.all && !r.me.supOf.length) { location.replace('#s/' + r.rows[0].semel); return; }
      drawBoard();
    }).catch(function () {});
  }
  function drawBoard() {
    var B = S.board, rows = B.rows;
    var cnt = { all: rows.length, mine: 0, new: 0 };
    B.stages.forEach(function (s) { cnt[s.key] = 0; });
    var sent = 0, done = 0, planned = 0, approved = 0, prev = 0, smallTot = 0, fcTot = 0;
    rows.forEach(function (r) {
      if (r.mine) cnt.mine++;
      if (r.status === 'draft' && !r.started) cnt.new++; else cnt[r.status]++;
      if (r.status !== 'draft') sent++;
      if (r.status === 'done') { done++; approved += r.approvedN || 0; }
      planned += r.total; prev += Number(r.prev || 0); smallTot += r.small; fcTot += r.fc || 0;
    });
    var chips = [['all', 'הכול'], ['mine', 'ממתין לי'], ['new', 'טרם התחילו']].concat(B.stages.map(function (s) { return [s.key, s.key === 'draft' ? 'בהכנה' : s.label]; }));
    var h = '<div class="pagehead"><h1>כל בתי הספר</h1><span class="muted">תכנון ' + esc(B.me.year) + '</span></div>' +
      '<div class="kpis">' +
      '<div class="kpi' + (cnt.mine ? ' alert' : '') + '"><b>' + cnt.mine + '</b><span>ממתינים לי</span><small>' + (cnt.mine ? 'לחיצה על "ממתין לי" מסננת' : 'אין כרגע תכנון בתור שלך') + '</small></div>' +
      '<div class="kpi"><b>' + sent + ' / ' + rows.length + '</b><span>הגישו תכנון</span><small>' + cnt.new + ' טרם התחילו</small></div>' +
      '<div class="kpi"><b>' + done + '</b><span>אושרו והוזנו לספיאנס</span><small>' + (rows.length - done) + ' עדיין בדרך</small></div>' +
      '<div class="kpi"><b>' + fmtN(approved) + '</b><span>תלמידים מאושרים</span><small>מתוכננים בכל התכנונים: ' + fmtN(planned) + '</small></div>' +
      '</div>' +
      '<div class="chips" id="chips">' + chips.map(function (c) {
        if (c[0] !== 'all' && c[0] !== 'mine' && !cnt[c[0]]) return '';
        return '<button type="button" class="chip' + (S.filter === c[0] ? ' on' : '') + '" data-f="' + c[0] + '">' + esc(c[1]) + '<b>' + (cnt[c[0]] || 0) + '</b></button>';
      }).join('') + '</div>' +
      '<div class="tools"><input type="text" id="q" placeholder="חיפוש בית ספר, רשת או מפקח.ת" value="' + esc(S.q) + '">' +
      '<div class="vtoggle" id="vt"><button type="button" data-m="table"' + (S.mode !== 'kanban' ? ' class="on"' : '') + '>טבלה</button><button type="button" data-m="kanban"' + (S.mode === 'kanban' ? ' class="on"' : '') + '>לוח שלבים</button></div></div>' +
      '<div class="kanban" id="kb"' + (S.mode === 'kanban' ? '' : ' hidden') + '></div>' +
      '<div class="tablewrap" id="tw"' + (S.mode === 'kanban' ? ' hidden' : '') + '><table class="grid board"><thead><tr><th>בית ספר</th><th>רשת</th><th>מפקח.ת פדגוגי.ת</th><th>שלב</th><th class="n">תחזית ' + esc(B.me.year) + '<br><small>לפי הנוסחה</small></th><th class="n">תכנון ' + esc(B.me.year) + '</th><th class="n">תכנון ' + esc(B.me.prevYear) + '</th><th class="n">מאושר</th><th class="n">כיתות קטנות</th><th>סימונים</th></tr></thead><tbody id="tb"></tbody>' +
      '<tfoot><tr><td>סה"כ</td><td></td><td></td><td></td><td class="n">' + fmtN(fcTot) + '</td><td class="n">' + fmtN(planned) + '</td><td class="n">' + fmtN(prev) + '</td><td class="n">' + fmtN(approved) + '</td><td class="n">' + smallTot + '</td><td></td></tr></tfoot></table></div>';
    var notSent = rows.filter(function (r) { return r.status === 'draft'; });
    if (notSent.length) h += '<details class="fold"><summary>טרם הגישו (' + notSent.length + ')</summary><div>' +
      '<button type="button" class="btn ghost" id="copyMissing">' + ic('copy') + 'העתקת הרשימה</button>' +
      '<ul>' + notSent.map(function (r) { return '<li>' + esc(r.name) + ' <span class="muted">· ' + esc(r.sups.join(', ')) + (r.started ? ' · התחיל למלא' : '') + '</span></li>'; }).join('') + '</ul></div></details>';
    APP.innerHTML = h;
    drawRows();
    $('#chips').onclick = function (e) { var b = e.target.closest('.chip'); if (!b) return; S.filter = b.dataset.f; drawBoard(); };
    $('#q').oninput = function () { S.q = this.value; drawRows(); };
    $('#vt').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      S.mode = b.dataset.m; try { localStorage.setItem('tichnun_mode', S.mode); } catch (er) {}
      drawBoard();
    };
    if ($('#copyMissing')) $('#copyMissing').onclick = function () {
      var t = notSent.map(function (r) { return r.name + ' — ' + r.sups.join(', '); }).join('\n');
      copyText(t).then(function () { toast('הרשימה הועתקה (' + notSent.length + ')'); });
    };
  }
  function drawRows() {
    var B = S.board, q = S.q.trim();
    var rows = B.rows.filter(function (r) {
      if (S.filter === 'mine' && !r.mine) return false;
      if (S.filter === 'new' && !(r.status === 'draft' && !r.started)) return false;
      if (S.filter === 'draft' && !(r.status === 'draft' && r.started)) return false;
      if (['all', 'mine', 'new', 'draft'].indexOf(S.filter) < 0 && r.status !== S.filter) return false;
      if (q && (r.name + ' ' + r.network + ' ' + r.sups.join(' ')).indexOf(q) < 0) return false;
      return true;
    });
    rows.sort(function (a, b) { return (b.mine - a.mine) || a.name.localeCompare(b.name, 'he'); });
    $('#tb').innerHTML = rows.length ? rows.map(function (r) {
      var d = r.total && r.prev ? r.total - r.prev : 0;
      return '<tr class="go" data-s="' + r.semel + '">' +
        '<td class="first">' + (r.mine ? '<span class="mine-dot" title="ממתין לי"></span>' : '') + '<a class="sch" href="#s/' + r.semel + '">' + esc(r.name) + '</a></td>' +
        '<td data-l="רשת">' + esc(r.network) + '</td><td data-l="מפקח.ת">' + esc(r.sups.join(', ')) + '</td>' +
        '<td>' + stageLabel(r.status, r.started) + '</td>' +
        '<td class="n" data-l="תחזית ' + esc(B.me.year) + ' (נוסחה)">' + (r.fc == null ? '—' : fmtN(r.fc)) + '</td>' +
        '<td class="n" data-l="תכנון ' + esc(B.me.year) + '">' + (r.started ? fmtN(r.total) + (d ? ' <small class="' + (d > 0 ? 'diff-up' : 'diff-down') + '">(' + (d > 0 ? '+' : '') + d + ')</small>' : '') : '—') + '</td>' +
        '<td class="n" data-l="תכנון ' + esc(B.me.prevYear) + '">' + fmtN(r.prev) + '</td>' +
        '<td class="n" data-l="מאושר">' + (r.approvedN == null ? '—' : fmtN(r.approvedN)) + '</td>' +
        '<td class="n" data-l="כיתות קטנות">' + (r.small ? '<span class="tag small">' + r.small + '</span>' : '—') + '</td>' +
        '<td>' + tagChips(r.tags) + '</td></tr>';
    }).join('') : '<tr><td colspan="10" class="muted">אין בתי ספר בסינון הזה.</td></tr>';
    $$('#tb tr.go').forEach(function (tr) { tr.onclick = function (e) { if (!e.target.closest('a')) location.hash = '#s/' + tr.dataset.s; }; });
    /* לוח שלבים: עמודה לכל שלב, אותם בתי ספר ואותו סינון כמו בטבלה */
    var cols = [['new', 'טרם התחיל']].concat(B.stages.map(function (s) { return [s.key, KSHORT[s.key]]; }));
    $('#kb').innerHTML = cols.map(function (c) {
      var list = rows.filter(function (r) { return c[0] === 'new' ? r.status === 'draft' && !r.started : c[0] === 'draft' ? r.status === 'draft' && r.started : r.status === c[0]; });
      return '<div class="kcol"><h4>' + esc(c[1]) + '<span>' + list.length + '</span></h4>' + list.map(function (r) {
        return '<a class="kcard' + (r.mine ? ' mine' : '') + '" href="#s/' + r.semel + '"><b>' + esc(r.name) + '</b><small>' + esc(r.sups.join(', ')) +
          (r.started ? ' · <span class="kn">' + fmtN(r.approvedN != null ? r.approvedN : r.total) + '</span> תלמידים' : '') + (r.small ? ' · <span class="tag small">' + r.small + ' כיתות קטנות</span>' : '') + '</small></a>';
      }).join('') + '</div>';
    }).join('');
  }
  var KSHORT = { draft: 'בהכנה', sup: 'מפקח.ת פדגוגי.ת', mateh: 'מטה', budget: 'תקציבים', sapiens: 'ספיאנס', done: 'הוזן' };
  try { S.mode = localStorage.getItem('tichnun_mode') || 'table'; } catch (e) { S.mode = 'table'; }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); return Promise.resolve();
  }

  /* ===== כרטיס בית הספר ===== */
  function schoolRoute(semel, sec) {
    if (S.sc && S.sc.school.semel === semel && S.loadedAt && Date.now() - S.loadedAt < 60000 && sec !== '' ) return drawSchool(sec);
    APP.innerHTML = '<div class="loading">טוען את בית הספר…</div>';
    api('school', { semel: semel }).then(function (r) {
      if (!r.ok) { APP.innerHTML = '<div class="bad">' + esc(errText(r.error)) + '</div><p><a href="#d">לכל בתי הספר</a></p>'; return; }
      S.sc = r; S.d = JSON.parse(JSON.stringify(r.data)); S.loadedAt = Date.now();
      prefill();
      drawSchool(sec);
    }).catch(function () {});
  }
  /* "כרגע בשכבה" מנתוני הבסיס, רק לשדה ריק ורק כשאפשר לערוך */
  function prefill() {
    var b = S.sc.base; if (!b || !S.sc.can.edit) return;
    GRADES.forEach(function (g) {
      var x = S.d.grades[g], v = b[BASE_G[g]];
      if (x.cur === '' && v !== '' && v != null) { x.cur = Number(v); x._pre = 1; }
    });
  }
  function secState(k) {
    var d = S.d, s = S.sc;
    if (k === 'info') return d.tags.growing && !d.tags.openYear ? 'part' : 'full';
    if (k === 'grades') {
      var f = 0; GRADES.forEach(function (g) { var x = d.grades[g]; if (x.cur !== '') f++; if ((g === 'ט' ? x.fc : x.join) !== '') f++; });
      return f === 8 ? 'full' : f ? 'part' : '';
    }
    if (k === 'classes') {
      if (!d.classes.length) return '';
      var bad = d.classes.some(function (r) { return !r.grade || r.n === '' || !r.megama || (isSmallRow(r) && !r.why); });
      return bad ? 'part' : 'full';
    }
    if (k === 'tracks') return d.sped.now !== '' ? 'full' : d.tracks.length ? 'part' : '';
    if (k === 'acts') return Object.keys(d.acts).length ? 'full' : '';
    return '';
  }
  function canEdit() { return S.sc.can.edit; }
  function sendLabel() { return S.sc.can.act ? 'סיכום והחלטה' : canEdit() ? 'סיכום ושליחה' : 'סיכום התכנון'; }

  function drawSchool(sec) {
    var s = S.sc, sch = s.school;
    var showBack = S.me.all || S.me.supOf.length || S.me.principalOf.length > 1;
    var nav = '<a href="#s/' + sch.semel + '" class="' + (sec === '' ? 'on' : '') + '">' + ic('home') + 'ראשי</a>' +
      SECS.map(function (x) {
        var st = x[0] === 'send' || x[0] === 'hist' ? '' : secState(x[0]);
        var lbl = x[0] === 'send' ? sendLabel() : x[1];
        return '<a href="#s/' + sch.semel + '/' + x[0] + '" class="' + (sec === x[0] ? 'on' : '') + '">' + ic(x[2]) + esc(lbl) + (x[0] !== 'send' && x[0] !== 'hist' ? '<span class="dot ' + st + '"></span>' : '') + '</a>';
      }).join('');
    var cur = sec ? (SECS.filter(function (x) { return x[0] === sec; })[0] || [0, 'ראשי'])[1] : 'ראשי';
    APP.innerHTML = (showBack ? '<a class="back" href="#d">' + ic('back') + 'לכל בתי הספר</a>' : '') +
      '<div class="shell"><aside class="side"><div class="sname">' + esc(sch.name) + '<small>סמל ' + esc(sch.semel) + ' · ' + esc(sch.network) + '</small></div>' +
      '<details id="sideD"><summary>' + ic('menu') + esc(sch.name) + ' · ' + esc(sec === 'send' ? sendLabel() : cur) + '</summary><nav>' + nav + '</nav></details></aside>' +
      '<section id="main"></section></div>';
    $('#sideD').open = true;   /* הלשוניות תמיד גלויות, גם בטלפון (גוללים אותן לרוחב) */
    var tabOn = $('.side a.on'), tabNav = $('.side nav');
    if (tabOn && tabNav && tabNav.scrollWidth > tabNav.clientWidth) tabNav.scrollLeft += tabOn.getBoundingClientRect().left - tabNav.getBoundingClientRect().left - (tabNav.clientWidth - tabOn.offsetWidth) / 2;
    var M = $('#main');
    if (sec === '') return homeView(M);
    if (sec === 'info') return infoView(M);
    if (sec === 'grades') return gradesView(M);
    if (sec === 'classes') return classesView(M);
    if (sec === 'tracks') return tracksView(M);
    if (sec === 'acts') return actsView(M);
    if (sec === 'send') return sendView(M);
    if (sec === 'hist') return histView(M);
    location.replace('#s/' + sch.semel);
  }

  function trackHtml() {
    var s = S.sc, idx = -1;
    s.stages.forEach(function (x, i) { if (x.key === s.status) idx = i; });
    var names = { 'מטה': s.people['מטה'], 'תקציבים': s.people['תקציבים'], 'ספיאנס': s.people['ספיאנס'] };
    var whoOf = function (x) {
      if (x.key === 'draft') return s.principals.join(', ') || 'מנהל.ת';
      if (x.key === 'sup') return s.school.sups.join(', ') || 'מפקח.ת פדגוגי.ת';
      if (x.key === 'done') return '';
      return (names[x.role] || []).join(', ') || x.who;
    };
    var short = { draft: 'מילוי', sup: 'מפקח.ת', mateh: 'מטה', budget: 'תקציבים', sapiens: 'ספיאנס', done: 'הוזן' };
    return '<ol class="track">' + s.stages.map(function (x, i) {
      var cls = i < idx || s.status === 'done' ? 'done' : i === idx ? 'now' : '';
      return '<li class="' + cls + '"><i></i><b>' + esc(short[x.key]) + '</b><small>' + esc(whoOf(x)) + '</small></li>';
    }).join('') + '</ol>';
  }
  function lastReject() {
    var st = S.sc.steps.slice().reverse();
    for (var i = 0; i < st.length; i++) {
      if (st[i].act === 'נשלח למפקח.ת') return null;
      if (/נדחה|נפתח מחדש/.test(st[i].act)) return st[i];
    }
    return null;
  }

  function homeView(M) {
    var s = S.sc, sch = s.school, sum = s.summary, d = S.d;
    var tags = [];
    if (d.tags.growing) tags.push('<span class="tag grow">בית ספר בצמיחה' + (d.tags.openYear ? ' · נפתח ב' + esc(d.tags.openYear) : '') + '</span>');
    if (d.tags.boarding) tags.push('<span class="tag board">פנימייתי</span>');
    if (d.tags.rabbi) tags.push('<span class="tag rabbi">עם רב / ראש ישיבה</span>');
    if (sum.small.length) tags.push('<span class="tag small">' + (sum.small.length === 1 ? 'כיתה אחת' : sum.small.length + ' כיתות') + ' קטנות</span>');
    var diff = sum.total && sch.prev ? sum.total - sch.prev : 0;
    var h = '<div class="shead"><div><h1>' + esc(sch.name) + '</h1><div class="meta">סמל ' + esc(sch.semel) + ' · רשת ' + esc(sch.network) +
      ' · מפקח.ת פדגוגי.ת: ' + esc(sch.sups.join(', ') || '—') + (s.principals.length ? ' · מנהל.ת: ' + esc(s.principals.join(', ')) : '') + '</div></div>' +
      '<div>' + stageLabel(s.status, !!s.at) + '</div></div>' +
      (tags.length ? '<div class="tags" style="margin:8px 0">' + tags.join('') + '</div>' : '') +
      heroHtml() +
      '<div class="card trackc">' + trackHtml() + '</div>';
    /* מה עכשיו */
    var rej = lastReject();
    if (canEdit()) {
      h += '<div class="card now"><h2>' + (rej ? 'התכנון הוחזר לתיקון' : 'מה עכשיו') + '</h2>' +
        (rej ? '<div class="bad"><b>' + esc(rej.name) + ':</b> ' + esc(rej.reason) + '</div>' : '') +
        (s.missing.length ? '<p>ממלאים את חמשת החלקים לפי הסדר. כל שינוי נשמר לבד. בסוף שולחים למפקח.ת הפדגוגי.ת לאישור.</p>' : '<p>הכול מולא. נשאר לעבור על הסיכום ולשלוח למפקח.ת.</p>') +
        '<div class="btns"><a class="btn" href="#s/' + sch.semel + '/' + firstOpen() + '">' + (s.at ? 'להמשיך במילוי' : 'להתחיל') + '</a>' +
        '<a class="btn ghost" href="#s/' + sch.semel + '/send">סיכום ושליחה</a></div></div>';
    } else if (s.can.act) {
      h += '<div class="card now"><h2>ממתין לך</h2><p>התכנון ' + esc(stageText(s.status)) + '. עוברים על הסיכום, ומאשרים או מחזירים עם סיבה.</p>' +
        '<div class="btns"><a class="btn" href="#s/' + sch.semel + '/send">לסיכום ולהחלטה</a></div></div>';
    } else if (s.status === 'done') {
      h += '<div class="card now ok"><h2>התכנון אושר והוזן לספיאנס</h2><p>מספר התלמידים המאושר: <b>' + fmtN(s.approvedN) + '</b></p></div>';
    } else if (s.status !== 'draft') {
      h += '<div class="card now"><h2>בתהליך אישור</h2><p>' + esc(stageText(s.status)) + '. נשלח ב-' + esc(fmtAt(s.sentAt)) + '.</p></div>';
    } else {
      h += '<div class="card now"><h2>' + (s.at ? 'בהכנה אצל המנהל.ת' : 'המנהל.ת עדיין לא התחיל.ה למלא') + '</h2>' + (rej ? '<div class="bad"><b>הוחזר על ידי ' + esc(rej.name) + ':</b> ' + esc(rej.reason) + '</div>' : '') + '</div>';
    }
    h += '<div class="cards3">' +
      '<div class="kpi"><b>' + fmtN(sum.total || '') + '</b><span>תלמידים מתוכננים</span><small>' + (diff ? (diff > 0 ? '+' : '') + diff + ' מול ' : '') + esc(s.prevLabel) + ': ' + fmtN(sch.prev) + '</small></div>' +
      '<div class="kpi"><b>' + sum.classes + '</b><span>כיתות</span><small>' + GRADES.map(function (g) { return g + '\' ' + sum.byGrade[g].classes; }).join(' · ') + '</small></div>' +
      '<div class="kpi' + (sum.small.length ? ' alert' : '') + '"><b>' + sum.small.length + '</b><span>כיתות קטנות</span><small>' + (sum.small.length ? 'דורשות אישור מפקח.ת' : 'אין') + '</small></div>' +
      '<div class="kpi"><b>' + sum.acts + '</b><span>פעילויות נוספות</span><small>' + (s.approvedN != null ? 'מאושר: ' + fmtN(s.approvedN) + ' תלמידים' : 'מתוך ' + ACTS.length) + '</small></div></div>';
    h += '<div class="tiles">' + SECS.filter(function (x) { return x[0] !== 'hist'; }).map(function (x) {
      return '<a class="tile" href="#s/' + sch.semel + '/' + x[0] + '"><b>' + ic(x[2]) + esc(x[0] === 'send' ? sendLabel() : x[1]) + '</b><span>' + esc(tileText(x[0])) + '</span></a>';
    }).join('') + '</div>';
    if (s.steps.length) h += '<details class="fold"><summary>היסטוריה (' + s.steps.length + ')</summary><div>' + histList() + '</div></details>';
    M.innerHTML = h;
  }
  function stageText(st) {
    return { sup: 'ממתין לאישור המפקח.ת הפדגוגי.ת', mateh: 'ממתין לאישור מטה', budget: 'ממתין לאישור תקציבים', sapiens: 'ממתין להזנה לספיאנס' }[st] || '';
  }
  function firstOpen() { if (!S.sc.at) return 'info'; var o =['info', 'grades', 'classes', 'tracks', 'acts'].filter(function (k) { return secState(k) !== 'full'; }); return o[0] || 'send'; }
  function tileText(k) {
    var d = S.d, sum = S.sc.summary;
    if (k === 'info') { var t = []; if (d.tags.growing) t.push('בצמיחה'); if (d.tags.boarding) t.push('פנימייתי'); if (d.tags.rabbi) t.push('עם רב'); return t.length ? t.join(' · ') : 'בית ספר בצמיחה, פנימייתי, עם רב'; }
    if (k === 'grades') return secState('grades') === 'full' ? 'תחזית: ' + fmtN(sum.fcTotal) + ' תלמידים' : 'כמה יש היום וכמה יצטרפו';
    if (k === 'classes') return d.classes.length ? d.classes.length + ' כיתות · ' + fmtN(sum.total) + ' תלמידים' : 'כיתה, מגמה ומספר תלמידים';
    if (k === 'tracks') return d.tracks.length ? d.tracks.length + ' מסלולים ייחודיים' : 'מסלולים 59/63/64 וחינוך מיוחד';
    if (k === 'acts') return Object.keys(d.acts).length ? Object.keys(d.acts).length + ' פעילויות נבחרו' : 'תגבורים, רכזים, שיווק ועוד';
    if (k === 'send') return S.sc.can.act ? 'אישור או החזרה עם סיבה' : canEdit() ? (S.sc.missing.length ? 'חסרים ' + S.sc.missing.length + ' פרטים' : 'מוכן לשליחה') : 'כל התכנון בעמוד אחד';
    return '';
  }

  /* ===== שמירה ===== */
  var saveT = null, saving = null, dirty = false;
  function changed() {
    if (!canEdit()) return;
    dirty = true; setSaveState('לא נשמר עדיין');
    clearTimeout(saveT); saveT = setTimeout(flush, 1200);
  }
  function setSaveState(t) { var el = $('#saveState'); if (el) el.textContent = t; }
  function flush() {
    clearTimeout(saveT);
    if (!dirty || !S.sc || !canEdit()) return saving || Promise.resolve();
    dirty = false; setSaveState('שומר…');
    var semel = S.sc.school.semel, data = JSON.parse(JSON.stringify(S.d));
    saving = (saving || Promise.resolve()).then(function () { return api('save', { semel: semel, data: data }); }).then(function (r) {
      saving = null;
      if (!r.ok) { dirty = true; setSaveState('לא נשמר'); toast(errText(r.error)); if (r.error === 'locked') S.loadedAt = 0; return; }
      S.sc.summary = r.summary; S.sc.missing = r.missing; S.sc.at = r.at;
      setSaveState('נשמר ' + fmtAt(r.at).split(' ')[1]);
      refreshNav();
    }).catch(function () { saving = null; });
    return saving;
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { flush(); e.preventDefault(); e.returnValue = ''; } });
  function refreshNav() {
    $$('.side nav a').forEach(function (a) {
      var k = a.getAttribute('href').split('/')[2], dot = $('.dot', a);
      if (k && dot) dot.className = 'dot ' + secState(k);
    });
  }
  function pageHead(title, sub) {
    return '<div class="pagehead"><h1>' + esc(title) + '</h1>' + (canEdit() ? '<span class="saveState" id="saveState">' + (S.sc.at ? 'נשמר' : '') + '</span>' : '<span class="saveState">' + (S.sc.status === 'draft' ? 'לקריאה בלבד' : 'נשלח · לקריאה בלבד') + '</span>') + '</div>' +
      (sub ? '<p class="lead">' + sub + '</p>' : '');
  }
  function nextBtns(next) {
    var sch = S.sc.school.semel;
    if (!canEdit()) return '<div class="btns"><a class="btn ghost" href="#s/' + sch + '/' + next + '">להמשך</a></div>';
    return '<div class="btns"><a class="btn" href="#s/' + sch + '/' + next + '">שמירה והמשך</a></div>';
  }
  function dis() { return canEdit() ? '' : ' disabled'; }
  /* סף כיתה קטנה (סעיף 3.3): מתחת ל-15, ובט' מתחת ל-10. הערכים מגיעים מהשרת */
  function minFor(g) { return g === 'ט' ? (S.sc.small9 || 10) : S.sc.small; }
  function isSmallRow(r) { return r.n !== '' && Number(r.n) < minFor(r.grade); }
  function smallTxt() { var a = S.sc.small, b = S.sc.small9 || 10; return a === b ? 'מתחת ל-' + a : 'מתחת ל-' + a + ' (בט\' מתחת ל-' + b + ')'; }
  /* זכאות לפעילויות נוספות (hours.js): מספר התלמידים = התחזית, כמו בחינוך המיוחד */
  function hoursCtx() { var t = S.d.tags; return { n: spedCalc().fc, boarding: t.boarding, rabbi: t.rabbi, growing: t.growing, openYear: t.openYear, year: S.me.year }; }
  function entHtml(k) {
    var e = H.check(k, S.d.acts[k], hoursCtx()), on = S.d.acts[k];
    if (e.need) return '<div class="ent">כדי לחשב את הזכאות חסר: ' + esc(e.need) + '</div>';
    var h = '<div class="ent">' + (e.val == null ? esc(e.why) : 'זכאות לפי מסמך ההיערכות: <b>' + esc(e.text) + '</b> · ' + esc(e.why)) + (e.note ? ' · ' + esc(e.note) : '') + '</div>';
    if (on && e.over) h += '<div class="bad">המבוקש (' + esc(H.fmt(e.req, e.unit)) + ') מעל הזכאות (' + esc(e.text) + '). חריגה עוברת לדיון בוועדת התכנון, וכותבים לה נימוק בפירוט.</div>';
    return h;
  }
  function pctTxt(v) { return v === '' || v == null ? '—' : '<span dir="ltr">' + Math.round(v * 100) + '%</span>'; }
  /* סך התחזית שהמנהל.ת מילא.ה בשכבות */
  function fcLive() { var all = 0; GRADES.forEach(function (k) { var y = S.d.grades[k]; all += k === 'ט' ? Number(y.fc || 0) : Number(y.cur || 0) + Number(y.join || 0); }); return all; }
  /* חינוך מיוחד: עד 25% מסך התחזית לשנה הבאה (לפי הנוסחה אם יש נוכחות נובמבר), פחות מי שיש היום בט'–יא'. אותו חישוב כמו sped_ בשרת */
  function spedCalc() {
    var mt = S.sc.metrics || {}, fc = mt.novHas ? mt.novTotal : fcLive(), cap = Math.floor(fc * 0.25), now = S.d.sped.now;
    return { fc: fc, fromNov: !!mt.novHas, cap: cap, now: now, room: now === '' ? '' : cap - Number(now) };
  }
  /* מדדי בית הספר ותחזית לפי הנוסחה — לקריאה בלבד, מתוך קובץ המדדים */
  function metricsCard() {
    var mt = S.sc.metrics, me = S.me;
    if (!mt) return '';
    var h = '<div class="card"><h2>מדדי בית הספר</h2>';
    if (!mt.has) return h + '<p class="muted">אין לבית הספר נתוני צמיחה והתמדה ב' + esc(mt.src) + '. התחזית לפי הנוסחה תהיה נוכחות נובמבר בלבד.</p></div>';
    var yrs = mt.years.map(function (y, i) { return esc(y) + ': ' + fmtN(mt.n[i]); }).reverse().join(' · ');
    h += '<dl class="kv"><dt>מספר לומדים</dt><dd>' + yrs + '</dd><dt>ממוצע 3 שנים</dt><dd>' + fmtN(mt.avg3) + '</dd>' +
      '<dt>מדד צמיחה</dt><dd>' + pctTxt(mt.growth) + '</dd>' +
      '<dt>מדד התמדה</dt><dd>' + pctTxt(mt.pers) + ' <span class="muted">(שנה קודמת ' + pctTxt(mt.persPrev) + ', שנה נוכחית ' + pctTxt(mt.persCur) + ')</span></dd></dl>' +
      '<p class="hint">מתוך ' + esc(mt.src) + '.</p>';
    h += '<div class="' + (mt.up ? 'good' : 'warn') + '"><b>התחזית לפי הנוסחה: ' + (mt.up ? 'נוכחות נובמבר + 10%' : 'נוכחות נובמבר') + '</b><br>' +
      (mt.up ? 'מדד הצמיחה 15% ומעלה.' : 'מדד הצמיחה מתחת ל-15%.') + '</div>';
    if (mt.novHas) {
      h += '<div class="sumline"><span>' + esc(mt.novSrc) + ': <b>' + fmtN(mt.nov) + '</b></span><span>תחזית ' + esc(me.year) + ' לפי הנוסחה: <b>' + fmtN(mt.novTotal) + '</b></span></div>';
    } else {
      h += '<p class="muted">אין לבית הספר נתון של נוכחות נובמבר, ולכן אין תחזית לפי הנוסחה.</p>';
    }
    return h + '</div>';
  }
  /* הנתון הבולט בפתיחת בית ספר: התחזית לפי הנוסחה (מיטל, 7.12.26) */
  function heroHtml() {
    var mt = S.sc.metrics, me = S.me;
    if (!mt) return '';
    if (!mt.novHas) return '<div class="card hero none"><span>תחזית ' + esc(me.year) + ' לפי הנוסחה</span><b>—</b><small>אין לבית הספר נתון של נוכחות נובמבר</small></div>';
    return '<div class="card hero"><span>תחזית ' + esc(me.year) + ' לפי הנוסחה</span><b>' + fmtN(mt.novTotal) + '</b><small>' + esc(mt.novSrc) + ': ' + fmtN(mt.nov) +
      (mt.has ? ' · מדד צמיחה ' + pctTxt(mt.growth) + ' <span style="white-space:nowrap">' + (mt.up ? '← נובמבר + 10%' : '← נובמבר כמו שהוא') + '</span>' : '') + '</small></div>';
  }
  function spedHtml() {
    var c = spedCalc(), me = S.me;
    if (c.now === '') return '<p class="muted">כותבים כמה תלמידי חינוך מיוחד יש היום, והחישוב יופיע כאן.</p>';
    if (!c.fc) return '<p class="muted">קודם ממלאים את התחזית בשכבות, ואז יופיע כמה אפשר לקלוט.</p>';
    return '<div class="sumline"><span>תחזית ל' + esc(me.year) + (c.fromNov ? ' (לפי הנוסחה)' : '') + ': <b>' + fmtN(c.fc) + '</b></span><span>25% מהתחזית: <b>' + fmtN(c.cap) + '</b></span><span>יש היום: <b>' + fmtN(c.now) + '</b></span></div>' +
      (c.room >= 0 ? '<div class="good">אפשר לקלוט עוד <b>' + fmtN(c.room) + '</b> תלמידי חינוך מיוחד.</div>'
        : '<div class="bad">חריגה של <b>' + fmtN(-c.room) + '</b> תלמידים מעל 25%. דורש אישור ועדה ונימוק.</div>');
  }
  function nIn(id, v, extra) { return '<input class="num" inputmode="numeric" id="' + id + '" value="' + esc(v === '' || v == null ? '' : v) + '"' + dis() + (extra || '') + '>'; }

  /* ===== פרטים וסימונים ===== */
  function infoView(M) {
    var d = S.d, sch = S.sc.school;
    M.innerHTML = pageHead('פרטים וסימונים', 'הסימונים מופיעים בכרטיס בית הספר ובלוח של כל בתי הספר.') +
      '<div class="card"><dl class="kv"><dt>בית הספר</dt><dd>' + esc(sch.name) + '</dd><dt>סמל מוסד</dt><dd class="ltr" style="text-align:right">' + esc(sch.semel) + '</dd>' +
      '<dt>רשת</dt><dd>' + esc(sch.network) + '</dd><dt>מפקח.ת פדגוגי.ת</dt><dd>' + esc(sch.sups.join(', ') || '—') + '</dd>' +
      '<dt>' + esc(S.sc.prevLabel) + '</dt><dd>' + fmtN(sch.prev) + ' תלמידים</dd></dl></div>' +
      '<div class="card"><h2>סימונים</h2>' +
      '<label class="check"><input type="checkbox" id="tGrow"' + (d.tags.growing ? ' checked' : '') + dis() + '><span><b>בית ספר בצמיחה</b><small>בית ספר חדש, עד 5 שנים מהפתיחה</small></span></label>' +
      '<div id="growMore" style="padding:0 12px 10px"' + (d.tags.growing ? '' : ' hidden') + '><label class="f"><span>שנת הפתיחה</span><input type="text" id="tYear" placeholder="למשל: תשפ&quot;ג" value="' + esc(d.tags.openYear) + '"' + dis() + '></label></div>' +
      '<label class="check"><input type="checkbox" id="tBoard"' + (d.tags.boarding ? ' checked' : '') + dis() + '><span><b>בית ספר פנימייתי</b><small>עם פנימייה</small></span></label>' +
      '<label class="check"><input type="checkbox" id="tRabbi"' + (d.tags.rabbi ? ' checked' : '') + dis() + '><span><b>בית ספר עם רב / ראש ישיבה</b><small>אוכלוסיית תלמידים דתית או חרדית</small></span></label>' +
      '</div><div class="card"><h2>אישורים</h2>' +
      '<label class="check"><input type="checkbox" id="apProf"' + (d.appr.prof ? ' checked' : '') + dis() + '><span><b>התקבל אישור מפקח.ת מקצועי.ת</b><small>תקינות הסדנא</small></span></label>' +
      '<label class="check"><input type="checkbox" id="apNet"' + (d.appr.net ? ' checked' : '') + dis() + '><span><b>התקבל אישור הרשת</b><small>לפי מנהל.ת האזור והאחראי.ת</small></span></label>' +
      '</div><div class="card"><label class="f"><span>הערות כלליות לתכנון</span><textarea id="note"' + dis() + '>' + esc(d.note) + '</textarea></label></div>' + nextBtns('grades');
    $('#tGrow').onchange = function () { d.tags.growing = this.checked; $('#growMore').hidden = !this.checked; changed(); };
    $('#tYear').oninput = function () { d.tags.openYear = this.value; changed(); };
    $('#tBoard').onchange = function () { d.tags.boarding = this.checked; changed(); };
    $('#tRabbi').onchange = function () { d.tags.rabbi = this.checked; changed(); };
    $('#apProf').onchange = function () { d.appr.prof = this.checked; changed(); };
    $('#apNet').onchange = function () { d.appr.net = this.checked; changed(); };
    $('#note').oninput = function () { d.note = this.value; changed(); };
  }

  /* ===== שכבות ותחזית ===== */
  function gradesView(M) {
    var d = S.d, me = S.me, b = S.sc.base;
    var row = function (g) {
      var x = d.grades[g], pre = x._pre && b ? '<span class="src">מתוך ' + esc(b.src || 'נתוני הבסיס') + '</span>' : '';
      if (g === 'ט') return '<div class="gradeRow" data-g="ט"><div class="g">ט\'<small>שכבה חדשה</small></div>' +
        '<label class="f"><span>תלמידי ט\' שנקלטו השנה (' + esc(me.prevYear) + ')</span>' + nIn('cur_ט', x.cur) + pre + '</label>' +
        '<label class="f"><span>תחזית ט\' ל' + esc(me.year) + '</span>' + nIn('fc_ט', x.fc) + '<small>לפי מי שנקלט השנה</small></label>' +
        '<div class="tot">תחזית לשכבה<br><b id="tot_ט">' + fmtN(x.fc) + '</b></div></div>';
      return '<div class="gradeRow" data-g="' + g + '"><div class="g">' + g + '\'<small>עולים מ-' + PREV_G[g] + '\'</small></div>' +
        '<label class="f"><span>כרגע בשכבת ' + PREV_G[g] + '\'</span>' + nIn('cur_' + g, x.cur) + pre + '</label>' +
        '<label class="f"><span>צפויים להצטרף</span>' + nIn('join_' + g, x.join) + '</label>' +
        '<div class="tot">תחזית לשכבת ' + g + '\'<br><b id="tot_' + g + '">' + fmtN(x.cur === '' && x.join === '' ? '' : Number(x.cur || 0) + Number(x.join || 0)) + '</b></div></div>';
    };
    M.innerHTML = pageHead('שכבות ותחזית', 'לכל שכבה ב' + esc(me.year) + ': כמה תלמידים יש היום בשכבה שמתחתיה, וכמה צפויים להצטרף. בשכבת ט\' כותבים תחזית לפי תלמידי ט\' שנקלטו השנה.') +
      metricsCard() +
      '<div class="card">' + GRADES.map(row).join('') + '</div>' +
      '<div class="card tight"><div class="sumline">סה"כ תחזית ל' + esc(me.year) + ': <b id="fcAll">' + fmtN(S.sc.summary.fcTotal || '') + '</b> · ' + esc(S.sc.prevLabel) + ': <b>' + fmtN(S.sc.school.prev) + '</b></div></div>' +
      nextBtns('classes');
    $$('.gradeRow input').forEach(function (inp) {
      inp.oninput = function () {
        var p = inp.id.split('_'), g = p[1], x = d.grades[g];
        x[p[0]] = num(inp.value.replace(/\D/g, '')); delete x._pre;
        var t = g === 'ט' ? x.fc : (x.cur === '' && x.join === '' ? '' : Number(x.cur || 0) + Number(x.join || 0));
        $('#tot_' + g).textContent = fmtN(t);
        $('#fcAll').textContent = fmtN(fcLive());
        changed();
      };
    });
    /* ערך שהגיע מנתוני הבסיס נשמר כשעוברים הלאה */
    if (canEdit() && GRADES.some(function (g) { return d.grades[g]._pre; })) changed();
  }

  /* ===== כיתות ומגמות ===== */
  function classesView(M) {
    var d = S.d, sch = S.sc.school;
    var megs = sch.megamot || [];
    function rowHtml(r, i) {
      var isSmall = isSmallRow(r);
      return '<tr class="' + (isSmall ? 'small' : '') + '" data-i="' + i + '">' +
        '<td data-l="שכבה"><select data-k="grade"' + dis() + '><option value="">שכבה</option>' + GRADES.map(function (g) { return '<option' + (r.grade === g ? ' selected' : '') + ' value="' + g + '">' + g + '\'</option>'; }).join('') + '</select></td>' +
        '<td data-l="מספר כיתה"><input class="num" data-k="num" value="' + esc(r.num) + '" placeholder="1"' + dis() + '></td>' +
        '<td data-l="מגמה"><input list="megList" data-k="megama" value="' + esc(r.megama) + '" placeholder="בוחרים או כותבים"' + dis() + '>' +
        (isSmall ? '<div class="why"><span>כיתה מתחת ל-' + minFor(r.grade) + ' תלמידים: דורשת אישור מפקח.ת. מה הנימוק?</span><textarea data-k="why" rows="2"' + dis() + '>' + esc(r.why) + '</textarea></div>' : '') + '</td>' +
        '<td data-l="תלמידים"><input class="num" inputmode="numeric" data-k="n" value="' + esc(r.n) + '"' + dis() + '></td>' +
        '<td>' + (canEdit() ? '<button type="button" class="rm" data-rm="' + i + '" aria-label="מחיקת שורה">' + ic('x') + '</button>' : '') + '</td></tr>';
    }
    function draw() {
      $('#clsBody').innerHTML = d.classes.length ? d.classes.map(rowHtml).join('') : '<tr><td colspan="5" class="muted">עדיין אין כיתות. מוסיפים שורה לכל כיתה.</td></tr>';
      sums();
    }
    function sums() {
      var by = {}, tot = 0, sm = 0;
      GRADES.forEach(function (g) { by[g] = { c: 0, n: 0 }; });
      d.classes.forEach(function (r) { var n = Number(r.n || 0); tot += n; if (r.grade) { by[r.grade].c++; by[r.grade].n += n; } if (isSmallRow(r)) sm++; });
      var warn = [];
      var h = GRADES.map(function (g) {
        var x = d.grades[g], fc = g === 'ט' ? x.fc : (x.cur === '' && x.join === '' ? '' : Number(x.cur || 0) + Number(x.join || 0));
        if (fc !== '' && by[g].c && fc !== by[g].n) warn.push('שכבת ' + g + '\': בתחזית ' + fc + ', בכיתות ' + by[g].n);
        return '<span>' + g + '\': <b>' + by[g].c + '</b> כיתות, <b>' + by[g].n + '</b> תלמידים</span>';
      }).join('') + '<span>סה"כ: <b>' + tot + '</b> תלמידים ב-<b>' + d.classes.length + '</b> כיתות</span>' + (sm ? '<span class="tag small">' + sm + ' כיתות קטנות</span>' : '');
      $('#clsSum').innerHTML = h;
      $('#clsWarn').innerHTML = warn.length ? '<div class="warn">המספרים בכיתות לא תואמים את התחזית בשכבות:<ul>' + warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '';
    }
    M.innerHTML = pageHead('כיתות ומגמות', 'שורה לכל כיתה מתוכננת. כיתה ' + smallTxt() + ' תלמידים נצבעת, צריך לכתוב לה נימוק, והיא עוברת לאישור המפקח.ת הפדגוגי.ת.') +
      '<datalist id="megList">' + megs.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist>' +
      '<div class="tablewrap"><table class="grid cls"><thead><tr><th>שכבה</th><th>מס\' כיתה</th><th>מגמה</th><th class="n">תלמידים</th><th></th></tr></thead><tbody id="clsBody"></tbody></table></div>' +
      (canEdit() ? '<div class="btns" style="margin-top:10px"><button type="button" class="btn ghost" id="addCls">' + ic('plus') + 'הוספת כיתה</button></div>' : '') +
      '<div class="card tight" style="margin-top:14px"><div class="sumline" id="clsSum"></div><div id="clsWarn"></div></div>' + nextBtns('tracks');
    draw();
    if ($('#addCls')) $('#addCls').onclick = function () {
      var last = d.classes[d.classes.length - 1];
      d.classes.push({ grade: last ? last.grade : '', num: '', megama: '', n: '', why: '' });
      draw(); changed();
      var rows = $$('#clsBody tr'); var sel = $('select', rows[rows.length - 1]); if (sel) sel.focus();
    };
    $('#clsBody').addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm]'); if (!b) return;
      d.classes.splice(Number(b.dataset.rm), 1); draw(); changed();
    });
    $('#clsBody').addEventListener('input', function (e) {
      var el = e.target, tr = el.closest('tr'), k = el.dataset.k; if (!tr || !k) return;
      var r = d.classes[Number(tr.dataset.i)];
      if (k === 'n') {
        var was = isSmallRow(r);
        r.n = num(el.value.replace(/\D/g, ''));
        var now = isSmallRow(r);
        if (was !== now) {   /* מעבר מעל/מתחת לסף: מציירים את השורה מחדש ושומרים את המיקום */
          tr.outerHTML = rowHtml(r, Number(tr.dataset.i));
          var nt = $('#clsBody tr[data-i="' + tr.dataset.i + '"] input[data-k="n"]'); if (nt) { nt.focus(); nt.setSelectionRange(nt.value.length, nt.value.length); }
        }
      } else r[k] = el.value;
      sums(); changed();
    });
    $('#clsBody').addEventListener('change', function (e) {
      if (e.target.tagName !== 'SELECT') return;
      var tr = e.target.closest('tr'), i = Number(tr.dataset.i), r = d.classes[i], was = isSmallRow(r);
      r.grade = e.target.value;
      if (was !== isSmallRow(r)) tr.outerHTML = rowHtml(r, i);   /* הסף תלוי בשכבה */
      sums(); changed();
    });
  }

  /* ===== מסלולים וחינוך מיוחד ===== */
  function tracksView(M) {
    var d = S.d;
    function draw() {
      $('#trBody').innerHTML = d.tracks.length ? d.tracks.map(function (r, i) {
        return '<tr data-i="' + i + '"><td data-l="מסלול"><select data-k="track"' + dis() + '><option value="">מסלול</option>' + TRACKS.map(function (t) { return '<option value="' + t[0] + '"' + (r.track === t[0] ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select></td>' +
          '<td data-l="שכבה"><select data-k="grade"' + dis() + '><option value="">שכבה</option>' + GRADES.map(function (g) { return '<option' + (r.grade === g ? ' selected' : '') + ' value="' + g + '">' + g + '\'</option>'; }).join('') + '</select></td>' +
          '<td data-l="תלמידים"><input class="num" inputmode="numeric" data-k="n" value="' + esc(r.n) + '"' + dis() + '></td>' +
          '<td data-l="הערה"><input data-k="note" value="' + esc(r.note) + '"' + dis() + '></td>' +
          '<td>' + (canEdit() ? '<button type="button" class="rm" data-rm="' + i + '" aria-label="מחיקה">' + ic('x') + '</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="muted">אין מסלולים ייחודיים.</td></tr>';
    }
    M.innerHTML = pageHead('מסלולים וחינוך מיוחד', '') +
      '<div class="card"><h2>מסלולים ייחודיים (59, 63, 64)</h2><p class="hint">63 (צל"ש): עד 10% מתלמידי בית הספר, כיתה עד 20 תלמידים. 59 (כיתת המשך): בהמלצת מפקח.ת מקצועי.ת, 85% מהכיתה בוגרי בית הספר. 64 (אופק תעסוקתי): באישור רפרנט.ית התכנית.</p>' +
      '<div class="tablewrap"><table class="grid cls"><thead><tr><th>מסלול</th><th>שכבה</th><th class="n">תלמידים</th><th>הערה</th><th></th></tr></thead><tbody id="trBody"></tbody></table></div>' +
      (canEdit() ? '<div class="btns" style="margin-top:10px"><button type="button" class="btn ghost" id="addTr">' + ic('plus') + 'הוספת מסלול</button></div>' : '') + '</div>' +
      '<div class="card"><h2>חינוך מיוחד</h2><p class="hint">עד 25% מסך התחזית לשנה הבאה. סופרים את ט\'–יא\' בלבד, בלי שכבת יב\'. חריגה דורשת אישור ועדה.</p>' +
      '<label class="f"><span>תלמידי חינוך מיוחד היום בט\'–יא\'</span>' + nIn('spNow', d.sped.now) + '</label>' +
      '<div id="spCalc">' + spedHtml() + '</div>' +
      '<div id="spWhy"' + (spedCalc().room < 0 ? '' : ' hidden') + '><label class="f"><span>נימוק לחריגה</span><textarea id="spWhyT"' + dis() + '>' + esc(d.sped.why) + '</textarea></label></div></div>' + nextBtns('acts');
    draw();
    if ($('#addTr')) $('#addTr').onclick = function () { d.tracks.push({ track: '', grade: '', n: '', note: '' }); draw(); changed(); };
    $('#trBody').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (!b) return; d.tracks.splice(Number(b.dataset.rm), 1); draw(); changed(); });
    var upd = function (e) { var el = e.target, tr = el.closest('tr'), k = el.dataset.k; if (!tr || !k) return; d.tracks[Number(tr.dataset.i)][k] = k === 'n' ? num(el.value.replace(/\D/g, '')) : el.value; changed(); };
    $('#trBody').addEventListener('input', upd); $('#trBody').addEventListener('change', upd);
    $('#spNow').oninput = function () { d.sped.now = num(this.value.replace(/\D/g, '')); $('#spCalc').innerHTML = spedHtml(); $('#spWhy').hidden = !(spedCalc().room < 0); changed(); };
    $('#spWhyT').oninput = function () { d.sped.why = this.value; changed(); };
  }

  /* ===== פעילויות נוספות ===== */
  function actsView(M) {
    var d = S.d, t = d.tags;
    var hint = { '110': t.growing, '113': t.boarding, '114': t.rabbi };
    var ctx = hoursCtx();
    M.innerHTML = pageHead('פעילויות נוספות', 'מסמנים את הפעילויות המבוקשות, ולכל אחת כותבים פירוט והיקף (נספח ג\'). ליד כל פעילות מופיעה הזכאות לפי מסמך ההיערכות, לפי תחזית של ' + fmtN(ctx.n) + ' תלמידים' + (spedCalc().fromNov ? ' (לפי הנוסחה)' : '') + '.') +
      ACTS.map(function (a) {
        var on = d.acts[a[0]], k = a[0];
        /* שדות לחישוב: 116 = כמה כיתות מעורבות, 117 = כמה עסקים + מספרה/משנה */
        var extra = k === '116' ? '<label class="f"><span>כיתות מעורבות (בנים ובנות באותה כיתה)</span>' + '<input class="num" inputmode="numeric" data-k="units" value="' + esc(on && on.units != null ? on.units : '') + '"' + dis() + '></label>'
          : k === '117' ? '<label class="f"><span>מספר העסקים הבית ספריים</span><input class="num" inputmode="numeric" data-k="units" value="' + esc(on && on.units != null ? on.units : '') + '"' + dis() + '></label>' +
            '<label class="check"><input type="checkbox" data-k="barber"' + (on && on.barber ? ' checked' : '') + dis() + '><span><b>מספרה קהילתית / משנה</b><small>תוספת 15 ש"ש</small></span></label>' : '';
        return '<div class="act' + (on ? ' on' : '') + '" data-a="' + k + '"><label class="check"><input type="checkbox" class="actOn"' + (on ? ' checked' : '') + dis() + '><span><b>' + esc(a[1]) + ' <span class="muted">(' + k + ')</span></b><small>' + esc(a[2]) + (hint[k] && !on ? ' · סימנתם שבית הספר ' + (k === '110' ? 'בצמיחה' : k === '113' ? 'פנימייתי' : 'עם רב') : '') + '</small></span></label>' +
          '<div class="entBox">' + entHtml(k) + '</div>' +
          '<div class="more"' + (on ? '' : ' hidden') + '>' + extra + '<label class="f"><span>פירוט הבקשה</span><textarea data-k="detail"' + dis() + '>' + esc(on ? on.detail : '') + '</textarea><small>הצורך, מה עושים, על ידי מי</small></label>' +
          '<label class="f"><span>היקף מבוקש</span><input data-k="amount" value="' + esc(on ? on.amount : '') + '" placeholder="למשל: 6 ש&quot;ש או 100,000 ש&quot;ח"' + dis() + '></label></div></div>';
      }).join('') + nextBtns('send');
    $$('.act').forEach(function (box) {
      var k = box.dataset.a, ent = $('.entBox', box);
      $('input.actOn', box).onchange = function () {
        if (this.checked) d.acts[k] = d.acts[k] || { on: true, detail: '', amount: '' }; else delete d.acts[k];
        box.classList.toggle('on', this.checked); $('.more', box).hidden = !this.checked; ent.innerHTML = entHtml(k); changed();
      };
      $$('[data-k]', box).forEach(function (el) {
        var f = function () {
          if (!d.acts[k]) return;
          var key = el.dataset.k;
          d.acts[k][key] = key === 'barber' ? el.checked : key === 'units' ? num(el.value.replace(/\D/g, '')) : el.value;
          ent.innerHTML = entHtml(k); changed();
        };
        if (el.type === 'checkbox') el.onchange = f; else el.oninput = f;
      });
    });
  }

  /* ===== סיכום לקריאה ===== */
  function reviewHtml(decide) {
    var d = S.d, s = S.sc, sum = s.summary, me = S.me;
    var h = '<div class="review">';
    var tg = [];
    if (d.tags.growing) tg.push('בצמיחה' + (d.tags.openYear ? ' (נפתח ב' + d.tags.openYear + ')' : ''));
    if (d.tags.boarding) tg.push('פנימייתי'); if (d.tags.rabbi) tg.push('עם רב / ראש ישיבה');
    h += '<div class="card"><h2>תלמידים וכיתות</h2><dl class="kv"><dt>תלמידים מתוכננים</dt><dd>' + fmtN(sum.total) + '</dd><dt>' + esc(s.prevLabel) + '</dt><dd>' + fmtN(s.school.prev) + '</dd>' +
      '<dt>כיתות</dt><dd>' + sum.classes + '</dd><dt>סימונים</dt><dd>' + esc(tg.join(' · ') || 'אין') + '</dd>' +
      '<dt>אישור מפקח.ת מקצועי.ת</dt><dd>' + (d.appr.prof ? 'התקבל' : '<span class="muted">לא סומן</span>') + '</dd>' +
      '<dt>אישור הרשת</dt><dd>' + (d.appr.net ? 'התקבל' : '<span class="muted">לא סומן</span>') + '</dd>' +
      (s.metrics && s.metrics.has ? '<dt>מדד צמיחה</dt><dd>' + pctTxt(s.metrics.growth) + ' · ממוצע 3 שנים ' + fmtN(s.metrics.avg3) + ' · התמדה ' + pctTxt(s.metrics.pers) + '</dd>' : '') +
      (s.metrics && s.metrics.novHas ? '<dt>תחזית לפי הנוסחה</dt><dd>' + fmtN(s.metrics.novTotal) + ' (' + (s.metrics.up ? 'נוכחות נובמבר + 10%' : 'נוכחות נובמבר') + ')</dd>' : '') + (d.note ? '<dt>הערות</dt><dd>' + esc(d.note) + '</dd>' : '') + '</dl>' +
      '<h3>תחזית לפי שכבות</h3><div class="tablewrap"><table class="grid"><thead><tr><th>שכבה</th><th class="n">כרגע בשכבה שמתחת</th><th class="n">צפויים להצטרף</th><th class="n">תחזית ' + esc(me.year) + '</th><th class="n">בכיתות</th></tr></thead><tbody>' +
      GRADES.map(function (g) {
        var x = d.grades[g], b = sum.byGrade[g];
        return '<tr><td>' + g + '\'</td><td class="n">' + fmtN(x.cur) + (g === 'ט' ? ' <small class="muted">(ט\' שנקלטו השנה)</small>' : '') + '</td><td class="n">' + (g === 'ט' ? '—' : fmtN(x.join)) + '</td><td class="n"><b>' + fmtN(b.fc) + '</b></td><td class="n">' + b.n + ' (' + b.classes + ' כיתות)</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<h3>כיתות ומגמות</h3><div class="tablewrap"><table class="grid"><thead><tr>' + (decide === 'sup' ? '<th>אישור</th>' : '') + '<th>כיתה</th><th>מגמה</th><th class="n">תלמידים</th></tr></thead><tbody>' +
      d.classes.map(function (r, i) {
        var isSmall = isSmallRow(r);
        return '<tr' + (isSmall ? ' style="background:var(--brickBg)"' : '') + '>' + (decide === 'sup' ? '<td>' + (isSmall ? '<label class="check" style="margin:0;padding:4px 8px"><input type="checkbox" class="smallOk" value="' + i + '"><span>מאשר.ת</span></label>' : '') + '</td>' : '') +
          '<td>' + esc(r.grade) + '\'' + esc(r.num) + '</td><td>' + esc(r.megama) + (isSmall ? '<div><span class="tag small">מתחת ל-' + minFor(r.grade) + '</span> ' + esc(r.why) + '</div>' : '') + '</td><td class="n">' + fmtN(r.n) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    h += '<div class="card"><h2>מסלולים וחינוך מיוחד</h2>' +
      (d.tracks.length ? '<ul>' + d.tracks.map(function (r) { var t = TRACKS.filter(function (x) { return x[0] === r.track; })[0]; return '<li>' + esc(t ? t[1] : 'מסלול') + (r.grade ? ' · ' + r.grade + '\'' : '') + ' · ' + fmtN(r.n) + ' תלמידים' + (r.note ? ' · ' + esc(r.note) : '') + '</li>'; }).join('') + '</ul>' : '<p class="muted">אין מסלולים ייחודיים.</p>') +
      (d.sped.now === '' && d.sped.pct !== '' ? '<p>חינוך מיוחד: <b>' + d.sped.pct + '%</b>' + (d.sped.over ? ' · <span class="tag small">חריגה</span> ' + esc(d.sped.why) : '') + '</p>'
        : '<div><b>חינוך מיוחד</b>' + spedHtml() + (spedCalc().room < 0 && d.sped.why ? '<p>נימוק: ' + esc(d.sped.why) + '</p>' : '') + '</div>') + '</div>';
    var acts = ACTS.filter(function (a) { return d.acts[a[0]]; });
    h += '<div class="card"><h2>פעילויות נוספות</h2>' + (acts.length ? acts.map(function (a) {
      var x = d.acts[a[0]], e = H.check(a[0], x, hoursCtx());
      return '<div style="margin-bottom:10px"><b>' + esc(a[1]) + ' (' + a[0] + ')</b>' + (x.amount ? ' · מבוקש: ' + esc(x.amount) : '') +
        (e.text ? ' · זכאות: ' + esc(e.text) : '') + (e.over ? ' <span class="tag small">מעל הזכאות</span>' : '') +
        (x.units !== '' && x.units != null ? '<div class="muted">' + (a[0] === '116' ? 'כיתות מעורבות: ' : 'עסקים: ') + fmtN(x.units) + (x.barber ? ' · מספרה קהילתית / משנה' : '') + '</div>' : '') + (x.detail ? '<div class="muted" style="white-space:pre-wrap">' + esc(x.detail) + '</div>' : '') + '</div>';
    }).join('') : '<p class="muted">לא נבחרו פעילויות.</p>') + '</div>';
    return h + '</div>';
  }

  /* ===== סיכום ושליחה / החלטה ===== */
  function sendView(M) {
    var s = S.sc, sch = s.school;
    if (canEdit()) {
      var miss = s.missing;
      M.innerHTML = pageHead('סיכום ושליחה', 'עוברים על התכנון. אחרי השליחה הוא ננעל ועובר למפקח.ת הפדגוגי.ת.') +
        (miss.length ? '<div class="bad"><b>לפני השליחה חסר:</b><ul>' + miss.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>' : '<div class="good">הכול מולא. אפשר לשלוח.</div>') +
        reviewHtml('') +
        '<div class="card"><label class="f"><span>הערה למפקח.ת (רשות)</span><textarea id="sNote"></textarea></label>' +
        '<div class="btns"><button type="button" class="btn" id="sendBtn"' + (miss.length ? ' disabled' : '') + '>' + ic('send') + 'שליחה למפקח.ת לאישור</button></div></div>';
      $('#sendBtn').onclick = function () {
        if (!confirm('לשלוח את התכנון למפקח.ת הפדגוגי.ת? אחרי השליחה אי אפשר לערוך, אלא אם הוא מוחזר.')) return;
        var btn = this; btn.disabled = true;
        flush().then(function () { return api('submit', { semel: sch.semel, data: S.d, note: $('#sNote').value }); }).then(function (r) {
          btn.disabled = false;
          if (!r.ok) { toast(r.error === 'missing' ? 'חסר: ' + r.missing.join(', ') : errText(r.error)); return; }
          toast('התכנון נשלח למפקח.ת'); S.loadedAt = 0; location.hash = '#s/' + sch.semel;
        });
      };
      return;
    }
    if (!s.can.act) { M.innerHTML = pageHead('סיכום התכנון', stageText(s.status) || (s.status === 'done' ? 'התכנון אושר והוזן לספיאנס.' : '')) + reviewHtml(''); return; }
    var st = s.status, isSup = st === 'sup', nStage = st === 'mateh' || st === 'budget', isSap = st === 'sapiens';
    var cur = s.approvedN != null ? s.approvedN : s.summary.total;
    M.innerHTML = pageHead('סיכום והחלטה', stageText(st) + '. מאשרים, או מחזירים למנהל.ת עם סיבה.') +
      reviewHtml(isSup ? 'sup' : '') +
      '<div class="card now"><h2>' + (isSap ? 'הזנה לספיאנס' : 'ההחלטה שלך') + '</h2>' +
      (isSup && s.summary.small.length ? '<div class="warn">יש ' + (s.summary.small.length === 1 ? 'כיתה אחת' : s.summary.small.length + ' כיתות') + ' קטנות (' + smallTxt() + ' תלמידים). מסמנים "מאשר.ת" ליד כל אחת בטבלת הכיתות למעלה.</div>' : '') +
      (nStage ? '<label class="f"><span>מספר התלמידים המאושר</span>' + '<input class="num" inputmode="numeric" id="dN" value="' + esc(cur) + '"><small>המנהל.ת ביקש.ה ' + fmtN(s.summary.total) + '. משנים רק אם מאשרים מספר אחר.</small></label>' : '') +
      (isSap ? '<p>מספר התלמידים המאושר: <b>' + fmtN(cur) + '</b></p>' : '') +
      '<label class="f"><span>' + (isSap ? 'הערה (רשות)' : 'הערה / סיבה') + '</span><textarea id="dR" placeholder="' + (isSap ? '' : 'בדחייה חובה לכתוב סיבה') + '"></textarea></label>' +
      '<div class="btns"><button type="button" class="btn ok" id="dOk">' + (isSap ? 'הוזן לספיאנס' : 'אישור והעברה ל' + nextWho(st)) + '</button>' +
      '<button type="button" class="btn no" id="dNo">החזרה למנהל.ת</button></div></div>';
    var go = function (ok) {
      var reason = $('#dR').value.trim();
      if (!ok && !reason) { toast(ERR.noreason); $('#dR').focus(); return; }
      var body = { semel: sch.semel, ok: ok, reason: reason, stage: st };
      if (isSup) body.smallOk = $$('.smallOk').filter(function (c) { return c.checked; }).map(function (c) { return Number(c.value); });
      if (nStage && $('#dN')) body.approvedN = $('#dN').value;
      if (!confirm(ok ? 'לאשר ולהעביר את התכנון הלאה?' : 'להחזיר את התכנון למנהל.ת?')) return;
      $('#dOk').disabled = $('#dNo').disabled = true;
      api('decide', body).then(function (r) {
        $('#dOk').disabled = $('#dNo').disabled = false;
        if (!r.ok) { toast(errText(r.error)); if (r.error === 'changed') { S.loadedAt = 0; route(); } return; }
        toast(ok ? 'אושר' : 'הוחזר למנהל.ת'); S.loadedAt = 0; S.board = null; location.hash = '#s/' + sch.semel;
      });
    };
    $('#dOk').onclick = function () { go(true); };
    $('#dNo').onclick = function () { go(false); };
  }
  function nextWho(st) {
    var p = S.sc.people;
    if (st === 'sup') return (p['מטה'] || ['מטה'])[0];
    if (st === 'mateh') return (p['תקציבים'] || ['תקציבים'])[0];
    if (st === 'budget') return 'ספיאנס';
    return '';
  }

  /* ===== היסטוריה ===== */
  function histList() {
    var st = S.sc.steps;
    if (!st.length) return '<p class="muted">עדיין אין פעולות.</p>';
    return '<ul class="hist">' + st.slice().reverse().map(function (x) {
      var rej = /נדחה|נפתח מחדש/.test(x.act);
      return '<li class="' + (rej ? 'rej' : '') + '"><span class="when">' + esc(fmtAt(x.at)) + '</span><span class="what"><b>' + esc(x.act) + '</b> · ' + esc(x.name) +
        (x.n !== '' && !rej && x.stage !== 'draft' ? ' · ' + fmtN(x.n) + ' תלמידים' : '') + (x.reason ? '<span class="why">' + esc(x.reason) + '</span>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  function histView(M) { M.innerHTML = pageHead('היסטוריה', 'מי שלח, מי אישר ומי החזיר, מתי ולמה.') + '<div class="card">' + histList() + '</div>'; }

  route();
})();
