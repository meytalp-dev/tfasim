/* מערכת התכנון — הדף (24.11.26). השרת: רויטל\tichnun-gas\Code.js. כל הנתונים נשלפים אחרי כניסה; אין כאן שום נתון אישי.
   ניתוב לפי hash:
   #                 מנהל.ת עם בית ספר אחד → כרטיס בית הספר · כל השאר → הלוח של כל בתי הספר
   #s/<סמל>          כרטיס בית הספר: מצב, סיכום, מה עכשיו, כרטיסייה לכל חלק, היסטוריה
   #s/<סמל>/<חלק>    info פרטי בית ספר · grades מדדים ושכבות · classes כיתות ומגמות (כולל אופק תעסוקתי) · acts פעילויות נוספות
                     sal כל הסלים וחינוך מיוחד · roles בעלי תפקידים · signs אישורים · send סיכום ושליחה / המלצה / החלטה / חתימת רשת · hist היסטוריה
   השרשרת (21.12.26): מנהל.ת ← אישורים במקביל (מקצועי, טיפולי, אופק, עולים, סלים) ← רשת ← מפקח.ת פדגוגי.ת (ממליץ.ה) ← רכזת הוועדה ← ועדת תכנון (מחליטה) ← רכזת הוועדה ← אושר סופית
   הערכים השמורים של המפקח.ת הפדגוגי.ת נשארו "מאשר.ת" / "מאושר" (חוזה עם השרת), ובדף הם מוצגים כ"ממליץ.ה" (recLbl) */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbxYqljlX5_DF2hAGMPLGk4B3AJDn-nwwN92vbOkN09Xtto3mAnph-ERRO1pWV59z9l8/exec';
  var KEY = 'tichnun_demo_session';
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
    frozen: 'התכנון נעול לעדכון עד שהמפקח.ת הפדגוגי.ת מאשר.ת את תוכנית ההבראה.',
    empty: 'עדיין לא נשמר תכנון.', badmail: 'כתובת המייל לא תקינה.',
    notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת המיילים של היום. מנסים שוב מחר.',
    expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.',
    norec: 'כותבים את המלצת המפקח.ת הפדגוגי.ת.', nosign: 'כותבים את שם החותם.ת בשם הרשת.', nores: 'בוחרים את החלטת הוועדה.',
    signsopen: 'עדיין חסרים אישורים.', missing: 'חסרים פרטים.',
    eligopen: 'מסמנים זכאות לתקצוב לכל רכז.ת שהתבקש.ה.',
    megopen: 'בוחרים המלצה או החלטה לכל בקשה לפתיחת מגמה.', megnote: 'בבקשה לפתיחת מגמה שלא מומלצת או לא מאושרת כותבים הערה.',
    megno: 'סימנת "לא מאשר.ת" על פתיחת המגמה, ולכן התכנון חוזר למנהל.ת לעדכון.',
    actsopen: 'מסמנים המלצה ליד כל פעילות נוספת.', actnote: 'ליד פעילות שלא מומלצת כותבים הערה.', nosig: 'חותמים בתיבת החתימה.',
    secopen: 'עדיין חסרה המלצה באחת הלשוניות.', secno: 'סימנת "לא ממליץ.ה" באחת הלשוניות. אפשר להחזיר למנהל.ת, או להעביר לוועדה עם "לא ממליץ.ה".', secnote: 'ב"ממליץ.ה עם הערה" וב"לא ממליץ.ה" כותבים הערה.',
    bad: 'הבקשה לא תקינה.'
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
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="1"/><path d="M7 14h10v7H7z"/>',
    download: '<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.6c1.9 1 3 2.9 3 5.4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    basket: '<path d="M3 10h18l-2 10H5z"/><path d="M8 10l4-6 4 6"/><path d="M9 14v3M15 14v3"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  /* ===== קבועים של הטופס ===== */
  var GRADES = ['ט', 'י', 'יא', 'יב'];

  var ACTS = [
    ['102', 'תגבורים לימודיים מערכתיים', 'פיצול כיתות, מרכזי למידה ותגבורים ייחודיים, עם יעדים מדידים.'],
    ['101', 'קליטה ושילוב עולים', 'שעות לעברית כשפה שנייה ולהשלמת פערים.'],
    ['110', 'בית ספר קטן / צומח', 'השלמת משרות בעלי תפקידים. בית ספר קטן = עד 100 תלמידים.'],
    ['113', 'העשרה לבית ספר עם פנימייה', 'תכניות חינוכיות וחברתיות לשעות אחר הצהריים.'],
    ['114', 'תוספת רב / ראש ישיבה', 'לימודי יהדות בבית ספר שאוכלוסייתו דתית או חרדית.'],
    ['116', 'חינוך גופני לכיתה מפוצלת', 'ש"ש אחת לכל כיתה מעורבת של בנים ובנות.'],
    ['106', 'סל תפעולי', 'תקציב לפי מספר התלמידים, בלי מסלולים 59/63/64/69.'],
    ['119', 'רכז.ת חברתי.ת', 'עד 150 תלמידים: 4 ש"ש. מעל 150: 5 ש"ש.'],
    ['118', 'רכז.ת פדגוגי.ת', 'לבתי ספר ברפורמת החינוך היוצר.'],
    ['120', 'קידום תלמידים בסוף יום הלימודים', 'תוכנית אחרי 15:00, עד 3 שעות לקבוצה ביום. לשעות הוראה בלבד, לא לחוגים ולא להסעות.'],
    ['tik', 'רכז.ת תקשוב', '1 ש"ש לכל בית ספר.'],
    ['117', 'עסק בית ספרי', 'הקמה או הפעלה של עסק בית ספרי. כולל טופס הגשת המועמדות.']
  ];
  /* הסל התפעולי בלשונית הסלים, לא בפעילויות (מיטל, 21.12.26) */
  var ACT_LIST = ACTS.filter(function (a) { return a[0] !== '106'; });
  /* "רכז.ת תקשוב" בלי מספר סעיף: המפתח הפנימי לא מוצג */
  function actTitle(k) { var a = ACTS.filter(function (y) { return y[0] === k; })[0]; return (a ? a[1] : k) + (k === 'tik' || k === '106' ? '' : ' (' + k + ')'); }
  var H = window.TichnunHours;
  var SECS = [
    ['info', 'פרטי בית ספר', 'info'],
    ['grades', 'מדדים ותכנון המשרד', 'layers'],
    ['classes', 'כיתות ומגמות', 'grid'],
    ['acts', 'פעילויות נוספות', 'plus'],
    ['sal', 'סלים וחינוך מיוחד', 'basket'],
    ['roles', 'בעלי תפקידים', 'people'],
    ['signs', 'אישורים', 'check'],
    ['send', 'סיכום ושליחה', 'send'],
    ['hist', 'היסטוריה', 'clock']
  ];
  /* בעלי תפקידים: רק למנהל.ת, לפיקוח הפדגוגי ולמטה (השרת קובע) */
  function mySecs() { return SECS.filter(function (x) { return x[0] !== 'roles' || S.sc.rolesView; }); }
  /* מי מאשר.ת מה (מיטל, 21.12.26). אותם סוגים כמו KINDS בשרת */
  var KIND = {
    prof: { by: 'המפקח.ת המקצועי.ת' },
    newmeg: { by: 'המפקח.ת המקצועי.ת', what: 'פתיחת מגמה', go: 'המלצה על פתיחת מגמה', role: 'מפקח מקצועי' },
    ther: { by: 'המפקח.ת הטיפולי.ת', what: 'חינוך מיוחד', go: 'אישור החינוך המיוחד', role: 'מפקח טיפולי' },
    ofek: { by: 'רפרנט אופק תעסוקתי', what: 'כיתות אופק תעסוקתי', go: 'אישור כיתות האופק', role: 'רפרנט אופק' },
    olim: { by: 'מאשרת שעות העולים', what: 'שעות עולים (101)', go: 'אישור שעות העולים', role: 'ספיאנס' },
    sal: { by: 'מאשר הסלים', what: 'כל הסלים', go: 'אישור כל הסלים', role: 'מאשר סלים' }
  };
  function signLbl(x) { return x.kind === 'prof' ? 'הצהרה · ' + x.megama : x.kind === 'newmeg' ? 'המלצה על פתיחת מגמה · ' + x.megama : 'אישור ' + KIND[x.kind].what; }
  var REC_LBL = { 'מאשר.ת': 'ממליץ.ה', 'מאשר.ת עם הערה': 'ממליץ.ה עם הערה', 'לא מאשר.ת': 'לא ממליץ.ה', 'מאושר': 'ממליץ.ה', 'לא מאושר': 'לא ממליץ.ה' };
  function recLbl(v) { return REC_LBL[v] || v; }
  var KSHORT = { draft: 'בהכנה', pro: 'אישורים מקצועיים', sup: 'מפקח.ת פדגוגי.ת', net: 'רשת', mateh: 'רכזת הוועדה', vaada: 'ועדת תכנון', fin: 'סיום אצל רכזת הוועדה', done: 'אושר סופית' };
  var OLIM = [
    ['newEth', 'עולה חדש.ה מאתיופיה / בני המנשה (עלה.תה אחרי 1.1.2022)'],
    ['oldEth', 'עולה ותיק.ה מאתיופיה / בני המנשה (1.1.2012–31.12.2022)'],
    ['newOther', 'עולה חדש.ה משאר המדינות (עלה.תה אחרי 1.1.2023)'],
    ['oldOther', 'עולה ותיק.ה משאר המדינות (1.1.2020–31.12.2022)'],
    ['back', 'תושב.ת חוזר.ת (שב.ה מ-1.1.2022, אחרי 4 שנים לפחות מחוץ למערכת)']
  ];
  var T113 = ['תרבות ופנאי: חוגים, סדנאות חיצוניות, ערבי שיא ואירועי חגים', 'פעילות העשרה וחינוך: הרצאות, תכניות מנהיגות וציוד לימודי משלים',
    'טיולים ופעילות חוץ: סיורים, ימי גיבוש ומחנות', 'מרחב פנימייתי וחזות: רכש ציוד מתכלה וחידוש מרחבי הלמידה והפנאי במגורים',
    'רווחת החניך: קופה קטנה לצרכים פרטניים ופרויקטים של קבוצות המדריכים'];
  var MODELS = ['ספק משנה', 'מספרה קהילתית', 'עסק חינוכי (תכנית שותפים)', 'אחר'];
  var VAADA_RES = ['מאושר', 'מאושר בתנאים', 'לא מאושר'];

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
  /* מצב בדיקה: "מבט" — נכנסים בתור כל תפקיד בשרשרת, ורואים בדיוק מה הוא רואה */
  var VIEWS = null, VROLE = { 'מנהל': 'מנהלים', 'מפקח מקצועי': 'מפקחים מקצועיים', 'מפקח טיפולי': 'מפקחות טיפוליות', 'מפקח': 'מפקחים פדגוגיים', 'רשת': 'רשתות',
    'רפרנט אופק': 'רפרנט אופק תעסוקתי', 'ספיאנס': 'דורית · עולים', 'מאשר סלים': 'מאשר הסלים',
    'מטה': 'רכזת הוועדה', 'ועדה': 'ועדת תכנון תקציבים ונוער', 'צפייה': 'צפייה' };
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
        var keep = location.hash;
        S.token = g.token; S.me = g.me; S.board = null; S.sc = null; S.d = null; S.filter = 'all'; S.loadedAt = 0;
        /* נשארים באותו בית ספר, כדי לראות אותו בעיניים של התפקיד החדש */
        if (/^#s\/\d+/.test(keep)) { location.hash = keep.split('/').slice(0, 2).join('/'); route(); } else if (location.hash && location.hash !== '#') location.hash = ''; else route();
      });
    };
  }

  /* ===== ניתוב ===== */
  function route() {
    /* מייל הדגמה (9.12.26): ?as=<שורה> פותח את המערכת ישר במבט של מי שקיבל.ה את המייל. רק במצב בדיקה (השרת מסרב אחרת) */
    var asM = /[?&]as=(\d+)/.exec(location.search);
    if (asM) {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (err) {}
      return api('guest', { as: asM[1] }).then(function (g) {
        if (g.ok) {
          try { localStorage.setItem(KEY, JSON.stringify({ token: g.token, exp: g.exp, me: g.me })); } catch (err) {}
          S.token = g.token; S.me = g.me; S.board = null; S.sc = null; S.d = null; S.loadedAt = 0;
        }
        route();
      });
    }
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
    var onlyPrincipal = S.me && !S.me.all && !S.me.supOf.length && !(S.me.netOf || []).length && S.me.principalOf.length === 1;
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
  var TAGC = { 'בצמיחה': 'grow', 'בית ספר קטן': 'tiny', 'פנימייתי': 'board', 'תוספת רב': 'rabbi', 'עם רב': 'rabbi', 'צמוד מפעל': 'mifal', 'צמוד בסיס': 'basis', '?': 'q' };
  function tagChips(t) {
    if (!t) return '';
    return '<span class="tags">' + String(t).split(/,\s*/).map(function (x) {
      if (x === 'עם רב') x = 'תוספת רב';
      return '<span class="tag ' + (TAGC[x] || '') + '"' + (x === '?' ? ' title="סימן שאלה"' : '') + '>' + esc(x) + '</span>';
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
  function vaadaTag(v) {
    if (!v) return '—';
    return '<span class="tag ' + (v === 'לא מאושר' ? 'small' : v === 'מאושר' ? 'grow' : 'rabbi') + '">' + esc(v) + '</span>';
  }
  function drawBoard() {
    var B = S.board, rows = B.rows, Y = B.me.year, PY = B.me.prevYear;
    var real = rows.filter(function (r) { return !r.demo; });
    var cnt = { all: rows.length, mine: rows.filter(function (r) { return r.demo && r.mine; }).length, new: 0 };
    B.stages.forEach(function (s) { cnt[s.key] = 0; });
    var sent = 0, done = 0, approved = 0, prev = 0, smallTot = 0, fcTot = 0, novTot = 0;
    rows.forEach(function (r) {
      if (r.demo) return;   /* בית הספר לדוגמה לא נספר */
      if (r.mine) cnt.mine++;
      if (r.status === 'draft' && !r.started) cnt.new++; else cnt[r.status]++;
      if (r.status !== 'draft') sent++;
      if (r.status === 'done') { done++; approved += r.approvedN || 0; }
      prev += Number(r.prev || 0); smallTot += r.small; fcTot += r.fc || 0; novTot += r.nov || 0;
    });
    var chips = [['all', 'הכול'], ['mine', 'ממתין לי'], ['new', 'טרם התחילו']].concat(B.stages.map(function (s) { return [s.key, KSHORT[s.key] || s.label]; }));
    var h = '<div class="pagehead"><h1>כל בתי הספר</h1><span class="muted">תכנון ' + esc(Y) + '</span>' +
      '<button type="button" class="btn ghost" id="xls" style="margin-inline-start:auto">' + ic('download') + 'הורדה לאקסל</button></div>' +
      '<div class="kpis">' +
      '<div class="kpi' + (cnt.mine ? ' alert' : '') + '"><b>' + cnt.mine + '</b><span>ממתינים לי</span><small>' + (cnt.mine ? 'לחיצה על "ממתין לי" מסננת' : 'אין כרגע תכנון בתור שלך') + '</small></div>' +
      '<div class="kpi"><b>' + sent + ' / ' + real.length + '</b><span>הגישו תכנון</span><small>' + cnt.new + ' טרם התחילו</small></div>' +
      '<div class="kpi"><b>' + done + '</b><span>אושרו סופית</span><small>' + (real.length - done) + ' עדיין בדרך</small></div>' +
      '<div class="kpi"><b>' + fmtN(approved) + '</b><span>תלמידים בתכנון ' + esc(Y) + ' הסופי</span><small>תכנון המשרד: ' + fmtN(fcTot) + '</small></div>' +
      '</div>' +
      '<div class="chips" id="chips">' + chips.map(function (c) {
        if (c[0] !== 'all' && c[0] !== 'mine' && !cnt[c[0]]) return '';
        return '<button type="button" class="chip' + (S.filter === c[0] ? ' on' : '') + '" data-f="' + c[0] + '">' + esc(c[1]) + '<b>' + (cnt[c[0]] || 0) + '</b></button>';
      }).join('') + '</div>' +
      '<div class="tools"><input type="text" id="q" placeholder="חיפוש בית ספר, רשת או מפקח.ת" value="' + esc(S.q) + '">' +
      '<div class="vtoggle" id="vt"><button type="button" data-m="table"' + (S.mode !== 'kanban' && S.mode !== 'sum' ?' class="on"' : '') + '>טבלה</button><button type="button" data-m="kanban"' + (S.mode === 'kanban' ? ' class="on"' : '') + '>לוח שלבים</button><button type="button" data-m="sum"' + (S.mode === 'sum' ? ' class="on"' : '') + '>סיכום התכנון</button></div></div>' +
      '<div class="kanban" id="kb"' + (S.mode === 'kanban' ? '' : ' hidden') + '></div>' +
      '<div class="tablewrap" id="tw"' + (S.mode !== 'kanban' && S.mode !== 'sum' ? '' : ' hidden') + '><table class="grid board"><thead><tr><th>בית ספר</th><th>רשת</th><th>מפקח.ת פדגוגי.ת</th><th>שלב</th>' +
      '<th class="n">תכנון ' + esc(PY) + '<br><small>תכנון ראשוני</small></th><th class="n">נוכחות נובמבר<br><small>' + esc(PY) + '</small></th><th class="n">תכנון ' + esc(Y) + '<br><small>המשרד, לפי הנוסחה</small></th>' +
      '<th class="n">מדד<br>צמיחה</th><th class="n">מדד<br>התמדה</th>' +
      '<th>ועדת תכנון</th><th class="n">תכנון ' + esc(Y) + '<br><small>מאושר סופי</small></th><th class="n">כיתות קטנות</th><th>סימונים</th></tr></thead><tbody id="tb"></tbody>' +
      '<tfoot><tr><td>סה"כ</td><td></td><td></td><td></td><td class="n">' + fmtN(prev) + '</td><td class="n">' + fmtN(novTot) + '</td><td class="n">' + fmtN(fcTot) + '</td><td></td><td></td><td></td><td class="n">' + fmtN(approved) + '</td><td class="n">' + smallTot + '</td><td></td></tr></tfoot></table></div>' +
      /* סיכום התכנון אחרי ועדת התכנון (דורית, 22.12.26): שורה לכל בית ספר, לחיצה פותחת את סיכום התכנון המלא */
      '<div class="tablewrap" id="sw"' + (S.mode === 'sum' ? '' : ' hidden') + '><table class="grid board sumt"><thead><tr><th>מחוז</th><th>בית ספר</th><th class="n">סמל</th><th>כיתות לפי שכבה</th>' +
      '<th class="n">תלמידים<br><small>מאושר, ' + esc(Y) + '</small></th><th>מגמות</th><th>פעילויות נוספות</th></tr></thead><tbody id="sb"></tbody><tfoot id="sf"></tfoot></table>' +
      '<p class="muted sumnote">הפירוט מופיע אחרי שהתכנון עבר את ועדת התכנון. לחיצה על בית ספר פותחת את כל פירוט התכנון.</p></div>';
    var notSent = real.filter(function (r) { return r.status === 'draft'; });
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
    $('#xls').onclick = function () { if (S.mode === 'sum') exportSum(); else exportXls(); };
    if ($('#copyMissing')) $('#copyMissing').onclick = function () {
      var t = notSent.map(function (r) { return r.name + ' — ' + r.sups.join(', '); }).join('\n');
      copyText(t).then(function () { toast('הרשימה הועתקה (' + notSent.length + ')'); });
    };
  }
  function filtered() {
    var B = S.board, q = S.q.trim();
    var rows = B.rows.filter(function (r) {
      if (S.filter === 'mine' && !r.mine) return false;
      if (S.filter === 'new' && !(r.status === 'draft' && !r.started)) return false;
      if (S.filter === 'draft' && !(r.status === 'draft' && r.started)) return false;
      if (['all', 'mine', 'new', 'draft'].indexOf(S.filter) < 0 && r.status !== S.filter) return false;
      if (q && (r.name + ' ' + r.network + ' ' + r.sups.join(' ') + ' ' + (r.district || '') + ' ' + r.semel).indexOf(q) < 0) return false;
      return true;
    });
    rows.sort(function (a, b) { return (b.demo - a.demo) || (b.mine - a.mine) || a.name.localeCompare(b.name, 'he'); });
    return rows;
  }
  function drawRows() {
    var B = S.board, Y = B.me.year, PY = B.me.prevYear, rows = filtered();
    $('#tb').innerHTML = rows.length ? rows.map(function (r) {
      return '<tr class="go" data-s="' + r.semel + '">' +
        '<td class="first">' + (r.mine ? '<span class="mine-dot" title="ממתין לי"></span>' : '') + '<a class="sch" href="#s/' + r.semel + '">' + esc(r.name) + '</a>' + (r.demo ? ' <span class="tag q">לדוגמה · לא נספר</span>' : '') + (r.mark ? ' ' + markTag(r.mark) : '') + '</td>' +
        '<td data-l="רשת">' + esc(r.network) + '</td><td data-l="מפקח.ת">' + esc(r.sups.join(', ')) + '</td>' +
        '<td>' + stageLabel(r.status, r.started) + '</td>' +
        '<td class="n" data-l="תכנון ראשוני ' + esc(PY) + '">' + fmtN(r.prev) + '</td>' +
        '<td class="n" data-l="נוכחות נובמבר ' + esc(PY) + '">' + (r.nov == null ? '—' : fmtN(r.nov)) + '</td>' +
        '<td class="n" data-l="תכנון ' + esc(Y) + ' לפי הנוסחה">' + (r.fc == null ? '—' : fmtN(r.fc)) + '</td>' +
        '<td class="n" data-l="מדד צמיחה">' + (r.isNew ? '<span class="hebn">חדש</span>' : pctTxt(growIdx(r.growth))) + '</td><td class="n" data-l="מדד התמדה">' + pctTxt(r.pers) + '</td>' +
        '<td data-l="ועדת תכנון"' + (r.vaada ? '' : ' class="nil"') + '>' + vaadaTag(r.vaada) + '</td>' +
        '<td class="n' + (r.approvedN == null ? ' nil' : '') + '" data-l="תכנון ' + esc(Y) + ' סופי">' + (r.status === 'done' && r.approvedN != null ? '<b>' + fmtN(r.approvedN) + '</b>' : r.approvedN != null && r.vaada ? fmtN(r.approvedN) : '—') + '</td>' +
        '<td class="n' + (r.small ? '' : ' nil') + '" data-l="כיתות קטנות">' + (r.small ? '<span class="tag small">' + r.small + '</span>' : '—') + '</td>' +
        '<td>' + tagChips(r.tags) + '</td></tr>';
    }).join('') : '<tr><td colspan="13" class="muted">אין בתי ספר בסינון הזה.</td></tr>';
    $$('#tb tr.go').forEach(function (tr) { tr.onclick = function (e) { if (!e.target.closest('a')) location.hash = '#s/' + tr.dataset.s; }; });
    /* לוח שלבים: עמודה לכל שלב, אותם בתי ספר ואותו סינון כמו בטבלה */
    var cols = [['new', 'טרם התחיל']].concat(B.stages.map(function (s) { return [s.key, KSHORT[s.key]]; }));
    $('#kb').innerHTML = cols.map(function (c) {
      var list = rows.filter(function (r) { return c[0] === 'new' ? r.status === 'draft' && !r.started : c[0] === 'draft' ? r.status === 'draft' && r.started : r.status === c[0]; });
      return '<div class="kcol"><h4>' + esc(c[1]) + '<span>' + list.length + '</span></h4>' + list.map(function (r) {
        return '<a class="kcard' + (r.mine ? ' mine' : '') + '" href="#s/' + r.semel + '"><b>' + esc(r.name) + '</b>' + markTag(r.mark) + '<small>' + esc(r.sups.join(', ')) +
          (r.started ? ' · <span class="kn">' + fmtN(r.approvedN != null ? r.approvedN : r.total) + '</span> תלמידים' : '') + (r.small ? ' · <span class="tag small">' + r.small + ' כיתות קטנות</span>' : '') + '</small></a>';
      }).join('') + '</div>';
    }).join('');
    drawSum(rows);
  }
  /* ===== סיכום התכנון אחרי ועדת התכנון (דורית, 22.12.26) =====
     מחוז, שם וסמל, כיתות, תלמידים, מגמות ופעילויות נוספות. מי שעוד לא עבר את הוועדה מסומן, בלי פירוט */
  var GL = { 'ט': "ט'", 'י': "י'", 'יא': 'יא\'', 'יב': 'יב\'' };
  function sumPassed(r) { return !!r.plan && (r.status === 'fin' || r.status === 'done'); }
  function sumRows(rows) {
    return rows.slice().sort(function (a, b) { return (b.demo - a.demo) || String(a.district).localeCompare(String(b.district), 'he') || a.name.localeCompare(b.name, 'he'); });
  }
  function sumState(r) {
    if (r.status === 'done') return '<span class="tag grow">אושר סופית</span>';
    if (r.status === 'fin') return '<span class="tag rabbi">הוועדה החליטה · בסיום אצל רכזת הוועדה</span>';
    return '<span class="tag q">טרם עבר את הוועדה</span> <span class="muted">' + stageLabel(r.status, r.started) + '</span>';
  }
  function drawSum(rows) {
    if (!$('#sb')) return;
    var B = S.board, list = sumRows(rows), cls = 0, stu = 0, ofek = 0, passed = 0;
    $('#sb').innerHTML = list.length ? list.map(function (r) {
      var p = sumPassed(r) ? r.plan : null;
      if (p && !r.demo) { passed++; cls += p.cls; stu += r.approvedN != null ? r.approvedN : p.total; ofek += p.ofek[1]; }
      var head = '<td data-l="מחוז">' + esc(r.district || '—') + '</td>' +
        '<td class="first"><a class="sch" href="#s/' + r.semel + '/send">' + esc(r.name) + '</a>' + (r.demo ? ' <span class="tag q">לדוגמה · לא נספר</span>' : '') + '<div class="sumst">' + sumState(r) + '</div></td>' +
        '<td class="n" data-l="סמל">' + esc(r.semel) + '</td>';
      if (!p) return '<tr class="go nopass" data-s="' + r.semel + '">' + head + '<td class="nil">—</td><td class="n nil">—</td><td class="nil">—</td><td class="nil">—</td></tr>';
      var n = r.approvedN != null ? r.approvedN : p.total;
      var gl = Object.keys(GL).filter(function (g) { return p.g[g] && p.g[g][0]; }).map(function (g) {
        return '<li><b>' + GL[g] + '</b> ' + p.g[g][0] + ' כיתות · ' + fmtN(p.g[g][1]) + ' תלמידים</li>';
      });
      gl.push('<li class="tot">סה"כ ' + p.cls + ' כיתות</li>');
      if (p.ofek[0]) gl.push('<li class="muted">אופק תעסוקתי: ' + p.ofek[0] + ' כיתות · ' + fmtN(p.ofek[1]) + ' תלמידים</li>');
      return '<tr class="go" data-s="' + r.semel + '">' + head +
        '<td data-l="כיתות לפי שכבה"><ul class="sumli">' + gl.join('') + '</ul></td>' +
        '<td class="n" data-l="תלמידים"><b>' + fmtN(n) + '</b>' + (p.ofek[1] ? '<br><small class="muted">+' + fmtN(p.ofek[1]) + ' באופק</small>' : '') + '</td>' +
        '<td data-l="מגמות"><ul class="sumli">' + (p.megs.length ? p.megs.map(function (m) { return '<li>' + esc(m[0]) + ' <span class="muted">· ' + m[1] + ' כיתות · ' + fmtN(m[2]) + '</span></li>'; }).join('') : '<li class="muted">—</li>') + '</ul></td>' +
        '<td data-l="פעילויות נוספות">' + (p.acts.length ? '<ul class="sumli">' + p.acts.map(function (k) { return '<li>' + esc(actTitle(k)) + '</li>'; }).join('') + '</ul>' : '<span class="muted">אין</span>') + '</td></tr>';
    }).join('') : '<tr><td colspan="7" class="muted">אין בתי ספר בסינון הזה.</td></tr>';
    $('#sf').innerHTML = '<tr><td>סה"כ</td><td>' + passed + ' בתי ספר עברו את הוועדה</td><td></td><td>' + fmtN(cls) + ' כיתות</td><td class="n">' + fmtN(stu) + (ofek ? '<br><small>+' + fmtN(ofek) + ' באופק</small>' : '') + '</td><td></td><td></td></tr>';
    $$('#sb tr.go').forEach(function (tr) { tr.onclick = function (e) { if (!e.target.closest('a')) location.hash = '#s/' + tr.dataset.s + '/send'; }; });
  }
  /* אותו סיכום באקסל: שורה לכל בית ספר */
  function exportSum() {
    var B = S.board, Y = B.me.year;
    var head = ['מחוז', 'סמל', 'בית ספר', 'מצב', "כיתות ט'", "תלמידים ט'", "כיתות י'", "תלמידים י'", "כיתות יא'", "תלמידים יא'", "כיתות יב'", "תלמידים יב'", 'סה"כ כיתות', 'תלמידים מאושר ' + Y, 'כיתות אופק תעסוקתי', 'תלמידי אופק תעסוקתי', 'מגמות', 'פעילויות נוספות'];
    var lines = [head].concat(sumRows(filtered()).filter(function (r) { return !r.demo; }).map(function (r) {
      var p = sumPassed(r) ? r.plan : null;
      var st = r.status === 'done' ? 'אושר סופית' : r.status === 'fin' ? 'הוועדה החליטה, בסיום' : 'טרם עבר את הוועדה';
      if (!p) return [r.district, r.semel, r.name, st];
      var a = [r.district, r.semel, r.name, st];
      Object.keys(GL).forEach(function (g) { a.push(p.g[g][0] || '', p.g[g][0] ? p.g[g][1] : ''); });
      return a.concat([p.cls, r.approvedN != null ? r.approvedN : p.total, p.ofek[0] || '', p.ofek[0] ? p.ofek[1] : '',
        p.megs.map(function (m) { return m[0] + ' (' + m[1] + ' כיתות, ' + m[2] + ' תלמידים)'; }).join('; '),
        p.acts.map(actTitle).join('; ')]);
    }));
    downloadCsv(lines, 'סיכום תכנון ' + Y.replace(/"/g, '') + ' - כל בתי הספר.csv');
  }
  function downloadCsv(lines, name) {
    var csv = lines.map(function (l) { return l.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /* הורדה לאקסל: שורה לכל בית ספר (מיטל, 9.12.26). CSV עם BOM — נפתח באקסל בעברית תקינה */
  function pctCsv(v) { return v == null || v === '' ? '' : Math.round(v * 100) + '%'; }
  function exportXls() {
    var B = S.board, Y = B.me.year, PY = B.me.prevYear;
    var head = ['סמל', 'בית ספר', 'רשת', 'מפקח.ת פדגוגי.ת', 'שלב', 'תכנון ראשוני ' + PY, 'נוכחות נובמבר ' + PY, 'מצבת תלמידים ' + PY, 'תכנון ' + Y + ' לפי הנוסחה', 'מדד צמיחה', 'מדד התמדה', 'עמידה במדדי נוהל ההכרה', 'תלמידים בכיתות (בלי אופק)', 'כיתות', 'כיתות קטנות', 'ועדת תכנון', 'הערות הוועדה', 'תכנון ' + Y + ' מאושר סופי', 'סימונים', 'עודכן'];
    var stageName = function (r) { if (r.status === 'draft' && !r.started) return 'טרם התחיל'; var s = B.stages.filter(function (x) { return x.key === r.status; })[0]; return s ? s.label : r.status; };
    var lines = [head].concat(filtered().filter(function (r) { return !r.demo; }).map(function (r) {
      return [r.semel, r.name, r.network, r.sups.join(', '), stageName(r), r.prev, r.nov, r.roster, r.fc, r.isNew ? 'חדש' : pctCsv(growIdx(r.growth)), pctCsv(r.pers), markCsv(r.mark), r.started ? r.total : '', r.started ? r.classes : '', r.small || '', r.vaada, r.vaadaNote, r.status === 'done' ? r.approvedN : '', String(r.tags || '').replace('עם רב', 'תוספת רב'), r.at];
    }));
    var csv = lines.map(function (l) { return l.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'תכנון ' + Y.replace(/"/g, '') + ' - כל בתי הספר.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  try { S.mode = localStorage.getItem('tichnun_mode') || 'table'; } catch (e) { S.mode = 'table'; }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); return Promise.resolve();
  }

  /* ===== כרטיס בית הספר ===== */
  function schoolRoute(semel, sec) {
    /* מיטל, 10.12.26 ("הטעינה בין דף לדף איטית"): מעבר בין לשוניות לא טוען מחדש מהשרת. אחרי כל פעולה loadedAt מתאפס, אז אין נתונים ישנים */
    if (S.sc && S.sc.school.semel === semel && S.loadedAt && Date.now() - S.loadedAt < 600000) return drawSchool(sec);
    APP.innerHTML = '<div class="loading">טוען את בית הספר…</div>';
    api('school', { semel: semel }).then(function (r) {
      if (!r.ok) { APP.innerHTML = '<div class="bad">' + esc(errText(r.error)) + '</div><p><a href="#d">לכל בתי הספר</a></p>'; return; }
      /* טעינה חוזרת של אותו בית ספר באמצע עדכון של הוועדה לא סוגרת את העדכון */
      S.vedit = !!(S.vedit && S.sc && S.sc.school.semel === semel && r.can.vedit);
      S.sc = r; S.d = JSON.parse(JSON.stringify(r.data)); S.loadedAt = Date.now();
      drawSchool(sec);
    }).catch(function () {});
  }
  function secState(k) {
    var d = S.d, s = S.sc;
    if (k === 'info') return d.tags.growing && !d.tags.openYear ? 'part' : 'full';
    if (k === 'grades') return 'full';   /* לקריאה בלבד: תחזית המנהל.ת בוטלה (מיטל, 21.12.26) */
    if (k === 'classes') {
      if (!d.classes.length) return '';
      var bad = d.classes.some(function (r) { return !r.grade || r.n === '' || (!(r.megamot || []).length && !r.ofek) || (isSmallRow(r) && !r.why); });
      return bad || planLeft() < 0 ? 'part' : 'full';
    }
    if (k === 'acts') return actKeys(d).length ? 'full' : '';
    if (k === 'sal') { if (d.sped.now !== '') return 'full'; var sc = salCurC(); return SAL_CH.some(function (c) { return sc[c[0]].s !== ''; }) ? 'part' : ''; }   /* רק מספר החינוך המיוחד חובה לשליחה */
    if (k === 'roles') return d.roles && d.roles.length ? 'full' : (s.rolesBase || []).length ? 'part' : '';
    if (k === 'signs') { var it = s.signs.items; if (s.status === 'draft' || !it.length) return ''; return s.signs.ready ? 'full' : 'part'; }
    return '';
  }
  function actKeys(d) { return Object.keys(d.acts).filter(function (k) { return k !== '106'; }); }
  /* עורך.ת: המנהל.ת במילוי, או הוועדה ורכזת הוועדה אחרי "עדכון התכנון" (S.vedit) */
  function canEdit() { return S.sc.can.edit || veditOn(); }
  function veditOn() { return !!(S.vedit && S.sc.can.vedit); }
  function sendLabel() { var s = S.sc; return s.can.act ? ({ net: 'סיכום וחתימה', sup: 'סיכום והמלצה', mateh: 'בדיקה והעברה', vaada: 'סיכום והחלטה', fin: 'אישור סופי' }[s.status] || 'סיכום התכנון') : s.can.edit ? 'סיכום ושליחה' : 'סיכום התכנון'; }

  function drawSchool(sec) {
    var s = S.sc, sch = s.school;
    var showBack = S.me.all || S.me.supOf.length || S.me.principalOf.length > 1 || (S.me.netOf || []).length > 1 || (S.me.therOf || []).length || (S.me.profMegs || []).length || S.me.roles.some(function (r) { return r === 'רפרנט אופק' || r === 'מאשר סלים' || r === 'מפקח מקצועי'; });
    /* הרשת רואה רק סיכום (תכנון המשרד, מדדים, שכבות וסה"כ) */
    var secs = s.netView ? [['send', 'סיכום לרשת', 'send'], ['hist', 'היסטוריה', 'clock']] : mySecs();
    if (sec === 'tracks') return location.replace('#s/' + sch.semel + '/classes');   /* קישורים ישנים למסלול 64 */
    var nav = '<a href="#s/' + sch.semel + '" class="' + (sec === '' ? 'on' : '') + '">' + ic('home') + 'ראשי</a>' +
      secs.map(function (x) {
        var st = x[0] === 'send' || x[0] === 'hist' ? '' : secState(x[0]);
        var lbl = x[0] === 'send' && !s.netView ? sendLabel() : x[1];
        return '<a href="#s/' + sch.semel + '/' + x[0] + '" class="' + (sec === x[0] ? 'on' : '') + '">' + ic(x[2]) + esc(lbl) + (x[0] !== 'send' && x[0] !== 'hist' ? '<span class="dot ' + st + '"></span>' : '') + '</a>';
      }).join('');
    var cur = sec ? (secs.filter(function (x) { return x[0] === sec; })[0] || [0, 'ראשי'])[1] : 'ראשי';
    APP.innerHTML = (showBack ? '<a class="back" href="#d">' + ic('back') + 'לכל בתי הספר</a>' : '') +
      '<div class="shell"><aside class="side"><div class="sname">' + esc(sch.name) + '<small>סמל ' + esc(sch.semel) + ' · ' + esc(sch.network) + '</small></div>' +
      '<details id="sideD"><summary>' + ic('menu') + esc(sch.name) + ' · ' + esc(sec === 'send' && !s.netView ? sendLabel() : cur) + '</summary><nav>' + nav + '</nav></details></aside>' +
      '<section id="main"></section></div>';
    $('#sideD').open = true;   /* הלשוניות תמיד גלויות, גם בטלפון (גוללים אותן לרוחב) */
    var tabOn = $('.side a.on'), tabNav = $('.side nav');
    if (tabOn && tabNav && tabNav.scrollWidth > tabNav.clientWidth) tabNav.scrollLeft += tabOn.getBoundingClientRect().left - tabNav.getBoundingClientRect().left - (tabNav.clientWidth - tabOn.offsetWidth) / 2;
    var M = $('#main');
    if (sec === '') return homeView(M);
    if (s.netView && sec !== 'send' && sec !== 'hist') return location.replace('#s/' + sch.semel + '/send');
    if (sec === 'info') return infoView(M);
    if (sec === 'grades') return gradesView(M);
    if (sec === 'classes') return classesView(M);
    if (sec === 'acts') return actsView(M);
    if (sec === 'sal') return salView(M);
    if (sec === 'roles' && s.rolesView) return rolesTab(M);
    if (sec === 'signs') return signsView(M);
    if (sec === 'send') return s.netView || (s.status === 'net' && s.can.act) ? netView(M) : sendView(M);
    if (sec === 'hist') return histView(M);
    location.replace('#s/' + sch.semel);
  }

  var SHORT = { draft: 'מילוי', pro: 'אישורים מקצועיים', sup: 'מפקח.ת פדגוגי.ת', net: 'רשת', mateh: 'רכזת הוועדה', vaada: 'ועדת תכנון', fin: 'רכזת הוועדה · סיום', done: 'אושר סופית' };
  function trackHtml() {
    var s = S.sc, idx = -1;
    s.stages.forEach(function (x, i) { if (x.key === s.status) idx = i; });
    var whoOf = function (x) {
      if (x.key === 'draft') return s.principals.join(', ') || 'מנהל.ת';
      if (x.key === 'pro') return ['מקצועי', 'טיפולי'].concat(['ofek', 'olim', 'sal'].filter(function (k) { return s.signs.items.some(function (i) { return i.kind === k; }); }).map(function (k) { return { ofek: 'אופק', olim: 'עולים', sal: 'סלים' }[k]; })).join(', ');
      if (x.key === 'sup') return s.school.sups.join(', ') || 'מפקח.ת פדגוגי.ת';
      if (x.key === 'net') return s.nets.join(', ') || 'הרשת';
      if (x.key === 'done') return (s.people['ספיאנס'] || []).concat(s.people['מטה'] || []).join(', ');
      return (s.people[x.role] || []).join(', ') || x.who;
    };
    return '<ol class="track">' + s.stages.map(function (x, i) {
      var cls = i < idx || s.status === 'done' ? 'done' : i === idx ? 'now' : '';
      return '<li class="' + cls + '"><i></i><b>' + esc(SHORT[x.key] || x.key) + '</b><small>' + esc(whoOf(x)) + '</small></li>';
    }).join('') + '</ol>';
  }
  function lastReject() {
    var st = S.sc.steps.slice().reverse();
    for (var i = 0; i < st.length; i++) {
      if (/^(נשלח|תוקן)/.test(st[i].act) || /^אושר|^נחתם|^הועבר/.test(st[i].act)) return null;
      if (/נדחה|הוחזר|לא אושר|נפתח מחדש/.test(st[i].act)) return st[i];
    }
    return null;
  }
  /* ===== החזרה פתוחה (מיטל, 10.12.26) ===== */
  /* למנהל.ת: איפה לתקן — ההערות של המפקח.ת הפדגוגי.ת לפי לשונית, עם קישור; ולאן תחזור השליחה */
  function fixListHtml() {
    var s = S.sc, rt = s.ret, sn = s.supNotes, sch = s.school.semel, items = [];
    if (!rt) return '';
    if (sn) {
      SUP_SECS.forEach(function (x) { var r = sn.sec[x[0]]; if (r && r.note) items.push('<li><a href="#s/' + sch + '/' + x[0] + '">' + esc(x[1]) + '</a>: ' + esc(r.note) + '</li>'); });
      Object.keys(sn.acts || {}).forEach(function (k) { var a = sn.acts[k]; items.push('<li><a href="#s/' + sch + '/acts">' + esc(actTitle(k)) + '</a>: לא מומלץ' + (a.note ? ' · ' + esc(a.note) : '') + '</li>'); });
      (sn.megs || []).forEach(function (g) { items.push('<li><a href="#s/' + sch + '/classes">פתיחת מגמת ' + esc(g.megama) + '</a>: ' + esc(g.res === 'לא מאשר.ת' ? 'לא אושרה' : 'לא מומלצת') + (g.note ? ' · ' + esc(g.note) : '') + '</li>'); });
    }
    /* הוועדה לא אישרה מגמה (מיטל, 23.12.26): עדכון, ואז ישר לוועדה */
    if (rt.stage === 'vaada') return '<div class="fixlist"><b>מה לעדכן:</b><ul><li><a href="#s/' + sch + '/classes">הבקשה לפתיחת מגמה</a>: מעדכנים את הבקשה או מוחקים אותה, ומעדכנים את הכיתות בהתאם.</li></ul></div>' +
      '<p class="hint">אחרי העדכון שולחים שוב מ"סיכום ושליחה". התכנון חוזר לוועדה דרך רכזת הוועדה, והאישורים שכבר ניתנו נשמרים. אם משנים משהו שכבר אושר, רק מי שאישר.ה אותו מתבקש.ת לאשר מחדש. שינוי במספר התלמידים חוזר גם לחתימת הרשת.</p>';
    return (items.length ? '<div class="fixlist"><b>מה לתקן:</b><ul>' + items.join('') + '</ul></div>' : '') +
      '<p class="hint">אחרי התיקון שולחים שוב מ"סיכום ושליחה". התכנון חוזר רק למי שהחזיר.ה' + (rt.stage !== 'pro' && rt.name ? ' (' + esc(rt.name) + ')' : '') +
      ', והאישורים שכבר ניתנו נשמרים. אם משנים משהו שכבר אושר (כיתות, חינוך מיוחד או סלים), רק מי שאישר.ה אותו מתבקש.ת לאשר מחדש. שינוי במספר התלמידים חוזר גם לחתימת הרשת.</p>';
  }
  /* למי שהחזיר.ה: שינוי ההחלטה בלי שהמנהל.ת צריך.ה לשלוח שוב */
  function reopenCard() {
    var s = S.sc, rt = s.ret;
    if (!rt || !s.can.reopen) return '';
    return '<div class="card now reopen"><h2>' + (S.me.admin ? esc(rt.name || 'המפקח.ת') + ' החזיר.ה את התכנון למנהל.ת' : 'החזרת את התכנון למנהל.ת') + '</h2>' +
      '<p>אם בינתיים התברר שאפשר לאשר (למשל אחרי שיחה עם המנהל.ת), אפשר לבטל את ההחזרה. התכנון יחזור אליך לשלב "' + esc(rt.who) + '", והמנהל.ת יקבל.ו מייל. משם מאשרים כרגיל.</p>' +
      '<label class="f"><span>הערה (חובה)</span><textarea id="roNote" rows="2" placeholder="למשל: אחרי שיחה עם המנהלת, הכיתה תאוחד"></textarea></label>' +
      '<div class="btns"><button type="button" class="btn" id="roGo">ביטול ההחזרה · התכנון חוזר אליי</button></div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#roGo');
    if (!b) return;
    var note = $('#roNote').value.trim();
    if (!note) { toast('כותבים הערה.'); $('#roNote').focus(); return; }
    if (!confirm('לבטל את ההחזרה? התכנון יחזור אליך.')) return;
    b.disabled = true;
    api('reopen', { semel: S.sc.school.semel, note: note }).then(function (r) {
      b.disabled = false;
      if (!r.ok) { toast(errText(r.error)); return; }
      toast('ההחזרה בוטלה. התכנון חזר אליך.'); S.loadedAt = 0; S.board = null; route();
    });
  });
  /* בראש כל לשונית, למנהל.ת אחרי החזרה: ההערה של המפקח.ת הפדגוגי.ת על הלשונית הזו */
  function supNoteBar() {
    var s = S.sc, sn = s && s.supNotes, k = location.hash.replace(/^#/, '').split('/')[2] || '';
    if (!sn || !canEdit() || !sn.sec[k] || !sn.sec[k].note) return '';
    return '<div class="bad supnote"><b>הערת המפקח.ת הפדגוגי.ת (' + esc(recLbl(sn.sec[k].res)) + '):</b> ' + esc(sn.sec[k].note) + '</div>';
  }
  function prinOnly() { var m = S.me || {}; return !m.all && !m.admin && !(m.supOf || []).length && (m.principalOf || []).length > 0; }
  /* מדדי נוהל ההכרה (מיטל, 21.12.26): לא עומד בצמיחה וגם בהתמדה = אדום, נעול לעדכון עד שהמפקח.ת הפדגוגי.ת מאשר.ת תוכנית הבראה. לא עומד באחד מהם = כתום, ממלא כרגיל */
  function markTag(m, long) {
    if (!m) return '';
    if (m.lvl === 'orange') return '<span class="tag orange" title="לא עומד במדד ה' + (m.g ? 'צמיחה' : 'התמדה') + '">כתום · ' + (long ? 'לא עומד במדד ה' : '') + (m.g ? 'צמיחה' : 'התמדה') + '</span>';
    return m.frozen ? '<span class="tag red" title="לא עומד במדדי נוהל ההכרה">אדום · נעול לעדכון</span>' : '<span class="tag redok">אדום' + (m.healed ? ' · תוכנית הבראה אושרה' : '') + '</span>';
  }
  function markCsv(m) { return !m ? '' : m.lvl === 'orange' ? 'כתום · ' + (m.g ? 'צמיחה' : 'התמדה') : m.frozen ? 'אדום · נעול לעדכון' : 'אדום' + (m.healed ? ' · תוכנית הבראה אושרה' : ''); }
  function healCard() {
    var s = S.sc, H = s.mark, mt = s.metrics || {};
    if (!H || H.lvl !== 'red') return '';
    if (H.frozen) return '<div class="card now frozen"><h2>התכנון נעול לעדכון</h2><p>בית הספר לא עומד במדדי נוהל ההכרה: מדד צמיחה ' + pctTxt(growIdx(mt.growth)) + ', מדד התמדה ' + pctTxt(mt.pers) + '. אפשר למלא את התכנון אחרי שהמפקח.ת הפדגוגי.ת מאשר.ת את תוכנית ההבראה.</p>' +
      (s.can.heal ? '<label class="f"><span>הערה (לא חובה)</span><textarea id="healNote" rows="2"></textarea></label><div class="btns"><button type="button" class="btn" id="healGo" data-ok="1">תוכנית ההבראה אושרה · פתיחה למילוי</button></div>' : '') + '</div>';
    if (!H.healed) return '';
    return '<div class="card healed"><p><b>תוכנית ההבראה אושרה</b> · ' + esc(H.name) + ' · ' + esc(fmtAt(H.at)) + (H.note ? '<br>' + esc(H.note) : '') + '</p>' +
      (s.can.heal ? '<div class="btns"><button type="button" class="btn ghost" id="healGo" data-ok="">ביטול האישור ונעילה מחדש</button></div>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#healGo');
    if (!b) return;
    var on = b.dataset.ok === '1';
    if (!confirm(on ? 'לאשר את תוכנית ההבראה ולפתוח את התכנון למילוי?' : 'לבטל את האישור? המנהל.ת לא יוכל.ו להמשיך למלא.')) return;
    b.disabled = true;
    api('heal', { semel: S.sc.school.semel, ok: on, note: on ? $('#healNote').value.trim() : '' }).then(function (r) {
      b.disabled = false;
      if (!r.ok) { toast(errText(r.error)); return; }
      toast(on ? 'אושר. אפשר למלא את התכנון.' : 'התכנון ננעל מחדש.'); S.loadedAt = 0; S.board = null; route();
    });
  });
  function tagsHtml(d) {
    var tags = [];
    if (S.sc && S.sc.mark) tags.push(markTag(S.sc.mark, true));
    if (d.tags.growing) tags.push('<span class="tag grow">בית ספר בצמיחה' + (d.tags.openYear ? ' · נפתח ב' + esc(d.tags.openYear) : '') + '</span>');
    if (d.tags.small) tags.push('<span class="tag tiny" title="עד 100 תלמידים">בית ספר קטן</span>');
    if (d.tags.boarding) tags.push('<span class="tag board">פנימייתי</span>');
    if (d.tags.rabbi) tags.push('<span class="tag rabbi">תוספת רב</span>');
    if (d.tags.mifal) tags.push('<span class="tag mifal">צמוד מפעל</span>');
    if (d.tags.basis) tags.push('<span class="tag basis">צמוד בסיס</span>');
    if (d.tags.q && !prinOnly()) tags.push('<span class="tag q" title="סימן שאלה">?</span>');   /* סימון פנימי — לא למנהל.ת */
    return tags;
  }

  function homeView(M) {
    var s = S.sc, sch = s.school, sum = s.summary, d = S.d;
    var tags = tagsHtml(d);
    if (sum.small.length) tags.push('<span class="tag small">' + (sum.small.length === 1 ? 'כיתה אחת' : sum.small.length + ' כיתות') + ' קטנות</span>');
    var h = '<div class="shead"><div><h1>' + esc(sch.name) + '</h1><div class="meta">סמל ' + esc(sch.semel) + ' · רשת ' + esc(sch.network) +
      ' · מפקח.ת פדגוגי.ת: ' + esc(sch.sups.join(', ') || '—') + (s.principals.length ? ' · מנהל.ת: ' + esc(s.principals.join(', ')) : '') + '</div></div>' +
      '<div>' + stageLabel(s.status, !!s.at) + '</div></div>' +
      (tags.length ? '<div class="tags" style="margin:8px 0">' + tags.join('') + '</div>' : '') +
      heroHtml() + healCard() +
      '<div class="card trackc">' + trackHtml() + '</div>';
    /* מה עכשיו */
    var rej = lastReject();
    if (s.netView) {
      h += reopenCard();
      h += s.can.act ? '<div class="card now"><h2>ממתין לחתימת הרשת</h2><p>עוברים על הסיכום, וחותמים או מחזירים למנהל.ת עם סיבה.</p><div class="btns"><a class="btn" href="#s/' + sch.semel + '/send">לסיכום ולחתימה</a></div></div>'
        : '<div class="card now"><h2>' + esc(stageText(s.status) || 'סיכום התכנון') + '</h2><div class="btns"><a class="btn ghost" href="#s/' + sch.semel + '/send">לסיכום</a></div></div>';
    } else if (s.can.edit) {
      h += reopenCard();
      h += '<div class="card now"><h2>' + (rej ? 'התכנון הוחזר לתיקון' : 'מה עכשיו') + '</h2>' +
        (rej ? '<div class="bad"><b>' + esc(rej.name) + ':</b> ' + esc(rej.reason) + '</div>' : '') + fixListHtml() +
        (s.missing.length ? '<p>ממלאים את החלקים לפי הסדר. כל שינוי נשמר לבד. בסוף שולחים לאישורים המקצועיים.</p>' : '<p>הכול מולא. נשאר לעבור על הסיכום, לחתום על ההצהרה ולשלוח.</p>') +
        '<div class="btns"><a class="btn" href="#s/' + sch.semel + '/' + firstOpen() + '">' + (s.at ? 'להמשיך במילוי' : 'להתחיל') + '</a>' +
        '<a class="btn ghost" href="#s/' + sch.semel + '/send">סיכום ושליחה</a></div></div>';
    } else if (s.status === 'pro') {
      var open = s.signs.items.filter(function (x) { return x.state !== 'ok'; });
      h += '<div class="card now' + (s.can.toSup ? ' ok' : '') + '"><h2>' + (s.can.toSup ? 'כל האישורים התקבלו · התכנון חזר אליך' : s.can.sign.length ? 'ממתין לאישור שלך' : 'ממתין לאישורים המקצועיים') + '</h2>' +
        (s.can.toSup ? '<p>השלב הבא: להעביר את התכנון ' + nextAfterSigns() + '.</p>' : '<p>' + (open.length ? (open.length === 1 ? 'חסר אישור אחד.' : 'חסרים ' + open.length + ' אישורים.') + (prinOnly() ? ' אם מישהו מחזיר, התכנון חוזר אליך עם הסיבה.' : '') : '') + '</p>') +
        '<div class="btns"><a class="btn" href="#s/' + sch.semel + '/signs">' + (s.can.toSup ? 'להעברה ' + nextAfterSigns() : s.can.sign.length ? 'למילוי ההצהרה / האישור' : 'לאישורים') + '</a></div></div>';
    } else if (supMode()) {
      h += supHomeCard();
    } else if (s.can.act) {
      /* מיטל, 10.12.26: בכל שלב — מה התפקיד שלך עכשיו, וכפתור לעמוד ההחלטה */
      var HA = { mateh: ['ממתין לבדיקתך', 'לבדוק את הבקשה ולהעביר לוועדת תכנון תקציבים ונוער, או להחזיר למפקח.ת הפדגוגי.ת עם סיבה.', 'לבדיקה ולהעברה'],
        vaada: ['ממתין להחלטת הוועדה', 'לרשום את החלטת הוועדה: מאושר, מאושר בתנאים או לא מאושר. אם נקבעו שינויים, אפשר לעדכן אותם בתכנון.', 'לרישום ההחלטה'],
        fin: ['ממתין לאישור הסופי', 'ועדת תכנון תקציבים ונוער החליטה: ' + ((s.vaada || {}).res || 'מאושר') + '. נשאר לאשר סופית, או להחזיר למפקח.ת הפדגוגי.ת.', 'לאישור הסופי'] }[s.status] ||
        ['ממתין לך', 'עוברים על הסיכום, ומאשרים או מחזירים עם סיבה.', 'לסיכום'];
      h += '<div class="card now"><h2>' + esc(HA[0]) + '</h2><p>' + esc(HA[1]) + '</p>' +
        (rej ? '<div class="bad"><b>' + esc(rej.name) + ':</b> ' + esc(rej.act) + (rej.reason ? ' — ' + esc(rej.reason) : '') + '</div>' : '') +
        '<div class="btns"><a class="btn" href="#s/' + sch.semel + '/send">' + esc(HA[2]) + '</a></div></div>';
    } else if (s.status === 'done') {
      h += '<div class="card now ok"><h2>התכנון אושר סופית</h2><p>תכנון ' + esc(S.me.year) + ' המאושר: <b>' + fmtN(s.approvedN) + '</b> תלמידים</p><div class="btns"><a class="btn ghost" href="#s/' + sch.semel + '/send">לסיכום ולהדפסה</a></div></div>';
    } else if (s.status !== 'draft') {
      h += '<div class="card now"><h2>בתהליך אישור</h2><p>' + esc(stageText(s.status)) + '. נשלח ב-' + esc(fmtAt(s.sentAt)) + '.</p>' + (rej ? '<div class="bad"><b>' + esc(rej.name) + ':</b> ' + esc(rej.act) + (rej.reason ? ' — ' + esc(rej.reason) : '') + '</div>' : '') + '</div>';
    } else if (!(s.mark && s.mark.frozen)) {
      h += reopenCard();
      h += '<div class="card now"><h2>' + (s.at ? 'בהכנה אצל המנהל.ת' : 'המנהל.ת עדיין לא התחיל.ה למלא') + '</h2>' + (rej ? '<div class="bad"><b>הוחזר על ידי ' + esc(rej.name) + ':</b> ' + esc(rej.reason) + '</div>' : '') + '</div>';
    }
    if (!s.netView) {
      h += '<div class="cards3">' +
        '<div class="kpi"><b>' + ((s.metrics || {}).novHas ? fmtN(s.metrics.novTotal) : '—') + '</b><span>תכנון המשרד</span><small>' + esc(s.prevLabel) + ': ' + fmtN(sch.prev) + '</small></div>' +
        '<div class="kpi"><b>' + (sum.classes - sum.ofekClasses) + '</b><span>כיתות · ' + fmtN(sum.total || '') + ' תלמידים</span><small>' + GRADES.map(function (g) { return g + '\' ' + sum.byGrade[g].classes; }).join(' · ') + (sum.ofekClasses ? ' · אופק ' + sum.ofekClasses : '') + '</small></div>' +
        '<div class="kpi' + (sum.small.length ? ' alert' : '') + '"><b>' + sum.small.length + '</b><span>כיתות קטנות</span><small>' + (sum.small.length ? 'דורשות אישור מפקח.ת' : 'אין') + '</small></div>' +
        '<div class="kpi"><b>' + actKeys(d).length + '</b><span>פעילויות נוספות</span><small>' + (s.approvedN != null ? 'מאושר: ' + fmtN(s.approvedN) + ' תלמידים' : 'מתוך ' + ACT_LIST.length) + '</small></div></div>';
      h += diffCard();
      h += '<div class="tiles">' + mySecs().filter(function (x) { return x[0] !== 'hist'; }).map(function (x) {
        return '<a class="tile" href="#s/' + sch.semel + '/' + x[0] + '"><b>' + ic(x[2]) + esc(x[0] === 'send' ? sendLabel() : x[1]) + '</b><span>' + esc(tileText(x[0])) + '</span></a>';
      }).join('') + '</div>';
    }
    if (s.steps.length) h += '<details class="fold"><summary>היסטוריה (' + s.steps.length + ')</summary><div>' + histList() + '</div></details>';
    M.innerHTML = h;
    var tr = $('ol.track'), now = $('ol.track li.now');
    if (tr && now && tr.scrollWidth > tr.clientWidth) tr.scrollLeft += now.getBoundingClientRect().left - tr.getBoundingClientRect().left - (tr.clientWidth - now.offsetWidth) / 2;
  }
  function stageText(st) {
    var s = (S.sc || S.board).stages.filter(function (x) { return x.key === st; })[0];
    return st === 'draft' || st === 'done' || !s ? '' : s.label;
  }
  function firstOpen() { if (!S.sc.at) return 'info'; var o = ['info', 'classes', 'acts', 'sal'].filter(function (k) { return secState(k) !== 'full'; }); return o[0] || 'send'; }
  function tileText(k) {
    var d = S.d, sum = S.sc.summary, s = S.sc;
    if (k === 'info') { var t = tagsHtml(d).length; return t ? t + ' סימונים' : 'פרטים והערות כלליות'; }
    if (k === 'grades') return (s.metrics || {}).novHas ? 'תכנון המשרד: ' + fmtN(s.metrics.novTotal) + ' תלמידים' : 'מדדי בית הספר';
    if (k === 'classes') return d.classes.length ? (sum.classes - sum.ofekClasses) + ' כיתות · ' + fmtN(sum.total) + ' תלמידים' + (sum.ofek ? ' · אופק תעסוקתי: ' + fmtN(sum.ofek) : '') : 'כיתה, מגמות ומספר תלמידים';
    if (k === 'acts') return actKeys(d).length ? actKeys(d).length + ' פעילויות נבחרו' : 'תגבורים, רכזים, עולים ועוד';
    if (k === 'sal') { var sl = salTotals(), tf = tafEnt(); return (tf.val != null ? 'תפעולי ₪' + fmtN(tf.val) + ' · ' : '') + 'תוכניות ₪' + fmtN(sl.total) + ' · חומרים ₪' + fmtN(salMat().total) + (d.sped.now !== '' ? ' · חינוך מיוחד: ' + fmtN(d.sped.now) : ''); }
    if (k === 'roles') { var rl = rolesCur().length; return rl ? rl + ' בעלי תפקידים' + (d.roles ? '' : ' · מהנספח שהוגש') : 'מי ממלא.ת כל תפקיד בשנה הבאה'; }
    if (k === 'signs') { if (s.status === 'draft') return 'אחרי השליחה: ' + s.signs.items.length + ' אישורים במקביל'; var ok = s.signs.items.filter(function (x) { return x.state === 'ok'; }).length; return ok + ' מתוך ' + s.signs.items.length + ' אישורים'; }
    if (k === 'send') return s.can.act ? (s.status === 'sup' ? 'המלצה, או החזרה עם סיבה' : 'אישור או החזרה עם סיבה') : s.can.edit ? (s.missing.length ? 'חסרים ' + s.missing.length + ' פרטים' : 'מוכן לשליחה') : 'כל התכנון בעמוד אחד, להדפסה';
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
    var semel = S.sc.school.semel, data = JSON.parse(JSON.stringify(S.d)), vd = veditOn();
    saving = (saving || Promise.resolve()).then(function () { return api(vd ? 'vaadaSave' : 'save', { semel: semel, data: data }); }).then(function (r) {
      saving = null;
      if (!r.ok) { dirty = true; setSaveState('לא נשמר'); toast(errText(r.error)); if (r.error === 'locked' || r.error === 'notyourturn') { S.loadedAt = 0; dirty = false; } return; }
      S.sc.summary = r.summary; S.sc.missing = r.missing; S.sc.at = r.at; S.sc.sped = r.sped;
      if (vd) { S.sc.orig = r.orig; S.sc.origSum = r.origSum; S.sc.approvedN = r.approvedN; }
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
    return '<div class="pagehead"><h1>' + esc(title) + '</h1>' + (canEdit() ? '<span class="saveState" id="saveState">' + (S.sc.at ? 'נשמר' : '') + '</span>' : (S.sc.can.act || (S.sc.can.sign || []).length) ? '' : '<span class="saveState">' + (S.sc.mark && S.sc.mark.frozen ? 'נעול לעדכון' : S.sc.status === 'draft' ? 'לקריאה בלבד' : 'נשלח · לקריאה בלבד') + '</span>') + '</div>' +
      (sub ? '<p class="lead">' + sub + '</p>' : '') + supNoteBar() + veditBar();
  }
  /* ===== הוועדה ורכזת הוועדה מעדכנות את התכנון (מיטל, 21.12.26: "מה שנקבע ישתנה במערכת") ===== */
  function veditBar() {
    var k = location.hash.replace(/^#/, '').split('/')[2] || '';
    if (!S.sc.can.vedit || ['info', 'classes', 'acts', 'sal', 'roles'].indexOf(k) < 0) return '';
    if (veditOn()) return '<div class="vbar on noprint"><span><b>עדכון לפי הוועדה.</b> כל שינוי נשמר ונכנס לתכנון. מה שהמנהל.ת ביקש.ה נשמר ליד.</span><button type="button" class="btn" data-vedit="0">סיום העדכון</button></div>';
    return '<div class="vbar noprint"><span>אם הוועדה קבעה אחרת, אפשר לעדכן את התכנון כאן.</span><button type="button" class="btn ghost" data-vedit="1">' + ic('edit') + 'עדכון התכנון</button></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vedit]');
    if (!b || !S.sc) return;
    var on = b.dataset.vedit === '1', k = location.hash.replace(/^#/, '').split('/')[2] || '';
    b.disabled = true;
    flush().then(function () {
      if (dirty) { b.disabled = false; return; }   /* השמירה נכשלה: נשארים במצב עריכה */
      S.vedit = on;
      var to = '#s/' + S.sc.school.semel + '/' + (on ? (k === 'send' || !k ? 'classes' : k) : 'send');
      if (location.hash === to) route(); else location.hash = to;
    });
  });
  function classTxt(r) { return (r.megamot || []).join(' + ') + (r.ofek ? (r.megamot || []).length ? ' · אופק תעסוקתי' : 'אופק תעסוקתי' : '') + ' · ' + fmtN(r.n) + ' תלמידים'; }
  /* מה השתנה: [נושא, מה המנהל.ת ביקש.ה, מה נקבע] */
  function diffRows() {
    var o = S.sc.orig, n = S.d, out = [];
    if (!o) return out;
    var add = function (t, a, b) { if (String(a) !== String(b)) out.push([t, a === '' || a == null ? '—' : a, b === '' || b == null ? '—' : b]); };
    var keyed = function (d) { var m = {}; d.classes.forEach(function (r) { var k = r.grade + '\'' + (r.num || ''), i = 2, kk = k; while (m[kk]) kk = k + ' (' + (i++) + ')'; m[kk] = classTxt(r); }); return m; };
    var a = keyed(o), b = keyed(n);
    Object.keys(a).concat(Object.keys(b).filter(function (k) { return !(k in a); })).forEach(function (k) { add('כיתה ' + k, k in a ? a[k] : 'לא הייתה', k in b ? b[k] : 'בוטלה'); });
    ACTS.forEach(function (x) {
      var k = x[0], p = o.acts[k], q = n.acts[k];
      if (!p && !q || JSON.stringify(p) === JSON.stringify(q)) return;
      var t = function (v) { if (!v) return 'לא מבוקש'; var c = H.check(k, v, hoursCtx()); return c.req != null ? H.fmt(c.req, c.unit) : v.amount || (c.text || 'מבוקש'); };
      var s1 = t(p), s2 = t(q);
      out.push([actTitle(k), s1, s1 === s2 ? s2 + ' · הפרטים עודכנו' : s2]);
    });
    var c1 = salCurC(o), c2 = salCurC(n);
    SAL_CH.forEach(function (c) { var y = c1[c[0]], z = c2[c[0]]; if (String(y.s) !== String(z.s)) out.push(['סל תוכניות · ' + c[1], money(y.s), money(z.s)]); else if (normT(y.d) !== normT(z.d)) out.push(['סל תוכניות · ' + c[1], 'תיאור', 'התיאור עודכן']); });
    add('חינוך מיוחד', o.sped.now, n.sped.now);
    if (JSON.stringify(o.roles || null) !== JSON.stringify(n.roles || null) && S.sc.rolesView) out.push(['בעלי תפקידים', 'לפי המנהל.ת', 'עודכן']);
    if ((o.note || '') !== (n.note || '')) out.push(['הערות כלליות', o.note || '—', n.note || '—']);
    return out;
  }
  function diffCard() {
    var r = diffRows();
    if (!r.length) return '';
    return '<div class="card diffc"><h2>מה הוועדה שינתה</h2><div class="tablewrap"><table class="grid difft"><thead><tr><th>נושא</th><th>המנהל.ת ביקש.ה</th><th>נקבע בוועדה</th></tr></thead><tbody>' +
      r.map(function (x) { return '<tr><td data-l="נושא"><b>' + esc(x[0]) + '</b></td><td data-l="המנהל.ת ביקש.ה">' + esc(x[1]) + '</td><td data-l="נקבע בוועדה"><b>' + esc(x[2]) + '</b></td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  /* ===== המפקח.ת הפדגוגי.ת: המלצה בכל לשונית + אישור חריגות (מיטל, 10.12.26; "המלצה" במקום "החלטה" 21.12.26) =====
     ההמלצות נשמרות בשרת ברגע שמסמנים (supSave), ונראות רק למפקח.ת עד ההעברה. סלים, אופק ועולים מאשרים אחרים, ולכן אין להם המלצה כאן. */
  var SUP_SECS = [['classes', 'כיתות ומגמות'], ['acts', 'פעילויות נוספות']];
  function supSecs() { return SUP_SECS; }
  var SEC_RES = ['מאשר.ת', 'מאשר.ת עם הערה', 'לא מאשר.ת'];
  function supMode() { var s = S.sc; return !!(s && s.status === 'sup' && s.can.act && s.supW && !s.netView); }
  function supW() { return S.sc.supW; }
  function supSave(part, value) {
    return api('supSave', { semel: S.sc.school.semel, part: part, value: value }).then(function (r) {
      if (!r.ok) { toast(errText(r.error)); return r; }
      S.sc.supW = r.w; S.sc.supOpen = r.open; return r;
    });
  }
  function secOf(k) { return k ? (supMode() ? supW().sec : ((S.sc.supd || {}).sec || {}))[k] : null; }
  function secTag(r) {
    if (!r) return '<span class="tag">אין עדיין המלצה</span>';
    return '<span class="tag ' + (r.res === 'מאשר.ת' ? 'grow' : r.res === 'לא מאשר.ת' ? 'small' : 'q') + '">' + esc(recLbl(r.res)) + '</span>';
  }
  function secOptsHtml(k) {
    var r = supW().sec[k] || {};
    return '<div class="seg">' + SEC_RES.map(function (v) { return '<label class="rad"><input type="radio" name="secres" value="' + v + '"' + (r.res === v ? ' checked' : '') + '> ' + recLbl(v) + '</label>'; }).join('') + '</div>' +
      '<label class="f"><span>הערה <small>(חובה ב"ממליץ.ה עם הערה" וב"לא ממליץ.ה")</small></span><textarea id="secNote" rows="2">' + esc(r.note || '') + '</textarea></label>';
  }
  function secGoBtn(k, next) { return '<button type="button" class="btn" id="secGo" data-k="' + k + '" data-next="' + next + '">' + (next === 'send' ? 'שמירה ומעבר לסיכום' : 'שמירה והמשך') + '</button>'; }
  function secDecHtml(k, next) {
    var lbl = (SUP_SECS.filter(function (x) { return x[0] === k; })[0] || ['', ''])[1];
    return '<div class="card now secdec noprint"><h2>ההמלצה שלך · ' + esc(lbl) + '</h2>' + secOptsHtml(k) +
      '<div class="btns">' + secGoBtn(k, next) + '</div></div>';
  }
  /* "מאשר.ת את החריגה" — ליד כל חריגה באדום, רק אצל המפקח.ת הפדגוגי.ת */
  function okChip(part, i) {
    if (!supMode()) return '';
    var w = supW(), on = part === 'small' ? (w.small || []).indexOf(i) > -1 : !!w[part];
    return '<button type="button" class="okx noprint' + (on ? ' on' : '') + '" data-part="' + part + '" data-i="' + (i == null ? '' : i) + '">' + (on ? ic('check') + 'אישרת את החריגה · ביטול' : 'מאשר.ת את החריגה') + '</button>';
  }
  function actDecLive(k) {
    /* עולים (101): מאשרת דורית, לא המפקח.ת הפדגוגי.ת (מיטל, 21.12.26). מ-27.12.26 האישור יינתן ביולי */
    if (k === '101') return olimInfo();
    if (!supMode()) return '';
    /* 117 (עסק בית ספרי): ממליץ.ה המפקח.ת הפדגוגי.ת; המלצת המקצועי.ת לידיעה (מיטל, 21.12.26) */
    var x = supW().acts[k] || {}, pre = k === '117' ? bizRecHtml() : '';
    return pre + '<div class="actdec2 live noprint' + (x.res === 'מאושר' ? ' yes' : x.res === 'לא מאושר' ? ' no' : '') + '" data-k="' + k + '"><b>ההמלצה שלך על הפעילות</b>' +
      '<div class="seg">' + ACT_RES_UI.map(function (v) { return '<label class="rad"><input type="radio" name="al' + k + '" value="' + v + '"' + (x.res === v ? ' checked' : '') + '> ' + recLbl(v) + '</label>'; }).join('') + '</div>' +
      '<input class="adnote" placeholder="הערה (חובה ב&quot;לא ממליץ.ה&quot;)" value="' + esc(x.note || '') + '"></div>';
  }
  /* המלצת המפקח.ת המקצועי.ת על העסק הבית ספרי — לידיעה */
  function bizRecHtml() {
    var it = ((S.sc.signs || {}).items || []).filter(function (x) { return x.kind === 'prof' && x.data && x.data.biz; });
    if (!it.length) return '<div class="actdec info"><b>המלצת המפקח.ת המקצועי.ת על העסק הבית ספרי</b> (לידיעה): ' + (S.sc.status === 'draft' || S.sc.status === 'pro' ? 'תופיע כאן אחרי ההצהרה.' : 'לא נמסרה.') + '</div>';
    return '<div class="actdec ' + (it.every(function (x) { return x.data.biz === 'ממליץ.ה'; }) ? 'yes' : 'info') + '"><b>המלצת המפקח.ת המקצועי.ת על העסק הבית ספרי</b> (לידיעה): ' +
      it.map(function (x) { return esc(x.megama) + ' · ' + esc(x.data.biz) + (x.by ? ' · ' + esc(x.by) : ''); }).join(' | ') + '</div>';
  }
  var ACT_RES_UI = ['מאושר', 'לא מאושר'];
  /* ראשי: מה צריך לאשר, לשונית אחרי לשונית */
  function supHomeCard() {
    var sch = S.sc.school.semel, w = supW(), open = S.sc.supOpen || [];
    var rows = supSecs().map(function (x) {
      var ex = open.filter(function (o) { return o.sec === x[0] && o.what.indexOf('המלצה על "') !== 0; });
      return '<a class="supi" href="#s/' + sch + '/' + x[0] + '">' + secTag(w.sec[x[0]]) + '<b>' + esc(x[1]) + '</b>' +
        (ex.length ? '<small>' + esc(ex.map(function (o) { return o.what; }).join(' · ')) + '</small>' : '') + '</a>';
    }).join('');
    var first = (supSecs().filter(function (x) { return !w.sec[x[0]]; })[0] || ['send'])[0];
    var rj = lastReject();
    return '<div class="card now"><h2>' + (rj ? 'הוחזר אליך' : 'ממתין להמלצתך') + '</h2>' +
      (rj ? '<div class="bad"><b>' + esc(rj.name) + ':</b> ' + esc(rj.act) + (rj.reason ? ' — ' + esc(rj.reason) : '') + '</div>' : '') +
      '<p>עוברים על הלשוניות לפי הסדר. בתחתית כל לשונית מסמנים: ממליץ.ה, ממליץ.ה עם הערה או לא ממליץ.ה. ליד כל חריגה באדום יש כפתור "מאשר.ת את החריגה". בסוף, בסיכום, מעבירים לרכזת הוועדה או מחזירים למנהל.ת. ההחלטה עצמה מתקבלת בוועדת התכנון.</p>' +
      '<div class="supl">' + rows + '</div>' +
      '<div class="btns"><a class="btn" href="#s/' + sch + '/' + first + '">' + (first === 'send' ? 'לסיכום ולהמלצה' : Object.keys(w.sec).length ? 'להמשיך' : 'להתחיל') + '</a>' +
      (first !== 'send' ? '<a class="btn ghost" href="#s/' + sch + '/send">לסיכום ולהמלצה</a>' : '') + '</div></div>';
  }
  /* פעולות המפקח.ת — האזנה אחת לכל הדף */
  document.addEventListener('click', function (e) {
    var go = e.target.closest('#secGo');
    if (go) {
      var k = go.dataset.k, next = go.dataset.next;
      var res = ($('input[name=secres]:checked') || {}).value, note = $('#secNote').value.trim();
      if (!res) { toast('בוחרים: ממליץ.ה, ממליץ.ה עם הערה או לא ממליץ.ה.'); return; }
      if (res !== 'מאשר.ת' && !note) { toast('כותבים הערה.'); $('#secNote').focus(); return; }
      go.disabled = true;
      supSave('sec', { k: k, res: res, note: note }).then(function (r) { go.disabled = false; if (r.ok) { location.hash = '#s/' + S.sc.school.semel + '/' + next; } });
      return;
    }
    var ox = e.target.closest('.okx');
    if (ox) {
      var part = ox.dataset.part, i = ox.dataset.i === '' ? null : Number(ox.dataset.i), on = ox.classList.contains('on');
      ox.disabled = true;
      supSave(part, part === 'small' ? { i: i, ok: !on } : { ok: !on }).then(function () { ox.outerHTML = okChip(part, i); });
    }
  });
  document.addEventListener('change', function (e) {
    var live = e.target.closest('.actdec2.live');
    if (live) {
      var k = live.dataset.k, r = $('input[type=radio]:checked', live), note = $('.adnote', live).value.trim();
      if (!r) return;
      live.classList.toggle('yes', r.value === 'מאושר'); live.classList.toggle('no', r.value === 'לא מאושר');
      if (r.value === 'לא מאושר' && !note) { toast('כותבים הערה, ואז ההמלצה נשמרת.'); $('.adnote', live).focus(); return; }
      supSave('act', { k: k, res: r.value, note: note }).then(function (x) { if (x.ok) toast('נשמר'); });
      return;
    }
    var ms = e.target.closest('.megsup');
    if (ms) {
      var mi = Number(ms.dataset.i), mr = $('input[type=radio]:checked', ms), mn = $('.adnote', ms).value.trim(), good = mr && (mr.value === MEG_REC[0] || mr.value === MEG_APR[0]);
      if (!mr) return;
      ms.classList.toggle('yes', good); ms.classList.toggle('no', !good);
      if (!good && !mn) { toast('כותבים הערה, ואז הסימון נשמר.'); $('.adnote', ms).focus(); return; }
      supSave('meg', { megama: newMegs()[mi].megama, res: mr.value, note: mn }).then(function (x) { if (x.ok) toast('נשמר'); });
      return;
    }
    if (e.target.classList.contains('eligLive')) supSave('elig', { k: e.target.dataset.ek, v: e.target.value }).then(function (x) { if (x.ok) toast('נשמר'); });
  });
  window.addEventListener('beforeprint', function () { $$('details.sdet').forEach(function (d) { d.open = true; }); });

  function nextBtns(next) {
    var sch = S.sc.school.semel;
    if (supMode()) { var cur = location.hash.replace(/^#/, '').split('/')[2] || ''; if (supSecs().some(function (x) { return x[0] === cur; })) return secDecHtml(cur, supSecs().some(function (x) { return x[0] === next; }) ? next : 'send'); }
    if (!canEdit()) return '<div class="btns"><a class="btn ghost" href="#s/' + sch + '/' + next + '">להמשך</a></div>';
    return '<div class="btns"><a class="btn" href="#s/' + sch + '/' + next + '">שמירה והמשך</a></div>';
  }
  function dis() { return canEdit() ? '' : ' disabled'; }
  /* סף כיתה קטנה (סעיף 3.3): מתחת ל-15, ובט' מתחת ל-10. הערכים מגיעים מהשרת */
  function minFor(g) { return g === 'ט' ? (S.sc.small9 || 10) : S.sc.small; }
  function isSmallRow(r) { return r.n !== '' && Number(r.n) < minFor(r.grade); }
  function smallTxt() { var a = S.sc.small, b = S.sc.small9 || 10; return a === b ? 'מתחת ל-' + a : 'מתחת ל-' + a + ' (בט\' מתחת ל-' + b + ')'; }
  /* זכאות לפעילויות ולסל התפעולי (hours.js): תכנון המשרד לפי הנוסחה, ואם אין — התלמידים בכיתות. תמיד בלי אופק תעסוקתי */
  function fcBase() { var mt = S.sc.metrics || {}; return mt.novHas ? mt.novTotal : classTotal(); }
  function ofekN(d) { var t = 0; (d || S.d).classes.forEach(function (r) { if (r.ofek) t += Number(r.n || 0); }); return t; }
  function hoursCtx() { var t = S.d.tags; return { n: fcBase(), boarding: t.boarding, rabbi: t.rabbi, growing: t.growing, openYear: t.openYear, year: S.me.year, prevYear: S.me.prevYear, biz: S.sc.biz || [] }; }
  /* מיטל, 25.12.26: מי מהרכזים לא השתתף.ה בהשתלמות, לפי רישום הנוכחות. בלי השתתפות: השעות רק בהמלצת המפקח.ת הפדגוגי.ת */
  var TRAINS = [['119', 'רכז.ת חברתי.ת'], ['118', 'רכז.ת פדגוגי.ת'], ['tik', 'רכז.ת תקשוב']], COND = 'השעות יינתנו רק בהמלצת המפקח.ת הפדגוגי.ת';
  function trainRec(k) { return (S.sc.train || {})[k] || null; }
  /* בתכנון שבהכנה הרישום קובע; אחרי השליחה מוצג מה שנשמר עם הבקשה */
  function trainFix(k) { var a = S.d.acts[k], t = trainRec(k); if (a && t && S.sc.status === 'draft') a.trainedPy = t.py; }
  function trainTxt(t) {
    if (t.py === 'כן') return 'השתתף.ה';
    return t.reg ? 'לא השתתף.ה' : 'לא נרשם רכז.ת מבית הספר';
  }
  function trainNames(t) { return (t.list || []).map(function (x) { return esc(x.name) + (x.yes ? '' : ' (לא השתתף.ה)'); }).join(', '); }
  function trainCard() {
    var l = TRAINS.filter(function (x) { return trainRec(x[0]); });
    if (!l.length) return '';
    return '<div class="card trainCard"><h2>השתתפות הרכזים בהשתלמויות ב' + esc(S.me.prevYear) + '</h2><p class="hint">לפי רישום הנוכחות בהשתלמויות. כשאין השתתפות, ' + COND + '.</p><div class="tablewrap"><table class="grid"><thead><tr><th>תפקיד</th><th>השתתפות</th><th>תוספת השעות</th></tr></thead><tbody>' +
      l.map(function (x) {
        var t = trainRec(x[0]), nm = trainNames(t);
        return '<tr class="' + (t.py === 'כן' ? 'tyes' : 'tno') + '"><td data-l="תפקיד"><b>' + x[1] + '</b></td><td data-l="השתתפות"><b>' + trainTxt(t) + '</b>' + (nm ? '<br><small>' + nm + '</small>' : '') + '</td><td data-l="תוספת השעות">' + (t.py === 'כן' ? 'לפי הזכאות' : 'בהמלצת המפקח.ת הפדגוגי.ת בלבד') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function entHtml(k) {
    var e = H.check(k, S.d.acts[k], hoursCtx()), on = S.d.acts[k];
    if (e.need) return '<div class="ent">כדי לחשב את הזכאות חסר: ' + esc(e.need) + '</div>';
    /* מיטל, 9.12.26: הזכאות בולטת. "סה"כ בטבלה" = מה שהמנהל.ת מילא.ה בטבלה של הסעיף (לא בקשה של מישהו אחר) */
    var h = '<div class="ent">' + (e.val == null ? esc(e.why) : '<span class="entv"><span>זכאות</span><b>' + esc(e.text) + '</b></span><small>' + esc(e.why) + (e.note ? ' · ' + esc(e.note) : '') + '</small>') +
      (on && e.req != null && k !== '106' ? '<span class="entr">סה"כ בטבלה: <b>' + esc(H.fmt(e.req, e.unit)) + '</b></span>' : '') + '</div>';
    if (on && e.cond) h += '<div class="warn noTrain"><b>' + COND + '</b> · ' + esc(e.condWhy) + '</div>';
    if (on && e.over && k !== '106') h += '<div class="bad">סה"כ בטבלה (' + esc(H.fmt(e.req, e.unit)) + ') מעל הזכאות (' + esc(e.text) + '). חריגה עוברת לדיון בוועדת תכנון תקציבים ונוער, וכותבים לה נימוק בפירוט.</div>';
    return h;
  }
  /* מדד הצמיחה = תשפ"ז חלקי ממוצע 3 השנים שקדמו, עומד = 85% ומעלה (מיטל, 27.12.26). השרת שולח את השינוי (0.05-), וכאן מוסיפים 1. בית ספר שנפתח השנה: אין למה להשוות */
  function growIdx(v) { return v === '' || v == null ? null : 1 + v; }
  function growTxt(mt) { return mt.isNew ? 'בית ספר חדש' : pctTxt(growIdx(mt.growth)); }
  /* הכלל שחל על בית הספר (metrics_ בשרת): עומד +10% · מעל 400 תלמידים בלי תוספת · חדש +15% · לא עומד בלי תוספת */
  function addOf(mt) { return mt.add != null ? mt.add : mt.up ? 10 : 0; }
  function ruleTxt(mt) {
    return mt.rule === 'hold' ? 'אין כרגע מסגרת תלמידים.' : mt.rule === 'closed' ? 'סגירה בסוף השנה, בלי מסגרת תלמידים.' : mt.rule === 'new' ? 'בית ספר חדש ← נוכחות נובמבר + ' + addOf(mt) + '%.' : mt.rule === 'big' ? 'עומד במדד הצמיחה, מעל 400 תלמידים ← נוכחות נובמבר בלי תוספת.' :
      addOf(mt) ? 'עומד במדד הצמיחה (85% ומעלה) ← נוכחות נובמבר + ' + addOf(mt) + '%.' : 'לא עומד במדד הצמיחה (פחות מ-85%) ← נוכחות נובמבר בלי תוספת.';
  }
  function pctTxt(v) { return v === '' || v == null ? '—' : '<span dir="ltr">' + Math.round(v * 100) + '%</span>'; }
  /* סך התלמידים בכיתות, בלי אופק תעסוקתי: הם נספרים רק בסל החומרים (מיטל, 21.12.26) */
  function classTotal() { var t = 0; S.d.classes.forEach(function (r) { if (!r.ofek) t += Number(r.n || 0); }); return t; }
  /* כמה תלמידים נשאר לשבץ לפי תכנון המשרד. שלילי = חריגה, ואי אפשר לשלוח. null = אין נוכחות נובמבר */
  function planLeft() { var mt = S.sc.metrics || {}; return mt.novHas ? mt.novTotal - classTotal() : null; }
  function planHtml() {
    var mt = S.sc.metrics || {}, l = planLeft(), n = classTotal(), o = ofekN(), of = o ? ' <span class="muted">· אופק תעסוקתי בנפרד: ' + fmtN(o) + '</span>' : '';
    if (l == null) return '<div class="planline">אין לבית הספר נתון של נוכחות נובמבר, ולכן אין תכנון משרד. שובצו בכיתות: <b>' + n + '</b>' + of + '</div>';
    return '<div class="planline' + (l < 0 ? ' over' : l === 0 ? ' ok' : '') + '">תכנון המשרד: <b>' + fmtN(mt.novTotal) + '</b> · שובצו בכיתות: <b>' + n + '</b> · ' +
      (l < 0 ? '<b>' + -l + '</b> מעל תכנון המשרד. אי אפשר לשלוח עד שמורידים.' : l === 0 ? 'כל התלמידים שובצו.' : 'נשאר לשבץ: <b>' + l + '</b>') + of + '</div>';
  }
  /* חינוך מיוחד: עד 25% מסך התכנון לתשפ"ח (סך התלמידים בכיתות). בסימן שאלה לדיון (מיטל, 9.12.26). אותו חישוב כמו sped_ בשרת */
  function spedCalc() {
    var mt = S.sc.metrics || {}, fc = classTotal(), basis = 'plan';
    if (!fc) { fc = mt.novHas ? mt.novTotal : 0; basis = 'formula'; }
    var cap = Math.floor(fc * 0.25), now = S.d.sped.now;
    return { fc: fc, basis: basis, cap: cap, now: now, room: now === '' ? '' : cap - Number(now) };
  }
  /* מדדי בית הספר בטבלה (מיטל, 9.12.26) */
  function metricsCard(compact) {
    var mt = S.sc.metrics, me = S.me;
    if (!mt) return '';
    var inCls = S.sc.netView ? S.sc.summary.total : classTotal();
    var h = '<div class="card"><h2>מדדי בית הספר</h2><div class="tablewrap"><table class="grid metr"><thead><tr>' +
      '<th class="n">' + esc(me.prevYear) + '<br><small>נוכחות נובמבר</small></th><th class="n">' + esc(me.prevYear) + '<br><small>מצבת תלמידים</small></th>' +
      '<th class="n">' + esc(me.year) + '<br><small>תכנון המשרד לפי הנוסחה</small></th><th class="n">' + esc(me.year) + '<br><small>שובצו בכיתות</small></th></tr></thead><tbody><tr>' +
      '<td class="n">' + (mt.novHas ? fmtN(mt.nov) : '—') + '</td><td class="n">' + (mt.roster != null ? fmtN(mt.roster) : '—') + '</td>' +
      '<td class="n"><b>' + (mt.novHas ? fmtN(mt.novTotal) : '—') + '</b></td><td class="n"><b>' + fmtN(inCls || '') + '</b></td></tr></tbody></table></div>';
    if (mt.has) {
      /* מיטל, 9.12.26: המדדים בטבלה אחת, וההשוואה של הלומדים לפי שנים בטבלה נפרדת */
      var prev3 = mt.years.slice(1).reverse().join('–');
      h += '<h3 class="mh">המדדים</h3><div class="tablewrap"><table class="grid metr"><thead><tr><th class="n">מדד צמיחה</th><th class="n">ממוצע הלומדים ב-3 השנים שקדמו<br><small>' + esc(prev3) + '</small></th><th class="n">מדד התמדה</th></tr></thead><tbody><tr>' +
        '<td class="n">' + growTxt(mt) + '</td><td class="n">' + (mt.isNew ? '—' : fmtN(mt.avg3)) + '</td><td class="n">' + pctTxt(mt.pers) + '</td></tr></tbody></table></div>' +
        '<h3 class="mh">מספר הלומדים לפי שנים</h3><div class="tablewrap"><table class="grid metr"><thead><tr>' +
        mt.years.map(function (y) { return '<th class="n">' + esc(y) + '</th>'; }).join('') + '</tr></thead><tbody><tr>' +
        mt.n.map(function (v) { return '<td class="n">' + fmtN(v) + '</td>'; }).join('') + '</tr></tbody></table></div>';
    }
    if (!compact) h += '<p class="hint">' + (mt.has ? 'הנוסחה: ' + ruleTxt(mt) + ' מדד הצמיחה = מספר הלומדים ב' + esc(mt.years[0]) + ' חלקי הממוצע של 3 השנים שקדמו, בלי קורסים. ' : '') +
      'מדד ההתמדה מוצג בלבד. מקור: ' + esc(mt.novSrc) + (mt.has ? ', ' + esc(mt.src) : '') + '.</p>';
    return h + '</div>';
  }
  /* הנתון הבולט בפתיחת בית ספר: התחזית לפי הנוסחה (מיטל, 7.12.26) */
  function heroHtml() {
    var mt = S.sc.metrics, me = S.me;
    if (!mt) return '';
    if (!mt.novHas) return '<div class="card hero none"><span>תכנון ' + esc(me.year) + ' לפי הנוסחה</span><b>—</b><small>אין לבית הספר נתון של נוכחות נובמבר</small></div>';
    return '<div class="card hero"><span>תכנון ' + esc(me.year) + ' לפי הנוסחה</span><b>' + fmtN(mt.novTotal) + '</b><small>' + esc(mt.novSrc) + ': ' + fmtN(mt.nov) +
      (mt.has ? ' · מדד צמיחה: ' + growTxt(mt) : '') + ' <span style="white-space:nowrap">' + (mt.rule === 'hold' ? '← אין כרגע מסגרת תלמידים' : mt.rule === 'closed' ? '← סגירה בסוף השנה' : addOf(mt) ? '← נובמבר + ' + addOf(mt) + '%' : '← נובמבר בלי תוספת') + '</span>' + '</small></div>';
  }
  var BASIS_T = { plan: 'סך התכנון ל', formula: 'תכנון המשרד ל' };
  function spedHtml() {
    var c = spedCalc(), me = S.me;
    if (c.now === '') return '<p class="muted">כותבים כמה תלמידי חינוך מיוחד יש היום, והחישוב יופיע כאן.</p>';
    if (!c.fc) return '<p class="muted">קודם ממלאים את הכיתות, ואז יופיע כמה אפשר לקלוט.</p>';
    return '<div class="sumline"><span>' + BASIS_T[c.basis] + esc(me.year) + ': <b>' + fmtN(c.fc) + '</b></span><span>25%: <b>' + fmtN(c.cap) + '</b></span><span>יש היום: <b>' + fmtN(c.now) + '</b></span></div>' +
      (c.room >= 0 ? '<div class="good">אפשר לקלוט עוד <b>' + fmtN(c.room) + '</b> תלמידי חינוך מיוחד.</div>'
        : '<div class="bad">חריגה של <b>' + fmtN(-c.room) + '</b> תלמידים מעל 25%. דורש אישור ועדה ונימוק.</div>');
  }
  function nIn(id, v, extra) { return '<input class="num" inputmode="numeric" id="' + id + '" value="' + esc(v === '' || v == null ? '' : v) + '"' + dis() + (extra || '') + '>'; }

  /* ===== פרטי בית ספר ===== */
  function infoView(M) {
    var d = S.d, sch = S.sc.school;
    /* הסימונים לפי הרשימות של המרחב, לקריאה בלבד (מיטל, 15.12.26). בית ספר בלי סימון — אין כרטיס */
    var tg = tagsHtml(d);
    M.innerHTML = pageHead('פרטי בית ספר', 'הסימונים מופיעים בכרטיס בית הספר ובלוח של כל בתי הספר.') +
      '<div class="card"><dl class="kv"><dt>בית הספר</dt><dd>' + esc(sch.name) + '</dd><dt>סמל מוסד</dt><dd class="ltr" style="text-align:right">' + esc(sch.semel) + '</dd>' +
      '<dt>רשת</dt><dd>' + esc(sch.network) + '</dd><dt>מפקח.ת פדגוגי.ת</dt><dd>' + esc(sch.sups.join(', ') || '—') + '</dd>' +
      '<dt>מפקח.ת טיפולי.ת</dt><dd>' + esc(S.sc.ther || '—') + '</dd>' +
      '<dt>מפקחים מקצועיים</dt><dd>' + ((S.sc.prof || []).map(function (x) { return '<div>' + esc(x.megama) + ': ' + esc(x.names.join(', ') || '—') + '</div>'; }).join('') || '—') + '</dd>' +
      '<dt>' + esc(S.sc.prevLabel) + '</dt><dd>' + fmtN(sch.prev) + ' תלמידים</dd></dl></div>' +
      (tg.length ? '<div class="card"><h2>סימונים</h2><span class="tags">' + tg.join('') + '</span><p class="muted">הסימונים נקבעים לפי הנתונים של המרחב הפדגוגי. אם יש טעות, פונים למרחב.</p></div>' : '') +
      '<div class="card"><label class="f"><span>הערות כלליות לתכנון</span><textarea id="note"' + dis() + '>' + esc(d.note) + '</textarea></label></div>' + nextBtns('grades');
    $('#note').oninput = function () { d.note = this.value; changed(); };
  }

  /* ===== מדדים ותכנון המשרד (לקריאה; תחזית המנהל.ת בוטלה, מיטל 21.12.26) ===== */
  function gradesView(M) {
    M.innerHTML = pageHead('מדדים ותכנון המשרד', 'תכנון המשרד הוא מספר התלמידים שלפיו ממלאים את הכיתות. אין כאן מה למלא.') +
      metricsCard() + '<div class="card"><h2>לפי שכבות</h2>' + gradesTable() + planHtml() + '</div>' + nextBtns('classes');
  }

  /* ===== כיתות ומגמות ===== */
  function classesView(M) {
    var d = S.d, sch = S.sc.school;
    var megs = sch.megamot || [];
    function megHtml(r, i) {
      var list = r.megamot || [];
      return '<div class="megs">' + list.map(function (m, j) {
        return '<span class="mchip">' + esc(m) + (canEdit() ? '<button type="button" class="mrm" data-mi="' + i + '" data-mj="' + j + '" aria-label="הסרת מגמה">' + ic('x') + '</button>' : '') + '</span>';
      }).join('') + (canEdit() && list.length < 4 ? '<input list="megList" class="madd" data-i="' + i + '" placeholder="' + (list.length ? '+ עוד מגמה' : 'בוחרים או כותבים מגמה') + '">' : '') + '</div>';
    }
    function rowHtml(r, i) {
      var isSmall = isSmallRow(r);
      /* קריאה בלבד (מפקח.ת ומאשרים): טקסט פשוט ולא שדות נעולים — טבלה ישרה (מיטל, 10.12.26) */
      if (!canEdit()) return '<tr class="ro' + (isSmall ? ' small' : '') + '" data-i="' + i + '">' +
        '<td data-l="שכבה">' + (r.grade ? esc(r.grade) + '\'' : '—') + '</td><td data-l="מספר כיתה">' + esc(r.num || '—') + '</td>' +
        '<td data-l="מגמות"><div class="megs">' + (r.megamot || []).map(function (m) { return '<span class="mchip">' + esc(m) + '</span>'; }).join('') + '</div>' +
        (r.ofek ? '<div><span class="tag ofek">אופק תעסוקתי · מסלול 64</span></div>' : '') +
        (isSmall ? '<div class="why ro"><b>כיתה מתחת ל-' + minFor(r.grade) + ' תלמידים.</b> נימוק המנהל.ת: ' + esc(r.why || '—') + okChip('small', i) + '</div>' : '') + '</td>' +
        '<td data-l="תלמידים" class="n">' + fmtN(r.n) + '</td><td></td></tr>';
      return '<tr class="' + (isSmall ? 'small' : '') + '" data-i="' + i + '">' +
        '<td data-l="שכבה"><select data-k="grade"' + dis() + '><option value="">שכבה</option>' + GRADES.map(function (g) { return '<option' + (r.grade === g ? ' selected' : '') + ' value="' + g + '">' + g + '\'</option>'; }).join('') + '</select></td>' +
        '<td data-l="מספר כיתה"><input class="num" data-k="num" value="' + esc(r.num) + '" placeholder="1"' + dis() + '></td>' +
        '<td data-l="מגמות">' + megHtml(r, i) +
        '<label class="ofekc' + (r.ofek ? ' on' : '') + '"><input type="checkbox" class="ofekOn" data-i="' + i + '"' + (r.ofek ? ' checked' : '') + dis() + '><span>כיתת אופק תעסוקתי (מסלול 64)</span></label>' +
        (isSmall ? '<div class="why"><span>כיתה מתחת ל-' + minFor(r.grade) + ' תלמידים: דורשת אישור מפקח.ת. מה הנימוק?</span><textarea data-k="why" rows="2"' + dis() + '>' + esc(r.why) + '</textarea>' + okChip('small', i) + '</div>' : '') + '</td>' +
        '<td data-l="תלמידים"><input class="num" inputmode="numeric" data-k="n" value="' + esc(r.n) + '"' + dis() + '></td>' +
        '<td>' + (canEdit() ? '<button type="button" class="rm" data-rm="' + i + '" aria-label="מחיקת שורה">' + ic('x') + '</button>' : '') + '</td></tr>';
    }
    function draw() {
      $('#clsBody').innerHTML = d.classes.length ? d.classes.map(rowHtml).join('') : '<tr><td colspan="5" class="muted">עדיין אין כיתות. מוסיפים שורה לכל כיתה.</td></tr>';
      sums();
    }
    function sums() {
      var by = {}, sm = 0, oc = 0;
      GRADES.forEach(function (g) { by[g] = { c: 0, n: 0 }; });
      d.classes.forEach(function (r) { if (r.ofek) oc++; else if (r.grade) { by[r.grade].c++; by[r.grade].n += Number(r.n || 0); } if (isSmallRow(r)) sm++; });
      /* מיטל, 9.12.26: הסיכום כטבלה קטנה ולא כמשפט ארוך */
      var h = '<table class="grid sumt"><thead><tr><th>שכבה</th><th class="n">כיתות</th><th class="n">תלמידים</th></tr></thead><tbody>' + GRADES.map(function (g) {
        return '<tr><td>' + g + '\'</td><td class="n">' + by[g].c + '</td><td class="n">' + by[g].n + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>סה"כ</td><td class="n">' + (d.classes.length - oc) + '</td><td class="n">' + classTotal() + '</td></tr>' +
        (oc ? '<tr class="ofekrow"><td>אופק תעסוקתי<br><small>לא נספר בסה"כ</small></td><td class="n">' + oc + '</td><td class="n">' + ofekN() + '</td></tr>' : '') + '</tfoot></table>' +
        (sm ? '<div style="margin-top:6px"><span class="tag small">' + sm + (sm === 1 ? ' כיתה קטנה' : ' כיתות קטנות') + '</span></div>' : '');
      $('#clsSum').innerHTML = h;
      $('#planBox').innerHTML = planHtml();
    }
    M.innerHTML = pageHead('כיתות ומגמות', 'שורה לכל כיתה מתוכננת, עד מספר התלמידים שבתכנון המשרד. אפשר לבחור כמה מגמות לכיתה אחת. כיתה ' + smallTxt() + ' תלמידים נצבעת, וצריך לכתוב לה נימוק. לכיתת אופק תעסוקתי מוסיפים שורה ומסמנים אותה; התלמידים שלה לא נספרים במכסה, רק בסל החומרים.') +
      '<div id="planBox"></div>' +
      '<datalist id="megList">' + megs.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist>' +
      '<div class="tablewrap"><table class="grid cls"><thead><tr><th>שכבה</th><th>מס\' כיתה</th><th>מגמות</th><th class="n">תלמידים</th><th></th></tr></thead><tbody id="clsBody"></tbody></table></div>' +
      (canEdit() ? '<div class="btns" style="margin-top:10px"><button type="button" class="btn ghost" id="addCls">' + ic('plus') + 'הוספת כיתה</button></div>' : '') +
      '<div class="card tight" style="margin-top:14px"><h2>סיכום הכיתות</h2><div id="clsSum"></div></div>' + signInfo('ofek') +
      '<div class="card" id="newMegCard" style="margin-top:14px"></div>' + nextBtns('acts');
    draw();
    bindNewMeg();
    if ($('#addCls')) $('#addCls').onclick = function () {
      var last = d.classes[d.classes.length - 1];
      d.classes.push({ grade: last ? last.grade : '', num: '', megamot: [], megama: '', n: '', why: '', ofek: false });
      draw(); changed();
      var rows = $$('#clsBody tr'); var sel = $('select', rows[rows.length - 1]); if (sel) sel.focus();
    };
    var addMeg = function (el) {
      var v = el.value.trim(), r = d.classes[Number(el.dataset.i)];
      if (!v || !r) return;
      r.megamot = (r.megamot || []).filter(function (m) { return m !== v; }).concat([v]).slice(0, 4); r.megama = r.megamot.join(' + ');
      var i = el.dataset.i; draw(); changed();
      var nx = $('#clsBody input.madd[data-i="' + i + '"]'); if (nx) nx.focus();
    };
    $('#clsBody').addEventListener('click', function (e) {
      var mr = e.target.closest('.mrm');
      if (mr) { var r = d.classes[Number(mr.dataset.mi)]; r.megamot.splice(Number(mr.dataset.mj), 1); r.megama = r.megamot.join(' + '); draw(); changed(); return; }
      var b = e.target.closest('[data-rm]'); if (!b) return;
      d.classes.splice(Number(b.dataset.rm), 1); draw(); changed();
    });
    $('#clsBody').addEventListener('keydown', function (e) { if (e.target.classList.contains('madd') && e.key === 'Enter') { e.preventDefault(); addMeg(e.target); } });
    $('#clsBody').addEventListener('change', function (e) {
      if (e.target.classList.contains('madd')) return addMeg(e.target);
      if (e.target.classList.contains('ofekOn')) { d.classes[Number(e.target.dataset.i)].ofek = e.target.checked; e.target.closest('.ofekc').classList.toggle('on', e.target.checked); sums(); changed(); return; }
      if (e.target.tagName !== 'SELECT') return;
      var tr = e.target.closest('tr'), i = Number(tr.dataset.i), r = d.classes[i], was = isSmallRow(r);
      r.grade = e.target.value;
      if (was !== isSmallRow(r)) tr.outerHTML = rowHtml(r, i);   /* הסף תלוי בשכבה */
      sums(); changed();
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
  }

  /* ===== בקשה לפתיחת מגמה חדשה (מיטל, 22.12.26) =====
     נספח א' בנוהל בחירת מגמה בית ספרית (24.2.26). רכזת הוועדה ממליצה וועדת תכנון תקציבים ונוער מחליטה, על כל בקשה בנפרד */
  var MEG_Q = [
    ['story', 'הסיפור הבית ספרי וחזון הצוות החינוכי', 'הייחודיות של בית הספר ותמונת העתיד, והקשר בינן לבין המגמה המבוקשת. התפיסות החינוכיות והכיוונים שהצוות רוצה להוביל אליהם. מיפוי בית ספרי: אפיון התלמידים, והכוחות הפנימיים שיכולים לתמוך בלמידה במגמה.'],
    ['need', 'צורך קהילתי-סביבתי', 'הפוטנציאל והאתגרים בסביבת בית הספר שהמגמה נותנת להם מענה: סיפור עירוני, תעשייה ייחודית, צורך חברתי-סביבתי. מגמות דומות בבתי ספר סמוכים (גם של משרד החינוך), והיתרון היחסי של המגמה המבוקשת.'],
    ['appr', 'חניכות ולמידה דואלית', 'אפשרויות החניכות לפי המודלים (פנים בית ספרי, חוץ בית ספרי, צמוד מפעל / בסיס), והאם החניכה עומדת בתנאי הסף ומשלימה את הלמידה במקצוע.']
  ];
  var MEG_REC = ['ממליץ.ה', 'לא ממליץ.ה'], MEG_APR = ['מאשר.ת', 'לא מאשר.ת'], MEG_RES = ['מאושר', 'מאושר בתנאים', 'לא מאושר'];
  function megOpts() {
    var R = (window.TichnunSal || {}).RATES || {};
    return Object.keys(R).filter(function (k) { return R[k].c && !/כללית/.test(k); }).sort().map(function (k) { return [k, R[k].c]; });
  }
  function newMegs() { return S.d.newMegs || (S.d.newMegs = []); }
  function newMegEdit(x, i) {
    return '<div class="nmeg" data-m="' + i + '"><div class="shead"><h3>בקשה ' + (newMegs().length > 1 ? (i + 1) : '') + '</h3><button type="button" class="rm" data-mrm="' + i + '" aria-label="מחיקת הבקשה">' + ic('x') + '</button></div>' +
      '<div class="grid2"><label class="f"><span>המגמה המבוקשת מתוך האוגדן</span><input list="megAll" data-mk="megama" value="' + esc(x.megama) + '" placeholder="בוחרים או כותבים"></label>' +
      '<label class="f"><span>מספר המגמה באוגדן</span><input class="num" data-mk="code" value="' + esc(x.code) + '"></label></div>' +
      MEG_Q.map(function (q) { return '<label class="f"><span>' + esc(q[1]) + '</span><small class="hint">' + esc(q[2]) + '</small><textarea rows="4" data-mk="' + q[0] + '">' + esc(x[q[0]]) + '</textarea></label>'; }).join('') +
      '<label class="check"><input type="checkbox" data-mk="pre"' + (x.pre ? ' checked' : '') + '><span><b>התקבל אישור עקרוני חתום מהמפקח.ת המקצועי.ת ומהמפקח.ת הפדגוגי.ת</b><small>על ההיתכנות המקצועית (למשל גודל כיתה), תקן הסדנה ופרופיל המורים. בלי האישור הבקשה לא מתקדמת.</small></span></label></div>';
  }
  /* תצוגה לקריאה (גם בסיכום, אצל רכזת הוועדה ובוועדה) */
  function newMegReview(x) {
    return '<div class="arev"><b>' + esc(x.megama || 'מגמה לא צוינה') + '</b>' + (x.code ? ' <span class="muted">(' + esc(x.code) + ')</span>' : '') +
      ' · ' + (x.pre ? '<span class="okt">יש אישור עקרוני של המפקחים</span>' : '<span class="opent">אין אישור עקרוני של המפקחים</span>') +
      '<dl class="kv sm">' + MEG_Q.map(function (q) { return '<dt>' + esc(q[1]) + '</dt><dd style="white-space:pre-wrap">' + esc(x[q[0]] || '—') + '</dd>'; }).join('') + '</dl></div>';
  }
  /* ההמלצות והחלטת הוועדה לבקשה i. live = המפקח.ת הפדגוגי.ת מסמן.ת כאן */
  function megDecHtml(i, live) {
    var m = S.sc.meg || {}, h = '', rc = (S.sc.megRec || [])[i];
    var pick = function (w) { return w && w.list && w.list[i]; };
    var row = function (who, x, good) { return '<div class="actdec ' + (good ? 'yes' : 'no') + '"><b>' + who + ': ' + esc(x.res) + '</b>' + (x.by ? ' · ' + esc(x.by) : '') + (x.note ? ' · ' + esc(x.note) : '') + '</div>'; };
    if (rc && S.sc.status !== 'draft') {
      if (rc.pro) h += row('המפקח.ת המקצועי.ת', rc.pro, rc.pro.res === 'ממליץ.ה');
      else h += '<div class="actdec info"><b>המפקח.ת המקצועי.ת:</b> ' + (rc.noPro ? 'אין מפקח.ת מקצועי.ת למגמה הזו' : 'ממתין · ' + esc(rc.who.join(', '))) + '</div>';
      if (supMode()) h += megSupHtml(i, rc, live);
      else if (rc.sup) h += row('המפקח.ת הפדגוגי.ת', rc.sup, rc.sup.res === 'ממליץ.ה' || rc.sup.res === 'מאשר.ת');
    }
    var r = pick(m.mateh), p = pick(m.prev), v = pick(m.vaada);
    if (r) h += row('רכזת הוועדה', r, r.res === 'ממליץ.ה');
    if (p) h += row('החלטת הוועדה בסבב הקודם', p, p.res !== 'לא מאושר');
    if (v) h += row('ועדת תכנון תקציבים ונוער', v, v.res !== 'לא מאושר');
    return h;
  }
  /* המפקח.ת הפדגוגי.ת: ממליץ.ה / לא ממליץ.ה. אין מפקח.ת מקצועי.ת למגמה = מאשר.ת / לא מאשר.ת (מיטל, 23.12.26) */
  function megSupHtml(i, rc, live) {
    var x = ((supW() || {}).megs || {})[rc.key] || {}, o = rc.noPro ? MEG_APR : MEG_REC, cls = x.res === o[0] ? ' yes' : x.res === o[1] ? ' no' : '';
    if (!live) return '<div class="actdec ' + (cls.trim() || 'info') + '"><b>' + (rc.noPro ? 'ההחלטה שלך' : 'ההמלצה שלך') + ':</b> ' + esc(o.indexOf(x.res) > -1 ? x.res : 'עוד לא סומנה') + (x.note ? ' · ' + esc(x.note) : '') + ' · <a class="noprint" href="#s/' + S.sc.school.semel + '/classes">לסימון</a></div>';
    return '<div class="actdec2 megsup noprint' + cls + '" data-i="' + i + '"><b>' + (rc.noPro ? 'ההחלטה שלך על פתיחת המגמה' : 'ההמלצה שלך על פתיחת המגמה') + '</b>' +
      (rc.noPro ? '<p class="hint">אין מפקח.ת מקצועי.ת למגמה, ולכן ההחלטה שלך. "לא מאשר.ת" מחזיר את התכנון למנהל.ת לעדכון.</p>' : '') +
      '<div class="seg">' + o.map(function (v) { return '<label class="rad"><input type="radio" name="mgs' + i + '" value="' + v + '"' + (x.res === v ? ' checked' : '') + '> ' + v + '</label>'; }).join('') + '</div>' +
      '<input class="adnote" placeholder="הערה (חובה ב&quot;' + o[1] + '&quot;)" value="' + esc(x.note || '') + '"></div>';
  }
  function bindNewMeg() {
    var box = $('#newMegCard'); if (!box) return;
    var list = newMegs();
    if (!canEdit()) {
      if (!list.length) { box.remove(); return; }
      box.innerHTML = '<h2>בקשה לפתיחת מגמה חדשה</h2>' + list.map(function (x, i) { return newMegReview(x) + megDecHtml(i, true); }).join('');
      return;
    }
    var draw = function () {
      box.innerHTML = '<h2>בקשה לפתיחת מגמה חדשה</h2>' +
        '<p class="hint">רק אם בית הספר מבקש לפתוח מגמה חדשה, לפי נוהל בחירת מגמה בית ספרית. ממלאים את נספח א\' של הנוהל. המפקח.ת המקצועי.ת והמפקח.ת הפדגוגי.ת ממליצים על הבקשה, וועדת תכנון תקציבים ונוער מחליטה. אם המגמה לא אושרה, התכנון חוזר אליך לעדכון. לפני ההגשה צריך אישור עקרוני חתום של המפקח.ת המקצועי.ת והפדגוגי.ת.</p>' +
        (S.sc.ret && S.sc.ret.stage === 'vaada' ? list.map(function (x, i) { return megDecHtml(i); }).join('') : '') +
        '<datalist id="megAll">' + megOpts().map(function (o) { return '<option value="' + esc(o[0]) + '">'; }).join('') + '</datalist>' +
        list.map(newMegEdit).join('') +
        (list.length < 3 ? '<div class="btns"><button type="button" class="btn ghost" id="addNewMeg">' + ic('plus') + (list.length ? 'עוד בקשה' : 'בקשה לפתיחת מגמה חדשה') + '</button></div>' : '');
    };
    draw();
    box.addEventListener('click', function (e) {
      if (e.target.closest('#addNewMeg')) { list.push({ megama: '', code: '', story: '', need: '', appr: '', pre: false }); draw(); changed(); var ws = $$('.nmeg', box), t = ws.length ? $('[data-mk="megama"]', ws[ws.length - 1]) : null; if (t) t.focus(); return; }
      var rm = e.target.closest('[data-mrm]');
      if (rm && confirm('למחוק את הבקשה לפתיחת המגמה?')) { list.splice(Number(rm.dataset.mrm), 1); draw(); changed(); }
    });
    var onIn = function (e) {
      var el = e.target, k = el.dataset.mk, w = el.closest('.nmeg'); if (!k || !w) return;
      var x = list[Number(w.dataset.m)];
      x[k] = el.type === 'checkbox' ? el.checked : el.value;
      /* מגמה מהרשימה: מספר המגמה מתמלא לבד */
      if (k === 'megama') { var o = megOpts().filter(function (z) { return z[0] === el.value; })[0]; if (o && !x.code) { x.code = o[1]; $('[data-mk="code"]', w).value = o[1]; } }
      changed();
    };
    box.addEventListener('input', onIn);
    box.addEventListener('change', function (e) { if (e.target.type === 'checkbox') onIn(e); });
  }

  /* ===== פעילויות נוספות: טבלה לכל סעיף לפי נספח ג' (מסמך ההיערכות, עדכון 5) ===== */
  var ROWS = {
    '102': { cols: [['need', 'הצורך', 'text', 'למשל: פיצול בשיעורי מתמטיקה בכיתות יא\''], ['hours', 'השעות', 'short', '4*3=12'], ['how', 'דרכי פעולה ועל ידי מי', 'text', 'פיצול כיתה · מורה לאנגלית']], add: 'הוספת שורה', intro: 'אפיון הצורך (אילו פערים לימודיים זוהו) ודרכי הפעולה: פיצול כיתות, מרכז למידה בית ספרי או תגבור ממוקד. אפשר לערוך שינויים באישור המפקח.ת.' },
    '101': { cols: [['name', 'שם התלמיד.ה', 'text', ''], ['country', 'ארץ העלייה', 'short', ''], ['cat', 'קטגוריה', 'olim', ''], ['teacher', 'מורה מלמד.ת', 'text', '']], add: 'הוספת תלמיד.ה', intro: 'פירוט התלמידים: שורה לכל תלמיד.ה.' },
    '110': { cols: [['teacher', 'שם המורה', 'text', ''], ['role', 'בעל.ת תפקיד', 'text', ''], ['hours', 'שעות נדרשות', 'short', '']], add: 'הוספת בעל.ת תפקיד', intro: 'תכנית השלמת המשרות: מי משלים.ה משרה, באיזה תפקיד וכמה שעות.' },
    '113': { cols: [['act', 'הפעילות', 'text', ''], ['budget', 'תקציב', 'short', '']], fixed: T113, intro: 'כותבים את הפעילות בשעות הפנימייה לפי התחומים. תכנון מול ביצוע מוצג למפקח.ת אחת לרבעון.' },
    '116': { cols: [['cls', 'כיתה', 'short', ''], ['n', 'תלמידים מעורבים (בנים ובנות)', 'short', ''], ['hours', 'שעות', 'short', '1'], ['who', 'מי מבצע.ת', 'text', '']], add: 'הוספת כיתה', intro: '1 ש"ש לכל כיתה מעורבת של בנים ובנות. לא לכיתות הומוגניות בבית ספר מעורב.' },
    '106': { cols: [['act', 'הפעילות', 'text', ''], ['who', 'ספק / אחראי', 'text', ''], ['budget', 'תקציב (ש"ח)', 'short', '']], add: 'הוספת פעילות', intro: '' },
    '114': { cols: [['cls', 'כיתה', 'short', ''], ['hours', 'שעות', 'short', ''], ['content', 'תוכן', 'text', '']], add: 'הוספת כיתה', intro: 'פירוט פעילות שעות הרב, בחלוקה לכיתות ותחום ההוראה.' },
    /* 120 (מיטל, 22.12.26, לבקשת אורית: "כמו בתוכניות ההעשרה"): שורה לכל תחום — למי, כמה ש"ש ותיאור קצר */
    '120': { cols: [['area', 'תחום', 'area120', ''], ['grp', 'למי (כיתה / שכבה)', 'text', 'י\'2 · שכבת יא\''], ['hours', 'ש"ש', 'short', '3'], ['how', 'תיאור קצר', 'text', 'מה עושים, מי מלמד.ת, באילו ימים']], add: 'הוספת תחום',
      intro: 'שורה לכל תחום פעילות. הכללים: הפעילות רק אחרי 15:00, עד 3 שעות לקבוצה ביום, וקבוצה היא כיתה או יותר מ-15 תלמידים. התקציב לשעות הוראה בלבד: לא לחוגים ולא להסעות. מגישים אחרי אישור המפקח.ת הפדגוגי.ת, והבקשות נבחנות זו מול זו.' }
  };
  /* תחומי הפעילות שהסעיף מתיר (מסמך ההיערכות, סעיף 120) */
  var AREAS120 = ['תגבור לימודי', 'הכנה לבגרויות ולהסמכות', 'שעות קודש וזהות', 'תחרויות', 'קורסים מקצועיים', 'מיומנויות המאה ה-21', 'מנהיגות ומעורבות חברתית', 'למידה מבוססת פרויקטים', 'מרחבי למידה אישיים או קבוצתיים'];
  var KIND110 = [['g1', 'בית ספר צומח שנה 1 · 20 ש"ש'], ['g2', 'בית ספר צומח שנה 2 · 15 ש"ש'], ['g3', 'בית ספר צומח שנה 3–5 · 10 ש"ש'], ['small', 'בית ספר קטן שאינו צומח (עד 100 תלמידים) · 10 ש"ש']];
  var YN = [['', '—'], ['כן', 'כן'], ['לא', 'לא']];
  function sel(attr, opts, v) { return '<select ' + attr + dis() + '>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  function fld(label, key, v, ph, area) {
    return '<label class="f"><span>' + label + '</span>' + (area ? '<textarea data-k="' + key + '"' + dis() + '>' + esc(v || '') + '</textarea>' : '<input data-k="' + key + '" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '"' + dis() + '>') + '</label>';
  }
  function rowsHtml(k, a) {
    var R = ROWS[k], rows = a.rows || [];
    if (R.fixed) { while (rows.length < R.fixed.length) rows.push({ act: '', budget: '' }); a.rows = rows; }
    var cell = function (c, r, i) {
      var v = r[c[0]] || '';
      if (c[2] === 'olim') return sel('data-rk="' + c[0] + '" data-ri="' + i + '"', [['', 'בוחרים']].concat(OLIM), v);
      if (c[2] === 'area120') return sel('data-rk="' + c[0] + '" data-ri="' + i + '"', [['', 'בוחרים']].concat(AREAS120.map(function (x) { return [x, x]; })), v);
      return '<input data-rk="' + c[0] + '" data-ri="' + i + '" value="' + esc(v) + '" placeholder="' + esc(c[3]) + '"' + (c[2] === 'short' ? ' class="num"' : '') + dis() + '>';
    };
    var h = (R.intro ? '<p class="hint">' + esc(R.intro) + '</p>' : '') + '<div class="tablewrap"><table class="grid cls atab"><thead><tr>' + (R.fixed ? '<th>נושא</th>' : '') + R.cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + (R.fixed ? '' : '<th></th>') + '</tr></thead><tbody>' +
      (rows.length ? rows.map(function (r, i) {
        return '<tr>' + (R.fixed ? '<td data-l="נושא" class="muted" style="font-size:.82rem">' + esc(R.fixed[i]) + '</td>' : '') + R.cols.map(function (c) { return '<td data-l="' + esc(c[1]) + '">' + cell(c, r, i) + '</td>'; }).join('') +
          (R.fixed ? '' : '<td>' + (canEdit() ? '<button type="button" class="rm" data-rrm="' + i + '" aria-label="מחיקה">' + ic('x') + '</button>' : '') + '</td>') + '</tr>';
      }).join('') : '<tr><td colspan="' + (R.cols.length + 1) + '" class="muted">עדיין אין שורות.</td></tr>') + '</tbody></table></div>' +
      (R.fixed || !canEdit() ? '' : '<div class="btns" style="margin-top:6px"><button type="button" class="btn ghost" data-radd="1">' + ic('plus') + esc(R.add) + '</button></div>');
    return h;
  }
  /* מיטל, 23.12.26: רק השתתף.ה או לא, בשנה הנוכחית, בלי אחוז נוכחות */
  function trainSel(a, k) {
    if (trainRec(k)) return '<div class="f"><span>השתתפות בהשתלמות הייעודית ב' + esc(S.me.prevYear) + '</span><div class="autov">' + (a.trainedPy === 'כן' ? 'השתתף.ה' : 'לא השתתף.ה') + ' <small>(לפי רישום הנוכחות)</small></div></div>';
    return '<label class="f"><span>השתתף.ה בהשתלמות הייעודית ב' + esc(S.me.prevYear) + '</span>' + sel('data-k="trainedPy"', YN, a.trainedPy) + '</label>';
  }
  function coordHtml(k, a) {
    var who = k === '119' ? 'הרכז.ת החברתי.ת' : 'הרכז.ת הפדגוגי.ת';
    /* מיטל, 9.12.26: השעות מחושבות לפי מספר התלמידים; "זכאי.ת לתקצוב" מסמן.ת המפקח.ת הפדגוגי.ת */
    var e = H.check(k, a, hoursCtx()), sd = (S.sc.supd || {}).elig || {};
    return '<div class="grid2">' + fld('שם ' + who, 'coord', a.coord) +
      '<div class="f"><span>תוספת השעות</span><div class="autov">' + (e.val != null ? esc(H.fmt(e.val, e.unit)) + ' <small>(' + esc(e.why) + ')</small>' : '—') + '</div></div></div>' +
      '<div class="grid2">' + trainSel(a, k) +
      '<label class="f"><span>מתחייב.ת להשתתף בהכשרה השנה</span>' + sel('data-k="commitTrain"', YN, a.commitTrain) + '</label></div>' +
      '<label class="check"><input type="checkbox" data-k="plan"' + (a.plan ? ' checked' : '') + dis() + '><span><b>' + who + ' מתחייב.ת להגיש תכנית עבודה</b><small>מטרות, פעולות ומשאבים, בתחילת שנת הלימודים, ולהציג את העשייה בוועדה המלווה פעמיים בשנה</small></span></label>' +
      (supMode() ? '<label class="f noprint"><span>זכאות לתקצוב (את.ה מסמן.ת)</span><select class="eligLive" data-ek="' + k + '"><option value="">בוחרים</option>' + ['כן', 'לא'].map(function (v) { return '<option' + (supW().elig[k] === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label>' : '') +
      '<p class="hint">זכאות לתקצוב: ' + (sd[k] ? '<b>' + esc(sd[k]) + '</b> (סימן.ה המפקח.ת הפדגוגי.ת)' : 'המפקח.ת הפדגוגי.ת מסמן.ת בשלב שלו.ה') + '.</p>';
  }
  function bizHtml(a) {
    var biz = S.sc.biz || [];
    var hrs = H.entitle('117', { biz: biz }).val;
    var h = '<div class="bizbox"><b>עסקים בית ספריים מאושרים:</b>' + (biz.length ? '<ul>' + biz.map(function (b) { return '<li>' + esc(b.kind) + ' · ' + esc(b.megama) + (b.name ? ' · ' + esc(b.name) : '') + (b.appr ? ' · <b>' + esc(b.appr) + '</b>' : ' · <span class="muted">לא אושר</span>') + '</li>'; }).join('') + '</ul>' : ' <span class="muted">אין לבית הספר עסק מאושר.</span>') + '</div>';
    /* מיטל, 9.12.26: ההיקף המבוקש = השעות שאושרו בטבלה */
    h += '<div class="f"><span>ההיקף המבוקש</span><div class="autov">' + (hrs ? hrs + ' ש"ש <small>(כפי שאושר)</small>' : '<span class="muted">אין שעות מאושרות</span>') + '</div></div>';
    h += '<h3>טופס הגשת מועמדות · מודל תעסוקה פנים בית ספרי</h3><div class="grid2">' +
      fld('המגמה המוצעת', 'megama', a.megama) + fld('שם רכז.ת החניכות', 'apprCoord', a.apprCoord) +
      fld('שם הרכז.ת העסקי.ת', 'bizCoord', a.bizCoord) + fld('מספר התלמידים במגמה', 'nStudents', a.nStudents) +
      fld('אחוז חניכות במגמה', 'pct', a.pct) +
      '<label class="f"><span>המודל</span>' + sel('data-k="model"', [['', 'בוחרים']].concat(MODELS.map(function (m) { return [m, m]; })), a.model) + '</label>' +
      (a.model === 'אחר' ? fld('איזה מודל', 'modelOther', a.modelOther) : '') + '</div>' +
      fld('1. מה אתגרי החניכות המרכזיים במגמה כיום? כיצד בית הספר מתמודד איתם?', 'q1', a.q1, '', true) +
      fld('2. האם יש ניסיון קודם במגמה בעבודה עם פרויקטים יזמיים / עסקיים / קהילתיים? פרטו', 'q2', a.q2, '', true) +
      fld('3. אילו משאבים קיימים (פיזיים, טכנולוגיים, קשרים) יכולים לתמוך בהצלחה של פעילות עסקית?', 'q3', a.q3, '', true) +
      fld('4. הסבירו את מודל החניכות הרצוי ואת הבחירה בו', 'detail', a.detail, '', true) +
      fld('5. הצעה לתכנית: תיאור, מוצרים / שירותים, היקף החניכים בשכר, לקוחות, יתרון תחרותי והזדמנויות', 'q5', a.q5, '', true) +
      '<p class="hint">6. המלצת הפיקוח המקצועי על התאמת המגמה (חובה) — ממולאת על ידי המפקח.ת המקצועי.ת בהצהרה שלו.ה, אחרי השליחה. תנאי סף: סדנה מצוידת וצוות מקצועי מיומן.</p>' +
      '<div class="grid2">' + fld('שם המגיש.ה', 'submitter', a.submitter) + fld('תפקיד', 'subRole', a.subRole) + fld('נייד', 'phone', a.phone) + fld('דואל', 'mail', a.mail) + '</div>' +
      '<label class="check"><input type="checkbox" data-k="commit"' + (a.commit ? ' checked' : '') + dis() + '><span><b>בית הספר מתחייב לתנאי המודל</b><small>לפחות 10 תלמידים, 150 שעות חניכות בשכר לכל תלמיד.ה בשנה, מנהל.ת עסקי.ת והשתתפות בוועדות ההיגוי (נספחים ג\'–ד\')</small></span></label>';
    return h;
  }
  function actBody(k, a) {
    var h = '';
    trainFix(k);
    if (k === '110') h += '<label class="f"><span>הזכאות (מסמנים מתוך הרשימה)</span>' + sel('data-k="kind"', [['', 'בוחרים']].concat(KIND110), a.kind) + '</label>';
    if (k === '114') h += fld('שם רב בית הספר', 'rabbi', a.rabbi);
    if (k === '118' || k === '119') h += coordHtml(k, a);
    if (k === 'tik') h += '<div class="grid2">' + fld('שם רכז.ת התקשוב', 'coord', a.coord) + '<div class="f"><span>תוספת השעות</span><div class="autov">' + esc(H.check('tik', a, hoursCtx()).text) + '</div></div></div><div class="grid2">' + trainSel(a, k) + '</div>';
    if (k === '117') h += canEdit() ? bizHtml(a) : actReview('117', a);   /* קריאה בלבד: התצוגה המתומצתת */
    if (k === '101') h += olimCntHtml(a);
    if (ROWS[k]) h += rowsHtml(k, a);
    if (k !== '117') h += fld('הערות / פירוט נוסף', 'detail', a.detail, '', true);
    if (!ROWS[k] && ['118', '119', '117', 'tik'].indexOf(k) < 0) h += fld('היקף מבוקש', 'amount', a.amount, 'למשל: 18 ש"ש');
    return h;
  }
  /* 101 (מיטל, 9.12.26): 1. כמה עולים בכל קבוצה — מזה השעות; 2. פירוט התלמידים */
  function olimCntHtml(a) {
    var c = a.cnt || {};
    return '<h3>1. כמה עולים יש בבית הספר</h3><div class="olimc">' + OLIM.map(function (o) {
      return '<label class="f"><span>' + esc(o[1]) + '</span><input class="num" inputmode="numeric" data-c="' + o[0] + '" value="' + esc(c[o[0]] != null ? c[o[0]] : '') + '"' + dis() + '></label>';
    }).join('') + '</div><h3>2. פירוט התלמידים</h3>';
  }
  /* 106: החישוב הסופי — סך התקציב בטבלה מול הזכאות בש"ח */
  function sal106Html(a) {
    var e = H.check('106', a, hoursCtx());
    if (e.val == null || e.req == null) return '';
    var diff = e.val - e.req;
    return '<table class="grid sumt"><tbody><tr><td>הזכאות</td><td class="n">' + esc(H.fmt(e.val, e.unit)) + '</td></tr><tr><td>סה"כ בטבלה</td><td class="n">' + esc(H.fmt(e.req, e.unit)) + '</td></tr></tbody>' +
      '<tfoot><tr class="' + (diff < 0 ? 'neg' : '') + '"><td>' + (diff < 0 ? 'חריגה' : 'יתרה') + '</td><td class="n">' + esc(H.fmt(Math.abs(diff), e.unit)) + '</td></tr></tfoot></table>';
  }
  /* 110/113/114 רק לבתי ספר שזכאים להם (מיטל, 9.12.26). בית הספר לדוגמה רואה הכול.
     110: בצמיחה לפי הרשימה, או קטן (עד 100), או שכבר סומן בצמיחה בפרטים (הרשימה כוללת רק את מי שנפתחו בתשפ"ז) */
  function actShown(k) {
    var el = S.sc.elig || {};
    if (el.demo) return true;
    if (k === '110') { var n = fcBase(); return !!(el.growing || S.d.tags.growing || (n && n <= 100)); }
    if (k === '113') return !!el.boarding;
    if (k === '114') return !!el.rabbi;
    return true;
  }
  function actsView(M) {
    var d = S.d, t = d.tags;
    var hint = { '110': t.growing, '113': t.boarding, '114': t.rabbi };
    var ctx = hoursCtx();
    M.innerHTML = pageHead('פעילויות נוספות', 'מסמנים את הפעילויות המבוקשות, ולכל אחת ממלאים את הטבלה שלה (נספח ג\'). ליד כל פעילות מופיעה הזכאות לפי מסמך ההיערכות, לפי ' + fmtN(ctx.n) + ' תלמידים' + ((S.sc.metrics || {}).novHas ? ' (תכנון המשרד)' : '') + '.') + trainCard() +
      ACT_LIST.filter(function (a) { return actShown(a[0]); }).map(function (a) {
        var on = d.acts[a[0]], k = a[0];
        return '<div class="act' + (on ? ' on' : '') + '" data-a="' + k + '"><label class="check"><input type="checkbox" class="actOn"' + (on ? ' checked' : '') + dis() + '><span><b>' + esc(a[1]) + (k === 'tik' ? '' : ' <span class="muted">(' + k + ')</span>') + '</b><small>' + esc(a[2]) + (hint[k] && !on ? ' · בית הספר מסומן כ' + (k === '110' ? 'בית ספר בצמיחה' : k === '113' ? 'פנימייתי' : 'בית ספר עם תוספת רב') : '') + '</small></span></label>' +
          '<div class="entBox">' + entHtml(k) + '</div>' + (on ? actDecLive(k) : '') +
          (on && S.sc.can.edit && S.sc.supNotes && S.sc.supNotes.acts[k] ? '<div class="actdec no"><b>המפקח.ת הפדגוגי.ת לא ממליץ.ה על הפעילות</b>' + (S.sc.supNotes.acts[k].note ? ' · ' + esc(S.sc.supNotes.acts[k].note) : '') + '</div>' : '') +
          '<div class="more"' + (on ? '' : ' hidden') + '>' + (on ? actBody(k, on) : '') + '</div></div>';
      }).join('') + nextBtns('sal');
    $$('.act').forEach(function (box) {
      var k = box.dataset.a, ent = $('.entBox', box), more = $('.more', box);
      var redraw = function () { more.innerHTML = d.acts[k] ? actBody(k, d.acts[k]) : ''; ent.innerHTML = entHtml(k); };
      $('input.actOn', box).onchange = function () {
        if (this.checked) d.acts[k] = d.acts[k] || { on: true, detail: '', amount: '', rows: ROWS[k] ? [] : undefined }; else delete d.acts[k];
        trainFix(k);
        box.classList.toggle('on', this.checked); more.hidden = !this.checked; redraw(); changed();
      };
      var onField = function (e) {
        var el = e.target, a = d.acts[k]; if (!a) return;
        if (el.dataset.rk) {
          var i = Number(el.dataset.ri); a.rows = a.rows || []; a.rows[i] = a.rows[i] || {}; a.rows[i][el.dataset.rk] = el.value;
        } else if (el.dataset.c) {
          a.cnt = a.cnt || {}; a.cnt[el.dataset.c] = num(el.value.replace(/\D/g, ''));
        } else if (el.dataset.k) {
          var key = el.dataset.k;
          a[key] = el.type === 'checkbox' ? el.checked : key === 'units' ? num(el.value.replace(/\D/g, '')) : el.value;
          if ((key === 'model' || key === 'trainedPy') && e.type === 'change') { redraw(); changed(); return; }
        } else return;
        ent.innerHTML = entHtml(k); changed();
      };
      more.addEventListener('input', onField);
      more.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') onField(e); });
      more.addEventListener('click', function (e) {
        var a = d.acts[k]; if (!a) return;
        if (e.target.closest('[data-radd]')) { a.rows = a.rows || []; a.rows.push({}); redraw(); changed(); return; }
        var rr = e.target.closest('[data-rrm]'); if (rr) { a.rows.splice(Number(rr.dataset.rrm), 1); redraw(); changed(); }
      });
    });
  }

  /* ===== סיכום לקריאה (גם להדפסה / PDF) ===== */
  function actReview(k, x) {
    var e = H.check(k, x, hoursCtx()), R = ROWS[k];
    var h = '<div class="arev"><b>' + esc(actTitle(k)) + '</b>' + (e.text ? ' · זכאות: <b>' + esc(e.text) + '</b>' : '') + (e.cond ? ' · <span class="tag small">' + COND + '</span>' : '') +
      (e.req != null ? ' · סה"כ בטבלה: ' + esc(H.fmt(e.req, e.unit)) : x.amount ? ' · היקף: ' + esc(x.amount) : '') +
      (e.over ? ' <span class="tag small">' + (k === '106' ? 'חריגה של ' + esc(H.fmt(e.req - e.val, e.unit)) : 'מעל הזכאות') + '</span>' : '');
    var kv = [], sd = (S.sc.supd || {}).elig || {};
    if (k === '110' && x.kind) kv.push(['זכאות', (KIND110.filter(function (z) { return z[0] === x.kind; })[0] || ['', x.kind])[1]]);
    var trKv = ['השתתפות בהשתלמות ב' + S.me.prevYear, x.trainedPy || '—'];
    if (k === 'tik') kv.push(['רכז.ת', x.coord || '—'], trKv);
    if (k === '114' && x.rabbi) kv.push(['רב בית הספר', x.rabbi]);
    if (k === '101' && x.cnt) OLIM.forEach(function (o) { if (x.cnt[o[0]]) kv.push([o[1], x.cnt[o[0]]]); });
    if (k === '118' || k === '119') { kv.push(['רכז.ת', x.coord || '—'], trKv, ['מתחייב.ת להכשרה', x.commitTrain || '—'], ['זכאות לתקצוב (מפקח.ת פדגוגי.ת)', sd[k] || '—'], ['תכנית עבודה', x.plan ? 'מתחייב.ת' : '—']); }
    if (k === '117') {
      /* מיטל, 10.12.26: תצוגה מתומצתת — עיקרי הבקשה בשורה אחת, התשובות הארוכות בלחיצה */
      var biz = S.sc.biz || [], hrs = H.entitle('117', { biz: biz }).val;
      var facts = [['מגמה', x.megama], ['מודל', x.model === 'אחר' ? (x.modelOther || 'אחר') : x.model], ['תלמידים במגמה', x.nStudents], ['אחוז חניכות', x.pct ? x.pct + '%' : ''],
        ['רכז.ת חניכות', x.apprCoord], ['רכז.ת עסקי.ת', x.bizCoord], ['היקף', hrs ? hrs + ' ש"ש' : ''], ['התחייבות לתנאי המודל', x.commit ? 'כן' : 'לא סומן']].filter(function (f) { return f[1]; });
      h += '<div class="bizfacts">' + facts.map(function (f) { return '<span><small>' + esc(f[0]) + '</small><b>' + esc(f[1]) + '</b></span>'; }).join('') + '</div>';
      var qs = [['q1', 'אתגרי החניכות במגמה'], ['q2', 'ניסיון קודם'], ['q3', 'משאבים קיימים'], ['detail', 'המודל והבחירה בו'], ['q5', 'הצעה לתכנית']].filter(function (f) { return x[f[0]]; });
      if (qs.length) h += '<details class="sdet bizq"><summary>התשובות בטופס (' + qs.length + ')</summary><dl class="kv sm">' + qs.map(function (f) { return '<dt>' + esc(f[1]) + '</dt><dd style="white-space:pre-wrap">' + esc(x[f[0]]) + '</dd>'; }).join('') + '</dl>' +
        (x.submitter ? '<p class="muted">הגיש.ה: ' + esc([x.submitter, x.subRole, x.phone, x.mail].filter(Boolean).join(' · ')) + '</p>' : '') + '</details>';
    }
    if (kv.length) h += '<dl class="kv sm">' + kv.map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd style="white-space:pre-wrap">' + esc(p[1]) + '</dd>'; }).join('') + '</dl>';
    if (R && (x.rows || []).some(function (r) { return r && R.cols.some(function (c) { return r[c[0]]; }); })) {
      h += '<div class="tablewrap"><table class="grid sm"><thead><tr>' + (R.fixed ? '<th>נושא</th>' : '') + R.cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        x.rows.map(function (r, i) {
          if (!R.fixed && !R.cols.some(function (c) { return r[c[0]]; })) return '';
          return '<tr>' + (R.fixed ? '<td>' + esc(R.fixed[i].split(':')[0]) + '</td>' : '') + R.cols.map(function (c) { var v = r[c[0]] || ''; if (c[2] === 'olim') v = (OLIM.filter(function (o) { return o[0] === v; })[0] || ['', v])[1]; return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    if (x.detail && k !== '117') h += '<div class="muted" style="white-space:pre-wrap">' + esc(x.detail) + '</div>';
    return h + '</div>';
  }
  var SIGN_ST = { ok: 'אושר', wait: 'ממתין', no: 'הוחזר', stale: 'צריך אישור מחדש (התכנון השתנה)' };
  function signsList(withForms) {
    var s = S.sc, it = s.signs.items;
    if (!it.length) return '<p class="muted">אין אישורים.</p>';
    return '<div class="tablewrap"><table class="grid"><thead><tr><th>מה</th><th>מי</th><th>מצב</th><th>פירוט</th></tr></thead><tbody>' + it.map(function (x) {
      var who = x.who.join(', ') || x.whoName || '', missing = !x.who.length;
      var dt = x.data || {}, det = [];
      if (x.kind === 'prof' && x.state === 'ok') { det.push('סדנה: ' + (dt.shop || '—')); if (dt.safety) det.push('ציוד ובטיחות: ' + dt.safety); det.push('מצבת מורים: ' + (dt.teachers || '—')); if (dt.certified) det.push('הסמכה: ' + dt.certified); if (dt.shortage) det.push('חוסר: ' + dt.shortage); if (dt.biz) det.push('המלצה לעסק בית ספרי: ' + dt.biz); }
      if (x.kind === 'newmeg' && dt.res) det.push(dt.res);
      if (dt.note) det.push(dt.note);
      if (x.state === 'no' && dt.reason) det.push('סיבה: ' + dt.reason);
      return '<tr><td>' + esc(signLbl(x)) + '</td>' +
        '<td>' + (who ? esc(who) : '—') + (missing ? ' <span class="tag small">' + (who ? 'לא במערכת' : x.kind === 'prof' || x.kind === 'newmeg' || x.kind === 'ther' ? 'אין מפקח.ת' : 'לא הוגדר') + '</span>' : '') + (x.by ? '<div class="muted">' + esc(x.by) + ' · ' + esc(fmtAt(x.at)) + '</div>' : '') + '</td>' +
        '<td><span class="tag ' + (x.state === 'ok' ? 'grow' : x.state === 'wait' ? '' : 'small') + '">' + esc(SIGN_ST[x.state]) + '</span>' + (!x.block && x.state !== 'ok' ? '<div class="muted" style="font-size:.78rem">לא עוצר את השרשרת</div>' : '') + '</td>' +
        '<td style="white-space:pre-wrap;font-size:.82rem">' + esc(det.join('\n')) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  /* לכל שכבה: כמה יש היום (נוכחות נובמבר) וכמה שובצו בכיתות. אופק תעסוקתי בשורה נפרדת, מחוץ לסה"כ */
  function gradesTable() {
    var sum = S.sc.summary, me = S.me, mt = S.sc.metrics || {}, g9 = mt.novg || {};
    var cls = function (n, c) { return c ? '<span dir="rtl">' + fmtN(n) + ' <small class="muted">' + (c === 1 ? 'בכיתה אחת' : 'ב-' + c + ' כיתות') + '</small></span>' : '—'; };
    var now = function (v) { return v == null || v === '' ? '—' : fmtN(v); };
    return '<div class="tablewrap"><table class="grid"><thead><tr><th>שכבה</th><th class="n">תלמידים היום<br><small>נוכחות נובמבר, ' + esc(me.prevYear) + '</small></th><th class="n">שובצו בכיתות<br><small>' + esc(me.year) + '</small></th></tr></thead><tbody>' +
      GRADES.map(function (g) { var b = sum.byGrade[g]; return '<tr><td>' + g + '\'</td><td class="n">' + now(g9[g]) + '</td><td class="n">' + cls(b.n, b.classes) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>סה"כ</td><td class="n">' + (mt.novHas ? fmtN(mt.nov) : '—') + '</td><td class="n">' + cls(sum.total, sum.classes - sum.ofekClasses) + '</td></tr>' +
      (sum.ofekClasses || mt.nov64 ? '<tr class="ofekrow"><td>אופק תעסוקתי<br><small>לא נספר בסה"כ</small></td><td class="n">' + now(mt.nov64 || '') + '</td><td class="n">' + cls(sum.ofek, sum.ofekClasses) + '</td></tr>' : '') + '</tfoot></table></div>';
  }
  function chainHtml() {
    var s = S.sc, h = '';
    if (s.rec) h += '<dt>המלצת המפקח.ת הפדגוגי.ת</dt><dd style="white-space:pre-wrap">' + ((s.supd || {}).against ? '<span class="tag small">לא ממליץ.ה</span> ' : '<span class="tag grow">ממליץ.ה</span> ') + esc(s.rec) + '</dd>';
    if (s.net) h += '<dt>חתימת הרשת</dt><dd>' + esc(s.net.name) + ' · ' + esc(fmtAt(s.net.at)) + (s.net.sig && /^data:image\/png;base64,/.test(s.net.sig) ? '<div><img class="sigimg" src="' + esc(s.net.sig) + '" alt="חתימת הרשת"></div>' : '') + (s.net.note ? '<div class="muted">' + esc(s.net.note) + '</div>' : '') + '</dd>';
    if (s.vaada) h += '<dt>ועדת תכנון תקציבים ונוער</dt><dd>' + vaadaTag(s.vaada.res) + (s.vaada.date ? ' · מועד הוועדה: ' + esc(s.vaada.date) : '') + (s.vaada.note ? '<div style="white-space:pre-wrap">' + esc(s.vaada.note) + '</div>' : '') + '</dd>';
    /* המספר המאושר נקבע מתחיה והלאה; לפני כן הוא רק העתק של התכנון */
    if (s.approvedN != null && ['vaada', 'fin', 'done'].indexOf(s.status) > -1) h += '<dt>מספר תלמידים מאושר</dt><dd>' + fmtN(s.approvedN) + (s.status === 'done' ? ' (סופי)' : '') + '</dd>';
    return h ? '<div class="card"><h2>חתימה, המלצה והחלטה</h2><dl class="kv">' + h + '</dl></div>' : '';
  }
  function reviewHtml() {
    var d = S.d, s = S.sc, sum = s.summary, me = S.me;
    var h = '<div class="review">';
    h += '<div class="print-only"><h1>תכנון ' + esc(me.year) + ' · ' + esc(s.school.name) + '</h1><p>סמל ' + esc(s.school.semel) + ' · רשת ' + esc(s.school.network) + ' · מפקח.ת: ' + esc(s.school.sups.join(', ')) + ' · שלב: ' + esc((s.stages.filter(function (x) { return x.key === s.status; })[0] || {}).label || '') + '</p></div>';
    h += metricsCard(true);
    h += diffCard() + chainHtml();
    var tg = tagsHtml(d).map(function (x) { return x.replace(/<[^>]+>/g, ''); });
    h += '<div class="card"><h2>תכנון ' + esc(me.year) + ' לפי שכבות</h2>' + (tg.length ? '<p>סימונים: ' + esc(tg.join(' · ')) + '</p>' : '') + gradesTable();
    if (s.netView) return h + '</div></div>';
    h += (d.note ? '<p><b>הערות:</b> ' + esc(d.note) + '</p>' : '') + '<h3>כיתות ומגמות</h3>' + classesTableHtml() + '</div>';
    if ((d.newMegs || []).length) h += '<div class="card"><h2>בקשה לפתיחת מגמה חדשה</h2>' + d.newMegs.map(function (x, i) { return newMegReview(x) + megDecHtml(i); }).join('') + '</div>';
    var acts = ACT_LIST.filter(function (a) { return d.acts[a[0]]; });
    /* מיטל, 9.12.26: המפקח.ת הפדגוגי.ת מתייחס.ת לכל פעילות נוספת בנפרד, עם הערות */
    var sda = (s.supd || {}).acts || {};
    h += '<div class="card"><h2>פעילויות נוספות</h2>' + (acts.length ? acts.map(function (a) {
      var k = a[0], x = sda[k];
      return actReview(k, d.acts[k]) + (x ? '<div class="actdec ' + (x.res === 'מאושר' ? 'yes' : 'no') + '"><b>המפקח.ת הפדגוגי.ת: ' + esc(recLbl(x.res)) + '</b>' + (x.note ? ' · ' + esc(x.note) : '') + '</div>' : '');
    }).join('') : '<p class="muted">לא נבחרו פעילויות.</p>') + '</div>';
    h += '<div class="card"><h2>סלים וחינוך מיוחד</h2>' + salSumHtml() +
      '<details class="sdet"><summary>פירוט הסלים</summary>' + salDetHtml() + '</details>' +
      '<h3>חינוך מיוחד <span class="tag q">? לדיון</span></h3>' + spedHtml() + (spedCalc().room < 0 && d.sped.why ? '<p>נימוק: ' + esc(d.sped.why) + '</p>' : '') + signInfo('ther') + '</div>';
    if (s.status !== 'draft') h += '<div class="card"><h2>אישורים</h2>' + signsList() + '</div>';
    if (d.decl && d.decl.name) h += '<div class="card"><h2>הצהרת המנהל.ת</h2><p>' + esc(d.decl.name) + ' מאשר.ת שהתכנון נבנה לפי הנחיות המינהל, שכל הנתונים נכונים ומבוססים על נתוני אמת, ושהתכנון עומד במסגרת התקציב והקריטריונים.</p></div>';
    return h + '</div>';
  }
  /* מצב האישור (טיפולי / אופק / עולים / סלים) ליד הנושא עצמו, כדי שרואים אותו במקום (מיטל, 9.12.26) */
  function signInfo(kind) {
    var s = S.sc, x = ((s.signs || {}).items || []).filter(function (i) { return i.kind === kind; })[0], K = KIND[kind];
    if (!x || s.status === 'draft') return '';
    var dt = x.data || {}, who = x.by || (x.who || []).join(', ') || x.whoName || '';
    if (x.state === 'ok') return '<div class="actdec yes"><b>אישור ' + esc(K.what) + ': אושר</b>' + (who ? ' · ' + esc(who) : '') + (x.at ? ' · ' + esc(fmtAt(x.at)) : '') + (dt.note ? '<div>' + esc(dt.note) + '</div>' : '') + '</div>';
    if (x.state === 'no') return '<div class="actdec no"><b>אישור ' + esc(K.what) + ': הוחזר</b>' + (who ? ' · ' + esc(who) : '') + (dt.reason ? ' · ' + esc(dt.reason) : '') + '</div>';
    return '<div class="actdec info"><b>אישור ' + esc(K.what) + ':</b> ' + esc(SIGN_ST[x.state] || 'ממתין') + (who ? ' · ' + esc(who) : '') + '</div>';
  }
  /* אישור העולים (מיטל, 27.12.26): השרת קובע אם הוא חלק משלב האישורים (OLIM_SIGN). כשלא, מוצג מתי יינתן */
  function olimInfo() {
    var on = ((S.sc.signs || {}).items || []).some(function (i) { return i.kind === 'olim'; });
    return on ? signInfo('olim') : '<div class="actdec info olimJuly"><b>אישור שעות העולים יינתן ביולי.</b> בשלב הזה רק כותבים כמה עולים יש.</div>';
  }
  /* לאן התכנון עובר אחרי כל האישורים: לרשת, או ישר למפקח.ת אם הרשת כבר חתמה */
  function nextAfterSigns() { return S.sc.toMateh ? 'לרכזת הוועדה' : S.sc.toNet ? 'לחתימת הרשת' : 'למפקח.ת הפדגוגי.ת'; }
  /* ===== סיכום קריא (מיטל, 10.12.26: "לא מסודר ולא קריא"): שורת מספרים, כרטיס לכל לשונית, הפירוט מקופל ===== */
  function scard(k, title, line, body, extra) {
    var isSec = SUP_SECS.some(function (x) { return x[0] === k; }), r = isSec ? secOf(k) : null, sm = supMode(), showDec = isSec && (sm || ((S.sc.supd || {}).sec));
    return '<div class="card scard"><div class="shead"><h2>' + esc(title) + '</h2>' + (showDec ? secTag(r) : '') +
      (sm && isSec ? '<a class="sedit noprint" href="#s/' + S.sc.school.semel + '/' + k + '">' + (r ? 'לשינוי ההמלצה' : 'להמלצה') + '</a>' : '') + '</div>' +
      (r && r.note ? '<div class="snote"><b>' + (sm ? 'ההערה שלך' : 'הערת המפקח.ת הפדגוגי.ת') + ':</b> ' + esc(r.note) + '</div>' : '') +
      '<div class="sline">' + line + '</div>' + (extra || '') +
      (body ? '<details class="sdet"><summary>לפרטים</summary>' + body + '</details>' : '') + '</div>';
  }
  function classesTableHtml() {
    var d = S.d;
    if (!d.classes.length) return '<p class="muted">אין כיתות.</p>';
    return '<div class="tablewrap"><table class="grid"><thead><tr><th>כיתה</th><th>מגמות</th><th class="n">תלמידים</th></tr></thead><tbody>' +
      d.classes.map(function (r) {
        var isSmall = isSmallRow(r);
        return '<tr' + (isSmall ? ' style="background:var(--brickBg)"' : '') + '><td>' + esc(r.grade) + '\'' + esc(r.num) + '</td><td>' + esc((r.megamot || []).join(' + ') || r.megama) +
          (r.ofek ? ' <span class="tag ofek">אופק תעסוקתי · מסלול 64</span>' : '') +
          (isSmall ? '<div><span class="tag small">מתחת ל-' + minFor(r.grade) + '</span> ' + esc(r.why) + '</div>' : '') + '</td><td class="n">' + fmtN(r.n) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function summaryCards(top) {
    var d = S.d, s = S.sc, sum = s.summary, me = S.me, mt = s.metrics || {}, sp = spedCalc(), sm = supMode(), w = sm ? supW() : null, sd = s.supd || {};
    var h = '<div class="review sumv">';
    h += '<div class="print-only"><h1>תכנון ' + esc(me.year) + ' · ' + esc(s.school.name) + '</h1><p>סמל ' + esc(s.school.semel) + ' · רשת ' + esc(s.school.network) + ' · מפקח.ת: ' + esc(s.school.sups.join(', ')) + ' · שלב: ' + esc((s.stages.filter(function (x) { return x.key === s.status; })[0] || {}).label || '') + '</p></div>';
    h += '<div class="card nums">' +
      '<div><span>תכנון המשרד</span><b>' + (mt.novHas ? fmtN(mt.novTotal) : '—') + '</b></div>' +
      '<div' + (planLeft() < 0 ? ' class="hot"' : '') + '><span>שובצו בכיתות</span><b>' + fmtN(sum.total) + '</b><small>ב-' + fmtN(sum.classes - sum.ofekClasses) + ' כיתות</small></div>' +
      (sum.ofekClasses ? '<div><span>אופק תעסוקתי</span><b>' + fmtN(sum.ofek) + '</b><small>לא נספר בסה"כ</small></div>' : '') +
      '<div' + (sp.room !== '' && sp.room < 0 ? ' class="hot"' : '') + '><span>חינוך מיוחד</span><b>' + (sp.now === '' ? '—' : fmtN(sp.now)) + '</b><small>מותר עד ' + fmtN(sp.cap) + '</small></div></div>';
    if (sm) h += supDecideCard();
    if (top) h += top;
    h += diffCard() + chainHtml();
    var ok = function (on, txt) { return ' · <span class="' + (on ? 'okt' : 'opent') + '">' + txt + '</span>'; };
    /* פרטי בית ספר */
    var tg = tagsHtml(d).map(function (x) { return x.replace(/<[^>]+>/g, ''); });
    h += scard(null, 'פרטי בית ספר', tg.length ? esc(tg.join(' · ')) : 'אין סימונים', '', d.note ? '<p class="snote2"><b>הערות המנהל.ת:</b> ' + esc(d.note) + '</p>' : '');
    /* מדדים ושכבות */
    h += scard(null, 'מדדים ותכנון המשרד', 'תכנון המשרד <b>' + (mt.novHas ? fmtN(mt.novTotal) : '—') + '</b> · שובצו בכיתות <b>' + fmtN(sum.total) + '</b>',
      metricsCard(true) + '<h3>לפי שכבות</h3>' + gradesTable());
    /* כיתות ומגמות */
    var smallN = sum.small.length, smallOk = sm ? sum.small.filter(function (i) { return (w.small || []).indexOf(i) > -1; }).length : 0;
    h += scard('classes', 'כיתות ומגמות', '<b>' + fmtN(sum.classes - sum.ofekClasses) + '</b> כיתות · <b>' + fmtN(sum.total) + '</b> תלמידים' +
      (smallN ? ' · <span class="tag small">' + (smallN === 1 ? 'כיתה קטנה אחת' : smallN + ' כיתות קטנות') + '</span>' + (sm ? ok(smallOk === smallN, 'אישרת ' + smallOk + ' מתוך ' + smallN) : '') : '') +
      (ofekN() ? ' · אופק תעסוקתי: <b>' + fmtN(ofekN()) + '</b> תלמידים' : ''),
      classesTableHtml(), signInfo('ofek'));
    /* בקשה לפתיחת מגמה חדשה: ההמלצה וההחלטה ליד כל בקשה */
    var nm = d.newMegs || [];
    if (nm.length) h += scard(null, 'בקשה לפתיחת מגמה חדשה', nm.map(function (x) { return '<b>' + esc(x.megama || '—') + '</b>'; }).join(' · '),
      nm.map(function (x) { return newMegReview(x); }).join(''), nm.map(function (x, i) { return megDecHtml(i); }).join(''));
    var spOver = sp.room !== '' && sp.room < 0;
    /* פעילויות נוספות */
    var acts = ACT_LIST.filter(function (a) { return d.acts[a[0]]; }), dec = sm ? w.acts : (sd.acts || {});
    var nYes = acts.filter(function (a) { return (dec[a[0]] || {}).res === 'מאושר'; }).length, nNo = acts.filter(function (a) { return (dec[a[0]] || {}).res === 'לא מאושר'; }).length;
    /* על שעות העולים (101) אין המלצה של הפדגוגי.ת: מאשרת אותן דורית */
    var nWait = acts.filter(function (a) { return a[0] !== '101' && !dec[a[0]]; }).length;
    h += scard('acts', 'פעילויות נוספות', acts.length ? '<b>' + acts.length + '</b> ' + (acts.length === 1 ? 'פעילות' : 'פעילויות') + (nYes ? ' · <span class="okt">' + nYes + ' מומלצות</span>' : '') + (nNo ? ' · <span class="opent">' + nNo + ' לא מומלצות</span>' : '') +
      (sm && nWait ? ' · <span class="opent">' + nWait + ' ממתינות להמלצתך</span>' : '') : 'לא נבחרו פעילויות',
      acts.map(function (a) {
        var k = a[0], x = dec[k];
        return actReview(k, d.acts[k]) + (k === '117' ? bizRecHtml() : k === '101' ? olimInfo() : '') +
          (x ? '<div class="actdec ' + (x.res === 'מאושר' ? 'yes' : 'no') + '"><b>' + (sm ? 'ההמלצה שלך' : 'המפקח.ת הפדגוגי.ת') + ': ' + esc(recLbl(x.res)) + '</b>' + (x.note ? ' · ' + esc(x.note) : '') + '</div>' : '');
      }).join(''));
    /* כל הסלים וחינוך מיוחד (מיטל, 21.12.26: באותו דף) */
    var slt = salTotals(), taf = tafEnt();
    h += scard(null, 'סלים וחינוך מיוחד', (taf.val != null ? 'סל תפעולי <b>₪' + fmtN(taf.val) + '</b> · ' : '') + 'סל תוכניות <b>₪' + fmtN(slt.total) + '</b> מתוך זכאות ₪' + fmtN(slt.ent) +
      (slt.nChg ? ' · <span class="opent">' + (slt.nChg === 1 ? 'פרק אחד שונה' : slt.nChg + ' פרקים שונו') + '</span>' : ' · ללא שינוי מתשפ"ז') +
      ' · סל חומרים <b>₪' + fmtN(salMat().total) + '</b> · חינוך מיוחד: <b>' + (sp.now === '' ? '—' : fmtN(sp.now)) + '</b> מתוך <b>' + fmtN(sp.cap) + '</b> מותרים' +
      (spOver ? ' · <span class="tag small">חריגה של ' + fmtN(-sp.room) + '</span>' : ''),
      salDetHtml() + '<h3>חינוך מיוחד</h3>' + spedHtml() + (spOver && d.sped.why ? '<p>נימוק המנהל.ת: ' + esc(d.sped.why) + '</p>' : ''), signInfo('sal') + signInfo('ther'));
    if (s.rolesView && rolesCur().length) h += scard(null, 'בעלי תפקידים', '<b>' + rolesCur().length + '</b> בעלי תפקידים' + (d.roles ? '' : ' · מהנספח שהוגש, עוד לא עודכן'), rolesTableHtml());
    if (s.status !== 'draft') {
      var it = s.signs.items, nOk = it.filter(function (x) { return x.state === 'ok'; }).length;
      h += scard(null, 'אישורים', '<b>' + nOk + '</b> מתוך <b>' + it.length + '</b> אושרו', signsList());
    }
    if (d.decl && d.decl.name) h += '<div class="card scard"><div class="shead"><h2>הצהרת המנהל.ת</h2></div><div class="sline">' + esc(d.decl.name) + ' מאשר.ת שהתכנון נבנה לפי הנחיות המינהל, שכל הנתונים נכונים ומבוססים על נתוני אמת, ושהתכנון עומד במסגרת התקציב והקריטריונים.</div></div>';
    return h + '</div>';
  }
  /* ההמלצה של המפקח.ת הפדגוגי.ת — למעלה, אחרי שורת המספרים. שלוש אפשרויות (מיטל, 21.12.26):
     ממליץ.ה → רכזת הוועדה · לא ממליץ.ה → ממשיך לוועדה עם הנימוק · החזרה למנהל.ת */
  function supDecideCard() {
    var w = supW(), open = S.sc.supOpen || [], sch = S.sc.school.semel;
    var no = SUP_SECS.filter(function (x) { return (w.sec[x[0]] || {}).res === 'לא מאשר.ת'; });
    /* אין מפקח.ת מקצועי.ת למגמה, וסומן "לא מאשר.ת": רק החזרה למנהל.ת */
    var mno = (S.sc.megRec || []).map(function (rc) { return (w.megs || {})[rc.key]; }).filter(function (g) { return g && g.res === MEG_APR[1]; });
    /* ההערות שכבר נכתבו ב"לא ממליץ.ה" ממולאות מראש */
    var noText = !no.length ? '' : no.map(function (x) { return x[1] + ': ' + w.sec[x[0]].note; }).concat(Object.keys(w.acts).filter(function (k) { return w.acts[k].res === 'לא מאושר'; }).map(function (k) { return actTitle(k) + ': ' + (w.acts[k].note || 'לא ממליץ.ה'); })).join('\n');
    if (mno.length) noText = (noText ? noText + '\n' : '') + mno.map(function (g) { return 'פתיחת מגמת ' + g.megama + ': ' + g.note; }).join('\n');
    var h = '<div class="card now supdec"><h2>ההמלצה שלך</h2>';
    if (mno.length) h += '<div class="bad">סימנת "לא מאשר.ת" על פתיחת מגמה, ולכן התכנון חוזר למנהל.ת לעדכון. ההערות שלך כבר מולאו.</div>';
    else if (no.length) h += '<div class="bad">סימנת "לא ממליץ.ה" ב' + no.map(function (x) { return '"' + esc(x[1]) + '"'; }).join(', ') + '. אפשר להחזיר למנהל.ת לתיקון, או להעביר לוועדה עם "לא ממליץ.ה". ההערות שלך כבר מולאו.</div>';
    else if (open.length) h += '<div class="warn"><b>לפני "ממליץ.ה" חסר:</b><ul>' + open.map(function (o) { return '<li><a href="#s/' + sch + '/' + o.sec + '">' + esc(o.what) + '</a></li>'; }).join('') + '</ul></div>';
    else h += '<div class="good">סימנת המלצה בכל הלשוניות, וכל החריגות אושרו.</div>';
    if (!mno.length) h += '<label class="f"><span>נימוק ההמלצה (חובה בהעברה לוועדה)</span><textarea id="dRec" rows="' + (noText ? 3 : 2) + '" placeholder="יוצג לרכזת הוועדה ולוועדת תכנון תקציבים ונוער">' + esc(noText) + '</textarea></label>';
    h += '<label class="f"><span>סיבת ההחזרה למנהל.ת (רק אם מחזירים)</span><textarea id="dR" rows="' + (noText ? 3 : 2) + '">' + esc(noText) + '</textarea></label>';
    h += '<div class="btns">' + (no.length || mno.length ? '' : '<button type="button" class="btn ok" id="dOk"' + (open.length ? ' disabled' : '') + '>ממליץ.ה · העברה לרכזת הוועדה</button>') +
      (mno.length ? '' : '<button type="button" class="btn no" id="dAg">לא ממליץ.ה · העברה לרכזת הוועדה</button>') +
      '<button type="button" class="btn no" id="dNo">החזרה למנהל.ת</button>' + printBtn() + '</div>' +
      (mno.length ? '' : '<p class="hint">בהעברה לרכזת הוועדה התכנון ממשיך לוועדה עם ההמלצה והנימוק שלך, והוועדה מחליטה.</p>') + '</div>';
    return h;
  }
  function bindSupDecide() {
    var sch = S.sc.school.semel;
    bindPrint();
    var send = function (body, q, done) {
      if (!confirm(q)) return;
      var bs = $$('#dOk,#dAg,#dNo'), was = bs.map(function (b) { return b.disabled; });
      bs.forEach(function (b) { b.disabled = true; });
      api('decide', body).then(function (r) {
        bs.forEach(function (b, i) { b.disabled = was[i]; });
        if (!r.ok) { toast(errText(r.error)); if (r.error === 'changed') { S.loadedAt = 0; route(); } return; }
        toast(done); S.loadedAt = 0; S.board = null; location.hash = '#s/' + sch;
      });
    };
    var pass = function (against) {
      var rec = $('#dRec').value.trim();
      if (!rec) { toast(ERR.norec); $('#dRec').focus(); return; }
      send({ semel: sch, ok: true, against: against, stage: 'sup', rec: rec }, against ? 'להעביר את התכנון לרכזת הוועדה עם "לא ממליץ.ה"?' : 'להעביר את התכנון לרכזת הוועדה עם "ממליץ.ה"?', 'ההמלצה נשמרה והתכנון הועבר לרכזת הוועדה');
    };
    if ($('#dOk')) $('#dOk').onclick = function () { pass(false); };
    if ($('#dAg')) $('#dAg').onclick = function () { pass(true); };
    $('#dNo').onclick = function () {
      var reason = $('#dR').value.trim();
      if (!reason) { toast(ERR.noreason); $('#dR').focus(); return; }
      send({ semel: sch, ok: false, stage: 'sup', reason: reason }, 'להחזיר את התכנון למנהל.ת?', 'הוחזר למנהל.ת');
    };
  }
  function printBtn() { return '<button type="button" class="btn ghost noprint" id="printBtn">' + ic('print') + 'הדפסה / PDF</button>'; }
  function bindPrint() { var b = $('#printBtn'); if (b) b.onclick = function () { window.print(); }; }

  /* ===== סיכום ושליחה / החלטה ===== */
  function declHtml() {
    var dc = S.d.decl || (S.d.decl = { a: false, b: false, c: false, name: '' });
    var c = function (k, t) { return '<label class="check"><input type="checkbox" class="decl" data-k="' + k + '"' + (dc[k] ? ' checked' : '') + '><span><b>' + t + '</b></span></label>'; };
    return '<div class="card"><h2>הצהרת מנהל.ת בית הספר</h2><p class="hint">אני הח"מ מאשר.ת כי:</p>' +
      c('a', 'הצעת התכנון נבנתה בהתאם להנחיות המינהל') + c('b', 'כל הנתונים נכונים ומבוססים על נתוני אמת') + c('c', 'התכנון עומד במסגרת התקציב והקריטריונים שנקבעו') +
      '<label class="f"><span>שם המנהל.ת</span><input id="declName" value="' + esc(dc.name) + '"></label></div>';
  }
  /* כפתור השליחה: אחרי החזרה — לאן זה יחזור (מיטל, 10.12.26) */
  function sendTxt() {
    var rt = S.sc.ret;
    if (!rt) return 'שליחה לאישורים המקצועיים';
    /* היעד נקבע בשרת לפי מה שהשתנה, אז בכפתור רק "שליחה חוזרת"; ההסבר מופיע מעליו */
    return 'שליחה חוזרת';
  }
  function sendView(M, again) {
    var s = S.sc, sch = s.school;
    /* עדכון של הוועדה שעוד נשמר: מחכים לו, כדי שהסיכום ומספר התלמידים יהיו מעודכנים */
    if (veditOn() && !again && (dirty || saving)) { M.innerHTML = '<p class="muted">שומר…</p>'; flush().then(function () { sendView(M, true); }); return; }
    if (s.can.edit) {
      var miss = s.missing;
      M.innerHTML = pageHead('סיכום ושליחה', 'עוברים על התכנון. אחרי השליחה הוא ננעל ועובר במקביל לכל מי שצריך לאשר. כשכל האישורים מגיעים, מעבירים אותו לחתימת הרשת, ומשם למפקח.ת הפדגוגי.ת ולוועדה.') +
        (miss.length ? '<div class="bad"><b>לפני השליחה חסר:</b><ul>' + miss.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>' : '<div class="good">הכול מולא. נשאר לחתום על ההצהרה ולשלוח.</div>') +
        reviewHtml('') + declHtml() + (s.ret ? '<div class="card now">' + fixListHtml() + '</div>' : '') +
        '<div class="card"><label class="f"><span>הערה (רשות)</span><textarea id="sNote"></textarea></label>' +
        '<div class="btns"><button type="button" class="btn" id="sendBtn"' + (miss.length ? ' disabled' : '') + '>' + ic('send') + sendTxt() + '</button>' + printBtn() + '</div></div>';
      bindPrint();
      $$('.decl').forEach(function (c) { c.onchange = function () { S.d.decl[c.dataset.k] = c.checked; changed(); }; });
      $('#declName').oninput = function () { S.d.decl.name = this.value; changed(); };
      $('#sendBtn').onclick = function () {
        var dc = S.d.decl;
        if (!dc.a || !dc.b || !dc.c || !dc.name.trim()) { toast('מסמנים את שלושת סעיפי ההצהרה וכותבים שם.'); return; }
        if (!confirm('לשלוח את התכנון? אחרי השליחה אי אפשר לערוך, אלא אם הוא מוחזר.')) return;
        var btn = this; btn.disabled = true;
        flush().then(function () { return api('submit', { semel: sch.semel, data: S.d, note: $('#sNote').value }); }).then(function (r) {
          btn.disabled = false;
          if (!r.ok) { toast(r.error === 'missing' ? 'חסר: ' + r.missing.join(', ') : errText(r.error)); return; }
          S.loadedAt = 0; S.board = null;
          if (r.status === 'mateh') { toast('התכנון נשלח שוב לוועדה, דרך רכזת הוועדה'); location.hash = '#s/' + sch.semel; return; }
          if (r.status === 'sup') { toast('התכנון נשלח שוב למפקח.ת הפדגוגי.ת'); location.hash = '#s/' + sch.semel; return; }
          if (r.status === 'net') { toast('התכנון נשלח לחתימת הרשת'); location.hash = '#s/' + sch.semel; return; }
          toast(S.sc.ret ? 'התכנון נשלח שוב, רק למי שצריך לאשר' : 'התכנון נשלח לאישורים המקצועיים'); location.hash = '#s/' + sch.semel + '/signs';
        });
      };
      return;
    }
    if (!s.can.act) {
      M.innerHTML = pageHead('סיכום התכנון', stageText(s.status) || (s.status === 'done' ? 'התכנון אושר סופית.' : '')) + '<div class="btns noprint" style="margin-bottom:10px">' + (s.can.vedit ? '<button type="button" class="btn ghost" data-vedit="1">' + ic('edit') + 'עדכון התכנון לפי הוועדה</button>' : '') + printBtn() + '</div>' + summaryCards();
      bindPrint(); return;
    }
    if (supMode()) {
      M.innerHTML = pageHead('סיכום והמלצה', 'ההמלצה למעלה. מתחת: מה סימנת בכל לשונית, והפירוט המלא בלחיצה על "לפרטים".') + summaryCards();
      bindSupDecide(); return;
    }
    var st = s.status, cur = s.approvedN != null ? s.approvedN : s.summary.total;
    var withN = st === 'mateh' || st === 'vaada' || st === 'fin';
    var backTo = { mateh: 'למפקח.ת הפדגוגי.ת', fin: 'למפקח.ת הפדגוגי.ת' }[st];
    var okTxt = { mateh: 'העברה לוועדת תכנון תקציבים ונוער', fin: 'אישור סופי' }[st];
    var form = '';
    if (st === 'vaada') form += '<div class="grid2"><label class="f"><span>החלטת הוועדה</span>' + '<select id="dRes"><option value="">בוחרים</option>' + VAADA_RES.map(function (v) { return '<option>' + v + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>מועד הוועדה</span><input type="date" id="dDate"></label></div>';
    if (st === 'mateh' && s.vaada && s.vaada.res === 'לא מאושר') form += '<div class="bad"><b>ועדת תכנון תקציבים ונוער לא אישרה:</b> ' + esc(s.vaada.note) + '<br>אפשר להחזיר למפקח.ת הפדגוגי.ת, או להעביר שוב לוועדה.</div>';
    /* בקשה לפתיחת מגמה (מיטל, 22.12.26): הוועדה מחליטה על כל בקשה. לא אושרה = חוזר למנהל.ת (23.12.26) */
    var nmg = (S.d.newMegs || []), megOpt = st === 'vaada' ? MEG_RES : null;
    if (megOpt && nmg.length) form += '<div class="megdec"><h3>בקשה לפתיחת מגמה חדשה</h3><p class="hint">' + 'החלטה על כל בקשה בנפרד. "לא מאושר" על המגמה מחזיר את התכנון למנהל.ת לעדכון, ואחרי העדכון הוא חוזר לוועדה. הפירוט המלא בכרטיס "בקשה לפתיחת מגמה חדשה" למטה.</p>' +
      nmg.map(function (x, i) {
        var prev = ((S.sc.meg || {})[st] || {}).list, pv = prev && prev[i] ? prev[i] : {};
        return megDecHtml(i) + '<div class="grid2"><label class="f"><span>' + esc(x.megama || 'בקשה ' + (i + 1)) + ' · החלטת הוועדה' + '</span><select data-mg="' + i + '"><option value="">בוחרים</option>' +
          megOpt.map(function (v) { return '<option' + (pv.res === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label>' +
          '<label class="f"><span>הערה (חובה כשלא מאושר או בתנאים)</span><input data-mgn="' + i + '" value="' + esc(pv.note || '') + '"></label></div>';
      }).join('') + '</div>';
    if (withN) form += '<label class="f"><span>מספר התלמידים המאושר</span><input class="num" inputmode="numeric" id="dN" value="' + esc(cur) + '"><small>המנהל.ת ביקש.ה ' + fmtN((s.origSum || s.summary).total) + ((s.metrics || {}).novHas ? ' (תכנון המשרד ' + fmtN(s.metrics.novTotal) + ')' : '') + (s.origSum ? ', ואחרי העדכון של הוועדה: ' + fmtN(s.summary.total) : '') + '. משנים רק אם מאשרים מספר אחר.</small></label>';
    form += '<label class="f"><span>' + (st === 'vaada' ? 'הערות הוועדה (חובה כשלא מאושר או מאושר בתנאים)' : 'הערה / סיבה') + '</span><textarea id="dR" placeholder="' + (st === 'vaada' ? '' : 'בהחזרה חובה לכתוב סיבה') + '"></textarea></label>';
    var btns = st === 'vaada' ? '<button type="button" class="btn ok" id="dOk">שמירת החלטת הוועדה</button>'
      : '<button type="button" class="btn ok" id="dOk">' + okTxt + '</button><button type="button" class="btn no" id="dNo">החזרה ' + backTo + '</button>';
    /* מיטל, 10.12.26: למעלה הפעולה הנדרשת והטופס; הסיכום מתחת */
    var vd = s.vaada || {};
    var ask = { mateh: 'לבדוק את הבקשה, ואם היא תקינה להעביר לוועדת תכנון תקציבים ונוער. אם משהו חסר או לא נכון, מחזירים למפקח.ת הפדגוגי.ת עם סיבה. אפשר לעדכן את מספר התלמידים המאושר.' + (nmg.length ? ' בית הספר מבקש גם לפתוח מגמה חדשה. ההמלצות של המפקחים מופיעות בסיכום למטה.' : ''),
      vaada: 'לרשום את החלטת הוועדה: מאושר, מאושר בתנאים או לא מאושר, ואת מועד הוועדה. אם הוועדה קבעה שינויים, קודם מעדכנים אותם בתכנון. "לא מאושר" מחזיר לרכזת הוועדה עם ההערות.',
      fin: 'ועדת תכנון תקציבים ונוער החליטה: ' + (vd.res || 'מאושר') + (vd.note ? ' · ' + vd.note : '') + '. נשאר לאשר סופית את מספר התלמידים, או להחזיר למפקח.ת הפדגוגי.ת עם סיבה.' }[st] || '';
    /* מיטל, 25.12.26: ניסוח מכובד בכותרת */
    var formCard = '<div class="card now decide-top"><h2>' + ({ mateh: 'לבדיקתך ולאישורך', vaada: 'להחלטת הוועדה', fin: 'לאישורך הסופי' }[st] || 'לאישורך') + '</h2>' + (ask ? '<p>' + esc(ask) + '</p>' : '') + form +
      '<div class="btns">' + btns + (s.can.vedit ? '<button type="button" class="btn ghost" data-vedit="1">' + ic('edit') + 'עדכון התכנון לפי הוועדה</button>' : '') + printBtn() + '</div></div>';
    M.innerHTML = pageHead({ mateh: 'בדיקה והעברה לוועדה', vaada: 'החלטת ועדת תכנון תקציבים ונוער', fin: 'אישור סופי' }[st] || 'סיכום התכנון', '') + summaryCards(formCard);
    bindPrint();
    var go = function (ok) {
      var reason = $('#dR').value.trim(), body = { semel: sch.semel, ok: ok, reason: reason, stage: st };
      if (st === 'vaada') {
        body.res = $('#dRes').value; body.date = $('#dDate').value;
        if (!body.res) { toast('בוחרים את החלטת הוועדה.'); return; }
        if (body.res !== 'מאושר' && !reason) { toast('כותבים את הערות הוועדה.'); $('#dR').focus(); return; }
        body.ok = body.res !== 'לא מאושר';
      } else if (!ok && !reason) { toast(ERR.noreason); $('#dR').focus(); return; }
      if (megOpt && nmg.length) {
        var yes = 'מאושר';
        body.meg = nmg.map(function (x, i) { return { res: $('[data-mg="' + i + '"]').value, note: $('[data-mgn="' + i + '"]').value.trim() }; });
        var bad = body.meg.filter(function (m) { return !m.res; })[0], noN = body.meg.filter(function (m) { return m.res && m.res !== yes && !m.note; })[0];
        if (bad) { toast(ERR.megopen); return; }
        if (noN) { toast(ERR.megnote); return; }
      }
      if (withN && $('#dN')) body.approvedN = $('#dN').value;
      if (!confirm(st === 'vaada' ? (body.meg || []).some(function (m) { return m.res === 'לא מאושר'; }) ? 'המגמה לא אושרה, ולכן התכנון חוזר למנהל.ת לעדכון. לשמור?' : 'לשמור את החלטת הוועדה (' + body.res + ')?' : ok ? 'לאשר ולהעביר את התכנון הלאה?' : 'להחזיר את התכנון ' + backTo + '?')) return;
      $$('#dOk,#dNo').forEach(function (b) { b.disabled = true; });
      flush().then(function () { return api('decide', body); }).then(function (r) {
        $$('#dOk,#dNo').forEach(function (b) { b.disabled = false; });
        if (!r.ok) { toast(errText(r.error)); if (r.error === 'changed') { S.loadedAt = 0; route(); } return; }
        toast(st === 'vaada' ? 'ההחלטה נשמרה' : ok ? 'אושר' : 'הוחזר'); S.loadedAt = 0; S.board = null; location.hash = '#s/' + sch.semel;
      });
    };
    $('#dOk').onclick = function () { go(true); };
    if ($('#dNo')) $('#dNo').onclick = function () { go(false); };
  }

  /* חתימה דיגיטלית של הרשת (מיטל, 9.12.26): חותמים באצבע או בעכבר. נשמרת כתמונה קטנה עם שם החותם.ת והמועד */
  var SIG = { drawn: false };
  function sigPadHtml() {
    return '<div class="f"><span>חתימה</span><div class="sigwrap"><canvas id="sigPad" width="520" height="150" aria-label="תיבת חתימה"></canvas>' +
      '<span class="sighint" id="sigHint">חותמים כאן באצבע או בעכבר</span></div>' +
      '<div><button type="button" class="link" id="sigClear">ניקוי החתימה</button></div></div>';
  }
  function bindSigPad() {
    var c = $('#sigPad'); if (!c) return;
    var x = c.getContext('2d'), down = false, last = null;
    SIG.drawn = false;
    x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#13315C';
    var pos = function (e) { var r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
    c.addEventListener('pointerdown', function (e) { down = true; last = pos(e); c.setPointerCapture(e.pointerId); e.preventDefault(); });
    c.addEventListener('pointermove', function (e) {
      if (!down) return;
      var p = pos(e); x.beginPath(); x.moveTo(last.x, last.y); x.lineTo(p.x, p.y); x.stroke(); last = p;
      if (!SIG.drawn) { SIG.drawn = true; $('#sigHint').hidden = true; }
      e.preventDefault();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { c.addEventListener(t, function () { down = false; }); });
    $('#sigClear').onclick = function () { x.clearRect(0, 0, c.width, c.height); SIG.drawn = false; $('#sigHint').hidden = false; };
  }
  function sigData() { var c = $('#sigPad'); return c && SIG.drawn ? c.toDataURL('image/png') : ''; }
  /* ===== הרשת: סיכום כולל + חתימה (מיטל, 9.12.26) ===== */
  function netView(M) {
    var s = S.sc, sch = s.school;
    /* מיטל, 10.12.26: למעלה מה מבקשים מהרשת והחתימה עצמה; הטבלאות מתחת, מקופלות */
    var sum = s.summary, mt = s.metrics || {};
    var nums = '<div class="card nums nums3">' +
      '<div><span>תכנון המשרד ל' + esc(S.me.year) + '</span><b>' + (mt.novHas ? fmtN(mt.novTotal) : '—') + '</b></div>' +
      '<div><span>שובצו בכיתות</span><b>' + fmtN(sum.total) + '</b></div>' +
      '<div><span>אופק תעסוקתי</span><b>' + fmtN(sum.ofek) + '</b><small>לא נספר בסה"כ</small></div></div>';
    var head = '<div class="pagehead"><h1>' + (s.can.act ? 'חתימת הרשת' : 'סיכום לרשת') + '</h1></div>';
    var steps = s.can.act ? '<div class="card now netsign"><h2>לעיונך ולחתימתך</h2>' +
      '<p>לעבור על התכנון של ' + esc(sch.name) + ' ל' + esc(S.me.year) + ', ולחתום בשם הרשת. אחרי החתימה התכנון עובר להמלצת המפקח.ת הפדגוגי.ת. אם משהו לא נכון, מחזירים למנהל.ת עם סיבה.</p>' +
      '<h3>שם וחתימה</h3><label class="f"><span>שם החותם.ת בשם הרשת</span><input id="nSign" value="' + esc(S.me.name || '') + '"></label>' + sigPadHtml() +
      '<label class="f"><span>הערות הרשת (חובה בהחזרה)</span><textarea id="dR" placeholder="בהחזרה למנהל.ת חובה לכתוב סיבה"></textarea></label>' +
      '<div class="btns"><button type="button" class="btn ok" id="dOk">חתימה ואישור</button><button type="button" class="btn no" id="dNo">החזרה למנהל.ת</button>' + printBtn() + '</div></div>'
      : '<div class="btns noprint" style="margin-bottom:10px">' + printBtn() + '</div>';
    M.innerHTML = head + nums + steps +
      '<details class="sdet card netdet"' + (s.can.act ? '' : ' open') + '><summary>לפרטים: מדדי בית הספר ותכנון לפי שכבות</summary>' + reviewHtml('') + '</details>';
    bindPrint();
    if (!s.can.act) return;
    bindSigPad();
    var go = function (ok) {
      var reason = $('#dR').value.trim(), sn = $('#nSign').value.trim();
      if (!ok && !reason) { toast(ERR.noreason); return; }
      if (ok && !sn) { toast(ERR.nosign); return; }
      var sig = ok ? sigData() : '';
      if (ok && !sig) { toast(ERR.nosig); $('#sigPad').scrollIntoView({ block: 'center' }); return; }
      if (!confirm(ok ? 'לחתום ולאשר בשם הרשת?' : 'להחזיר את התכנון למנהל.ת?')) return;
      api('decide', { semel: sch.semel, ok: ok, reason: reason, signName: sn, stage: 'net', sig: sig }).then(function (r) {
        if (!r.ok) { toast(errText(r.error)); return; }
        toast(ok ? 'נחתם' : 'הוחזר'); S.loadedAt = 0; S.board = null; location.hash = '#s/' + sch.semel;
      });
    };
    $('#dOk').onclick = function () { go(true); };
    $('#dNo').onclick = function () { go(false); };
  }

  /* ===== אישורים במקביל: מקצועי, טיפולי, אופק, עולים, סלים ===== */
  var SHOP = [['', 'בוחרים'], ['תקינה', 'תקינה'], ['תקינה בהסתייגות', 'תקינה בהסתייגות'], ['לא תקינה', 'לא תקינה']];
  var TEACH = [['', 'בוחרים'], ['מלאה', 'מלאה'], ['חסרים מורים', 'חסרים מורים']];
  /* ===== סלים (מיטל, 17.12.26) =====
     סל תוכניות: מלא מראש מתשפ"ז (s.sal.base), המנהל.ת מעדכן.ת. שינוי בפרק מסומן.
     סל חומרים: מחושב מהכיתות לפי sal.js, בלי מילוי. את כל הסלים יחד מאשר מאשר הסלים בחתימה אחת (מיטל, 21.12.26). */
  var SAL_CH = [['a', 'מקצוע וחניכות'], ['t', 'ייעוצי-טיפולי'], ['p', 'פדגוגיה חדשנית'], ['h', 'חברתי-ערכי']];
  function salBase() { return (S.sc.sal || {}).base || null; }
  function normT(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function salCurC(d) {
    var b = salBase(), o = {};
    d = d || S.d;
    SAL_CH.forEach(function (c) {
      var x = d.sal && d.sal.ch ? d.sal.ch[c[0]] : null, y = b && b.ch ? b.ch[c[0]] || {} : {};
      o[c[0]] = x ? { s: x.s, d: x.d } : { s: y.s == null ? '' : y.s, d: y.d || '' };
    });
    return o;
  }
  function salChgOf(k, cur) {
    var b = salBase(), x = (cur || salCurC())[k], y = b && b.ch ? b.ch[k] || {} : null;
    if (y) return String(x.s) !== String(y.s == null ? '' : y.s) || normT(x.d) !== normT(y.d);
    return x.s !== '' || !!normT(x.d);
  }
  function salTotals() {
    var cur = salCurC(), b = salBase(), n = (S.sc.summary || {}).total || 0, total = 0, chg = {}, nChg = 0;
    SAL_CH.forEach(function (c) { var x = cur[c[0]]; if (x.s !== '') total += Number(x.s); chg[c[0]] = salChgOf(c[0], cur); if (chg[c[0]]) nChg++; });
    var stChg = !!(b && b.st && n && n !== b.st);
    return { cur: cur, chg: chg, nChg: nChg, total: total, n: n, ent: n * 3400, stChg: stChg };
  }
  function salMat() { return window.TichnunSal ? window.TichnunSal.calc(S.d.classes) : { rows: [], total: 0, month: 0 }; }
  function salStHtml(chg) { return chg ? '<span class="tag q">שונה</span>' : '<span class="muted">ללא שינוי</span>'; }
  function money(v) { return v === '' || v == null ? '—' : '₪' + fmtN(v); }
  /* טבלת סל התוכניות. edit = עם שדות לעריכה */
  function salProgTable(edit) {
    var t = salTotals(), b = salBase();
    return '<div class="tablewrap"><table class="grid salt"><thead><tr><th>פרק</th><th class="n">תשפ"ז</th><th class="n">' + esc(S.me.year) + '</th><th>תיאור</th><th>מול תשפ"ז</th></tr></thead><tbody>' +
      SAL_CH.map(function (c) {
        var k = c[0], x = t.cur[k], y = b && b.ch ? b.ch[k] || {} : {}, chg = t.chg[k];
        var sCh = b && String(x.s) !== String(y.s == null ? '' : y.s), dCh = b && normT(x.d) !== normT(y.d);
        return '<tr data-k="' + k + '"' + (chg ? ' class="salchg"' : '') + '><td data-l="פרק"><b>' + esc(c[1]) + '</b></td>' +
          '<td data-l="תשפ&quot;ז" class="n">' + (b ? money(y.s) : '—') + '</td>' +
          '<td data-l="' + esc(S.me.year) + '" class="n">' + (edit ? '<input class="num salS" inputmode="numeric" value="' + esc(x.s) + '"' + dis() + '>' : '<b>' + money(x.s) + '</b>') +
          (sCh && y.s != null && y.s !== '' ? '<div class="was">היה ' + money(y.s) + '</div>' : '') + '</td>' +
          '<td data-l="תיאור">' + (edit ? '<textarea class="salD" rows="2"' + dis() + '>' + esc(x.d) + '</textarea>' : esc(x.d) || '—') +
          (dCh && y.d ? '<details class="was"><summary>התיאור בתשפ"ז</summary>' + esc(y.d) + '</details>' : '') + '</td>' +
          '<td data-l="מול תשפ&quot;ז" class="salSt">' + salStHtml(chg) + '</td></tr>';
      }).join('') +
      '<tr class="tot"><td>סה"כ</td><td class="n">' + (b ? money(b.tot) : '—') + '</td><td class="n" id="salTot"><b>' + money(t.total) + '</b></td><td colspan="2" id="salOver">' + salOverHtml(t) + '</td></tr>' +
      '</tbody></table></div>';
  }
  function salOverHtml(t) { return t.total > t.ent && t.ent ? '<span class="opent">מעל הזכאות ב-₪' + fmtN(t.total - t.ent) + '</span>' : t.ent ? '<span class="muted">בתוך הזכאות (₪' + fmtN(t.ent) + ')</span>' : ''; }
  function salMatHtml() {
    var m = salMat();
    return '<h3>סל חומרים מתכלים</h3>' +
      (m.rows.length ? '<div class="tablewrap"><table class="grid"><thead><tr><th>מגמה</th><th>קבוצה</th><th class="n">תעריף לתלמיד</th><th class="n">תלמידים</th><th class="n">סכום שנתי</th></tr></thead><tbody>' +
        m.rows.map(function (r) {
          return '<tr><td data-l="מגמה">' + esc(r.meg) + (r.grade ? ' · ' + esc(r.grade) + '\'' : '') + (r.chk ? ' <span class="tag small">' + esc(r.chk) + '</span>' : '') + '</td><td data-l="קבוצה">' + esc(r.grp || '—') + '</td>' +
            '<td data-l="תעריף לתלמיד" class="n">' + money(r.rate) + '</td><td data-l="תלמידים" class="n">' + fmtN(r.n) + '</td><td data-l="סכום שנתי" class="n">' + money(r.sum) + '</td></tr>';
        }).join('') +
        '<tr class="tot"><td colspan="4">סה"כ לשנה · ' + money(m.month) + ' בחודש (10 תשלומים)</td><td class="n"><b>' + money(m.total) + '</b></td></tr></tbody></table></div>'
        : '<p class="muted">עדיין אין כיתות עם מגמות. הסל מחושב מלשונית "כיתות ומגמות".</p>') +
      '<p class="hint">לפי תעריפי תשפ"ז (טבלה מעודכנת 26.7.26). כיתה עם כמה מגמות: התלמידים מתחלקים שווה בין המגמות. ' + (ofekN() ? 'הסל כולל גם את תלמידי אופק תעסוקתי. ' : '') + 'לא ממלאים כאן כלום.</p>' +
      (function () { var x = 0; S.d.classes.forEach(function (c) { if (c.ofek && !(c.megamot || []).length) x += Number(c.n || 0); }); return x ? '<div class="warn">' + x + ' תלמידי אופק תעסוקתי בכיתה בלי מגמה, ולכן עדיין לא נכללים בסל החומרים. בוחרים להם מגמה בלשונית "כיתות ומגמות".</div>' : ''; })();
  }
  /* סל תפעולי, מיטל 21.12.26: עבר לדף הסלים, מחושב לפי תכנון המשרד; התשלום לפי ביצוע נובמבר */
  function tafEnt() { return H.check('106', S.d.acts['106'], hoursCtx()); }
  function tafHeadHtml() {
    var e = tafEnt(), mt = S.sc.metrics || {};
    if (e.need) return '<p class="muted">כדי לחשב את הסל חסרה ' + esc(e.need) + '.</p>';
    return '<div class="sumline"><span>הזכאות: <b>' + money(e.val) + '</b></span><span>' + esc(e.why) + '</span></div>' +
      '<p class="hint">' + (mt.novHas ? 'מחושב לפי תכנון המשרד ל' + esc(S.me.year) + '.' : 'לבית הספר אין נתון של נוכחות נובמבר, ולכן מחושב לפי התלמידים שבכיתות.') + ' <b>התשלום בפועל הוא על פי ביצוע נובמבר.</b></p>';
  }
  function tafHtml(ed) {
    var a = S.d.acts['106'];
    return '<div class="card" id="taf"><h2>סל תפעולי</h2><div id="tafHead">' + tafHeadHtml() + '</div>' +
      (ed ? '<h3>על מה מתכננים להוציא</h3><div id="tafRows">' + rowsHtml('106', a || { rows: [] }) + '</div>' + fld('הערות לסל התפעולי', 'detail', (a || {}).detail, '', true)
        : a ? actReview('106', a) : '') + '<div id="t106">' + (a ? sal106Html(a) : '') + '</div></div>';
  }
  function bindTaf() {
    var d = S.d, box = $('#taf');
    var get = function () { return d.acts['106'] = d.acts['106'] || { on: true, detail: '', amount: '', rows: [] }; };
    var after = function () {
      var a = d.acts['106'];
      if (a && !(a.rows || []).length && !a.detail && !a.amount) { delete d.acts['106']; a = null; }
      $('#t106').innerHTML = a ? sal106Html(a) : ''; $('#tafHead').innerHTML = tafHeadHtml(); changed();
    };
    box.addEventListener('input', function (e) {
      var el = e.target;
      if (el.dataset.rk) { var a = get(), i = Number(el.dataset.ri); a.rows = a.rows || []; a.rows[i] = a.rows[i] || {}; a.rows[i][el.dataset.rk] = el.value; }
      else if (el.dataset.k === 'detail') get().detail = el.value;
      else return;
      after();
    });
    box.addEventListener('click', function (e) {
      var rr = e.target.closest('[data-rrm]');
      if (e.target.closest('[data-radd]')) { var a = get(); a.rows = a.rows || []; a.rows.push({}); }
      else if (rr) { get().rows.splice(Number(rr.dataset.rrm), 1); }
      else return;
      after(); $('#tafRows').innerHTML = rowsHtml('106', d.acts['106'] || { rows: [] });
    });
  }
  /* שורת סיכום לכל סל: הזכאות מול מה שמבוקש */
  function salSumHtml() {
    var t = salTotals(), e = tafEnt(), m = salMat();
    var row = function (n, ent, ask, over) { return '<tr' + (over ? ' class="neg"' : '') + '><td data-l="הסל"><b>' + n + '</b></td><td data-l="הזכאות" class="n">' + ent + '</td><td data-l="בתכנון" class="n">' + ask + (over ? ' <span class="tag small">מעל הזכאות</span>' : '') + '</td></tr>'; };
    return '<div class="tablewrap"><table class="grid salsum"><thead><tr><th>הסל</th><th class="n">הזכאות</th><th class="n">בתכנון</th></tr></thead><tbody>' +
      row('סל תפעולי', e.val == null ? '—' : money(e.val), e.req == null ? '—' : money(e.req), e.over) +
      row('סל תוכניות', t.ent ? money(t.ent) : '—', money(t.total), t.ent && t.total > t.ent) +
      row('סל חומרים מתכלים', money(m.total), money(m.total), false) + '</tbody></table></div>';
  }
  function salDetHtml() {
    var a = S.d.acts['106'], n = (S.d.sal || {}).note;
    return '<h3>סל תפעולי</h3>' + tafHeadHtml() + (a ? actReview('106', a) : '') + '<h3>סל תוכניות להעשרה וטיפוח הלומד</h3>' + (salItOn() ? sitSum() : salProgTable(false)) + (n ? '<p><b>הערות:</b> ' + esc(n) + '</p>' : '') + salMatHtml();
  }
  /* ===== סל תוכניות לפי תוכנית (בקשת רויטל, 23.12.26) — רק בסביבת ההדגמה (build.mjs מכניס את הקטע הזה ל-app.js) =====
     כשלבית הספר יש רשימת תוכניות מתשפ"ז (sal.base.items): טבלה אחת לסימון מה בוצע, וטבלה שנייה לסל של השנה הבאה.
     ארבעת הפרקים (S.d.sal.ch) מחושבים מהשורות, כך שהסכומים, החתימה והלוח לא משתנים.
     אישור המפקח.ת הפדגוגי.ת לכל שורה בסל השנה הבאה (מיטל, 23.12.26): supSave('salIt'), לא חוסם העברה. */
  var SIT_DN = ['בוצע', 'לא בוצע', 'עדיין לא'], SIT_OK = ['מוצלח', 'לא מוצלח'], SIT_GO = [['כן', 'ממשיכים'], ['לא', 'לא ממשיכים']];
  function salItOn() { var b = salBase(); return !!(b && b.items && b.items.length); }
  function sitD() { var s = S.d.sal || {}; return { it: s.it || {}, nw: s.nw || [] }; }
  function sitOwn() {
    var s = S.d.sal || {};
    if (!s.it || !s.nw || !s.ch) S.d.sal = s = { ch: s.ch || salCurC(), note: s.note || '', it: s.it || {}, nw: s.nw || [] };
    return s;
  }
  function sitRows() {
    var b = salBase(), d = sitD(), out = [];
    b.items.forEach(function (x, i) {
      var m = d.it[i] || {};
      if (m.go === 'כן') out.push({ key: 'i' + i, i: i, k: x.k, n: x.n, g: x.g, c: x.c, s: m.s === '' || m.s == null ? x.c : m.s });
    });
    d.nw.forEach(function (x, j) { out.push({ key: 'n' + j, j: j, k: x.k, n: x.n, g: x.g, s: x.s, nw: true }); });
    return out;
  }
  function sitSync() {
    var sal = sitOwn(), rows = sitRows();
    SAL_CH.forEach(function (c) {
      var r = rows.filter(function (x) { return x.k === c[0]; }), s = 0;
      r.forEach(function (x) { if (x.s !== '' && x.s != null) s += Number(x.s); });
      sal.ch[c[0]] = { s: r.length ? s : '', d: r.map(function (x) { return x.n; }).filter(Boolean).join('; ').slice(0, 780) };
    });
  }
  function sitCount() {
    var b = salBase(), d = sitD(), o = { n: b.items.length, marked: 0, done: 0, not: 0, yet: 0, go: 0 };
    b.items.forEach(function (x, i) {
      var m = d.it[i] || {};
      if (m.dn && m.go) o.marked++;
      if (m.dn === 'בוצע') o.done++; else if (m.dn === 'לא בוצע') o.not++; else if (m.dn === 'עדיין לא') o.yet++;
      if (m.go === 'כן') o.go++;
    });
    return o;
  }
  function sitSel(i, f, opts, cur, ed) {
    if (!ed) { var lb = opts.filter(function (o) { return (o.join ? o[0] : o) === cur; })[0]; return cur ? esc(lb && lb.join ? lb[1] : cur) : '<span class="muted">—</span>'; }
    return '<select data-si="' + i + '" data-sf="' + f + '" aria-label="' + ({ dn: 'ביצוע', ok: 'הצלחה', go: 'בשנה הבאה' })[f] + '"><option value="">בחירה</option>' +
      opts.map(function (o) { var v = o.join ? o[0] : o, l = o.join ? o[1] : o; return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
  }
  /* טבלה 1: סל תשפ"ז — מה בוצע */
  function sitT1(ed) {
    var b = salBase(), d = sitD(), c0 = sitCount();
    var h = '<div class="prog"><span>סומנו <b>' + c0.marked + '</b> מתוך <b>' + c0.n + '</b></span><span>בוצעו <b>' + c0.done + '</b></span><span>לא בוצעו <b>' + c0.not + '</b></span><span>עדיין לא <b>' + c0.yet + '</b></span><span>ממשיכים <b>' + c0.go + '</b></span></div>';
    h += '<div class="tablewrap"><table class="grid prg"><thead><tr><th>התוכנית</th><th>כיתה</th><th class="n">עלות בתשפ"ז</th><th>ביצוע</th><th>הצלחה</th><th>ב' + esc(S.me.year) + '</th></tr></thead><tbody>';
    SAL_CH.forEach(function (c) {
      var rows = [];
      b.items.forEach(function (x, i) { if (x.k === c[0]) rows.push([x, i]); });
      if (!rows.length) return;
      var sum = 0; rows.forEach(function (p) { sum += Number(p[0].c) || 0; });
      h += '<tr class="grp"><td colspan="6">' + esc(c[1]) + ' <span class="muted">· ' + rows.length + ' תוכניות · ' + money(sum) + '</span></td></tr>';
      rows.forEach(function (p) {
        var x = p[0], i = p[1], m = d.it[i] || {};
        h += '<tr' + (m.go === 'כן' ? ' class="cont"' : '') + '><td data-l="התוכנית"><span class="pn">' + esc(x.n) + '</span>' + (x.d ? '<details><summary>תיאור</summary><p>' + esc(x.d) + '</p></details>' : '') + '</td>' +
          '<td data-l="כיתה">' + esc(x.g || '—') + '</td><td data-l="עלות בתשפ&quot;ז" class="n">' + money(x.c) + '</td>' +
          '<td data-l="ביצוע">' + sitSel(i, 'dn', SIT_DN, m.dn || '', ed) + '</td>' +
          '<td data-l="הצלחה">' + (m.dn === 'בוצע' ? sitSel(i, 'ok', SIT_OK, m.ok || '', ed) : '<span class="muted">—</span>') + '</td>' +
          '<td data-l="ב' + esc(S.me.year) + '">' + sitSel(i, 'go', SIT_GO, m.go || '', ed) + '</td></tr>';
      });
    });
    return h + '</tbody></table></div>';
  }
  /* אישור המפקח.ת לשורה */
  function sitAppr(key) { var src = supMode() ? (supW().salIt || {}) : ((S.sc.supd || {}).salIt || {}); return src[key] || null; }
  function sitApprCell(r) {
    if (supMode()) {
      var x = sitAppr(r.key) || {};
      return '<div class="sitap live' + (x.res === 'מאושר' ? ' yes' : x.res === 'לא מאושר' ? ' no' : '') + '" data-key="' + r.key + '"><div class="seg">' +
        [['מאושר', 'מאשר.ת'], ['לא מאושר', 'לא מאשר.ת']].map(function (v) { return '<label class="rad"><input type="radio" name="sa' + r.key + '" value="' + v[0] + '"' + (x.res === v[0] ? ' checked' : '') + '> ' + v[1] + '</label>'; }).join('') +
        '</div><input class="sanote" placeholder="הערה (חובה ב&quot;לא מאשר.ת&quot;)" value="' + esc(x.note || '') + '" aria-label="הערה"></div>';
    }
    var a = sitAppr(r.key);
    if (!a) return '<span class="muted">טרם</span>';
    return '<span class="tag ' + (a.res === 'מאושר' ? 'grow' : 'small') + '">' + (a.res === 'מאושר' ? 'אושר' : 'לא אושר') + '</span>' + (a.note ? '<div class="from">' + esc(a.note) + '</div>' : '');
  }
  /* טבלה 2: סל השנה הבאה */
  function sitT2(ed) {
    var rows = sitRows(), t = salTotals(), sm = supMode();
    var h = '<div class="tablewrap"><table class="grid prg nxt"><thead><tr><th>התוכנית</th><th>כיתה</th><th class="n">סכום מתוכנן</th><th>אישור המפקח.ת</th>' + (ed ? '<th></th>' : '') + '</tr></thead><tbody>';
    var cols = ed ? 5 : 4;
    SAL_CH.forEach(function (c) {
      var r = rows.filter(function (x) { return x.k === c[0]; }), sum = 0;
      r.forEach(function (x) { if (x.s !== '' && x.s != null) sum += Number(x.s); });
      if (!r.length && !ed) return;
      h += '<tr class="grp"><td colspan="' + cols + '">' + esc(c[1]) + ' <span class="muted">· <span data-gs="' + c[0] + '">' + money(r.length ? sum : '') + '</span></span></td></tr>';
      r.forEach(function (x) {
        var sIn = ed ? '<input class="num sitS" inputmode="numeric" data-key="' + x.key + '" value="' + esc(x.s) + '" aria-label="סכום מתוכנן">' : '<b>' + money(x.s) + '</b>';
        var was = !x.nw && String(x.s) !== String(x.c) ? '<div class="was">בתשפ"ז ' + money(x.c) + '</div>' : '';
        h += '<tr><td data-l="התוכנית">' + (x.nw ? (ed ? '<input class="nm sitN" data-key="' + x.key + '" value="' + esc(x.n) + '" placeholder="שם התוכנית" aria-label="שם התוכנית">' : '<span class="pn">' + esc(x.n || '—') + '</span>') + ' <span class="tag">חדשה</span>' : '<span class="pn">' + esc(x.n) + '</span>') + '</td>' +
          '<td data-l="כיתה">' + (x.nw && ed ? '<input class="sm sitG" data-key="' + x.key + '" value="' + esc(x.g || '') + '" placeholder="כיתה" aria-label="כיתה">' : esc(x.g || '—')) + '</td>' +
          '<td data-l="סכום מתוכנן" class="n">' + sIn + was + '</td>' +
          '<td data-l="אישור המפקח.ת">' + sitApprCell(x) + '</td>' +
          (ed ? '<td>' + (x.nw ? '<button type="button" class="rm sitRm" data-key="' + x.key + '" aria-label="מחיקת התוכנית">' + ic('x') + '</button>' : '') + '</td>' : '') + '</tr>';
      });
      if (ed) h += '<tr class="addrow"><td colspan="' + cols + '"><button type="button" class="btn ghost sitAdd" data-k="' + c[0] + '">' + ic('plus') + 'תוכנית חדשה ב' + esc(c[1]) + '</button></td></tr>';
    });
    if (!rows.length && !ed) h += '<tr><td colspan="' + cols + '" class="muted">עדיין לא סומנו תוכניות להמשך.</td></tr>';
    h += '<tr class="tot"><td colspan="2">סה"כ</td><td class="n" id="salTot"><b>' + money(t.total) + '</b></td><td colspan="' + (cols - 3) + '" id="salOver">' + salOverHtml(t) + '</td></tr>';
    return h + '</tbody></table></div>' + (sm ? '<p class="hint">האישור לכל תוכנית נשמר ברגע שמסמנים. הוא לא עוצר את ההעברה.</p>' : '');
  }
  function sitInner(ed) {
    return '<h3>' + 'סל תשפ"ז: מה בוצע</h3>' + sitT1(ed) + '<h3>סל ' + esc(S.me.year) + '</h3>' + sitT2(ed);
  }
  /* בסיכום: רק סל השנה הבאה, ושורה אחת על תשפ"ז */
  function sitSum() {
    var c0 = sitCount();
    return '<p class="muted">תשפ"ז: ' + c0.n + ' תוכניות · בוצעו ' + c0.done + ' · לא בוצעו ' + c0.not + ' · עדיין לא ' + c0.yet + ' · ממשיכים ' + c0.go + '</p><div id="sitBox">' + sitT2(false) + '</div>';
  }
  function sitRedraw() { var bx = $('#sitBox'); if (bx) bx.innerHTML = bx.dataset.full ? sitInner(canEdit()) : sitT2(false); }
  function sitTotals() {
    var t = salTotals(), rows = sitRows();
    if ($('#salTot')) $('#salTot').innerHTML = '<b>' + money(t.total) + '</b>';
    if ($('#salOver')) $('#salOver').innerHTML = salOverHtml(t);
    SAL_CH.forEach(function (c) {
      var r = rows.filter(function (x) { return x.k === c[0]; }), s = 0, el = $('[data-gs="' + c[0] + '"]');
      r.forEach(function (x) { if (x.s !== '' && x.s != null) s += Number(x.s); });
      if (el) el.textContent = money(r.length ? s : '');
    });
  }
  function sitRow(key) { var sal = sitOwn(); if (key.charAt(0) === 'n') return sal.nw[Number(key.slice(1))]; var i = key.slice(1); return (sal.it[i] = sal.it[i] || {}); }
  /* עריכה — האזנה אחת לכל הדף */
  document.addEventListener('change', function (e) {
    var sel = e.target.closest('#sitBox select[data-sf]');
    if (sel && canEdit()) {
      var sal = sitOwn(), i = sel.dataset.si, m = sal.it[i] = sal.it[i] || {};
      m[sel.dataset.sf] = sel.value;
      if (sel.dataset.sf === 'dn' && sel.value !== 'בוצע') m.ok = '';
      sitSync(); sitRedraw(); changed();
      return;
    }
    var live = e.target.closest('#sitBox .sitap.live');
    if (live && supMode()) {
      var r = $('input[type=radio]:checked', live), note = $('.sanote', live).value.trim();
      if (!r) return;
      live.classList.toggle('yes', r.value === 'מאושר'); live.classList.toggle('no', r.value === 'לא מאושר');
      if (r.value === 'לא מאושר' && !note) { toast('כותבים הערה, ואז האישור נשמר.'); $('.sanote', live).focus(); return; }
      supSave('salIt', { key: live.dataset.key, res: r.value, note: note }).then(function (x) { if (x.ok) toast('נשמר'); });
    }
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.closest || !el.closest('#sitBox') || !canEdit()) return;
    if (el.classList.contains('sitS')) {
      var v = el.value.replace(/[^\d]/g, ''), x = sitRow(el.dataset.key);
      x.s = v === '' ? '' : Number(v);
      sitSync(); sitTotals(); changed();
    } else if (el.classList.contains('sitN') || el.classList.contains('sitG')) {
      sitRow(el.dataset.key)[el.classList.contains('sitN') ? 'n' : 'g'] = el.value;
      sitSync(); changed();
    }
  });
  document.addEventListener('click', function (e) {
    var add = e.target.closest('#sitBox .sitAdd'), rm = e.target.closest('#sitBox .sitRm');
    if (!(add || rm) || !canEdit()) return;
    var sal = sitOwn();
    if (add) {
      sal.nw.push({ k: add.dataset.k, n: '', g: '', s: '' });
      sitSync(); sitRedraw(); changed();
      var ins = $$('#sitBox .sitN'); if (ins.length) ins[ins.length - 1].focus();
    } else {
      sal.nw.splice(Number(rm.dataset.key.slice(1)), 1);
      sitSync(); sitRedraw(); changed();
    }
  });
  function salView(M) {
    var d = S.d, t = salTotals(), b = salBase(), ed = canEdit();
    M.innerHTML = pageHead('סלים וחינוך מיוחד', 'הסל התפעולי, סל התוכניות וסל החומרים, ומספר התלמידים בחינוך המיוחד. את סל התוכניות מאשר.ת המפקח.ת הפדגוגי.ת, לכל תוכנית בנפרד. את החינוך המיוחד מאשר.ת המפקח.ת הטיפולי.ת.') +
      signInfo('sal') + tafHtml(ed) +
      '<div class="card"><h2>סל תוכניות להעשרה וטיפוח הלומד</h2>' +
      '<div class="sumline"><span>תלמידים בתכנון: <b>' + fmtN(t.n) + '</b>' + (b && b.st ? ' (בתשפ"ז: ' + fmtN(b.st) + ')' : '') + '</span><span>הזכאות: <b>' + money(t.ent) + '</b> (' + fmtN(t.n) + ' × 3,400)</span></div>' +
      (t.stChg ? '<div class="warn">מספר התלמידים השתנה מתשפ"ז, ולכן גם הזכאות.</div>' : '') +
      '<p class="hint">' + (salItOn() ? 'התוכניות נלקחו מהסל שבית הספר הגיש לתשפ"ז. לכל תוכנית מסמנים אם בוצעה, אם הייתה מוצלחת ואם ממשיכים בה. תוכנית שסומנה "ממשיכים" עוברת לטבלת ' + esc(S.me.year) + ' עם הסכום של תשפ"ז, ושם אפשר לעדכן את הסכום ולהוסיף תוכניות חדשות.' : b ? 'הטבלה מלאה מהסל שהוגש לתשפ"ז. משנים רק מה שמשתנה, וכל שינוי מסומן.' : 'לבית הספר אין סל תוכניות מתשפ"ז במערכת. ממלאים סכום ותיאור לכל פרק.') + '</p>' +
      (salItOn() ? '<div id="sitBox" data-full="1">' + sitInner(ed) + '</div>' : '<div id="salProg">' + salProgTable(ed) + '</div>') +
      '<label class="f"><span>הערות לסל התוכניות</span><textarea id="salNote" rows="2"' + dis() + '>' + esc((d.sal || {}).note || '') + '</textarea></label></div>' +
      '<div class="card">' + salMatHtml() + '</div>' +
      '<div class="card"><h2>חינוך מיוחד <span class="tag q" title="לדיון">? לדיון</span></h2><p class="hint">עד 25% מסך התכנון ל' + esc(S.me.year) + ', בלי אופק תעסוקתי. חריגה דורשת אישור ועדה.</p>' +
      '<label class="f"><span>סך הכל תלמידי חינוך מיוחד</span>' + nIn('spNow', d.sped.now) + '</label>' +
      '<div id="spCalc">' + spedHtml() + '</div>' + signInfo('ther') +
      '<div id="spWhy"' + (spedCalc().room < 0 ? '' : ' hidden') + '><label class="f"><span>נימוק לחריגה</span><textarea id="spWhyT"' + dis() + '>' + esc(d.sped.why) + '</textarea></label></div></div>' +
      nextBtns(S.sc.rolesView ? 'roles' : 'send');
    if (!ed) return;
    bindTaf();
    $('#spNow').oninput = function () { d.sped.now = num(this.value.replace(/\D/g, '')); $('#spCalc').innerHTML = spedHtml(); $('#spWhy').hidden = !(spedCalc().room < 0); changed(); };
    $('#spWhyT').oninput = function () { d.sped.why = this.value; changed(); };
    var keep = function () {
      var cur = salCurC();
      S.d.sal = { ch: cur, note: (S.d.sal || {}).note || '' };
      return S.d.sal;
    };
    var redrawSt = function () {
      var t2 = salTotals();
      $$('#salProg tr[data-k]').forEach(function (tr) {
        var on = !!t2.chg[tr.dataset.k];
        tr.classList.toggle('salchg', on);
        $('.salSt', tr).innerHTML = salStHtml(on);
      });
      $('#salTot').innerHTML = '<b>' + money(t2.total) + '</b>';
      $('#salOver').innerHTML = salOverHtml(t2);
    };
    $$('#salProg tr[data-k]').forEach(function (tr) {
      var k = tr.dataset.k;
      $('.salS', tr).addEventListener('input', function () { var v = this.value.replace(/[^\d]/g, ''); keep().ch[k].s = v === '' ? '' : Number(v); redrawSt(); changed(); });
      $('.salD', tr).addEventListener('input', function () { keep().ch[k].d = this.value; redrawSt(); changed(); });
    });
    $('#salNote').addEventListener('input', function () { keep().note = this.value; changed(); });
  }

  /* ===== בעלי תפקידים (מיטל, 21.12.26): מלא מראש מהנספח שבית הספר הגיש, והמנהל.ת רק מעדכן.ת ===== */
  var ROLE_COLS = [['role', 'התפקיד'], ['detail', 'פירוט'], ['name', 'שם'], ['email', 'מייל'], ['hours', 'שעות']];
  function rolesCur() { return S.d.roles || S.sc.rolesBase || []; }
  function rolesTableHtml() {
    var r = rolesCur();
    if (!r.length) return '<p class="muted">עדיין אין רשימה.</p>';
    return '<div class="tablewrap"><table class="grid rolest"><thead><tr>' + ROLE_COLS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      r.map(function (x) { return '<tr>' + ROLE_COLS.map(function (c) { return '<td data-l="' + c[1] + '">' + (c[0] === 'role' ? '<b>' + esc(x.role || '—') + '</b>' : c[0] === 'email' && x.email ? '<span dir="ltr" class="rmail">' + esc(x.email) + '</span>' : esc(x[c[0]] || '—')) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function rolesTab(M) {
    var d = S.d, ed = canEdit(), base = (S.sc.rolesBase || []).length;
    var draw = function () {
      $('#rolesBox').innerHTML = !ed ? rolesTableHtml() : '<div class="tablewrap"><table class="grid cls rolest"><thead><tr>' + ROLE_COLS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
        (rolesCur().length ? rolesCur().map(function (x, i) {
          return '<tr data-i="' + i + '">' + ROLE_COLS.map(function (c) { return '<td data-l="' + c[1] + '"><input data-rl="' + c[0] + '" value="' + esc(x[c[0]] || '') + '"' + (c[0] === 'hours' ? ' class="num"' : c[0] === 'email' ? ' type="email" dir="ltr"' : '') + ' aria-label="' + c[1] + '"></td>'; }).join('') +
            '<td><button type="button" class="rm" data-rlrm="' + i + '" aria-label="מחיקת שורה">' + ic('x') + '</button></td></tr>';
        }).join('') : '<tr><td colspan="6" class="muted">עדיין אין רשימה. מוסיפים שורה לכל תפקיד.</td></tr>') + '</tbody></table></div>';
    };
    M.innerHTML = pageHead('בעלי תפקידים', d.roles ? 'בעלי התפקידים המתוכננים ל' + esc(S.me.year) + '.' : base ? 'הרשימה מלאה מהנספח שבית הספר הגיש. מעדכנים רק מה שמשתנה ב' + esc(S.me.year) + '.' : 'לא נמצא נספח שבית הספר הגיש. מוסיפים שורה לכל תפקיד.') +
      '<div class="card">' + (!d.roles && base && S.me.test && !rolesCur().some(function (x) { return x.email; }) ? '<p class="hint">המיילים מהנספח יופיעו כשהכניסה למערכת תהיה אישית.</p>' : '') + '<div id="rolesBox"></div>' +
      (ed ? '<div class="btns" style="margin-top:10px"><button type="button" class="btn ghost" id="addRole">' + ic('plus') + 'הוספת תפקיד</button></div>' : '') + '</div>' + nextBtns('send');
    draw();
    if (!ed) return;
    var own = function () { if (!d.roles) d.roles = JSON.parse(JSON.stringify(S.sc.rolesBase || [])); return d.roles; };
    $('#rolesBox').addEventListener('input', function (e) { var k = e.target.dataset.rl; if (!k) return; own()[Number(e.target.closest('tr').dataset.i)][k] = e.target.value; changed(); });
    $('#rolesBox').addEventListener('click', function (e) { var b = e.target.closest('[data-rlrm]'); if (!b) return; own().splice(Number(b.dataset.rlrm), 1); draw(); changed(); });
    $('#addRole').onclick = function () { own().push({ role: '', detail: '', name: '', email: '', hours: '' }); draw(); changed(); var i = $$('#rolesBox tbody tr'); $('input', i[i.length - 1]).focus(); };
  }
  function signForm(x, i) {
    var s = S.sc, d = S.d, sp = s.sped || {};
    var h = '<div class="card signf" data-i="' + i + '"><h2>' + (x.kind === 'prof' ? 'הצהרת מפקח.ת מקצועי.ת · ' + esc(x.megama) : esc(KIND[x.kind].go) + (x.kind === 'newmeg' ? ' · ' + esc(x.megama) : '')) + '</h2>';
    if (x.kind === 'newmeg') {
      var rq = (d.newMegs || []).filter(function (m) { return m.megama === x.megama; })[0];
      return h + (rq ? newMegReview(rq) : '') + '<div class="grid2"><label class="f"><span>ההמלצה שלך</span><select data-f="res"><option value="">בוחרים</option>' + MEG_REC.map(function (v) { return '<option>' + v + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="f"><span>הערה (חובה ב"לא ממליץ.ה")</span><textarea data-f="note" rows="2"></textarea></label><p class="hint">ההמלצה עוברת לוועדה, שמחליטה על הבקשה.</p>' +
        '<div class="btns"><button type="button" class="btn ok" data-go="1">שמירת ההמלצה</button></div></div>';
    }
    if (x.kind === 'ther') {
      h += '<div class="sumline"><span>סך הכל תלמידי חינוך מיוחד: <b>' + fmtN(d.sped.now) + '</b></span><span>25% מ' + esc(BASIS_T[sp.basis] || 'התכנון ל') + esc(S.me.year) + ': <b>' + fmtN(sp.cap) + '</b></span></div>' +
        (sp.room < 0 ? '<div class="bad">חריגה של ' + fmtN(-sp.room) + ' תלמידים. נימוק המנהל.ת: ' + esc(d.sped.why || '—') + '</div>' : '<div class="good">בתוך 25%: אפשר לקלוט עוד ' + fmtN(sp.room) + '.</div>') +
        '<label class="f"><span>הערות</span><textarea data-f="note"></textarea></label>';
    } else if (x.kind !== 'prof') {
      var oc = d.classes.filter(function (r) { return r.ofek; });
      if (x.kind === 'ofek') h += '<p>המנהל.ת סימן.ה ' + (oc.length === 1 ? 'כיתה אחת' : oc.length + ' כיתות') + ' באופק תעסוקתי (מסלול 64), עם <b>' + fmtN(ofekN()) + '</b> תלמידים:</p>' +
        '<div class="tablewrap"><table class="grid"><thead><tr><th>כיתה</th><th>מגמות</th><th class="n">תלמידים</th></tr></thead><tbody>' + oc.map(function (r) { return '<tr><td data-l="כיתה">' + esc(r.grade) + '\'' + esc(r.num) + '</td><td data-l="מגמות">' + esc((r.megamot || []).join(' + ') || '—') + (r.why ? '<div class="muted">' + esc(r.why) + '</div>' : '') + '</td><td data-l="תלמידים" class="n">' + fmtN(r.n) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      else if (x.kind === 'olim') h += d.acts['101'] ? actReview('101', d.acts['101']) : '';
      else h += '<p>חתימה אחת לכל הסלים של בית הספר.</p>' + salSumHtml() + '<details class="sdet"><summary>פירוט הסלים</summary>' + salDetHtml() + '</details>';
      h += '<label class="f"><span>הערות</span><textarea data-f="note" rows="2"></textarea></label>';
    } else {
      var cls = d.classes.filter(function (r) { return (r.megamot || []).some(function (m) { return m === x.megama; }); });
      h += '<p class="hint">כיתות במגמה: ' + (cls.length ? cls.map(function (r) { return r.grade + '\'' + r.num + ' (' + r.n + ')'; }).join(' · ') : '—') + '</p>' +
        '<div class="grid2"><label class="f"><span>תקינות הסדנה</span>' + '<select data-f="shop">' + SHOP.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="f"><span>ציוד ובטיחות בסדנה</span><select data-f="safety"><option value="">בוחרים</option><option>תקין ובטיחותי</option><option>דורש השלמה</option></select></label>' +
        '<label class="f"><span>מצבת המורים המקצועיים</span>' + '<select data-f="teachers">' + TEACH.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="f"><span>כל המורים בעלי הסמכה מתאימה</span><select data-f="certified"><option value="">בוחרים</option><option>כן</option><option>לא</option></select></label></div>' +
        '<label class="f"><span>אם חסרים מורים או ציוד — פירוט</span><textarea data-f="shortage" rows="2"></textarea></label>' +
        /* מיטל, 10.12.26: המפקח.ת המקצועי.ת רואה את טופס העסק הבית ספרי המלא, כמו המפקח.ת הפדגוגי.ת */
        (d.acts['117'] ? '<details class="sdet bizrev" open><summary>טופס העסק הבית ספרי (117) שהמנהל.ת הגיש.ה</summary>' + actReview('117', d.acts['117']) + '</details>' : '') +
        (d.acts['117'] ? '<label class="f"><span>המלצת המפקח.ת על העסק</span><select data-f="biz"><option value="">בוחרים</option><option>ממליץ.ה</option><option>לא ממליץ.ה</option><option>לא רלוונטי למגמה הזו</option></select></label>' : '') +
        '<label class="f"><span>הערות</span><textarea data-f="note" rows="2"></textarea></label>' +
        '<p class="hint">אני מצהיר.ה שבדקתי את הסדנה ואת מצבת המורים במגמה.</p>';
    }
    h += '<label class="f"><span>סיבה, אם מחזירים למנהל.ת</span><textarea data-f="reason" rows="2"></textarea></label>' +
      '<div class="btns"><button type="button" class="btn ok" data-go="1">' + (x.kind === 'prof' ? 'הצהרה ואישור' : esc(KIND[x.kind].go)) + '</button><button type="button" class="btn no" data-go="0">החזרה למנהל.ת</button></div></div>';
    return h;
  }
  function signsView(M) {
    var s = S.sc, sch = s.school;
    if (s.status === 'draft') { M.innerHTML = pageHead('אישורים', '') + '<div class="card"><p>אחרי שהמנהל.ת שולח.ת את התכנון, הוא עובר במקביל לכל מי שצריך לאשר. כשכל האישורים מגיעים, התכנון עובר לחתימת הרשת.</p>' + (s.signs.items.length ? '<h3>מה יידרש</h3><ul>' + s.signs.items.map(function (x) { return '<li>' + esc(signLbl(x)) + ' · ' + esc(x.who.join(', ') || x.whoName || (x.kind === 'prof' ? 'אין מפקח.ת מקצועי.ת' : '—')) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; return; }
    var own = s.signs.items.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return s.can.sign.indexOf(o.x.kind + '|' + o.x.megama) > -1; });
    var mine = own.filter(function (o) { return o.x.state !== 'ok'; });
    /* מיטל, 9.12.26: המפקח.ת המקצועי.ת והטיפולי.ת רואים רק את הטופס שלהם, בלי טבלת כל האישורים */
    /* גם רפרנט האופק, מאשר הסלים ודורית (כשיש לה מה לאשר) */
    var me = S.me, has = function (r) { return me.roles.indexOf(r) > -1; };
    var signer = !me.admin && !s.can.toSup && (has('מפקח מקצועי') || has('מפקח טיפולי') || has('רפרנט אופק') || has('מאשר סלים') || (has('ספיאנס') && own.length > 0));
    if (signer) {
      M.innerHTML = pageHead(own.length && own[0].x.kind !== 'prof' ? KIND[own[0].x.kind].go : own.some(function (o) { return o.x.kind === 'newmeg'; }) ? 'הצהרה והמלצה' : own.length || has('מפקח מקצועי') ? 'הצהרת מפקח.ת מקצועי.ת' : 'אישורים', s.status === 'pro' ? own.length && own.every(function (o) { return o.x.kind === 'newmeg'; }) ? 'ממליצים על הבקשה. ההחלטה מתקבלת בוועדה.' : 'ממלאים ומאשרים. אם משהו לא תקין, מחזירים למנהל.ת עם סיבה.' : '') +
        mine.map(function (o) { return signForm(o.x, o.i); }).join('') +
        (own.length && !mine.length ? '<div class="card now ok"><h2>האישור שלך נשמר</h2><p>תודה. אין עוד מה למלא בבית הספר הזה.</p></div>' : '') +
        /* מיטל, 10.12.26: כל עוד התכנון בשלב הזה, אפשר לשנות את ההחלטה ואת ההערה */
        own.filter(function (o) { return o.x.state === 'ok'; }).map(function (o) {
          return '<details class="sdet card chg"><summary>' + (o.x.kind === 'newmeg' ? 'המלצת' : 'אישרת') + (o.x.kind === 'prof' ? ' · ' + esc(o.x.megama) : ' · ' + esc(KIND[o.x.kind].what) + (o.x.kind === 'newmeg' ? ' ' + esc(o.x.megama) : '')) + (o.x.at ? ' · ' + esc(fmtAt(o.x.at)) : '') + ' · לשינוי האישור או ההערה</summary>' + signForm(o.x, o.i) + '</details>';
        }).join('') +
        (!own.length ? '<p class="muted">אין כאן טופס שממתין לך.</p>' : '');
    } else M.innerHTML = pageHead('אישורים', 'כל האישורים ניתנים במקביל. מגמה בלי מפקח.ת מקצועי.ת במערכת מסומנת ולא עוצרת.') +
      '<div class="card">' + signsList() + '</div>' +
      (s.can.toSup ? '<div class="card now ok"><h2>כל האישורים התקבלו</h2><p>אפשר להעביר את התכנון ' + nextAfterSigns() + '.</p><div class="btns"><button type="button" class="btn" id="toSup">' + ic('send') + 'העברה ' + nextAfterSigns() + '</button></div></div>' : '') +
      mine.map(function (o) { return signForm(o.x, o.i); }).join('') +
      (s.status === 'pro' && !mine.length && !s.can.toSup ? '<p class="muted">ממתינים לאישורים.</p>' : '');
    if ($('#toSup')) $('#toSup').onclick = function () {
      if (!confirm('להעביר את התכנון ' + nextAfterSigns() + '?')) return;
      api('toSup', { semel: sch.semel }).then(function (r) { if (!r.ok) { toast(errText(r.error)); return; } toast(r.status === 'mateh' ? 'נשלח לרכזת הוועדה' : r.status === 'net' ? 'נשלח לחתימת הרשת' : 'נשלח למפקח.ת הפדגוגי.ת'); S.loadedAt = 0; S.board = null; location.hash = '#s/' + sch.semel; });
    };
    $$('.signf').forEach(function (box) {
      var x = s.signs.items[Number(box.dataset.i)];
      /* טופס של החלטה קיימת: ממולא במה שנשמר */
      if (x.state === 'ok' && x.data) $$('[data-f]', box).forEach(function (el) { if (el.dataset.f !== 'reason' && x.data[el.dataset.f] != null) el.value = x.data[el.dataset.f]; });
      $$('[data-go]', box).forEach(function (b) {
        b.onclick = function () {
          var ok = b.dataset.go === '1', data = {};
          $$('[data-f]', box).forEach(function (el) { data[el.dataset.f] = el.value.trim(); });
          if (!ok && !data.reason) { toast(ERR.noreason); return; }
          if (ok && x.kind === 'prof' && (!data.shop || !data.teachers)) { toast('בוחרים את תקינות הסדנה ואת מצבת המורים.'); return; }
          if (x.kind === 'newmeg' && !data.res) { toast('בוחרים: ממליץ.ה או לא ממליץ.ה.'); return; }
          if (x.kind === 'newmeg' && data.res !== MEG_REC[0] && !data.note) { toast(ERR.megnote); return; }
          if (!confirm(x.kind === 'newmeg' ? 'לשמור את ההמלצה?' : ok ? 'לאשר?' : 'להחזיר את התכנון למנהל.ת?')) return;
          api('sign', { semel: sch.semel, kind: x.kind, megama: x.megama, ok: ok, reason: data.reason, data: data }).then(function (r) {
            if (!r.ok) { toast(r.error === 'missing' ? 'חסר: ' + r.missing.join(', ') : errText(r.error)); return; }
            toast(ok ? 'נשמר' : 'הוחזר למנהל.ת'); S.loadedAt = 0; S.board = null; location.hash = '#s/' + sch.semel + (ok ? '/signs' : ''); route();
          });
        };
      });
    });
  }

  /* ===== היסטוריה ===== */
  function histList() {
    var st = S.sc.steps;
    if (!st.length) return '<p class="muted">עדיין אין פעולות.</p>';
    return '<ul class="hist">' + st.slice().reverse().map(function (x) {
      var rej = /נדחה|הוחזר|לא אושר|נפתח מחדש/.test(x.act);
      return '<li class="' + (rej ? 'rej' : '') + '"><span class="when">' + esc(fmtAt(x.at)) + '</span><span class="what"><b>' + esc(x.act) + '</b> · ' + esc(x.name) +
        (x.n !== '' && !rej && x.stage !== 'draft' && x.stage !== 'pro' ? ' · ' + fmtN(x.n) + ' תלמידים' : '') + (x.reason ? '<span class="why">' + esc(x.reason) + '</span>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  function histView(M) { M.innerHTML = pageHead('היסטוריה', 'מי שלח, מי אישר ומי החזיר, מתי ולמה.') + '<div class="card">' + histList() + '</div>'; }

  route();
})();
