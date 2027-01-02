/* נוער · המערכות של יחידת הנוער — הדף (משימה 1.2, 5.12.26). השרת: רויטל\noar-gas (SPEC-0 §4).
   מאגר ציבורי: אין כאן שום נתון על בית ספר, אדם או מייל. הכול נשלף מהשרת אחרי כניסה, והשרת מסנן לפי מבט.
   ניתוב לפי hash:
     #/                    בית לפי המבט (מטה/מפקח/רשת: כל בתי הספר שבהיקף · מנהל/רכז עם בית ספר אחד: ישר לתיק)
     #/s/<סמל>             תיק בית הספר: כותרת + אריח לכל מקטע מותר
     #/cherum[/<סמל>]      למידה בחירום, רק כשהמתג דלוק (מנהל/רכז: זה הדף היחיד שלהם)
     #/s/<סמל>/<מקטע>      מקטע אחד בדף משלו, עם "→ חזרה"
     #/tochnit/...         תוכנית העבודה של המפקחים (plan.js)
     #/kesher[/mail|/log]  אנשי קשר ומיילים, אדמין בלבד (kesher.js) */
(function () {
  'use strict';
  /* כתובת השרת: להחליף במזהה הפריסה אחרי הפריסה. הבקשות עוברות דרך ApiRoute (api.pedagogiamh.co.il ברשת המשרד) */
  var API = 'https://script.google.com/macros/s/AKfycby5B1DZNqxs35dAZdDQIdh6PNzYHQ1MWQAqhDsxji_WnYKd8SXU_nR6Bj2zqS5eAX777Q/exec';
  var KEY = 'noar_session', AS_KEY = 'noar_as';
  /* דיווח למידה מרחוק (2.1.27): /divuach/ טוען את אותו קובץ. הדף של מנהלים ורכזים במצב חירום, עם שם משלו */
  var DIV = window.NOAR_APP === 'divuach';
  var APP = document.getElementById('app'), SIDE = document.getElementById('side');
  var S = { token: '', me: null, as: '', home: null, schools: {}, homeP: null };
  var MIPUI = window.NoarMipui;   /* מיפוי בית ספרי לפיקוח: mipui.js */
  var MILUY = window.NoarMiluy;   /* מילוי שאלוני אקלים, זמני: miluy.js */
  var PLAN = window.NoarPlan;   /* תוכנית העבודה של המפקחים: plan.js */
  var MONA = window.NoarMona;   /* מונה, הבוט של המטה: mona.js */
  var CHDASH = window.NoarCherum;   /* למידה בחירום, הדשבורד של המטה והמפקחים: cherum.js */
  var KESHER = window.NoarKesher;   /* אנשי קשר ומיילים, אדמין בלבד: kesher.js */

  /* ===== עזרים ===== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4000); }
  function fmtDate(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); return m ? m[3] + '.' + m[2] + '.' + m[1].slice(2) : esc(d); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function fmtN(v) { return isNum(v) ? v.toLocaleString('he-IL') : ''; }
  function fmtPct(v) { return isNum(v) ? Math.round(v * 100) + '%' : ''; }
  function fmtMoney(v) { return isNum(v) ? '₪' + v.toLocaleString('he-IL') : ''; }
  function empty() { return '<span class="empty-v">טרם מולא</span>'; }
  function val(v) { return v === '' || v == null ? empty() : esc(v); }
  var HY = { 5780: 'תש"פ', 5781: 'תשפ"א', 5782: 'תשפ"ב', 5783: 'תשפ"ג', 5784: 'תשפ"ד', 5785: 'תשפ"ה', 5786: 'תשפ"ו', 5787: 'תשפ"ז', 5788: 'תשפ"ח', 5789: 'תשפ"ט', 5790: 'תש"צ' };
  function hy(y) { return HY[Number(y)] || esc(y); }
  var NEW_TEXT = 'בית ספר חדש — אין נתוני עבר';
  /* ממוצעי צמיחה והתמדה להשוואה — כמו בוועדה המלווה (מיטל, 17.12.26: "תעשה אותו דבר"). ארצי, רשת, מגזר מתוך oz6r1.
     נוצר ב-רויטל/vaada-gas/data/pavg-gen.cjs (node pavg-gen.cjs <mosdot.json> <app.js>) — לא לערוך ידנית. AVG: התמדה לכל מחזור [ממוצע, בתי ספר] · GAVG: צמיחה · SCH: סמל → [רשת, מגזר] */
  var PAVG = {"AVG":{"nat":[[0.703,55],[0.677,61]],"net:סכנין":[[0.758,14],[0.777,15]],"sec:ערבי":[[0.734,20],[0.718,24]],"net:עמל":[[0.732,10],[0.673,10]],"net:אורט":[[0.757,7],[0.745,7]],"net:עתיד":[[0.654,12],[0.604,16]],"sec:יהודי":[[0.723,26],[0.695,27]],"sec:חרדי":[[0.495,9],[0.466,10]],"net:דרור":[[0.614,5],[0.638,6]]},"GAVG":{"nat":[-0.042,61],"net:סכנין":[-0.052,15],"sec:ערבי":[-0.087,24],"net:עמל":[-0.119,10],"net:אורט":[-0.079,7],"net:עתיד":[0.004,16],"sec:יהודי":[-0.019,27],"sec:חרדי":[0.048,10],"net:דרור":[0.024,6]},"SCH":{"42919":["עתיד","יהודי"],"42924":["עתיד","חרדי"],"42925":["עתיד","חרדי"],"43403":["דרור","יהודי"],"44008":["עמל","יהודי"],"44011":["עמל","ערבי"],"44050":["עמל","יהודי"],"45001":["אורט","יהודי"],"45002":["אורט","יהודי"],"45005":["אורט","יהודי"],"45007":["אורט","יהודי"],"46101":["נחלים","חרדי"],"51511":["רימונים","יהודי"],"52901":["עתיד","יהודי"],"52909":["עתיד","ערבי"],"52916":["עתיד","ערבי"],"52918":["עתיד","ערבי"],"52919":["עתיד","יהודי"],"52920":["עתיד","יהודי"],"52921":["עתיד","יהודי"],"52922":["עתיד","ערבי"],"52923":["עתיד","חרדי"],"53403":["דרור","יהודי"],"53405":["דרור","יהודי"],"54008":["עמל","ערבי"],"54009":["עמל","חרדי"],"54017":["עמל","יהודי"],"54021":["עמל","יהודי"],"54040":["עמל","יהודי"],"54100":["סכנין","ערבי"],"54101":["סכנין","ערבי"],"54102":["סכנין","ערבי"],"54105":["סכנין","ערבי"],"54106":["סכנין","ערבי"],"54107":["סכנין","ערבי"],"54108":["סכנין","ערבי"],"54109":["סכנין","ערבי"],"54112":["סכנין","ערבי"],"54113":["סכנין","ערבי"],"55003":["אורט","ערבי"],"55400":["ישיבת חנוך לנער","חרדי"],"55501":["כפר זיתים","חרדי"],"55621":["בית אל","יהודי"],"58801":["טל חרמון","חרדי"],"61902":["בית שולמית","חרדי"],"62903":["עתיד","חרדי"],"63401":["דרור","יהודי"],"64001":["עמל","יהודי"],"64100":["סכנין","ערבי"],"64101":["סכנין","ערבי"],"64102":["סכנין","ערבי"],"64103":["סכנין","ערבי"],"65007":["אורט","יהודי"],"65079":["אורט","יהודי"],"82918":["עתיד","יהודי"],"82921":["עתיד","יהודי"],"82922":["עתיד","חרדי"],"82923":["עתיד","יהודי"],"83424":["דרור","יהודי"],"83425":["דרור","ערבי"],"84003":["עמל","ערבי"],"84101":["סכנין","ערבי"],"84102":["סכנין","ערבי"],"84104":["סכנין","ערבי"]}};
  function avgWho(semel, net) { return (PAVG.SCH && PAVG.SCH[String(semel)]) || [net || '', '']; }
  /* צמיחה במילים (עלייה/ירידה), כי היחס עצמו מוצג בערך מוחלט */
  function gWords(x) { var n = Math.round(Math.abs(x) * 100); if (x < -0.15 && n === 15) n = Math.round(Math.abs(x) * 1000) / 10; /* מעט מעבר ליעד: 15.4% ולא 15% */ return n === 0 ? 'יציב (0%)' : (x > 0 ? 'עלייה ' : 'ירידה ') + n + '%'; }
  /* ממוצע אחד מול הערך של בית הספר: האחוז וצבע, בלי הפער בנקודות (מיטל, 21.12.26: "המספרים מבלבלים") — c = ירוק כשבית הספר מעל, אדום כשמתחת */
  function avgCmp(val, avg, words) {
    if (!isNum(val) || !isNum(avg)) return { t: '—', c: '' };
    var d = Math.round((val - avg) * 100);
    return { t: words ? gWords(avg) : Math.round(avg * 100) + '%', c: d > 0 ? 'mk-good' : d < 0 ? 'mk-bad' : '' };
  }
  /* key: 'nat' · 'net:<רשת>' · 'sec:<מגזר>'. c: מחזור 0/1 בהתמדה; null = יחס ההתמדה (ממוצע שני המחזורים). רשת עם בית ספר אחד — אין ממוצע */
  function pAvg(key, c) { var a = PAVG.AVG && PAVG.AVG[key]; if (!a) return null; if (c != null) return a[c] && a[c][1] > 1 ? a[c][0] : null; return a[0] && a[1] && a[0][1] > 1 && a[1][1] > 1 ? (a[0][0] + a[1][0]) / 2 : null; }
  function gAvg(key) { var a = PAVG.GAVG && PAVG.GAVG[key]; return a && a[1] > 1 ? a[0] : null; }
  function avgHeads(who) { return '<th>ממוצע ארצי</th><th>ממוצע רשת' + (who[0] ? ' ' + esc(who[0]) : '') + '</th><th>ממוצע מגזר' + (who[1] ? ' ' + esc(who[1]) : '') + '</th>'; }
  function avgTds(val, who, get, words) { return ['nat', 'net:' + who[0], 'sec:' + who[1]].map(function (k) { return '<td class="n">' + avgCmp(val, get(k), words).t + '</td>'; }).join(''); }
  /* הצבע על הערך של בית הספר ולא על הממוצעים (מיטל, 24.12.26): ירוק = מעל הממוצע הארצי, אדום = מתחתיו */
  function schoolTd(val, nat, txt) { return '<td class="n ' + avgCmp(val, nat).c + '"><b>' + txt + '</b></td>'; }

  var ERR = {
    network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', server: 'משהו השתבש בשרת. מנסים שוב בעוד רגע.',
    bad: 'הבקשה לא תקינה. מרעננים את הדף ומנסים שוב.', badaction: 'הבקשה לא תקינה. מרעננים את הדף ומנסים שוב.',
    forbidden: 'אין למבט הזה הרשאה לדף הזה.', notfound: 'בית הספר לא נמצא.', badmail: 'כתובת המייל לא תקינה.',
    cherum: 'הכניסה למנהלים ולרכזים פדגוגיים פתוחה רק במצב חירום.',
    notlisted: 'המייל הזה לא ברשימה. אפשר לנסות מייל אחר שלך, או ללחוץ "נתקלתם בבעיה?" למטה.',
    closed: 'הכניסה לתפקיד שלך עוד לא נפתחה. נעדכן במייל כשתיפתח.',
    cooldown: 'קוד נשלח לפני פחות מדקה. בודקים במייל (גם בספאם).', quota: 'הגענו למכסת הקודים להיום. מנסים שוב מחר.',
    expired: 'הקוד פג. שולחים קוד חדש.', badcode: 'הקוד לא נכון. מנסים שוב.', toomany: 'יותר מדי ניסיונות. שולחים קוד חדש.'
  };
  function errText(r) {
    if (r && r.error === 'closed' && r.hint === 'cherum') return ERR.cherum;
    if (r && r.error === 'notlisted' && r.hint === 'gmail') return 'כתובת משרד העבודה לא ברשימה. מפקחים נכנסים עם כתובת הג\'ימייל שלהם. מנסים אותה.';
    return ERR[r && r.error] || ERR.server;
  }

  function api(action, data) {
    var body = JSON.stringify(Object.assign({ action: action, token: S.token }, data || {}));
    var route = window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API);
    return route.then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    })
      .then(function (r) { return r.json(); })
      .catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; })
      .then(function (r) {
        if (r && r.error === 'badsession') { logout(true); throw new Error('session'); }
        return r || { ok: false, error: 'server' };
      });
  }
  function readSession() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.token && s.exp > Date.now() ? s : null; } catch (e) { return null; } }
  function logout(silent) {
    if (PLAN) PLAN.reset(silent);
    if (MIPUI) MIPUI.reset();
    if (MILUY) MILUY.reset();
    if (MONA) MONA.reset();
    if (KESHER) KESHER.reset();
    if (CHDASH) CHDASH.reset();
    try { localStorage.removeItem(KEY); sessionStorage.removeItem(AS_KEY); } catch (e) {}
    chForget();
    S.token = ''; S.me = null; S.as = ''; S.home = null; S.homeP = null; S.schools = {};
    if (silent) toast('הכניסה פגה. נכנסים שוב.');
    /* הקישור מהמייל לסיכום הסל נשמר גם כשהכניסה פגה */
    if (location.hash && location.hash !== '#/' && !(silent && /^#\/sal\/ishur\/\d+$/.test(location.hash))) location.hash = '#/'; else route();
  }
  function asArg() { return S.as ? { as: S.as } : {}; }

  /* ===== אייקונים (קו) ===== */
  var IC = {
    back: '<path d="M9 6l6 6-6 6"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    school: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.4c1.6.7 2.6 2.4 3 4.6"/>',
    climate: '<path d="M12 3v2M12 19v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M3 12h2M19 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
    hands: '<path d="M4 12l4-4 3 2 3-3 6 6"/><path d="M4 12l5 5c.8.8 2 .8 2.8 0l1.2-1.2"/><path d="M20 13l-5 5"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M22 9v5"/><path d="M6 11v4.5c1.7 1.3 3.7 2 6 2s4.3-.7 6-2V11"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    alert: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17h.01"/>',
    gap: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>',
    basket: '<path d="M4 9h16l-1.6 9.6a2 2 0 0 1-2 1.4H7.6a2 2 0 0 1-2-1.4L4 9z"/><path d="M8.5 9l3.5-5 3.5 5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    scale: '<path d="M12 4v16M5 20h14"/><path d="M6 8h12M6 8l-3 6a3 3 0 0 0 6 0L6 8zM18 8l-3 6a3 3 0 0 0 6 0l-3-6z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10.5 7.5v5l4-2.5z"/>',
    gear: '<path d="M14.5 6.5a4 4 0 0 0-5.2 5.2L3.5 17.5l3 3 5.8-5.8a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    bars: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.info) + '</svg>'; }

  /* מקטעים: אייקון וקבוצה בתפריט. הכותרת והרשימה עצמה מגיעות מהשרת (menu) בלבד */
  var SEC_IC = { zehut: 'id', maarachot: 'link', talmidim: 'users', tichnunGap: 'scale', aklim: 'climate', chanichut: 'hands', gmar: 'cap', rasmi: 'bars', sadnaot: 'gear', chosarim: 'alert', pearim: 'gap', sal: 'basket', yeadim: 'target', chozkot: 'scale', hatmada: 'trend', tuvaPearim: 'gap', bikurim: 'eye', tehuda: 'wave' };
  var GROUPS = [
    ['snap', 'תמונת מצב', ['zehut', 'maarachot', 'talmidim', 'tichnunGap', 'aklim', 'chanichut', 'gmar', 'rasmi', 'sadnaot']],
    ['track', 'מעקב ויעדים', ['chosarim', 'pearim', 'sal', 'yeadim', 'chozkot']],
    ['sup', 'לפיקוח', ['hatmada', 'tuvaPearim', 'bikurim', 'tehuda']]
  ];
  function groupOf(sec) { if (sec === 'tochnit') return 'sup'; for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][2].indexOf(sec) > -1) return GROUPS[i][0]; return 'snap'; }

  var AUD = { morim: 'מורים', talmidim: 'תלמידים', pedagogia: 'פדגוגיה' };
  /* שדות הלשונית "חניכות" (נכתבת מההזנה של מערכת החניכות, SPEC-2 §3.2). month = yyyymm של החודש שדווח */
  var CHAN_LABELS = { learners: 'לומדים', employedOut: 'מועסקים מחוץ לבית הספר', employedIn: 'מועסקים בבית הספר', attPct: 'נוכחות', hoursSum: 'שעות מספטמבר (סה"כ)', hoursOk: 'עומדים ביעד השעות', hoursN: 'דיווחו שעות' };

  /* ===== מהמערכות (SPEC-2 §4). מערכת אחת בכל פעם. מספרים בלבד ===== */
  var MS_ORDER = [['menor', 'מנור'], ['chanichut', 'חניכות'], ['vaada', 'ועדה מלווה'], ['tichnun', 'תכנון'], ['nispach', 'בעלי תפקידים'], ['hishtal', 'השתלמויות']];   /* בלי תקשוב (עבר להשתלמויות) ובלי תובה (מיטל, 24.12.26) */
  /* ההשתלמויות (מיטל, 24.12.26): sub 'hishtal' ב"מהמערכות", מגיליונות הנוכחות. reg = משתתפים רשומים, yes = מפגשים שבהם נכח נציג, of = מפגשים שהתקיימו */
  var HISHTAL = [['netivim', 'נתיבים לקריירה'], ['pedagogi', 'רכזים פדגוגיים'], ['tikshuv', 'תקשוב ושגרירי חדשנות']];
  function hishtalGaps(d) {
    return HISHTAL.map(function (x) {
      var o = d && d[x[0]];
      return !o ? '' : !o.reg ? x[1] + ': אין משתתף.ת רשום.ה מבית הספר' : o.of > 0 && !o.yes ? x[1] + ': אין נוכחות באף מפגש (0 מתוך ' + o.of + ')' : '';
    });
  }
  var CHAN_STATE = { done: 'דווח', partial: 'דווח חלקית', silent: 'טרם דווח', pending: 'טרם הופעל', none: 'טרם הופעל' };
  var CHAN_LOCK = { all: 'נעול', emp: 'התעסוקה קפואה', '': '' };
  var VA_STATUS = { none: 'טרם נפתחה', prep: 'בהכנה', closed: 'התקיימה' };
  /* השלבים כמו במערכת התכנון (מיטל, 30.12.26): שלב · שם · השלב המקביל בשדה stage */
  var TI_STEPS = [['draft', 'בהכנה אצל המנהל.ת', 'draft'], ['pro', 'אישורים מקצועיים', 'sup'], ['net', 'רשת', 'sup'], ['sup', 'מפקח.ת פדגוגי.ת', 'sup'], ['mateh', 'רכזת הוועדה', 'mateh'], ['vaada', 'ועדת תכנון', 'budget'], ['fin', 'סיום אצל רכזת הוועדה', 'sapiens'], ['done', 'אושרה סופית', 'done']];
  /* step = השלב המדויק. כשאין step, או כש-stage נערך ידנית ולא תואם לו, קובע stage ("sup?" = לא ידוע איזה מהשלושה) */
  function tiStep(stage, step) {
    if (!stage || stage === 'none') return 'none';
    for (var i = 0; i < TI_STEPS.length; i++) if (TI_STEPS[i][0] === step && TI_STEPS[i][2] === stage) return step;
    if (stage === 'sup') return 'sup?';
    for (i = 0; i < TI_STEPS.length; i++) if (TI_STEPS[i][2] === stage) return TI_STEPS[i][0];
    return 'none';
  }
  function tiIdx(k) { if (k === 'sup?') return 1; for (var i = 0; i < TI_STEPS.length; i++) if (TI_STEPS[i][0] === k) return i; return -1; }
  function tiLabel(k) { return k === 'sup?' ? 'אישורים מקצועיים, רשת או מפקח.ת' : k === 'none' ? 'טרם התחילה' : (TI_STEPS[tiIdx(k)] || [])[1] || ''; }
  /* הוגשה = נשלחה לפחות פעם אחת, גם אם הוחזרה לתיקון */
  function tiSent(d) { return !!d && (d.sent === 1 || (!!d.stage && d.stage !== 'none' && d.stage !== 'draft')); }
  function heYm(ym) { var m = /^(\d{4})-(\d{2})$/.exec(String(ym)); return m ? ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'][Number(m[2]) - 1] + ' ' + m[1] : esc(ym); }
  function fmtStamp(s) { var m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(String(s || '')); return m ? m[3] + '.' + m[2] + '.' + m[1].slice(2) + (m[4] ? ' ' + m[4] : '') : ''; }
  /* {sys: {on, checked, data}} מתוך המקטע */
  function msIndex(s) {
    var out = {};
    ((s && s.systems) || []).forEach(function (x) { out[x.id] = { on: !!x.on, checked: x.checked || '', title: x.title, data: null }; });
    ((s && s.rows) || []).forEach(function (r) { if (out[r.sub]) out[r.sub].data = r.data; else out[r.sub] = { on: true, checked: '', data: r.data }; });
    if (out.hishtal && out.hishtal.data) { out.hishtal.on = true; out.hishtal.checked = out.hishtal.data.at || ''; }
    return out;
  }
  function sysUrl(id) { var x = ((S.home && S.home.systems) || []).filter(function (y) { return y.id === id; })[0]; return x ? x.url : ''; }

  /* ===== כותרת, מתג מבט, תפריט ===== */
  function header() {
    var me = S.me;
    $('#userBar').hidden = !me;
    $('#menuBtn').hidden = !me;
    if (!me) { SIDE.hidden = true; return; }
    $('#who').textContent = me.name || '';
    var views = me.views || [];
    $('#viewSw').hidden = views.length < 2;
    if (views.length > 1) {
      $('#viewSel').innerHTML = views.map(function (v) {
        return '<option value="' + esc(v.role) + '"' + (v.role === curRole() ? ' selected' : '') + '>' + esc(v.label) + ' · ' + esc(v.scopeLabel) + '</option>';
      }).join('');
    }
  }
  function curRole() { return S.as || (S.me && S.me.defaultView) || ''; }
  function curView() { var r = curRole(); return (S.me && S.me.views || []).filter(function (v) { return v.role === r; })[0] || null; }
  function singleSchool() { var v = curView(); return !!v && v.count === 1 && (v.role === 'menahel' || v.role === 'rakaz'); }

  $('#viewSel').addEventListener('change', function () {
    if (PLAN) PLAN.reset();
    if (MONA) MONA.reset();
    if (MILUY) MILUY.reset();
    S.as = this.value; S.home = null; S.homeP = null; S.schools = {};
    try { sessionStorage.setItem(AS_KEY, S.as); } catch (e) {}
    if (DIV && !cherumOnly()) { location.href = '../noar/'; return; }
    if (location.hash === '#/' || !location.hash) route(); else location.hash = '#/';
  });
  $('#out').addEventListener('click', function () { if (MIPUI && MIPUI.pending() && !confirm('יש תשובה במיפוי שעוד לא נשמרה. לצאת?')) return; if (PLAN && PLAN.pending() && !confirm('יש שינוי בתוכנית העבודה שעוד לא נשמר. לצאת?')) return; logout(false); });
  function openSide(on) {
    SIDE.classList.toggle('open', on); $('#scrim').hidden = !on;
    $('#menuBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  $('#menuBtn').addEventListener('click', function () { openSide(!SIDE.classList.contains('open')); });
  $('#scrim').addEventListener('click', function () { openSide(false); });
  SIDE.addEventListener('click', function (e) { if (e.target.closest('a')) openSide(false); else if (e.target.closest('[data-close]')) openSide(false); });

  /* חיפוש בתי ספר: שם, כינויים (אם השרת שולח), סמל, עיר/מחוז, רשת. בלי גרשיים וגרש. כל מילה בחיפוש חייבת להופיע */
  function normQ(t) { return String(t == null ? '' : t).replace(/["'`׳״’‘“”]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function schoolHay(s) {
    if (s._hay) return s._hay;
    var al = [].concat(s.aliases || [], s.alias || [], s.oldNames || [], s.oldName || []);
    return (s._hay = normQ([s.name, al.join(' '), s.semel, s.city, s.district, s.network, s.sector].join(' ')));
  }
  function matchSchool(s, q) {
    var toks = normQ(q).split(' ').filter(Boolean), hay = schoolHay(s);
    for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) < 0) return false;
    return true;
  }
  /* חיפוש מהיר בתפריט (מגירה ומחשב): בתי הספר של המבט הנוכחי, מתוך תשובת הבית שכבר נטענה */
  function quickSearchBox() {
    var n = S.home && S.home.schools ? S.home.schools.length : 0;
    if (n < 2) return '';
    return '<div class="qs" role="search"><label class="sr" for="qsq">חיפוש בית ספר</label>' +
      '<input type="search" id="qsq" placeholder="חיפוש בית ספר" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="qsr" aria-label="חיפוש בית ספר">' +
      '<div id="qsr" class="qs-res" role="listbox" aria-label="תוצאות חיפוש בית ספר"></div><p class="sr" id="qsn" role="status" aria-live="polite"></p></div>';
  }
  function bindQuickSearch() {
    var inp = $('#qsq', SIDE); if (!inp) return;
    var res = $('#qsr', SIDE), note = $('#qsn', SIDE), act = -1, hits = [];
    var render = function () {
      var q = inp.value; act = -1;
      if (!normQ(q)) { hits = []; res.innerHTML = ''; note.textContent = ''; inp.setAttribute('aria-expanded', 'false'); return; }
      loadHome().then(function (home) {
        if (inp.value !== q) return;
        var all = (home.schools || []).filter(function (s) { return matchSchool(s, q); });
        hits = all.slice(0, 8);
        res.innerHTML = hits.length ? hits.map(function (s, i) {
          return '<a role="option" id="qso' + i + '" aria-selected="false" href="#/s/' + esc(s.semel) + '"><span>' + esc(s.name) + '</span><small class="n">' + esc(s.semel) + '</small></a>';
        }).join('') + (all.length > hits.length ? '<p class="qs-more">ועוד ' + (all.length - hits.length) + ' — מצמצמים את החיפוש</p>' : '') : '<p class="qs-none">לא נמצא בית ספר</p>';
        note.textContent = hits.length ? 'נמצאו ' + all.length : 'לא נמצא בית ספר';
        inp.setAttribute('aria-expanded', hits.length ? 'true' : 'false');
      }).catch(function () {});
    };
    var mark = function () {
      $$('a', res).forEach(function (a, i) { a.classList.toggle('act', i === act); a.setAttribute('aria-selected', i === act ? 'true' : 'false'); });
      if (act >= 0) inp.setAttribute('aria-activedescendant', 'qso' + act); else inp.removeAttribute('aria-activedescendant');
    };
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); act = (act + 1) % hits.length; mark(); }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); act = act <= 0 ? hits.length - 1 : act - 1; mark(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var t = hits[act >= 0 ? act : 0];
        if (t) { inp.value = ''; render(); openSide(false); location.hash = '#/s/' + t.semel; }
      } else if (e.key === 'Escape') { inp.value = ''; render(); }
    });
  }

  function seesKesher() { return !!KESHER && !!S.me && S.me.admin === true; }
  /* כותרת מתקפלת בתפריט, כמו "המערכות". נפתחת לבד רק כשנמצאים באחד הדפים שלה (מיטל, 29.12.26) */
  function navGroup(title, page, items, open) {
    return '<details class="nav-group"' + (open || items.some(function (x) { return x[0] === page; }) ? ' open' : '') + '><summary>' + title + '</summary>' + items.map(function (x) {
      return '<a href="' + (x[3] || '#/' + x[0]) + '"' + (x[3] ? ' target="_blank" rel="noopener"' : '') + (x[0] === page ? ' class="on" aria-current="page"' : '') + '>' + ic(x[2]) + x[1] + '</a>';
    }).join('') + '</details>';
  }
  function sideMenu(ctx) {
    var h = '<div class="side-head"><b>תפריט</b><button type="button" class="icon-btn" data-close aria-label="סגירת התפריט">' + ic('x') + '</button></div>' + quickSearchBox() + '<nav class="nav">';
    var cur = ctx.sec || '';
    if (!singleSchool()) {
      var all = '<a href="#/"' + (!ctx.semel && !ctx.page ? ' class="on"' : '') + '>' + ic('grid') + 'כל בתי הספר</a>', lv = '';
      /* אדומים, כתומים, ירוקים: טאב לכל צבע (מיטל, 24.12.26). רק כשהשרת שלח מדדים (מטה ומפקחים) */
      if (S.home && (S.home.groups || (S.home.schools || []).some(levelOf))) lv = Object.keys(LEVELS).map(function (p) {
        var L = LEVELS[p];
        return '<a href="#/' + p + '"' + (ctx.page === p ? ' class="on"' : '') + '>' + ic('flag') + L.menu + '<span class="cnt n ' + L.k + '">' + S.home.schools.filter(function (s) { return inLevel(s, L.k); }).length + '</span></a>';
      }).join('');
      /* מקופל גם בדף הבית, ונפתח רק בדפי הקבוצות (מיטל, 29.12.26). בלי קבוצות נשאר קישור רגיל */
      h += lv ? '<details class="nav-group"' + (LEVELS[ctx.page] ? ' open' : '') + '><summary>בתי הספר</summary>' + all + lv + '</details>' : all;
      /* תכנון: כותרת משלו מעל סל תוכניות, ולא תחת "מבט ארצי מהמערכות" (מיטל, 30.12.26) */
      h += navGroup('תכנון', ctx.page, [['d/tichnun/plan', 'תוכנית תשפ"ח', 'scale'], ['d/tichnun/gap', 'פער תשפ"ז', 'gap']]);
      if (salOn()) h += navGroup('סל תוכניות', ctx.page, [['sal', 'כל בתי הספר', 'basket'], ['sal/none', 'עוד לא התחילו', 'clock']]);
      if (MILUY) h += MILUY.menu(ctx.page);
      var mp = MIPUI ? MIPUI.menu(ctx.page) : '';
      h += PLAN ? PLAN.menu(ctx.page, mp) : mp;
      /* שלב 2: דשבורד לכל מערכת מחוברת, על כל בתי הספר שבהיקף */
      h += '<details class="nav-group"' + (ctx.page && ctx.page.indexOf('d/') === 0 && ctx.page !== 'd/chom' && ctx.page.indexOf('d/tichnun') !== 0 ? ' open' : '') + '><summary>מבט ארצי מהמערכות</summary>' + Object.keys(DASHES).filter(function (k) { return k !== 'tichnun'; }).map(function (k) {
        return '<a href="#/d/' + k + '"' + (ctx.page === 'd/' + k ? ' class="on"' : '') + '>' + ic(DASHES[k].icon) + esc(DASHES[k].title) + '</a>';
      }).join('') + '</details>';
      if (seesCherum()) h += '<a href="#/cherum"' + (ctx.page === 'cherum' ? ' class="on"' : '') + '>' + ic('alert') + 'למידה בחירום</a>';
    }
    if (ctx.school) {
      h += '<div class="school-name">' + esc(ctx.school.name) + '</div>';
      h += '<a href="#/s/' + esc(ctx.school.semel) + '"' + (!cur ? ' class="on"' : '') + '>' + ic('school') + 'תיק בית הספר</a>';
      if (seesCherum()) h += '<a href="#/cherum/' + esc(ctx.school.semel) + '">' + ic('alert') + 'למידה בחירום</a>';
      var openG = cur ? groupOf(cur) : '';
      GROUPS.forEach(function (g) {
        var items = (ctx.menu || []).filter(function (m) { return g[2].indexOf(m.id) > -1; });
        if (!items.length) return;
        h += '<details class="nav-group"' + (openG === g[0] ? ' open' : '') + '><summary>' + esc(g[1]) + '</summary>' + items.map(function (m) {
          return '<a href="#/s/' + esc(ctx.school.semel) + '/' + esc(m.id) + '"' + (m.id === cur ? ' class="on"' : '') + '>' + ic(SEC_IC[m.id]) + esc(m.title) + '</a>';
        }).join('') + (PLAN && g[0] === 'sup' ? PLAN.tile(ctx.school.semel, cur === 'tochnit') : '') + (MIPUI && g[0] === 'sup' ? MIPUI.tile(ctx.school.semel) : '') + '</details>';
      });
    }
    var sys = (S.home && S.home.systems) || [];
    if (sys.length) {
      h += '<details class="nav-group"><summary>המערכות</summary>' + sys.map(function (s) {
        return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + ic('external') + esc(s.title) + '</a>';
      }).join('') + '</details>';
    }
    /* אחרי "המערכות" (מיטל, 25.12.26) */
    if (!singleSchool() && seesTehuda()) h += navGroup('תהודה בית ספרית', ctx.page, [['tehuda/dirug', 'דירוג בתי הספר', 'bars'], ['d/chom', 'מפת חום', 'wave']], ctx.page === 'tehuda');
    /* מדריך וסרטונים (מיטל, 28.12.26). רק למי שהמדריך מסביר את המסכים שלהם */
    /* אדמין: המדריך ואנשי הקשר תחת כותרת אחת. לשאר המדריך נשאר פריט רגיל */
    if (seesKesher()) h += navGroup('אדמין', ctx.page, [['madrich', 'מדריך וסרטונים', 'external', 'madrich/'], ['kesher', 'אנשי קשר ומיילים', 'mail']]);
    else if (!singleSchool() && seesTehuda()) h += '<a href="madrich/" target="_blank" rel="noopener">' + ic('external') + 'מדריך וסרטונים</a>';
    SIDE.innerHTML = h + '</nav>';
    SIDE.hidden = false;
    bindQuickSearch();
  }

  /* ===== כניסה ===== */
  function loginView() {
    SIDE.hidden = true;
    document.body.classList.add('at-login');
    APP.innerHTML = '<div class="gate-head"><img src="' + (DIV ? '../noar/' : '') + 'logo-minhal.png" alt="משרד העבודה · מינהל הכשרות מקצועיות ופיתוח כוח אדם"><div class="gate-name">' +
      (DIV ? '<b>דיווח למידה מרחוק</b><small>למנהלים ולרכזים פדגוגיים</small>' : '<b>נוער</b><small>המערכות של יחידת הנוער</small>') + '</div></div>' +
      '<div class="card login"><h1>כניסה</h1>' +
      '<p class="lead">כותבים את כתובת המייל שלך. נשלח אליה קוד כניסה.</p>' +
      '<form id="lf"><label class="f"><span>מייל</span><input type="email" id="le" class="ltr" dir="ltr" autocomplete="email" inputmode="email" required></label>' +
      '<button class="btn" id="lb">שליחת קוד</button></form>' +
      '<form id="lc" hidden><label class="f"><span>הקוד שהגיע במייל</span><input id="lcode" class="code ltr" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>' +
      '<div class="btns"><button class="btn" id="lcb">כניסה</button><button type="button" class="btn ghost" id="lagain">שליחה מחדש</button></div></form>' +
      '<p class="msg" id="lmsg" role="status"></p></div>';
    var em = '';
    var msg = function (t, err) { var m = $('#lmsg'); m.textContent = t; m.classList.toggle('err', !!err); };
    $('#lf').onsubmit = function (e) {
      e.preventDefault(); em = $('#le').value.trim(); $('#lb').disabled = true; msg('הקוד בדרך אליך. זה לוקח כמה שניות…');
      api('codeSend', { email: em, app: DIV ? 'divuach' : undefined }).then(function (r) {
        $('#lb').disabled = false;
        if (!r.ok && r.error !== 'cooldown') { msg(errText(r), true); return; }
        $('#lf').hidden = true; $('#lc').hidden = false;
        msg(r.ok ? 'הקוד נשלח ל-' + em + '. בודקים גם בספאם.' : errText(r));
        $('#lcode').focus();
      }).catch(function () {});
    };
    $('#lagain').onclick = function () { $('#lc').hidden = true; $('#lf').hidden = false; msg(''); };
    $('#lc').onsubmit = function (e) {
      e.preventDefault(); $('#lcb').disabled = true;
      api('codeVerify', { email: em, code: $('#lcode').value, app: DIV ? 'divuach' : undefined }).then(function (r) {
        $('#lcb').disabled = false;
        if (!r.ok) { msg(errText(r), true); if (r.error === 'expired' || r.error === 'toomany') { $('#lc').hidden = true; $('#lf').hidden = false; } return; }
        try { localStorage.setItem(KEY, JSON.stringify({ token: r.token, exp: r.exp, me: r.me })); } catch (err) {}
        S.token = r.token; S.me = r.me; S.as = '';
        route();
      }).catch(function () {});
    };
  }

  /* ===== טעינת נתונים ===== */
  function loadHome() {
    if (S.home && !S.stale) return Promise.resolve(S.home);
    if (!S.homeP) S.homeP = api('home', asArg()).then(function (r) {
      S.homeP = null;
      if (!r.ok) throw r;
      splitRed(r);
      S.stale = false;
      S.home = r; S.me = r.me || S.me;
      try { var s = readSession(); if (s) { s.me = S.me; localStorage.setItem(KEY, JSON.stringify(s)); } } catch (e) {}
      header();
      return r;
    }, function (e) { S.homeP = null; throw e; });
    return S.homeP;
  }
  /* תיק מלא (כל המקטעים המותרים) נשמר; דף מקטע שנפתח ישירות מבקש רק את המקטע שלו */
  function loadSchool(semel, sec) {
    var c = S.schools[semel];
    if (c && (!sec || c.full || (c.sections && c.sections[sec]))) return Promise.resolve(c);
    var req = Object.assign({ semel: semel }, asArg());
    /* תעודת הזהות מציגה גם את המספרים המרכזיים מהמערכות (SPEC-2 §2.6). שני המקטעים פתוחים לכל החמישה */
    /* נתוני המשרד מציגים גם את שורת החניכות החיה (תשפ"ז). שני המקטעים פתוחים לכל החמישה */
    if (sec) req.sections = sec === 'zehut' ? ['zehut', 'maarachot'] : ['rasmi', 'chanichut', 'gmar'].indexOf(sec) > -1 ? ['gmar', 'rasmi', 'chanichut', 'maarachot'] : sec === 'aklim' ? ['aklim', 'sal', 'yeadim'] : sec === 'talmidim' ? [sec, 'tichnunGap', 'maarachot'] : sec === 'chosarim' || sec === 'sadnaot' ? [sec, 'maarachot'] : [sec];
    return api('school', req).then(function (r) {
      if (!r.ok) throw r;
      /* raw = הנתונים כפי שהשרת שלח, לפני הניקוי לתצוגה: מסך העריכה עובד מולם. _ed = העריכות, צמודות לנתונים של השורה */
      r.raw = JSON.parse(JSON.stringify(r.sections || {}));
      cleanSchool(r);
      (r.menu || []).forEach(function (m) { if (m.id === 'tehuda') m.title = 'תהודה בית ספרית'; if (m.id === 'sadnaot') m.title = 'מגמות'; });
      if (!sec) r.full = true;
      else if (c) { r.sections = Object.assign({}, c.sections, r.sections); r.raw = Object.assign({}, c.raw, r.raw); r.full = c.full; }
      S.schools[semel] = r;
      return r;
    });
  }
  function fail(e) {
    presExit();
    if (e && e.message === 'session') return;
    if (DIV && e && e.error === 'forbidden') return divClosed();
    var t = errText(e && e.error ? e : { error: 'server' });
    if (e && (e.error === 'forbidden' || e.error === 'notfound')) {
      toast(t);
      if (location.hash !== '#/') { location.hash = '#/'; return; }
    }
    APP.innerHTML = '<div class="state">' + ic('info') + '<div><b>' + esc(t) + '</b><div class="btns"><a class="btn ghost" href="#/" id="retry">חזרה לדף הבית</a></div></div></div>';
  }

  /* ===== ניתוב ===== */
  function route() {
    if (!S.token) {
      var s = readSession();
      if (s) { S.token = s.token; S.me = s.me || null; try { S.as = sessionStorage.getItem(AS_KEY) || ''; } catch (e) {} }
    }
    if (S.me && S.as && !(S.me.views || []).some(function (v) { return v.role === S.as; })) S.as = '';
    header();
    document.body.classList.remove('ch-only');
    if (!S.token) { presExit(); return loginView(); }
    if (DIV && !divReady()) return;
    /* מנהל.ת סל: אין מבט בנוער, רק דף הסל */
    if (S.me && S.me.sal && !(S.me.views || []).length) { location.replace('../sal/'); return; }
    document.body.classList.remove('at-login');
    openSide(false);
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    if (p[0] === 's' && p[2] === 'sikum' && p[3] === 'live') document.body.classList.add('present'); else presExit();
    APP.innerHTML = '<div class="loading">טוען…</div>';
    /* מצב חירום: מנהל.ת ורכז.ת רואים דף אחד בלבד. לא מבקשים מהשרת שום דבר אחר */
    if (cherumOnly() && !DIV) { location.replace('../divuach/' + (p[0] === 'cherum' ? location.hash : '')); return; }
    if (p[0] === 'cherum' && seesCherum() && !cherumOnly()) {
      /* הדשבורד לא מחכה לדף הבית: שתי הבקשות יוצאות יחד, והתפריט מתעדכן כשדף הבית מגיע (2.1.27) */
      var at = location.hash;
      cherumView(/^\d{1,8}$/.test(p[1] || '') ? p[1] : '').catch(fail);
      loadHome().then(function () { if (location.hash === at) sideMenu({ page: 'cherum' }); }, function () {});
      return;
    }
    if (cherumOnly()) { cherumView(p[0] === 'cherum' && /^\d{1,8}$/.test(p[1] || '') ? p[1] : '').catch(fail); return; }
    loadHome().then(function (home) {
      if (p[0] === 'cherum' && seesCherum()) return cherumView(/^\d{1,8}$/.test(p[1] || '') ? p[1] : '');
      if (LEVELS.hasOwnProperty(p[0])) return levelView(home, p[0]);
      if (p[0] === 'kesher' && seesKesher()) { sideMenu({ page: 'kesher' }); return KESHER.page(p[1] || ''); }
      if (p[0] === 'tehuda' && seesTehuda()) return tehudaView(p[1]);
      if (p[0] === 'sal' && p[1] === 'ishur' && /^\d{1,8}$/.test(p[2] || '') && salOn()) return salSumView(p[2]);
      if (p[0] === 'sal' && salOn()) return salAllView(p[1]);
      if (MONA) MONA.sync(home);
      if (p[0] === 'mipui' && MIPUI && MIPUI.sees() && (!p[1] || /^\d{1,8}$/.test(p[1]))) return MIPUI.page(p.slice(1));
      if (p[0] === 'miluy' && MILUY && MILUY.sees() && !singleSchool()) return MILUY.page();
      if (p[0] === 'tochnit' && PLAN && PLAN.sees()) return PLAN.page(p.slice(1));
      if (p[0] === 'd' && p[1] === 'chom' && !singleSchool() && seesTehuda()) return tehudaHeat();
      if (p[0] === 'd' && DASHES[p[1]] && !singleSchool()) return dashView(p[1], p[2]);
      if (p[0] === 's' && /^\d{1,8}$/.test(p[1] || '')) {
        if (p[2] === 'tochnit' && PLAN && PLAN.sees()) return planSchool(p[1]);
        if (p[2] === 'sikum') return summaryView(p[1], p[3] === 'live');
        if (p[2]) return sectionView(p[1], p[2], p[3]);
        return schoolView(p[1]);
      }
      if (singleSchool() && home.schools.length === 1) { location.replace('#/s/' + home.schools[0].semel); return; }
      return homeView(home);
    }).catch(fail);
  }
  window.addEventListener('hashchange', route);
  /* /divuach/: true = יש מבט דיווח. מטה ומפקחים עוברים לדשבורד בנוער. כניסה שמורה מהסל אין בה מבטים, ולכן שואלים פעם אחת את השרת */
  function divReady() {
    var vs = (S.me && S.me.views) || [], v = vs.filter(function (x) { return x.cherumOnly === true; })[0];
    if (v) { if (!cherumOnly()) { S.as = v.role; header(); } return true; }
    if (vs.length) { location.replace('../noar/#/cherum'); return false; }
    if (S.asked) { divClosed(); return false; }
    S.asked = true;
    document.body.classList.remove('at-login');
    APP.innerHTML = '<div class="loading">טוען…</div>';
    api('cherumGet', {}).then(function (r) {
      if (r.error === 'network' || r.error === 'server') { S.asked = false; throw r; }
      if (r.me) { S.me = r.me; try { var s = readSession(); if (s) { s.me = S.me; localStorage.setItem(KEY, JSON.stringify(s)); } } catch (e) {} }
      route();
    }).catch(fail);
    return false;
  }
  function divClosed() {
    SIDE.hidden = true; $('#menuBtn').hidden = true;
    document.body.classList.remove('at-login');
    APP.innerHTML = stateBox('info', ERR.cherum, 'כשתופעל למידת חירום, הדיווח ייפתח כאן.');
  }

  /* ===== למידה בחירום (27.12.26) =====
     #/cherum = כל בתי הספר שבהיקף · #/cherum/<סמל> = בית ספר אחד. הדף קיים רק כשמתג החירום דלוק (לאדמין תמיד, כדי להדליק).
     מנהל.ת ורכז.ת במצב חירום (view.cherumOnly) רואים רק את הדף הזה, והשרת מסרב להם לכל דבר אחר (Cherum.js) */
  var CH = { date: '', tab: 'today', list: 'miss', seq: 0, dirty: {}, open: {}, fix: false, busy: false, r: null };
  var CH_CLS = { 'למידה מרחוק': 'violet', 'למידה היברידית': 'amber', 'למידה פיזית': 'green', 'חופשה': 'grey' };
  var CH_SHORT = { 'למידה מרחוק': 'מרחוק', 'למידה היברידית': 'היברידית', 'למידה פיזית': 'פיזית', 'חופשה': 'חופשה' };
  var CH_DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'שבת'];
  var CH_ERR = { source: 'אין כרגע חיבור לנתוני הלמידה מרחוק. מנסים שוב בעוד רגע.', notready: 'החיבור לנתוני הלמידה מרחוק עוד לא הוגדר.',
    shabbat: 'בשבת אין דיווח.', onlytoday: 'אפשר לדווח רק על היום. מרעננים את הדף ומנסים שוב.', nogrades: 'בלמידה היברידית מסמנים אילו שכבות בבית הספר.',
    badmode: 'בוחרים מתווה למידה.', noatt: 'כותבים כמה נכחו לפחות בשכבה אחת.', overtotal: 'מספר הנוכחים גדול ממספר התלמידים בשכבה. אם מספר התלמידים השתנה, אפשר לתקן אותו.', nototal: 'חסר מספר התלמידים בשכבה.',
    badnum: 'כותבים מספרים שלמים בלבד.', notext: 'כותבים מה תרצו לעדכן או לבקש.', notopic: 'בוחרים נושא לבקשה.', personal: 'בלי תעודות זהות, טלפונים וכתובות מייל.', nohit: 'כותבים לפחות מספר אחד, או מסמנים שצריך ליווי.', changed: 'בית הספר עדכן את המספרים בינתיים. מוצג עכשיו העדכון האחרון.', nomode: 'קודם מדווחים איך לומדים היום, ואז את הנוכחות.', vacation: 'ביום חופשה אין דיווח נוכחות.', limit: 'נשלחו היום יותר מדי דיווחים. מנסים שוב מחר.' };
  function cherumOnly() { var v = curView(); return !!v && v.cherumOnly === true; }
  function seesCherum() { return !!S.me && (S.me.cherum === true || S.me.admin === true); }
  function chAdd(d, n) { return new Date(new Date(d + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10); }
  function chDow(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
  function chDay(d) { return (chDow(d) === 6 ? 'שבת' : 'יום ' + CH_DAYS[chDow(d)]) + ' ' + fmtDate(d); }
  function chTag(x) { return '<span class="tag ' + (CH_CLS[x.mode] || 'grey') + '">' + esc(CH_SHORT[x.mode] || x.mode) + '</span>'; }
  /* איחור נספר כנוכחות, "לא סומן" לא נכנס לחישוב (כמו בדף ניהול הלמידה מרחוק) */
  function chPct(a) { var n = a.present + a.late + a.absent; return n ? Math.round(100 * (a.present + a.late) / n) + '%' : '—'; }
  function chAttStats(a) {
    return '<div class="pstats">' + stat('נוכחות', chPct(a), null, 'k-ok') + stat('נכחו', a.present + a.late, null, '', a.late ? 'מהם איחרו: ' + a.late : '') + stat('לא נכחו', a.absent) + stat('שיעורים שדווחו', a.lessons) + '</div>';
  }
  function chDateBar(r) {
    return '<div class="ctrl ch-date"><button type="button" class="btn ghost" data-day="-1" aria-label="היום הקודם">הקודם</button><input type="date" id="chDate" aria-label="תאריך" value="' + esc(r.date) + '" max="' + esc(r.today) + '">' +
      '<button type="button" class="btn ghost" data-day="1"' + (r.date >= r.today ? ' disabled' : '') + ' aria-label="היום הבא">הבא</button></div>';
  }
  function chWeek(r, s) {
    var h = '<ul class="list ch-week">';
    for (var i = 0; i < 6; i++) {
      var d = chAdd(r.weekStart, i), x = s.days[d];
      h += '<li' + (d === r.date ? ' class="on"' : '') + '><b>' + chDay(d) + '</b>' + (x ? chTag(x) + (x.grades ? '<span class="small">בבית הספר: ' + esc(x.grades) + '</span>' : '') +
        (x.mode !== 'חופשה' && s.pres && s.pres[d] ? '<span class="small">נוכחות: ' + chRate(s.pres[d]) + '</span>' : '') +
        (x.note ? '<span class="small">' + esc(x.note) + '</span>' : '') + '<span class="small muted">' + (x.by ? esc(x.by) + ' · ' : '') + esc(x.sent) + '</span>' : '<span class="small muted">' + (d > r.today ? '—' : 'לא דווח') + '</span>') + '</li>';
    }
    return h + '</ul>';
  }
  function chForm(r, s) {
    if (!r.canReport || r.date !== r.today) return '';
    if (chDow(r.today) === 6) return stateBox('clock', 'בשבת אין דיווח', '');
    var x = s.days[r.today];
    return '<form class="card ch-form" id="chForm"><h2>איך לומדים היום?</h2><p class="small muted">' + chDay(r.today) + (x ? ' · דווח ב-' + esc(x.sent) + (x.by ? ' על ידי ' + esc(x.by) : '') + '. אפשר לעדכן עד סוף היום.' : '') + '</p>' +
      '<fieldset class="ch-modes"><legend class="sr">מתווה הלמידה</legend>' + r.modes.map(function (m) { return '<label><input type="radio" name="chMode" value="' + esc(m) + '"' + (x && x.mode === m ? ' checked' : '') + '><span>' + esc(m) + '</span></label>'; }).join('') + '</fieldset>' +
      '<fieldset class="ch-modes ch-gr" id="chGr"' + (x && x.grades ? '' : ' hidden') + '><legend>אילו שכבות בבית הספר?</legend>' + r.grades.map(function (g) { return '<label><input type="checkbox" value="' + esc(g) + '"' + (x && (x.grades || '').split(', ').indexOf(g) > -1 ? ' checked' : '') + '><span>' + esc(g) + '</span></label>'; }).join('') + '</fieldset>' +
      '<button class="btn">' + (x ? 'עדכון הדיווח' : 'שליחת הדיווח') + '</button><p class="msg" id="chMsg" role="status"></p></form>';
  }
  /* ===== נוכחות לפי שכבה (2.1.27). בית הספר כותב רק כמה נכחו; מספר התלמידים מהנתון השמור, ואפשר לתקן אותו ===== */
  var CH_G = [['g9', 'ט׳'], ['g10', 'י׳'], ['g11', 'י״א'], ['g12', 'י״ב']];
  function chRate(x) { return x && x.t ? Math.round(100 * x.p / x.t) + '%' : '—'; }
  function chAttCard(r, s) {
    var x = s.days[r.date], pr = s.pres && s.pres[r.date], can = r.canReport && r.date === r.today && chDow(r.today) !== 6, T = s.totals || {};
    if (x && x.mode === 'חופשה') return '';
    var h = '<h2>כמה תלמידים נכחו' + (r.date === r.today ? ' היום' : ' · ' + chDay(r.date)) + '?</h2>';
    if (can && !x) return '<div class="card">' + h + '<p class="muted">אחרי שמדווחים איך לומדים היום, כותבים כאן כמה נכחו בכל שכבה. אפשר גם בהמשך היום.</p></div>';
    if (!can && !pr) return x ? '<div class="card">' + h + '<p class="muted">לא דווחה נוכחות.</p></div>' : '';
    var none = !Object.keys(T).length, fix = can && (CH.fix || none);
    var rows = CH_G.filter(function (g) { return can ? fix || T[g[0]] : pr.g[g[0]]; }).map(function (g) {
      var k = g[0], v = pr && pr.g[k], t = can ? T[k] || '' : v[1];
      return '<tr><th scope="row">' + g[1] + '</th><td>' + (fix ? '<input type="text" inputmode="numeric" maxlength="4" autocomplete="off" data-t="' + k + '" aria-label="תלמידים בשכבה ' + g[1] + '" value="' + t + '">' : '<span class="n" data-tv="' + k + '">' + t + '</span>') + '</td>' +
        '<td>' + (can ? '<input type="text" inputmode="numeric" maxlength="4" autocomplete="off" data-p="' + k + '" aria-label="נכחו בשכבה ' + g[1] + '" value="' + (v ? v[0] : '') + '">' : '<span class="n">' + v[0] + '</span>') + '</td><td class="n" data-r="' + k + '">' + (v ? chRate({ p: v[0], t: v[1] }) : '') + '</td></tr>';
    }).join('');
    var tbl = '<table class="ch-at"><thead><tr><th scope="col">שכבה</th><th scope="col">תלמידים</th><th scope="col">נכחו</th><th scope="col">אחוז</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><th scope="row">סה״כ</th><td class="n" id="chTt">' + (pr ? pr.t : '') + '</td><td class="n" id="chTp">' + (pr ? pr.p : '') + '</td><td class="n" id="chTr">' + (pr ? chRate(pr) : '') + '</td></tr></tfoot></table>';
    var who = pr ? '<p class="small muted">דווח ב-' + esc(pr.at) + (pr.by ? ' על ידי ' + esc(pr.by) : '') + (can ? '. אפשר לעדכן עד סוף היום.' : '') + (pr.fix ? ' מספר התלמידים תוקן על ידי בית הספר.' : '') + '</p>' : can ? '<p class="small muted">כותבים רק כמה נכחו. שכבה שלא למדה היום משאירים ריקה.</p>' : '';
    if (!can) return '<div class="card">' + h + who + tbl + '</div>';
    return '<form class="card ch-form" id="chAtt" novalidate>' + h + who + (none ? '<p class="small">אין לנו עדיין את מספר התלמידים לפי שכבה. כותבים גם אותו, והוא יישמר.</p>' : '') + tbl +
      '<div class="btns"><button class="btn">' + (pr ? 'עדכון הנוכחות' : 'שליחת הנוכחות') + '</button>' + (fix ? '' : '<button type="button" class="btn ghost" id="chFix">מספר התלמידים השתנה</button>') + '</div><p class="msg" id="chAmsg" role="status"></p></form>';
  }
  function chAttVals(f) {
    var o = {}, tot = (CH.r && CH.r.schools[0].totals) || {};
    CH_G.forEach(function (g) { var k = g[0], p = $('[data-p=' + k + ']', f), t = $('[data-t=' + k + ']', f); o[k] = { p: p ? p.value.trim() : '', t: t ? t.value.trim() : String(tot[k] || '') }; });
    return o;
  }
  function chAttCalc(f) {
    var v = chAttVals(f), P = 0, T = 0, n = 0, num = function (x) { return /^\d+$/.test(x) ? +x : null; };
    CH_G.forEach(function (g) {
      var k = g[0], p = num(v[k].p), t = num(v[k].t), c = $('[data-r=' + k + ']', f), i = $('[data-p=' + k + ']', f); if (!c) return;
      var over = p !== null && t !== null && p > t;
      c.textContent = p === null || !t ? '' : over ? 'גדול מדי' : chRate({ p: p, t: t }); c.classList.toggle('bad', over); i.setAttribute('aria-invalid', over ? 'true' : 'false');
      if (p !== null && t && !over) { P += p; T += t; n++; }
    });
    $('#chTp').textContent = n ? P : ''; $('#chTt').textContent = n ? T : ''; $('#chTr').textContent = n ? chRate({ p: P, t: T }) : '';
  }
  /* ===== עדכונים ובקשות, ומעגלי פגיעה (2.1.27, CherumUpd.js) ===== */
  var CH_HIT = [['Inj', 'נפצעו'], ['Loss', 'איבדו אדם קרוב'], ['Home', 'הבית נפגע או שפונו']];
  function chWhen(a) { return fmtDate(String(a).slice(0, 10)).slice(0, 5) + ' בשעה ' + String(a).slice(11, 16); }
  function chStateTag(x) { return x.state ? '<span class="tag ' + (x.state === 'טופל' ? 'green' : 'amber') + '">' + esc(x.state) + '</span>' : '<span class="tag grey">נשלח</span>'; }
  function chStateBtns(r, semel, what, x) {
    if (!r.canState) return '';
    return '<div class="ch-st">' + [['בטיפול', 'בטיפול'], ['טופל', 'טופל'], ['', 'פתיחה מחדש']].filter(function (b) { return b[0] !== x.state && (b[0] !== '' || x.state === 'טופל') && !(x.state === 'טופל' && b[0]); }).map(function (b) {
      return '<button type="button" class="btn ghost" data-st="' + esc([semel, what, x.id || '', b[0]].join('|')) + '">' + b[1] + '</button>'; }).join('') + '</div>';
  }
  function chReqLi(r, semel, q) {
    return '<li class="ch-rq' + (q.urgent && q.state !== 'טופל' ? ' urg' : '') + '"><div><b>' + (q.kind === 'req' ? 'בקשה: ' + esc(q.topic) : 'הערה') + '</b> ' + (q.urgent ? '<span class="tag red">דחוף</span> ' : '') + (q.kind === 'req' ? chStateTag(q) : '') + '<p>' + esc(q.text) + '</p><small>' + (q.by ? esc(q.by) + ' · ' : '') + chWhen(q.at) + '</small></div>' + (q.kind === 'req' ? chStateBtns(r, semel, 'req', q) : '') + '</li>';
  }
  function chHitBox(r, semel, x) {
    var row = function (k, l) { return '<tr><th scope="row">' + l + '</th><td class="n">' + x['s' + k] + '</td><td class="n">' + x['t' + k] + '</td></tr>'; };
    return '<div class="ch-hit"><p><b>מעגלי פגיעה</b> ' + chStateTag(x) + (x.help ? ' <span class="tag red">צריך ליווי</span>' : '') + '</p>' + (x.n ? '<table class="ch-at"><thead><tr><th></th><th scope="col">צוות</th><th scope="col">תלמידים</th></tr></thead><tbody>' + CH_HIT.map(function (k) { return row(k[0], k[1]); }).join('') + '</tbody></table>' : '') + '<small>' + (x.by ? esc(x.by) + ' · ' : '') + chWhen(x.at) + '</small>' + chStateBtns(r, semel, 'circle', x) + '</div>';
  }
  function chUpd(r, s) {
    var can = r.canReport && r.date === r.today, Q = s.reqs, x = s.hit;
    if (!r.on || (!can && !(Q && Q.length) && !x)) return '';
    var h = '<div class="card ch-up" id="chUp"><h2>עדכונים ובקשות</h2>';
    if (!Q) return h + '<div class="loading">טוען…</div></div>';
    if (can) {
      h += '<p class="small muted">הכול רשות. העדכון מגיע למטה ולמפקחים של בית הספר.</p><p class="ch-tel">' + ic('alert') + '<span>במקרה דחוף מתקשרים למפקח.ת. ייתכן שלא נראה את הדיווח כאן מיד.</span></p>' +
        '<details data-d="req"' + (CH.open.req ? ' open' : '') + '><summary>הערה או בקשה</summary><form id="chReq" class="ch-form" novalidate>' +
        '<fieldset class="ch-modes ch-2"><legend class="sr">סוג</legend>' + [['note', 'הערה'], ['req', 'בקשה']].map(function (k) { return '<label><input type="radio" name="chKind" value="' + k[0] + '" data-u' + (k[0] === 'note' ? ' checked' : '') + '><span>' + k[1] + '</span></label>'; }).join('') + '</fieldset>' +
        '<div id="chRq" hidden><label class="f"><span>במה צריך עזרה?</span><select id="chTopic" data-u><option value="">בוחרים נושא</option>' + r.topics.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></label><label class="ch-ck"><input type="checkbox" id="chUrg" data-u><span>דחוף</span></label></div>' +
        '<label class="f"><span>תוכן (בלי שמות של תלמידים)</span><textarea id="chText" rows="3" maxlength="600" data-u></textarea></label><button class="btn">שליחה</button><p class="msg" id="chRmsg" role="status"></p></form></details>' +
        '<details data-d="hit"' + (CH.open.hit ? ' open' : '') + '><summary>מעגלי פגיעה בצוות ובתלמידים</summary><form id="chHit" class="ch-form" novalidate><p class="small muted">כותבים את המצב נכון לעכשיו, במספרים בלבד. לא כותבים שמות או פרטים מזהים.</p>' +
        '<table class="ch-at ch-ht"><thead><tr><th></th><th scope="col">צוות</th><th scope="col">תלמידים</th></tr></thead><tbody>' + CH_HIT.map(function (k) { return '<tr><th scope="row">' + k[1] + '</th>' + [['s', 'צוות'], ['t', 'תלמידים']].map(function (g) { var v = x && x[g[0] + k[0]]; return '<td><input type="text" inputmode="numeric" maxlength="4" autocomplete="off" data-u id="ch' + g[0] + k[0] + '" data-h="' + g[0] + k[0] + '" aria-label="' + g[1] + ': ' + k[1] + '" value="' + (v || '') + '"></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
        '<label class="ch-ck"><input type="checkbox" id="chHelp" data-u' + (x && x.help ? ' checked' : '') + '><span>צריך ליווי</span></label><button class="btn">' + (x ? 'עדכון המצב' : 'שליחה') + '</button><p class="msg" id="chHmsg" role="status"></p></form></details>';
    }
    if (x) h += chHitBox(r, s.semel, x);
    if (Q.length) h += '<ul class="ch-rqs">' + Q.map(function (q) { return chReqLi(r, s.semel, q); }).join('') + '</ul>';
    return h + '</div>';
  }
  /* סימון הטיפול של המטה. אותם כפתורים בדף בית הספר ובדשבורד */
  function chBindState(r, draw) {
    $$('[data-st]').forEach(function (b) { b.onclick = function () {
      var p = b.dataset.st.split('|'), s = r.schools.filter(function (x) { return x.semel === p[0]; })[0]; if (!s) return;
      $$('button', b.parentNode).forEach(function (z) { z.disabled = true; });
      api('cherumState', Object.assign({ semel: p[0], what: p[1], id: p[2], state: p[3], at: p[1] === 'circle' && s.hit ? s.hit.at : '' }, asArg())).then(function (x) {
        if (!x.ok && x.error !== 'changed') { $$('button', b.parentNode).forEach(function (z) { z.disabled = false; }); toast(errText(x)); return; }
        if (p[1] === 'circle') s.hit = x.item; else s.reqs = s.reqs.map(function (q) { return q.id === x.item.id ? x.item : q; });
        /* הדגל של מה שטופל יורד מיד; השאר מתעדכן בטעינה הבאה */
        if (x.ok && s.flags) { if (p[1] === 'circle') s.flags = s.flags.filter(function (f) { return f.k !== 1 || p[3] !== 'טופל'; }); else if (p[3] === 'טופל' && !s.reqs.some(function (q) { return q.urgent && q.state !== 'טופל'; })) s.flags = s.flags.filter(function (f) { return f.k !== 2; }); if (!s.reqs.some(function (q) { return q.kind === 'req' && !q.urgent && !q.state; })) s.flags = s.flags.filter(function (f) { return f.k !== 6; }); }
        CH.seq++; draw(); toast(x.ok ? (p[3] ? 'סומן: ' + p[3] : 'נפתח מחדש') : CH_ERR.changed);
      }).catch(fail); }; });
  }
  /* התשובה האחרונה נשמרת בדפדפן ומוצגת מיד בכניסה חוזרת, והעדכון מגיע ברקע. רק של היום ושל אותה כניסה. נמחקת ביציאה */
  var CH_KEY = 'noar_cherum';
  function chToday() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); }
  function chStoreKey(semel) { return [S.token.slice(-16), curRole(), semel || '', CH.date || ''].join('|'); }
  function chRecall(k) { try { var o = JSON.parse(localStorage.getItem(CH_KEY) || 'null'); return o && o.k === k && o.r.today === chToday() ? o.r : null; } catch (e) { return null; } }
  /* בקשות, מעגלי פגיעה ודגלים לא נשמרים במכשיר */
  function chSlim(r) { var o = JSON.parse(JSON.stringify(r)); delete o.flags; o.schools.forEach(function (s) { delete s.reqs; delete s.hit; delete s.flags; }); return o; }
  function chStore(k, r) { if (CH.date) return; try { localStorage.setItem(CH_KEY, JSON.stringify({ k: k, r: chSlim(r) })); } catch (e) {} }
  function chForget() { CH.date = ''; CH.fix = false; CH.dirty = {}; CH.open = {}; CH.r = null; CH.seq++; CH.busy = false; try { localStorage.removeItem(CH_KEY); } catch (e) {} }
  /* מה שכבר סימנו או הקלידו נשאר גם כשהנתונים מהשרת מגיעים באמצע */
  function chKeep() {
    var k = {}, f = $('#chForm'), a = $('#chAtt');
    if (f && CH.dirty.mode) { var m = $('[name=chMode]:checked', f); k.mode = { m: m ? m.value : '', g: $$('#chGr input:checked').map(function (i) { return i.value; })}; }
    if (a && CH.dirty.att) k.att = chAttVals(a);
    if ($('#chReq') && CH.dirty.up) k.up = $$('#chUp [data-u]').map(function (i) { return i.type === 'radio' || i.type === 'checkbox' ? i.checked : i.value; });
    var e = document.activeElement; if (e && APP.contains(e)) k.focus = e.id ? '#' + e.id : e.dataset.p ? '[data-p=' + e.dataset.p + ']' : e.dataset.t ? '[data-t=' + e.dataset.t + ']' : '';
    return k;
  }
  function chPut(k) {
    var f = $('#chForm'), a = $('#chAtt');
    if (f && k.mode) { $$('[name=chMode]', f).forEach(function (i) { i.checked = i.value === k.mode.m; }); $$('#chGr input').forEach(function (i) { i.checked = k.mode.g.indexOf(i.value) > -1; }); $('#chGr').hidden = k.mode.m !== 'למידה היברידית'; }
    if (a && k.att) { CH_G.forEach(function (g) { ['p', 't'].forEach(function (x) { var i = $('[data-' + x + '=' + g[0] + ']', a); if (i && k.att[g[0]][x] !== '') i.value = k.att[g[0]][x]; }); }); }
    if (a) chAttCalc(a);
    if (k.up && $('#chReq')) $$('#chUp [data-u]').forEach(function (i, n) { if (i.type === 'radio' || i.type === 'checkbox') i.checked = k.up[n]; else i.value = k.up[n]; });
    if ($('#chRq')) $('#chRq').hidden = !$('[name=chKind][value=req]').checked;
    if (k.focus && $(k.focus, APP)) $(k.focus, APP).focus({ preventScroll: true });
  }
  /* לפני שהתשובה הראשונה מגיעה: הטופס עצמו כבר מוצג, ושליחה מוקדמת מחכה לנתונים */
  function chDraft() {
    var v = curView(), d = chToday();
    if (!v || v.count !== 1 || CH.date) return null;
    return { draft: true, canReport: true, today: d, date: d, weekStart: chAdd(d, -chDow(d)), modes: Object.keys(CH_SHORT), grades: ['ט׳', 'י׳', 'י״א', 'י״ב', 'י״ג', 'י״ד'], mine: [], schools: [{ semel: '', name: v.scopeLabel, days: {}, pres: {}, att: null }] };
  }
  function chSchool(r) {
    var s = r.schools[0], a = s.att;
    var h = '<div class="page-head"><h1>למידה בחירום</h1><div class="meta">' + esc(s.name) + (s.semel ? ' · <span class="n">' + esc(s.semel) + '</span>' : '') + '<span id="chUpd" role="status"></span></div></div>';
    if (r.draft) return h + chForm(r, s) + '<div class="card"><div class="loading">טוען את נתוני השבוע…</div></div>';
    if (r.mine.length > 1) h += '<div class="ctrl"><select id="chSchool" aria-label="בית ספר">' + r.mine.map(function (m) { return '<option value="' + esc(m.semel) + '"' + (m.semel === s.semel ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select></div>';
    h += chForm(r, s) + chAttCard(r, s) + chUpd(r, s) + chDateBar(r) + '<div class="card"><h2>מתווה הלמידה בשבוע הזה</h2>' + chWeek(r, s) + '</div>';
    /* מה שמורים רשמו בדף ניהול הלמידה מרחוק, לפי שיעור. מוצג רק כשיש */
    if (!a) return h;
    h += '<div class="card"><h2>מה שהמורים רשמו בשיעורים · ' + chDay(r.date) + '</h2>';
    h += chAttStats(a) + '<ul class="list ch-cls">' + a.cls.map(function (c) {
      return '<li><b>' + esc(c.cls) + '</b><span class="n">' + chPct(c) + '</span><span class="small">נכחו ' + (c.present + c.late) + ' · לא נכחו ' + c.absent + (c.unmarked ? ' · לא סומנו ' + c.unmarked : '') + (c.lessons > 1 ? ' · ' + c.lessons + ' שיעורים' : '') + '</span></li>'; }).join('') + '</ul>';
    return h + '<p class="src"><a href="https://pedagogiamh.co.il/nihul-merachok.html?direct=1" target="_blank" rel="noopener">הדף שבו המורים מדווחים נוכחות</a></p></div>';
  }
  function cherumView(semel) {
    var only = cherumOnly(), hash = location.hash, seq = ++CH.seq, key = chStoreKey(semel);
    document.body.classList.toggle('ch-only', only);
    if (only) { SIDE.hidden = true; $('#menuBtn').hidden = true; } else sideMenu({ page: 'cherum' });
    var req = Object.assign({}, asArg()), one = !!semel || only, r = null, early = false;
    if (semel) req.semel = semel;
    if (CH.date) req.date = CH.date;
    var upd = function (on) { var u = $('#chUpd'); if (u) u.textContent = on ? ' · מעדכנים…' : ''; };
    var draw = function () {
        var keep = one ? chKeep() : {};
        CH.r = r;
        APP.innerHTML = one ? (only ? '' : backLink('#/cherum', 'חזרה ללמידה בחירום, כל בתי הספר')) + chSchool(r) : CHDASH.html(r);
        $$('[data-day]').forEach(function (b) { b.onclick = function () { CH.date = chAdd(r.date, +b.dataset.day); if (CH.date >= r.today) CH.date = ''; CH.dirty = {}; cherumView(semel).catch(fail); }; });
        if ($('#chDate')) $('#chDate').onchange = function () { if (this.value) { CH.date = this.value >= r.today ? '' : this.value; CH.dirty = {}; cherumView(semel).catch(fail); } };
        if (!one) CHDASH.bind(r, draw, function () { if (location.hash === hash) cherumView(semel).catch(fail); });
        $$('[data-copy]').forEach(function (b) { b.onclick = function () { var t = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('הרשימה הועתקה'); }, function () { window.prompt('להעתקה:', t); }); }; });
        if ($('#chSchool')) $('#chSchool').onchange = function () { CH.dirty = {}; CH.fix = false; location.hash = '#/cherum/' + this.value; };
        if ($('#chSw')) $('#chSw').onclick = function () {
          if (!confirm(r.on ? 'לכבות את מצב החירום? הדיווח של המנהלים והרכזים ייסגר מיד.' : 'להפעיל מצב חירום? מנהלים ורכזים פדגוגיים יוכלו להיכנס לדף הדיווח.')) return;
          this.disabled = true;
          api('adminConfig', { key: 'cherumOpen', value: r.on ? 'לא' : 'כן' }).then(function (x) { if (!x.ok) throw x; S.me.cherum = !r.on; toast(r.on ? 'מצב חירום כבוי' : 'מצב חירום פועל'); return cherumView(semel); }).catch(fail);
        };
        if (one) { bindMode(); bindAtt(); bindUp(); chPut(keep); }
        chBindState(r, draw);
    };
    /* אחרי ששלחו: הדף מתעדכן מיד ממה שהשרת אישר, בלי לטעון הכול מחדש. תשובה ישנה שעוד בדרך לא תדרוס */
    var saved = function (what, text) { CH.seq++; CH.busy = false; CH.dirty[what] = false; chStore(key, r); draw(); toast(text); };
    var bindMode = function () {
      var f = $('#chForm'); if (!f) return;
      var mode = function () { var m = $('[name=chMode]:checked', f); return m ? m.value : ''; };
      f.oninput = function () { CH.dirty.mode = true; };
      $$('[name=chMode]', f).forEach(function (i) { i.onchange = function () { CH.dirty.mode = true; $('#chGr').hidden = mode() !== 'למידה היברידית'; }; });
      f.onsubmit = function (e) {
        e.preventDefault();
        var msg = $('#chMsg'), btn = $('button', f), g = $$('#chGr input:checked').map(function (i) { return i.value; }), m = mode(), old = r.schools[0].days[r.today], note = (old && old.note) || '';   /* הערה מהדף באתר נשמרת */
        var say = function (t) { CH.busy = false; msg.textContent = t; msg.classList.add('err'); btn.disabled = false; };
        if (!m) return say(CH_ERR.badmode);
        if (m === 'למידה היברידית' && !g.length) return say(CH_ERR.nogrades);
        btn.disabled = true; msg.classList.remove('err'); msg.textContent = 'שולחים…';
        if (r.draft) { early = true; CH.dirty.mode = true; return; }
        CH.busy = true;
        api('cherumReport', Object.assign({ semel: r.schools[0].semel, mode: m, grades: g, note: note, date: r.today }, asArg())).then(function (x) {
          if (!x.ok) return say(CH_ERR[x.error] || errText(x));
          if (location.hash !== hash) { CH.busy = false; return; }
          r.schools[0].days[r.today] = { mode: m, grades: m === 'למידה היברידית' ? g.join(', ') : '', note: note, by: S.me.name || '', sent: new Date().toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' }) };
          saved('mode', x.updated ? 'הדיווח עודכן' : 'הדיווח נשלח');
        }).catch(function (e) { CH.busy = false; fail(e); });
      };
    };
    var bindAtt = function () {
      var f = $('#chAtt'); if (!f) return;
      f.oninput = function () { CH.dirty.att = true; chAttCalc(f); $('#chAmsg').textContent = ''; };
      if ($('#chFix')) $('#chFix').onclick = function () { CH.fix = true; CH.dirty.att = true; draw(); var i = $('[data-t]'); if (i) i.focus(); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var msg = $('#chAmsg'), btn = $('button', f), v = chAttVals(f), bad = '', n = 0;
        var say = function (t) { CH.busy = false; msg.textContent = t; msg.classList.add('err'); btn.disabled = false; };
        CH_G.forEach(function (g) { var x = v[g[0]]; if (x.p !== '') n++; if (/\D/.test(x.p + x.t)) bad = bad || 'badnum'; else if (x.p !== '' && !+x.t) bad = bad || 'nototal'; else if (+x.p > +x.t) bad = bad || 'overtotal'; });
        if (bad || !n) return say(CH_ERR[bad || 'noatt']);
        btn.disabled = true; msg.classList.remove('err'); msg.textContent = 'שולחים…'; CH.busy = true;
        api('cherumAttend', Object.assign({ semel: r.schools[0].semel, date: r.today, g: v }, asArg())).then(function (x) {
          if (!x.ok) return say(CH_ERR[x.error] || errText(x));
          if (location.hash !== hash) { CH.busy = false; return; }
          r.schools[0].pres[r.today] = x.pres; r.schools[0].totals = x.totals; CH.fix = false;
          saved('att', x.updated ? 'הנוכחות עודכנה' : 'הנוכחות נשלחה');
        }).catch(function (e) { CH.busy = false; fail(e); });
      };
    };
    var bindUp = function () {
      var f = $('#chReq'), g = $('#chHit'); if (!f) return;
      $$('#chUp details').forEach(function (d) { d.ontoggle = function () { CH.open[d.dataset.d] = d.open; }; });
      $('#chUp').oninput = function () { CH.dirty.up = true; $('#chRmsg').textContent = ''; $('#chHmsg').textContent = ''; };
      $$('[name=chKind]', f).forEach(function (i) { i.onchange = function () { CH.dirty.up = true; $('#chRq').hidden = i.value !== 'req'; }; });
      var send = function (form, msg, action, data, done) {
        var btn = $('button', form), m = $(msg), say = function (t) { CH.busy = false; m.textContent = t; m.classList.add('err'); btn.disabled = false; };
        btn.disabled = true; m.classList.remove('err'); m.textContent = 'שולחים…'; CH.busy = true;
        api(action, Object.assign({ semel: r.schools[0].semel }, data, asArg())).then(function (x) {
          if (!x.ok) return say(CH_ERR[x.error] || errText(x));
          if (location.hash !== hash) { CH.busy = false; return; }
          done(x);
        }).catch(function (e) { CH.busy = false; fail(e); });
      };
      f.onsubmit = function (e) {
        e.preventDefault();
        var kind = $('[name=chKind]:checked', f).value, text = $('#chText').value.trim(), topic = $('#chTopic').value, m = $('#chRmsg');
        var no = kind === 'req' && !topic ? 'notopic' : !text ? 'notext' : '';
        if (no) { m.textContent = CH_ERR[no]; m.classList.add('err'); return; }
        send(f, '#chRmsg', 'cherumNote', { kind: kind, text: text, topic: topic, urgent: $('#chUrg').checked }, function (x) {
          var s = r.schools[0]; s.reqs = [x.item].concat(s.reqs.filter(function (q) { return q.id !== x.item.id; }));
          f.reset(); CH.open.req = false; saved('req', kind === 'req' ? 'הבקשה נשלחה' : 'ההערה נשלחה');
        });
      };
      g.onsubmit = function (e) {
        e.preventDefault();
        var n = {}, bad = false, m = $('#chHmsg');
        $$('[data-h]', g).forEach(function (i) { var v = i.value.trim(); if (/\D/.test(v)) bad = true; n[i.dataset.h] = v; });
        if (bad) { m.textContent = CH_ERR.badnum; m.classList.add('err'); return; }
        send(g, '#chHmsg', 'cherumCircle', { n: n, help: $('#chHelp').checked }, function (x) { r.schools[0].hit = x.circle.n || x.circle.help ? x.circle : null; CH.open.hit = false; saved('hit', 'העדכון נשלח'); });
      };
    };
    var hit = chRecall(key);
    if (hit || (only && chDraft())) { r = hit || chDraft(); draw(); if (hit) upd(true); }
    return api('cherumGet', req).then(function (x) {
      if (location.hash !== hash || seq !== CH.seq) return;
      if (!x.ok && CH_ERR[x.error]) {
        if (hit) { upd(false); toast(CH_ERR[x.error]); return; }
        APP.innerHTML = stateBox('info', CH_ERR[x.error], '') + '<div class="btns"><button type="button" class="btn ghost" id="chRetry">ניסיון נוסף</button></div>'; $('#chRetry').onclick = route; return;
      }
      if (!x.ok) throw x;
      if (CH.busy) return;   /* באמצע שליחה: הדף יתעדכן ממנה */
      delete x.me;
      var same = hit && JSON.stringify(hit) === JSON.stringify(x);   /* כשיש בקשות או דגלים הם תמיד שונים, והדף מצויר שוב */
      r = x; chStore(key, x);
      if (same) { CH.r = r; upd(false); return; }
      draw();
      if (early) { early = false; $('#chForm').requestSubmit(); }
    });
  }

  /* ===== בית ===== */
  var F = { q: '', sup: '', ther: '', net: '', flagged: false, mode: 'list' };
  /* סימוני האקלים ירדו מרשימת בתי הספר ומראש הדף (מיטל, 24.12.26). "חריג" = אדום או כתום */
  function shownFlags(s) { return (s.flags || []).filter(function (f) { return f.id !== 'aklim'; }); }
  var LEVELS = {
    adumim: { k: 'red', menu: 'אדומים', title: 'בתי ספר אדומים', sub: 'לא עמדו ביעד הצמיחה וגם ביעד ההתמדה' },
    ktumim: { k: 'orange', menu: 'כתומים', title: 'בתי ספר כתומים', sub: 'לא עמדו ביעד אחד מתוך השניים' },
    yerukim: { k: 'green', menu: 'ירוקים', title: 'בתי ספר ירוקים', sub: 'עמדו ביעדים שיש להם נתון' }
  };
  /* חלוקה שנקבעה במטה (מיטל, 29.12.26): מגיעה מהשרת רק למטה (home.groups, ו-grp ו-small לכל בית ספר). בלי groups הכול לפי המדדים, כמו קודם */
  var LEVELS0 = LEVELS;
  function setLevels(home) {
    LEVELS = LEVELS0;
    if (!home.groups) return;
    LEVELS = {};
    home.groups.forEach(function (g) { LEVELS[g.page] = { k: g.k, name: g.name, menu: g.menu, title: g.title, sub: g.sub }; });
  }
  function inLevel(s, k) { return s.grp ? (k === 'small' ? !!s.small : s.grp === k) : !!s[k]; }
  function isBad(s) { return s.grp ? s.grp !== 'green' : !!(s.red || s.orange); }
  function levelOf(s) { return s.red || s.orange || s.green || null; }
  function grpTags(s) {
    if (!s.grp) return '';
    return Object.keys(LEVELS).map(function (p) { var L = LEVELS[p]; return L.k !== 'green' && inLevel(s, L.k) ? '<span class="tag g-' + L.k + '">' + esc(L.k === 'small' ? 'בית ספר קטן' : L.name) + '</span>' : ''; }).join('');
  }
  function levelCls(s) { return s.grp ? ' lvl ' + s.grp : s.red ? ' lvl red' : s.orange ? ' lvl orange' : s.green ? ' lvl green' : ''; }
  function realFlags(s) { return shownFlags(s).filter(function (f) { return f.id !== 'new' && f.id !== 'noChanichut'; }); }
  function flagTags(s) {
    return shownFlags(s).map(function (f) {
      var cls = f.id === 'new' ? 'violet' : f.id === 'noChanichut' ? 'grey' : 'amber';
      return '<span class="tag ' + cls + '">' + esc(f.text) + '</span>';
    }).join('');
  }
  function stat(t, v, of, kind, hint) {
    var pct = of ? Math.round(100 * v / of) : 0;
    return '<div class="pstat ' + (kind || '') + '"><span class="t">' + esc(t) + '</span><span class="v n">' + v + (of != null ? ' <em>מתוך ' + of + '</em>' : '') + '</span>' +
      (of != null ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : '') + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
  }
  function homeView(home) {
    sideMenu({});
    var v = home.view || {}, sum = home.summary || {}, list = home.schools || [], n = list.length;
    var role = v.role, me = curView() || {};
    var title = role === 'mateh' ? 'כל בתי הספר' : role === 'reshet' ? 'בתי הספר של ' + (me.scopeLabel || 'הרשת') : 'בתי הספר שלי';
    var flagged = list.filter(isBad).length, hasLevels = !!home.groups || list.some(levelOf), badT = home.groups ? 'אדום, לדון והבראה' : 'אדומים וכתומים';
    var st = sum.students || {};
    var gapsLive = !!(sum.coverage && sum.coverage.chosarim);
    var h = '<div class="page-head"><h1>' + esc(title) + '</h1><div class="meta">מבט: ' + esc(v.label || '') + (me.scopeLabel && role !== 'mateh' ? ' · ' + esc(me.scopeLabel) : '') + '</div></div>';
    h += '<div class="pstats">' +
      stat('בתי ספר', n, null, '', '') +
      (st.n ? '<div class="pstat"><span class="t">תלמידים · ' + hy(st.year) + '</span><span class="v n">' + fmtN(st.n) + '</span><span class="hint">לפי ' + st.schools + ' מתוך ' + n + ' בתי ספר</span></div>' : '') +
      (hasLevels ? stat(badT, flagged, n, 'k-flag', '') : '') +
      (gapsLive ? stat('חוסרים פתוחים', sum.gaps || 0, null, '', '') : '<div class="pstat"><span class="t">חוסרים</span><span class="v" style="font-size:1.05rem">בקרוב</span><span class="hint">ייפתח בשלב הבא</span></div>') +
      (sum.newSchools ? stat('בתי ספר חדשים', sum.newSchools, n, 'k-new', '') : '') +
      (MILUY && !singleSchool() ? MILUY.homeStat() : '') +
      '</div>';

    var sups = {}, nets = {};
    list.forEach(function (s) { (s.sups || []).forEach(function (x) { sups[x] = 1; }); if (s.network) nets[s.network] = 1; });
    var supList = Object.keys(sups).sort(), netList = Object.keys(nets).sort();
    /* סינון וקיבוץ גם לפי הפיקוח הטיפולי (מיכל גלסר, 1.1.27). מוצג רק כשיש במבט יותר ממפקחת טיפולית אחת */
    var thers = {}; list.forEach(function (s) { if (s.ther) thers[s.ther] = 1; });
    var therList = Object.keys(thers).sort(), hasTher = therList.length > 1;
    if (!hasTher || (F.ther && !thers[F.ther])) F.ther = '';
    if (F.mode === 'ther' && !hasTher) F.mode = 'list';
    var showFilters = n > 6, showSearch = n >= 2;
    if (showSearch) {
      h += '<div class="filters">' +
        '<input type="search" id="fq" placeholder="חיפוש בית ספר לפי שם, סמל, מחוז או רשת" aria-label="חיפוש בית ספר" autocomplete="off" value="' + esc(F.q) + '">' +
        (showFilters ? 
        (supList.length > 1 ? '<select id="fsup" aria-label="' + (hasTher ? 'פיקוח פדגוגי' : 'מפקח/ת') + '"><option value="">' + (hasTher ? 'כל הפיקוח הפדגוגי' : 'כל המפקחים') + '</option>' + supList.map(function (x) { return '<option' + (F.sup === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') +
        (hasTher ? '<select id="fther" aria-label="פיקוח טיפולי"><option value="">כל הפיקוח הטיפולי</option>' + therList.map(function (x) { return '<option' + (F.ther === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') +
        (netList.length > 1 ? '<select id="fnet" aria-label="רשת"><option value="">כל הרשתות</option>' + netList.map(function (x) { return '<option' + (F.net === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') +
        '<div class="seg" role="group" aria-label="תצוגה"><button type="button" data-mode="list"' + (F.mode === 'list' ? ' class="on"' : '') + '>רשימה אחת</button>' +
        (supList.length > 1 ? '<button type="button" data-mode="sup"' + (F.mode === 'sup' ? ' class="on"' : '') + '>' + (hasTher ? 'לפי פיקוח פדגוגי' : 'לפי מפקח/ת') + '</button>' : '') +
        (hasTher ? '<button type="button" data-mode="ther"' + (F.mode === 'ther' ? ' class="on"' : '') + '>לפי פיקוח טיפולי</button>' : '') +
        (hasLevels ? '<button type="button" data-mode="flag"' + (F.flagged ? ' class="on"' : '') + '>רק ' + badT + '</button>' : '') + '</div>' : '') +
        '</div>';
    }
    h += '<div id="slist"></div>';
    h += systemsBlock(home.systems);
    APP.innerHTML = h;
    var draw = function () { $('#slist').innerHTML = schoolList(list, showSearch, showFilters, supList.length > 1); };
    draw();
    fillTq(home);
    if (MILUY) MILUY.fill();
    if (showSearch) $('#fq').oninput = function () { F.q = this.value; draw(); };
    if (showFilters) {
      if ($('#fsup')) $('#fsup').onchange = function () { F.sup = this.value; draw(); };
      if ($('#fther')) $('#fther').onchange = function () { F.ther = this.value; draw(); };
      if ($('#fnet')) $('#fnet').onchange = function () { F.net = this.value; draw(); };
      $$('.seg button').forEach(function (b) {
        b.onclick = function () {
          if (b.dataset.mode === 'flag') F.flagged = !F.flagged; else F.mode = b.dataset.mode;
          $$('.seg button').forEach(function (x) { x.classList.toggle('on', x.dataset.mode === 'flag' ? F.flagged : x.dataset.mode === F.mode); });
          draw();
        };
      });
    }
  }
  /* ציון התהודה בכרטיס של כל בית ספר (מיטל, 25.12.26). מגיע מקריאת הדירוג, אחרי שהרשימה כבר על המסך; ממלאים את המקום השמור בלי לצייר מחדש. מטה ומפקחים בלבד */
  function tqTagText(d) { return d && d.v2 ? 'ציון תהודה: ' + d.v2.s : ''; }
  function tqSlot(semel) { return seesTehuda() ? '<span class="tag tq-tag" data-tq="' + esc(semel) + '">' + esc(tqTagText(((S.home || {}).tq || {})[semel])) + '</span>' : ''; }
  function fillTq(home) {
    if (!seesTehuda() || home.tq || home.tqP) return;
    home.tqP = api('dash', Object.assign({ sys: 'tehuda' }, asArg())).then(function (r) {
      home.tqP = null;
      if (!r.ok) return;
      home.tq = {}; (r.schools || []).forEach(function (x) { if (x.data) x.data.pk = x.pk; home.tq[x.semel] = x.data; });
      if (S.home === home) [].forEach.call(document.querySelectorAll('[data-tq]'), function (e) { e.textContent = tqTagText(home.tq[e.dataset.tq]); });
    }).catch(function () { home.tqP = null; });
  }
  /* תגית החוסרים ירדה מהכרטיס (מיטל, 25.12.26); החוסרים עצמם נשארים בתיק ובמניין שבראש הדף */
  function schoolTile(s) {
    var tags = grpTags(s) + tqSlot(s.semel) + redTags(levelOf(s), s.semel, s.network) + flagTags(s);
    return '<a class="stile' + levelCls(s) + '" href="#/s/' + esc(s.semel) + '"><span class="nm">' + esc(s.name) + '<span class="n">' + esc(s.semel) + '</span></span>' +
      '<span class="sub">' + esc([s.network, s.district].filter(Boolean).join(' · ')) + (s.sups && s.sups.length ? ' · ' + esc(s.sups.join(', ')) : '') + '</span>' +
      (tags ? '<span class="tags">' + tags + '</span>' : '') +
      '</a>';
  }
  function schoolList(list, filtered, full, hasSups) {
    var q = F.q.trim();
    var rows = !filtered ? list : list.filter(function (s) {
      if (q && !matchSchool(s, q)) return false;
      if (!full) return true;
      if (F.sup && (s.sups || []).indexOf(F.sup) < 0) return false;
      if (F.ther && s.ther !== F.ther) return false;
      if (F.net && s.network !== F.net) return false;
      if (F.flagged && !isBad(s)) return false;
      return true;
    });
    var h = !filtered ? '' : q ? '<p class="count-line" role="status" aria-live="polite">נמצאו ' + rows.length + ' בתי ספר</p>' : full ? '<p class="count-line">' + rows.length + ' מתוך ' + list.length + ' בתי ספר</p>' : '';
    if (!rows.length) return h + '<div class="state" role="status">' + ic('info') + '<div><b>' + (q ? 'לא נמצא בית ספר' : 'אין בתי ספר שמתאימים לסינון.') + '</b></div></div>';
    if (filtered && full && (F.mode === 'ther' || (hasSups && F.mode === 'sup'))) {
      var by = {};
      rows.forEach(function (s) { (F.mode === 'ther' ? [s.ther || 'בלי מפקחת טיפולית'] : s.sups && s.sups.length ? s.sups : ['בלי מפקח/ת']).forEach(function (x) { (by[x] = by[x] || []).push(s); }); });
      return h + Object.keys(by).sort().map(function (k) {
        var fl = by[k].filter(isBad).length;
        return '<details class="grp"><summary>' + esc(k) + '<span class="c">' + by[k].length + ' בתי ספר' + (fl ? ' · ' + fl + ' ' + (S.home.groups ? 'באדום, בלדון ובהבראה' : 'אדומים וכתומים') : '') + '</span></summary><div class="in"><div class="grid">' + by[k].map(function (s) { return schoolTile(s); }).join('') + '</div></div></details>';
      }).join('');
    }
    return h + '<div class="grid">' + rows.map(function (s) { return schoolTile(s); }).join('') + '</div>';
  }
  function systemsBlock(sys) {
    if (!sys || !sys.length) return '';
    return '<h2 class="section-title">' + ic('grid') + 'המערכות</h2><div class="tiles">' + sys.map(function (s) {
      return '<a class="tile sys" href="' + esc(s.url) + '" target="_blank" rel="noopener"><span class="ic">' + ic('external') + '</span><b>' + esc(s.title) + '</b></a>';
    }).join('') + '</div>';
  }

  /* ===== בתי ספר אדומים, כתומים וירוקים (מיטל, 10.12.26; טאב לכל צבע 24.12.26) =====
     יעד הצמיחה: ירידה של עד 15% מממוצע 3 השנים הקודמות. יעד ההתמדה: לפחות 50%. החלוקה לצבעים ב-splitRed.
     המדדים מחושבים בשרת מקובץ מדדי ההתמדה והיציבות, ומגיעים רק למבטים שרואים התמדה */
  function levelView(home, page) {
    var L = LEVELS[page], all = home.schools || [], any = home.groups ? all : all.filter(levelOf);
    /* מבט שלא מקבל מדדים (מנהל, רכז, רשת): לא מציגים "אין", זה היה מטעה. חזרה לבית */
    if (!any.length) { location.replace('#/'); return; }
    sideMenu({ page: page });
    var list = all.filter(function (s) { return inLevel(s, L.k); }).sort(function (a, b) { return ((levelOf(a) || {}).ratio || 0) - ((levelOf(b) || {}).ratio || 0); });
    var h = backLink('#/', 'חזרה לכל בתי הספר') + '<div class="page-head"><h1>' + L.title + '</h1><div class="meta">' + (home.groups ? esc(L.sub) : hy(levelOf(any[0]).year) + ' · ' + L.sub) + '</div></div>';
    h += '<div class="pstats">' + kpi(L.title, list.length, all.length) + '</div>';
    h += '<p class="small muted">יעד הצמיחה: ירידה של עד 15% ממוצע שלוש השנים הקודמות. יעד ההתמדה: לפחות 50%. מתוך קובץ מדדי ההתמדה והיציבות.</p>';
    h += list.length ? '<div class="grid">' + list.map(function (s) {
      return '<div class="rcard"><a class="stile' + levelCls(s) + '" href="#/s/' + esc(s.semel) + '"><span class="nm">' + esc(s.name) + '<span class="n">' + esc(s.semel) + '</span></span><span class="sub">' + esc([s.network, (s.sups || []).join(', ')].filter(Boolean).join(' · ')) + '</span><span class="tags">' + grpTags(s) + tqSlot(s.semel) + redTags(levelOf(s), s.semel, s.network) + '</span></a>' +
        '<a class="btn ghost" data-present href="#/s/' + esc(s.semel) + '/sikum/live" aria-label="הצגה במצגת · ' + esc(s.name) + '">' + ic('screen') + 'הצגה במצגת</a></div>';
    }).join('') + '</div>' : stateBox('info', 'אין ' + L.title + ' בהיקף שלך', '');
    APP.innerHTML = h;
    fillTq(home);
    window.scrollTo(0, 0);
  }

  /* ===== תהודה בית ספרית (מיטל, 25.12.26) =====
     המדדים לפי חמשת העקרונות: מה מודדים, איך מודדים ומה הציון. הטקסט כלשונו מהאקסל (13.1), בקובץ tehuda-madadim.js שנבנה ממנו.
     בלי נתוני בתי ספר. למטה ולמפקחים בלבד, כמו קוביית התהודה */
  function seesTehuda() { var r = ((S.home || {}).view || {}).role; return r === 'mateh' || r === 'mefakeach'; }
  function loadTehuda() {
    if (window.TEHUDA_MADADIM) return Promise.resolve(window.TEHUDA_MADADIM);
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = 'tehuda-madadim.js?v=5';
      s.onload = function () { ok(window.TEHUDA_MADADIM); };
      s.onerror = function () { s.remove(); no({ error: 'net' }); };
      document.head.appendChild(s);
    });
  }
  /* ===== התהודה של בית ספר אחד (מיטל, 25.12.26) =====
     הערכים מהשרת (מקטע tehuda, נבנה ב-build/seed-tehuda.py); השמות, הספים והעקרונות מ-tehuda-madadim.js.
     m[מספר מדד] = [ערך, ארצי, דומים (אותו מגזר), מצב]. ok | low | info = אין סף להשוואה | same = לא נספר שוב | na = לא בחניכות */
  function tqOf(s) { var r = ((s && s.state === 'ok' && s.rows) || [])[0]; return (r && r.data && r.data.m) || null; }
  /* ממוצע עם חץ לידו (מיטל, 25.12.26): ירוק למעלה = הציון של בית הספר מעל הממוצע, אדום למטה = מתחתיו, שווה = בלי חץ */
  function tqAvg(score, name, avg) { return '<span class="tq-av">' + name + ' ' + avg + (score === avg ? ' (שווה)' : cmpMark(score, avg)) + '</span>'; }
  /* ציוני המפקחות מהמיפוי. pk מגיע מהשרת (mipuiPk_) */
  function pkList(pk) { return [['פיקוח פדגוגי', pk && pk.ped], ['פיקוח טיפולי', pk && pk.ther]].filter(function (x) { return isNum(x[1]); }); }
  /* כמה מהמדדים עומדים בסף. זה מידע, ולא הציון */
  function tqCount(m, ids) {
    var c = { ok: 0, low: 0, info: 0, na: 0, no: 0 };
    ids.forEach(function (i) { c[m[i] ? (m[i][3] === 'same' ? 'info' : m[i][3]) : 'no']++; });
    c.t = c.ok + c.low;
    return c;
  }
  var TQ_ALL = []; for (var tqi = 1; tqi <= 37; tqi++) TQ_ALL.push(tqi);
  var TQ_THR = { 15: '70%', 18: '70%', 19: '70%', 21: '50%', 20: 'ירידה של עד 15%', 22: 'עד 8%' };
  function tqVal(i, v) {
    if (!isNum(v)) return '—';
    if (i === 20) return v === 0 ? 'יציב' : (v > 0 ? 'עלייה ' : 'ירידה ') + Math.abs(v) + '%';
    if (i === 12) return String(v);
    return [15, 18, 19, 21, 22].indexOf(i) > -1 ? v + '%' : v.toFixed(2);
  }
  function tehudaSchool(s, pk) {
    var box = $('#tqBox'), m = tqOf(s); if (!box || !m) return;
    loadTehuda().then(function (P) {
      if (!document.body.contains(box)) return;
      var cur = 1, n = 0, IDS = P.map(function (p) { return p.m.map(function () { return ++n; }); }), A = tqCount(m, TQ_ALL);
      var ST = { ok: ['green', 'עומד בסף'], low: ['red', 'מתחת לסף'], info: ['violet', 'בלי סף'], same: ['violet', 'כמו הזכאות'], na: ['grey', 'לא בחניכות'], no: ['grey', 'אין נתון'] };
      box.innerHTML = tq2School(s, pk) + '<h2 class="tq-pt" tabindex="-1">כל המדדים</h2><p class="small muted">' + (A.t ? A.ok + ' מתוך ' + A.t + ' המדדים שאפשר לבדוק עומדים בסף. ' : '') + 'המדדים האלה הם מידע על בית הספר, ורק מה שמופיע למעלה נכנס לציון.</p><div class="tq-ml"></div>' +
        '<p class="src"><a href="#/tehuda/eich">איך נמדד הציון?</a> · <a href="#/tehuda/1">מה מודדים ואיך, בכל המדדים</a> · <a href="#/tehuda/dirug">דירוג בתי הספר</a></p>';
      var ml = box.querySelector('.tq-ml');
      var draw = function () {
        var p = P[cur - 1], ids = IDS[cur - 1], topic = '';
        var h = '<div class="tq-ks" role="group" aria-label="עקרונות">' + P.map(function (x, i) {
          var c = tqCount(m, IDS[i]), on = i + 1 === cur;
          return '<button type="button" data-p="' + (i + 1) + '" aria-pressed="' + on + '" class="tq-k' + (on ? ' on' : '') + (c.t ? '' : ' none') + '"><span class="t">' + esc(x.t) + '</span><small>' + (c.t ? c.ok + ' מתוך ' + c.t + ' בסף' : x.m.some(function (d) { return d.have.n; }) ? 'אין נתון לבית הספר' : 'עוד לא נמדד') + '</small></button>';
        }).join('') + '</div>';
        p.m.forEach(function (d, k) {
          var i = ids[k], x = m[i], st = x ? x[3] : 'no', thr = TQ_THR[i] || d.thrp || (d.parts[0].thr || ''), v = '', sub = [];
          if (d.topic !== topic) { topic = d.topic; h += '<h3 class="section-title">' + esc(topic) + '</h3>'; }
          if (i === 17 && x && x[3] !== 'na') v = x[4] && x[4].length ? esc(x[4].join(' + ')) : 'לא נמצאה פעולה';
          else if (x && isNum(x[0])) v = '<span class="n">' + tqVal(i, x[0]) + '</span>';
          if (x && (st === 'ok' || st === 'low' || st === 'same') && i !== 17) sub.push((d.thrp ? 'סף מוצע ' : 'סף ') + esc(thr));
          if (x && isNum(x[2])) sub.push('דומים ' + tqVal(i, x[2]));
          if (x && isNum(x[1])) sub.push('ארצי ' + tqVal(i, x[1]));
          var note = !x ? (d.have.n ? 'אין נתון לבית הספר' : 'המדד עוד לא נאסף באף בית ספר') : st === 'na' ? '' : i === 4 ? 'חישוב זמני, עד שיוחלט איך מחשבים את ההיגדים ההפוכים' : i === 20 || i === 21 ? 'הסף כמו ברשימת בתי הספר בנוער' : i === 17 && !x[0] ? 'אין לנו עדיין רשימה של תוכנית סולם' : i === 15 ? 'אחוז המועסקים בתשפ"ו בלבד. תנאי הסף עצמם עוד לא נאספו' : i === 18 ? 'תשפ"ו. הדוח חלקי, נכון ל-10.12.26, ולכן הציון מחושב לפי תשפ"ה' : d.have.calc || '';
          h += '<div class="card tq ' + st + '" data-m="' + i + '"><div class="tq-n"><h3>' + esc(d.name) + '</h3>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</div>' +
            (v ? '<div class="tq-v"><b>' + v + '</b>' + (sub.length ? '<small>' + sub.map(function (z) { return '<span>' + z + '</span>'; }).join(' · ') + '</small>' : '') + '</div>' : '') +
            '<span class="tag ' + ST[st][0] + '">' + ST[st][1] + '</span></div>';
        });
        ml.innerHTML = h;
        [].forEach.call(ml.querySelectorAll('.tq-ks button'), function (b) { b.onclick = function () { cur = +b.dataset.p; draw(); ml.querySelector('.tq-k.on').focus({ preventScroll: true }); }; });
      };
      draw();
    }).catch(function () { box.innerHTML = stateBox('info', 'הנתונים לא נטענו', 'כדאי לרענן את הדף.'); });
  }
  /* ===== ציון התהודה (מיטל, 30.12.26) =====
     70% תוצאות, 20% פיקוח, 10% אקלים. החליף את הציון הקודם (25.12.26) בכל המסכים.
     האתר לא מחשב את הציון: הכול מגיע מוכן ב-data.r.v2 (build/seed-tehuda-new.py). k[רכיב] = [ערך, ניקוד, מתוך כמה נקודות, כמה התקבלו] */
  var TQ2_G = [[0, 'מתחת ל-50', 'עדיפות ראשונה לסיוע'], [50, '50 עד 59', 'קרוב לסף, צריך ליווי'], [60, '60 עד 74', 'תקין, יש מה לשפר'], [75, '75 ומעלה', 'חזק']];
  var TQ2_K = [[18, 'זכאות'], [21, 'התמדה'], [22, 'נשירה'], [20, 'צמיחה'], [15, 'חניכות'], ['ak', 'אקלים']];
  function tq2Of(s) { var r = ((s && s.state === 'ok' && s.rows) || [])[0]; return (r && r.data && r.data.r && r.data.r.v2) || null; }
  function tq2Band(v) { var k = 0; TQ2_G.forEach(function (x, i) { if (v >= x[0]) k = i; }); return k; }
  /* הציון עם הפיקוח: 10 לכל מפקחת. מוצג ליד הציון ולא בתוכו, עד שהמיפוי ימולא בכל בתי הספר */
  function tq2Pk(d, pk) { var L = pkList(pk); return L.length ? Math.round((d.x * d.w + L.reduce(function (a, x) { return a + 10 * x[1]; }, 0)) / (d.w + 10 * L.length)) : null; }
  function tq2Arrow(t, name) {
    if (!t) return '';
    var w = t[0] > 0 ? ['green', '↑', 'עלייה'] : t[0] < 0 ? ['red', '↓', 'ירידה'] : ['grey', '=', 'כמעט בלי שינוי'];
    return '<span class="tag ' + w[0] + '" title="' + name + ': ' + w[2] + ', מ-' + t[1] + '% ל-' + t[2] + '%"><span aria-hidden="true">' + w[1] + '</span> ' + name + '<span class="sr-only">: ' + w[2] + '</span></span>';
  }
  function tq2Flags(d) {
    return (d.all5 ? '<span class="tag green">עומד בכל 5 מדדי התוצאות</span>' : d.low.length >= 3 ? '<span class="tag red">מתחת לסף ב-' + d.low.length + ' מדדים</span>' : '') +
      (d.small ? '<span class="tag grey">בית ספר קטן</span>' : '') + (d.part ? '<span class="tag grey">חסר נתון זכאות</span>' : '');
  }
  /* הציון של בית ספר אחד, וממה הוא מורכב */
  function tq2School(s, pk) {
    var d = tq2Of(s), h = '';
    if (!d) h += stateBox('info', 'אין ציון תהודה', 'חסרים לבית הספר הזה נתונים.');
    else {
      var g = tq2Band(d.s), G = TQ2_G[g], P = pkList(pk), one = function (x) { return String(Math.round(x * 10) / 10); };
      h += '<div class="th-mt tq-top"><div class="tq-sq"><small>ציון תהודה</small><b>' + d.s + '</b></div><div class="tq-in"><p class="tq2-g g' + g + '"><b>' + G[2] + '</b></p><div class="tq2-fl">' + tq2Flags(d) + '</div>' +
        (P.length ? '<p class="tq2-pk">עם הפיקוח הציון היה ' + tq2Pk(d, pk) + ' (' + P.map(function (x) { return x[0].replace('פיקוח ', '') + ' ' + x[1]; }).join(', ') + ')</p>' : '') + '</div>' +
        '<dl class="tq-rk">' + [['בארץ', d.n, 'ממוצע ארצי'], ['בין הדומים', d.d, 'ממוצע הדומים']].map(function (x) {
          return '<div><dt>מקום ' + x[0] + '</dt><dd><b>' + x[1][1] + '</b> מתוך ' + x[1][2] + '<small>' + tqAvg(d.s, x[2], x[1][0]) + '</small></dd></div>';
        }).join('') + '</dl></div>';
      h += '<h2 class="section-title">איך הגענו ל-' + d.s + '</h2><div class="card tq2-l">' + TQ2_K.map(function (K) {
        var x = d.k[K[0]], ak = K[0] === 'ak', low = d.low.indexOf(String(K[0])) > -1, nt = [];
        if (!x) return '<div class="tq2-r none"><h3>' + K[1] + '</h3><p>אין נתון. המשקל שלו התחלק בין שאר המדדים.</p></div>';
        if (ak) {
          nt.push('ממוצע השאלונים: ' + x[1] + ' מתוך 100');
          [['מהתלמידים', d.rt[0]], ['מהצוות', d.rt[1]]].forEach(function (r) { if (isNum(r[1]) && r[1] <= 80) nt.push('ענו ' + r[1] + '% ' + r[0] + ', ולכן השאלון שלהם שוקל פחות'); });
        } else {
          nt.push('סף: ' + TQ_THR[K[0]]);
          if (K[0] === 18) nt.push(d.z2y ? 'תשפ"ד ותשפ"ה יחד, כי יש מעט תלמידים' : 'לפי תשפ"ה');
          if (K[0] === 20) nt.push('מול הממוצע של 3 השנים הקודמות');
        }
        return '<div class="tq2-r' + (low ? ' low' : '') + '"><h3>' + K[1] + '</h3><b class="v">' + (ak ? '' : tqVal(K[0], x[0])) + '</b>' + (ak ? '' : '<span class="tag ' + (low ? 'red' : 'green') + '">' + (low ? 'מתחת לסף' : 'עומד בסף') + '</span>') +
          '<span class="tq2-b" aria-hidden="true"><i style="width:' + x[1] + '%"></i></span><span class="c">קיבל ' + one(x[3]) + ' מתוך ' + one(x[2]) + ' נקודות</span><p>' + nt.join(' · ') + '</p></div>';
      }).join('') + '<div class="tq2-r none"><h3>פיקוח</h3><p>עוד לא נכנס לציון. ייכנס כשהמיפוי ימולא בכל בתי הספר, ואז יהיה 20% מהציון.</p></div></div>';
      var T = [[d.tr.z, 'זכאות'], [d.tr.c, 'חניכות']].filter(function (x) { return x[0]; });
      h += '<h2 class="section-title">לאן בית הספר הולך</h2>' + (T.length ? '<div class="tq2-tr">' + T.map(function (x) {
        return '<p>' + tq2Arrow(x[0], x[1]) + ' מ-' + x[0][1] + '% ל-' + x[0][2] + '%</p>';
      }).join('') + '</div><p class="small muted">השנתיים האחרונות מול השנתיים שלפניהן. החץ לא משנה את הציון.</p>' : '<p class="small muted">אין מספיק נתונים כדי להשוות בין שנים.</p>');
    }
    return h;
  }
  /* דירוג: ארבע הקבוצות, מהגבוה לנמוך */
  function tq2Rank(r) {
    var all = r.schools || [], cur = '', V = function (s) { return s.data && s.data.v2; };
    var SCT = ['כללי', 'ערבי', 'חרדי'].filter(function (x) { return all.some(function (s) { return s.sector === x && V(s); }); });
    var draw = function () {
      var K = cur ? 'd' : 'n', scope = all.filter(function (s) { return !cur || s.sector === cur; }), out = scope.filter(function (s) { return !V(s); });
      var list = scope.filter(V).sort(function (a, b) { return V(b).s - V(a).s || (a.name < b.name ? -1 : 1); });
      var h = thTop('dirug') + '<div class="seg th-sc" role="group" aria-label="השוואה">' + [''].concat(SCT).map(function (x) {
        return '<button type="button" data-c="' + x + '" aria-pressed="' + (x === cur) + '"' + (x === cur ? ' class="on"' : '') + '>' + (x ? 'דומים: מגזר ' + x : 'כל הארץ') + '</button>';
      }).join('') + '</div>';
      if (!list.length) h += stateBox('info', 'אין עדיין ציון', '');
      else {
        var a = V(list[0])[K];
        h += '<div class="th-mt tq-top"><div class="tq-sq"><small>' + (cur ? 'ממוצע הדומים' : 'ממוצע ארצי') + '</small><b>' + a[0] + '</b></div><div class="tq-in"><p class="tq-ex">רוב הציון הוא תוצאות: זכאות, התמדה, נשירה, צמיחה וחניכות. חלק קטן הוא שאלוני האקלים. החצים מראים אם הזכאות והחניכות עלו או ירדו, ולא משנים את הציון.' +
          (list.length < a[2] ? ' <b>מוצגים ' + list.length + ' בתי ספר, והמקום הוא מתוך כל ' + a[2] + '.</b>' : '') + '</p></div></div>';
        for (var g = 3; g >= 0; g--) {
          var q = list.filter(function (s) { return tq2Band(V(s).s) === g; });
          if (q.length) h += '<section class="tq2-s"><h2 class="tq2-g g' + g + '"><b>' + TQ2_G[g][1] + ': ' + TQ2_G[g][2] + '</b><span>' + (q.length === 1 ? 'בית ספר אחד' : q.length + ' בתי ספר') + '</span></h2><div class="card"><table class="mt fit tq-tb tq2-tb"><thead><tr><th>מקום</th><th>בית ספר</th><th>ציון</th></tr></thead><tbody>' + q.map(function (s) {
            var d = V(s), w = tq2Pk(d, s.pk);
            return '<tr><td class="pl">' + d[K][1] + '</td><th scope="row"><a href="#/s/' + esc(s.semel) + '/tehuda">' + esc(s.semel === '64101' ? 'צור בהאר' : s.name) + '</a><span class="tq2-fl">' + tq2Arrow(d.tr.z, 'זכאות') + tq2Arrow(d.tr.c, 'חניכות') + tq2Flags(d) + '</span></th><td class="sc">' + d.s + (w === null ? '' : '<small>עם הפיקוח: ' + w + '</small>') + '</td></tr>';
          }).join('') + '</tbody></table></div></section>';
        }
      }
      if (out.length) h += '<h2 class="section-title">בלי ציון, כי חסרים נתונים</h2><ul class="tq-out">' + out.map(function (s) { return '<li><a href="#/s/' + esc(s.semel) + '/tehuda">' + esc(s.name) + '</a></li>'; }).join('') + '</ul>';
      APP.innerHTML = h;
      [].forEach.call(APP.querySelectorAll('.th-sc button'), function (b) { b.onclick = function () { cur = b.dataset.c; draw(); APP.querySelector('.th-sc .on').focus({ preventScroll: true }); }; });
    };
    draw();
    window.scrollTo(0, 0);
  }
  /* איך נמדד הציון: הסבר במילים פשוטות (מיטל, 30.12.26). בלי נתוני בתי ספר. הספים זהים ל-seed-tehuda-v2.py */
  function tq2How() {
    sideMenu({ page: 'tehuda' });
    var row = function (l) { return '<tr><th scope="row">' + l[0] + '</th>' + l.slice(1).map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; };
    var tbl = function (hd, l) { return '<div class="card tq2-t"><table class="mt fit"><thead><tr>' + hd.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + l.map(row).join('') + '</tbody></table></div>'; };
    APP.innerHTML = thTop('eich') + '<div class="tq2-how"><h2>איך נמדד הציון</h2>' +
      '<p>הציון הוא מספר בין 0 ל-100. הוא מראה מה מצב בית הספר היום. ככל שהוא גבוה יותר, המצב טוב יותר.</p>' +
      '<h2>ממה הציון מורכב</h2><div class="tq2-w"><div><b>70%</b><strong>תוצאות</strong><p>מה קרה בפועל לתלמידים. חמישה מדדים, 14% לכל אחד.</p></div><div><b>20%</b><strong>פיקוח</strong><p>מה רואות המפקחת הפדגוגית והמפקחת הטיפולית, 10% לכל אחת.</p></div><div><b>10%</b><strong>אקלים</strong><p>מה התלמידים והצוות ענו בשאלונים, 5% לכל שאלון.</p></div></div>' +
      '<p><b>בינתיים הפיקוח לא נכנס לציון,</b> כי המיפוי עוד לא מולא בכל בתי הספר. עד אז המשקל שלו מתחלק בין השאר: כל מדד תוצאה שווה 17.5%, והאקלים 12.5%.</p>' +
      '<h2>חמשת מדדי התוצאות</h2>' + tbl(['המדד', 'מה בודקים'], [
        ['זכאות', 'כמה מתלמידי י"ב קיבלו תעודת גמר'], ['התמדה', 'כמה מהתלמידים שהתחילו את המסלול גם סיימו אותו'], ['נשירה', 'כמה תלמידים נשרו'],
        ['צמיחה', 'אם מספר התלמידים גדל או קטן, מול הממוצע של 3 השנים הקודמות'], ['חניכות', 'כמה תלמידים עובדים אצל מעסיק כחלק מהלימודים']]) +
      '<h2>איך נתון הופך לניקוד</h2><p>לכל מדד יש סף, שהוא הרמה שמצפים להגיע אליה. מי שמגיע בדיוק לסף מקבל 60. מי שמעל הסף מקבל יותר, ומי שמתחתיו מקבל פחות.</p>' +
      tbl(['המדד', '0 נקודות', '60 נקודות (הסף)', '100 נקודות'], [['זכאות', '0%', '70%', '100%'], ['התמדה', '0%', '50%', '100%'], ['נשירה', '25% ומעלה', '8%', '0%'], ['צמיחה', 'ירידה של 25% ומעלה', 'ירידה של 15%', 'בלי ירידה'], ['חניכות', '0%', '70%', '100%'], ['שאלוני אקלים', 'ציון 1', 'ציון 3.5', 'ציון 5']]) +
      '<p class="tq2-ex"><b>דוגמה:</b> בבית ספר עם זכאות של 85%, הנתון נמצא באמצע הדרך בין הסף (70%) ל-100%. לכן הניקוד הוא באמצע הדרך בין 60 ל-100, כלומר 80.</p>' +
      '<h2>מה אומרים הצבעים</h2><div class="tq2-c">' + [3, 2, 1, 0].map(function (g) { return '<p class="tq2-g g' + g + '"><b>' + TQ2_G[g][1] + '</b><span>' + TQ2_G[g][2] + '</span></p>'; }).join('') + '</div>' +
      '<h2>מה אומרים החצים</h2><p>החץ מראה אם הזכאות והחניכות עלו או ירדו. משווים את בית הספר לעצמו: השנתיים האחרונות מול השנתיים שלפניהן.</p>' +
      '<ul><li><b>↑</b> עלייה של 5 נקודות אחוז לפחות, למשל מ-60% ל-65%</li><li><b>=</b> כמעט בלי שינוי</li><li><b>↓</b> ירידה של 5 נקודות אחוז לפחות</li></ul>' +
      '<p>החץ לא משנה את הציון. הציון אומר מה המצב היום, והחץ אומר לאן בית הספר הולך.</p>' +
      '<h2>מקרים מיוחדים</h2><ul>' +
      '<li><b>חסר נתון:</b> המדד לא נספר, והמשקל שלו מתחלק בין השאר. חוסר לא מוריד את הציון.</li>' +
      '<li><b>מעט ענו על השאלון:</b> כש-80% או פחות ענו, השאלון שוקל פחות.</li>' +
      '<li><b>בית ספר קטן:</b> כשיש פחות מ-80 תלמידים מופיע סימון "בית ספר קטן", כי כמה תלמידים יכולים לשנות שם את הנתונים. הציון עצמו מחושב כרגיל.</li>' +
      '<li><b>מעט תלמידי י"ב:</b> כשיש פחות מ-30, הזכאות מחושבת לפי שנתיים יחד.</li>' +
      '<li><b>שנת הזכאות:</b> הזכאות היא לפי תשפ"ה, כי הדוח של תשפ"ו עוד לא שלם.</li></ul>' +
      '<h2>למה אלה המשקלים</h2><ul>' +
      '<li><b>תוצאות, 70%:</b> המטרה היא שתלמידים יישארו, ילמדו מקצוע, יתנסו בעבודה ויסיימו עם תעודה.</li>' +
      '<li><b>פיקוח, 20%:</b> המפקחות רואות דברים שאין עליהם נתון. זו הערכה של אדם, ולכן היא לא יותר מ-20%.</li>' +
      '<li><b>אקלים, 10%:</b> חשוב איך מרגישים בבית הספר, אבל השאלון מודד תחושה ולא תוצאה.</li></ul></div>';
    window.scrollTo(0, 0);
  }
  function thTop(on) {
    return backLink('#/', 'חזרה לכל בתי הספר') + '<div class="page-head"><h1>תהודה בית ספרית</h1></div><div class="seg th-nav">' +
      [['1', 'המדדים'], ['dirug', 'דירוג בתי הספר'], ['chom', 'מפת חום'], ['eich', 'איך נמדד הציון']].map(function (x) { return '<a href="#/' + (x[0] === 'chom' ? 'd/' : 'tehuda/') + x[0] + '"' + (on === x[0] ? ' class="on" aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</div>';
  }
  /* ===== דירוג בתי הספר (מיטל, 25.12.26) =====
     הציון, הממוצע והמקום מחושבים מראש ב-seed-tehuda-new.py מול כל בתי הספר, ולכן נכונים גם למפקח.ת שרואה רק את שלו.ה */
  function tehudaRank() {
    sideMenu({ page: 'tehuda/dirug' });
    return api('dash', Object.assign({ sys: 'tehuda' }, asArg())).then(function (r) {
      if (!r.ok) throw r;
      if (location.hash !== '#/tehuda/dirug') return;
      tq2Rank(r);
    });
  }
  /* ===== מפת חום: ציון התהודה בכל בית ספר (מיטל, 28.12.26) =====
     מפת ישראל, נקודה מהבהבת לכל בית ספר במקום היישוב שלו (israel-map.js). כשצפוף הנקודות זזות מעט, ובמבט אזורי קו דק מחבר למקום עצמו.
     מאדום (נמוך) דרך כתום וצהוב עד ירוק (גבוה), לפי ארבע הקבוצות של הציון (TQ2_G).
     ככל שהציון גבוה יותר ההבהוב מהיר וחזק יותר. מי שלא בדירוג = עיגול אפור חלול שלא מהבהב */
  function heatOf(v) { var k = 0; TQ2_G.forEach(function (x, i) { if (v >= x[0]) k = i; }); return k; }
  function loadMap() {
    if (window.NOAR_MAP) return Promise.resolve(window.NOAR_MAP);
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'israel-map.js?v=2'; s.onload = function () { ok(window.NOAR_MAP); }; s.onerror = no; document.head.appendChild(s); });
  }
  /* מרחיקים נקודות חופפות (עם הכיתוב שמתחתן), וכל אחת נמשכת חזרה למקום שלה. w,h = המקום שכל נקודה תופסת, s = קוטר הנקודה */
  function spread(P, w, h, s, W, H) {
    P.forEach(function (p, i) { p.ax = p.x; p.ay = p.y; p.x += Math.cos(i * 2.4) * 0.8; p.y += Math.sin(i * 2.4) * 0.8; });
    for (var t = 0; t < 500; t++) {
      if (t < 380) P.forEach(function (p) { p.x += (p.ax - p.x) * 0.03; p.y += (p.ay - p.y) * 0.03; });
      for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) {
        var a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, ox = w - Math.abs(dx), oy = h - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) { ox = dx < 0 ? -ox / 2 : ox / 2; a.x -= ox; b.x += ox; } else { oy = dy < 0 ? -oy / 2 : oy / 2; a.y -= oy; b.y += oy; }
      }
      P.forEach(function (p) { p.x = Math.max(w / 2, Math.min(W - w / 2, p.x)); p.y = Math.max(s, Math.min(H - h, p.y)); });
    }
  }
  var ZONES = [['', 'כל הארץ'], ['n', 'צפון'], ['c', 'מרכז וירושלים'], ['s', 'דרום']];
  function zoneOf(y) { return y < 109 ? 'n' : y < 189 ? 'c' : 's'; }   /* ק"מ מצפון: חדרה ומעלה · אשדוד וירושלים ומעלה · השאר */
  function tehudaHeat() {
    sideMenu({ page: 'd/chom' });
    return Promise.all([api('dash', Object.assign({ sys: 'tehuda' }, asArg())), loadMap()]).then(function (z) {
      var r = z[0], M = z[1];
      if (!r.ok) throw r;
      if (location.hash !== '#/d/chom') return;
      r = Object.assign({}, r, { schools: (r.schools || []).map(function (s) { return Object.assign({}, s, { data: (s.data && s.data.v2) || null }); }) });
      var all = r.schools || [], cur = '', band = -1, pick = '', zone = '', has = function (s) { return !!(s.data && s.data.n); }, nm = function (s) { return s.semel === '64101' ? 'צור בהאר' : s.name; };
      var SCT = ['כללי', 'ערבי', 'חרדי'].filter(function (x) { return all.some(function (s) { return s.sector === x; }); });
      var list = all.filter(function (s) { return M.at[s.semel]; }).sort(function (a, b) { return has(b) - has(a) || (has(a) ? b.data.s - a.data.s : 0) || (a.name < b.name ? -1 : 1); });
      var seg = function () { return SCT.length < 2 ? '' : '<div class="seg th-sc" role="group" aria-label="מגזר">' + [''].concat(SCT).map(function (x) { return '<button type="button" data-c="' + x + '" aria-pressed="' + (x === cur) + '"' + (x === cur ? ' class="on"' : '') + '>' + (x ? 'מגזר ' + x : 'כל המגזרים') + '</button>'; }).join('') + '</div>'; };
      APP.innerHTML = thTop('chom') + '<p class="th-tot">' + esc(r.view.label) + ' · ' + (all.length === 1 ? 'בית ספר אחד' : all.length + ' בתי ספר') + '</p>' + seg() +
        '<section class="hx"><div class="hx-key" role="group" aria-label="הדגשה לפי ציון">' + TQ2_G.map(function (x, i) { return '<button type="button" data-b="' + i + '" aria-pressed="false"><i class="h' + i + '"></i>' + x[1] + '</button>'; }).join('') +
        (all.every(has) ? '' : '<button type="button" data-b="9" aria-pressed="false"><i class="h-no"></i>' + 'בלי ציון' + '</button>') + '</div><div class="hx-key hx-z" role="group" aria-label="אזור במפה">' + ZONES.filter(function (x) { return !x[0] || list.some(function (s) { return zoneOf(M.at[s.semel][1]) === x[0]; }); }).map(function (x) { return '<button type="button" data-z="' + x[0] + '" aria-pressed="' + !x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="hx-box"><div class="hx-map"></div></div><div class="hx-info" aria-live="polite" hidden></div></section><p class="src"><a href="#/tehuda/dirug">דירוג בתי הספר בטבלה</a></p>';
      var map = $('.hx-map'), box = $('.hx-box'), info = $('.hx-info'), last = 0;
      var draw = function (first) {
        var W = box.clientWidth, small = W < 640, H = zone ? (small ? 520 : 760) : (small ? 640 : 900);
        var L = list.filter(function (s) { return !zone || zoneOf(M.at[s.semel][1]) === zone; }), A = L.map(function (s) { return M.at[s.semel]; });
        /* s0 = קוטר הנקודה. בכל הארץ נקודות בלבד, באזור גם ציון, ובמחשב גם שם */
        var s0 = zone ? (small ? 13 : 16) : small ? 10 : 13, w = zone ? (small ? 32 : 96) : s0 + 4, h = zone ? (small ? 33 : 56) : s0 + 4;
        /* התחום המוצג, בק"מ: כל הארץ, או בתי הספר שבאזור */
        var lim = function (k, f) { return f.apply(0, A.map(function (a) { return a[k]; })); }, bx = zone ? [lim(0, Math.min), lim(1, Math.min), lim(0, Math.max), lim(1, Math.max)] : [5, 0, 162, 437];
        var pad = zone ? (small ? 30 : 64) : 8, k = Math.min((W - 2 * pad) / Math.max(20, bx[2] - bx[0]), (H - 2 * pad) / Math.max(20, bx[3] - bx[1]));
        var tx = W / 2 - k * (bx[0] + bx[2]) / 2, ty = H / 2 - k * (bx[1] + bx[3]) / 2;
        var P = A.map(function (a) { return { x: a[0] * k + tx, y: a[1] * k + ty }; });
        spread(P, w, h, s0, W, H);
        last = W;
        map.style.height = H + 'px';
        var pts = function (l, c) { return l.map(function (x) { return '<polygon class="' + c + '" points="' + x + '"/>'; }).join(''); };
        map.innerHTML = '<svg width="' + W + '" height="' + H + '" aria-hidden="true"><g transform="translate(' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ') scale(' + k.toFixed(4) + ')">' + pts(M.land, 'mp-l') + pts(M.water, 'mp-w') + '</g>' +
          P.map(function (p) { return zone && Math.hypot(p.x - p.ax, p.y - p.ay) > s0 * 0.8 ? '<path class="mp-t" d="M' + p.ax.toFixed(1) + ' ' + p.ay.toFixed(1) + 'L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + '"/><circle class="mp-d" r="1.8" cx="' + p.ax.toFixed(1) + '" cy="' + p.ay.toFixed(1) + '"/>' : ''; }).join('') + '</svg>' + L.map(function (s, i) {
          var p = P[i], on = has(s), t = nm(s);
          return '<button type="button" class="hx-h ' + (on ? 'h' + heatOf(s.data.s) : 'h-no') + '" data-s="' + esc(s.semel) + '" title="' + esc(t) + '" aria-label="' + esc(t + (s.data ? ', ציון ' + s.data.s : ', אין עדיין נתונים')) + '" style="left:' + (p.x - w / 2).toFixed(1) + 'px;top:' + (p.y - s0 / 2).toFixed(1) + 'px;width:' + w + 'px' + (first ? ';animation-delay:' + i * 12 + 'ms' : ';animation:none') + '">' +
            '<i style="width:' + s0 + 'px;height:' + s0 + 'px;--d:-' + (i * 0.37 % 5).toFixed(2) + 's"></i>' + (zone ? '<span>' + (small ? '' : esc(t) + ' ') + '<b>' + (s.data ? s.data.s : '–') + '</b></span>' : '') + '</button>';
        }).join('');
        mark();
      };
      var mark = function () {
        $$('.hx-h', map).forEach(function (b) {
          var s = all.filter(function (x) { return x.semel === b.dataset.s; })[0], bd = has(s) ? heatOf(s.data.s) : 9;
          b.classList.toggle('dim', (!!cur && s.sector !== cur) || (band > -1 && bd !== band)); b.classList.toggle('sel', b.dataset.s === pick); b.setAttribute('aria-pressed', b.dataset.s === pick);
        });
        $$('.hx-key [data-b]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.b === band); });
        $$('.hx-z button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.z === zone); });
        $$('.th-sc button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === cur); b.setAttribute('aria-pressed', b.dataset.c === cur); });
        var s = all.filter(function (x) { return x.semel === pick; })[0]; info.hidden = !s; if (!s) return;
        var d = s.data;
        info.innerHTML = '<div><b>' + esc(nm(s)) + '</b><p>' + (d ? 'ציון ' + d.s + (tq2Pk(d, s.pk) === null ? '' : ' (עם הפיקוח ' + tq2Pk(d, s.pk) + ')') + ' · ' + TQ2_G[tq2Band(d.s)][2] + ' · מקום ' + d.n[1] + ' מתוך ' + d.n[2] : 'אין ציון, כי חסרים נתונים') + '</p></div><a class="btn" href="#/s/' + esc(s.semel) + '/tehuda">לדף התהודה</a>';
      };
      /* הנקודות קטנות, ולכן לחיצה לידן בוחרת את הקרובה ביותר */
      map.onclick = function (e) {
        var b = e.target.closest('.hx-h'), q = 26;
        if (!b || (!zone && e.detail)) $$('.hx-h i', map).forEach(function (i) { var c = i.getBoundingClientRect(), m = Math.hypot(c.left + c.width / 2 - e.clientX, c.top + c.height / 2 - e.clientY); if (m < q) { q = m; b = i.parentNode; } });
        if (b) { pick = pick === b.dataset.s ? '' : b.dataset.s; mark(); }
      };
      $$('.hx-z button').forEach(function (b) { b.onclick = function () { zone = b.dataset.z; draw(true); }; });
      $$('.hx-key [data-b]').forEach(function (b) { b.onclick = function () { band = band === +b.dataset.b ? -1 : +b.dataset.b; mark(); }; });
      $$('.th-sc button').forEach(function (b) { b.onclick = function () { cur = b.dataset.c; mark(); }; });
      var fit = function () { if (!map.isConnected) return window.removeEventListener('resize', fit); if (box.clientWidth !== last) draw(false); };
      window.addEventListener('resize', fit);
      draw(true);
      window.scrollTo(0, 0);
    });
  }
  function tehudaView(n) {
    if (n === 'dirug') return tehudaRank();
    if (n === 'eich') return tq2How();
    sideMenu({ page: 'tehuda' });
    return loadTehuda().then(function (P) {
      if (location.hash.indexOf('#/tehuda') !== 0 || location.hash === '#/tehuda/dirug') return;
      var cur = Math.min(Math.max(parseInt(n, 10) || 1, 1), P.length);
      var br = function (t) { return esc(t).replace(/\n/g, '<br>'); };
      var row = function (k, t) { return t ? '<div class="th-r"><dt>' + k + '</dt><dd>' + br(/^\?+$/.test(t) ? 'טרם נקבע' : t) + '</dd></div>' : ''; };
      /* מצב הנתונים: האם קיים, מה המקור ומאיפה (מיטל, 25.12.26) */
      var HV = { yes: ['green', 'קיים'], part: ['amber', 'קיים חלקית'], wait: ['violet', 'טרם נאסף'], none: ['grey', 'לא קיים'] };
      /* ההצעות למדידה מלאה: לא מהאקסל, ולכן מסומנות "הצעה" */
      var planBox = function (p) {
        return '<div class="th-pl">' + (p.do.length ? '<h4>הצעה לקיום המדד</h4><ul>' + p.do.map(function (d) {
          return '<li><span>' + esc(d[0]) + '</span><b>באחריות: ' + esc(d[1]) + '</b></li>';
        }).join('') + '</ul>' : '') + '<h4>מה צריך כדי למדוד במלואו</h4><p>' + esc(p.need) + '</p></div>';
      };
      var haveBox = function (v) {
        return '<div class="th-hv ' + v.s + '"><h4>הנתון: ' + HV[v.s][1] + (v.n ? ' <span class="n">· ' + v.n + ' מתוך 64 בתי ספר</span>' : '') + '</h4><dl>' +
          row(v.n ? 'המקור' : 'המקור המתוכנן', v.src) + row('מאיפה', v.where) + row(v.s === 'yes' ? 'לתשומת לב' : 'מה חסר', v.miss) + row('החישוב בינתיים', v.calc) + '</dl></div>';
      };
      /* מד הנתונים לכל עיקרון: מדד קיים = 1, קיים חלקית = חצי, טרם נאסף או לא קיים = 0 */
      var cover = function (x) {
        var c = { yes: 0, part: 0, no: 0 }, l = x.m.length;
        x.m.forEach(function (m) { c[m.have.s === 'yes' || m.have.s === 'part' ? m.have.s : 'no']++; });
        c.pct = Math.round((c.yes + c.part / 2) / l * 100); c.y = c.yes / l * 100; c.h = c.part / l * 50;
        return c;
      };
      var bar = function (c) { return '<span class="th-bar" aria-hidden="true"><i class="y" style="width:' + c.y + '%"></i><i class="h" style="width:' + c.h + '%"></i></span>'; };
      var meter = function (x) {
        var c = cover(x);
        return '<div class="th-mt"><div class="th-mt-t"><b>' + c.pct + '%</b><span>מהנתונים הדרושים למדדי העיקרון קיימים</span></div>' + bar(c) +
          '<p><span class="y">' + c.yes + ' קיימים</span><span class="h">' + c.part + ' חלקיים</span><span class="o">' + c.no + ' חסרים</span><small>מדד חלקי נספר כחצי</small></p></div>';
      };
      var thrpBox = function (m) { return '<div class="th-s"><small>סף מוצע לשאלון · באקסל לא הוגדר</small><b>' + esc(m.thrp) + '</b><small>לפי המדד הדומה: ' + esc(m.thrb) + '</small></div>'; };
      var draw = function () {
        var p = P[cur - 1], topic = '', total = P.reduce(function (a, x) { return a + x.m.length; }, 0);
        var h = thTop('1') + '<p class="th-tot">' + total + ' מדדים לפי חמשת העקרונות</p>';
        h += '<div class="seg th-tabs" role="group" aria-label="עקרונות">' + P.map(function (x, i) {
          return '<button type="button" data-p="' + (i + 1) + '" aria-pressed="' + (i + 1 === cur) + '"' + (i + 1 === cur ? ' class="on"' : '') + '>' + '<span class="th-tl">' + esc(x.t) + '<span class="n th-c">' + x.m.length + '</span></span><span class="th-tp">' + bar(cover(x)) + '<em>' + cover(x).pct + '%<span class="sr-only"> מהנתונים קיימים</span></em></span></button>';
        }).join('') + '</div>';
        h += '<p class="th-lead">' + br(p.d) + '</p>' + meter(p);
        p.m.forEach(function (m, mi) {
          if (m.topic !== topic) { topic = m.topic; h += '<h2 class="section-title">' + esc(topic) + '</h2>'; }
          var two = m.parts.length > 1, thr = m.parts.filter(function (x) { return x.thr; });
          var st = !thr.length ? 'לא הוגדר' : /^\?+$/.test(thr[0].thr) ? 'טרם נקבע' : thr[0].thr;
          h += '<details class="card th-m"' + (mi ? '' : ' open') + '><summary class="th-h"><h3>' + esc(m.name) + '</h3><span class="tag ' + HV[m.have.s][0] + '">' + HV[m.have.s][1] + '</span><span class="tag ' + (thr.length && st !== 'טרם נקבע' ? 'violet' : 'grey') + '">' + (m.thrp ? 'סף מוצע: ' + esc(m.thrp) : st.length > 12 ? 'סף מילולי' : 'סף: ' + esc(st)) + '</span></summary>' + haveBox(m.have) + planBox(m.plan) + '<div class="th-g">' +
            '<section><h4>מה מודדים</h4><p>' + (m.what ? br(m.what) : 'לא הוגדר בקובץ') + '</p><dl>' + row('סוג המדד', m.type) + '</dl></section>' +
            '<section><h4>איך מודדים</h4>' + m.parts.map(function (x) {
              return '<dl class="th-p">' + row('כלי המדידה', x.tool) + row('אופן החישוב', x.calc) + row('מקור הנתונים', x.src) + row('את מי מודדים', x.pop) + row('מתי', x.when) + '</dl>';
            }).join('') + '</section>' +
            '<section><h4>הציון</h4>' + (thr.length ? thr.map(function (x) {
              var t = /^\?+$/.test(x.thr) ? 'טרם נקבע' : x.thr;
              return '<div class="th-s' + (t.length > 6 ? ' long' : '') + '"><small>ציון סף</small><b>' + br(t) + '</b></div>';
            }).join('') + (m.thrp ? thrpBox(m) : '') : m.thrp ? thrpBox(m) : '<div class="th-s long none"><small>ציון סף</small><b>לא הוגדר בקובץ</b></div>') +
            m.parts.map(function (x) { var d = row('אופן התצוגה', x.show) + row('השוואה', x.cmp); return d ? '<dl class="th-p">' + (two ? row('כלי', x.tool) : '') + d + '</dl>' : ''; }).join('') + '</section></div>' +
            m.parts.filter(function (x) { return x.items; }).map(function (x) {
              return '<details class="th-i"><summary>ההיגדים' + (two ? ' · ' + esc(x.tool.replace(/\n/g, ' ')) : '') + '</summary><p>' + br(x.items) + '</p></details>';
            }).join('') + '</details>';
        });
        h += '<p class="src">מקור: תהודה בית ספרית 13.1</p>';
        APP.innerHTML = h;
        [].forEach.call(APP.querySelectorAll('.th-tabs button'), function (b) {
          b.onclick = function () { cur = +b.dataset.p; history.replaceState(null, '', '#/tehuda/' + cur); draw(); APP.querySelector('.th-tabs .on').focus({ preventScroll: true }); };
        });
      };
      draw();
      window.scrollTo(0, 0);
    });
  }

  /* ===== דשבורד לפי מערכת (שלב 2, 10.12.26) =====
     כל בתי הספר שבהיקף, מספרים בלבד. "מי טרם" עם העתקה. בורר בית ספר פותח את המערכת בתיק של בית הספר */
  var DASHES = { chanichut: { title: 'חניכות', icon: 'hands' }, vaada: { title: 'מעגל — ועדה מלווה', icon: 'users' }, tichnun: { title: 'תכנון', icon: 'scale' }, menor: { title: 'מנור — הדרכות', icon: 'cap' }, nispach: { title: 'בעלי תפקידים', icon: 'users' } };
  var DS = { month: '', com: 'a', sup: '', net: '', tab: 'miss', ti: 'gap', tiTab: 'sent' };
  function dashView(sys, sub) {
    if (sys === 'tichnun') DS.ti = sub === 'plan' ? 'plan' : 'gap';
    sideMenu({ page: 'd/' + sys + (sys === 'tichnun' ? '/' + DS.ti : '') });
    return api('dash', Object.assign({ sys: sys }, asArg())).then(function (r) {
      if (!r.ok) throw r;
      var draw = function () {
        var all = r.schools || [], sups = {}, nets = {};
        all.forEach(function (s) { (s.sups || []).forEach(function (x) { sups[x] = 1; }); if (s.network) nets[s.network] = 1; });
        var list = all.filter(function (s) { return (!DS.sup || (s.sups || []).indexOf(DS.sup) > -1) && (!DS.net || s.network === DS.net); });
        var supL = Object.keys(sups).sort(), netL = Object.keys(nets).sort();
        var h = backLink('#/', 'חזרה לכל בתי הספר') + '<div class="page-head"><h1>' + esc(DASHES[sys].title) + '</h1><div class="meta">' + esc(r.view.label) + ' · ' + list.length + ' בתי ספר' + (r.checked ? ' · נכון ל-' + esc(fmtStamp(r.checked)) : '') + '</div></div>';
        h += '<div class="ctrl">' +
          '<select id="dsSchool" aria-label="מעבר לבית ספר"><option value="">מעבר לבית ספר…</option>' + list.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (s) { return '<option value="' + esc(s.semel) + '">' + esc(s.name) + '</option>'; }).join('') + '</select>' +
          (supL.length > 1 ? '<select id="dsSup" aria-label="מפקח/ת"><option value="">כל המפקחים</option>' + supL.map(function (x) { return '<option' + (DS.sup === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') +
          (netL.length > 1 ? '<select id="dsNet" aria-label="רשת"><option value="">כל הרשתות</option>' + netL.map(function (x) { return '<option' + (DS.net === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') + '</div>';
        /* תכנון: הפער לתשפ"ז מוצג גם כשהחיבור למערכת התכנון עוד לא דלוק (הנתון בנוער עצמו) */
        if (sys === 'tichnun') h += dashTichnun(list, r.on);
        else if (!r.on) h += stateBox('clock', 'המערכת עוד לא מחוברת לנוער', '');
        else h += sys === 'chanichut' ? dashChan(list) : sys === 'menor' ? dashMenor(list) : sys === 'nispach' ? dashNispach(list) : dashVaada(list);
        var u = sysUrl(sys);
        if (u) h += '<div class="src"><a href="' + esc(u) + '" target="_blank" rel="noopener">לפתיחת המערכת</a></div>';
        APP.innerHTML = h;
        $('#dsSchool').onchange = function () { if (this.value) location.hash = '#/s/' + this.value + '/maarachot/' + sys; };
        if ($('#dsSup')) $('#dsSup').onchange = function () { DS.sup = this.value; draw(); };
        if ($('#dsNet')) $('#dsNet').onchange = function () { DS.net = this.value; draw(); };
        $$('[data-month]').forEach(function (b) { b.onclick = function () { DS.month = b.dataset.month; draw(); }; });
        $$('[data-com]').forEach(function (b) { b.onclick = function () { DS.com = b.dataset.com; draw(); }; });
        $$('[data-tab]').forEach(function (b) { b.onclick = function () { DS.tab = b.dataset.tab; draw(); }; });
        $$('[data-titab]').forEach(function (b) { b.onclick = function () { DS.tiTab = b.dataset.titab; draw(); }; });
        $$('[data-ti]').forEach(function (b) { b.onclick = function () { location.hash = '#/d/tichnun/' + b.dataset.ti; }; });
        $$('[data-copy]').forEach(function (b) {
          b.onclick = function () {
            var t = b.dataset.copy;
            (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('הרשימה הועתקה'); }, function () { window.prompt('להעתקה:', t); });
          };
        });
      };
      draw();
      window.scrollTo(0, 0);
    });
  }
  function whoMissing(title, rows) {
    if (!rows.length) return '<div class="card"><b>' + esc(title) + '</b><div class="small muted" style="margin-top:4px">אין. כולם השלימו.</div></div>';
    var names = rows.map(function (x) { return x.s.name; }).join('\n');
    return '<details class="grp" open><summary><span class="tag red">' + esc(title) + '</span><span class="c">' + rows.length + ' בתי ספר</span></summary><div class="in">' +
      '<ul class="list">' + rows.map(function (x) { return '<li><a href="#/s/' + esc(x.s.semel) + '">' + esc(x.s.name) + '</a>' + (x.note ? ' <span class="small muted">· ' + esc(x.note) + '</span>' : '') + '</li>'; }).join('') + '</ul>' +
      '<div class="btns"><button type="button" class="btn ghost" data-copy="' + esc(names) + '">העתקת הרשימה</button></div></div></details>';
  }
  /* מתג בין "מי טרם" ל"לפי בית ספר" — דבר אחד בכל פעם, בלי גלילה ארוכה */
  function dashTabs(missTitle, nMiss, missHtml, tableHtml) {
    var t = DS.tab === 'table' ? 'table' : 'miss';
    return '<div class="ctrl"><div class="seg" role="group" aria-label="תצוגה"><button type="button" data-tab="miss"' + (t === 'miss' ? ' class="on"' : '') + '>' + esc(missTitle) + ' (' + nMiss + ')</button><button type="button" data-tab="table"' + (t === 'table' ? ' class="on"' : '') + '>לפי בית ספר</button></div></div>' + (t === 'miss' ? missHtml : tableHtml);
  }
  function pct(a, b) { return isNum(a) && isNum(b) && b > 0 ? Math.round(100 * a / b) : null; }
  function dashChan(list) {
    var act = list.filter(function (s) { return !s.noChanichut; });
    var months = {};
    act.forEach(function (s) { Object.keys((s.data && s.data.months) || {}).forEach(function (m) { months[m] = 1; }); });
    var ms = Object.keys(months).filter(chanPastMonth).sort().reverse().slice(0, 4);
    if (!ms.length) return stateBox('info', 'אין עדיין נתון', '');
    if (ms.indexOf(DS.month) < 0) {
      DS.month = ms.filter(function (m) { return act.some(function (s) { var x = s.data && s.data.months && s.data.months[m]; return x && (x.state === 'done' || x.state === 'partial'); }); })[0] || ms[0];
    }
    var m = DS.month, rows = act.map(function (s) { return { s: s, r: (s.data && s.data.months && s.data.months[m]) || null, d: s.data || {} }; });
    var rep = rows.filter(function (x) { return x.r && (x.r.state === 'done' || x.r.state === 'partial'); });
    var sum = function (arr, f) { var t = 0, any = false; arr.forEach(function (x) { var v = f(x); if (isNum(v)) { t += v; any = true; } }); return any ? t : null; };
    /* מועסק.ת = 15 שעות ומעלה בחודש (מיטל 23.12.26). מאוקטובר 2026 גם מי שלא דיווח נספר, כ-0% — כמו במבט הארצי */
    var base = m >= '2026-10' ? rows.filter(function (x) { return x.r && isNum(x.r.n) && isNum(x.r.out); }) : rep;
    var L = sum(base, function (x) { return x.r.n; }), E = sum(base, function (x) { return (x.r.out || 0) + (x.r['in'] || 0); });
    var aP = sum(rep, function (x) { return x.r.attP; }), aT = sum(rep, function (x) { return x.r.attT; });
    var hOk = sum(rows, function (x) { return x.d.hrsOk; }), hN = sum(rows, function (x) { return x.d.hrsN; });
    var h = '<div class="ctrl"><div class="seg" role="group" aria-label="חודש">' + ms.map(function (k) { return '<button type="button" data-month="' + k + '"' + (k === m ? ' class="on"' : '') + '>' + heYm(k) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="pstats">' + kpi('דיווחו', rep.length, act.length, heYm(m)) + kpi('לומדים', L) + kpi('מועסקים', E, L, pct(E, L) != null ? pct(E, L) + '% מהלומדים' : '') +
      kpiText('נוכחות', pct(aP, aT) != null ? pct(aP, aT) + '%' : '—', 'בבתי הספר שסימנו נוכחות') + kpi('עומדים ביעד השעות', hOk, hN, 'מצטבר מספטמבר') + '</div>';
    var miss = rows.filter(function (x) { return !x.r || (x.r.state !== 'done' && x.r.state !== 'partial'); }).map(function (x) {
      var t = !x.r ? 'אין נתון' : x.r.state === 'silent' ? chanSilentText(m, x.r) : CHAN_STATE[x.r.state] || '';
      return { s: x.s, note: t };
    });
    var missH = whoMissing('טרם דיווחו על ' + heYm(m), miss);
    /* בלי נתון בסוף; השאר לפי מדד החניכות מהנמוך */
    var sorted = rows.slice().sort(function (a, b) { var pa = a.r ? pct((a.r.out || 0) + (a.r['in'] || 0), a.r.n) : null, pb = b.r ? pct((b.r.out || 0) + (b.r['in'] || 0), b.r.n) : null; return (pa == null ? 999 : pa) - (pb == null ? 999 : pb); });
    var tbl = '<div class="tscroll"><table class="mt"><thead><tr><th>בית הספר</th><th>מצב הדיווח</th><th>לומדים</th><th>מועסקים</th><th>מדד חניכות</th><th>נוכחות</th><th>יעד שעות</th></tr></thead><tbody>' +
      sorted.map(function (x) {
        var r = x.r || {}, st = !x.r ? 'אין נתון' : r.state === 'silent' ? chanSilentText(m, r) : CHAN_STATE[r.state] || '', cls = r.state === 'done' ? 'green' : r.state === 'partial' ? 'amber' : 'grey';
        var emp = isNum(r.out) || isNum(r['in']) ? (r.out || 0) + (r['in'] || 0) : null, ix = pct(emp, r.n);
        return '<tr><th><a href="#/s/' + esc(x.s.semel) + '/maarachot/chanichut">' + esc(x.s.name) + '</a></th><td><span class="tag ' + cls + '">' + esc(st) + '</span></td><td class="n">' + (isNum(r.n) ? fmtN(r.n) : '—') + '</td><td class="n">' + (emp != null ? fmtN(emp) : '—') + '</td>' +
          '<td class="n">' + (ix != null ? ix + '%' : '—') + '</td><td class="n">' + (pct(r.attP, r.attT) != null ? pct(r.attP, r.attT) + '%' : '—') + '</td><td class="n">' + (isNum(x.d.hrsOk) ? fmtN(x.d.hrsOk) + (isNum(x.d.hrsN) ? ' / ' + fmtN(x.d.hrsN) : '') : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    h += dashTabs('טרם דיווחו', miss.length, missH, tbl);
    var no = list.length - act.length;
    return h + (no ? '<p class="small muted">' + (no === 1 ? 'בית ספר אחד לא בחניכות ולא נספר.' : no + ' בתי ספר לא בחניכות ולא נספרו.') + '</p>' : '') + '<p class="small muted">מדד חניכות = מועסקים מתוך הלומדים בחודש. מאוקטובר, מועסק.ת = 15 שעות ומעלה בחודש, ובית ספר בלי דיווח שעות נספר כ-0%. מספרים בלבד, בלי שמות.</p>';
  }
  /* תכנון: (1) פער תשפ"ז = נוכחות נובמבר מול מה שאושר · (2) תוכנית תשפ"ח לפי שלב בשרשרת האישור */
  function dashTichnun(list, on) {
    var v = DS.ti === 'plan' ? 'plan' : 'gap';
    var h = '<div class="ctrl"><div class="seg" role="group" aria-label="תכנון"><button type="button" data-ti="gap"' + (v === 'gap' ? ' class="on"' : '') + '>פער תשפ"ז</button><button type="button" data-ti="plan"' + (v === 'plan' ? ' class="on"' : '') + '>תוכנית תשפ"ח</button></div></div>';
    if (v === 'gap') {
      var g = list.filter(function (s) { return s.gap && isNum(s.gap.gap); });
      var P = 0, N = 0; g.forEach(function (s) { P += s.gap.plan; N += s.gap.nov; });
      var below = g.filter(function (s) { return s.gap.gap < 0; }), above = g.filter(function (s) { return s.gap.gap > 0; });
      h += '<div class="pstats">' + kpi('אושרו לתשפ"ז', P) + kpi('נוכחות בנובמבר', N, P) +
        kpiText('הפער הכולל', '<bdi dir="ltr">' + (N - P > 0 ? '+' : '') + fmtN(N - P) + '</bdi>', g.length + ' בתי ספר עם שני הנתונים', N - P < 0 ? 'k-flag' : '') +
        kpi('מתחת למה שאושר', below.length, g.length) + kpi('מעל מה שאושר', above.length, g.length) + '</div>';
      var rows = list.slice().sort(function (a, b) { var x = a.gap && isNum(a.gap.gap) ? a.gap.gap : 1e6, y = b.gap && isNum(b.gap.gap) ? b.gap.gap : 1e6; return x - y; });
      h += '<div class="tscroll"><table class="mt"><thead><tr><th>בית הספר</th><th>אושרו לתשפ"ז</th><th>נובמבר</th><th>הפער</th></tr></thead><tbody>' + rows.map(function (s) {
        var d = s.gap || {};
        return '<tr><th><a href="#/s/' + esc(s.semel) + '/tichnunGap">' + esc(s.name) + '</a></th><td class="n">' + (isNum(d.plan) ? fmtN(d.plan) : '—') + '</td><td class="n">' + (isNum(d.nov) ? fmtN(d.nov) : '—') + '</td>' +
          '<td class="n"><bdi dir="ltr"' + (isNum(d.gap) && d.gap < 0 ? ' style="color:var(--warn);font-weight:700"' : '') + '>' + (isNum(d.gap) ? (d.gap > 0 ? '+' : '') + fmtN(d.gap) : '—') + '</bdi></td></tr>';
      }).join('') + '</tbody></table></div>';
      return h + '<p class="small muted">התכנון שאושר לתשפ"ז מול הנוכחות לתשלום בנובמבר 2026, שניהם בלי קורסים. מינוס = פחות תלמידים ממה שאושר.</p>';
    }
    if (!on) return h + stateBox('clock', 'החיבור למערכת התכנון עוד לא דלוק', 'מצב התוכניות לתשפ"ח יופיע כאן כשהחיבור יאושר.');
    var rs = list.map(function (s) { var d = s.data || {}; return { s: s, d: d, k: tiStep(d.stage, d.step), sent: tiSent(s.data) }; });
    var sentL = rs.filter(function (x) { return x.sent; }), miss = rs.filter(function (x) { return !x.sent; });
    var adv = function (a, b) { return tiIdx(b.k) - tiIdx(a.k) || (a.s.name < b.s.name ? -1 : 1); };
    h += '<div class="pstats"><button type="button" class="pstat ti-go" data-titab="sent"><span class="t">הגישו</span><span class="v n">' + fmtN(sentL.length) + ' <em>מתוך ' + fmtN(list.length) + '</em></span><span class="hint">לרשימת בתי הספר</span></button>' +
      kpi('הוחזרו לתיקון', rs.filter(function (x) { return x.d.returned === 1; }).length) + kpi('אושרו סופית', rs.filter(function (x) { return x.k === 'done'; }).length, list.length) + '</div>';
    /* המתקדמים בשרשרת ראשונים */
    var table = function (l) {
      return '<div class="tscroll"><table class="mt"><thead><tr><th>בית הספר</th><th>איפה זה עומד</th><th>תאריך ההגשה</th><th>סה"כ מתוכנן</th><th>מאושר</th></tr></thead><tbody>' + l.slice().sort(adv).map(function (x) {
        var d = x.d, cls = x.k === 'done' ? 'green' : d.returned === 1 ? 'amber' : tiIdx(x.k) > 0 ? 'violet' : 'grey';
        return '<tr><th><a href="#/s/' + esc(x.s.semel) + '/maarachot/tichnun">' + esc(x.s.name) + '</a></th><td><span class="tag ' + cls + '">' + (d.returned === 1 ? 'הוחזרה לתיקון' : esc(tiLabel(x.k))) + '</span></td>' +
          '<td class="n">' + (x.sent && d.sentAt ? fmtDate(d.sentAt) : '—') + '</td><td class="n">' + (isNum(d.total) ? fmtN(d.total) : '—') + '</td><td class="n">' + (isNum(d.approvedN) ? fmtN(d.approvedN) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    };
    var t = DS.tiTab, tab = function (k, label) { return '<button type="button" data-titab="' + k + '"' + (t === k ? ' class="on"' : '') + '>' + label + '</button>'; };
    h += '<div class="ctrl"><div class="seg" role="group" aria-label="תצוגה">' + tab('sent', 'הגישו (' + sentL.length + ')') + tab('miss', 'טרם הגישו (' + miss.length + ')') + tab('all', 'כל בתי הספר') + '</div></div>';
    if (t === 'miss') return h + whoMissing('תוכנית תשפ"ח: טרם הוגשה', miss.map(function (x) { return { s: x.s, note: tiLabel(x.k) }; }));
    if (t === 'all') return h + table(rs);
    return h + (sentL.length ? table(sentL) : stateBox('info', 'אף בית ספר עוד לא הגיש', ''));
  }
  /* מנור: רישום המורים (נרשמו מתוך רשימת מנור) ונוכחות בהדרכות לפי חודש. מספרים בלבד */
  function menorLast(d) {
    var mo = (d && d.months) || {}, ks = Object.keys(mo).sort().filter(function (k) { return mo[k] && isNum(mo[k].n) && mo[k].n > 0; });
    return ks.length ? { m: ks[ks.length - 1], r: mo[ks[ks.length - 1]] } : null;
  }
  function dashMenor(list) {
    var months = {};
    list.forEach(function (s) { Object.keys((s.data && s.data.months) || {}).forEach(function (m) { months[m] = 1; }); });
    var ms = Object.keys(months).sort().reverse().slice(0, 4);
    if (ms.length && ms.indexOf(DS.month) < 0) DS.month = ms[0];
    var m = DS.month, h = '';
    if (ms.length) h += '<div class="ctrl"><div class="seg" role="group" aria-label="חודש">' + ms.map(function (k) { return '<button type="button" data-month="' + k + '"' + (k === m ? ' class="on"' : '') + '>' + heYm(k) + '</button>'; }).join('') + '</div></div>';
    var T = 0, R = 0, n = 0, y = 0;
    list.forEach(function (s) {
      var d = s.data || {};
      if (isNum(d.teachers)) T += d.teachers; if (isNum(d.registered)) R += d.registered;
      var r = d.months && d.months[m];
      if (r && isNum(r.n)) { n += r.n; y += r.yes || 0; }
    });
    h += '<div class="pstats">' + kpi('מורים נרשמו', R, T || null, 'מתוך רשימת מנור') + kpi('נכחו בהדרכה', y, n || null, m ? heYm(m) : '') +
      kpiText('אחוז הדרכה', pct(y, n) != null ? pct(y, n) + '%' : '—', 'מורים שהיה להם מפגש בחודש') + '</div>';
    var miss = list.filter(function (s) { var d = s.data || {}; return isNum(d.teachers) && isNum(d.registered) && d.registered < d.teachers; })
      .map(function (s) { return { s: s, note: 'נרשמו ' + fmtN(s.data.registered) + ' מתוך ' + fmtN(s.data.teachers) }; });
    var rows = list.slice().sort(function (a, b) {
      var ra = a.data && a.data.months && a.data.months[m], rb = b.data && b.data.months && b.data.months[m];
      var pa = ra ? pct(ra.yes, ra.n) : null, pb = rb ? pct(rb.yes, rb.n) : null;
      return (pa == null ? 999 : pa) - (pb == null ? 999 : pb);
    });
    var tbl = '<div class="tscroll"><table class="mt"><thead><tr><th>בית הספר</th><th>נרשמו</th><th>היה מפגש</th><th>נכחו</th><th>אחוז הדרכה</th></tr></thead><tbody>' + rows.map(function (s) {
      var d = s.data || {}, r = (d.months && d.months[m]) || {};
      return '<tr><th><a href="#/s/' + esc(s.semel) + '/maarachot/menor">' + esc(s.name) + '</a></th><td class="n">' + (isNum(d.registered) ? fmtN(d.registered) + (isNum(d.teachers) ? ' / ' + fmtN(d.teachers) : '') : '—') + '</td>' +
        '<td class="n">' + (isNum(r.n) ? fmtN(r.n) : '—') + '</td><td class="n">' + (isNum(r.yes) ? fmtN(r.yes) : '—') + '</td><td class="n">' + (pct(r.yes, r.n) != null ? pct(r.yes, r.n) + '%' : '—') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    return h + dashTabs('רישום חלקי', miss.length, whoMissing('לא כל המורים נרשמו', miss), tbl) +
      '<p class="small muted">אחוז הדרכה = מורים שנכחו מתוך המורים שהיה להם מפגש הדרכה בחודש, באותו חישוב של הדוח החודשי למנהלים.</p>';
  }
  /* נספח בעלי התפקידים: תפקידים שלא אוישו, מרשימה סגורה (בלי שמות אנשים).
     לא נספרים: רכז.ת צוות צעיר (השרת לא שולח), ורכז.ת חניכות בבית ספר שלא בחניכות */
  /* 31.12.26 (מיטל): רכז.ת פדגוגי.ת וסגן.ית מנהל.ת בנפרד. בהזנה השם משולב, והפירוט אומר מי מהם. בלי פירוט = רכז.ת פדגוגי.ת */
  var NISP_COMBO = 'רכז.ת פדגוגי.ת · סגן.ית מנהל.ת';
  function nispRole(r) {
    if (r[0] !== NISP_COMBO) return [r[0], r[1]];
    var t = String(r[1] || '');
    return [t === 'שני התפקידים' ? 'רכז.ת פדגוגי.ת וסגן.ית מנהל.ת' : /סגן/.test(t) ? 'סגן.ית מנהל.ת' : 'רכז.ת פדגוגי.ת', ''];
  }
  function nispMiss(s, d) {
    return ((d && d.missing) || []).map(function (r) { return r && nispRole(r)[0]; }).filter(function (r) { return r && !(s.noChanichut && r === 'רכז.ת חניכות'); });
  }
  var NISP_NOTE = 'לא נספרים רכז.ת צוות צעיר, ורכז.ת חניכות בבית ספר שלא בחניכות.';
  function dashNispach(list) {
    var rows = list.map(function (s) { return { s: s, d: s.data || null, m: s.data ? nispMiss(s, s.data) : [] }; });
    var sent = rows.filter(function (x) { return x.d && x.d.sent; }), full = sent.filter(function (x) { return !x.m.length; });
    var nRoles = 0; sent.forEach(function (x) { nRoles += x.m.length; });
    var h = '<div class="pstats">' + kpi('הגישו רשימת בעלי תפקידים', sent.length, list.length) + kpi('כל תפקידי הליבה מאוישים', full.length, sent.length || null) +
      kpiText('תפקידים שלא אוישו', '<span class="n">' + fmtN(nRoles) + '</span>', 'בכל בתי הספר יחד') + '</div>';
    var miss = rows.filter(function (x) { return !x.d || !x.d.sent || x.m.length; }).map(function (x) {
      return { s: x.s, note: !x.d || !x.d.sent ? 'הרשימה טרם הוגשה' : x.m.join(' · ') };
    });
    var tbl = '<div class="tscroll"><table class="mt"><thead><tr><th>בית הספר</th><th>נשלח</th><th>מאוישים</th><th>לא אוישו</th></tr></thead><tbody>' +
      rows.slice().sort(function (a, b) { return b.m.length - a.m.length || (a.s.name < b.s.name ? -1 : 1); }).map(function (x) {
        var d = x.d || {};
        return '<tr><th><a href="#/s/' + esc(x.s.semel) + '/maarachot/nispach">' + esc(x.s.name) + '</a></th><td class="n">' + (d.sent ? fmtDate(d.sent) : '—') + '</td><td class="n">' + (isNum(d.filled) ? fmtN(d.filled) : '—') + '</td><td>' +
          (!d.sent ? '<span class="muted small">טרם הוגש</span>' : x.m.length ? esc(x.m.join(' · ')) : '<span class="tag green">הכול מאויש</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return h + dashTabs('חסרים', miss.length, whoMissing('תפקידים שלא אוישו', miss), tbl) + '<p class="small muted">' + NISP_NOTE + '</p>';
  }
  function dashVaada(list) {
    var act = list.filter(function (s) { return !s.noVaada; }), k = DS.com === 'b' ? 'b' : 'a', name = k === 'a' ? 'ועדה א׳' : 'ועדה ב׳';
    var rows = act.map(function (s) { return { s: s, c: (s.data && s.data[k]) || null }; });
    var by = function (st) { return rows.filter(function (x) { return x.c && x.c.status === st; }).length; };
    var done = 0, tot = 0; rows.forEach(function (x) { if (x.c && isNum(x.c.done)) done += x.c.done; if (x.c && isNum(x.c.total)) tot += x.c.total; });
    var h = '<div class="ctrl"><div class="seg" role="group" aria-label="ועדה"><button type="button" data-com="a"' + (k === 'a' ? ' class="on"' : '') + '>ועדה א׳</button><button type="button" data-com="b"' + (k === 'b' ? ' class="on"' : '') + '>ועדה ב׳</button></div></div>';
    h += '<div class="pstats">' + kpi('התקיימה', by('closed'), act.length) + kpi('בהכנה', by('prep'), act.length) + kpi('טרם נפתחה', by('none') + rows.filter(function (x) { return !x.c; }).length, act.length) + kpi('תחומים שהושלמו', done, tot || null) + '</div>';
    var today = ymd(new Date());
    var miss = rows.filter(function (x) { return !x.c || (x.c.status !== 'closed' && !x.c.started); }).map(function (x) {
      return { s: x.s, note: x.c && x.c.date ? 'מועד ' + fmtDate(x.c.date) + (x.c.date < today ? ' · עבר' : '') : 'אין מועד' };
    }).sort(function (a, b) { return a.note < b.note ? -1 : 1; });
    var missH = whoMissing(name + ': טרם התחילו למלא', miss);
    var sorted = rows.slice().sort(function (a, b) { var da = a.c && a.c.date || '9', db = b.c && b.c.date || '9'; return da < db ? -1 : da > db ? 1 : 0; });
    var tbl = '<div class="tscroll"><table class="mt"><thead><tr><th>בית הספר</th><th>מצב</th><th>מועד</th><th>תחומים שהושלמו</th></tr></thead><tbody>' +
      sorted.map(function (x) {
        var c = x.c || {}, cls = c.status === 'closed' ? 'green' : c.status === 'prep' ? 'amber' : 'grey';
        return '<tr><th><a href="#/s/' + esc(x.s.semel) + '/maarachot/vaada">' + esc(x.s.name) + '</a></th><td><span class="tag ' + cls + '">' + esc(VA_STATUS[c.status] || 'אין נתון') + '</span></td><td class="n">' + (c.date ? fmtDate(c.date) : '—') + '</td><td class="n">' + (isNum(c.done) ? fmtN(c.done) + (isNum(c.total) ? ' / ' + fmtN(c.total) : '') : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    h += dashTabs('טרם התחילו', miss.length, missH, tbl);
    var no = list.length - act.length;
    return h + (no ? '<p class="small muted">' + (no === 1 ? 'בית ספר אחד בלי ועדה מלווה השנה ולא נספר.' : no + ' בתי ספר בלי ועדה מלווה השנה ולא נספרו.') + '</p>' : '');
  }

  /* ===== תיק בית הספר ===== */
  /* שורת הדשבורד בראש התיק (מיטל, 10.12.26): תלמידים · פער בתכנון · מדד חניכות · הדרכה ממנור · חוסרים.
     secs = המקטעים שהשרת החזיר למבט. כל קובייה מובילה לפירוט */
  function hasSd(secs) { return !!(secs && secs.sadnaot && secs.sadnaot.rows && secs.sadnaot.rows.length); }
  function dashRow(sc, secs) {
    secs = secs || {};
    var X = msIndex(secs.maarachot), out = { a: [], b: [], c: [], d: [], e: [] }, base = '#/s/' + esc(sc.semel) + '/';
    var cell = function (href, t, v, hint, cls) { out[t === 'מגמות בירידה' || /^(sadnaot|rasmi|maarachot\/chanichut)$/.test(href) ? 'b' : href === 'aklim' ? 'c' : /^(maarachot\/menor|chosarim|tehuda)$/.test(href) ? 'd' : href === 'hatmada/gius' ? 'e' : 'a'].push('<a class="kn' + (cls ? ' ' + cls : '') + '" href="' + base + href + '"><span class="t">' + esc(t) + '</span><span class="v">' + v + '</span>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</a>'); };
    var tx = function (t) { return '<span class="tx">' + esc(t) + '</span>'; };
    /* תלמידים: השנה האחרונה שיש בה מספר */
    /* מיטל 15.12.26: שתי קוביות; 24.12.26: תשפ"ז ראשונה ואחריה תשפ"ו. תשפ"ז = נוכחות נובמבר (בלי קורסים), לכל בתי הספר */
    var tg = gapOf(secs.tichnunGap);
    /* מיטל 30.12.26: מוביל לדף "תלמידים", והשכבות מוצגות גם בריבוע */
    cell('talmidim', 'תלמידים תשפ"ז', tg && isNum(tg.nov) ? '<span class="n">' + fmtN(tg.nov) + '</span>' : tx('אין נתון'), (tg && isNum(tg.nov) ? 'נוכחות נובמבר 2026' : '') +
      (shchavotOf(tg).length ? '<span class="avgline">' + shchavotOf(tg).map(function (g) { return '<span style="white-space:nowrap">' + g[1] + ' <b>' + fmtN(tg[g[0]]) + '</b></span>'; }).join(' · ') + '</span>' : ''));
    var tr = ((secs.talmidim && secs.talmidim.rows) || []).filter(function (r) { return String(r.year) === '5786' && r.data && isNum(r.data.n); })[0];
    cell('talmidim', 'תלמידים תשפ"ו', tr ? '<span class="n">' + fmtN(tr.data.n) + '</span>' : tx('אין נתון'), tr && /אוגוסט/.test(String(tr.data.kind || '')) ? 'נתון מאוגוסט' : '');
    /* פער בתכנון (מיטל, 10.12.26): הנוכחות בנובמבר מול מה שאושר לתשפ"ז, שניהם בלי קורסים. מינוס = פחות תלמידים מהמאושר */
    if (!secs.tichnunGap) cell('tichnunGap', 'פער בתכנון', tx('אין נתון'), '');
    else if (tg && isNum(tg.gap)) cell('tichnunGap', 'פער בתכנון', '<span class="n ltr">' + (tg.gap > 0 ? '+' : '') + fmtN(tg.gap) + '</span>', 'נובמבר ' + fmtN(tg.nov) + ' מול ' + fmtN(tg.plan) + ' שאושרו', tg.gap < 0 ? 'k-warn' : '');
    else cell('tichnunGap', 'פער בתכנון', tx('אין נתון'), tg && isNum(tg.nov) ? 'אין תכנון מאושר לתשפ"ז' : tg && isNum(tg.plan) ? 'אין נוכחות נובמבר' : '');
    /* מגמות בירידה (מיטל, 24.12.26): 5 תלמידים ומעלה מתשפ"ה לתשפ"ז, אחרי חיבור מגמות שהוחלפו */
    var mgd = megamotData(secs.maarachot);
    if (!hasSd(secs) && mgd && mgd.tr && mgd.tr.some(function (x) { return megDiff(x) != null; })) {
      var dn = megDown(mgd);
      cell('talmidim', 'מגמות בירידה', dn.length ? '<span class="n">' + dn.length + '</span>' : tx('אין'), dn.length ? esc(dn[0][0]) + ' ' + sgn(megDiff(dn[0])) : 'מתשפ"ה לתשפ"ז', dn.length ? 'k-bad' : '');
    }
    /* מגמות (מיטל, 29.12.26): ריבוע אחד למגמות בירידה, לסדנאות ולמורים. למי שהמקטע לא פתוח לו.ה נשאר "מגמות בירידה" */
    if (hasSd(secs)) {
      var sl = sdList(secs.sadnaot, sc), sno = sdCount(sl).no;
      cell('sadnaot', 'מגמות · ' + sl.length, sdLine('סדנאות', sl.map(sdWs), 'כולן מצוידות', 'פער ב-') + sdLine('מורים', sl.map(function (m) { return m.t; }), 'אין מחסור', 'מחסור ב-'), sno ? 'טרם מולא: ' + sno : '');
    }
    /* נשירה (מיטל, 24.12.26): תשפ"ו שנה מלאה, תשפ"ז עד נובמבר, מול הרשת ומול בתי ספר דומים (אותו מגזר). מגיע מ-hatmada, ולכן רק למטה ולמפקחים */
    if (secs.hatmada) neshiraRows(secs.hatmada).reverse().forEach(function (r) {
      var d = r.data;
      cell('hatmada', 'נשירה ' + hy(r.year) + (d.upto === 'nov' ? ' · עד נובמבר' : ''), '<span class="n ' + neshiraCls(d) + '">' + pct1(d.rate) + '</span>',
        fmtN(d.left) + ' מתוך ' + fmtN(d.n) + ' לומדים' + '<span class="avgline">' + neshiraCmp(d).filter(function (c) { return c.t !== '—'; }).map(function (c) { return '<span style="white-space:nowrap">' + c.name + ' ' + c.t + '</span>'; }).join(' · ') + '</span>');
    });
    /* מדד חניכות: מועסקים מתוך הלומדים, בחודש האחרון שדווח */
    var c = X.chanichut, lm = c && c.data ? chanLast(c.data) : null;
    if (sc.noChanichut) cell('maarachot/chanichut', 'מדד חניכות', tx('לא בחניכות'), '');
    else if (!c || !c.on || !lm || !isNum(lm.n) || !lm.n) cell('maarachot/chanichut', 'מדד חניכות', tx(c && c.on ? 'אין עדיין נתון' : 'בקרוב'), '');
    else cell('maarachot/chanichut', 'מדד חניכות', '<span class="n">' + Math.round(100 * ((lm.out || 0) + (lm['in'] || 0)) / lm.n) + '%</span>', 'מועסקים ' + fmtN((lm.out || 0) + (lm['in'] || 0)) + ' מתוך ' + fmtN(lm.n) + ' לומדים · ' + heYm(chanLastMonth(c.data)) + (lm.zero ? ' · לא דווחו שעות' : ''));
    /* אחוז גמר, 3 השנים האחרונות בדוחות המשרד (מיטל, 15.12.26): כל הזכאים חלקי כל הלומדים בשלוש השנים */
    if (secs.rasmi) {
      var zb = rasmiBy(secs.rasmi).zakaut, zy = Object.keys(zb).filter(function (y) { var d = zb[y].data; return isNum(d.lomdim) && d.lomdim > 0 && isNum(d.zakaim); }).sort().slice(-3);
      var zl = 0, zz = 0; zy.forEach(function (y) { zl += zb[y].data.lomdim; zz += zb[y].data.zakaim; });
      /* השוואה לכלל בתי הספר (מיטל, 15.12.26): אותן שנים, כל הזכאים חלקי כל הלומדים בכל בתי הספר */
      var al = 0, az = 0; zy.forEach(function (y) { if (GMAR_ALL[y]) { al += GMAR_ALL[y][0]; az += GMAR_ALL[y][1]; } });
      var zp = zl ? Math.round(100 * zz / zl) : null, ap = al ? Math.round(100 * az / al) : null;
      cell('rasmi', 'אחוז גמר · 3 שנים', zp != null ? '<span class="n">' + zp + '%</span>' + cmpMark(zp, ap) : tx('—'),
        (ap != null && zp != null ? 'כלל בתי הספר ' + ap + '% · ' : '') + zy.map(function (y) { return hy(y) + ' ' + Math.round(100 * zb[y].data.zakaim / zb[y].data.lomdim) + '%'; }).join(' · '));
    }
    /* אקלים, ממוצע 3 השנים האחרונות (מיטל, 15.12.26): פדגוגי ורגשי-חברתי, מורים ותלמידים יחד. החץ = מול בתי ספר דומים */
    if (secs.aklim) {
      var ak = aklimAvg(secs.aklim);
      cell('aklim', 'אקלים פדגוגי', ak.ped != null ? '<span class="n">' + ak.ped + '%</span>' + cmpMark(ak.pedS, ak.pedC) : tx('אין נתון'), (ak.pedC != null ? 'מול דומים: ' + ak.pedS + '% לעומת ' + ak.pedC + '% · ' : '') + ak.yrs);
      cell('aklim', 'אקלים רגשי-חברתי', ak.emo != null ? '<span class="n">' + ak.emo + '%</span>' + cmpMark(ak.emoS, ak.emoC) : tx('אין נתון'), (ak.emoC != null ? 'מול דומים: ' + ak.emoS + '% לעומת ' + ak.emoC + '% · ' : '') + ak.yrs);
      if (MILUY && MILUY.sees() && !/^#\/s\/\d+\/sikum/.test(location.hash)) out.c.push(MILUY.tile(sc.semel));
    }
    /* מנור (מיטל, 15.12.26): נוכחות מצטברת בהדרכות מספטמבר */
    var mn = X.menor, md = mn && mn.data, sy = schoolYearStart(), mN = 0, mY = 0, mFirst = '', mLast = '';
    if (md) Object.keys(md.months || {}).sort().forEach(function (k) {
      var r = md.months[k];
      if (k < sy || !r || !isNum(r.n) || !r.n || !isNum(r.yes)) return;
      mN += r.n; mY += r.yes; if (!mFirst) mFirst = k; mLast = k;
    });
    cell('maarachot/menor', 'נוכחות בהדרכות עד כה', mN ? '<span class="n">' + Math.round(100 * mY / mN) + '%</span>' : tx(mn && mn.on ? 'אין עדיין נתון' : 'בקרוב'),
      mN ? fmtN(mY) + ' מתוך ' + fmtN(mN) + ' · ' + heYm(mFirst).split(' ')[0] + (mLast !== mFirst ? '–' + heYm(mLast) : ' ' + heYm(mFirst).split(' ')[1]) : '');
    /* חוסרים: פתוחים, ולחיצה = סיכום החוסרים */
    if (secs.chosarim) {
      /* מיטל 15.12.26: ועדה מלווה לא נספרת כחוסר בקובייה */
      var op = (secs.chosarim.rows || []).filter(function (r) { var d = r.data || {}; return !d.closedAt && d.status !== 'סגור' && !/vaada/.test(String(r.sub || '')); }).length;
      cell('chosarim', 'חוסרים', op ? '<span class="n">' + op + '</span>' : tx('אין'), op ? 'לסיכום החוסרים' : 'במערכות המחוברות', op ? 'k-bad' : '');
    }
    /* בעלי תפקידים: בלי קובייה נפרדת, רק בתוך החוסרים כשיש (מיטל, 24.12.26). ר' cleanSchool */
    /* תהודה בית ספרית במקום המיפוי (מיטל, 24.12.26): ריק בינתיים, לאותו קהל כמו המיפוי (מטה ומפקחים) */
    var tq = tqOf(secs.tehuda), t2 = tq2Of(secs.tehuda);
    if (t2) cell('tehuda', 'תהודה בית ספרית', '<span class="tq-sq"><b>' + t2.s + '</b></span>', TQ2_G[tq2Band(t2.s)][2] + (tq2Pk(t2, sc.pk) === null ? '' : ' · עם הפיקוח ' + tq2Pk(t2, sc.pk)) + '<span class="avgline">' + tqAvg(t2.s, 'ממוצע ארצי', t2.n[0]) + tqAvg(t2.s, 'ממוצע הדומים', t2.d[0]) + '</span>');
    else if (tq) cell('tehuda', 'תהודה בית ספרית', tx('אין ציון'), 'חסרים נתונים');
    else if (secs.hatmada) out.d.push('<div class="kn"><span class="t">תהודה בית ספרית</span></div>');
    /* גיוס לצה"ל (מיטל, 30.12.26): ממוצע הבנים ב-3 השנים האחרונות שיש בהן נתון. מגיע מ-hatmada, ולכן רק למטה ולמפקחים */
    if (secs.hatmada) {
      var gs = giusOf(secs.hatmada), ga = giusAvg(gs), gg = gs && giusYears(gs.g)[0];
      cell('hatmada/gius', 'גיוס לצה"ל', ga ? '<span class="n">' + ga.v + '%</span>' : tx('אין נתון'), ga ? 'בנים · ' + ga.t + (gg ? '<span class="avgline">בנות · ' + gg + ': ' + Math.round(gs.g[gg][0]) + '%</span>' : '') : '');
    }
    /* חלוקה לקבוצות (מיטל, 29.12.26) */
    return '<div class="dgs' + (out.e.length ? ' has-e' : '') + '">' + [['a', 'תלמידים והתמדה'], ['b', 'מגמות, חניכות וגמר'], ['c', 'אקלים'], ['d', 'התנהלות בית הספר'], ['e', 'בוגרים']].map(function (g) {
      return out[g[0]].length ? '<section class="dg dg-' + g[0] + '" style="--n:' + out[g[0]].length + '"><h3>' + g[1] + '</h3><div class="knums dash">' + out[g[0]].join('') + '</div></section>' : '';
    }).join('') + '</div>';
  }
  /* גיוס לצה"ל: hatmada, sub=gius. b = בנים, g = בנות, שנה → [גיוס, לחימה, קצונה, משמעותי] באחוזים. נבנה ב-noar-gius/seed-gius.py */
  function giusOf(s) { var r = ((s && s.rows) || []).filter(function (x) { return x.sub === 'gius' && x.data; })[0]; return r ? r.data : null; }
  function giusYears(o) { return Object.keys(o || {}).sort().reverse(); }
  function giusAvg(d) {
    var ys = d ? giusYears(d.b).slice(0, 3) : [];
    if (!ys.length) return null;
    var a = ys[ys.length - 1], z = ys[0], v = Math.round(ys.reduce(function (x, y) { return x + d.b[y][0]; }, 0) / ys.length);
    return { v: v, t: ys.length === 1 ? a : 'ממוצע ' + (z - a === ys.length - 1 ? a + '–' + z : ys.slice().reverse().join(', ')) };
  }
  function renderGius(s) {
    var d = giusOf(s), av = giusAvg(d);
    if (!d) return stateBox('info', 'אין נתון', 'בית הספר לא מופיע בנתוני הגיוס שפורסמו.');
    var tbl = function (t, o) {
      var ys = giusYears(o);
      return '<h2 class="section-title">' + t + '</h2>' + (ys.length ? '<div class="tscroll"><table class="mt fit"><thead><tr><th>שנה</th><th>גיוס</th><th>לחימה</th><th>קצונה</th><th>שירות משמעותי</th></tr></thead><tbody>' + ys.map(function (y) {
        return '<tr><th class="n">' + y + '</th>' + o[y].map(function (v, i) { return '<td class="n">' + (i ? '' : '<b>') + Math.round(v) + '%' + (i ? '' : '</b>') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' : '<p class="small muted">אין נתון</p>');
    };
    return (av ? '<div class="nums"><div class="numc"><div class="t">גיוס בנים · ' + av.t + '</div><div class="v n">' + av.v + '%</div></div></div>' : '') + tbl('בנים', d.b) + tbl('בנות', d.g) +
      '<p class="small muted">הנתונים נמדדים שלוש שנים אחרי סיום התיכון: 2024 = ילידי 2003. לחימה היא אחוז מתוך המתגייסים. קצונה נמדדת לפי שנת השחרור, ו-0 יכול להיות גם נתון חסר. ההגדרה של "שירות משמעותי" לא מופיעה במקור. בבתי ספר קטנים כמה תלמידים משנים את האחוז.</p>' +
      '<div class="src">מקור: נתוני צה"ל שנמסרו לפי חוק חופש המידע, כפי שפורסמו באתר "נתוני גיוס ושירות לפי בתי ספר"</div>';
  }
  /* ממוצע אקלים ב-3 השנים האחרונות שיש בהן נתון. פדגוגי = "פדגוגיה" (מורים) + "חוויית הלמידה" (תלמידים), כמו בדוח הפדגוגיה של האקלים.
     רגשי-חברתי = כל שאר הממדים של מורים ותלמידים, בלי תנאים פיזיים ובלי אקלים פנימייה */
  /* אחוז הזכאות של כלל בתי הספר לפי שנה: [לומדים, זכאים] — סכום כל בתי הספר בדוחות המשרד (סיכום מבחני גמר; תשפ"ו מדוח R568, 10.12.26) */
  var GMAR_ALL = { 5782: [2764, 1877], 5783: [2658, 1689], 5784: [2797, 1983], 5785: [2918, 2097], 5786: [2507, 1532] };   /* בלי שורות שלא היו בהן נבחנים (24.12.26) */
  /* אותו חישוב לבתי ספר דומים = אותו מגזר (מיטל, 24.12.26): מגזר → שנה → [לומדים, זכאים]. נוצר ב-רויטל/noar-gas/build/gmar-sec.py */
  var GMAR_SEC = {"חרדי":{"5782":[212,104],"5783":[253,105],"5784":[268,134],"5785":[333,175],"5786":[298,152]},"כללי":{"5782":[997,701],"5783":[1047,684],"5784":[1151,775],"5785":[1192,908],"5786":[965,644]},"ערבי":{"5782":[1555,1072],"5783":[1358,900],"5784":[1378,1074],"5785":[1393,1014],"5786":[1244,736]}};
  function gmarSim(sector, y) { var a = GMAR_SEC[sector] && GMAR_SEC[sector][y]; return a && a[0] ? Math.round(100 * a[1] / a[0]) : null; }
  function gmarCls(v, sim) { return !isNum(v) || !isNum(sim) ? '' : Math.round(v) >= sim ? 'mk-good' : 'mk-bad'; }
  /* חץ השוואה: ירוק למעלה = בית הספר מעל ההשוואה (או שווה), אדום למטה = מתחת */
  function cmpMark(v, c) {
    if (!isNum(v) || !isNum(c)) return '';
    var up = v >= c;
    return '<svg class="cmp ' + (up ? 'up' : 'down') + '" viewBox="0 0 24 24" aria-label="' + (up ? 'מעל ההשוואה' : 'מתחת להשוואה') + '"><path d="' + (up ? 'M12 5l7 9h-14z' : 'M12 19l7-9h-14z') + '"/></svg>';
  }
  /* תחילת שנת הלימודים (ספטמבר) כ-yyyy-MM */
  function schoolYearStart() { var t = new Date(), y = t.getMonth() >= 8 ? t.getFullYear() : t.getFullYear() - 1; return y + '-09'; }
  function aklimAvg(s) {
    var rows = ((s && s.rows) || []).filter(function (r) { return (r.sub === 'morim' || r.sub === 'talmidim') && r.data; });
    var ys = rows.map(function (r) { return String(r.year); }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort().slice(-3);
    var ped = [], emo = [], pS = [], pC = [], eS = [], eC = [];
    rows.forEach(function (r) {
      if (ys.indexOf(String(r.year)) < 0) return;
      var d = r.data.units ? r.data.units[Object.keys(r.data.units)[0]] : r.data;
      Object.keys((d && d.dims) || {}).forEach(function (k) {
        var v = d.dims[k] && d.dims[k].v;
        if (!isNum(v) || /תנאים פיזיים|פנימייה/.test(k)) return;
        var isP = /^פדגוגיה|חוויית הלמידה/.test(k), c = d.dims[k].cmp;
        (isP ? ped : emo).push(v);
        /* השוואה לדומים: רק ממדים שיש להם ציון השוואה, ובית הספר מול ההשוואה על אותם ממדים בדיוק */
        if (isNum(c)) { (isP ? pS : eS).push(v); (isP ? pC : eC).push(c); }
      });
    });
    var avg = function (a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; };
    return { ped: avg(ped), emo: avg(emo), pedS: avg(pS), pedC: avg(pC), emoS: avg(eS), emoC: avg(eC), yrs: ys.length ? hy(ys[0]) + (ys.length > 1 ? '–' + hy(ys[ys.length - 1]) : '') + ' · מורים ותלמידים' : '' };
  }
  /* נשירה: אחוז עם ספרה אחת אחרי הנקודה (ההבדלים בתשפ"ז קטנים). הצבע הפוך מהמדדים האחרים: ירוק = פחות נשירה מהממוצע */
  function pct1(v) { return isNum(v) ? (Math.round(v * 1000) / 10).toFixed(1) + '%' : ''; }
  function neshiraRows(s) { return ((s && s.rows) || []).filter(function (r) { return r.sub === 'neshira' && r.data && isNum(r.data.rate); }).sort(function (a, b) { return a.year - b.year; }); }
  function neshiraCmp(d) {
    return [['רשת ' + esc(d.net), d.netAvg], ['דומים', d.simAvg]].map(function (x) {
      if (!isNum(x[1])) return { name: x[0], t: '—', c: '' };
      var a = Math.round(d.rate * 1000), b = Math.round(x[1] * 1000);
      return { name: x[0], t: pct1(x[1]), c: a < b ? 'mk-good' : a > b ? 'mk-bad' : '' };
    });
  }
  /* הצבע על בית הספר ולא על הממוצעים (מיטל, 24.12.26): אדום = יותר נשירה מבתי ספר דומים, ירוק = פחות. בלי דומים, מול הרשת */
  function neshiraCls(d) { var c = neshiraCmp(d); return (c[1].t !== '—' ? c[1] : c[0]).c; }
  function neshiraTable(s) {
    var rows = neshiraRows(s);
    if (!rows.length) return '';
    var d0 = rows[0].data, cmps = rows.map(function (r) { return neshiraCmp(r.data); });
    var line = function (t, get) { return '<tr><th>' + t + '</th>' + rows.map(function (r, i) { return get(r.data, i); }).join('') + '</tr>'; };
    var num = function (v) { return '<td class="n">' + v + '</td>'; }, cmp = function (k) { return function (d, i) { return num(cmps[i][k].t); }; };
    /* השנים בעמודות, כדי שההשוואות ייראו גם בטלפון בלי גלילה לרוחב */
    return '<h2 class="section-title">נשירה</h2><div class="tscroll"><table class="mt fit"><thead><tr><th></th>' +
      rows.map(function (r) { return '<th>' + hy(r.year) + '<br>' + (r.data.upto === 'nov' ? 'עד נובמבר' : 'שנה מלאה') + edn(r.data) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      line('לומדים', function (d) { return num(fmtN(d.n)); }) + line('נושרים', function (d) { return num(fmtN(d.left)); }) +
      line('אחוז נשירה', function (d) { return '<td class="n ' + neshiraCls(d) + '"><b>' + pct1(d.rate) + '</b></td>'; }) +
      line('ממוצע רשת ' + esc(d0.net), cmp(0)) + line('בתי ספר דומים', cmp(1)) + '</tbody></table></div>' +
      '<p class="small muted">הצבע של בית הספר: אדום = יותר נשירה מבתי ספר דומים, ירוק = פחות. תשפ"ז היא תקופה חלקית, ולכן לא משווים אותה לתשפ"ו. הלומדים בתשפ"ז: נוכחות נובמבר ועוד מי שעזבו, בלי קורסים.' +
      (isNum(d0.netAvg) ? '' : ' אין ממוצע רשת, כי זה בית הספר היחיד ברשת.') + '</p>';
  }
  function gapOf(s) { var r = ((s && s.rows) || []).filter(function (x) { return x.data; }).sort(function (a, b) { return b.year - a.year; })[0]; return r ? r.data : null; }
  function renderTichnunGap(s) {
    var d = gapOf(s) || {};
    return '<div class="nums">' +
      '<div class="numc"><div class="t">אושרו לתשפ"ז</div><div class="v n">' + (isNum(d.plan) ? fmtN(d.plan) : '—') + '</div>' + edn(d, ['plan']) + '</div>' +
      '<div class="numc"><div class="t">נוכחות בנובמבר</div><div class="v n">' + (isNum(d.nov) ? fmtN(d.nov) : '—') + '</div>' + edn(d, ['nov']) + '</div>' +
      '<div class="numc"><div class="t">הפער</div><div class="v n ltr">' + (isNum(d.gap) ? (d.gap > 0 ? '+' : '') + fmtN(d.gap) : '—') + '</div>' + edn(d, ['gap']) + '</div></div>' +
      '<p class="small muted">התכנון שאושר לתשפ"ז (בלי קורסים) מול הנוכחות לתשלום בנובמבר 2026 (בלי קורסים). מינוס = פחות תלמידים ממה שאושר.</p>';
  }
  /* תגיות המדדים של בית ספר אדום או כתום. מגיע מהשרת רק למטה ולמפקחים */
  /* מיטל 15.12.26: בלי מינוס לפני האחוזים (ירידה/עלייה במילים), והיעד שהושג מוצג בירוק ליד היעד שלא הושג */
  /* במילים, "עלייה 8%" או "ירידה 3%", בלי מינוס (מיטל, 24.12.26) */
  function growthText(g) { return isNum(g) ? '<span class="n">' + gWords(g) + '</span>' : ''; }
  /* אדום = לא עמד בשני היעדים. לא עמד ביעד אחד = כתום, ולא ברשימת האדומים (מיטל, 24.12.26) */
  function splitRed(home) {
    setLevels(home);
    var n = 0, o = 0;
    (home.schools || []).forEach(function (s) {
      if (s.red && s.red.fails.length < 2) { s.orange = s.red; delete s.red; }
      if (s.red) n++; else if (s.orange) o++;
    });
    if (home.summary) { home.summary.red = n; home.summary.orange = o; }
    return home;
  }
  /* מחזור אחד בלבד: מציגים את השיעור שלו עם כוכבית, לא קו ולא ממוצע עם 0 (מיטל, 24.12.26) */
  var ONE_NOTE = '* לפי מחזור אחד בלבד';
  function redTags(red, semel, net) {
    if (!red) return '';
    var bad = red.fails.length > 1 ? 'red' : 'amber', t = [], gBad = red.fails.indexOf('growth') > -1, qBad = red.fails.indexOf('ratio') > -1;
    if (isNum(red.growth)) t.push('<span class="tag ' + (gBad ? bad : 'green') + '">צמיחה: ' + growthText(red.growth) + ' · יעד: ירידה של עד 15%</span>');
    if (isNum(red.ratio)) t.push('<span class="tag ' + (qBad ? bad : 'green') + '">התמדה <span class="n">' + fmtPct(red.ratio) + '</span>' + (red.one ? '*' : '') + ' · יעד: 50%</span>');
    /* מול הממוצע (מיטל, 17.12.26): ארצי, רשת, מגזר. בלי צבע על הממוצעים; הצבע בתגית של בית הספר (24.12.26) */
    if (semel) {
      var who = avgWho(semel, net), line = function (label, val, get, words) {
        if (!isNum(val)) return '';
        return '<span class="avgline"><b>' + label + ' מול הממוצע:</b> ' + [['ארצי', 'nat'], ['רשת', 'net:' + who[0]], ['מגזר', 'sec:' + who[1]]].map(function (k) {
          var x = avgCmp(val, get(k[1]), words); return x.t === '—' ? '' : '<span>' + k[0] + ' ' + x.t + '</span>';
        }).filter(Boolean).join(' · ') + '</span>';
      };
      t.push(line('צמיחה', red.growth, gAvg, true) + line('התמדה', red.ratio, function (k) { return pAvg(k, red.one ? 1 : null); }));
      if (red.one) t.push('<span class="avgline">' + ONE_NOTE + '</span>');
    }
    return t.join('');
  }
  function homeSchool(semel) { return (S.home && S.home.schools || []).filter(function (x) { return x.semel === semel; })[0] || null; }
  /* REVIEW-2 #21: החודש האחרון שדווח (דווח / דווח חלקית), לא החודש הנוכחי שעוד פתוח */
  /* מיטל, 24.12.26: בחניכות מציגים רק חודשים שהסתיימו. החודש הנוכחי עוד בדיווח ומראה 0%, והוא יופיע אחרי שייגמר */
  function chanPastMonth(m) { return m < ymd(new Date()).slice(0, 7); }
  /* תשובת השרת לבית ספר, לפני כל תצוגה: בלי החודש הנוכחי בחניכות (גם בשורה השטוחה, שהשרת בונה מהחודש האחרון), ובלי מיפוי בית ספרי (ירד, מיטל 24.12.26) */
  function cleanSchool(r) {
    var S2 = r.sections || {}, c = (msIndex(S2.maarachot).chanichut || {}).data, f = S2.chanichut, fr = f && f.rows && f.rows[0], fd = fr && fr.data;
    delete S2.mipui;
    Object.keys(r.sections || {}).forEach(function (k) { (r.sections[k].rows || []).forEach(function (x) { if (x.ed && x.data) x.data._ed = x.ed; }); });
    /* נוכחות כללית בחניכות מתחילת השנה (מיטל, 24.12.26): כל הנוכחויות חלקי כל הסימונים, רק בחודשים שהסתיימו ודווחו */
    if (c && c.months && f) {
      var at = { p: 0, t: 0, to: '' };
      Object.keys(c.months).sort().forEach(function (m) { var q = c.months[m]; if (q && !q.ext && chanPastMonth(m) && (q.state === 'done' || q.state === 'partial') && m >= schoolYearStart() && isNum(q.attP) && q.attT > 0) { at.p += q.attP; at.t += q.attT; at.to = m; } });
      if (at.t) f.att = at;
    }
    /* גמר (מיטל, 24.12.26): בלי נתון = קו ולא 0, כדי שלא ייכנס לממוצע. אין נתון = לא היו נבחנים. 0 זכאים כשהיו נבחנים הוא נתון אמיתי ונשאר */
    var zr = ((S2.rasmi && S2.rasmi.rows) || []).filter(function (x) { return x.sub === 'zakaut' && x.data; });
    zr.forEach(function (x) { if (!x.data.zakaim && !x.data.nivchanim) { x.data = Object.assign({}, x.data, { zakaim: null, pct: null, nivchanim: null }); } });
    if (r.menu) r.menu = r.menu.filter(function (m) { return m.id !== 'mipui'; });
    if (c && c.months) Object.keys(c.months).forEach(function (m) { if (!chanPastMonth(m)) delete c.months[m]; });
    /* מורים שטרם נכנסו למנור = חוסר (מיטל, 24.12.26). נגזר כאן מנתוני מנור, לא נשמר בגיליון החוסרים */
    var md = (msIndex(S2.maarachot).menor || {}).data, ch = S2.chosarim, left = md && isNum(md.teachers) ? md.teachers - (md.registered || 0) : 0;
    if (ch && left > 0 && (ch.state === 'ok' || ch.state === 'empty')) {
      ch.rows = (ch.rows || []).concat({ sub: 'tofes:menor', data: { status: 'פתוח', text: 'מנור: ' + (left === 1 ? 'מורה אחד.ת טרם נכנס.ה' : left + ' מורים טרם נכנסו') + ' (נכנסו ' + (md.registered || 0) + ' מתוך ' + md.teachers + ')' } });
      ch.state = 'ok';
    }
    /* מקצועות ליבה בלי אף מורה פעיל במנור (מיטל, 24.12.26). לבדיקה: ייתכן שהמורה לא נרשמ.ה או שהמקצוע לא נלמד השנה */
    if (ch && md && (md.noTeach || []).length && (ch.state === 'ok' || ch.state === 'empty')) {
      ch.rows = (ch.rows || []).concat({ sub: 'tofes:morim', data: { status: 'פתוח', text: 'מורים, לבדיקה: אין במנור מורה פעיל.ה ל' + md.noTeach.map(function (x) { return x[0] + (x[1] === 'leave' ? ' (המורה בחופשה)' : ''); }).join(', ל') } });
      ch.state = 'ok';
    }
    /* בעלי תפקידים = חוסר אחד, עם שמות התפקידים, או "טרם הוגשה" (מיטל, 24.12.26). אם השרת עוד לא פתח את החוסר, נגזר כאן */
    if (ch && (ch.state === 'ok' || ch.state === 'empty')) {
      var nx = msIndex(S2.maarachot).nispach || {}, np = nx.on ? nx.data : null, nm = np && np.sent ? nispMiss(r.school || {}, np) : [];
      var nt = np && !np.sent ? 'רשימת בעלי התפקידים טרם הוגשה' : nm.length ? 'בעלי תפקידים שחסרים: ' + nm.join(', ') : '', nOpen = false;
      (ch.rows || []).forEach(function (x) { if (x.sub === 'tofes:nispach' && x.data && !x.data.closedAt) { nOpen = true; if (!edHas(x.data, ['text'])) x.data.text = nt || String(x.data.text || '').replace('נספח בעלי התפקידים', 'בעלי תפקידים'); } });
      if (nt && !nOpen) { ch.rows = (ch.rows || []).concat({ sub: 'tofes:nispach', data: { status: 'פתוח', text: nt } }); ch.state = 'ok'; }
    }
    if (ch && (ch.state === 'ok' || ch.state === 'empty')) hishtalGaps((msIndex(S2.maarachot).hishtal || {}).data).forEach(function (g, i) {
      if (g) { ch.rows = (ch.rows || []).concat({ sub: 'tofes:hishtal-' + HISHTAL[i][0], data: { status: 'פתוח', text: g } }); ch.state = 'ok'; }
    });
    edLoose(ch, r.canEdit);
    chanZero(c, f, r.school);
    if (f && f.zero) return r;
    var fm = fd && isNum(fd.month) ? String(fd.month).replace(/^(\d{4})(\d{2})$/, '$1-$2') : '';
    if (!fm || chanPastMonth(fm)) return r;
    var mo = (c && c.months) || {}, last = Object.keys(mo).sort().filter(function (m) { return mo[m] && !mo[m].ext && (mo[m].state === 'done' || mo[m].state === 'partial'); }).pop();
    if (!last) { f.rows = []; f.state = 'empty'; return r; }
    var x = mo[last], n = {};
    Object.keys(fd).forEach(function (k) { if (['month', 'learners', 'employedOut', 'employedIn', 'attPct'].indexOf(k) < 0) n[k] = fd[k]; });
    n.month = Number(last.replace('-', ''));
    var keep = function (k) { if (edHas(fd, [k])) { n[k] = fd[k]; return true; } return false; };
    if (!keep('learners') && isNum(x.n)) n.learners = x.n;
    if (!keep('employedOut') && isNum(x.out)) n.employedOut = x.out;
    if (!keep('employedIn') && isNum(x['in'])) n.employedIn = x['in'];
    if (!keep('attPct') && isNum(x.attT) && x.attT > 0 && isNum(x.attP)) n.attPct = Math.round(100 * x.attP / x.attT);
    fr.data = n;
    return r;
  }
  /* בלי דיווח שעות = 0% (מיטל, 30.12.26): חודש שהסתיים, מאוקטובר 2026, שמועד הדיווח שלו (ה-15 בחודש הבא) עבר ובית הספר לא דיווח, מסומן zero.
     חל גם על בית ספר שהחניכות עוד לא הופעלה בו, כל עוד יש בו לומדים. השורה השטוחה מתעדכנת בהתאם, אלא אם מפקח.ת ערכ.ה אותה */
  function chanZero(c, f, sc) {
    if (!c || !c.months || (sc && sc.noChanichut)) return;
    var rep = function (q) { return q.state === 'done' || q.state === 'partial'; }, last = '';
    Object.keys(c.months).sort().forEach(function (m) {
      var q = c.months[m];
      if (!q || m < '2026-10' || !chanPastMonth(m)) return;
      if (rep(q)) { last = ''; return; }
      if (!isNum(q.n) || !q.n || (q.out || 0) + (q['in'] || 0) > 0) return;
      var y = +m.slice(0, 4), mo = +m.slice(5, 7) + 1;
      if (mo > 12) { mo = 1; y++; }
      if (ymd(new Date()) <= y + '-' + (mo < 10 ? '0' : '') + mo + '-' + CHAN_DUE_DAY) return;
      q.zero = true; q.out = 0; q['in'] = 0; last = m;
    });
    if (!last || !f) return;
    var row = f.rows && f.rows[0], old = (row && row.data) || {};
    if (old._ed && old._ed.length) return;
    var n = {};
    ['hoursSum', 'hoursOk', 'hoursN'].forEach(function (k) { if (isNum(old[k])) n[k] = old[k]; });
    n.month = Number(last.replace('-', '')); n.learners = c.months[last].n; n.employedOut = 0; n.employedIn = 0;
    f.rows = [Object.assign({ year: '', sub: '' }, row || {}, { data: n })]; f.state = 'ok'; f.zero = true;
  }
  function chanLast(d) {
    var mo = (d && d.months) || {}, ms = Object.keys(mo).sort().filter(function (m) { return mo[m] && (mo[m].state === 'done' || mo[m].state === 'partial' || mo[m].zero); });
    return ms.length ? mo[ms[ms.length - 1]] : null;
  }
  function chanLastMonth(d) { var x = chanLast(d); return Object.keys(d.months).filter(function (m) { return d.months[m] === x; })[0]; }
  /* REVIEW-2 ד (סבב 3): "טרם דווח" רק כשזה באמת חוסר, לפי אותו כלל כמו בשרת (gapsOf_ ב-noar-gas\Feed.js):
     עד ה-15 בחודש הבא = "פתוח לדיווח". אחרי זה "טרם דווח" רק כשהחודש נספר אחרי ה-15 והספירה טרייה (3 ימים) או שהחודש נעול סופית.
     ספירה ישנה, לפני המועד או בלי מועד = "לא ידוע" */
  var CHAN_DUE_DAY = 15, CHAN_FRESH_DAYS = 3;
  function ymd(t) { return t.getFullYear() + '-' + (t.getMonth() < 9 ? '0' : '') + (t.getMonth() + 1) + '-' + (t.getDate() < 10 ? '0' : '') + t.getDate(); }
  function chanSilentText(m, r) {
    var y = +m.slice(0, 4), mo = +m.slice(5, 7) + 1;
    if (mo > 12) { mo = 1; y++; }
    var due = y + '-' + (mo < 10 ? '0' : '') + mo + '-' + CHAN_DUE_DAY, now = new Date(), today = ymd(now);
    if (today <= due) return 'פתוח לדיווח';
    var at = typeof r.at === 'string' ? r.at.slice(0, 10) : '';
    var fresh = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - CHAN_FRESH_DAYS));
    return at && at > due && (r.lock === 'all' || at >= fresh) ? 'טרם דווח' : 'לא ידוע';
  }

  function schoolHead(sc, secs) {
    var fl = [];
    if (sc.isNew) fl.push('<span class="tag violet">' + NEW_TEXT + '</span>');
    if (sc.noChanichut) fl.push('<span class="tag grey">לא בחניכות</span>');
    var hs = homeSchool(sc.semel);
    if (hs) { if (hs.grp) fl.push(grpTags(hs)); if (levelOf(hs)) fl.push(redTags(levelOf(hs), sc.semel, sc.network)); realFlags(hs).forEach(function (f) { fl.push('<span class="tag amber">' + esc(f.text) + '</span>'); }); }
    return '<div class="card school-head"><h1>' + esc(sc.name) + '</h1><div class="facts">' +
      '<span><b>סמל</b><span class="n">' + esc(sc.semel) + '</span></span>' +
      (sc.network ? '<span><b>רשת</b>' + esc(sc.network) + '</span>' : '') +
      (sc.district ? '<span><b>מחוז</b>' + esc(sc.district) + '</span>' : '') +
      (sc.sector ? '<span><b>מגזר</b>' + esc(sc.sector) + '</span>' : '') +
      '<span><b>מפקח/ת</b>' + (sc.sups && sc.sups.length ? esc(sc.sups.join(', ')) : empty()) + '</span>' +
      '</div>' + (fl.length ? '<div class="tags">' + fl.join('') + '</div>' : '') + dashRow(sc, secs) +
      '<div class="btns head-btns"><a class="btn ghost" href="#/s/' + esc(sc.semel) + '/sikum">' + ic('doc') + 'סיכום בית הספר</a></div></div>';
  }
  function backLink(href, text) { return '<a class="back" href="' + href + '">' + ic('back') + esc(text) + '</a>'; }

  function schoolView(semel) {
    return loadSchool(semel).then(function (r) {
      var sc = r.school;
      sideMenu({ semel: semel, school: sc, menu: r.menu });
      ED.key = '';
      var h = singleSchool() ? '' : backLink('#/', 'חזרה לכל בתי הספר');
      h += schoolHead(sc, r.sections);
      GROUPS.forEach(function (g) {
        var items = r.menu.filter(function (m) { return g[2].indexOf(m.id) > -1; });
        if (!items.length) return;
        h += '<h2 class="section-title">' + esc(g[1]) + '</h2><div class="tiles">' + items.map(function (m) {
          var s = r.sections[m.id] || {}, line = tileLine(m.id, s, sc, r.sections), dim = !(m.id === 'gmar' && r.sections.rasmi) && (s.state === 'soon' || s.state === 'empty' || s.state === 'new');
          return '<a class="tile' + (dim ? ' dim' : '') + '" href="#/s/' + esc(semel) + '/' + esc(m.id) + '" data-sec="' + esc(m.id) + '"><span class="ic">' + ic(SEC_IC[m.id]) + '</span><b>' + esc(m.title) + '</b><span class="st">' + line + (edAny(s) || (m.id === 'zehut' && (sc.megamotEd || []).length) ? ' <span class="edn">נערך</span>' : '') + '</span></a>';
        }).join('') + (PLAN && g[0] === 'sup' ? PLAN.tile(semel) : '') + '</div>';
      });
      if (singleSchool()) h += systemsBlock(S.home && S.home.systems);
      APP.innerHTML = h;
      if (MILUY) MILUY.fill();
      window.scrollTo(0, 0);
    });
  }
  function stateLine(sec, s, sc) {
    if (s.state === 'soon') return 'בקרוב';
    if (s.state === 'new') return NEW_TEXT;
    if (s.state === 'empty') return (sec === 'chanichut' || sec === 'rasmi') && sc.noChanichut ? 'לא בחניכות' : sec === 'tuvaPearim' ? 'רק לבתי ספר שלא עמדו ביעד' : 'טרם מולא';
    return '';
  }
  function tileLine(sec, s, sc, secs) {
    if (sec === 'tehuda' && tqOf(s)) { var t2 = tq2Of(s); return t2 ? 'ציון ' + t2.s + ' · ' + TQ2_G[tq2Band(t2.s)][2] : 'אין ציון, חסרים נתונים'; }
    if (sec === 'gmar' && secs && secs.rasmi) {
      var gz = rasmiBy(secs.rasmi).zakaut, gy = Object.keys(gz).filter(function (y) { return isNum(gz[y].data.pct); }).sort().pop();
      return gy ? 'זכאות ' + hy(gy) + ': ' + Math.round(gz[gy].data.pct) + '%' : '—';
    }
    var st = stateLine(sec, s, sc);
    if (st) return esc(st);
    var rows = s.rows || [];
    if (sec === 'zehut') { var d = rows[0] && rows[0].data || {}; return d.principal ? 'מנהל/ת: ' + esc(d.principal) : 'פרטי בית הספר ומגמות'; }
    if (sec === 'talmidim') { var t = rows[0]; return t && t.data ? hy(t.year) + ': ' + fmtN(t.data.n) + ' תלמידים' : ''; }
    if (sec === 'aklim') {
      var auds = {};
      rows.forEach(function (r) { auds[r.sub] = 1; });
      return Object.keys(auds).map(function (a) { return AUD[a] || esc(a); }).join(' · ');
    }
    if (sec === 'hatmada') { var p = rows.filter(function (r) { return r.sub === 'persist'; })[0]; return p && p.data ? 'התמדה ' + hy(p.year) + ': ' + fmtPct(p.data.rate) : 'מדדי התמדה'; }
    if (sec === 'sal') { var sl = rows[0] && rows[0].data || {}; return sl.status ? esc(sl.status) : ''; }
    if (sec === 'yeadim') return rows.length + ' יעדים';
    if (sec === 'tuvaPearim') return 'החסם המרכזי והפעולות למעקב';
    if (sec === 'sadnaot') { var sq = sdCount(sdList(s, sc)); var sdn = megDown(megamotData(secs && secs.maarachot)).length; return [sq.n + ' מגמות', sdn ? sdn + ' בירידה' : '', sq.ws ? sdGap(sq.ws) + ' בסדנה' : '', sq.t ? sdShort(sq.t) + ' במורים' : '', !sq.ws && !sq.t && !sdn ? 'לא דווח על פערים' : '', sq.no ? 'טרם מולא: ' + sq.no : ''].filter(Boolean).join(' · '); }
    if (sec === 'tichnunGap') { var gd = gapOf(s); return gd && isNum(gd.gap) ? 'נובמבר מול תשפ"ז: ' + (gd.gap > 0 ? '+' : '') + fmtN(gd.gap) : 'אין נתון'; }
    if (sec === 'bikurim') return s.link ? 'קישור לתובה' : 'בקרוב';
    if (sec === 'rasmi') {
      var rb = rasmiBy(s), cy = Object.keys(rb.chanichut).sort().pop(), zy = Object.keys(rb.zakaut).sort().pop(), rp = [];
      if (cy && isNum(rb.chanichut[cy].data.pct)) rp.push('חניכות ' + hy(cy) + ': ' + Math.round(rb.chanichut[cy].data.pct) + '% מועסקים');
      if (zy && isNum(rb.zakaut[zy].data.pct)) rp.push('זכאות לגמר ' + hy(zy) + ': ' + Math.round(rb.zakaut[zy].data.pct) + '%');
      return rp.length ? rp.join(' · ') : 'חניכות וגמר לאורך השנים';
    }
    if (sec === 'chanichut') { var cd = rows[0] && rows[0].data || {}; return isNum(cd.learners) ? fmtN(cd.learners) + ' לומדים' : 'מספרים בלבד'; }
    if (sec === 'maarachot') { var X = msIndex(s), on = MS_ORDER.filter(function (x) { return X[x[0]] && X[x[0]].on; }).length; return on ? on + ' מערכות מחוברות' : 'בקרוב'; }
    if (sec === 'chosarim') { var op = rows.filter(function (r) { var d = r.data || {}; return !d.closedAt && d.status !== 'סגור'; }).length; return op ? '<span style="color:var(--bad)">' + op + ' פתוחים</span>' : 'אין חוסרים פתוחים במערכות המחוברות'; }
    return rows.length ? rows.length + ' רשומות' : '';
  }

  /* ===== דף מקטע ===== */
  var MS = { sys: '' };
  function sectionView(semel, sec, sub, keepY) {
    if (sec === 'maarachot' && sub && MS_ORDER.some(function (x) { return x[0] === sub; })) MS.sys = sub;
    return loadSchool(semel, sec).then(function (r) {
      var sc = r.school, m = r.menu.filter(function (x) { return x.id === sec; })[0];
      if (!m || !r.sections[sec]) throw { error: 'forbidden' };
      sideMenu({ semel: semel, school: sc, menu: r.menu, sec: sec });
      S.cur = semel;
      var s = r.sections[sec], key = semel + '/' + sec, y = window.pageYOffset;
      if (sec === 'hatmada' && sub === 'gius') {
        APP.innerHTML = backLink('#/s/' + esc(semel), 'חזרה לתיק ' + sc.name) + '<div class="page-head"><h1>גיוס לצה"ל</h1><div class="meta">' + esc(sc.name) + ' · <span class="n">' + esc(sc.semel) + '</span></div></div><div id="secBody">' + renderGius(s) + '</div>';
        window.scrollTo(0, 0);
        return;
      }
      if (ED.key && ED.key !== key) ED.key = '';
      if (sec === 'maarachot') msPick(msIndex(s));
      var can = r.canEdit && (sec === 'maarachot' || edGroups(sec, r).length || edRemoved(sec, r).length), on = can && ED.key === key;
      var h = backLink('#/s/' + esc(semel), 'חזרה לתיק ' + sc.name);
      h += '<div class="page-head"><h1>' + esc(m.title) + '</h1><div class="meta">' + esc(sc.name) + ' · <span class="n">' + esc(sc.semel) + '</span></div></div>';
      if (can) h += '<div class="btns ed-bar"><button type="button" class="btn' + (on ? '' : ' ghost') + '" id="edBtn" aria-pressed="' + on + '">' + ic(on ? 'back' : 'edit') + '<span>' + (on ? 'סיום העריכה' : 'עריכת הנתונים') + '</span></button></div>';
      if (on) {
        APP.innerHTML = h + '<div id="secBody" class="ed"></div>';
        edBar(semel, sec, sub); edUI(semel, sec, sub, r);
        window.scrollTo(0, keepY ? y : 0);
        return;
      }
      if (sec === 'aklim' && MILUY && MILUY.sees()) h += '<div class="knums ml-sec">' + MILUY.tile(semel) + '</div>';
      h += '<div id="secBody">' + sectionBody(sec, s, sc, r.sections) + '</div>' + (sec === 'maarachot' ? '' : edLog(sec, r));
      /* נתוני המשרד: שלושה מקורות, שורת מקור מתחת לכל טבלה (renderRasmi) */
      if (s.state === 'ok' && sec !== 'maarachot' && sec !== 'rasmi' && sec !== 'sadnaot' && (s.src || s.srcDate)) h += '<div class="src">מקור: ' + esc(s.src || '') + (s.srcDate ? ' · ' + fmtDate(s.srcDate) : '') + '</div>';
      APP.innerHTML = h;
      if (can) edBar(semel, sec, sub);
      bindSection(sec, s, sc);
      if (MILUY) MILUY.fill();
      window.scrollTo(0, 0);
    });
  }
  function stateBox(icon, title, text) { return '<div class="state">' + ic(icon) + '<div><b>' + esc(title) + '</b>' + (text ? '<div class="small">' + esc(text) + '</div>' : '') + '</div></div>'; }
  function sectionBody(sec, s, sc, secs) {
    if (sec === 'zehut') return renderZehut(s, sc);
    if (sec === 'rasmi' && s.state !== 'soon') return renderRasmi(s, sc, secs && secs.chanichut, true);
    if (sec === 'talmidim') return renderTalmidim(s, sc) + shchavotTable(secs && secs.tichnunGap) + megamotTable(secs && secs.maarachot);
    if (sec === 'gmar' && secs && secs.rasmi) return gmarBlock(secs.rasmi, sc, secs.chanichut) + (s.state === 'ok' ? renderGmar(s) : '');
    if (sec === 'chanichut' && !sc.noChanichut && secs && secs.rasmi) return chanSchool(sc, secs);
    if (sec === 'bikurim') return renderBikurim(s);
    if (sec === 'maarachot') return '<div id="msBox"></div>';
    if (sec === 'tehuda' && s.state === 'ok') return '<div id="tqBox"></div>';
    if (s.state === 'soon') return stateBox('clock', 'בקרוב', 'המקטע ייפתח בשלב הבא של המערכת.');
    if (s.state === 'new') return stateBox('sparkle', NEW_TEXT, '');
    if (s.state === 'empty' && sec !== 'sal') return sec === 'chanichut' && sc.noChanichut ? stateBox('info', 'לא בחניכות', 'בית הספר לא משתתף בתוכנית החניכות.') :
      sec === 'tuvaPearim' ? stateBox('info', 'מוצג רק לבתי ספר שלא עמדו ביעד', 'הפערים מתובה נאספו לבתי הספר שלא עמדו ביעד הצמיחה או ההתמדה.') : stateBox('info', 'טרם מולא', '');
    if (sec === 'aklim') return '<div class="btns" style="margin:0 0 14px"><button type="button" class="btn" id="akBtn" aria-expanded="false" aria-controls="akIns">' + ic('target') + '<span>תובנות: תוכנית העבודה מול האקלים</span></button></div><div id="akIns" aria-live="polite"></div><div id="aklimBox"></div>';
    if (sec === 'chanichut') return renderChan(s);
    if (sec === 'hatmada') return renderHatmada(s);
    if (sec === 'yeadim') return renderYeadim(s);
    if (sec === 'sal') return '<div id="salBoard"></div><details class="grp" id="salOld"><summary>נתוני הגשת הסל</summary><div class="in">' + renderSal(s) + '</div></details>';
    if (sec === 'chosarim') return renderChosarim(s);
    if (sec === 'gmar') return renderGmar(s);
    if (sec === 'tuvaPearim') return renderTuvaPearim(s);
    if (sec === 'sadnaot') return renderSadnaot(s, sc, secs && secs.maarachot);
    if (sec === 'tichnunGap') return renderTichnunGap(s);
    return renderGeneric(s);
  }
  function bindSection(sec, s, sc) { if (sec === 'tehuda') tehudaSchool(s, sc.pk); if (sec === 'aklim' && s.state === 'ok') { aklimUI(s); akInsUI(); } if (sec === 'sal') salBoard(s, sc); if (sec === 'maarachot') msUI(s, sc); if (sec === 'rasmi') rasmiUI(s); }

  /* ----- מהמערכות: בורר גלולות, מערכת אחת בכל פעם ----- */
  function msPick(X) { if (!MS.sys) MS.sys = (MS_ORDER.filter(function (x) { return X[x[0]] && X[x[0]].on; })[0] || MS_ORDER[0])[0]; }
  function msUI(s, sc) {
    var X = msIndex(s);
    msPick(X);
    var draw = function () {
      var h = '<div class="ctrl"><div class="seg" role="group" aria-label="מערכת">' + MS_ORDER.map(function (x) {
        var on = X[x[0]] && X[x[0]].on;
        return '<button type="button" data-sys="' + x[0] + '"' + (x[0] === MS.sys ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + esc(x[1]) + (on ? '' : ' <span class="soon-dot">· בקרוב</span>') + '</button>';
      }).join('') + '</div></div>';
      h += msBody(MS.sys, X, sc) + (S.schools[sc.semel] ? edLog('maarachot', S.schools[sc.semel]) : '');
      $('#msBox').innerHTML = h;
      $$('#msBox [data-sys]').forEach(function (b) {
        b.onclick = function () { MS.sys = b.dataset.sys; history.replaceState(null, '', '#/s/' + sc.semel + '/maarachot/' + MS.sys); draw(); };
      });
    };
    draw();
  }
  function msFoot(id, x) {
    var u = sysUrl(id);
    return '<div class="src">' + (x && x.checked ? 'נכון ל-' + esc(fmtStamp(x.checked)) : '') +
      (u ? (x && x.checked ? ' · ' : '') + '<a href="' + esc(u) + '" target="_blank" rel="noopener">לפתיחת המערכת</a>' : '') + '</div>';
  }
  function kpi(t, v, of, hint) {
    var pct = isNum(of) && of > 0 && isNum(v) ? Math.max(0, Math.min(100, Math.round(100 * v / of))) : null;
    return '<div class="pstat"><span class="t">' + esc(t) + '</span><span class="v n">' + (isNum(v) ? fmtN(v) : '—') + (isNum(of) ? ' <em>מתוך ' + fmtN(of) + '</em>' : '') + '</span>' +
      (pct != null ? '<span class="bar"><i style="width:' + pct + '%"></i></span>' : '') + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
  }
  /* חלוקה לפי מגמות בכל חודש בחניכות (מיטל, 15.12.26). mg = [מגמה, לומדים, בחוץ, בבית הספר] מתוך הזנת החניכות */
  function chanMgTable(r, hasEmp) {
    var mg = Array.isArray(r.mg) ? r.mg.filter(function (x) { return Array.isArray(x) && x[1] > 0; }) : null;
    if (mg === null) return hasEmp ? '<p class="small muted">החלוקה לפי מגמות תופיע אחרי המשיכה הבאה ממערכת החניכות.</p>' : '';
    if (!mg.length || !hasEmp) return '';
    var pc = function (x) { return x[1] ? Math.round(100 * ((x[2] || 0) + (x[3] || 0)) / x[1]) + '%' : '—'; };
    return '<h3 class="sum-sub">לפי מגמות</h3><div class="tscroll"><table class="mt fit"><thead><tr><th>מגמה</th><th>לומדים</th><th>אחוז תעסוקה</th><th>מחוץ לבית הספר</th><th>בבית הספר</th></tr></thead><tbody>' +
      mg.map(function (x) { return '<tr><th class="mg">' + esc(x[0]) + '</th><td class="n">' + fmtN(x[1]) + '</td><td class="n">' + pc(x) + '</td><td class="n">' + fmtN(x[2] || 0) + '</td><td class="n">' + fmtN(x[3] || 0) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }
  /* קישורים למצגת ולסיכום של הוועדה המלווה במעגל (מיטל, 15.12.26). מזהה הוועדה קבוע: v<סמל>-5787-a/b (vaada-gas noarSchools_).
     מצגת: מרגע שהוועדה בהכנה. סיכום: רק אחרי שהתקיימה. הכניסה עצמה לפי ההרשאות של מעגל */
  var VAADA_URL = 'https://pedagogiamh.co.il/vaada/';
  function vaadaLinks(sc, d) {
    var out = [];
    [['a', 'ועדה א׳'], ['b', 'ועדה ב׳']].forEach(function (x) {
      var c = d && d[x[0]];
      if (!c || c.status === 'none') return;
      var base = VAADA_URL + '#v/v' + encodeURIComponent(sc.semel) + '-5787-' + x[0] + '/';
      out.push('<a class="btn ghost" href="' + esc(base + 'deck') + '" target="_blank" rel="noopener">' + ic('external') + 'מצגת ' + x[1] + '</a>');
      if (c.status === 'closed') out.push('<a class="btn ghost" href="' + esc(base + 'sum') + '" target="_blank" rel="noopener">' + ic('doc') + 'סיכום ' + x[1] + '</a>');
    });
    return out.length ? '<div class="btns">' + out.join('') + '</div>' : '<p class="small muted">המצגת תופיע כאן כשהוועדה תיפתח במעגל, והסיכום אחרי שהוועדה תתקיים.</p>';
  }
  function kpiText(t, v, hint, cls) { return '<div class="pstat' + (cls ? ' ' + cls : '') + '"><span class="t">' + esc(t) + '</span><span class="v vt">' + v + '</span>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>'; }
  /* מיטל 15.12.26: כל חודש נפתח לפירוט התעסוקה (בחוץ / בבית הספר / אחוז). משמש את "מהמערכות" ואת מקטע החניכות */
  function chanMonths(d) {
    var h = '', ms = Object.keys(d.months || {}).sort().reverse();
    if (!ms.length) return '';
    h += '<h2 class="section-title">לפי חודש</h2><p class="small muted">מועסק.ת = 15 שעות ומעלה בחודש (מאוקטובר). לוחצים על חודש כדי לפתוח את הפירוט.</p>' +
        ms.map(function (m, i) {
          var r = d.months[m] || {}, st = CHAN_STATE[r.state] || '', cls = r.state === 'done' ? 'green' : r.state === 'partial' ? 'amber' : 'grey';
          if (r.state === 'silent') st = chanSilentText(m, r);
          var att = isNum(r.attT) && r.attT > 0 && isNum(r.attP) ? Math.round(100 * r.attP / r.attT) + '%' : '—';
          var hasEmp = isNum(r.out) || isNum(r['in']), emp = hasEmp ? (r.out || 0) + (r['in'] || 0) : null;
          var pct = hasEmp && isNum(r.n) && r.n > 0 ? Math.round(100 * emp / r.n) + '%' : '—';
          var lock = r.lock === 'emp' ? 'נתוני התעסוקה ננעלו' : r.lock === 'all' ? 'החודש נעול' : '';
          return '<details class="grp chm"' + (i === 0 ? ' open' : '') + '><summary><b>' + heYm(m) + '</b>' + edn(d, ['months', m]) + '<span class="tag ' + cls + '">' + esc(st) + '</span>' +
            '<span class="c">' + (hasEmp ? 'תעסוקה <span class="n">' + pct + '</span>' : 'אין נתוני תעסוקה') + (/%/.test(att) ? ' · נוכחות <span class="n">' + att + '</span>' : '') + '</span></summary><div class="in">' +
            '<div class="nums n5">' +
            '<div class="numc"><div class="t">לומדים</div><div class="v n">' + (isNum(r.n) ? fmtN(r.n) : '—') + '</div></div>' +
            '<div class="numc"><div class="t">אחוז תעסוקה</div><div class="v n">' + pct + '</div></div>' +
            '<div class="numc"><div class="t">מועסקים מחוץ לבית הספר</div><div class="v n">' + (isNum(r.out) ? fmtN(r.out) : '—') + '</div></div>' +
            '<div class="numc"><div class="t">מועסקים בבית הספר</div><div class="v n">' + (isNum(r['in']) ? fmtN(r['in']) : '—') + '</div></div>' +
            '<div class="numc"><div class="t">נוכחות</div><div class="v n">' + att + '</div></div></div>' +
            chanMgTable(r, hasEmp) +
            (lock ? '<p class="small muted">' + lock + '</p>' : '') + '</div></details>';
        }).join('');
    return h;
  }
  function msBody(id, X, sc) {
    var x = X[id] || { on: false };
    if (!x.on) return stateBox('clock', 'בקרוב', 'החיבור למערכת הזו ייפתח בשלב הבא.');
    if (id === 'chanichut' && sc.noChanichut) return stateBox('info', 'לא בחניכות', 'בית הספר לא משתתף בתוכנית החניכות.') + msFoot(id, x);
    if (id === 'vaada' && sc.noVaada) return stateBox('info', 'אין ועדה מלווה השנה', 'לבית הספר אין ועדה מלווה בשנה הזו.') + msFoot(id, x);
    if (!x.data) return stateBox('info', 'אין נתון עדיין', 'הנתון יופיע אחרי המשיכה הבאה מהמערכת.') + msFoot(id, x);
    var d = x.data, h = '';
    if (id === 'chanichut') {
      var lm = chanLast(d);
      h += '<div class="pstats">' + kpi('לומדים', d.learners) +
        kpi('מועסקים מחוץ לבית הספר', lm ? lm.out : null) + kpi('מועסקים בבית הספר', lm ? lm['in'] : null) +
        kpi('עומדים ביעד השעות', d.hrsOk, d.hrsN, 'מצטבר מספטמבר') + '</div>';
      h += chanMonths(d);
    } else if (id === 'vaada') {
      var com = function (k, t) {
        var c = d[k];
        if (!c) return '';
        return kpiText(t, esc(VA_STATUS[c.status] || '—'), c.date ? 'מועד: ' + fmtDate(c.date) : '', c.status === 'closed' ? 'k-ok' : '') +
          kpi(t + ': תחומים שהושלמו', c.done, c.total, isNum(c.started) ? 'התחילו ' + fmtN(c.started) : '');
      };
      h += '<div class="pstats">' + com('a', 'ועדה א׳') + com('b', 'ועדה ב׳') +
        kpi('תלמידים בנובמבר', d.studentsNov, null, d.studentsSrc === 'plan' ? 'לפי התכנון, טרם אושר בטופס' : d.studentsSrc === 'school' ? 'כפי שבית הספר דיווח' : '') + '</div>';
      h += vaadaLinks(sc, d);
      h += '<p class="small muted">טבלאות הגמר, הבגרות והתעסוקה מוצגות במקטע "גמר, בגרות ותעסוקה".</p>';
    } else if (id === 'menor') {
      var mm = Object.keys(d.months || {}).sort().reverse();
      /* מיטל 15.12.26: נוכחות מצטברת מספטמבר + מורים שנכנסו; כל חודש נפתח לפירוט המקצועות שלא נכחו */
      var sy0 = schoolYearStart(), tN = 0, tY = 0;
      mm.forEach(function (k) { var r = d.months[k]; if (k >= sy0 && r && isNum(r.n) && isNum(r.yes)) { tN += r.n; tY += r.yes; } });
      h += '<div class="pstats">' + kpi('נוכחות בהדרכות עד כה', tY, tN, tN ? Math.round(100 * tY / tN) + '% מספטמבר' : '') + kpi('מורים נכנסו למנור', d.registered, d.teachers, 'מתוך רשימת מנור') + '</div>';
      if (mm.length) h += '<h2 class="section-title">נוכחות בהדרכות לפי חודש</h2><p class="small muted">לוחצים על חודש כדי לראות באילו מקצועות היו מורים שלא נכחו.</p>' +
        mm.map(function (k, i) {
          var r = d.months[k] || {}, ns = Array.isArray(r.noSubj) ? r.noSubj : null;
          var body = !r.n ? '<p class="small muted">לא היו מפגשים בחודש הזה.</p>'
            : ns === null ? '<p class="small muted">פירוט המקצועות עוד לא מגיע ממנור.</p>'
            : !ns.length ? '<p class="small"><span class="tag green">כל המורים נכחו</span></p>'
            : '<div class="tscroll"><table class="mt fit"><thead><tr><th>מקצוע</th><th>לא נכחו</th><th>מתוך</th></tr></thead><tbody>' +
              ns.map(function (x) { return '<tr><th class="mg">' + esc(x[0]) + '</th><td class="n">' + fmtN(x[1]) + '</td><td class="n">' + fmtN(x[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
          return '<details class="grp chm"' + (i === 0 ? ' open' : '') + '><summary><b>' + heYm(k) + '</b>' + edn(d, ['months', k]) + '<span class="c">' + (r.n ? 'נכחו <span class="n">' + fmtN(r.yes || 0) + '</span> מתוך <span class="n">' + fmtN(r.n) + '</span>' + (isNum(r.pct) ? ' · <span class="n">' + r.pct + '%</span>' : '') : 'אין מפגשים') + '</span></summary><div class="in">' + body + '</div></details>';
        }).join('');
    } else if (id === 'nispach') {
      var nm = nispMiss(sc, d);
      h += '<div class="pstats">' + kpiText('הרשימה נשלחה', d.sent ? fmtDate(d.sent) : '—', '') + kpi('בעלי תפקידים מאוישים', d.filled) + '</div>';
      h += nm.length ? '<div class="card"><b>תפקידים שלא אוישו</b><ul class="list">' + nm.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>'
        : '<div class="card"><span class="tag green">כל תפקידי הליבה מאוישים</span></div>';
      /* כל בעלי התפקידים, מקופל (מיטל, 24.12.26). people = [תפקיד, פירוט, שם] */
      var pp = d.people || [];
      if (pp.length) h += '<details class="grp"><summary>כל בעלי התפקידים<span class="c">' + fmtN(pp.length) + '</span></summary><div class="in"><div class="tscroll"><table class="mt fit"><thead><tr><th>תפקיד</th><th>שם</th></tr></thead><tbody>' +
        pp.map(function (x, i) { x = nispRole(x).concat([x[2]]); return '<tr><th class="mg">' + esc(x[0]) + (x[1] ? '<br><span class="muted small">' + esc(x[1]) + '</span>' : '') + '</th><td>' + (x[2] ? esc(x[2]) : '—') + edn(d, ['people', i]) + '</td></tr>'; }).join('') + '</tbody></table></div></div></details>';
      h += '<p class="small muted">' + NISP_NOTE + '</p>';
    } else if (id === 'hishtal') {
      h += '<div class="pstats">' + HISHTAL.map(function (y) {
        var o = d[y[0]] || {}, p = o.reg && o.of > 0 ? Math.round(100 * (o.yes || 0) / o.of) : null;
        return '<div class="pstat' + (!o.reg || p === 0 ? ' k-miss' : '') + '"><span class="t">' + esc(y[1]) + '</span><span class="v n">' + (p != null ? p + '%' : '—') + '</span><span class="bar"><i style="width:' + (p || 0) + '%"></i></span><span class="hint">' +
          (!o.reg ? 'אין משתתף.ת רשום.ה מבית הספר' : o.of > 0 ? 'נוכחות ב-' + fmtN(o.yes || 0) + ' מתוך ' + fmtN(o.of) + ' מפגשים · ' + (o.reg === 1 ? 'משתתף.ת אחד.ת' : fmtN(o.reg) + ' משתתפים') : 'עוד לא התקיים מפגש') + '</span>' +
          (o.names && o.names.length ? '<span class="hint">' + (o.names.length === 1 ? 'משתלם.ת: ' : 'משתלמים: ') + '<b>' + o.names.map(function (n) { return esc(n[0]); }).join(', ') + '</b></span>' : '') + edn(d, [y[0]]) + '</div>';
      }).join('') + '</div><p class="small muted">בית הספר נספר כנוכח במפגש אם הגיע לפחות משתתף.ת אחד.ת.</p>';
    } else if (id === 'tichnun') {
      var sk = tiStep(d.stage, d.step), idx = tiIdx(sk), rk = d.returnedFrom ? tiStep(d.returnedFrom, d.retStep) : '';
      h += '<div class="card"><div class="small muted">השלב בשרשרת האישור · תוכנית תשפ"ח</div><ol class="steps">' + TI_STEPS.map(function (s2, i) {
        return '<li class="' + (i < idx ? 'past' : i === idx || (sk === 'sup?' && s2[2] === 'sup') ? 'cur' : '') + '">' + esc(s2[1]) + '</li>';
      }).join('') + '</ol>' + (sk === 'none' ? '<div class="small">טרם התחילה</div>' : '') + (tiSent(d) && d.sentAt ? '<div class="small">הוגשה ב-' + fmtDate(d.sentAt) + '</div>' : '') +
        (d.returned === 1 ? '<div style="margin-top:8px"><span class="tag amber">הוחזרה לתיקון' + (d.returnedAt ? ' ב-' + fmtDate(d.returnedAt) : '') + (rk ? ' משלב ' + esc(tiLabel(rk)) : '') + '</span></div>' : '') + '</div>';
      h += '<div class="pstats">' + kpi('סה"כ מתוכנן', d.total) + kpi('מאושר', d.approvedN, null, isNum(d.approvedN) ? '' : 'יופיע משלב ועדת התכנון') + '</div>';
    }
    return h + msFoot(id, x);
  }

  /* ----- חוסרים: פתוחים קודם, סגורים בקיפול. בלי כפתורי מייל (תכנון נפרד, SPEC-2 §10.9) ----- */
  function renderChosarim(s) {
    var rows = s.rows || [];
    var open = rows.filter(function (r) { var d = r.data || {}; return !d.closedAt && d.status !== 'סגור'; });
    var closed = rows.filter(function (r) { return open.indexOf(r) < 0; });
    var item = function (r) {
      var d = r.data || {};
      return '<li><b>' + esc(d.text || r.sub) + '</b><div class="small muted">' + (d.owner ? 'באחריות: ' + esc(d.owner) + ' · ' : '') +
        (d.since ? 'מאז ' + fmtDate(d.since) : '') + (d.closedAt ? ' · נסגר ' + fmtDate(d.closedAt) + (d.unknown ? ' (המצב במערכת לא ידוע)' : '') : '') + '</div>' + edn(d) + '</li>';
    };
    var h = open.length ? '<div class="card"><ul class="list">' + open.map(item).join('') + '</ul></div>' : stateBox('info', 'אין חוסרים פתוחים במערכות המחוברות', '');
    if (closed.length) h += '<details class="grp"><summary>נסגרו<span class="c">' + closed.length + '</span></summary><div class="in"><ul class="list">' + closed.map(item).join('') + '</ul></div></details>';
    return h + '<p class="small muted">החוסרים נגזרים מהמערכות. חוסר נסגר לבד כשהנתון במערכת מתעדכן.</p>';
  }

  /* ----- גמר, בגרות ותעסוקה: הטבלאות כמו במעגל (אין קודי מגמה) ----- */
  var GM = {
    elig: ['נתוני גמר', ['תשפ"ד', 'תשפ"ה', 'תשפ"ו', 'צפי לתשפ"ז'], ['מספר בוגרים', 'זכאים לתעודת מקצוע']],
    bsubj: ['בגרות: ניגשו ועברו לפי מקצוע', ['מתמטיקה 3 יח\'', 'מתמטיקה 4 יח\'', 'מתמטיקה 5 יח\'', 'אנגלית 3 יח\'', 'אנגלית 4 יח\'', 'אנגלית 5 יח\'', 'אזרחות', 'ספרות', 'היסטוריה', 'תנ"ך', 'עברית / ערבית'], ['ניגשו תשפ"ו', 'עברו תשפ"ו', 'צפי לתשפ"ז']],
    tracks: ['תכנון תשפ"ז לפי מסלול', ['כיתות', 'מגמה', 'סך הכל תלמידים במסלול'], ['תעודת מקצוע וחניכות', 'תעודת מקצוע, חניכות + בגרות טכנולוגית', 'תעודת מקצוע ותעודת בגרות']]
  };
  function cellV(v) { return isNum(v) ? '<td class="n">' + fmtN(v) + '</td>' : v == null || v === '' ? '<td class="muted">—</td>' : '<td>' + esc(v) + '</td>'; }
  function gmTable(rowsL, colsL, rows) {
    return '<div class="tscroll"><table class="mt"><thead><tr><th></th>' + colsL.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr><th>' + esc(rowsL ? (rowsL[i] || '') : r[0]) + '</th>' + (rowsL ? r : r.slice(1)).map(cellV).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function renderGmar(s) {
    var rows = s.rows || [];
    var known = rows.filter(function (r) { return r.data && (GM[r.sub] || r.sub === 'taasuka'); });
    if (!known.length) return renderGeneric(s);
    var h = '';
    ['elig', 'bsubj', 'tracks'].forEach(function (k) {
      var r = known.filter(function (x) { return x.sub === k; })[0];
      if (r && Array.isArray(r.data.rows)) h += '<h2 class="section-title">' + esc(GM[k][0]) + ' · ' + hy(r.year) + '</h2>' + gmTable(GM[k][1], GM[k][2], r.data.rows) + edn(r.data);
    });
    var ta = known.filter(function (x) { return x.sub === 'taasuka'; })[0];
    if (ta) {
      var cols = ['תלמידים במגמה תשפ"ו', 'מועסקים תשפ"ו', 'תלמידים במגמה תשפ"ז', 'מועסקים תשפ"ז'];
      [['yodA', 'תעסוקה · שכבת י"א'], ['yodB', 'תעסוקה · שכבת י"ב']].forEach(function (y) {
        var list = ta.data[y[0]] || [];
        if (list.length) h += '<h2 class="section-title">' + esc(y[1]) + '</h2>' + gmTable(null, cols, list) + edn(ta.data, [y[0]]);
      });
    }
    return h + '<p class="small muted">מתוך טופס הוועדה המלווה (מעגל). מספרים בלבד.</p>';
  }

  function renderZehut(s, sc) {
    var d = (s.rows && s.rows[0] && s.rows[0].data) || {};
    var h = '<div class="card"><dl class="kv">' +
      '<dt>שם</dt><dd>' + val(sc.name) + '</dd><dt>סמל</dt><dd class="n">' + val(sc.semel) + '</dd>' +
      '<dt>רשת</dt><dd>' + val(sc.network) + '</dd><dt>מחוז</dt><dd>' + val(sc.district) + '</dd><dt>מגזר</dt><dd>' + val(sc.sector) + '</dd>' +
      '<dt>מפקח/ת</dt><dd>' + (sc.sups && sc.sups.length ? esc(sc.sups.join(', ')) : empty()) + '</dd>' +
      '<dt>מנהל/ת</dt><dd>' + val(d.principal) + edn(d, ['principal']) + '</dd><dt>מועד מינוי</dt><dd>' + val(d.principalSince) + edn(d, ['principalSince']) + '</dd><dt>שנת הקמה</dt><dd>' + val(d.founded) + edn(d, ['founded']) + '</dd>' +
      '</dl></div>';
    var mg = sc.megamot || [];
    h += '<h2 class="section-title">מגמות ומפקחים מקצועיים</h2>';
    h += mg.length ? '<div class="card"><ul class="list">' + mg.map(function (m, i) {
      return '<li><b>' + esc(m.name) + '</b> <span class="muted small n">' + esc(m.code) + '</span>' + edn({ _ed: sc.megamotEd }, ['list', i]) + '<div class="small">' + (m.sups && m.sups.length ? 'מפקח/ת מקצועי/ת: ' + esc(m.sups.join(', ')) : '<span class="muted">מפקח/ת מקצועי/ת: טרם מולא</span>') + '</div></li>';
    }).join('') + '</ul></div>' : stateBox('info', 'טרם מולא', '');
    return h;
  }

  function renderTalmidim(s, sc) {
    if (s.state === 'soon') return stateBox('clock', 'בקרוב', '');
    var by = {};
    (s.rows || []).forEach(function (r) { if (r.data) by[r.year] = r.data; });
    var ys = Object.keys(by).map(Number);
    if (!ys.length && s.state === 'new') return stateBox('sparkle', NEW_TEXT, 'מספר התלמידים של השנה יופיע כשיתקבל.');
    var top = Math.max.apply(null, ys.concat([5787])), from = Math.min.apply(null, ys.concat([top - 4]));
    var max = 0; ys.forEach(function (y) { if (isNum(by[y].n) && by[y].n > max) max = by[y].n; });
    var h = '<div class="card years">';
    for (var y = top; y >= from; y--) {
      var d = by[y];
      if (!d) { h += '<div class="yr"><span class="yl">' + hy(y) + '</span><span class="muted small">' + (sc.isNew && y < top ? 'אין נתוני עבר' : 'טרם מולא') + '</span><span></span></div>'; continue; }
      var aug = /אוגוסט/.test(String(d.kind || ''));
      h += '<div class="yr"><span class="yl">' + hy(y) + '</span><span class="track"><i style="width:' + (max ? Math.round(100 * d.n / max) : 0) + '%"></i></span><span class="yv n">' + fmtN(d.n) + '</span>' +
        (aug ? '<span class="yk"><span class="tag amber">נתון מאוגוסט</span></span>' : (d.kind && y >= 5787 ? '<span class="yk muted small">' + esc(d.kind) + '</span>' : '')) + (edHas(d) ? '<span class="yk">' + edn(d) + '</span>' : '') + '</div>';
    }
    return h + '</div>';
  }

  /* תלמידי תשפ"ז לפי שכבה (מיטל, 27.12.26): g9..g12 ליד נוכחות נובמבר שבפער בתכנון, מאותו דוח. שכבה בלי תלמידים לא מוצגת */
  var SHCH = [['g9', 'ט\''], ['g10', 'י\''], ['g11', 'י"א'], ['g12', 'י"ב']];
  function shchavotOf(d) { return d ? SHCH.filter(function (g) { return isNum(d[g[0]]) && (d[g[0]] > 0 || edHas(d, [g[0]])); }) : []; }
  function shchavotTable(s) {
    var d = gapOf(s), l = shchavotOf(d);
    if (!l.length) return '';
    var sum = l.reduce(function (a, g) { return a + d[g[0]]; }, 0), max = Math.max.apply(null, l.map(function (g) { return d[g[0]]; }));
    return '<h2 class="section-title">תלמידים לפי שכבה · תשפ"ז</h2><div class="card years">' + l.map(function (g) {
      var v = d[g[0]];
      return '<div class="yr"><span class="yl">' + g[1] + '</span><span class="track"><i style="width:' + (max ? Math.round(100 * v / max) : 0) + '%"></i></span><span class="yv n">' + fmtN(v) + '</span>' +
        (edHas(d, [g[0]]) ? '<span class="yk">' + edn(d, [g[0]]) + '</span>' : '') + '</div>';
    }).join('') + '</div>' +
      (isNum(d.nov) && d.nov !== sum ? '<p class="small muted">סכום השכבות הוא ' + fmtN(sum) + ', ומספר התלמידים שמוצג לבית הספר הוא ' + fmtN(d.nov) + '.</p>' : '') +
      '<p class="src rs-src">מקור: נוכחות לתשלום, נובמבר 2026, בלי תלמידי קורסים.</p>';
  }

  /* תלמידים לפי מגמה (מיטל, 24.12.26): לומדים פעילים בי"א–י"ב במצבת, בלי מי שעזב או עבר לקורס חדש. mg = [מגמה, סה"כ, י"א, י"ב] */
  function megamotData(ms) { return (((ms && ms.rows) || []).filter(function (r) { return r.sub === 'megamot' && r.data; })[0] || {}).data || null; }
  /* tr = [מגמה, תשפ"ה, תשפ"ו, תשפ"ז, י"א בתשפ"ז, שינוי ארצי %, מגמות שחוברו]. ירידה = 5 תלמידים ומעלה מתשפ"ה לתשפ"ז (הסף בדוח של מיטל, 23.12.26) */
  function megDiff(x) { return isNum(x[1]) && isNum(x[3]) ? x[3] - x[1] : null; }
  function megDown(d) { return ((d && d.tr) || []).filter(function (x) { return megDiff(x) != null && megDiff(x) <= -5; }).sort(function (a, b) { return megDiff(a) - megDiff(b); }); }
  function sgn(n, u) { return '<span class="ltr">' + (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + (u || '') + '</span>'; }
  function megTrend(d) {
    var c = function (v) { return '<td class="n">' + (isNum(v) ? fmtN(v) : '—') + '</td>'; };
    return '<h2 class="section-title">תלמידים לפי מגמה · י"א–י"ב</h2><div class="tscroll"><table class="mt fit megt"><thead><tr><th>מגמה</th><th>תשפ"ה</th><th>תשפ"ו</th><th>תשפ"ז</th><th>שינוי</th></tr></thead><tbody>' +
      d.tr.map(function (x, i) {
        var df = megDiff(x), tag = x[3] === 0 ? '<span class="tag red">אין תלמידים</span>' : x[4] === 0 ? '<span class="tag amber">רק י"ב</span>' : x[1] == null && x[2] == null ? '<span class="tag green">חדשה</span>' : '';
        return '<tr><th class="mg">' + esc(x[0]) + (tag ? ' ' + tag : '') + (x[3] ? '<span class="d sy">י"א <b>' + fmtN(x[4]) + '</b> · י"ב <b>' + fmtN(x[3] - x[4]) + '</b></span>' : '') + (x[6] ? '<span class="d">יחד: ' + esc(x[6]) + '</span>' : '') + edn(d, ['tr', i]) + '</th>' +
          c(x[1]) + c(x[2]) + c(x[3]) + '<td class="n' + (df != null && df <= -5 ? ' mk-bad' : '') + '">' + (df == null ? '—' : sgn(df)) + (isNum(x[5]) ? '<span class="d">בארץ ' + sgn(x[5], '%') + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="small muted">שינוי = מתשפ"ה לתשפ"ז. אדום: ירידה של 5 תלמידים ומעלה. מגמה שהוחלפה באחרת נספרת יחד איתה. המקורות של השנים שונים, ולכן הפרש של תלמידים בודדים אינו בהכרח ירידה.</p>' +
      '<p class="src rs-src">מקור: תשפ"ה ותשפ"ו: דוח חניכות R768, ממוצע חודשי. תשפ"ז: מצבת תלמידים' + (d.at ? ', ' + fmtDate(d.at) : '') + '. בארץ: דוח R072, ט\'–י"ב.</p>';
  }
  function megamotTable(ms) {
    var d = megamotData(ms), mg = (d && d.mg) || [];
    if (d && d.tr && d.tr.length) return megTrend(d);
    if (!mg.length) return '';
    var sum = [1, 2, 3].map(function (i) { return mg.reduce(function (a, x) { return a + (x[i] || 0); }, 0); });
    var tr = function (n, v) { return '<tr><th class="mg">' + n + '</th>' + v.map(function (x) { return '<td class="n">' + fmtN(x || 0) + '</td>'; }).join('') + '</tr>'; };
    return '<h2 class="section-title">תלמידים לפי מגמה · י"א–י"ב</h2><div class="tscroll"><table class="mt fit"><thead><tr><th>מגמה</th><th>תלמידים</th><th>י"א</th><th>י"ב</th></tr></thead><tbody>' +
      mg.map(function (x) { return tr(esc(x[0]), x.slice(1)); }).join('') + tr('<b>סה"כ</b>', sum) + '</tbody></table></div><p class="src rs-src">מקור: מצבת תלמידים י"א–י"ב' + (d.at ? ', ' + fmtDate(d.at) : '') + ', לומדים פעילים.</p>';
  }

  function renderBikurim(s) {
    if (s.link) return '<div class="card"><p style="margin-top:0">דוחות הביקור והמעקב נמצאים בתובה.</p><a class="btn" href="' + esc(s.link) + '" target="_blank" rel="noopener">' + ic('external') + 'פתיחת דוחות הביקור בתובה</a></div>';
    return stateBox('clock', 'בקרוב', 'הקישור לדוחות הביקור בתובה ייפתח כאן.');
  }

  /* ----- אקלים: קהל אחד בכל פעם, ציון לכל ממד בלבד. אין ממוצע ואין ציון כולל ----- */
  /* ----- תובנות: התוכניות שבסל ויעדי הוועדה מול האקלים (מיטל, 24.12.26). בלי AI: התאמה לפי מילים בשם התוכנית, בפירוט ובנוסח היעד.
     נושא = [שם, ממדי האקלים, מילים, s: t = תוכנית לצוות בלבד · x = לא לצוות · '' = כולם, רכיב סל שכולו שייך לנושא, מילים ליעדים] */
  var AKT = [
    ['שייכות לבית הספר', /^תחושת שייכות/, /שייכות|גיבוש|אקלים|טקס|מסיב|הפסק|ימי הולדת|יום הולדת|טיול|מועצת|קהילה של/, 'x', '', /שייכות|מועצת|אקלים מיטבי/],
    ['יחסים בין תלמידים', /^יחסים בין תלמידים/, /בין תלמידים|בין-אישי|גיבוש|גישור|קבוצתי|חברתיו?ת|ODT|קבלת האחר|קיקבוקס|כעסים|אלימות|בריונות/, 'x', '', /בין תלמידים|תוכנית חברתית|(?:ב|ל)תחום החברתי|חינוך ה?חברתי|פעילויות החברתיות|אלימות/],
    ['מסוגלות ומימוש עצמי', /^תחושת מסוגלות/, /מסוגלות|העצמ|ביטחון עצמי|חוסן|כישרונות|כישורי חיים|מצטיינים|תרפיה|טיפול|תיק עבודות|מסלול אישי|תחרות|תחרויות/, 'x', '', /מסוגלות|מענה טיפולי|קבוצה טיפולית|מסלול אישי|תיק עבודות|מעטפת הרגשית/],
    ['אוטונומיה', /^תחושת אוטונומיה/, /מועצת|מנהיגות|יוזמות|יזמות|בחירה|נציגי|תלמידים מובילים|הנהגת/, 'x', '', /מועצת|מנהיגות|הנהגת התל|השתתפות התלמידים/],
    ['מוגנות ומניעת אלימות', /^תחושת מוגנות/, /מוגנות|אלימות|סמים|אלכוהול|סיכון|התמכרו|מיניות|מיני(?![א-ת])|ברשת|בטוח|פוגעני|בריונות|מניעת התאבדויות|הגנה עצמית|עישון|פסיכואקטיב|12 צעדים/, 'x', '', /מוגנות|אלימות|התנהגויות סיכון/],
    ['קשר בין מבוגרים לתלמידים', /^מערכת היחסים בין מבוגרים|^יחסי קירבה/, /שיח[הת] אישי|שיחות אישי|שיחת מעקב|שיחות וליווי|ליווי אישי|ליווי פרטני|מנטור|מחנכ|סמינרי כיתה|מכיל|אמפתי|אח"מ/, '', '', /שיח[הת] אישי|שיחות אישי|שיחת מעקב|שיחות וליווי|ליווי אישי|מנטורים עם/],
    ['חוויית הלמידה והפדגוגיה', /^חוויית הלמידה|^פדגוגיה/, /פדגוג|הערכה חלופית|PBL|פרויקט|למידה|הוראה/, '', 'p', /פדגוג|הערכה חלופית|דואלי|פרויקט|למידת חקר|יחיד[הת] הוראה|יחידת הוראה|איכות ההוראה|למידה (?:עצמאית|פעילה|מרחוק|פרטנית)/],
    ['יחסים, מסוגלות ומוגנות בצוות', /^יחסי מורים|^תפיסת ה?מ|^תחושת שייכות לבית הספר$/, /צוות|מורים|סגל|למורה|מורה מ/, 't', '', /פיתוח (?:ה)?צוות|ישיבת צוות|ישיבה מקצועית|השתלמות צוות|של הצוות החל|של צוות בית הספר|למורים את נתוני|צפיות הדדיות|למידת עמיתים/],
    ['שותפות הורים', /^שותפות הורים/, /הורים|ההורי|אמהות|משפח|אבא, אמא/, '', '', /הורים|אי?מהות/],
    ['התנאים הפיזיים', /^תנאים פיזיים/, /תשתיות|שיפוץ|צביעה|מרחבי למידה|עיצוב פני המרחב|סביבת בית הספר|ריהוט|מראה בית הספר|(?:^|[^א-ת]|[^א-ת][הול])גינ[הת](?![א-ת])/, '', '', /תשתיות|מראה בית הספר|מבנה חדש|מרחבי עבודה/],
    ['ערכים', /ערכים/, /ערכים|ערכי(?!ם)|התנדב|תרומה לקהילה|מורשת|זיכרון|זהות/, '', '', /ערכי(?!ם)|ערכית/],
    ['אקלים הפנימייה', /^אקלים פנימייה/, /פנימי(?:יה|ה|ית)/, '', '', /פנימי(?:יה|ה|ית)/]
  ];
  /* ליעדים מילים משלהם: הנוסח חופשי, ומילה כמו "טיפול" או "סיכון" לא מעידה על התחום */
  function akGoal(t, d) { return !/הציגה תמונה/.test(d.text) && t[5].test((d.text + ' ' + (d.m || '')).replace(/מערכי|(?:ה)?רכז(?:ת|ים|ות)? (?:ה)?פדגוגי?(?:ת|ם|ים)?/g, '')); }
  var AKT_STAFF = /צוות|מורים|סגל|למורה/;
  function akMatch(t, text, comp) {
    var staff = AKT_STAFF.test(text);
    if (t[3] === 't' && !staff || t[3] === 'x' && staff) return false;
    return !!(t[4] && comp === t[4]) || t[2].test(String(text).replace(/מערכי|(רשתות|ברשתות|מדיה|במדיה) (ה)?חברתיו?ת/g, function (m) { return /^ב?רשתות/.test(m) ? 'ברשת' : ''; }));
  }
  /* ממדים חלשים: בשנה האחרונה שיש בה נתון, נמוך מבתי ספר דומים ב-2 נקודות לפחות. אין כאלה = שלושת הציונים הנמוכים */
  function akWeak(s) {
    var L = [];
    ['morim', 'talmidim'].forEach(function (a) {
      var r = (s.rows || []).filter(function (x) { return x.sub === a && x.data; }).sort(function (x, y) { return y.year - x.year; })[0];
      if (!r) return;
      var U = r.data.units || { '': r.data };
      Object.keys(U).forEach(function (u) { Object.keys((U[u] && U[u].dims) || {}).forEach(function (k) {
        var d = U[u].dims[k]; if (d && isNum(d.v)) L.push({ a: a, u: u, k: k, v: d.v, c: isNum(d.cmp) ? d.cmp : null, y: r.year, lowN: !!(U[u].lowN || d.lowN) });
      }); });
    });
    var low = L.filter(function (x) { return x.c != null && x.c - x.v >= 2; }).sort(function (a, b) { return (b.c - b.v) - (a.c - a.v); });
    return { list: low.length ? low : L.slice().sort(function (a, b) { return a.v - b.v; }).slice(0, 3), below: low.length > 0, any: L.length > 0, cmp: L.some(function (x) { return x.c != null; }) };
  }
  function akInsights(secs) {
    var w = akWeak(secs.aklim || {});
    if (!w.any) return stateBox('info', 'אין נתוני אקלים', '');
    var sr = ((secs.sal && secs.sal.rows) || [])[0], items = (sr && sr.data && sr.data.items) || [], goals = ((secs.yeadim && secs.yeadim.rows) || []).filter(function (r) { return r.data && r.data.text; });
    var T = [];
    w.list.forEach(function (x) {
      var t = AKT.filter(function (q) { return q[1].test(x.k) && !(x.a === 'morim' && q[0] === AKT[0][0]) && !(x.a === 'talmidim' && q[3] === 't'); })[0];
      if (!t) return;
      var o = T.filter(function (q) { return q.t === t; })[0]; if (!o) T.push(o = { t: t, d: [] }); o.d.push(x);
    });
    if (!T.length) return stateBox('info', 'אין תחומים להשוואה', '');
    var no = [], body = T.map(function (o) {
      var P = items.filter(function (i) { return akMatch(o.t, i.n + ' ' + (i.d || ''), i.k); }), Y = goals.filter(function (g) { return akGoal(o.t, g.data); });
      var c = function (f, v) { return P.filter(function (i) { return i[f] === v; }).length; }, say = [];
      if (!P.length && !Y.length) { if (items.length) no.push(o.t[0]); say.push(items.length ? 'לא נמצאו תוכנית בסל או יעד ועדה שנוגעים בתחום הזה.' : 'לא נמצא יעד ועדה בתחום. אין פירוט סל, ולכן לא ידוע אם יש תוכנית.'); }
      else {
        if (!P.length && items.length) say.push('יש יעד, אבל אין בסל תוכנית שתומכת בו.');
        else if (P.length && !Y.length) say.push('יש תוכניות בסל, אבל אין יעד ועדה בתחום.');
        if (P.length && c('dn', 'y') + c('dn', 'p') + c('dn', 'n') + c('dn', 'w') === 0) say.push('עוד לא סומן במעגל אם התוכניות בוצעו.');
        else if (P.length && !c('dn', 'y') && !c('dn', 'p')) say.push('אף תוכנית בתחום עוד לא סומנה כבוצעה.');
        if (P.some(function (i) { return i.ok === 'n' && i.go === 'y'; })) say.push('יש תוכנית שסומנה לא מוצלחת, וממשיכים איתה לתשפ"ח.');
        if (P.some(function (i) { return i.ok === 'y' && i.go === 'n'; })) say.push('יש תוכנית שסומנה מוצלחת, ולא ממשיכים איתה לתשפ"ח.');
      }
      var li = function (i) { return '<li>' + esc(i.n) + (SAL_TXT.dn[i.dn] ? ' <span class="tag ' + SAL_TXT.dn[i.dn][1] + '">' + SAL_TXT.dn[i.dn][0] + '</span>' : '') + (SAL_TXT.ok[i.ok] ? ' <span class="tag ' + SAL_TXT.ok[i.ok][1] + '">' + SAL_TXT.ok[i.ok][0] + '</span>' : '') + '</li>'; };
      return '<div class="card aki"><h3>' + esc(o.t[0]) + (items.length && !P.length && !Y.length ? ' <span class="tag red">אין מענה</span>' : '') + '</h3>' +
        o.d.map(function (x) { return '<div class="small">' + esc(x.k.replace(' (*)', '')) + ' · ' + (x.a === 'morim' ? 'מורים' : 'תלמידים') + (x.u ? ' ' + esc(x.u) : '') + ': <b class="n">' + Math.round(x.v) + '</b>' + (x.c != null ? ' · דומים <span class="n">' + Math.round(x.c) + '</span>' : '') + (x.lowN ? ' · פחות מ-10 משיבים' : '') + '</div>'; }).join('') +
        (say.length ? '<p>' + say.join(' ') + '</p>' : '') +
        (Y.length ? '<b class="small">יעדי הוועדה</b><ul class="list">' + Y.map(function (g) { return '<li>' + esc(g.data.text) + ' <span class="muted small">' + hy(g.year) + (g.data.p ? ' · הצעה' : '') + '</span></li>'; }).join('') + '</ul>' : '') +
        (P.length ? '<details class="grp"><summary>תוכניות בסל<span class="c">' + P.length + '</span></summary><div class="in"><ul class="list">' + P.map(li).join('') + '</ul></div></details>' : '') + '</div>';
    }).join('');
    return '<h2 class="section-title">תוכנית העבודה מול האקלים</h2>' +
      '<div class="note">' + (w.below ? 'תחומים שבהם בית הספר נמוך מבתי ספר דומים: ' + T.length + '. ' + (no.length ? 'בלי מענה בתוכנית העבודה: ' + esc(no.join(' · ')) + '.' : items.length ? 'לכולם נמצאה תוכנית או יעד.' : '') : (w.cmp ? 'אין תחום שבו בית הספר נמוך מבתי ספר דומים.' : 'אין השוואה לבתי ספר דומים.') + ' מוצגים התחומים עם הציונים הנמוכים.') +
      (items.length ? '' : ' לבית הספר אין פירוט תוכניות בסל, ולכן נבדקו רק היעדים.') + (goals.length ? '' : ' אין יעדי ועדה.') + '</div>' + body +
      '<p class="small muted">אקלים ' + hy(w.list[0].y) + ', מול תוכניות הסל תשפ"ז ויעדי הוועדה. ההתאמה נעשית לפי מילים בשם התוכנית, בפירוט ובנוסח היעד, ולכן כדאי לבדוק אותה מול בית הספר.</p>';
  }
  function akInsUI() {
    var b = $('#akBtn'), box = $('#akIns'), r = S.schools[S.cur];
    if (!b || !r) return;
    b.onclick = function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open)); box.innerHTML = open ? akInsights(r.sections) : '';
      b.lastChild.textContent = open ? 'סגירת התובנות' : 'תובנות: תוכנית העבודה מול האקלים';
    };
  }
  var AK = { aud: '', unit: '' };
  function aklimUI(s) {
    var rows = s.rows || [];
    var auds = ['morim', 'talmidim', 'pedagogia'].filter(function (a) { return rows.some(function (r) { return r.sub === a; }); });
    rows.forEach(function (r) { if (auds.indexOf(r.sub) < 0) auds.push(r.sub); });
    if (auds.indexOf(AK.aud) < 0) AK.aud = auds[0];
    var draw = function () {
      var mine = rows.filter(function (r) { return r.sub === AK.aud; }).sort(function (a, b) { return b.year - a.year; });
      var units = [];
      mine.forEach(function (r) { if (r.data && r.data.units) Object.keys(r.data.units).forEach(function (u) { if (units.indexOf(u) < 0) units.push(u); }); });
      if (units.length && units.indexOf(AK.unit) < 0) AK.unit = units[0];
      var cards = mine.map(function (r) { var d = r.data || {}; return { year: r.year, r: d, u: d.units ? AK.unit : '', d: d.units ? (d.units[AK.unit] || null) : d }; }).filter(function (c) { return c.d && c.d.dims; });
      var h = '<div class="ctrl"><div class="seg" role="group" aria-label="קהל">' + auds.map(function (a) { return '<button type="button" data-aud="' + esc(a) + '"' + (a === AK.aud ? ' class="on"' : '') + '>' + (AUD[a] || esc(a)) + '</button>'; }).join('') + '</div>' +
        (units.length ? '<div class="seg" role="group" aria-label="יחידה">' + units.map(function (u) { return '<button type="button" data-unit="' + esc(u) + '"' + (u === AK.unit ? ' class="on"' : '') + '>' + esc(u) + '</button>'; }).join('') + '</div>' : '') + '</div>';
      if (!cards.length) { $('#aklimBox').innerHTML = h + stateBox('info', 'טרם מולא', ''); bindAk(); return; }
      var latest = cards[0].d;
      var lowN = cards.some(function (c) { return c.d.lowN; }) || Object.keys(latest.dims).some(function (k) { return latest.dims[k] && latest.dims[k].lowN; });
      h += '<div class="small muted" style="margin-bottom:8px">' + cards.map(function (c) { return hy(c.year) + ': ' + (isNum(c.d.n) ? fmtN(c.d.n) + ' משיבים' + (isNum(c.d.reg) ? ' מתוך ' + fmtN(c.d.reg) + ' רשומים' : '') : 'מספר משיבים לא ידוע'); }).join(' · ') + '</div>';
      if (lowN) h += '<div class="note">פחות מ-10 משיבים. קוראים את הציונים בזהירות.</div>';
      var dimNames = [];
      cards.forEach(function (c) { Object.keys(c.d.dims).forEach(function (k) { if (dimNames.indexOf(k) < 0) dimNames.push(k); }); });
      var flagIdx = {};
      cards.forEach(function (c) { (c.d.flag || []).forEach(function (f) { flagIdx[c.year + '|' + f.dim] = f; }); });
      h += '<div class="card dims">' + dimNames.map(function (k) {
        var cur = latest.dims[k], fNow = flagIdx[cards[0].year + '|' + k];
        var vals = cards.map(function (c) {
          var e = c.d.dims[k], f = flagIdx[c.year + '|' + k];
          if (!e || !isNum(e.v)) return '';
          return '<span' + (f ? ' class="flagged"' : '') + '>' + hy(c.year) + ' <span class="n">' + e.v + '</span>' + (isNum(e.n) ? ' <span class="muted">(' + fmtN(e.n) + ' משיבים)</span>' : '') + '</span>';
        }).filter(Boolean);
        if (cur && isNum(cur.cmp)) vals.push('<span>השוואה <span class="n">' + cur.cmp + '</span></span>');
        var meter = cur && isNum(cur.v) ? '<div class="meter' + (fNow ? ' fl' : '') + '" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, cur.v)) + '%"></i>' + (isNum(cur.cmp) ? '<u style="right:calc(' + Math.max(0, Math.min(100, cur.cmp)) + '% - 1px)"></u>' : '') + '</div>' : '';
        var ft = fNow ? '<span class="tag amber">' + (fNow.why === 'drop' ? 'ירידה של ' + fNow.by + ' מהשנה הקודמת' : 'נמוך ב-' + fNow.by + ' מההשוואה') + '</span>' : '';
        return '<div class="dim"><div class="dn">' + esc(k) + ft + cards.map(function (c) { return edn(c.r, (c.u ? ['units', c.u] : []).concat(['dims', k])); }).join('') + '</div>' + meter + '<div class="vals">' + vals.join('') + '</div></div>';
      }).join('') + '</div>';
      h += '<div class="small muted">השוואה: ' + esc(latest.cmpKind || 'לא צוין') + ' · הקו השחור בפס = ציון ההשוואה. ציון לכל ממד בלבד, בלי ממוצע.</div>';
      $('#aklimBox').innerHTML = h;
      bindAk();
    };
    var bindAk = function () {
      $$('#aklimBox [data-aud]').forEach(function (b) { b.onclick = function () { AK.aud = b.dataset.aud; draw(); }; });
      $$('#aklimBox [data-unit]').forEach(function (b) { b.onclick = function () { AK.unit = b.dataset.unit; draw(); }; });
    };
    draw();
  }

  /* חניכות: השורה השטוחה מההזנה (החודש האחרון שדווח). attPct = אחוז שלם */
  function renderChan(s) {
    var d = (s.rows && s.rows[0] && s.rows[0].data) || {};
    var mo = isNum(d.month) ? String(d.month) : '', ym = mo.length === 6 ? mo.slice(0, 4) + '-' + mo.slice(4) : '';
    var ks = Object.keys(CHAN_LABELS).filter(function (k) { return isNum(d[k]); });
    Object.keys(d).forEach(function (k) { if (k !== 'month' && isNum(d[k]) && ks.indexOf(k) < 0) ks.push(k); });
    if (!ks.length) return stateBox('info', 'טרם מולא', '');
    return '<div class="nums">' + ks.map(function (k) { return '<div class="numc"><div class="t">' + esc(CHAN_LABELS[k] || k) + '</div><div class="v n">' + (k === 'attPct' ? d[k] + '%' : fmtN(d[k])) + '</div>' + edn(d, [k]) + '</div>'; }).join('') + '</div>' +
      '<p class="small muted">' + (ym ? 'לפי ' + heYm(ym) + (s.zero ? ', לא דווחו שעות. ' : ', החודש האחרון שדווח. ') : '') + 'מספרים בלבד, בלי שמות. הפירוט לפי חודש: <a href="#/s/' + esc(String((S.cur || ''))) + '/maarachot/chanichut">מהמערכות · חניכות</a></p>';
  }
  /* ===== נתוני המשרד (rasmi, 11.12.26): חניכות וגמר לאורך השנים. מספרים ושמות מגמות בלבד, בלי אנשים =====
     sub: chanichut (דוח R768, ממוצע חודשי אוקטובר–יוני) · zakaut (סיכום מבחני גמר) · grades (ניתוח ציונים). pct/p60 = אחוז שלם */
  var RASMI_SRC = { chanichut: 'דוח חניכות R768 של המשרד', zakaut: 'סיכום מבחני גמר', grades: 'ניתוח ציונים' };
  var RS = { y: '' };
  function rasmiBy(s) {
    var by = { chanichut: {}, zakaut: {}, grades: {} };
    ((s && s.rows) || []).forEach(function (r) { if (r.data && by[r.sub]) by[r.sub][r.year] = r; });
    return by;
  }
  function rsCell(v, kind) {
    if (!isNum(v)) return '<td class="muted">—</td>';
    var t = kind === 'p' ? Math.round(v) + '%' : kind === 'd' ? v.toLocaleString('he-IL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : fmtN(Math.round(v));
    return '<td class="n">' + t + '</td>';
  }
  function rsYears(have, from, to) {
    var out = have.slice();
    for (var y = from; y <= to; y++) if (out.indexOf(String(y)) < 0) out.push(String(y));
    return out.sort();
  }
  function rsTable(cols, rows) {
    return '<div class="tscroll"><table class="mt fit"><thead><tr><th>שנה</th>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  /* כמה מקורות באותה טבלה (זכאות תשפ"ו מדוח R568, 15.12.26): כל מקור עם השנים שלו */
  function rsSrc(by, sub, extra) {
    var ys = Object.keys(by[sub]).sort(), g = [];
    ys.forEach(function (y) { var s = by[sub][y].src || RASMI_SRC[sub], last = g[g.length - 1]; if (last && last.s === s) last.ys.push(y); else g.push({ s: s, ys: [y] }); });
    var t = !g.length ? RASMI_SRC[sub] : g.length === 1 ? g[0].s : g.map(function (x) { return x.s + ' (' + hy(x.ys[0]) + (x.ys.length > 1 ? '–' + hy(x.ys[x.ys.length - 1]) : '') + ')'; }).join('; ');
    return esc(t) + (extra ? ' · ' + extra : '');
  }
  /* שורת תשפ"ז מהמקטע "חניכות" (ההזנה החיה): החודש האחרון שדווח, לא ממוצע שנתי */
  function rsLive(live) {
    var d = live && live.state === 'ok' && live.rows && live.rows[0] && live.rows[0].data;
    if (!d || !isNum(d.learners) || !d.learners) return null;
    var mo = isNum(d.month) ? String(d.month) : '', ym = mo.length === 6 ? mo.slice(0, 4) + '-' + mo.slice(4) : '';
    var y = ym ? Number(ym.slice(0, 4)) + (Number(ym.slice(5)) >= 9 ? 3761 : 3760) : 5787;
    var inn = isNum(d.employedIn) ? d.employedIn : null, out = isNum(d.employedOut) ? d.employedOut : null;
    var emp = inn == null && out == null ? null : (inn || 0) + (out || 0);
    return { y: y, ym: ym, zero: !!live.zero, learners: d.learners, emp: emp, pct: emp == null ? null : 100 * emp / d.learners, inn: inn, out: out };
  }
  function megTable(r) {
    var list = (r && r.data && Array.isArray(r.data.megamot)) ? r.data.megamot : [];
    if (!list.length) return '<p class="small muted">אין פירוט מגמות לשנה הזו.</p>';
    return '<div class="tscroll"><table class="mt fit"><thead><tr><th>מגמה</th><th>לומדים</th><th>מועסקים</th><th>% מועסקים</th></tr></thead><tbody>' +
      list.map(function (m) { return '<tr><th class="mg">' + esc(m[0]) + edn(r.data, ['megamot', list.indexOf(m)]) + '</th>' + rsCell(m[2]) + rsCell(m[3]) + rsCell(m[4], 'p') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  /* interactive: בדף המקטע יש פירוט מגמות מקופל עם בחירת שנה. בסיכום (להדפסה) רק שתי הטבלאות */
  /* חניכות בסיכום בית הספר (מיטל, 15.12.26): רק השורה התחתונה. לומדים (י"א–י"ב), % תעסוקה, מועסקים בחוץ ובבית הספר,
     מהחודש האחרון שדווח במערכת החניכות (ואם אין, מהשנה האחרונה בדוח המשרד). חלוקה לפי מגמות: רק בדוח המשרד R768 */
  function chanBottom(sc, live, rasmi, noMeg) {
    if (sc.noChanichut) return stateBox('info', 'לא בחניכות', '');
    var by = rasmiBy(rasmi), ys = Object.keys(by.chanichut).sort(), lr = ys.length ? by.chanichut[ys[ys.length - 1]] : null, lv = rsLive(live), b = null, src = '';
    if (lv) { b = { n: lv.learners, pct: lv.pct, out: lv.out, inn: lv.inn }; src = 'מערכת החניכות' + (lv.ym ? ', ' + heYm(lv.ym) + (live.zero ? ' (לא דווחו שעות)' : ' (החודש האחרון שדווח)') : ''); }
    else if (lr) { var d = lr.data; b = { n: d.learners, pct: d.pct, out: d.out, inn: d['in'] }; src = (lr.src || RASMI_SRC.chanichut) + ', ' + hy(lr.year) + ' (ממוצע חודשי)'; }
    if (!b) return stateBox('info', 'אין עדיין נתון', '');
    var c = function (t, v) { return '<div class="numc"><div class="t">' + esc(t) + '</div><div class="v n">' + v + '</div></div>'; };
    var h = '<div class="nums n5">' + c('לומדים בי"א–י"ב', isNum(b.n) ? fmtN(Math.round(b.n)) : '—') + c('אחוז תעסוקה', isNum(b.pct) ? Math.round(b.pct) + '%' : '—') +
      c('מועסקים מחוץ לבית הספר', isNum(b.out) ? fmtN(Math.round(b.out)) : '—') + c('מועסקים בבית הספר', isNum(b.inn) ? fmtN(Math.round(b.inn)) : '—') + c('נוכחות כללית השנה', live && live.att ? Math.round(100 * live.att.p / live.att.t) + '%' : '—') + '</div>' +
      '<p class="src rs-src">מקור: ' + esc(src) + (live && live.att ? '. נוכחות כללית: החודשים שדווחו, מתחילת השנה עד ' + heYm(live.att.to) : '') + '.</p>';
    return noMeg ? h : h + chanMeg(rasmi, true);
  }
  /* מקטע החניכות בתיק, כמו במצגת של בתי הספר האדומים (מיטל, 24.12.26): שורה תחתונה, פירוט לפי חודש, לאורך השנים, לפי מגמה */
  function chanSchool(sc, secs) {
    var c = (msIndex(secs.maarachot).chanichut || {}).data, meg = chanMeg(secs.rasmi);
    return chanBottom(sc, secs.chanichut, secs.rasmi, true) + (c ? chanMonths(c) : '') +
      '<h2 class="section-title">לאורך השנים</h2>' + chanYears(rasmiBy(secs.rasmi), rsLive(secs.chanichut)) + (meg ? '<h2 class="section-title">לפי מגמה</h2>' + meg : '');
  }
  /* הגמר כמו בשקף של בתי הספר האדומים (מיטל, 24.12.26). משמש את מקטע הגמר ואת המצגת */
  function gmarBlock(rasmi, sc, live) { return zakautHead(rasmi, sc) + '<div class="zak">' + renderRasmi(rasmi, sc, live, false, true) + '</div>'; }
  function chanMeg(rasmi, head) {
    var by = rasmiBy(rasmi).chanichut;
    var mr = Object.keys(by).sort().reverse().map(function (y) { return by[y]; }).filter(function (r) { return Array.isArray(r.data.megamot) && r.data.megamot.length; })[0];
    return mr ? (head ? '<h3 class="sum-sub">לפי מגמה · ' + hy(mr.year) + '</h3>' : '') + megTable(mr) + '<p class="src rs-src">מקור: ' + esc(mr.src || RASMI_SRC.chanichut) + ', ' + hy(mr.year) + ' (ממוצע חודשי).' + (head ? ' במערכת החניכות אין עדיין פירוט לפי מגמה.' : '') + '</p>' : '';
  }
  /* חניכות לאורך השנים: שנים קבועות (תשפ"ג–תשפ"ו): שנה בלי נתון = שורה עם "—", לא נעלמת. lv = השורה החיה של תשפ"ז */
  function chanYears(by, lv) {
    var cys = Object.keys(by.chanichut).sort();
    var rows = rsYears(cys, 5783, 5786).map(function (y) {
      var d = by.chanichut[y] ? by.chanichut[y].data : {};
      return '<tr><th>' + hy(y) + edn(d) + '</th>' + rsCell(d.learners) + rsCell(d.emp) + rsCell(d.pct, 'p') + rsCell(d['in']) + rsCell(d.out) + '</tr>';
    });
    if (lv) rows.push('<tr class="live"><th>' + hy(lv.y) + ' <span class="tag green">חי</span></th>' + rsCell(lv.learners) + rsCell(lv.emp) + rsCell(lv.pct, 'p') + rsCell(lv.inn) + rsCell(lv.out) + '</tr>');
    return rsTable(['לומדים', 'מועסקים', '% מועסקים', 'בתוך ביה"ס', 'מחוץ לביה"ס'], rows) +
      '<p class="src rs-src">מקור: ' + (cys.length ? rsSrc(by, 'chanichut', 'ממוצע חודשי אוקטובר–יוני, חודש שלא דווח לא נספר') : '') +
      (lv ? (cys.length ? '. ' : '') + hy(lv.y) + ' (חי): מערכת החניכות' + (lv.ym ? ', ' + heYm(lv.ym) + (lv.zero ? ', לא דווחו שעות' : ', החודש האחרון שדווח') : '') : '') + '.</p>';
  }
  /* הדגשת הזכאות בשקף הגמר (מיטל, 21.12.26): האחוז של השנה האחרונה בגדול, מול כלל בתי הספר. עמודת "% זכאות" מודגשת ב-CSS (.zak) */
  function zakautHead(rasmi, sc) {
    var z = rasmiBy(rasmi).zakaut, y = Object.keys(z).filter(function (k) { return isNum(z[k].data.pct); }).sort().pop();
    if (!y) return '';
    var v = Math.round(z[y].data.pct), a = GMAR_ALL[y] ? Math.round(100 * GMAR_ALL[y][1] / GMAR_ALL[y][0]) : null, d = z[y].data, sm = gmarSim(sc.sector, y);
    return '<div class="zakh ' + gmarCls(v, sm) + '"><span class="v n">' + v + '%' + cmpMark(v, sm) + '</span><span class="tt"><b>זכאות לתעודת גמר · ' + hy(y) + (/חלקי/.test(String(z[y].src || '')) ? ' · נתון חלקי' : '') + '</b><span>' +
      (isNum(d.zakaim) && isNum(d.lomdim) ? fmtN(d.zakaim) + ' זכאים מתוך ' + fmtN(d.lomdim) + ' לומדים' : '') + (sm != null ? ' · <b>בתי ספר דומים (מגזר ' + esc(sc.sector) + ') ' + sm + '%</b>' : '') + (a != null ? ' · כלל בתי הספר ' + a + '%' : '') + '</span></span></div>';
  }
  /* שקף "מדדי צמיחה והתמדה" (מיטל, 15.12.26) — כמו בשקף של הוועדה המלווה (pedagogia vaada/deck.js metricsSlide), מאותם נתונים (oz6r1).
     g: לומדים תשפ"ז, תשפ"ו, תשפ"ה, תשפ"ד, ממוצע 3 שנים שקדמו, יחס צמיחה. p: מתחילים/מסיימים/שיעור לשני מחזורים, יחס התמדה.
     יחס הצמיחה כערך מוחלט ("המינוס בטעות"). 0 = בית הספר עוד לא פעל, תא ריק. יחס התמדה רק כשיש שני מחזורים */
  function metricsSlide(s, semel, net) {
    var r = ((s && s.rows) || []).filter(function (x) { return x.sub === 'oz6r1' && x.data; })[0];
    if (!r || (!r.data.g && !r.data.p)) return '';
    var n0 = function (x) { return isNum(x) && x !== 0 ? fmtN(x) : ''; };
    var pc = function (x) { return isNum(x) ? Math.round(Math.abs(x) * 100) + '%' : ''; };
    var g = r.data.g, p = r.data.p, h = '';
    if (g) h += '<h3 class="sum-sub">מדד צמיחה / יציבות</h3><div class="tscroll"><table class="mt fit"><thead><tr><th></th><th>תשפ"ד</th><th>תשפ"ה</th><th>תשפ"ו</th><th>תשפ"ז</th><th>ממוצע 3 שנים שקדמו</th><th>יחס צמיחה / יציבות</th></tr></thead><tbody>' +
      '<tr><th>מספר לומדים</th><td class="n">' + n0(g[3]) + '</td><td class="n">' + n0(g[2]) + '</td><td class="n">' + n0(g[1]) + '</td><td class="n">' + n0(g[0]) + '</td><td class="n">' + n0(g[4]) + '</td><td class="n"><b>' + (g[4] ? pc(g[5]) : '') + '</b></td></tr></tbody></table></div>';
    var who = avgWho(semel, net);
    if (g && g[4] && isNum(g[5])) h += '<h3 class="sum-sub">צמיחה / יציבות מול הממוצע</h3><div class="tscroll"><table class="mt fit"><thead><tr><th></th><th>בית הספר</th>' + avgHeads(who) + '</tr></thead><tbody>' +
      '<tr><th>תשפ"ז מול ממוצע 3 השנים שקדמו</th>' + schoolTd(g[5], gAvg('nat'), gWords(g[5])) + avgTds(g[5], who, gAvg, true) + '</tr></tbody></table></div>';
    if (p) {
      var rows = [];
      if (p[0]) rows.push(['מחזור תשפ"ג (מסיימים תשפ"ה)', p[0], p[1], p[2], 0]);
      if (p[3]) rows.push(['מחזור תשפ"ד (מסיימים תשפ"ו)', p[3], p[4], p[5], 1]);
      if (rows.length) {
        h += '<h3 class="sum-sub">מדד התמדה</h3><div class="tscroll"><table class="mt fit"><thead><tr><th></th><th>מספר מתחילים</th><th>מספר מסיימים</th><th>שיעור התמדה</th>' + avgHeads(who) + '</tr></thead><tbody>' +
          rows.map(function (x) { return '<tr><th>' + esc(x[0]) + (rows.length === 1 ? '*' : '') + '</th><td class="n">' + fmtN(x[1]) + '</td><td class="n">' + fmtN(x[2]) + '</td>' + schoolTd(x[3], pAvg('nat', x[4]), pc(x[3])) + avgTds(x[3], who, function (k) { return pAvg(k, x[4]); }) + '</tr>'; }).join('') +
          (rows.length === 2 ? '<tr><th>יחס התמדה</th><td></td><td></td>' + schoolTd(p[6], pAvg('nat', null), pc(p[6])) + avgTds(p[6], who, function (k) { return pAvg(k, null); }) + '</tr>' : '') + '</tbody></table></div>' + (rows.length === 1 ? '<p class="small muted">' + ONE_NOTE + '</p>' : '');
      }
    }
    return h ? h + edn(r.data) + '<p class="src rs-src">מקור: ' + esc(r.src || 'מדדי צמיחה והתמדה') + ' · כמו בשקף של הוועדה המלווה.</p>' : '';
  }
  function renderRasmi(s, sc, live, interactive, gmarOnly) {
    var by = rasmiBy(s), lv = sc.noChanichut ? null : rsLive(live);
    var cys = Object.keys(by.chanichut).sort(), gys = Object.keys(by.zakaut).concat(Object.keys(by.grades)).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort();
    if (!gmarOnly && !cys.length && !gys.length && !lv) return sc.noChanichut ? stateBox('info', 'לא בחניכות', 'בית הספר לא משתתף בתוכנית החניכות. אין נתוני גמר במקור.') : stateBox('info', 'טרם מולא', 'אין לבית הספר נתונים בדוחות המשרד.');
    var hd = function (t) { return interactive ? '<h2 class="section-title">' + esc(t) + '</h2>' : '<h3 class="sum-sub">' + esc(t) + '</h3>'; };
    var h = gmarOnly ? '' : hd('חניכות לאורך השנים');
    if (gmarOnly) h += '';
    else if (sc.noChanichut) h +=stateBox('info', 'לא בחניכות', 'בית הספר לא משתתף בתוכנית החניכות.');
    else if (!cys.length && !lv) h += '<p class="small muted">אין נתוני חניכות בדוח המשרד.</p>';
    else {
      h += chanYears(by, lv);
      if (interactive && cys.length) {
        var withMeg = cys.filter(function (y) { var d = by.chanichut[y].data; return Array.isArray(d.megamot) && d.megamot.length; });
        if (withMeg.length) {
          if (withMeg.indexOf(RS.y) < 0) RS.y = withMeg[withMeg.length - 1];
          h += '<details class="grp rs-meg"><summary>פירוט לפי מגמה<span class="c">שנה אחת בכל פעם</span></summary><div class="in">' +
            '<div class="ctrl"><div class="seg" role="group" aria-label="שנה">' + withMeg.map(function (y) { return '<button type="button" data-rsy="' + esc(y) + '"' + (y === RS.y ? ' class="on"' : '') + '>' + hy(y) + '</button>'; }).join('') + '</div></div>' +
            '<div id="rsMeg">' + megTable(by.chanichut[RS.y]) + '</div></div></details>';
        }
      }
    }
    if (!gmarOnly) h += hd('גמר לאורך השנים');
    if (!gys.length && !gmarOnly) h += '<p class="small muted">אין נתוני גמר בדוחות המשרד.</p>';
    else {
      h += rsTable(['לומדים', 'נבחנים', 'זכאים', '% זכאות', '% זכאות בדומים', 'ממוצע ציונים', '% ציון 60 ומעלה'], rsYears(gys, 5782, 5786).map(function (y) {
        var z = by.zakaut[y] ? by.zakaut[y].data : {}, g = by.grades[y] ? by.grades[y].data : {};
        return '<tr><th>' + hy(y) + (edn(z) || edn(g)) + '</th>' + rsCell(z.lomdim) + rsCell(z.nivchanim) + rsCell(z.zakaim) + rsCell(z.pct, 'p').replace('class="n"', 'class="n ' + gmarCls(z.pct, gmarSim(sc.sector, y)) + '"') + rsCell(gmarSim(sc.sector, y), 'p') + rsCell(g.avg, 'd') + rsCell(g.p60, 'p') + '</tr>';
      }));
      h += '<p class="src rs-src">מקור: ' + rsSrc(by, 'zakaut', 'לומדים בפעולות מסיימות, נבחנים וזכאים לתעודת גמר; % זכאות = זכאים מתוך לומדים; דומים = כל הזכאים מתוך כל הלומדים בבתי הספר באותו מגזר') + '. ' + rsSrc(by, 'grades', 'ממוצע הציונים ואחוז הציונים 60 ומעלה') + '.</p>';
    }
    return h;
  }
  function rasmiUI(s) {
    var by = rasmiBy(s);
    $$('#secBody [data-rsy]').forEach(function (b) {
      b.onclick = function () {
        RS.y = b.dataset.rsy;
        $$('#secBody [data-rsy]').forEach(function (x) { x.classList.toggle('on', x.dataset.rsy === RS.y); });
        $('#rsMeg').innerHTML = megTable(by.chanichut[RS.y]);
      };
    });
  }
  function renderNumbers(s, labels, note) {
    var d = (s.rows && s.rows[0] && s.rows[0].data) || {};
    var ks = Object.keys(d).filter(function (k) { return isNum(d[k]); });
    if (!ks.length) return stateBox('info', 'טרם מולא', '');
    return '<div class="nums">' + ks.map(function (k) { return '<div class="numc"><div class="t">' + esc(labels[k] || k) + '</div><div class="v n">' + fmtN(d[k]) + '</div></div>'; }).join('') + '</div>' + (note ? '<p class="small muted">' + esc(note) + '</p>' : '');
  }

  function renderHatmada(s) {
    var rows = s.rows || [];
    var per = rows.filter(function (r) { return r.sub === 'persist' && r.data; }).sort(function (a, b) { return b.year - a.year; });
    var sum = rows.filter(function (r) { return r.sub === 'summary' && r.data; })[0];
    /* המדדים מהקובץ החדש (oz6r1), אותם מספרים כמו ברשימה ובמצגת; שורת הסיכום הישנה רק כשאין (מיטל, 24.12.26) */
    var oz = rows.filter(function (r) { return r.sub === 'oz6r1' && r.data; })[0];
    if (oz) {
      var og = oz.data.g, op = oz.data.p, live = !!(og && og[4]), one = !!(op && !(op[0] && op[3]));
      sum = live || op ? { year: oz.year, data: { one: one, ratio: op ? (!one ? op[6] : op[0] ? op[2] : op[3] ? op[5] : null) : null, growth: live ? og[5] : null, avg3: live ? og[4] : null } } : null;
    }
    var h = neshiraTable(s);
    /* יחס ההתמדה = ממוצע שני מחזורים. עם מחזור אחד בלבד (כמו מסעדה) הקובץ ממצע עם 0, ולכן קו (מיטל, 24.12.26) */
    if (sum) {
      var d = sum.data;
      h += (h ? '<h2 class="section-title">התמדה ויציבות</h2>' : '') + '<div class="nums">' +
        (isNum(d.ratio) ? '<div class="numc"><div class="t">יחס התמדה</div><div class="v n">' + (d.one ? fmtPct(d.ratio) + '*' : per.filter(function (r) { return r.data.starters > 0; }).length > 1 ? fmtPct(d.ratio) : '—') + '</div></div>' : '') +
        (isNum(d.growth) ? '<div class="numc"><div class="t">יחס צמיחה / יציבות</div><div class="v">' + growthText(d.growth) + '</div></div>' : '') +
        (isNum(d.avg3) ? '<div class="numc"><div class="t">ממוצע 3 השנים הקודמות</div><div class="v n">' + fmtN(d.avg3) + '</div></div>' : '') +
        '</div><p class="small muted">' + hy(sum.year) + ' · כפי שבקובץ מדדי ההתמדה והיציבות.' + (d.one ? ' ' + ONE_NOTE + '.' : '') + '</p>' + (oz ? edn(oz.data) : '');
    }
    if (per.length) {
      h += '<h2 class="section-title">התמדה לפי מחזור</h2><div class="card"><ul class="list">' + per.map(function (r) {
        var d = r.data;
        return '<li><b>מחזור ' + esc(d.cohort || hy(r.year)) + '</b><div class="small">התחילו <span class="n">' + fmtN(d.starters) + '</span> · סיימו <span class="n">' + fmtN(d.finishers) + '</span>' + (isNum(d.rate) ? ' · התמדה <b class="n">' + fmtPct(d.rate) + '</b>' : '') + '</div>' + edn(d) + '</li>';
      }).join('') + '</ul></div>';
    }
    return h || renderGeneric(s);
  }

  function renderYeadim(s) {
    var by = {};
    (s.rows || []).forEach(function (r) { if (r.data && r.data.text) (by[r.year] = by[r.year] || []).push(r); });
    var ys = Object.keys(by).sort().reverse();
    if (!ys.length) return stateBox('info', 'טרם מולא', '');
    return ys.map(function (y) {
      var list = by[y].sort(function (a, b) { return Number(a.sub) - Number(b.sub); });
      /* תשפ"ז (מיטל, 24.12.26): הצעות להחלטות מהדוח, p=1 עד שהמנהל.ת מאשרים. m = מדד הצלחה, w = מועד */
      var pr = list.some(function (r) { return r.data.p; });
      return '<h2 class="section-title">' + hy(y) + ' · ' + list.length + (pr ? ' הצעות להחלטה' : ' יעדים') + '</h2>' + (pr ? '<p class="small muted">הצעות לפי מה שנכתב במעגל. עוד לא אושרו.</p>' : '') + '<div class="card">' + list.map(function (r, i) {
        return '<div class="goal"><span class="no">' + (i + 1) + '</span><p>' + esc(r.data.text) + (r.data.m ? '<span class="gm"><b>מדד הצלחה:</b> ' + esc(r.data.m) + '</span>' : '') + (r.data.w ? '<span class="gm"><b>מועד:</b> ' + esc(r.data.w) + '</span>' : '') + edn(r.data) + '</p></div>';
      }).join('') + '</div>';
    }).join('');
  }

  function renderSal(s) {
    var r = (s.rows || [])[0], d = r && r.data || {};
    var stc = /^מאושר$/.test(d.status || '') ? 'green' : /אין סל/.test(d.status || '') ? 'red' : 'amber';
    return '<div class="card"><div class="small muted">' + (r ? hy(r.year) : '') + '</div><div style="margin:6px 0 10px">' + (d.status ? '<span class="tag ' + stc + '" style="font-size:.9rem">' + esc(d.status) + '</span>' : empty()) + edn(d, ['status']) + '</div><dl class="kv">' +
      '<dt>תלמידים בסל</dt><dd class="n">' + (isNum(d.students) ? fmtN(d.students) : empty()) + edn(d, ['students']) + '</dd>' +
      '<dt>תלמידים מאושרים</dt><dd class="n">' + (isNum(d.approved) ? fmtN(d.approved) : empty()) + edn(d, ['approved']) + '</dd>' +
      '<dt>הסכום שהתבקש</dt><dd class="n">' + (isNum(d.requested) ? fmtMoney(d.requested) : empty()) + edn(d, ['requested']) + '</dd>' +
      '<dt>הסכום הצפוי</dt><dd class="n">' + (isNum(d.expected) ? fmtMoney(d.expected) : empty()) + edn(d, ['expected']) + '</dd>' +
      '<dt>בדיקת החישוב</dt><dd>' + val(d.calc) + edn(d, ['calc']) + '</dd>' +
      '<dt>מוכן לתשלום</dt><dd>' + (d.payOk === 1 ? '<span class="tag green">החישוב תקין והסל מאושר</span>' : d.payOk === 0 ? '<span class="tag grey">עוד לא</span>' : empty()) + '</dd>' +
      '</dl></div><div id="salBox"></div>';
  }
  /* ----- סל התוכניות (מיטל, 27.12.26): הלוח המשותף עם דף המנהלים (../sal/sal-ui.js). עד שהתוכניות הועתקו לשרת: התצוגה הקודמת ----- */
  /* התוכניות הועתקו לשרת ב-28.12.26. להחזרה לאדמין בלבד: SAL_LIVE = false */
  var SAL_LIVE = !(location.hostname === '127.0.0.1' && location.search === '?salLive=0');   /* נפתח למפקחים ולמטה באישור מיטל, 28.12.26 */
  function salOn() { return seesTehuda() && (SAL_LIVE || (!!S.me && S.me.admin === true)); }
  function salBoard(s, sc) {
    var box = $('#salBoard');
    var old = function () { if ($('#salOld')) $('#salOld').open = true; if (s.state === 'ok') salUI(s); };
    if (!box) return;
    if (!salOn()) return old();
    box.innerHTML = '<div class="loading">טוען…</div>';
    api('salView', Object.assign({ semel: sc.semel }, asArg())).then(function (r) {
      if (!box.isConnected) return;
      if (!r.ok) { box.innerHTML = ''; return old(); }
      SalUI.board(box, r, function (a, d) { return api(a, Object.assign({}, asArg(), d)); }, { reload: function () { salBoard(s, sc); } });
    }).catch(function () {});
  }
  var SA = { tab: 'all', sup: '', more: false };
  /* #/sal/ishur/<סמל>: הסיכום לאישור, מהמייל. מי שיש לו.ה גם מבט מטה וגם מבט מפקח רואה כאן כמפקח.ת, אחרת אין כפתורי אישור */
  function salSumView(semel) {
    sideMenu({ page: 'sal' });
    var as = (S.me.views || []).some(function (v) { return v.role === 'mefakeach'; }) ? { as: 'mefakeach' } : asArg();
    return api('salView', Object.assign({ semel: semel }, as)).then(function (r) {
      if (r.ok || as.as === S.as) return r;
      as = asArg(); return api('salView', Object.assign({ semel: semel }, as));
    }).then(function (r) {
      if (!r.ok) throw r;
      APP.innerHTML = '<a class="back" href="#/sal">' + ic('back') + 'כל הסלים</a><div class="page-head"><h1>סל התוכניות: ' + esc(r.school.name) + '</h1><div class="meta">סיכום מה שבית הספר כתב</div></div><div id="salSum"></div>';
      SalUI.summary($('#salSum'), r, function (a, d) { return api(a, Object.assign({}, as, d)); }, { reload: function () { salSumView(semel); } });
      window.scrollTo(0, 0);
    });
  }
  function salAllView(tab) {
    SA.tab = tab === 'none' ? 'none' : 'all';
    sideMenu({ page: tab === 'none' ? 'sal/none' : 'sal' });
    return api('salAll', asArg()).then(function (r) {
      if (!r.ok) throw r;
      var U = SalUI, box;
      var item = function (x) {
        var t = '<div class="sm-h"><div class="sm-t"><h3><a href="#/s/' + esc(x.semel) + '/sal">' + esc(x.school) + '</a></h3>';
        if (x.kind === 'req') return '<article class="sm-p wait" data-q="' + esc(x.semel) + '">' + t + '<p>' + esc(x.n) + ' · ' + esc(U.compName(x.k)) + (x.type === 'new' ? ' · תוכנית חדשה' : '') + '</p></div></div>' + U.diff(x) + (x.reason ? '<p>' + esc(x.reason) + '</p>' : '') + '<div class="small muted">' + esc(x.by) + ' · ' + U.date(x.at) + '</div>' + U.decide(x) + '</article>';
        var sp = x.stage.sup;
        return '<article class="sm-p wait">' + t + '<p>' + (x.kind === 'exec' ? 'אישור הביצוע בסל התוכניות' : x.kind === 'sup' ? (x.stage && r.schools.some(function (s) { return s.semel === x.semel && s.exec && s.exec.state === 'wait'; }) ? 'אישור הביצוע והמעבר לשלב ב\'' : 'מעבר לשלב ב\' בסל התוכניות') : 'אישור הפעימה השנייה (35%)') + '</p></div><div class="sm-c">' + U.pct(x.sum.pct) + '</div></div>' + U.meter(x.sum) +
          '<p class="small">' + U.did(x.sum) + ' ' + U.nis(x.sum.done) + ' מתוך ' + U.nis(x.sum.base) + '</p>' +
          (x.kind === 'final' && sp ? '<div class="sm-note"><b>אושר בפיקוח הפדגוגי:</b> ' + esc(sp.name) + ' · <span class="n">' + U.date(sp.at) + '</span> · <span class="n">' + U.pct(sp.pct) + '</span> ביצוע' + (sp.note ? '<br>' + esc(sp.note) : '') + '</div>' : '') +
          (x.stage.finBack ? '<div class="sm-note warn"><b>חזר להשלמה:</b> ' + esc(x.stage.finBack.note) + '</div>' : '') + '<div class="btns"><a class="btn" href="' + (x.kind === 'final' ? '#/s/' + esc(x.semel) + '/sal' : '#/sal/ishur/' + esc(x.semel)) + '">' + (x.kind === 'final' ? 'לצפייה ולאישור' : 'לסיכום ולאישור') + '</a></div></article>';
      };
      var draw = function () {
        var sups = {}; r.schools.forEach(function (s) { s.sups.forEach(function (x) { sups[x] = 1; }); });
        var supL = Object.keys(sups).sort(), all = r.schools.filter(function (s) { return !SA.sup || s.sups.indexOf(SA.sup) > -1; });
        var tot = all.reduce(function (a, s) { a.base += s.sum.base; a.done += s.sum.done; a.nProc += s.sum.nProc || 0; return a; }, { base: 0, done: 0, nProc: 0 }); tot.pct = tot.base ? tot.done / tot.base : 0;
        var gate = all.filter(function (s) { return s.stage.gate; }).length, fin = all.filter(function (s) { return s.stage.state === 'done'; }).length, none = all.filter(function (s) { return !s.started; });
        var h = '<div class="page-head"><h1>סל תוכניות</h1><div class="meta">' + esc(r.view.label) + ' · ' + (r.schools.length === 1 ? 'בית ספר אחד' : r.schools.length + ' בתי ספר') + '</div></div>';
        if (r.view.role === 'mefakeach' || r.fin) {
          h += '<h2 class="section-title">בקשות לאישורך' + (r.inbox.length ? ' (' + r.inbox.length + ')' : '') + '</h2>';
          var vis = SA.more ? r.inbox : r.inbox.slice(0, 3);
          h += r.inbox.length ? '<div class="sm-list" id="salIn" style="margin-top:12px">' + vis.map(item).join('') + '</div>' + (vis.length < r.inbox.length ? '<div class="btns"><button type="button" class="btn ghost" id="saMore">הצגת כל הבקשות (' + r.inbox.length + ')</button></div>' : '') : '<p class="muted">אין כרגע בקשות לאישורך.</p>';
        }
        h += '<h2 class="section-title">מבט על: ניצול הסל בבתי הספר</h2><div class="pstats">' +
          '<div class="pstat"><span class="t">' + (tot.nProc ? 'בוצע ובתהליך' : 'בוצע') + ' מכל הסלים</span><span class="v n">' + U.pct(tot.pct) + '</span>' + U.meter(tot, 1) + '<span class="hint">' + U.nis(tot.done) + ' מתוך ' + U.nis(tot.base) + '</span></div>' +
          stat('הגיעו ל-30%', gate, all.length, '', '') + stat('הפעימה השנייה אושרה', fin, all.length, '', '') + stat('עוד לא התחילו', none.length, all.length, 'k-flag', '') + '</div>';
        h += '<div class="ctrl"><div class="seg" role="group" aria-label="תצוגה"><button type="button" data-sa="all"' + (SA.tab === 'all' ? ' class="on"' : '') + '>כל בתי הספר</button><button type="button" data-sa="none"' + (SA.tab === 'none' ? ' class="on"' : '') + '>עוד לא התחילו (' + none.length + ')</button></div>' +
          (supL.length > 1 ? '<select id="saSup" aria-label="מפקח/ת"><option value="">כל המפקחים</option>' + supL.map(function (x) { return '<option' + (SA.sup === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') + '</div>';
        if (SA.tab === 'none') h += whoMissing('עוד לא התחילו', none.map(function (s) { return { s: s, note: s.sups.join(', ') }; }));
        else h += '<div class="sm-rows">' + all.slice().sort(function (a, b) { return b.sum.pct - a.sum.pct || (a.name < b.name ? -1 : 1); }).map(function (s) {
          return '<a class="sm-row" href="#/s/' + esc(s.semel) + '/sal"><b>' + esc(s.name) + '</b><span class="p n">' + U.pct(s.sum.pct) + '</span>' + U.meter(s.sum, 1) + '<span class="amt">' + U.nis(s.sum.done) + ' מתוך ' + U.nis(s.sum.base) + (s.sum.n ? '' : ' · אין עדיין תוכניות') + '</span><span class="tags">' + (s.started ? U.stateTag(s.stage) + (s.exec && s.stage.state !== 'fix' ? U.execTag(s.exec, s.sum) : '') : '<span class="tag grey">עוד לא התחילו</span>') + (s.open ? '<span class="tag amber">' + (s.open === 1 ? 'בקשת שינוי אחת' : s.open + ' בקשות שינוי') + '</span>' : '') + '</span></a>';
        }).join('') + '</div>';
        APP.innerHTML = h;
        if ($('#saMore')) $('#saMore').onclick = function () { SA.more = true; draw(); };
        if ($('#saSup')) $('#saSup').onchange = function () { SA.sup = this.value; draw(); };
        $$('[data-sa]').forEach(function (b) { b.onclick = function () { SA.tab = b.dataset.sa; var pg = SA.tab === 'none' ? 'sal/none' : 'sal'; history.replaceState(null, '', '#/' + pg); sideMenu({ page: pg }); draw(); }; });
        $$('[data-copy]').forEach(function (b) { b.onclick = function () { var t = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('הרשימה הועתקה'); }, function () { window.prompt('להעתקה:', t); }); }; });
        box = $('#salIn'); if (!box) return;
        var go = function (el, d, okT) {
          var semel = el.closest('[data-q]').dataset.q; $$('button', box).forEach(function (b) { b.disabled = true; });
          api('salDecide', Object.assign({ semel: semel }, asArg(), d)).then(function (x) { toast(x.ok ? okT : U.errText(x)); return api('salAll', asArg()); }).then(function (n) { if (n.ok) r = n; if (box.isConnected) { var y = window.pageYOffset; draw(); window.scrollTo(0, y); } }).catch(function () {});
        };
        box.onclick = function (e) {
          var b = e.target.closest('[data-act]'); if (!b) return;
          if (b.dataset.act === 'yes') go(b, { id: b.dataset.req, yes: true }, 'השינוי אושר, ובית הספר יקבל מייל');
          else { var f = b.closest('.sm-p').querySelector('form'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('textarea').focus(); }
        };
        box.onsubmit = function (e) { e.preventDefault(); go(e.target, { id: e.target.dataset.req, yes: false, note: e.target.querySelector('textarea').value }, 'ההערה נשלחה לבית הספר'); };
      };
      draw(); window.scrollTo(0, 0);
    });
  }
  /* ----- התוכניות בסל לפי רכיב (מיטל, 24.12.26): רכיב אחד בכל פעם. items מגיע מהמעגל עם הסימונים של המנהל.ת:
     dn ביצוע (y/p/n/w; p = התחיל ונמצא בתהליך, נספר עם שבוצעו) · ok הצלחה (רק כשבוצע) · go ממשיכים לתשפ"ח. c חסר = לא צוין סכום ----- */
  var SAL_COMP = [['a', 'מקצוע וחניכות', 35, ''], ['t', 'ייעוצי-טיפולי', 20, 'פיתוח חוסן ומיטביות, מניעת התנהגויות סיכון וטיפוח אקלים'], ['p', 'פדגוגיה חדשנית', 25, ''], ['h', 'חברתי-ערכי', 20, '']];
  var SAL_TXT = { dn: { y: ['בוצע', 'green'], p: ['התחיל ונמצא בתהליך', 'green'], n: ['לא בוצע', 'red'], w: ['עדיין לא', 'grey'] }, ok: { y: ['מוצלח', 'green'], n: ['פחות מוצלח', 'red'] }, go: { y: ['מבקשים להמשיך לתשפ"ח', 'green'], n: ['לא ממשיכים', 'grey'] } };
  var SL = { k: 'a' };
  function salUI(s) {
    var box = $('#salBox'), r = (s.rows || [])[0], items = r && r.data && Array.isArray(r.data.items) ? r.data.items : null;
    if (!box) return;
    if (!items) { box.innerHTML = '<h2 class="section-title">התוכניות בסל</h2>' + stateBox('info', 'אין פירוט תוכניות', 'הפירוט יופיע אחרי שהמנהל.ת יוסיפו את התוכניות במעגל.'); return; }
    var of = function (k) { return items.filter(function (x) { return x.k === k; }); };
    var cnt = function (l, f, v) { return l.filter(function (x) { return x[f] === v; }).length; };
    var did = function (l) { var p = cnt(l, 'dn', 'p'); return [p ? 'בוצעו ובתהליך' : 'בוצעו', cnt(l, 'dn', 'y') + p]; };
    var tags = function (x) {
      var h = ['dn', 'ok', 'go'].map(function (f) { var m = SAL_TXT[f][x[f]]; return m ? '<span class="tag ' + m[1] + '">' + esc(m[0]) + '</span>' : ''; }).join('');
      return '<span class="salm">' + (h || '<span class="tag grey">טרם סומן</span>') + '</span>';
    };
    var draw = function () {
      var h = '<h2 class="section-title">התוכניות בסל, לפי רכיב</h2><div class="pstats salc" role="group" aria-label="רכיב בסל">' + SAL_COMP.map(function (c) {
        var l = of(c[0]);
        return '<button type="button" class="pstat' + (c[0] === SL.k ? ' on' : '') + '" data-comp="' + c[0] + '" aria-pressed="' + (c[0] === SL.k) + '"><span class="t">' + c[1] + '</span><span class="v n">' + l.length + '</span>' +
          '<span class="hint">תוכניות · ' + did(l).join(' ') + '</span></button>';
      }).join('') + '</div>';
      var c = SAL_COMP.filter(function (x) { return x[0] === SL.k; })[0], l = of(c[0]);
      h += '<h3 class="sum-sub">' + c[1] + '</h3><p class="small muted">' + (c[3] ? c[3] + '. ' : '') + 'חלק הרכיב בסל לפי מסמך ההיערכות: ' + c[2] + '%</p>';
      if (!l.length) h += stateBox('info', 'אין תוכניות ברכיב הזה', '');
      else {
        var g = l.some(function (x) { return x.g; }), un = l.filter(function (x) { return !x.dn; }).length;
        h += '<p class="salsum">' + did(l)[0] + ' <b>' + did(l)[1] + '</b> · מוצלחות <b>' + cnt(l, 'ok', 'y') + '</b> · ממשיכות לתשפ"ח <b>' + cnt(l, 'go', 'y') + '</b>' + (un ? ' · טרם סומנו <b>' + un + '</b>' : '') + '</p>' +
          '<div class="tscroll"><table class="mt fit salt"><thead><tr><th>תוכנית</th>' + (g ? '<th>שכבות</th>' : '') + '<th>עלות</th></tr></thead><tbody>' + l.map(function (x) {
          return '<tr><th class="mg"><b>' + esc(x.n) + '</b>' + (x.d ? '<span class="d">' + esc(x.d) + '</span>' : '') + tags(x) + edn(r.data, ['items', items.indexOf(x)]) + '</th>' + (g ? '<td>' + esc(x.g || '') + '</td>' : '') + '<td class="n">' + (isNum(x.c) ? fmtMoney(x.c) : '<span class="muted">לא צוין</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      }
      box.innerHTML = h;
      $$('#salBox [data-comp]').forEach(function (b) {
        b.onclick = function () { SL.k = b.dataset.comp; draw(); var n = $('#salBox [data-comp="' + SL.k + '"]'); if (n) n.focus({ preventScroll: true }); };
      });
    };
    draw();
  }

  /* ----- פערים פדגוגיים מתובה (מיטל, 10.12.26): כמו שהם, בלי סיכום. ishit = החסם מהתוכנית האישית · visit = פעולות למעקב מהביקור האחרון ----- */
  /* ----- סדנאות ומורים במגמות (מיטל, 29.12.26): סקר המפקחים המקצועיים. המפקח.ת מטבלת השליטה, לא מהסקר ----- */
  var SD_WS = { ok: ['סדנה מצוידת', 'green'], part: ['סדנה מצוידת חלקית', 'amber'], none: ['אין סדנה בבית הספר', 'red'], '': ['סדנה: טרם מולא', 'grey'] };
  var SD_T = { ok: ['אין מחסור במורים', 'green'], part: ['מחסור חלקי במורים', 'amber'], none: ['מחסור משמעותי במורים', 'red'], '': ['מורים: טרם מולא', 'grey'] };
  function sdBad(v) { return v === 'part' || v === 'none'; }
  /* אין סדנה בבית הספר, אבל לומדים בסדנה במכללה (מיטל, 29.12.26): כתום, לא אדום */
  function sdWs(m) { return m.ws === 'none' && /מכלל/.test(String(m.miss || '') + String(m.wsWhy || '')) ? 'part' : m.ws; }
  /* שורת מצב בריבוע: הצבע לפי המגמה במצב החמור ביותר. אפור = לא דווח על פער, אבל לא הכול מולא */
  function sdLine(t, vs, ok, bad) {
    var n = vs.filter(sdBad).length, un = vs.filter(function (v) { return !v; }).length;
    var c = vs.indexOf('none') > -1 ? 'red' : n ? 'amber' : un ? 'grey' : 'green';
    return '<span class="sdq ' + c + '"><i aria-hidden="true"></i><span><b>' + t + ':</b> ' + (n ? bad + n : un === vs.length ? 'טרם מולא' : un ? 'לא דווח על פער' : ok) + '</span></span>';
  }
  function sdGap(n) { return n === 1 ? 'פער אחד' : n + ' פערים'; }
  function sdShort(n) { return n === 1 ? 'מחסור אחד' : n + ' מחסורים'; }
  function sdList(s, sc) {
    var row = (s.rows || [])[0], L = ((row && row.data && row.data.list) || []).slice(), seen = {}, mg = {};
    L.forEach(function (m) { seen[m.code] = 1; });
    (sc.megamot || []).forEach(function (m) { mg[m.code] = m; if (!seen[m.code] && String(m.code) !== '1805') L.push({ code: m.code, name: m.name, out: 1 }); });
    L = L.map(function (m) { return Object.assign({ ws: '', t: '' }, m, { sups: (mg[m.code] || {}).sups || [] }); });
    var rank = function (m) { return m.out ? 4 : m.ws === 'none' || m.t === 'none' ? 0 : sdBad(m.ws) || sdBad(m.t) ? 1 : !m.ws || !m.t ? 2 : 3; };
    return L.map(function (m, i) { return [rank(m), i, m]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  function sdCount(L) {
    var f = function (fn) { return L.filter(fn).length; };
    return { n: L.length, ws: f(function (m) { return sdBad(m.ws); }), t: f(function (m) { return sdBad(m.t); }), no: f(function (m) { return !m.ws || !m.t; }) };
  }
  function renderSadnaot(s, sc, ms) {
    var L = sdList(s, sc), q = sdCount(L), md = megamotData(ms), dn = megDown(md).length, tag = function (x) { return '<span class="tag ' + x[1] + '">' + esc(x[0]) + '</span>'; };
    var h = '<div class="pstats">' + kpiText('מגמות', q.n) + (md && md.tr && md.tr.length ? kpiText('מגמות בירידה', dn, '', dn ? 'k-miss' : 'k-ok') : '') + kpiText('פער בסדנה', q.ws, '', q.ws ? 'k-flag' : 'k-ok') + kpiText('מחסור במורים', q.t, '', q.t ? 'k-flag' : 'k-ok') + (q.no ? kpiText('טרם מולא במלואו', q.no) : '') + '</div><h2 class="section-title">סדנאות ומורים</h2><div class="card sdl">';
    h += L.map(function (m) {
      var head = '<span class="sd-n"><b>' + esc(m.name) + '</b> <span class="muted small n">' + esc(m.code) + '</span><span class="small muted sd-s">' + (m.sups.length ? 'מפקח/ת מקצועי/ת: ' + esc(m.sups.join(', ')) : 'מפקח/ת מקצועי/ת: טרם מולא') + '</span></span>' +
        '<span class="tags">' + (m.out ? tag(['לא נכללה בסקר', 'grey']) : tag(m.ws !== sdWs(m) ? ['סדנה במכללה, לא בבית הספר', 'amber'] : SD_WS[m.ws] || SD_WS['']) + tag(SD_T[m.t] || SD_T[''])) + '</span>';
      var D = [['סדנה וציוד', m.miss], ['הפער בסדנה קיים', m.wsSince], ['הסיבה לפער', m.wsWhy], ['על הסדנה', m.wsNote], ['המחסור במורים קיים', m.tSince], ['הסיבה למחסור', m.tWhy], ['הערות והמלצות', m.note]].filter(function (x) { return x[1]; });
      if (!D.length) return '<div class="sd">' + head + '</div>';
      return '<details class="sd"><summary>' + head + '</summary><dl class="kv">' + D.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></details>';
    }).join('');
    return h + '</div><p class="small muted">מטה ומפקחים בלבד. לפי דיווח המפקחים המקצועיים.</p><p class="src rs-src">מקור: ' + esc(s.src || '') + (s.srcDate ? ' · ' + fmtDate(s.srcDate) : '') + '</p>' + megamotTable(ms);
  }

  function renderTuvaPearim(s) {
    var rows = s.rows || [], one = function (sub) { return rows.filter(function (r) { return r.sub === sub && r.data; })[0]; };
    var ish = one('ishit'), vis = one('visit'), h = '';
    if (!ish && !vis) return stateBox('info', 'אין נתון מתובה', '');
    if (ish) h += '<h2 class="section-title">החסם או האתגר המרכזי</h2><div class="card"><p class="pre">' + esc(ish.data.text) + '</p>' +
      '<div class="small muted">מהתוכנית האישית של המפקח.ת' + (ish.data.by ? ' · ' + esc(ish.data.by) : '') + '</div>' + edn(ish.data) + '</div>';
    /* date = הביקור האחרון שבו נכתבו פעולות למעקב · last = הביקור האחרון בתובה בכלל (כשהוא אחר) */
    var lastLine = vis && vis.data.last && vis.data.last !== vis.data.date ? '<div class="small muted">הביקור האחרון בתובה: ' + fmtDate(vis.data.last) + ' (בלי פעולות למעקב כתובות)</div>' : '';
    if (vis && vis.data.text) h += '<h2 class="section-title">פעולות למעקב · מהביקור האחרון שבו נכתבו</h2><div class="card"><p class="pre">' + esc(vis.data.text) + '</p>' +
      '<div class="small muted">' + (vis.data.date ? 'ביקור ' + fmtDate(vis.data.date) : '') + (vis.data.by ? ' · ' + esc(vis.data.by) : '') + '</div>' + edn(vis.data) + lastLine + '</div>';
    else if (vis) h += '<h2 class="section-title">פעולות למעקב</h2><div class="card"><p class="pre muted">בביקורים בתובה לא נכתבו פעולות למעקב לשיתוף כאן.</p>' + (vis.data.last ? '<div class="small muted">הביקור האחרון בתובה: ' + fmtDate(vis.data.last) + '</div>' : '') + '</div>';
    return h + '<p class="small muted">מטה ומפקחים בלבד. הדוחות המלאים בתובה.</p>';
  }

  /* ===== סיכום בית הספר (מיטל, 10.12.26): מסמך אחד לקריאה ולהדפסה, מתוך מה שהשרת החזיר למבט ===== */
  /* הצגה במצגת (מיטל, 21.12.26), כמו בוועדה המלווה: מסך מלא, שקף 16:9 שממלא את המסך, מעבר בחיצים או בשלט.
     השקף נבנה ברוחב קבוע (1120×630) ומוגדל למסך; התוכן מוקטן או מוגדל עד שהוא ממלא את השקף בלי גלילה.
     בטלפון (עד 760px) אין הגדלה: השקף ברוחב המסך ונגלל. בלי תמיכה במסך מלא (אייפון) — אותה תצוגה בלי הכותרת והתפריט */
  var SW = 1120, SH = 630, presT;
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function fsAsk() {
    var el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f || fsEl()) return;
    try { var q = f.call(el); if (q && q.catch) q.catch(function () {}); } catch (e) {}
  }
  function presOn() { return document.body.classList.contains('present'); }
  function presExit() {
    if (presOn()) {
      document.body.classList.remove('present');
      if (/\/live$/.test(location.hash)) history.replaceState(null, '', location.hash.replace(/\/live$/, ''));
      presFit();
    }
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }
  function presFit() {
    var wrap = $('.deck .slides'), sl = $$('.deck .slide').filter(function (e) { return !e.hidden; })[0];
    if (!wrap) return;
    wrap.style.cssText = '';
    $$('.deck .slide').forEach(function (e) { e.style.cssText = ''; var b = e.querySelector('.sfit'); b.style.cssText = ''; });
    if (!presOn() || !sl || window.innerWidth <= 760) return;
    var k = Math.min((window.innerWidth - 32) / SW, (window.innerHeight - 84) / SH), box = sl.querySelector('.sfit');
    wrap.style.cssText = 'width:' + SW * k + 'px;height:' + SH * k + 'px';
    sl.style.transform = 'scale(' + k + ')';
    var cs = getComputedStyle(sl), avail = SH - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 2;
    Array.prototype.forEach.call(sl.children, function (n) { var c = getComputedStyle(n); if (n !== box && c.display !== 'none') avail -= n.offsetHeight + parseFloat(c.marginTop) + parseFloat(c.marginBottom); });
    var fits = function (z) { box.style.width = 100 / z + '%'; box.style.transform = 'scale(' + z + ')'; return box.scrollHeight * z <= avail && box.scrollWidth <= box.clientWidth + 1; };
    var lo = 0.6, hi = 1.3;
    if (!fits(lo)) { fits(0.8); box.style.height = avail / 0.8 + 'px'; box.style.overflowY = 'auto'; return; }   /* טקסט ארוך מאוד: גלילה, לא כתב זעיר */
    if (fits(hi)) return;
    for (var i = 0; i < 7; i++) { var m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
    fits(lo);
  }
  function presSoon() { clearTimeout(presT); presT = setTimeout(presFit, 60); }
  window.addEventListener('resize', presSoon);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) { document.addEventListener(ev, function () { if (fsEl()) presSoon(); else presExit(); }); });
  /* מסך מלא נפתח רק מתוך לחיצה, ולכן מבקשים אותו כאן ולא אחרי שהנתונים נטענו */
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-present]')) fsAsk(); });

  /* המפתחות שהשרת מקבל להערות (NOTE_SLIDES ב-Notes.js). שקף אחר — בלי תיבת הערות */
  var NOTE_KEYS = ['matzav', 'talmidim', 'metrics', 'aklim', 'chanichut', 'chanmeg', 'gmar', 'pearim'];
  function summaryView(semel, live) {
    return loadSchool(semel).then(function (r) {
      var sc = r.school, S2 = r.sections || {};
      sideMenu({ semel: semel, school: sc, menu: r.menu, sec: '' });
      /* מיטל 15.12.26: הסיכום כמצגת — שקף לכל נושא, מעבר בחיצים. בהדפסה כל שקף בעמוד משלו */
      var hs = homeSchool(semel), isRed = !!(hs && (hs.red || hs.orange || (hs.grp && hs.grp !== 'green'))), slides = [], part = function (sec, title, body, k) { if (S2[sec]) slides.push({ t: title, b: body, k: k || sec }); };
      var h = '<div class="noprint">' + backLink('#/s/' + esc(semel), 'חזרה לתיק ' + sc.name) + '</div>';
      h += '<article class="summary deck"><div class="page-head"><h1>סיכום בית הספר · ' + esc(sc.name) + '</h1><div class="meta"><span class="n">' + esc(sc.semel) + '</span> · הופק ' + fmtDate(ymd(new Date())) + '</div>' +
        '<div class="btns noprint"><a class="btn" data-present href="#/s/' + esc(semel) + '/sikum/live">' + ic('screen') + 'הצגה במצגת</a><button type="button" class="btn ghost" id="printBtn">' + ic('print') + 'הדפסה או PDF</button></div></div>';
      slides.push({ k: 'matzav', t: 'תמונת מצב', b: (isRed ? '<div class="tags">' + redTags(levelOf(hs), semel, sc.network) + '</div>' : '') + dashRow(sc, S2) });
      /* בלי תעודת זהות במצגת (מיטל, 24.12.26). היא נשארת בתיק בית הספר */
      /* מפקחים מקצועיים לפי מגמה, במקומה (מיטל, 24.12.26) */
      var mgs = sc.megamot || [];
      slides.push({ k: 'mikzoi', t: 'מפקחים מקצועיים', b: mgs.length ? '<div class="tscroll"><table class="mt fit"><thead><tr><th>מגמה</th><th>מפקח/ת מקצועי/ת</th></tr></thead><tbody>' +
        mgs.map(function (m) { return '<tr><th class="mg">' + esc(m.name) + '</th><td>' + (m.sups && m.sups.length ? esc(m.sups.join(', ')) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' : stateBox('info', 'טרם מולא', '') });
      part('talmidim', 'מספר תלמידים · 5 שנים', renderTalmidim(S2.talmidim || {}, sc));
      var mz = metricsSlide(S2.hatmada, semel, sc.network);
      if (mz) slides.push({ k: 'metrics', t: 'מדדי צמיחה והתמדה', b: mz });
      /* מיטל, 21.12.26, לכל בתי הספר: סיכום אקלים ל-4 מדדים, חניכות לאורך השנים והדגשת הזכאות */
      part('aklim', 'אקלים · סיכום מול בתי ספר דומים', aklimSum(S2.aklim, semel));
      if (S2.chanichut || S2.rasmi) {
        var chY = !sc.noChanichut, meg = chY ? chanMeg(S2.rasmi) : '';
        slides.push({ k: 'chanichut', t: chY ? 'חניכות · 5 שנים' : 'חניכות', b: chanBottom(sc, S2.chanichut, S2.rasmi, chY) + (chY ? '<h3 class="sum-sub">לאורך השנים</h3>' + chanYears(rasmiBy(S2.rasmi), rsLive(S2.chanichut)) : '') });
        if (meg) slides.push({ k: 'chanmeg', t: 'חניכות לפי מגמה', b: meg });
      }
      part('rasmi', 'גמר וזכאות לאורך השנים', gmarBlock(S2.rasmi, sc, S2.chanichut), 'gmar');
      var pe = S2.pearim && S2.pearim.rows && S2.pearim.rows.length ? renderGeneric(S2.pearim) : '';
      var tp = S2.tuvaPearim && S2.tuvaPearim.rows && S2.tuvaPearim.rows.length ? renderTuvaPearim(S2.tuvaPearim) : '';
      /* מטה ומפקחים עורכים את שני הטקסטים בשקף עצמו (מיטל, 21.12.26) */
      if (NOTE_ROLES.indexOf(curRole()) > -1 && S2.tuvaPearim) tp = '<div class="ped" data-k="edIshit"></div><div class="ped" data-k="edVisit"></div><p class="small muted">מטה ומפקחים בלבד. הדוחות המלאים בתובה.</p>';
      if (S2.pearim || S2.tuvaPearim) slides.push({ k: 'pearim', t: 'פערים פדגוגיים', b: pe + tp || stateBox('info', 'טרם מולא', '') });
      var canNote = NOTE_ROLES.indexOf(curRole()) > -1;
      /* בתי ספר אדומים (מיטל, 21.12.26): שני שקפי סיום שנכתבים מתוך המצגת. נשמרים כהערות (Notes.js) במפתח משלהם. מטה ומפקחים בלבד */
      if (isRed && canNote) {
        slides.push({ k: 'hamlatza', t: 'המלצת המפקח הכולל', w: 1, b: '' });
        slides.push({ k: 'vaada', t: 'סיכום והמלצות הוועדה', w: 1, b: '' });
      }
      var N = slides.length;
      h += '<div class="slides">' + slides.map(function (s, i) {
        return '<section class="slide sum-part" data-i="' + i + '"' + (i ? ' hidden' : '') + '><div class="sbar"><img src="logo-minhal.png" alt=""><b>' + esc(sc.name) + '</b></div><h2 class="section-title">' + esc(s.t) + '<span class="sn n">' + (i + 1) + ' / ' + N + '</span></h2><div class="sfit">' + s.b + (s.w ? '<div class="notes wr" data-k="' + s.k + '"><p class="small muted">טוען…</p></div>' : '') + '</div>' + (!s.w && canNote && NOTE_KEYS.indexOf(s.k) > -1 ? '<div class="notes" data-k="' + esc(s.k) + '"></div>' : '') + '</section>';
      }).join('') + '</div>';
      h += '<div class="deck-nav noprint"><button type="button" class="btn ghost presx" id="dExit">' + ic('x') + 'יציאה מההצגה</button><button type="button" class="btn ghost" id="dPrev" aria-label="השקף הקודם">' + ic('back') + 'הקודם</button>' +
        '<div class="dots" role="tablist">' + slides.map(function (s, i) { return '<button type="button" data-go="' + i + '" aria-label="' + esc(s.t) + '" title="' + esc(s.t) + '"' + (i ? '' : ' class="on"') + '></button>'; }).join('') + '</div>' +
        '<select class="dsel" id="dSel" aria-label="מעבר לשקף">' + slides.map(function (s, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(s.t) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn" id="dNext" aria-label="השקף הבא">הבא</button></div>';
      h += '<div class="src">נוער · יחידת הנוער · מינהל הכשרות מקצועיות ופיתוח כוח אדם</div></article>';
      APP.innerHTML = h;
      var cur = 0, go = function (i) {
        cur = Math.max(0, Math.min(N - 1, i));
        $$('.slide').forEach(function (el) { el.hidden = +el.dataset.i !== cur; });
        $$('.deck-nav [data-go]').forEach(function (b) { b.classList.toggle('on', +b.dataset.go === cur); });
        $('#dPrev').disabled = cur === 0; $('#dNext').disabled = cur === N - 1; $('#dSel').value = cur;
        presFit();
      };
      $('#dPrev').onclick = function () { go(cur - 1); };
      $('#dNext').onclick = function () { go(cur + 1); };
      $('#dSel').onchange = function () { go(+this.value); this.blur(); };
      $('#dExit').onclick = presExit;
      $$('.deck-nav [data-go]').forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; });
      /* חיצים במקלדת: בעברית "הבא" הוא חץ שמאלה. PageDown/PageUp = שלט מצגות. לא בזמן כתיבת הערה */
      document.onkeydown = function (e) {
        if (!$('.deck')) { document.onkeydown = null; return; }
        if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
        if (e.key === 'ArrowLeft' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
        else if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
        else if (e.key === 'Escape' && presOn()) presExit();
      };
      go(0);
      if (live && document.fonts && document.fonts.ready) document.fonts.ready.then(presSoon);
      $('.slides').addEventListener('load', presSoon, true);
      $('#printBtn').onclick = function () { window.print(); };
      if (canNote) { pearimEdit(semel, S2.tuvaPearim, null); loadNotes(semel, S2.tuvaPearim); }
      window.scrollTo(0, 0);
    });
  }
  /* הערות המפקחים על מצגת הסיכום (מיטל, 15.12.26). מטה ומפקחים בלבד, בהיקף שלהם (Notes.js בשרת). הערה לכל שקף */
  var NOTE_ROLES = ['mateh', 'mefakeach'], NOTE_MAX = 1500;
  /* שקף הפערים במצגת: הנוסח מתובה, ואם נערך — העריכה האחרונה (Notes.js, edIshit/edVisit). תובה עצמה לא משתנה.
     notes = null: ההערות עוד לא נטענו (או לא נטענו בכלל), מוצג הנוסח מתובה בלי עריכה, כדי לא לדרוס עריכה שלא רואים */
  var PED_MAX = 4000;
  function pearimEdit(semel, s, notes) {
    $$('.deck .ped').forEach(function (box) {
      var k = box.dataset.k, vis = k === 'edVisit', d = (((s && s.rows) || []).filter(function (r) { return r.sub === (vis ? 'visit' : 'ishit') && r.data; })[0] || {}).data || {};
      var show = function (open) {
        /* עריכה מאוחרת יותר מתוך התיק (Edits.js) גוברת על עריכה מהמצגת */
        var last = (notes || []).filter(function (n) { return n.slide === k; }).pop(), own = (d._ed || []).filter(function (e) { return e.path[0] === 'text' && !(last && (e.id === last.id || e.at < last.at)); }).pop();
        if (own) last = { text: d.text, name: own.name, at: own.at };
        var t = String((last ? last.text : d.text) || ''), meta;
        if (last) meta = 'נערך על ידי ' + esc(last.name) + ' · ' + esc(fmtDate(String(last.at).slice(0, 10)));
        else if (vis) meta = [d.text && d.date ? 'ביקור ' + fmtDate(d.date) : '', d.text && d.by ? esc(d.by) : '', d.last && d.last !== d.date ? 'הביקור האחרון בתובה: ' + fmtDate(d.last) : ''].filter(Boolean).join(' · ');
        else meta = d.text ? 'מהתוכנית האישית של המפקח.ת' + (d.by ? ' · ' + esc(d.by) : '') : '';
        var title = vis ? 'פעולות למעקב' + (!last && d.text ? ' · מהביקור האחרון שבו נכתבו' : '') : 'החסם או האתגר המרכזי';
        box.innerHTML = '<div class="pedh"><h2 class="section-title">' + title + '</h2>' + (notes && !open ? '<button type="button" class="btn ghost noprint" aria-label="עריכה · ' + title + '">עריכה</button>' : '') + '</div>' +
          (open ? '<form class="nform"><textarea rows="8" maxlength="' + PED_MAX + '" aria-label="' + title + '"></textarea><div class="btns"><button class="btn" type="submit">שמירה</button><button class="btn ghost" type="button">ביטול</button></div></form>'
            : '<div class="card"><p class="pre' + (t ? '' : ' muted') + '">' + (t ? esc(t) : 'טרם נכתב') + '</p>' + (meta ? '<div class="small muted">' + meta + '</div>' : '') + '</div>');
        presFit();
        if (!open) { var b = box.querySelector('.pedh button'); if (b) b.onclick = function () { show(true); }; return; }
        var ta = box.querySelector('textarea'), sb = box.querySelector('[type=submit]');
        ta.value = t; ta.focus();
        box.querySelector('form [type=button]').onclick = function () { show(false); };
        box.querySelector('form').onsubmit = function (e) {
          e.preventDefault();
          var v = ta.value.trim();
          if (v === t.trim()) { show(false); return; }
          if (!v && !confirm('להוריד את הטקסט מהמצגת?')) return;
          sb.disabled = true;
          api('noteSave', Object.assign({ semel: semel, slide: k, text: v }, asArg())).then(function (r) {
            sb.disabled = false;
            if (!r.ok) { toast(r.error === 'full' ? 'הגעתם למספר ההערות המרבי לבית הספר.' : 'השמירה לא הצליחה. נסו שוב.'); return; }
            notes.push(r.note); show(false); toast('נשמר');
          }).catch(function () { sb.disabled = false; });
        };
      };
      show(false);
    });
  }
  function loadNotes(semel, tuva) {
    var N = [], paint = function () {
      $$('.deck .notes').forEach(function (box) {
        var k = box.dataset.k, mine = N.filter(function (n) { return n.slide === k; });
        var wr = box.classList.contains('wr'), lbl = k === 'vaada' ? 'סיכום והמלצות הוועדה' : wr ? 'המלצת המפקח הכולל' : 'הערה חדשה על השקף', draft = (box.querySelector('textarea') || {}).value || '';
        box.innerHTML = (wr ? '' : '<h3 class="sum-sub">' + ic('doc') + 'הערות' + (mine.length ? ' <span class="cnt n">' + mine.length + '</span>' : '') + '</h3>') +
          (mine.length ? '<ul class="nlist">' + mine.map(function (n) {
            return '<li><div class="nh small muted"><b>' + esc(n.name) + '</b>' + (n.role ? ' · ' + esc(n.role) : '') + ' · <span class="n">' + esc(fmtDate(String(n.at).slice(0, 10))) + '</span>' +
              (n.canDel ? '<button type="button" class="lnk noprint" data-del="' + esc(n.id) + '">מחיקה</button>' : '') + '</div><div class="nt">' + esc(n.text) + '</div></li>';
          }).join('') + '</ul>' : '<p class="small muted' + (wr ? '' : ' noprint') + '">' + (wr ? 'טרם נכתב' : 'אין עדיין הערות על השקף הזה.') + '</p>') +
          (wr ? '<button type="button" class="btn ghost wbtn noprint">כתיבה</button>' : '') +
          '<form class="nform noprint"><label class="small" for="nt-' + esc(k) + '">' + lbl + '</label><textarea id="nt-' + esc(k) + '" rows="3" maxlength="' + NOTE_MAX + '"></textarea>' +
          '<div class="btns"><button class="btn" type="submit">' + (wr ? 'שמירה' : 'שמירת הערה') + '</button></div></form>';
        box.querySelector('textarea').value = draft;
        /* בהצגה הטופס סגור עד שלוחצים "כתיבה", כדי שהשקף יוצג נקי */
        if (wr) box.querySelector('.wbtn').onclick = function () { box.classList.toggle('writing'); presFit(); if (box.classList.contains('writing')) box.querySelector('textarea').focus(); };
        box.querySelector('form').onsubmit = function (e) {
          e.preventDefault();
          var ta = box.querySelector('textarea'), t = ta.value.trim(), b = box.querySelector('button[type=submit]');
          if (!t) { ta.focus(); return; }
          b.disabled = true;
          api('noteSave', Object.assign({ semel: semel, slide: k, text: t }, asArg())).then(function (r) {
            b.disabled = false;
            if (!r.ok) { toast(r.error === 'full' ? 'הגעתם למספר ההערות המרבי לבית הספר.' : 'השמירה לא הצליחה. נסו שוב.'); return; }
            N.push(r.note); ta.value = ''; box.classList.remove('writing'); paint(); toast(wr ? 'נשמר' : 'ההערה נשמרה');
          }).catch(function () { b.disabled = false; });
        };
        Array.prototype.forEach.call(box.querySelectorAll('[data-del]'), function (d) {
          d.onclick = function () {
            if (!confirm(wr ? 'למחוק את הטקסט?' : 'למחוק את ההערה?')) return;
            api('noteDel', Object.assign({ semel: semel, id: d.dataset.del }, asArg())).then(function (r) {
              if (!r.ok) { toast('המחיקה לא הצליחה. נסו שוב.'); return; }
              N = N.filter(function (n) { return n.id !== d.dataset.del; }); paint();
            }).catch(function () {});
          };
        });
      });
      presFit();
    };
    api('notesGet', Object.assign({ semel: semel }, asArg())).then(function (r) {
      if (!$('.deck')) return;
      if (!r.ok) { $$('.deck .notes').forEach(function (b) { b.innerHTML = '<p class="small muted noprint">לא הצלחנו לטעון את ההערות.</p>'; }); return; }
      N = r.notes || []; paint(); pearimEdit(semel, tuva, N.slice());
    }).catch(function () {});
  }
  /* סיכום האקלים (מיטל, 21.12.26): 4 מדדים מול בתי ספר דומים, אותו כלל כמו במצגת הוועדה המלווה
     (pedagogia vaada/deck.js, aklimSummary + AK_GROUPS): הציון האחרון של כל ממד, ממוצע על הממדים שיש להם השוואה,
     פער יחסי; 10% ומעלה מתחת = אדום, מעל = ירוק. "pedagogia" היא כפילות של אותם ממדים, לא נספרת. יחידות (בנות/בנים) = שורה לכל יחידה */
  var AK_GROUPS = [
    ['talmidim', 'תלמידים · פדגוגי', function (d) { return /חוויית הלמידה/.test(d); }],
    ['talmidim', 'תלמידים · רגשי־חברתי', function (d) { return !/חוויית הלמידה/.test(d); }],
    ['morim', 'מורים · פדגוגי', function (d) { return /פדגוגיה|מסוגלות/.test(d); }],
    ['morim', 'מורים · רגשי', function (d) { return !/פדגוגיה|מסוגלות/.test(d); }]
  ];
  function aklimSum(s, semel) {
    var rows = (s && s.rows) || [], anyCmp = false, yrs = [], few = false;
    if (!rows.length) return stateBox('info', s && s.state === 'new' ? NEW_TEXT : 'טרם מולא', '');
    var r1 = function (x) { return Math.round(x * 10) / 10; };
    var avg = function (a, k) { return a.length ? r1(a.reduce(function (t, x) { return t + x[k]; }, 0) / a.length) : null; };
    var body = AK_GROUPS.map(function (g) {
      var mine = rows.filter(function (r) { return r.sub === g[0] && r.data; }).sort(function (a, b) { return a.year - b.year; }), un = {};
      mine.forEach(function (r) {
        var U = r.data.units || { '': r.data };
        Object.keys(U).forEach(function (u) {
          var dims = (U[u] && U[u].dims) || {};
          Object.keys(dims).forEach(function (k) { var e = dims[k]; if (e && isNum(e.v) && g[2](k)) (un[u] = un[u] || {})[k] = { v: e.v, cmp: e.cmp, y: r.year, low: !!(e.lowN || U[u].lowN) }; });
        });
      });
      var us = Object.keys(un);
      if (!us.length) return '<tr><th>' + g[1] + '</th><td colspan="4" class="muted">אין נתון</td></tr>';
      return us.map(function (u) {
        var list = Object.keys(un[u]).map(function (k) { return Object.assign({ k: k }, un[u][k]); }), both = list.filter(function (x) { return isNum(x.cmp); });
        list.forEach(function (x) { if (yrs.indexOf(String(x.y)) < 0) yrs.push(String(x.y)); if (x.low) few = true; });
        var sm = avg(both, 'cmp'), me = both.length ? avg(both, 'v') : avg(list, 'v'), d = sm ? r1((me - sm) / sm * 100) : null;
        if (d != null) anyCmp = true;
        var c = d == null ? '' : d <= -10 ? 'mk-bad' : d > 0 ? 'mk-good' : '';
        var far = both.slice().sort(function (a, b) { return (a.v - a.cmp) - (b.v - b.cmp); }).slice(0, 2).map(function (x) { var q = r1(x.v - x.cmp); return esc(x.k) + ' <bdi class="n" dir="ltr">(' + (q > 0 ? '+' : '') + q + ')</bdi>'; });
        return '<tr><th>' + g[1] + (u ? ' · ' + esc(u) : '') + '</th><td class="n big ' + c + '">' + me + '</td><td class="n">' + (sm == null ? '—' : sm) + '</td><td class="n ' + c + '">' + (d == null ? '—' : d > 0 ? '▲ ' + d + '%' : d < 0 ? '▼ ' + Math.abs(d) + '%' : '=') + '</td><td class="far">' + (far.join('<br>') || '—') + '</td></tr>';
      }).join('');
    }).join('');
    yrs.sort();
    return '<div class="tscroll"><table class="mt fit aksum"><thead><tr><th>המדד</th><th>בית הספר</th><th>בתי ספר דומים</th><th>הפער</th><th>הכי רחוק מהדומים</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      (anyCmp ? '<p class="small muted">ציון מ-0 עד 100. ירוק: מעל בתי הספר הדומים. אדום: 10% ומעלה מתחתיהם.</p>' : '<p class="note info">אין לבית הספר נתוני השוואה לבתי ספר דומים, ולכן מוצג רק הציון שלו.</p>') +
      (few ? '<div class="note">בחלק מהשאלונים פחות מ-10 משיבים. קוראים את הציונים בזהירות.</div>' : '') +
      '<p class="src">מקור: שאלוני האקלים' + (yrs.length ? ' · ' + (yrs.length === 1 ? hy(yrs[0]) : 'הציון האחרון של כל ממד, ' + hy(yrs[0]) + '–' + hy(yrs[yrs.length - 1])) : '') + '<span class="noshow noprint"> · <a href="#/s/' + esc(semel) + '/aklim">כל הממדים והשנים</a></span></p>';
  }
  /* מקטע בלי תצוגה ייעודית (גמר, חוסרים, פערים כשייפתחו): שדה וערך כטקסט בלבד */
  function renderGeneric(s) {
    var rows = s.rows || [];
    if (!rows.length) return stateBox('info', 'טרם מולא', '');
    return '<div class="card"><ul class="list">' + rows.map(function (r) {
      var d = r.data || {};
      return '<li><b>' + [r.year ? hy(r.year) : '', r.sub ? esc(r.sub) : ''].filter(Boolean).join(' · ') + '</b>' + edn(d) + '<div class="small">' + Object.keys(d).filter(function (k) { return k !== '_ed'; }).map(function (k) {
        var v = d[k]; return esc(k) + ': ' + esc(typeof v === 'object' ? JSON.stringify(v) : v);
      }).join(' · ') + '</div></li>';
    }).join('') + '</ul></div>';
  }

  /* ===== עריכה ומחיקה של נתונים (מיטל, 25.12.26). השרת: Edits.js. מפקחים בבתי הספר שלהם ואדמין (r.canEdit) =====
     בתצוגה: תגית "נערך" ליד הערך, עם שם ותאריך (edn), ורשימה בתחתית הדף (edLog).
     במצב עריכה: כל השדות של הדף לפי נושא, שורה לשדה. הנתיב = המיקום בנתונים שהשרת שלח (r.raw) */
  var ED = { key: '', open: {} };
  function edStarts(p, pre) { return !pre || pre.every(function (t, i) { return p[i] === t; }); }
  function edHas(d, pre) { return ((d && d._ed) || []).some(function (e) { return edStarts(e.path, pre); }); }
  function edBy(e) { return esc(e.name) + ' · <span class="n">' + fmtDate(e.at) + '</span>' + (e.note ? ' · ' + esc(e.note) : ''); }
  function edn(d, pre) {
    var l = ((d && d._ed) || []).filter(function (e) { return edStarts(e.path, pre); }).sort(function (a, b) { return a.at < b.at ? -1 : 1; }), e = l.pop();
    return e ? ' <span class="edn">' + (e.op === 'del' ? 'נמחק' : 'נערך') + ' · ' + edBy(e) + '</span>' : '';
  }
  function edAny(s) { return ((s && s.rows) || []).some(function (r) { return (r.ed || []).length; }); }
  /* חוסרים שהדף גוזר ואין להם שורה בשרת: העריכה מוחלת כאן */
  function edLoose(ch, can) {
    if (!ch) return;
    (ch.loose || []).forEach(function (e) {
      var row = (ch.rows || []).filter(function (x) { return x.sub === e.sub; })[0];
      if (!row || !row.data) return;
      if (e.op === 'del') {
        ch.rows = ch.rows.filter(function (x) { return x !== row; });
        if (can && !(ch.removed || []).some(function (x) { return x.id === e.id; })) ch.removed = (ch.removed || []).concat({ id: e.id, name: e.name, at: e.at, note: e.note || '', was: row.data.text, year: '', sub: e.sub });
      } else {
        var o = { id: e.id, name: e.name, at: e.at, note: e.note, op: 'set', path: ['text'] };
        if (can) o.was = row.data.text;
        row.data.text = e.val; row.data._ed = row.ed = [o];
      }
    });
  }

  /* תוויות השדות. 'שם' או ['שם', סוג]: f = שבר שמוצג כאחוז · p = אחוז שלם · d = תאריך · t = טקסט · l = טקסט ארוך · {ערך: טקסט} = בחירה.
     o = אובייקט · c = טבלה (עמודות) · r = טבלה של אובייקטים · m = מפה (מפתח → אובייקט) · a = שורת ערכים. null = לא נערך */
  var ED_CHM = { n: 'לומדים', out: 'מועסקים מחוץ לבית הספר', 'in': 'מועסקים בבית הספר', attP: 'נוכחויות', attT: 'סך הסימונים', state: ['מצב הדיווח', { none: 'טרם הופעל', pending: 'ממתין', silent: 'טרם דווח', partial: 'דווח חלקית', done: 'דווח' }],
    mg: { g: 'מגמה', c: [['מגמה', 't'], 'לומדים', 'מחוץ לבית הספר', 'בבית הספר'] } };
  var ED_COM = { status: ['מצב', { none: 'טרם נפתחה', prep: 'בהכנה', closed: 'התקיימה' }], date: ['מועד', 'd'], done: 'תחומים שהושלמו', total: 'סך התחומים', started: 'תחומים שהתחילו' };
  var ED_HIS = { reg: 'משתתפים רשומים', yes: 'מפגשים שנכחו בהם', of: 'מפגשים שהתקיימו', names: { g: 'משתלם.ת', c: [['שם', 't']] } };
  var ED_TA = { g: 'מגמה', c: [['מגמה', 't'], 'תלמידים תשפ"ו', 'מועסקים תשפ"ו', 'תלמידים תשפ"ז', 'מועסקים תשפ"ז'] };
  var ED_YN = { y: 'כן', n: 'לא' };
  var ED_AK = { n: 'משיבים', reg: 'רשומים', cmpKind: ['קבוצת ההשוואה', 't'], dims: { g: '', m: { v: 'ציון', cmp: 'בתי ספר דומים', n: 'משיבים', reg: 'רשומים' } } };
  var ED_SP = {
    zehut: { '': { principal: ['מנהל/ת', 't'], principalSince: ['מועד מינוי', 't'], founded: ['שנת הקמה', 't'] }, megamot: { list: { g: 'מגמה', r: { name: ['שם המגמה', 't'] }, cells: false } } },
    talmidim: { '*': { n: 'מספר תלמידים' } },
    tichnunGap: { '*': { plan: 'אושרו לתשפ"ז', nov: 'נוכחות בנובמבר', gap: 'הפער', g9: 'שכבת ט\'', g10: 'שכבת י\'', g11: 'שכבת י"א', g12: 'שכבת י"ב' } },
    aklim: { '*': Object.assign({}, ED_AK, { units: { g: '', m: ED_AK } }) },
    chanichut: { '*': { learners: 'לומדים', employedOut: 'מועסקים מחוץ לבית הספר', employedIn: 'מועסקים בבית הספר', attPct: ['נוכחות', 'p'], hoursSum: 'שעות מספטמבר (סה"כ)', hoursOk: 'עומדים ביעד השעות', hoursN: 'דיווחו שעות' } },
    rasmi: {
      chanichut: { learners: 'לומדים', emp: 'מועסקים', pct: ['אחוז מועסקים', 'p'], 'in': 'בתוך בית הספר', out: 'מחוץ לבית הספר', megamot: { g: 'מגמה', c: [['מגמה', 't'], null, 'לומדים', 'מועסקים', ['אחוז מועסקים', 'p']] } },
      zakaut: { lomdim: 'לומדים', nirshamim: 'נרשמים', nivchanim: 'נבחנים', zakaim: 'זכאים', pct: ['אחוז זכאות', 'p'] },
      grades: { avg: 'ממוצע ציונים', n: 'מספר ציונים', p60: ['ציון 60 ומעלה', 'p'] }
    },
    gmar: {
      elig: { rows: { g: '', c: GM.elig[2], t: GM.elig[1] } }, bsubj: { rows: { g: '', c: GM.bsubj[2], t: GM.bsubj[1] } }, tracks: { rows: { g: '', c: GM.tracks[2], t: GM.tracks[1] } },
      taasuka: { yodA: Object.assign({ h: 'שכבת י"א' }, ED_TA), yodB: Object.assign({ h: 'שכבת י"ב' }, ED_TA) }
    },
    chosarim: { '*': { text: ['החוסר', 'l'], owner: ['באחריות', 't'], since: ['פתוח מאז', 'd'] } },
    sal: { '*': { status: ['מצב הסל', 't'], students: 'תלמידים בסל', approved: 'תלמידים מאושרים', requested: 'הסכום שהתבקש', expected: 'הסכום הצפוי', calc: ['בדיקת החישוב', 't'], payOk: ['מוכן לתשלום', { 1: 'כן', 0: 'עוד לא' }] } },   /* התוכניות עצמן נערכות בלוח הסל, לא כאן */
    yeadim: { '*': { text: ['היעד', 'l'], m: ['מדד הצלחה', 'l'], w: ['מועד', 't'] } },
    hatmada: {
      neshira: { n: 'לומדים', left: 'נושרים', rate: ['אחוז נשירה', 'f'], netAvg: ['ממוצע הרשת', 'f'], simAvg: ['בתי ספר דומים', 'f'] },
      persist: { starters: 'התחילו', finishers: 'סיימו', rate: ['התמדה', 'f'], cohort: ['מחזור', 't'] },
      oz6r1: { g: { h: 'צמיחה', a: ['לומדים תשפ"ז', 'לומדים תשפ"ו', 'לומדים תשפ"ה', 'לומדים תשפ"ד', 'ממוצע 3 השנים שקדמו', ['יחס צמיחה', 'f']] },
        p: { h: 'התמדה', a: ['מחזור תשפ"ג: התחילו', 'מחזור תשפ"ג: סיימו', ['מחזור תשפ"ג: שיעור', 'f'], 'מחזור תשפ"ד: התחילו', 'מחזור תשפ"ד: סיימו', ['מחזור תשפ"ד: שיעור', 'f'], ['יחס התמדה', 'f']] } },
      '*': { avg3: 'ממוצע 3 השנים הקודמות', growth: ['יחס צמיחה', 'f'], ratio: ['יחס התמדה', 'f'] }
    },
    tuvaPearim: { '*': { text: ['הטקסט', 'l'], date: ['מועד הביקור', 'd'], by: ['נכתב על ידי', 't'], last: ['הביקור האחרון', 'd'] } },
    maarachot: {
      menor: { teachers: 'מורים ברשימה', registered: 'נכנסו למנור', done: 'השלימו', leave: 'בחופשה', risk: 'בסיכון', pct: ['נוכחות', 'p'], noTeach: { g: 'מקצוע בלי מורה פעיל.ה', c: [null, null] },
        months: { g: '', ym: 1, m: { n: 'מורים שהיה להם מפגש', yes: 'נכחו', pct: ['נוכחות', 'p'], noSubj: { g: 'מקצוע', c: [['מקצוע', 't'], 'לא נכחו', 'מתוך'] } } } },
      chanichut: { learners: 'לומדים', out: 'מועסקים מחוץ לבית הספר', 'in': 'מועסקים בבית הספר', hrsN: 'דיווחו שעות', hrsSum: 'סך השעות', hrsOk: 'עומדים ביעד השעות', months: { g: '', ym: 1, m: ED_CHM } },
      vaada: { a: { g: 'ועדה א׳', o: ED_COM }, b: { g: 'ועדה ב׳', o: ED_COM }, studentsNov: 'תלמידים בנובמבר' },
      tichnun: { stage: ['השלב', { none: 'טרם התחילה', draft: 'בהכנה אצל המנהל.ת', sup: 'אישורים מקצועיים, רשת או מפקח.ת', mateh: 'רכזת הוועדה', budget: 'ועדת תכנון', sapiens: 'סיום אצל רכזת הוועדה', done: 'אושרה סופית' }], total: 'סה"כ מתוכנן', approvedN: 'מאושר' },
      nispach: { sent: ['הרשימה נשלחה', 'd'], filled: 'תפקידים מאוישים', missing: { g: 'תפקיד שלא אויש', c: [null] }, people: { g: 'בעל.ת תפקיד', c: [null, ['פירוט', 't'], ['שם', 't']] } },
      hishtal: { netivim: { g: 'נתיבים לקריירה', o: ED_HIS }, pedagogi: { g: 'רכזים פדגוגיים', o: ED_HIS }, tikshuv: { g: 'תקשוב ושגרירי חדשנות', o: ED_HIS } },
      megamot: { tr: { g: 'מגמה', c: [['מגמה', 't'], 'תשפ"ה', 'תשפ"ו', 'תשפ"ז', 'מתוכם י"א בתשפ"ז', ['שינוי ארצי', 'p'], ['מגמות שחוברו', 't']] }, mg: { g: 'מגמה', c: [['מגמה', 't'], 'תלמידים', 'י"א', 'י"ב'] } }
    }
  };
  var ED_SUB = { rasmi: { chanichut: 'חניכות', zakaut: 'גמר', grades: 'ציונים' }, gmar: { elig: 'נתוני גמר', bsubj: 'בגרות', tracks: 'תכנון לפי מסלול', taasuka: 'תעסוקה' }, hatmada: { neshira: 'נשירה', persist: 'התמדה לפי מחזור', oz6r1: 'צמיחה והתמדה', summary: 'סיכום' },
    tuvaPearim: { ishit: 'החסם או האתגר המרכזי', visit: 'פעולות למעקב' }, maarachot: { megamot: 'תלמידים לפי מגמה' }, zehut: { '': 'פרטי בית הספר', megamot: 'מגמות' } };
  /* אילו שורות נערכות בכל דף, לפי מה שמוצג בו */
  function edGroups(sec, r) {
    var out = [], raw = r.raw || {};
    var add = function (k, pick) {
      ((raw[k] && raw[k].rows) || []).forEach(function (x) {
        if (!x.data || (pick && !pick(x))) return;
        var sp = ED_SP[k] && (ED_SP[k][x.sub] || ED_SP[k]['*']);
        if (!sp) return;
        var sub = (ED_SUB[k] || {})[x.sub], t = [sub != null ? sub : k === 'aklim' ? AUD[x.sub] || x.sub : k === 'maarachot' ? (MS_ORDER.filter(function (m) { return m[0] === x.sub; })[0] || [])[1] : k === 'yeadim' ? 'יעד ' + x.sub : '', x.year ? hy(x.year) : ''].filter(Boolean).join(' · ');
        out.push({ sec: k, year: String(x.year || ''), sub: String(x.sub || ''), data: x.data, ed: x.ed || [], calc: x.calc || [], sp: sp, t: t || 'הנתונים' });
      });
    };
    if (sec === 'chosarim') ((r.sections.chosarim || {}).rows || []).forEach(function (x) {
      var d = x.data || {};
      if (d.closedAt || d.status === 'סגור') return;
      out.push({ sec: sec, year: '', sub: x.sub, data: d, ed: x.ed || [], calc: [], sp: ED_SP.chosarim['*'], t: d.text || x.sub, derived: !((raw.chosarim || {}).rows || []).some(function (y) { return y.sub === x.sub; }) });
    });
    else if (sec === 'zehut') { add('zehut'); if ((r.school.megamot || []).length) out.push({ sec: 'zehut', year: '', sub: 'megamot', data: { list: r.school.megamot }, ed: r.school.megamotEd || [], calc: [], sp: ED_SP.zehut.megamot, t: 'מגמות', keep: 1 }); }
    else if (sec === 'talmidim') { add('talmidim'); add('maarachot', function (x) { return x.sub === 'megamot'; }); }
    else if (sec === 'gmar') { add('rasmi', function (x) { return x.sub !== 'chanichut'; }); add('gmar'); }
    else if (sec === 'chanichut') { add('chanichut'); add('maarachot', function (x) { return x.sub === 'chanichut'; }); add('rasmi', function (x) { return x.sub === 'chanichut'; }); }
    else if (sec === 'maarachot') add('maarachot', function (x) { return x.sub === MS.sys; });
    else if (sec === 'hatmada') { var oz = ((raw.hatmada || {}).rows || []).some(function (x) { return x.sub === 'oz6r1'; }); add('hatmada', function (x) { return x.sub !== 'gius' && (x.sub !== 'summary' || !oz); }); }
    else add(sec);
    return out;
  }
  function edRemoved(sec, r) {
    var S2 = r.sections || {}, of = function (k, subs) { return ((S2[k] && S2[k].removed) || []).filter(function (x) { return !subs || subs.indexOf(x.sub) > -1; }).map(function (x) { return Object.assign({ sec: k }, x); }); };
    return sec === 'talmidim' ? of('talmidim').concat(of('maarachot', ['megamot'])) : sec === 'gmar' ? of('rasmi', ['zakaut', 'grades']).concat(of('gmar')) :
      sec === 'chanichut' ? of('chanichut').concat(of('maarachot', ['chanichut']), of('rasmi', ['chanichut'])) : sec === 'maarachot' ? of('maarachot', [MS.sys]) : of(sec);
  }
  function edTitle(v, i, sp, key) {
    if (sp && sp.t && sp.t[i]) return sp.t[i];
    var t = Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x; }) : [v.name || v.n || ''];
    if (key === 'people') t = [v[2], v[0], v[1]].filter(Boolean);
    return (Array.isArray(v) ? t.slice(0, key === 'people' ? 3 : 1).join(' · ') : t[0]) || (sp && sp.g ? sp.g + ' ' : 'שורה ') + (i + 1);
  }
  /* כל השדות והשורות של קבוצה: leaf = שדה, box = שורה או נושא שנפתח */
  function edTree(data, sp, path) {
    var out = [], leaf = function (def, v, p) { if (def == null || (v && typeof v === 'object')) return; out.push({ p: p, t: Array.isArray(def) ? def[0] : def, k: Array.isArray(def) ? def[1] : '', v: v === undefined ? null : v }); };
    Object.keys(sp).forEach(function (key) {
      var d = sp[key], p = path.concat(key), v = data[key];
      if (d == null || typeof d === 'string' || Array.isArray(d)) { if (v !== undefined || sp === ED_SP.zehut['']) leaf(d, v, p); return; }
      if (v == null || typeof v !== 'object') return;
      if (d.a) { v.forEach(function (x, i) { leaf(d.a[i], x, p.concat(i)); }); return; }
      if (d.o) { out.push({ box: 1, p: p, t: d.g, kids: edTree(v, d.o, p) }); return; }
      if (d.m) { Object.keys(v).sort(d.ym ? function (a, b) { return a < b ? 1 : -1; } : undefined).forEach(function (k) { out.push({ box: 1, del: 1, p: p.concat(k), t: d.ym ? heYm(k) : k, kids: edTree(v[k] || {}, d.m, p.concat(k)) }); }); return; }
      if (d.c || d.r) v.forEach(function (x, i) {
        var q = p.concat(i), kids = d.r ? edTree(x, d.r, q) : x.map(function (y, j) { var c = d.c[j]; return c == null ? null : { p: q.concat(j), t: Array.isArray(c) ? c[0] : c, k: Array.isArray(c) ? c[1] : '', v: y }; }).filter(Boolean);
        out.push({ box: 1, del: 1, p: q, t: (d.h ? d.h + ' · ' : '') + edTitle(x, i, d, key), kids: kids });
      });
    });
    return out;
  }
  function edShow(v, k) {
    if (k && typeof k === 'object') return v === '' || v == null ? '—' : esc(k[v] || v);
    if (v === '' || v == null) return '—';
    if (k === 'd') return '<span class="n">' + fmtDate(v) + '</span>';
    if (k === 'f' && isNum(v)) return '<span class="ltr n">' + Math.round(v * 1000) / 10 + '%</span>';
    if (k === 'p' && isNum(v)) return '<span class="ltr n">' + v + '%</span>';
    return isNum(v) ? '<span class="ltr n">' + fmtN(v) + '</span>' : esc(v);
  }
  function edFlat(nodes, pre, out) { nodes.forEach(function (n) { if (n.box) edFlat(n.kids, pre.concat(n.t), out); else out.push({ n: n, t: pre.concat(n.t).join(' · ') }); }); return out; }
  /* תחתית הדף: כל מה שנערך בו. הערך במקור וההחזרה מוצגים רק למי שרשאים לערוך */
  function edLog(sec, r) {
    var li = [];
    edGroups(sec, r).forEach(function (g) {
      if (!g.ed.length) return;
      var F = edFlat(edTree(g.data, g.sp, []), [], []);
      g.ed.forEach(function (e) {
        var f = F.filter(function (x) { return JSON.stringify(x.n.p) === JSON.stringify(e.path); })[0];
        li.push('<li><b>' + esc(sec === 'chosarim' ? 'חוסר' : g.t) + (f ? ' · ' + esc(f.t) : '') + ':</b> ' + (e.op === 'del' ? 'נמחק' : f ? edShow(f.n.v, f.n.k) : 'נערך') + (r.canEdit && e.was !== undefined ? ' <span class="muted">(' + (e.moved ? 'המקור התעדכן אחרי העריכה, עכשיו: ' : 'במקור: ') + edShow(e.was, f && f.n.k) + ')</span>' : '') + '<div class="small muted">' + edBy(e) + '</div></li>');
      });
    });
    edRemoved(sec, r).forEach(function (x) { li.push('<li><b>נמחק:</b> ' + esc(x.was || '') + '<div class="small muted">' + edBy(x) + '</div></li>'); });
    return li.length ? '<details class="grp ed-log"><summary>מה נערך בדף הזה<span class="c">' + li.length + '</span></summary><div class="in"><ul class="list">' + li.join('') + '</ul></div></details>' : '';
  }

  function edBar(semel, sec, sub) {
    $('#edBtn').onclick = function () { ED.key = ED.key ? '' : semel + '/' + sec; ED.open = {}; sectionView(semel, sec, sec === 'maarachot' ? MS.sys : sub).catch(fail); };
  }
  function edUI(semel, sec, sub, r) {
    var L = [], G = edGroups(sec, r), box = $('#secBody'), gone = edRemoved(sec, r);
    var h = '';
    if (sec === 'maarachot') h += '<div class="ctrl"><div class="seg" role="group" aria-label="מערכת">' + MS_ORDER.map(function (x) { return '<button type="button" data-edsys="' + x[0] + '" class="' + (x[0] === MS.sys ? 'on' : '') + '" aria-pressed="' + (x[0] === MS.sys) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>';
    var note = function (e) { return e ? '<div class="edm"><span class="edn">' + (e.op === 'del' ? 'נמחק' : 'נערך') + ' · ' + edBy(e) + '</span>' : ''; };
    var draw = function (g, nodes) {
      return nodes.map(function (n) {
        var i = L.push({ g: g, n: n }) - 1, k = g.sec + '|' + g.year + '|' + g.sub + '|' + JSON.stringify(n.p);
        if (n.box) return '<details class="grp ed-row" data-k="' + esc(k) + '"' + (ED.open[k] ? ' open' : '') + '><summary>' + esc(n.t) + (g.ed.some(function (e) { return edStarts(e.path, n.p); }) ? '<span class="edn">נערך</span>' : '') + '</summary><div class="in">' + draw(g, n.kids) +
          (n.del ? '<button type="button" class="lnk" data-del="' + i + '">מחיקת כל השורה</button>' : '') + '</div></details>';
        var e = g.ed.filter(function (x) { return JSON.stringify(x.path) === JSON.stringify(n.p); })[0], cal = g.calc.some(function (p) { return JSON.stringify(p) === JSON.stringify(n.p); });
        return '<div class="edf" data-f="' + i + '"><div class="edt">' + esc(n.t) + '</div><div class="edv">' + edShow(n.v, n.k) + '</div><div class="eda"><button type="button" class="lnk" data-ed="' + i + '" aria-label="עריכה: ' + esc(n.t) + '">עריכה</button>' +
          (n.v === '' || n.v == null || g.derived ? '' : '<button type="button" class="lnk del" data-del="' + i + '" aria-label="מחיקה: ' + esc(n.t) + '">מחיקה</button>') + '</div>' +
          (e ? note(e) + (e.was !== undefined ? '<span class="small muted">' + (e.moved ? 'המקור התעדכן אחרי העריכה, עכשיו: ' : 'במקור: ') + edShow(e.was, n.k) + '</span>' : '') + '<button type="button" class="lnk" data-undo="' + esc(e.id) + '" data-sec="' + g.sec + '">החזרה למקור</button></div>' : cal ? '<div class="edm"><span class="small muted">חושב מחדש לפי העריכה</span></div>' : '') + '</div>';
      }).join('');
    };
    h += G.map(function (g, gi) {
      var k = 'g|' + g.sec + '|' + g.year + '|' + g.sub, i = L.push({ g: g, n: { p: [], t: g.t, box: 1 } }) - 1, first = !Object.keys(ED.open).length && gi === 0;
      return '<details class="grp ed-g" data-k="' + esc(k) + '"' + (ED.open[k] || first ? ' open' : '') + '><summary>' + esc(g.t) + (g.ed.length ? '<span class="edn">נערך</span>' : '') + '</summary><div class="in card">' + draw(g, edTree(g.data, g.derived ? { text: g.sp.text } : g.sp, [])) +
        (g.sec === 'zehut' || g.sec === 'maarachot' ? '' : '<button type="button" class="lnk del" data-del="' + i + '">' + (sec === 'chosarim' ? 'מחיקת החוסר' : 'מחיקת הכול: ' + esc(g.t)) + '</button>') + '</div></details>';
    }).join('');
    if (!G.length) h += stateBox('info', 'אין כאן נתונים לעריכה', '');
    if (gone.length) h += '<h2 class="section-title">נמחקו</h2><div class="card"><ul class="list">' + gone.map(function (x) {
      return '<li><b>' + esc(x.was || '') + '</b>' + (x.year ? ' <span class="muted small">' + hy(x.year) + '</span>' : '') + '<div class="small muted">נמחק · ' + edBy(x) + '</div><button type="button" class="lnk" data-undo="' + esc(x.id) + '" data-sec="' + x.sec + '">החזרה</button></li>';
    }).join('') + '</ul></div>';
    box.innerHTML = h;
    $$('#secBody details').forEach(function (d) { if (d.open) ED.open[d.dataset.k] = 1; d.addEventListener('toggle', function () { if (d.open) ED.open[d.dataset.k] = 1; else delete ED.open[d.dataset.k]; }); });
    $$('#secBody [data-edsys]').forEach(function (b) { b.onclick = function () { MS.sys = b.dataset.edsys; ED.open = {}; history.replaceState(null, '', '#/s/' + semel + '/maarachot/' + MS.sys); edUI(semel, sec, MS.sys, r); }; });
    var EM = { personal: 'אי אפשר לשמור מספר טלפון, תעודת זהות או מייל.', range: 'הערך לא מתאים לשדה הזה.', type: 'הערך לא מתאים לשדה הזה.', required: 'השדה הזה חייב להכיל ערך. אפשר לערוך אותו, אבל לא למחוק.', changed: 'הנתון השתנה בינתיים. הדף התרענן, נסו שוב.',
      locked: 'את השדה הזה אי אפשר לערוך כאן.', full: 'הגעתם למספר העריכות המרבי לבית הספר.', notfound: 'הנתון כבר לא קיים. הדף התרענן.' };
    var reload = function () { delete S.schools[semel]; S.stale = true; return sectionView(semel, sec, sec === 'maarachot' ? MS.sys : sub, true).catch(fail); };
    var send = function (action, data, ok) {
      if (ED.busy) return;
      ED.busy = true; box.classList.add('busy');
      api(action, Object.assign({ semel: semel }, data, asArg())).then(function (x) {
        ED.busy = false; box.classList.remove('busy');
        if (!x.ok) { toast(EM[x.error] || ERR[x.error] || 'השמירה לא הצליחה. נסו שוב.'); if (x.error === 'changed' || x.error === 'notfound') return reload(); return; }
        toast(ok); return reload();
      }).catch(function () { ED.busy = false; box.classList.remove('busy'); });
    };
    var base = function (x) { return { sec: x.g.sec, year: x.g.year, sub: x.g.sub, path: x.n.p }; };
    var cur = function (x) { return x.n.box || x.g.sec === 'chosarim' ? {} : { cur: x.n.v }; };
    $$('#secBody [data-del]').forEach(function (b) {
      b.onclick = function () {
        var x = L[+b.dataset.del];
        if (!confirm('למחוק את "' + x.n.t + '"?\nאפשר להחזיר אחר כך.')) return;
        send('editSave', Object.assign(base(x), cur(x), { op: 'del' }), 'נמחק');
      };
    });
    $$('#secBody [data-undo]').forEach(function (b) { b.onclick = function () { send('editUndo', { sec: b.dataset.sec, id: b.dataset.undo }, 'הוחזר לערך המקורי'); }; });
    $$('#secBody [data-ed]').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.ed, x = L[i], n = x.n, f = $('#secBody [data-f="' + i + '"]'), opt = n.k && typeof n.k === 'object', was = f.innerHTML;
        var num = !opt && (isNum(n.v) || (n.v == null && ['t', 'l', 'd'].indexOf(n.k) < 0)), frac = n.k === 'f', id = 'ef' + i;
        var v = n.v == null ? '' : num && frac ? Math.round(n.v * 1000) / 10 : n.v;
        f.innerHTML = '<form class="nform edform"><label for="' + id + '">' + esc(n.t) + (frac || n.k === 'p' ? ' (באחוזים)' : '') + '</label>' +
          (opt ? '<select id="' + id + '">' + (n.v == null || n.v === '' ? '<option value="">בחירה</option>' : '') + Object.keys(n.k).map(function (o) { return '<option value="' + esc(o) + '"' + (String(n.v) === o ? ' selected' : '') + '>' + esc(n.k[o]) + '</option>'; }).join('') + '</select>'
            : n.k === 'l' ? '<textarea id="' + id + '" rows="5" maxlength="4000"></textarea>' : '<input id="' + id + '" type="' + (n.k === 'd' ? 'date' : 'text') + '"' + (num ? ' inputmode="decimal" dir="ltr"' : '') + ' maxlength="4000" autocomplete="off">') +
          '<label for="' + id + 'n">הערה (לא חובה)</label><input id="' + id + 'n" type="text" maxlength="300" autocomplete="off"><div class="btns"><button class="btn" type="submit">שמירה</button><button class="btn ghost" type="button">ביטול</button></div></form>';
        var inp = $('#' + id);
        if (!opt) inp.value = v;
        inp.focus();
        /* ביטול: מציירים מחדש, כי הכפתורים שהוחלפו איבדו את הפעולה שלהם */
        f.querySelector('[type=button]').onclick = function () { edUI(semel, sec, sub, r); };
        f.querySelector('form').onsubmit = function (ev) {
          ev.preventDefault();
          var t = String(inp.value).trim(), out = t;
          if (!t) { toast('כדי לרוקן את השדה לוחצים על "מחיקה".'); return; }
          if (num || (opt && isNum(n.v))) {
            out = Number(t.replace(/[,%₪\s]/g, '').replace('−', '-'));
            if (!isFinite(out)) { toast('כאן אפשר לכתוב רק מספר.'); inp.focus(); return; }
            if (frac) out = Math.round(out * 100) / 10000;
          }
          send('editSave', Object.assign(base(x), cur(x), { op: 'set', val: out, note: $('#' + id + 'n').value.trim() }), 'נשמר');
        };
      };
    });
  }

  /* ===== תוכנית העבודה (plan.js) ===== */
  function planSchool(semel) {
    var hash = location.hash;
    return loadSchool(semel).then(function (r) {
      if (location.hash !== hash) return;
      ED.key = '';
      sideMenu({ semel: semel, school: r.school, menu: r.menu, sec: 'tochnit' });
      return PLAN.schoolPage(semel);
    });
  }
  if (PLAN) PLAN.init({
    app: APP, api: api, esc: esc, ic: ic, toast: toast, fmtDate: fmtDate, back: backLink, side: sideMenu, role: curRole,
    live: function () { return !!S.token; },
    open: function () { return !!(S.home && S.home.tochnit); },   /* המתג planOpen בשרת */
    school: function (semel) { return ((S.home && S.home.schools) || []).filter(function (s) { return s.semel === semel; })[0] || null; },
    /* התאריך שרשום במעגל, אם תיק בית הספר כבר נטען */
    vaadaDate: function (semel, slot) {
      var c = S.schools[semel], v = c && c.sections && c.sections.maarachot && msIndex(c.sections.maarachot).vaada, d = v && v.data && v.data[slot === 1 ? 'a' : 'b'];
      return d && d.date ? String(d.date).slice(0, 10) : '';
    },
    /* נתונים מתיק בית הספר לטפסים: בעלי התפקידים מהנספח, או נשירה והתמדה */
    facts: function (semel, sec) {
      return loadSchool(semel, sec).then(function (r) {
        var o = { drop: [], dropDate: '', nisp: null }, s = (r.sections || {})[sec];
        if (sec === 'maarachot') { var n = s && msIndex(s).nispach; o.nisp = n && n.on ? n.data : null; return o; }
        neshiraRows(s).slice(-2).reverse().forEach(function (x) {
          var d = x.data, c = [['ברשת', d.netAvg], ['בבתי ספר דומים', d.simAvg]].filter(function (y) { return isNum(y[1]); }).map(function (y) { return y[0] + ' ' + pct1(y[1]); }).join(', ');
          o.drop.push(['נשירה ' + (HY[Number(x.year)] || x.year) + (d.upto === 'nov' ? ', עד נובמבר' : ''), pct1(d.rate), d.left + ' מתוך ' + d.n + ' לומדים' + (c ? '. ' + c : '')]);
          if (!o.dropDate) o.dropDate = String(x.srcDate || (s && s.srcDate) || '').slice(0, 10);
        });
        var oz = ((s && s.rows) || []).filter(function (x) { return x.sub === 'oz6r1' && x.data && x.data.p; })[0], p = oz && oz.data.p, q = !p ? null : p[0] && p[3] ? p[6] : p[0] ? p[2] : p[3] ? p[5] : null;
        if (isNum(q)) o.drop.push(['יחס התמדה', Math.round(Math.abs(q) * 100) + '%', p[0] && p[3] ? '' : 'לפי מחזור אחד']);
        return o;
      });
    }
  });

  if (CHDASH) CHDASH.init({ api: api, as: asArg, esc: esc, ic: ic, stat: stat, stateBox: stateBox, backLink: backLink, dateBar: chDateBar, tag: chTag, rate: chRate, grades: CH_G, reqLi: chReqLi, hitBox: chHitBox, add: chAdd, fmtDate: fmtDate, state: CH });
  if (KESHER) KESHER.init({ api: api, esc: esc, ic: ic, toast: toast, fmtDate: fmtDate, app: APP });
  if (MIPUI) MIPUI.init({
    app: APP, api: api, esc: esc, ic: ic, toast: toast, back: backLink, side: sideMenu, role: curRole,
    live: function () { return !!S.token; },
    saved: function (semel) { delete S.schools[semel]; if (S.home) S.home.tq = null; },   /* ציון התהודה כולל את המיפוי, ולכן נטען מחדש */
    open: function () { return !!(S.home && S.home.mipuiP); },   /* המתג mipuiOpen בשרת */
    school: function (semel) { return ((S.home && S.home.schools) || []).filter(function (s) { return s.semel === semel; })[0] || null; }
  });

  if (MILUY) MILUY.init({
    app: APP, api: api, esc: esc, ic: ic, back: backLink, side: sideMenu, role: curRole,
    open: function () { return !!(S.home && S.home.miluy); },   /* המתג aklimNoar בשרת */
    school: function (semel) { return ((S.home && S.home.schools) || []).filter(function (s) { return s.semel === semel; })[0] || null; }
  });

  if (MONA) MONA.init({
    groups: function () { return !!(S.home && S.home.groups); },
    api: api, esc: esc, toast: toast, fmtDate: fmtDate, role: curRole, each: function (sel, root, fn) { $$(sel, root).forEach(fn); },
    school: function (semel) { return ((S.home && S.home.schools) || []).filter(function (s) { return s.semel === semel; })[0] || null; }
  });

  route();
})();
