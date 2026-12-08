/* מערכת התכנון — זכאות לפעילויות נוספות לפי "מסמך היערכות ותכנון לשנת תשפ"ז — עדכון מס' 5" (נספח ג').
   מיטל, 8.12.26: "תכניס את הכללים כחישוב אוטומטי". הדף מציג לכל סעיף כמה מגיע ומסמן בקשה שעוברת את זה.
   מספר התלמידים = התחזית לשנה הבאה (לפי הנוסחה אם יש נוכחות נובמבר, אחרת סך השכבות), כמו בחישוב החינוך המיוחד.
   שינוי בכלל = שינוי כאן בלבד. */
(function (root) {
  var HS = 'ש"ש', NIS = 'ש"ח';

  /* 102 — חיזוק תלמידים: [עד מספר תלמידים, בפנימייה (מסלול 47/57), במסגרות אחרות] */
  var T102 = [[100, 26, 46], [150, 29, 53], [200, 32, 60], [300, 35, 67], [Infinity, 39, 75]];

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
    var needN = function () { r.need = 'התחזית בשכבות'; return r; };
    switch (k) {
      case '102':
        if (!has) return needN();
        for (var i = 0; i < T102.length; i++) if (n <= T102[i][0]) { r.val = c.boarding ? T102[i][1] : T102[i][2]; break; }
        r.why = n + ' תלמידים, ' + (c.boarding ? 'בית ספר עם פנימייה' : 'בית ספר בלי פנימייה');
        return r;
      case '101':
        r.why = 'אין סף קבוע במסמך: לפי מספר העולים ופירוט השעות לכל תלמיד.';
        return r;
      case '110':
        if (c.growing) {
          var o = hebYear(c.openYear), y = hebYear(c.year);
          if (!o || !y) { r.need = 'שנת הפתיחה של בית הספר (בפרטים וסימונים)'; return r; }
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
        if (!c.boarding) { r.val = 0; r.why = 'רק לבית ספר עם פנימייה (מסמנים בפרטים וסימונים)'; return r; }
        if (!has) return needN();
        r.val = n <= 100 ? 10 : 15; r.why = n + ' תלמידים';
        return r;
      case '116':
        if (c.units === '' || c.units == null) { r.need = 'מספר הכיתות המעורבות'; return r; }
        r.val = Number(c.units); r.why = '1 ש"ש לכל כיתה מעורבת של בנים ובנות (' + Number(c.units) + ' כיתות)';
        r.note = 'לא לכיתות הומוגניות בבית ספר מעורב.';
        return r;
      case '106':
        r.val = 100000; r.unit = NIS; r.why = 'עד 100 אש"ח לבית ספר';
        return r;
      case '119':
      case '118':
        if (!has) return needN();
        r.val = n <= 150 ? 4 : 5; r.why = n + ' תלמידים';
        if (k === '118') r.note = 'רק לבתי ספר ברפורמת החינוך היוצר.';
        return r;
      case '114':
        if (!c.rabbi) { r.val = 0; r.why = 'רק לבית ספר עם רב / ראש ישיבה (מסמנים בפרטים וסימונים)'; return r; }
        r.val = 12; r.why = 'מסלול אוכלוסייה דתית / חרדית';
        r.note = 'מסלולים 45/55 או 47/57.';
        return r;
      case '117':
        if (c.units === '' || c.units == null) { r.need = 'מספר העסקים הבית ספריים'; return r; }
        var b = Number(c.units);
        r.val = b <= 0 ? 0 : b === 1 ? 18 : 26;
        r.why = b <= 0 ? 'אין עסק' : b === 1 ? 'עסק אחד בהיקף מלא' : b + ' עסקים';
        if (c.barber) { r.val += 15; r.why += ' + מספרה קהילתית / משנה'; }
        return r;
    }
    return r;
  }

  function fmt(v, unit) { return unit === NIS ? Number(v).toLocaleString('he-IL') + ' ' + NIS : v + ' ' + HS; }

  /* הבדיקה המלאה לסעיף: זכאות + האם המבוקש עובר אותה */
  function check(k, act, c) {
    var e = entitle(k, Object.assign({}, c, act ? { units: act.units, barber: act.barber } : {}));
    var req = act ? requested(act.amount, e.unit) : null;
    e.req = req;
    e.over = e.val != null && req != null && req > e.val;
    e.text = e.val == null ? '' : fmt(e.val, e.unit);
    return e;
  }

  var api = { entitle: entitle, check: check, requested: requested, hebYear: hebYear, fmt: fmt, T102: T102 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TichnunHours = api;
})(this);
