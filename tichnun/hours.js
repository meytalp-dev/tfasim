/* מערכת התכנון — זכאות לפעילויות נוספות לפי "מסמך היערכות ותכנון לשנת תשפ"ז — עדכון מס' 5" (נספח ג'),
   106 לפי עדכון מס' 3 (25.5.26), 101 לפי הטבלה של תחיה (9.12.26).
   102, 106, 121: לפי נספחים ב' ו-ג' במסמך ההנחיות לתשפ"ח (הנוסח של אורית, 29.12.26).
   מיטל, 8.12.26: "תכניס את הכללים כחישוב אוטומטי". הדף מציג לכל סעיף כמה מגיע ומסמן בקשה שעוברת את זה.
   מספר התלמידים = התחזית לשנה הבאה (לפי הנוסחה אם יש נוכחות נובמבר, אחרת סך השכבות), כמו בחישוב החינוך המיוחד.
   שינוי בכלל = שינוי כאן בלבד. */
(function (root) {
  var HS = 'ש"ש', NIS = 'ש"ח';

  /* 101 — קליטת עולים (הטבלה של תחיה, 9.12.26): עולים חדשים לפי מספר העולים בקבוצה [עד, ש"ש]; ותיקים ותושבים חוזרים לפי תלמיד */
  var T101 = [[3, 6], [9, 10], [14, 15], [19, 20], [24, 29], [29, 32]];
  var OLIM_PER = { oldEth: 2, oldOther: 1, back: 1 };
  function olimNew(n) { if (!n) return 0; for (var i = 0; i < T101.length; i++) if (n <= T101[i][0]) return T101[i][1]; return T101[T101.length - 1][1]; }
  /* 106 — סל תפעולי (עדכון מס' 3, 25.5.26): [עד מספר תלמידים, ש"ש, המרת השעות בתקציב בש"ח]. בלי מסלולים 59/63/64/69.
     מיטל, 9.12.26: הסכום לפי מספר התלמידים בש"ח, ומספר התלמידים = התחזית לפי הנוסחה */
  var T106 = [[100, 25, 161691], [150, 35, 226367], [200, 50, 323382], [Infinity, 60, 388058]];
  /* 117 — השעות שאושרו בטבלת העסקים הבית ספריים: המספר שצמוד ל-ש"ש ("מאושר - 2 עסקים 26 ש"ש") */
  function bizHours(s) { var m = String(s == null ? '' : s).match(/(\d+)\s*ש["״]ש/); return m ? Number(m[1]) : 0; }

  /* 102 — חיזוק תלמידים: [עד מספר תלמידים, בפנימייה (מסלול 47/57), במסגרות אחרות] */
  var T102 = [[100, 24, 44], [150, 27, 51], [200, 30, 58], [300, 33, 65], [Infinity, 37, 73]];

  /* שנה עברית כמספר: תשפ"ח → 5788. גם 2023 (ספטמבר של שנת הפתיחה) → 5784. לא מזוהה → null */
  var GEM = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
  function hebYear(s) {
    s = String(s == null ? '' : s).trim();
    var g = s.match(/(19|20)\d\d/);
    if (g) return Number(g[0]) + 3761;
    var sum = 0, any = false;
    for (var i = 0; i < s.length; i++) if (GEM[s[i]]) { sum += GEM[s[i]]; any = true; }
    if (!any || sum < 100) return null;
    return sum < 1000 ? sum + 5000 : sum;
  }

  /* המספר שביקשו מתוך הטקסט החופשי: "6 ש"ש", "4*3=12", "100,000 ש"ח", "80 אש"ח" */
  function requested(amount, unit) {
    var s = String(amount == null ? '' : amount);
    if (s.indexOf('=') > -1) s = s.slice(s.lastIndexOf('=') + 1);
    var m = s.replace(/,/g, '').match(/\d+(\.\d+)?/);
    if (!m) return null;
    var v = Number(m[0]);
    if (unit === NIS && /אש"ח|אש״ח|אלף/.test(s)) v *= 1000;
    return v;
  }

  /* ctx: n (תלמידים בתחזית), boarding, rabbi, growing, openYear, year (השנה המתוכננת, "תשפ"ח"), units, barber.
     מחזיר { val: מספר או null (אין נוסחה), unit, why: איך חושב, need: מה חסר כדי לחשב, note: תנאי נוסף } */
  function entitle(k, c) {
    var n = Number(c.n || 0), has = n > 0;
    var r = { val: null, unit: HS, why: '', need: '', note: '' };
    var needN = function () { r.need = 'מספר התלמידים בכיתות'; return r; };
    /* מיטל, 25.12.26: רכז.ת חברתי.ת / פדגוגי.ת / תקשוב בלי השתתפות בהשתלמות: השעות רק בהמלצת המפקח.ת הפדגוגי.ת */
    if ((k === 'tik' || k === '118' || k === '119') && c.trainedPy === 'לא') { r.cond = true; r.condWhy = 'אין השתתפות בהשתלמות הייעודית' + (c.prevYear ? ' ב' + c.prevYear : ''); }
    switch (k) {
      case '102':
        if (!has) return needN();
        for (var i = 0; i < T102.length; i++) if (n <= T102[i][0]) { r.val = c.boarding ? T102[i][1] : T102[i][2]; break; }
        r.why = n + ' תלמידים, ' + (c.boarding ? 'בית ספר עם פנימייה' : 'בית ספר בלי פנימייה');
        return r;
      case '101':
        /* מיטל, 9.12.26: המנהל.ת ממלא.ת כמה עולים יש בכל קבוצה, והשעות מחושבות מזה. תכנון ישן בלי מספרים: סופרים מהפירוט */
        var cnt = {}, anyC = false;
        Object.keys(c.cnt || {}).forEach(function (k) { var v = Number(c.cnt[k] || 0); if (v > 0) { cnt[k] = v; anyC = true; } });
        if (!anyC) (c.rows || []).forEach(function (x) { if (x && x.cat) { cnt[x.cat] = (cnt[x.cat] || 0) + 1; anyC = true; } });
        if (!anyC) { r.need = 'כמה עולים יש בכל קבוצה'; return r; }
        var parts = [], tot = 0;
        ['newEth', 'newOther'].forEach(function (k) { if (cnt[k]) { var h = olimNew(cnt[k]); tot += h; parts.push(cnt[k] + ' ' + (k === 'newEth' ? 'עולים חדשים מאתיופיה / בני המנשה' : 'עולים חדשים משאר המדינות') + ' = ' + h); } });
        Object.keys(OLIM_PER).forEach(function (k) { if (cnt[k]) { var h = cnt[k] * OLIM_PER[k]; tot += h; parts.push(cnt[k] + ' ' + (k === 'back' ? 'תושבים חוזרים' : k === 'oldEth' ? 'ותיקים מאתיופיה / בני המנשה' : 'ותיקים משאר המדינות') + ' × ' + OLIM_PER[k] + ' = ' + h); } });
        r.val = tot; r.why = parts.join(' · ');
        if ((cnt.newEth || 0) > 29 || (cnt.newOther || 0) > 29) r.note = 'מעל 29 עולים חדשים: הטבלה נגמרת ב-32 ש"ש';
        return r;
      case '110':
        if (c.growing) {
          var o = hebYear(c.openYear), y = hebYear(c.year);
          if (!o || !y) { r.need = 'שנת הפתיחה של בית הספר (בפרטי בית ספר)'; return r; }
          var nth = y - o + 1;
          if (nth >= 1 && nth <= 5) {
            r.val = nth === 1 ? 20 : nth === 2 ? 15 : 10;
            r.why = 'בית ספר צומח, שנה ' + nth;
            return r;
          }
        }
        if (!has) return needN();
        if (n <= 100) { r.val = 10; r.why = 'בית ספר קטן (עד 100 תלמידים)' + (c.growing ? ', מעבר ל-5 שנות הצמיחה' : ''); return r; }
        r.val = 0; r.why = 'לא בצמיחה (5 השנים הראשונות) ומעל 100 תלמידים';
        return r;
      case '113':
        if (!c.boarding) { r.val = 0; r.why = 'רק לבית ספר עם פנימייה (מסמנים בפרטי בית ספר)'; return r; }
        if (!has) return needN();
        r.val = n <= 100 ? 10 : 15; r.why = n + ' תלמידים';
        return r;
      case '116':
        if ((c.units === '' || c.units == null) && c.rows && c.rows.length) c.units = c.rows.filter(function (x) { return x && (x.cls || x.n); }).length;
        if (c.units === '' || c.units == null) { r.need = 'הכיתות המעורבות'; return r; }
        r.val = Number(c.units); r.why = '1 ש"ש לכל כיתה מעורבת של בנים ובנות (' + Number(c.units) + ' כיתות)';
        r.note = 'לא לכיתות הומוגניות בבית ספר מעורב.';
        return r;
      case '106':
        if (!has) return needN();
        var n6 = Math.max(0, n - Number(c.n64 || 0));
        for (var j = 0; j < T106.length; j++) if (n6 <= T106[j][0]) { r.val = T106[j][2]; r.hours = T106[j][1]; break; }
        r.unit = NIS;
        r.why = n6 + ' תלמידים' + (c.n64 ? ' (בלי ' + c.n64 + ' במסלול 64)' : '') + ' · ' + r.hours + ' ' + HS;
        return r;
      case '120':
        /* תוכנית לקידום תלמידים בסוף יום הלימודים: אין מכסה קבועה, הבקשות נבחנות זו מול זו */
        r.why = 'לפי תוכנית שמאושרת. אין מכסה קבועה לבית ספר: הבקשות נבחנות זו מול זו';
        return r;
      case 'tik':
        /* 121 — רכז.ת טכנולוגיות למידה: 3 ש"ש לכל בית ספר (מסמך ההנחיות לתשפ"ח, 29.12.26) */
        r.val = 3; r.why = 'לכל בתי הספר';
        return r;
      case '119':
      case '118':
        if (!has) return needN();
        r.val = n <= 150 ? 4 : 5; r.why = n + ' תלמידים';
        if (k === '118') r.note = 'רק לבתי ספר ברפורמת החינוך היוצר.';
        return r;
      case '114':
        if (!c.rabbi) { r.val = 0; r.why = 'רק לבית ספר עם רב / ראש ישיבה (מסמנים בפרטי בית ספר)'; return r; }
        r.val = 12; r.why = 'מסלול אוכלוסייה דתית / חרדית';
        r.note = 'מסלולים 45/55 או 47/57.';
        return r;
      case '117':
        /* מיטל, 9.12.26: ההיקף = השעות שאושרו לבית הספר בטבלת העסקים הבית ספריים */
        var ok = (c.biz || []).filter(function (b) { return bizHours(b.appr) > 0; });
        r.val = ok.reduce(function (t, b) { return t + bizHours(b.appr); }, 0);
        r.why = ok.length ? ok.map(function (b) { return (b.megama || b.kind) + ' ' + bizHours(b.appr); }).join(' + ') : 'אין לבית הספר עסק מאושר';
        return r;
    }
    return r;
  }

  function fmt(v, unit) { return unit === NIS ? Number(v).toLocaleString('he-IL') + ' ' + NIS : v + ' ' + HS; }

  /* הבדיקה המלאה לסעיף: זכאות + האם המבוקש עובר אותה */
  /* המבוקש: סכום עמודת השעות בטבלה, או שדה השעות, או "היקף מבוקש" */
  function asked(act, unit, k) {
    if (!act) return null;
    if (k === '117' || k === 'tik') return null;   /* ההיקף נקבע בטבלת האישורים, אין "מבוקש" */
    if (k === '106') {   /* סל תפעולי: סכום עמודת התקציב בש"ח */
      var any = false, s6 = 0;
      (act.rows || []).forEach(function (x) { var v = x ? requested(x.budget, NIS) : null; if (v != null) { s6 += v; any = true; } });
      return any ? s6 : null;
    }
    if (act.rows && act.rows.some(function (x) { return x && x.hours; })) {
      var t = 0; act.rows.forEach(function (x) { var v = x ? requested(x.hours, unit) : null; if (v != null) t += v; }); return t;
    }
    if (act.hours) return requested(act.hours, unit);
    return requested(act.amount, unit);
  }
  function check(k, act, c) {
    var e = entitle(k, Object.assign({}, c, act ? { units: act.units, rows: act.rows, cnt: act.cnt, trainedPy: act.trainedPy } : {}));
    var req = asked(act, e.unit, k);
    e.req = req;
    e.over = e.val != null && req != null && req > e.val;
    e.text = e.val == null ? '' : fmt(e.val, e.unit);
    return e;
  }

  var api = { entitle: entitle, check: check, requested: requested, asked: asked, hebYear: hebYear, fmt: fmt, bizHours: bizHours, T102: T102, T101: T101, T106: T106 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TichnunHours = api;
})(this);
