/* הבית של רויטל — מעטפת עם תפריט צד (כמו אדווה ומנור), 7.10.26.
   תפריט הצד: סקירה + 64 בתי הספר לפי מפקח.ת. כל בית ספר = עמוד אחד עם כל מה שיש עליו.
   מקורות (כל אחד נטען ונכשל בנפרד, שמות עוברים SchoolNames.canon):
     data/mosdot.json            — 64 בתי הספר, רשת, מחוז, מגזר, מפקח.ת, מגמות (ציבורי, בלי פרטי קשר)
     admin-contacts (שער)         — מנהלים ומפקחים עם טלפון ומייל (מוגן, מרחב all/mosdot)
     נספח mode:view (טוקן)        — בעלי התפקידים עם פרטים ומה חסר
     מנור registration.count      — מספרי רישום המורים לבית ספר
     מצבת ?mode=list              — מספר תלמידים בלבד (לא חוסר — הוסר 7.10.26)
     pikuah-data (שער)            — מיפוי בית ספר, ביקורי תשפ״ו, יעדים מהוועדה (מוגן, מסונן לפי מפקח.ת בשרת)
     הבית של המפקח visit.list     — תאריכי הביקורים החדשים, ל"דורש תשומת לב"
   שום מפתח ושום פרט אישי לא יושבים בקובץ הזה. */
(function () {
  'use strict';

  var GAS = 'https://script.google.com/macros/s/';
  var SRC = {
    mosdot:  'https://pedagogiamh.co.il/data/mosdot.json',
    nispach: GAS + 'AKfycbxWOnOiuylnRSKFn2g7hkQnxhDikku9CK_ns9HZh64208C_HpN51rhbLAskD8PAs6UQFg/exec',
    menor:   GAS + 'AKfycbwLs0UR-N58hb9lx7-8gso9LyeUbXGrfA-IhB8g4EkgiQMRlXcDVyOPHGMWi6aZI9nv9Q/exec?action=registration.count&by=school',
    matz:    GAS + 'AKfycbwcB3aD6xeuToMUZ_guNqwRdE4G2SQd499MyAf7QiGoWP2teg-aDpskgFuFmNvfp_GPMw/exec?mode=list',
    /* השתלמות מוסדית (בית ספרית) — שורה לכל בקשה, בלי פרטי מנהל */
    bs:      GAS + 'AKfycbw3JdztW3jnIi61SdrVSKW_zTaPvtp7L9ohYtdhq-mMLAtvyzW7imw1d5uSi5IneKNywQ/exec?mode=public',
    /* רישום להשתלמויות המקוונות — מספרים בלבד לכל בית ספר */
    rg:      GAS + 'AKfycbxapV13H61PPngDI3TvFO8sOVA47XlZ20AlN2deuPQEik2TnbSBDAtYQdkWkt867aYI/exec?mode=schools'
  };
  var MENOR_LINK = 'https://pedagogiamh.co.il/hadrachot/ministry/rishum-morim.html';
  var MENOR_VIEW = 'https://pedagogiamh.co.il/hadrachot/ministry/';   /* "מבט ארצי" — רויטל = ministry במנור */
  /* המבט של כל מפקח.ת במנור (8.10.26) — slug מ-TS_INSPECTORS ב-hadrachot/assets/guides.js. רביב ושרונה = מבט לפי בתי ספר */
  var MABAT = { 'ליאת צבר': 'liat', 'סיגלית דאי': 'sigalit', 'יששכר חפץ': 'yisachar', 'רויטל אמיר': 'revital',
                'ויסאם סואלחה': 'wesam', 'יסמין אמון': 'yasmin', 'רביב שורץ': 'raviv', 'שרונה בלוך': 'sharona' };
  function myMenorView() {
    if (adminView()) return MENOR_VIEW;
    var n = SUPNAME.replace(/\s+/g, ' '), slug = MABAT[n];
    if (!slug) Object.keys(MABAT).forEach(function (k) { if (!slug && n && (n.indexOf(k) > -1 || k.indexOf(n) > -1)) slug = MABAT[k]; });
    return slug ? 'https://pedagogiamh.co.il/hadrachot/mabat/?i=' + slug : '';
  }
  /* קישורים פתוחים שמפקח.ת שולח.ת למנהלים ולבעלי התפקידים (8.10.26) — בראש "טפסים פעילים" */
  var OPEN_LINKS = [
    ['רישום להשתלמויות · בעלי התפקידים', 'רכזים חברתיים, מת״ליות, חונכים, רכזים פדגוגיים, נתיבים לקריירה ושירות לאומי', 'https://pedagogiamh.co.il/hishtalmuyot.html#rishum'],
    ['השתלמות מוסדית · הטופס למנהלים', 'בקשה להשתלמות בית ספרית, שעוברת לאישור המפקח.ת', 'https://pedagogiamh.co.il/hishtalmut-beit-sifrit.html'],
    ['נספח בעלי התפקידים · הטופס למנהלים', 'מי ממלא כל תפקיד בבית הספר', 'https://pedagogiamh.co.il/nispach-baaley-tafkidim.html'],
    ['רישום מורים למנור', 'קישור אחד לכל המורים: מייל וקוד, השתלמות ויח״ל', 'https://pedagogiamh.co.il/hadrachot/teacher/']
  ];
  /* מעקב לכל קישור פתוח (מיטל, 8.10.26): מי מבתי הספר שבתצוגה מילא ומי לא — אותם נתונים כמו "מה חסר".
     השתלמות מוסדית שממתינה לאישור, נספח עם תפקידים חסרים ורישום לחלק מההשתלמויות = מילאו, עם תגית. [מקור, מה חסר — לנוסח התזכורת] */
  var OL_TRACK = [['rg', 'רישום בעלי התפקידים להשתלמויות'], ['bs', 'בקשת ההשתלמות המוסדית'],
                  ['nispach', 'נספח בעלי התפקידים'], ['menor', 'רישום המורים למנור']];
  /* הבית של המפקח — ביקורים, דוחות, משימות ומסמכים. רויטל = "מטה" בלשונית מפקחים שם, ורואה את כל המפקחים */
  var MEF_EXEC = GAS + 'AKfycbxyhvbkVUtydT70TH5Q2fYXu-MpFfAv0qxX7K-RzsSvt7UWXoxwjHun1zwK6MJQj6_K/exec';
  var MENOR_LOW = 0.5;
  var BS_LINK = 'https://pedagogiamh.co.il/sikum-hishtalmuyot.html';
  var RG_LINK = 'https://pedagogiamh.co.il/sikum-rishum-hishtalmuyot.html';
  var WS = [['social', 'רכזים חברתיים'], ['matal', 'מת״ליות'], ['career', 'נתיבים לקריירה'],
            ['honchim', 'מורים חונכים'], ['ped', 'רכזים פדגוגיים'], ['sherut', 'שירות לאומי']];
  /* סוגי החוסרים — הסדר הזה הוא הסדר בכל הרשימות */
  var GAP_KINDS = [['nispach', 'נספח בעלי תפקידים'], ['bs', 'השתלמות מוסדית'], ['rg', 'רישום להשתלמויות'],
                   ['menor', 'רישום מורים למנור'], ['sal', 'סל תוכניות'], ['vaad', 'ועדה מלווה']];   /* מצבת התלמידים הוסרה (מיטל, 7.10.26) */
  /* המונים ב"מה חסר" (מיטל, 7.12.26): המספר הגדול = מי שהשלים, והחוסרים מתחת. "16 מתוך 64" נקרא כאילו רק 16 הגישו */
  var GAP_DONE = { nispach: 'הגישו', bs: 'אושרו', rg: 'נרשמו לכל ההשתלמויות', menor: 'כל המורים נרשמו', sal: 'הגישו', vaad: 'בלי חוסר' };
  /* לא בחניכות (מיטל): לא נספרים בחוסרי חניכות, וגם רכז.ת חניכות לא נחשב תפקיד חסר בנספח */
  var NO_CHANICHUT = { '64103': 'כפר עקב', '42925': 'אור דניאל', '64101': 'סור באהר' };
  /* "דורש תשומת לב" — אותות לפיקוח, לא חוסרים של בית הספר (מיטל, 7.10.26). לכן בלי מייל למנהל.ת */
  var FLAG_KINDS = [['visit', 'לא היה ביקור 3 חודשים'], ['risk', 'במצב סיכון (מדד או פחות מ-100 תלמידים)'], ['goals', 'אין יעדים מהוועדה'],
                    ['aklim', 'אקלים: פער או ירידה']];
  var VISIT_DAYS = 90;
  /* בית ספר עם פחות מ-100 תלמידים = בסיכון (רויטל; מיטל אישרה 12.10.26). אותו כלל בתובי (SMALL_SCHOOL_) */
  var SMALL_SCHOOL = 100;
  /* שאלון אקלים תשפ"ו (מיטל, 7.10.26): ממד חריג = 12 נקודות ומעלה מתחת להשוואה, או ירידה של 12 ומעלה
     מתשפ"ה. כרטיס עם פחות מ-10 משיבים מוצג עם הערה, ולא נכנס להתראות */
  var AKL_GAP = 12, AKL_MIN = 10;
  var AKL_AUD = ['מורים', 'תלמידים', 'פדגוגיה'];
  var LV = { 'יציב ומתקדם': 'ok', 'בתהליך/דורש חיזוק': 'warn', 'במצב סיכון': 'bad' };
  /* קבוצות המדדים במיפוי — כל קבוצה מתחילה במדד הזה, לפי סדר העמודות */
  var LV_GROUPS = [['אקלים בית ספרי', 'אקלים, חוסן ומענים'], ['איכות ההוראה', 'הוראה ולמידה'], ['הערכה כללית של המנהל', 'ניהול']];

  var I = {
    home:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
    cal:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    car:   '<svg class="car" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.9.4 5 2.8 5 5.8"/></svg>',
    book:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16M8 16V9M13 16V6M18 16v-4"/></svg>',
    doc:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 7-7"/><rect x="3" y="4" width="18" height="16" rx="3"/></svg>',
    ext:   '<svg class="ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
    mail:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    copy:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    flag:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
    chat:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>',
    send:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/></svg>'
  };

  var $ = function (id) { return document.getElementById(id); };
  /* ===== מי נכנס.ה (7.10.26: הבית נפתח גם למפקחים) =====
     all (רויטל, מיטל) = כל בתי הספר. pikuah = רק בתי הספר של המפקח.ת (גם השרת מסנן — זה רק התצוגה).
     ?as=<שם> — אדמין רואה את הבית בדיוק כמו המפקח.ת הזה/ו (לבדיקה ולהדגמה). */
  var ME = null, IS_ADMIN = false, AS = '', SUPNAME = '';
  function whoAmI() {
    ME = (window.PMH_AUTH && PMH_AUTH.user()) || {};
    IS_ADMIN = (ME.spaces || []).some(function (x) { return String(x).trim() === 'all'; });
    var m = location.search.match(/[?&]as=([^&]+)/);
    AS = IS_ADMIN && m ? decodeURIComponent(m[1].replace(/\+/g, ' ')).trim() : '';
    SUPNAME = IS_ADMIN ? AS : String(ME.name || '').trim();
  }
  function adminView() { return IS_ADMIN && !AS; }
  var SN = window.SchoolNames || { canon: function (n) { return n; } };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s || '').replace(/[״"׳'\-–—·.,()/]/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ===== רשת ===== */
  function fetchJson(url, opts, ms, tries) {
    tries = tries || 3;
    return new Promise(function (res, rej) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; rej(new Error('timeout')); } }, ms);
      fetch(url, opts).then(function (r) { return r.json(); })
        .then(function (j) { if (!done) { done = true; clearTimeout(t); res(j); } })
        .catch(function (e) { if (!done) { done = true; clearTimeout(t); rej(e); } });
    }).catch(function (e) {
      if (tries > 1) return fetchJson(url, opts, ms, tries - 1);
      throw e;
    });
  }
  function token() {
    var keys = ['localStorage', 'sessionStorage'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var s = JSON.parse(window[keys[i]].getItem('pmh_auth') || 'null');
        if (s && s.token && s.exp > Date.now()) return s.token;
      } catch (e) { /* אחסון חסום */ }
    }
    return '';
  }

  /* ===== מצב ===== */
  var SCHOOLS = [], BY = {}, BYSEMEL = {}, CONTACTS = [];
  var ST = { contacts: 'load', nispach: 'load', menor: 'load', matz: 'load', bs: 'load', rg: 'load', sherut: 'load', pk: 'load', mv: 'load', sal: 'load', vaad: 'load', vaadDoc: 'load', noar: 'load', tcn: 'load', wait: 'load', tg: 'load', ck: 'load', plan: 'load', ishit: 'load' };
  /* בנות שירות — מהמפתח המוגן admin-sherut בשער (גיליון "בנות שירות — אדמין המוסדות", בלי ת"ז) */
  var SHERUT_ROLE = 'בנות שירות';
  var CUR = '';     /* '' = סקירה · 's:<סמל>' = בית ספר · 'r:<תפקיד>' = לפי תפקיד */
  var CORE = [];
  var MEF = {};     /* סמל → {st:'load'|'ok'|'err'|'noaccess', d} */
  var OPENSEC = { head: true };   /* אילו מקטעים פתוחים — נשמר בין בתי ספר */
  /* לשוניות בעמוד בית ספר (מיטל, 7.10.26: "הדף ארוך מדי") — "פיקוח" מפוצל לשתיים */
  var TABS = [['ov', 'סקירה'], ['ppl', 'אנשים'], ['map', 'מיפוי ויעדים'], ['vaad', 'ועדה מלווה'], ['akl', 'אקלים'], ['vis', 'ביקורים ומשימות'], ['sal', 'סל תוכניות'], ['lrn', 'למידה']];
  var STAB = 'ov';

  function supsOf(s) { return s.sups && s.sups.length ? s.sups : [s.sup]; }

  /* ===== טלפון: הגיליון מוריד אפס מוביל (0508711450 → 508711450) ===== */
  function phoneOf(v) {
    var s = String(v || '').replace(/[^\d+]/g, '');
    if (s.indexOf('+972') === 0) s = '0' + s.slice(4);
    if (/^5\d{8}$/.test(s) || /^[2-9]\d{7}$/.test(s)) s = '0' + s;
    if (/^05\d{8}$/.test(s)) return s.slice(0, 3) + '-' + s.slice(3);
    if (/^0[2-9]\d{7}$/.test(s)) return s.slice(0, 2) + '-' + s.slice(2);
    return s;
  }
  function telA(p) { p = phoneOf(p); return p ? '<a href="tel:' + esc(p.replace(/[^\d+]/g, '')) + '" dir="ltr">' + esc(p) + '</a>' : ''; }
  /* תא מייל יכול להכיל כמה כתובות (ארגוני + פרטי), מופרדות בפסיק */
  function mailA(m) {
    return String(m || '').split(/[\s,;]+/).filter(function (x) { return x.indexOf('@') > 0; }).map(function (x) {
      return '<a href="mailto:' + esc(x) + '" dir="ltr">' + esc(x) + '</a>';
    }).join(' ');
  }
  /* כל המיילים של איש קשר: עמודת "מייל" + עמודת "מייל נוסף" (אם נוספה בגיליון) */
  function cMail(c) { return c ? [c['מייל'], c['מייל נוסף']].filter(Boolean).join(', ') : ''; }
  function initials(n) { var p = String(n || '').trim().split(/\s+/); return esc((p[0] || '').charAt(0) + (p[1] || '').charAt(0)); }

  function toast(t) {
    var el = $('toast');
    el.textContent = t; el.classList.add('on');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('on'); }, 1800);
  }
  function copy(text) {
    var ok = function () { toast('הועתק'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, function () { fb(); ok(); });
    else { fb(); ok(); }
    function fb() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  /* ===== טעינה ===== */
  function start() {
    $('main').innerHTML = '<div class="loading">טוען את בתי הספר…</div>';
    fetchJson(SRC.mosdot, {}, 20000).then(function (m) {
      SCHOOLS = m.schools || [];
      SCHOOLS.forEach(function (s) {
        var r = { s: s, nispach: null, menor: null, matz: null };
        BY[s.name] = r; BYSEMEL[String(s.semel)] = r;
      });
      if (SUPNAME) SCHOOLS = SCHOOLS.filter(function (s) { return supsOf(s).indexOf(SUPNAME) > -1; });
      var mine = {}; SCHOOLS.forEach(function (s) { mine[String(s.semel)] = 1; });
      Object.keys(BYSEMEL).forEach(function (k) { if (!mine[k]) delete BYSEMEL[k]; });
      $('meCount').textContent = SCHOOLS.length + ' בתי ספר';
      if (!SCHOOLS.length) {
        $('main').innerHTML = '<div class="card"><b>עוד לא משויכים לחשבון הזה בתי ספר.</b><div class="small">אם זו טעות, כתבו למיטל — היא תעדכן את השיוך.</div></div>';
        return;
      }
      CUR = fromHash();
      side(); render();
      document.dispatchEvent(new Event('revital:ready'));
      loadContacts(); loadSherut(); loadNispach(); loadMenor(); loadMatz(); loadBs(); loadRg();
      loadPikuah(); loadMefVisits(); loadForms(); loadWait();
    }).catch(function () {
      $('main').innerHTML = '<div class="card"><b>לא הצלחתי לטעון את רשימת בתי הספר.</b> <button class="btn" id="retry">לנסות שוב</button></div>';
      $('retry').onclick = start;
    });
  }
  function loaded(k, ok) { ST[k] = ok ? 'ok' : 'err'; side(); render(); }

  /* "מה מחכה לך?" (מיטל, 8.10.26) — בקשות השתלמות מוסדית שממתינות לאישור, עם הקישור האישי.
     מגיע רק דרך השער, מסונן לבתי הספר של המחובר.ת. חוזרים לטאב אחרי אישור → נטען מחדש */
  var WAIT = [];
  function loadWait() {
    if (!window.PMH_AUTH || !PMH_AUTH.load) return loaded('wait', false);
    PMH_AUTH.load('hishtal-wait').then(function (res) {
      if (!(res && res.ok && Array.isArray(res.data))) return loaded('wait', false);
      WAIT = res.data; loaded('wait', true);
    }, function () { loaded('wait', false); });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && ST.wait && ST.wait !== 'load' && SCHOOLS.length) loadWait();
  });

  function loadContacts() {
    if (!window.PMH_AUTH || !PMH_AUTH.load) return loaded('contacts', false);
    PMH_AUTH.load('admin-contacts').then(function (r) {
      if (r && r.ok && Array.isArray(r.data)) { CONTACTS = r.data; loaded('contacts', true); }
      else loaded('contacts', false);
    }, function () { loaded('contacts', false); });
  }
  function loadSherut() {
    if (!window.PMH_AUTH || !PMH_AUTH.load) return loaded('sherut', false);
    PMH_AUTH.load('admin-sherut').then(function (res) {
      if (!(res && res.ok && Array.isArray(res.data))) return loaded('sherut', false);
      res.data.forEach(function (row) {
        var r = BY[SN.canon(String(row['בית ספר'] || '').trim())];
        if (r) (r.sherut = r.sherut || []).push(row);
      });
      loaded('sherut', true);
    }, function () { loaded('sherut', false); });
  }
  function sherutDates(row) {
    function d(v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + '.' + (+m[2]) + '.' + m[1].slice(2) : String(v || ''); }
    return row['תחילת שירות'] ? 'שירות ' + d(row['תחילת שירות']) + '–' + d(row['סיום שירות']) : String(row['סטטוס'] || '');
  }
  /* בת שירות בצורה של בעל.ת תפקיד, כדי שכל הרשימות והמיילים יעבדו עליה כרגיל */
  function sherutPerson(row) {
    return {
      role: SHERUT_ROLE, detail: row['רכזת'] ? 'רכזת: ' + row['רכזת'] : '', name: String(row['שם'] || ''),
      phone: String(row['נייד'] || row['e164'] || ''), email: String(row['מייל'] || ''),
      note: [row['עיר'], sherutDates(row)].filter(Boolean).join(' · ')
    };
  }
  function loadNispach() {
    fetchJson(SRC.nispach, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ mode: 'view', token: token() })
    }, 45000).then(function (d) {
      if (!d || !d.ok) {
        if (d && d.error === 'badsession' && window.PMH_AUTH) { PMH_AUTH.logout(); return; }
        throw new Error();
      }
      CORE = d.core || [];
      d.schools.forEach(function (x) {
        var r = BY[SN.canon(x.school)];
        if (!r) return;
        /* בתי ספר שלא בחניכות (מיטל, 7.12.26) — רכז.ת חניכות לא נחשב תפקיד חסר */
        if (NO_CHANICHUT[String(r.s.semel)] && x.missing) x.missing = x.missing.filter(function (m) { return m.indexOf('רכז.ת חניכות') !== 0; });
        r.nispach = x;
      });
      loaded('nispach', true);
    }).catch(function () { loaded('nispach', false); });
  }
  function loadMenor() {
    fetchJson(SRC.menor, {}, 45000).then(function (d) {
      if (!d || !d.ok) throw new Error();
      Object.keys(d.bySchool || {}).forEach(function (k) { var r = BY[SN.canon(k)]; if (r) r.menor = d.bySchool[k]; });
      loaded('menor', true);
    }).catch(function () { loaded('menor', false); });
  }
  function loadMatz() {
    fetchJson(SRC.matz, {}, 30000).then(function (d) {
      (d.rows || []).forEach(function (row) {
        var r = BY[SN.canon(row[1])];
        if (r) r.matz = { principal: row[0], n: Number(row[2]) || 0 };
      });
      loaded('matz', true);
    }).catch(function () { loaded('matz', false); });
  }

  function loadBs() {
    fetchJson(SRC.bs, {}, 45000).then(function (d) {
      /* שליחה חוזרת מוסיפה שורה — האחרונה לפי הסדר היא הקובעת */
      (d.rows || []).forEach(function (row) {
        var r = BYSEMEL[String(row['סמל מוסד'] || '').trim()] || BY[SN.canon(row['בית הספר'])];
        if (r) r.bs = { status: String(row['סטטוס'] || ''), name: String(row['שם ההשתלמות'] || ''), ts: String(row['חותמת זמן'] || '') };
      });
      loaded('bs', true);
    }).catch(function () { loaded('bs', false); });
  }
  function loadRg() {
    fetchJson(SRC.rg, {}, 45000).then(function (d) {
      Object.keys(d.schools || {}).forEach(function (k) { var r = BY[SN.canon(k)]; if (r) r.rg = d.schools[k]; });
      loaded('rg', true);
    }).catch(function () { loaded('rg', false); });
  }

  /* מיפוי, ביקורי תשפ״ו ויעדים — מהשער. השרת מחזיר רק את בתי הספר של המחובר.ת (all = הכול) */
  function loadPikuah() {
    if (!window.PMH_AUTH || !PMH_AUTH.load) { ST.sal = ST.akl = ST.vaad = ST.vaadDoc = ST.noar = ST.tcn = ST.ck = 'err'; return loaded('pk', false); }
    PMH_AUTH.load('pikuah-data').then(function (res) {
      var d = res && res.ok && res.data;
      if (!d || d.error) { ST.sal = ST.akl = ST.vaad = ST.vaadDoc = ST.noar = ST.tcn = ST.tg = ST.ck = ST.plan = 'err'; return loaded('pk', false); }
      SCHOOLS.forEach(function (s) { var r = BY[s.name]; r.mipui = []; r.bik = []; r.yaad = ''; r.sal = null; r.akl = []; r.aklWeak = []; r.vaad = []; r.tg = []; r.ck = []; r.ishit = []; r.tich = []; });
      /* ביקורים וועדות מתוכננים מהלו"ז של המפקח.ת (יששכר, 13.10.26) — הקרוב ראשון. לא נספרים כביקורים */
      (d.tichnun || []).forEach(function (row) { var r = at(row); if (r) r.tich.push(row); });
      SCHOOLS.forEach(function (s) { BY[s.name].tich.sort(function (a, b) { return String(a['תאריך']).localeCompare(String(b['תאריך'])); }); });
      /* תוכנית אישית לבית ספר (קובץ המפקחים, קיץ 2026) — 13.10.26. בשער שלפני כן אין את המפתח */
      ST.ishit = Array.isArray(d.ishit) ? 'ok' : 'err';
      (d.ishit || []).forEach(function (row) { var r = at(row); if (r) r.ishit.push(row); });
      /* האם עמדו בתוכנית האישית (7.12.26) — שורה אחת לבית ספר */
      (d.ishitCheck || []).forEach(function (row) {
        var r = at(row), mk = {};
        try { mk = JSON.parse(String(row['סימונים'] || '{}')) || {}; } catch (e) { mk = {}; }
        if (r) r.ic = { marks: mk, by: String(row['עודכן ע"י'] || ''), at: String(row['עודכן'] || '') };
      });
      /* צ׳ק ליסט ביקור (8.10.26) — שורה לכל ביקור, החדש ראשון. בשער שלפני כן אין את המפתח */
      ST.ck = Array.isArray(d.checklist) ? 'ok' : 'err';
      /* תוכניות עבודה של מפקחים (8.10.26) — מפקח.ת מקבל.ת רק את שלו/ה */
      ST.plan = Array.isArray(d.plans) ? 'ok' : 'err';
      PLANS = {};
      (d.plans || []).forEach(function (row) { if (String(row['שנה'] || '') === 'תשפ"ז') PLANS[String(row['מפקח.ת'] || '').trim()] = planParse(row); });
      (d.checklist || []).forEach(function (row) { var r = at(row); if (r) r.ck.push(ckParse(row)); });
      SCHOOLS.forEach(function (s) { BY[s.name].ck.sort(function (a, b) { return b.date.localeCompare(a.date); }); });
      /* תגובות מפקחים על חוסרים (8.10.26) — החדשה ראשונה */
      ST.tg = Array.isArray(d.tguvot) ? 'ok' : 'err';
      (d.tguvot || []).forEach(function (row) { var r = at(row); if (r) r.tg.push(row); });
      SCHOOLS.forEach(function (s) { BY[s.name].tg.sort(function (a, b) { return String(b['תאריך']).localeCompare(String(a['תאריך'])); }); });
      /* ועדות מלוות (8.10.26): בשער שלפני כן אין את המפתח — אז "לא נטען", ולא חוסר לכולם */
      ST.vaadDoc = Array.isArray(d.vaadot) && d.vaadot.length ? 'ok' : 'err';
      /* מנוער ומהתכנון (7.12.26): תלמידים, התמדה, חניכות, מעגל, תכנון וחוסרי הוועדה. בשער שלפני כן אין את המפתח */
      var nz = d.noar && d.noar.schools, nerr = (d.noar && d.noar.err) || [];
      ST.noar = nz && nerr.indexOf('noar') < 0 ? 'ok' : 'err';
      ST.vaad = ST.noar;   /* חוסר הוועדה המלווה בא ממעגל דרך נוער */
      ST.tcn = nz && nerr.indexOf('tichnun') < 0 ? 'ok' : 'err';
      SCHOOLS.forEach(function (s) { BY[s.name].noar = nz ? (nz[String(s.semel)] || { talmidim: {}, hatmada: {}, sys: {}, gaps: [], rasmi: {} }) : null; });
      /* נתוני המשרד (11.12.26): בשער שלפני כן אין rasmi באף בית ספר — אז המקטע לא מוצג (old), לא "לא נטען" */
      ST.rasmi = !nz || nerr.indexOf('noar') > -1 || nerr.indexOf('rasmi') > -1 ? 'err'
        : (Object.keys(nz).some(function (k) { return nz[k] && nz[k].rasmi; }) || !Object.keys(nz).length ? 'ok' : 'old');
      (d.vaadot || []).forEach(function (row) { var r = at(row); if (r) r.vaad.push(row); });
      /* אקלים: בשער שלפני 7.10.26 אין את המפתח — אז "לא נטען", לא "לא התקבל דוח" */
      ST.akl = Array.isArray(d.aklim) && d.aklim.length ? 'ok' : 'err';
      (d.aklim || []).forEach(function (row) { var r = at(row); if (r) r.akl.push(row); });
      (d.aklimWeak || []).forEach(function (row) { var r = at(row); if (r) r.aklWeak.push(row); });
      (d.sal || []).forEach(function (row) { var r = at(row); if (r) r.sal = row; });
      function at(row) { return BYSEMEL[String(row['סמל מוסד'] || '').trim()]; }
      (d.mipui || []).forEach(function (row) { var r = at(row); if (r) r.mipui.push(row); });
      (d.bikurim || []).forEach(function (row) { var r = at(row); if (r) r.bik.push(row); });
      (d.yaadim || []).forEach(function (row) { var r = at(row); if (r) r.yaad = String(row['יעדים מהוועדה האחרונה'] || '').trim(); });
      SCHOOLS.forEach(function (s) {
        var r = BY[s.name];
        r.mipui.sort(function (a, b) { return String(b['תאריך קליטת טופס']).localeCompare(String(a['תאריך קליטת טופס'])); });
        r.bik.sort(function (a, b) { return String(b['תאריך']).localeCompare(String(a['תאריך'])); });
      });
      ST.sal = 'ok';
      loaded('pk', true);
    }, function () { ST.sal = 'err'; ST.akl = 'err'; ST.vaad = 'err'; ST.vaadDoc = 'err'; ST.noar = 'err'; ST.tcn = 'err'; ST.tg = 'err'; ST.ck = 'err'; ST.plan = 'err'; loaded('pk', false); });
  }
  /* הביקורים החדשים (תשפ״ז) יושבים בבית של המפקח — רק התאריך האחרון לכל בית ספר */
  function loadMefVisits() {
    fetchJson(MEF_EXEC, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'visit.list', token: token() })
    }, 45000, 2).then(function (d) {
      if (!d || !d.ok) throw new Error();
      (d.visits || []).forEach(function (v) {
        var r = BYSEMEL[String(v.school_id)], dt = String(v.date || '').slice(0, 10);
        if (r && dt && (!r.mvLast || dt > r.mvLast)) r.mvLast = dt;
      });
      loaded('mv', true);
    }).catch(function () { loaded('mv', false); });
  }

  /* ===== מה חסר בבית ספר — מקור אחד לרשימות, לנקודות בתפריט ולמיילים ===== */
  function rate(r) { return r.menor && r.menor.t ? r.menor.r / r.menor.t : null; }
  function rgTotal(r) {
    var n = 0;
    WS.forEach(function (w) { n += Number(r.rg && r.rg[w[0]]) || 0; });
    return n;
  }
  function gaps(r) {
    var out = [];
    if (ST.nispach === 'ok') {
      /* חוסר = הנספח לא הוגש. תפקיד לא מאויש מוצג בעמוד בית הספר ולא נספר כחוסר (מיטל, 7.12.26) */
      if (!r.nispach || !r.nispach.submitted) out.push({ k: 'nispach', t: 'נספח בעלי התפקידים לא הוגש' });
    }
    if (ST.bs === 'ok') {
      var st = r.bs ? r.bs.status : '';
      if (!r.bs) out.push({ k: 'bs', t: 'השתלמות מוסדית לא הוגשה' });
      else if (st.indexOf('ממתין') > -1) out.push({ k: 'bs', t: 'השתלמות מוסדית ממתינה לאישור המפקח.ת' });
      else if (st.indexOf('נדח') > -1 || st.indexOf('הוחזר') > -1) out.push({ k: 'bs', t: 'השתלמות מוסדית: ' + st + ' · צריך להגיש מחדש' });
    }
    /* כל השתלמות בנפרד (מיטל, 7.10.26): בית ספר שאף אחד ממנו לא נרשם להשתלמות מסוימת = חוסר */
    if (ST.rg === 'ok') {
      /* שירות לאומי — חוסר רק בבית ספר שיש בו בנות שירות (מיטל, 7.12.26) */
      var wsFor = WS.filter(function (w) { return w[0] !== 'sherut' || (ST.sherut === 'ok' && (r.sherut || []).length > 0); });
      var noWs = wsFor.filter(function (w) { return !(Number(r.rg && r.rg[w[0]]) > 0); }).map(function (w) { return w[1]; });
      if (noWs.length === wsFor.length) out.push({ k: 'rg', t: 'לא נרשם אף אחד לאף השתלמות' });
      else if (noWs.length) out.push({ k: 'rg', t: 'לא נרשמו ל: ' + noWs.join(', ') });
    }
    /* מנור: המצב של כל בית ספר, לא רק מתחת לסף — כל מורה שלא נרשם נחשב */
    if (ST.menor === 'ok') {
      if (!r.menor || !r.menor.t) out.push({ k: 'menor', t: 'מנור: אין מורים רשומים לבית הספר' });
      else if (r.menor.r < r.menor.t) out.push({ k: 'menor', t: 'מנור: נרשמו ' + r.menor.r + ' מתוך ' + r.menor.t + ' מורים · ' + (r.menor.t - r.menor.r) + ' טרם נרשמו' });
    }
    salGap(r, out);
    /* ועדה מלווה (מיטל, 8.10.26): נוסח שנכון גם אם הוועדה התקיימה ורק המסמך לא הגיע */
    /* ועדה מלווה — מהנתונים של מעגל דרך נוער (מיטל, 7.12.26): חוסר שבוע לפני מועד הוועדה אם בית הספר לא התחיל למלא */
    if (ST.vaad === 'ok' && r.noar) r.noar.gaps.forEach(function (g) {
      if (/^tofes:vaada(-b)?$/.test(g.sub)) out.push({ k: 'vaad', t: g.text || 'ועדה מלווה: טרם התחילו למלא' });
    });
    return out;
  }
  /* בתי ספר שלא היו קיימים בתשפ״ו — אין להם ועדה מלווה, ולכן אין חוסר (מיטל, 12.10.26) */
  var VAAD_NEW = { '42925': 'אור דניאל' };
  function issues(r) { return gaps(r).map(function (g) { return g.t; }); }
  /* סל תוכניות תשפ"ז (7.10.26) — חוסר רק כשלא הוגש. הערת האישור מוצגת בלשונית */
  function salGap(r, out) { if (ST.sal === 'ok' && !r.sal) out.push({ k: 'sal', t: 'סל תוכניות לא הוגש' }); }
  /* מספר התלמידים: מהמצבת אם דווחה, אחרת מהמיפוי */
  function studentsOf(r) { return r.matz && r.matz.n ? r.matz.n : (r.mipui && r.mipui[0] ? field(r.mipui[0], 'מספר תלמידים מט') : ''); }
  function allLoaded() { return ['nispach', 'menor', 'bs', 'rg', 'sal', 'vaad'].every(function (k) { return ST[k] !== 'load'; }); }

  /* ===== דורש תשומת לב — אותות לפיקוח ===== */
  function field(row, prefix) {
    if (!row) return '';
    for (var k in row) if (k.indexOf(prefix) === 0) return String(row[k] || '').trim();
    return '';
  }
  /* מדדי המיפוי לפי הסדר, עם הקבוצה של כל מדד */
  function levels(row) {
    var out = [], grp = 'כללי';
    Object.keys(row || {}).forEach(function (k) {
      LV_GROUPS.forEach(function (g) { if (k.indexOf(g[0]) === 0) grp = g[1]; });
      var v = String(row[k] || '').trim();
      if (LV[v]) out.push({ name: k, v: v, cls: LV[v], grp: grp });
    });
    return out;
  }
  function riskOf(r) { return r.mipui && r.mipui[0] ? levels(r.mipui[0]).filter(function (x) { return x.cls === 'bad'; }) : []; }
  function lastVisit(r) {
    var a = r.bik && r.bik[0] ? String(r.bik[0]['תאריך']).slice(0, 10) : '', b = r.mvLast || '';
    var c = r.ck && r.ck[0] ? String(r.ck[0].date || '').slice(0, 10) : '';   /* 12.10.26: צ׳ק ליסט ביקור = ביקור (כרמיאל: "28.6" למרות צ׳ק ליסט מ-11.10) */
    return [a, b, c].sort().pop();
  }
  function daysSince(iso) { return Math.floor((Date.now() - new Date(iso + 'T00:00:00').getTime()) / 864e5); }
  function flags(r) {
    var out = [];
    /* ביקור: צריך גם את הקובץ וגם את הבית של המפקח — בלי אחד מהם כמעט הכול ייראה "בלי ביקור" */
    if (ST.pk === 'ok' && ST.mv === 'ok') {
      var lv = lastVisit(r);
      if (!lv) out.push({ k: 'visit', t: 'לא תועד אף ביקור' });
      else if (daysSince(lv) > VISIT_DAYS) out.push({ k: 'visit', t: 'ביקור אחרון ' + fmtDate(lv) + ' · לפני ' + Math.round(daysSince(lv) / 30) + ' חודשים' });
    }
    if (ST.pk === 'ok') {
      var rk = riskOf(r), overall = field(r.mipui[0], 'דירוג כולל');
      var stN = parseInt(String(studentsOf(r) || '').replace(/[^\d]/g, ''), 10), small = stN >= 0 && stN < SMALL_SCHOOL;
      if (rk.length) out.push({ k: 'risk', t: 'במצב סיכון: ' + rk.map(function (x) { return x.name; }).join(', ') + (small ? ' · ' + stN + ' תלמידים' : '') });
      else if (overall.indexOf('סיכון') === 0) out.push({ k: 'risk', t: overall + (small ? ' · ' + stN + ' תלמידים' : '') });
      else if (small) out.push({ k: 'risk', t: 'במצב סיכון: פחות מ-' + SMALL_SCHOOL + ' תלמידים (' + stN + ')' });
      if (!r.yaad) out.push({ k: 'goals', t: 'אין יעדים מהוועדה המלווה האחרונה' });
    }
    if (ST.akl === 'ok') {
      var ab = aklBad(r);
      if (ab.length) out.push({ k: 'aklim', t: 'אקלים: ' + ab.slice(0, 3).map(aklWhy).join(' · ') + (ab.length > 3 ? ' · ועוד ' + (ab.length - 3) : '') });
    }
    return out;
  }

  /* ===== שאלון אקלים תשפ"ו ===== */
  function aklNum(v) { v = String(v == null ? '' : v).trim(); return v === '' ? null : Number(v); }
  function aklFew(row) { var n = aklNum(row['משיבים']); return n !== null && n < AKL_MIN; }
  /* "פדגוגיה (מורים)" בקובץ הפדגוגיה זהה לממד בקובץ המורים — מסומן רק שם */
  function aklDup(row) { return row['קהל'] === 'פדגוגיה' && row['ממד'] === 'פדגוגיה (מורים)'; }
  function aklGap(row) { var g = aklNum(row['פער מההשוואה']); return g !== null && g <= -AKL_GAP; }
  function aklDrop(row) { var c = aklNum(row['שינוי מתשפ"ה']); return c !== null && c <= -AKL_GAP; }
  function aklLow(row) { return !aklFew(row) && (aklGap(row) || aklDrop(row)); }
  function aklBad(r) { return (r.akl || []).filter(function (row) { return !aklDup(row) && aklLow(row); }); }
  function aklCmpName(row) { return String(row['סוג השוואה'] || '').indexOf('דומים') > -1 ? 'דומים' : 'הקבוצה'; }
  function aklWhy(row) { return row['קהל'] + (row['יחידה'] ? ' ' + row['יחידה'] : '') + ': ' + row['ממד'] + ' ' + aklReason(row); }
  function aklReason(row) {
    var p = [];
    if (aklGap(row)) p.push('נמוך ב-' + Math.round(-aklNum(row['פער מההשוואה'])) + ' מ' + (aklCmpName(row) === 'דומים' ? 'הדומים' : 'הקבוצה'));
    if (aklDrop(row)) p.push('ירד ב-' + Math.round(-aklNum(row['שינוי מתשפ"ה'])));
    return p.join(', ');
  }

  /* ===== ניתוב ===== */
  function fromHash() {
    var h = decodeURIComponent(String(location.hash || '').slice(1));
    if (h === 'S' || h === 'R' || h === 'P' || h === 'G' || h === 'A' || h === 'F' || h === 'N' || h === 'M' || h === 'W' || h === 'K' || h === 'U' || h === 'C' || h === 'V' || h === 'Q' || h === 'O') return h;
    var km = h.match(/^k=([\w-]+)$/);
    if (km && kitItem(km[1])) return 'k:' + km[1];
    var m = h.match(/^s=(\d+)(?:&t=(\w+))?$/);
    if (m && BYSEMEL[m[1]]) { STAB = TABS.some(function (t) { return t[0] === m[2]; }) ? m[2] : 'ov'; return 's:' + m[1]; }
    m = h.match(/^m=(ok|warn|bad|none)$/);
    if (m) return 'm:' + m[1];
    m = h.match(/^r=(.+)$/);
    if (m) return 'r:' + m[1];
    m = h.match(/^p=(.+)$/);
    if (m) return 'p:' + m[1];
    m = h.match(/^f=(.+)$/);
    if (m) return 'f:' + m[1];
    return '';
  }
  var FROM = null;   /* מאיזה עמוד רשימה נכנסו לעמוד פנימי — אליו מוביל "חזרה" */
  function go(to) {
    to = to || '';
    var tt = /^(s:\d+)&t=(\w+)$/.exec(to);   /* ישר ללשונית (למשל אקלים מ"דורש תשומת לב") */
    if (tt) to = tt[1];
    if (CUR === 'N') nfSync();   /* טיוטת טופס חדש נשמרת גם כשיוצאים מהעמוד */
    if (to.indexOf(':') > -1) { if (CUR.indexOf(':') < 0) FROM = CUR; }
    else FROM = null;
    if (to !== CUR && to.charAt(0) === 's') STAB = 'ov';   /* בית ספר אחר נפתח בסקירה */
    if (tt) STAB = tt[2];
    CUR = to;
    setHash();
    document.body.classList.remove('nav-on');
    side(); render();
    window.scrollTo(0, 0);
  }
  function setHash() {
    var hash = !CUR ? '' : (CUR.length === 1 ? '#' + CUR : '#' + CUR.charAt(0) + '=' + encodeURIComponent(CUR.slice(2)));
    if (CUR.charAt(0) === 's' && STAB !== 'ov') hash += '&t=' + STAB;
    try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) {}
  }

  /* ===== תפריט הצד ===== */
  function roleList() {
    var count = {};
    SCHOOLS.forEach(function (s) {
      var x = BY[s.name].nispach;
      if (x && x.people) x.people.forEach(function (p) { count[p.role] = (count[p.role] || 0) + 1; });
    });
    var rest = Object.keys(count).filter(function (r) { return CORE.indexOf(r) < 0; })
      .sort(function (a, b) { return count[b] - count[a]; });
    var list = CORE.concat(rest);
    if (ST.sherut === 'ok') {
      count[SHERUT_ROLE] = 0;
      SCHOOLS.forEach(function (s) { count[SHERUT_ROLE] += (BY[s.name].sherut || []).length; });
      list.push(SHERUT_ROLE);
    }
    return { list: list, count: count };
  }
  function shortRole(r) { return String(r).split(' — ')[0]; }

  /* תפריט הצד = פריטים קבועים בלבד. שום רשימה לא נפתחת בתוכו — כל תוכן מוצג באמצע (מיטל, 7.10.26) */
  function section() {
    var c = CUR.charAt(0);
    if (!CUR) return '';
    if (CUR === 'S' || c === 's') return 'S';
    if (CUR === 'R' || c === 'r') return 'R';
    if (CUR === 'P' || c === 'p') return 'P';
    if (CUR === 'G') return 'G';
    if (CUR === 'A') return 'A';
    if (CUR === 'M') return 'M';
    if (CUR === 'W') return 'W';
    if (CUR === 'K' || c === 'k') return 'K';
    if (CUR === 'U') return 'U';
    if (CUR === 'C' || CUR === 'V' || CUR === 'Q' || CUR === 'O') return CUR;
    if (CUR === 'F' || CUR === 'N' || c === 'f') return 'F';
    return '';
  }
  function side() {
    var at = section();
    ['C', 'V'].forEach(function (k) { var b = $('q' + k); if (b) { if (at === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } });
    function item(key, icon, label, n) {
      return '<li><button type="button" class="home" data-go="' + key + '"' + (at === key ? ' aria-current="true"' : '') + '>' +
        icon + label + (n ? '<span class="n">' + n + '</span>' : '') + '</button></li>';
    }
    var bad = allLoaded() ? SCHOOLS.filter(function (s) { return issues(BY[s.name]).length; }).length : 0;
    var att = ST.pk === 'ok' ? SCHOOLS.filter(function (s) { return flags(BY[s.name]).length; }).length : 0;
    /* דשבורד = דף הבית; "מה חסר" ו"דורש תשומת לב" = פריטים משלהם (מיטל, 7.10.26) */
    $('nav').innerHTML =
      item('', I.home, 'דשבורד', '') +
      item('G', I.check, 'מה חסר לכל בית ספר', bad ? String(bad) : '') +
      item('A', I.chart, 'דורש תשומת לב', att ? String(att) : '') +
      item('Q', I.flag, adminView() ? 'מה מחכה למפקחים' : 'מה מחכה לך', waitN() ? String(waitN()) : '') +
      item('O', I.chart, 'מצב במיפוי', '') +
      item('S', I.book, 'בתי הספר', String(SCHOOLS.length)) +
      item('R', I.users, 'בעלי תפקידים לפי תפקיד', '') +
      item('M', I.send, 'הודעה למנהלים', '') +
      item('F', I.doc, adminView() ? 'טפסים פעילים' : 'טפסים וקישורים', adminView() ? fNavCount() : '') +
      (adminView() ? item('P', I.mail, 'מפקחים · מצב ושליחה', '') : item('W', I.doc, 'תוכנית העבודה שלי', '')) +   /* מיטל, 8.10.26 */
      item('K', I.book, 'ערכת המפקח.ת', '') +   /* במקום מרחב הפיקוח באתר (מיטל, 10.10.26) */
      (adminView() ? item('U', I.chart, 'שימוש · תובה, צוהר, נטע ומחולל', '') : '') +   /* אדמין בלבד (מיטל, 10.10.26) */
      '<li class="sep"></li>' +
      (myMenorView() ? '<li><a class="home" href="' + myMenorView() + '" target="_blank" rel="noopener">' + I.chart + 'המבט שלי במנור' + I.ext + '</a></li>' : '') +
      '<li><button type="button" class="home" id="tourLink" data-tour-start>' + I.flag + 'סיור במערכת</button></li>';
    railTips();
  }

  /* תפריט מצומצם במחשב (11.10.26): שם הפריט בלי המונה, לתווית שקופצת מעל האייקון */
  function railTips() {
    [].forEach.call(document.querySelectorAll('#nav button, #nav a'), function (b) {
      var c = b.cloneNode(true);
      [].forEach.call(c.querySelectorAll('.n'), function (x) { x.remove(); });
      b.setAttribute('data-tip', c.textContent.trim());
    });
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#railTog')) return;
    var on = document.body.classList.toggle('rail');
    try { localStorage.setItem('revital.rail', on ? '1' : '0'); } catch (err) {}
    $('railTog').querySelector('span').textContent = on ? 'הרחבת התפריט' : 'צמצום התפריט';
  });

  /* ----- עמודי רשימה באמצע ----- */
  var SQ = '', SSUP = '';
  function schoolsPage() {
    if (!$('schBox')) {
      $('main').innerHTML = '<div class="card head" id="schBox"><h1>בתי הספר</h1><div class="meta">' + SCHOOLS.length + ' בתי ספר · לחיצה על בית ספר פותחת את כל מה שיש עליו</div>' +
        '<div class="filters"><input id="sq" type="search" placeholder="חיפוש בית ספר, רשת או סמל" value="' + esc(SQ) + '">' +
        '<select id="ssup"><option value="">כל המפקחים</option>' + supNames().map(function (n) {
          return '<option' + (n === SSUP ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div></div>' +
        '<div id="schList"></div>';
      $('sq').oninput = function () { SQ = this.value; drawSchools(); };
      $('ssup').onchange = function () { SSUP = this.value; drawSchools(); };
    }
    drawSchools();
  }
  function drawSchools() {
    var q = norm(SQ), done = allLoaded(), h = '';
    supNames().forEach(function (n) {
      if (SSUP && n !== SSUP) return;
      var list = SCHOOLS.filter(function (s) {
        return supsOf(s).indexOf(n) > -1 && (!q || norm(s.name + ' ' + s.semel + ' ' + s.network).indexOf(q) > -1);
      });
      if (!list.length) return;
      h += '<div class="card"><p class="eyebrow">' + I.users + esc(n) + '<span class="end">' + list.length + ' בתי ספר</span></p><div class="tiles">' +
        list.map(function (s) {
          var is = done ? issues(BY[s.name]) : [];
          return '<button type="button" class="tile" data-go="s:' + esc(s.semel) + '"><i class="dot ' + (done ? (is.length ? 'bad' : 'ok') : '') + '"></i>' +
            '<span><b>' + esc(s.name) + '</b><small>' + esc(s.network) + ' · ' + esc(s.semel) + (is.length ? ' · ' + is.length + ' פתוחים' : '') + '</small></span></button>';
        }).join('') + '</div></div>';
    });
    $('schList').innerHTML = h || '<div class="card"><div class="empty">לא נמצאו בתי ספר.</div></div>';
  }
  function rolesPage() {
    var ro = roleList();
    $('main').innerHTML = '<div class="card head"><h1>בעלי תפקידים לפי תפקיד</h1><div class="meta">בחרי תפקיד כדי לראות את כל בעלי התפקיד מכל בתי הספר</div></div>' +
      (ST.nispach !== 'ok' ? '<div class="card">' + pending('nispach') + '</div>' :
      '<div class="card"><div class="tiles">' + ro.list.map(function (r) {
        return '<button type="button" class="tile" data-go="r:' + esc(r) + '"><span><b>' + esc(shortRole(r)) + '</b><small>' + (ro.count[r] || 0) + ' ' +
          (r === SHERUT_ROLE ? 'בנות שירות' : 'בעלי תפקידים') + '</small></span></button>';
      }).join('') + '</div></div>');
  }
  function supsPage() {
    var done = allLoaded();
    $('main').innerHTML = '<div class="card head"><h1>מפקחים · מצב ושליחה</h1><div class="meta">לכל מפקח.ת: מצב בתי הספר, בעלי התפקידים ושליחת המצב במייל</div></div>' +
      '<div class="card"><div class="tiles">' + supNames().map(function (n) {
        var list = SCHOOLS.filter(function (s) { return supsOf(s).indexOf(n) > -1; });
        var bad = done ? list.filter(function (s) { return issues(BY[s.name]).length; }).length : 0;
        return '<button type="button" class="tile" data-go="p:' + esc(n) + '"><span><b>' + esc(n) + '</b><small>' + list.length + ' בתי ספר' +
          (done ? ' · ' + bad + ' עם חוסרים' : '') + '</small></span></button>';
      }).join('') + '</div></div>' + planTrack();
  }
  /* חזרה — פס קבוע מעל התוכן בכל עמוד שאינו הדשבורד (מיטל, 11.10.26: "איך אני חוזרת אחורה?").
     עמוד פנימי: גם חזרה לרשימה שממנה נכנסו. הפס מחוץ ל-#main, כך שציור מחדש של העמוד לא מוחק אותו */
  function backLink() { return ''; }
  function crumb() {
    var el = $('crumb');
    if (!el) return;
    if (!CUR) { el.hidden = true; el.innerHTML = ''; return; }
    var at = FROM !== null ? FROM : section();
    var lbl = { G: 'למה חסר לכל בית ספר', A: 'לדורש תשומת לב', S: 'לכל בתי הספר', R: 'לכל התפקידים', P: 'לכל המפקחים', F: 'לכל הטפסים', K: 'לערכת המפקח.ת', O: 'למצב במיפוי', Q: 'למה מחכה' }[at];
    var inner = CUR.indexOf(':') > -1;
    el.innerHTML = (inner && at && lbl ? '<button type="button" class="back" data-go="' + at + '">→ ' + lbl + '</button>' : '') +
      '<button type="button" class="back" data-go="">→ לדשבורד</button>';
    el.hidden = false;
  }

  /* ===== מקטע מקופל ===== */
  /* ===== סנכרון המשימות ליומן (14.10.26, מיטל) — קישור מנוי אישי מהבית של המפקח (cal.link).
     כל המשימות הפתוחות שלי עם תאריך, מכל בתי הספר. חד-כיווני: מתובה ליומן. גוגל מרענן כמה פעמים ביום. */
  var CALT = '', CALBUSY = false;
  function calSyncHtml() {
    if (!CALT) return '<button type="button" class="btn sm" data-cal="get"' + (CALBUSY ? ' disabled' : '') + '>' + I.cal + 'סנכרון המשימות שלי ליומן</button>' +
      '<div class="small">כל המשימות הפתוחות שלך שיש להן תאריך, מכל בתי הספר, יופיעו ביומן ויתעדכנו לבד. מחברים פעם אחת.</div>';
    var web = CALT.replace(/^https:\/\//, 'webcal://');
    return '<div class="calsync-t">' + I.cal + 'סנכרון המשימות שלי ליומן</div>' +
      '<div class="acts"><a class="btn primary sm" target="_blank" rel="noopener" href="' + esc('https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(web)) + '">' + I.cal + 'ליומן גוגל</a>' +
      '<a class="btn sm" href="' + esc(web) + '">לאייפון / למק</a>' +
      '<button type="button" class="btn sm" data-cal="copy">' + I.copy + 'העתקת הקישור (לאאוטלוק)</button></div>' +
      '<ul class="small calsync-how"><li><b>יומן גוגל:</b> מהמחשב. נפתח חלון "להוסיף יומן?" ולוחצים "הוספה". אחרי זה היומן מופיע גם באפליקציה בטלפון.</li>' +
      '<li><b>אייפון:</b> לוחצים מהטלפון ומאשרים "הרשמה".</li>' +
      '<li><b>אאוטלוק:</b> מעתיקים את הקישור, ובאאוטלוק: הוספת יומן ← מהאינטרנט ← מדביקים.</li></ul>' +
      '<div class="small">ביומן: משימה שבוצעה יורדת ותאריך שזז זז. גוגל מרענן כמה פעמים ביום, ולכן שינוי יכול להופיע אחרי כמה שעות. שינוי ביומן עצמו לא משנה את המשימה. ' +
      'הקישור אישי: מי שמחזיק בו רואה את המשימות שלך. <button type="button" class="calsync-reset" data-cal="reset">החלפת הקישור</button></div>';
  }
  function calLink(reset) {
    CALBUSY = true;
    return fetchJson(MEF_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'cal.link', token: token(), reset: !!reset }) }, 30000, 1).then(function (d) {
      CALBUSY = false;
      if (!d || !d.ok || !d.url) throw new Error(d && d.error || 'x');
      CALT = d.url; render();
    }).catch(function (e) { CALBUSY = false; render(); toast(String(e && e.message) === 'notregistered' ? 'החשבון לא רשום בבית של המפקח. פנו למיטל.' : 'לא הצלחנו ליצור את הקישור. נסו שוב.'); });
  }
  function sec(key, icon, title, summary, body) {
    return '<details class="card sec" data-k="' + key + '"' + (OPENSEC[key] ? ' open' : '') + '><summary>' +
      '<span class="st">' + icon + esc(title) + '</span><span class="sum">' + summary + '</span>' + I.car + '</summary>' +
      '<div class="sb">' + body + '</div></details>';
  }
  function pending(k) { return ST[k] === 'load' ? '<div class="empty">טוען…</div>' : '<div class="empty">המקור לא נטען כרגע. רענון הדף ינסה שוב.</div>'; }
  function tag(cls, t) { return '<span class="chip ' + cls + '">' + esc(t) + '</span>'; }

  /* ===== עמוד ראשי ===== */
  function render() {
    crumb();
    if (CUR === 'S') schoolsPage();
    else if (CUR === 'R') rolesPage();
    else if (CUR === 'P') supsPage();
    else if (CUR.charAt(0) === 's') school(BYSEMEL[CUR.slice(2)]);
    else if (CUR.charAt(0) === 'r') rolePage(CUR.slice(2));
    else if (CUR.charAt(0) === 'p') supPage(CUR.slice(2));
    else if (CUR.charAt(0) === 'm') mapList(CUR.slice(2));
    else if (CUR === 'G') overview();
    else if (CUR === 'A') attPage();
    else if (CUR === 'M') msgPage();
    else if (CUR === 'F') formsPage();
    else if (CUR === 'W') { if (adminView()) supsPage(); else planPage(); }
    else if (CUR === 'N') { if (adminView()) newFormPage(); else formsPage(); }
    else if (CUR.charAt(0) === 'f') formPage(CUR.slice(2));
    else if (CUR === 'K') kitPage();
    else if (CUR.charAt(0) === 'k') kitDocPage(CUR.slice(2));
    else if (CUR === 'U') { if (adminView()) usagePage(); else dashboard(); }
    else if (CUR === 'C') ckPage();
    else if (CUR === 'V') repPage();
    else if (CUR === 'Q') waitPage();
    else if (CUR === 'O') mapPage();
    else dashboard();
    trackSec();
  }

  /* ===== מדידת שימוש (10.10.26) =====
     הדף מדווח לשער על פתיחה ועל כל מקטע שנפתח. השער שומר שורה אחת לאדם × מקטע בכל 20 דקות,
     ומיטל ותצוגת "כמו ש..." לא נספרות. כשל ברשת לא מפריע לשום דבר. */
  var TRACKED = '';
  function track(ev, sec) {
    if (!token()) return;
    try {
      fetch(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'track', token: token(), app: 'tuva', ev: ev, sec: sec || '', as: AS ? 1 : 0 }) }).catch(function () {});
    } catch (e) {}
  }
  function pageLabel() {
    var c = CUR.charAt(0);
    if (!CUR) return 'דשבורד';
    if (c === 's' && CUR.length > 1) {
      var tb = TABS.filter(function (t) { return t[0] === STAB; })[0];
      return 'בית ספר · ' + (tb ? tb[1] : 'סקירה');
    }
    if (c === 'k' && CUR.length > 1) { var it = kitItem(CUR.slice(2)); return 'ערכת המפקח.ת · ' + (it ? it[1] : ''); }
    if (c === 'm' && CUR.length > 1) return 'מיפוי לפי מצב';
    if (c === 'f' && CUR.length > 1) return 'טפסים · טופס';
    if (c === 'r' && CUR.length > 1) return 'בעלי תפקידים · תפקיד';
    if (c === 'p' && CUR.length > 1) return 'מפקחים · מפקח.ת';
    return { G: 'מה חסר לכל בית ספר', A: 'דורש תשומת לב', S: 'בתי הספר', R: 'בעלי תפקידים לפי תפקיד', M: 'הודעה למנהלים',
      F: 'טפסים', N: 'טפסים · טופס חדש', W: 'תוכנית העבודה שלי', P: 'מפקחים · מצב ושליחה', K: 'ערכת המפקח.ת', U: '', C: 'צ׳ק ליסט ביקור', V: 'דוח ביקור בהקלטה', Q: 'מה מחכה לך', O: 'מצב במיפוי' }[CUR] || '';
  }
  function trackSec() {
    var l = pageLabel();
    if (!l || l === TRACKED) return;
    TRACKED = l;
    track('sec', l);
  }

  /* ===== עמוד "שימוש · תובה וצוהר" — אדמין בלבד (מיטל, 10.10.26) =====
     מי נכנס ומי עוד לא, המקטעים הכי נקראים, הפעילות, ומה שואלים את תובי וקרן ומה הן עונות. הכול מקופל. */
  var USG = null, USG_ST = '';
  var UAPP = (function () { try { return localStorage.getItem('revital.uapp') || 'tuva'; } catch (e) { return 'tuva'; } })();
  /* נטע (רכזים פדגוגיים) נפרדה מצוהר ב-11.10.26 — לשונית שלישית, והשאלות לניצה בנפרד מקרן */
  var U_NAME = { tuva: 'תובה', tzohar: 'צוהר', neta: 'נטע', mecholel: 'מחולל' }, U_BOT = { tuva: 'תובי', tzohar: 'קרן', neta: 'ניצה' };
  var U_URL = { tuva: 'https://tfasim.pedagogiamh.co.il/revital/', tzohar: 'https://pedagogiamh.co.il/tzohar/', neta: 'https://pedagogiamh.co.il/neta/' };
  var U_KIND = { ask: 'שאלה', chat: 'שאלה', plan: 'תוכנית', planHelp: 'חומר לתוכנית', help: 'עזרה בהקשר' };
  function loadUsage() {
    USG_ST = 'load';
    fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'usage', token: token() }) }, 90000, 2).then(function (d) {
      if (!d || !d.ok) throw new Error(d && d.error || 'err');
      USG = d; USG_ST = 'ok';
    }).catch(function () { USG_ST = 'err'; }).then(function () { if (CUR === 'U') usagePage(); });
  }
  function uRole(p) { return p.role === 'pikuah' ? '' : (p.role === 'rakaz' ? 'רכז/ת פדגוגי/ת' : 'מנהל/ת'); }
  function uWho(p) { return [uRole(p), p.school].filter(Boolean).join(' · '); }
  function uDate(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/); return m ? (+m[3]) + '.' + (+m[2]) + (m[4] ? ' ' + m[4] : '') : esc(s); }
  function usagePage() {
    if (!U_NAME[UAPP]) UAPP = 'tuva';
    if (UAPP === 'mecholel') { if (!MUSG_ST) loadMecholel(); }
    else if (!USG_ST) loadUsage();
    var h = '<div class="card head"><h1>שימוש · תובה, צוהר, נטע ומחולל</h1><div class="meta">' + (UAPP === 'mecholel'
        ? 'מחולל השיעורים: עלויות, מי משתמש, מה בונים, מה עושים עם השיעור, מה קורה בכיתה, ומה אומרים'
        : 'מי נכנס ומי עוד לא, מה הכי נקרא, מה שואלים את תובי, קרן וניצה, וכמה — כדי לקבוע תקרה יומית הגיונית') + '</div>' +
      '<div class="seg" style="margin-top:10px">' + ['tuva', 'tzohar', 'neta', 'mecholel'].map(function (a) {
        return '<button type="button" data-uapp="' + a + '" aria-pressed="' + (UAPP === a) + '">' + U_NAME[a] + '</button>';
      }).join('') + '</div></div>';
    if (UAPP === 'mecholel') { mecholelPage(h); return; }
    if (USG_ST !== 'ok') {
      $('main').innerHTML = h + '<div class="card">' + (USG_ST === 'err'
        ? '<div class="empty">הנתונים לא נטענו. <button type="button" class="linkbtn" data-ureload>לנסות שוב</button></div>'
        : '<div class="empty">טוען את נתוני השימוש…</div>') + '</div>';
      return;
    }
    var A = USG[UAPP] || { people: [], secs: [], activity: [], bots: [] }, P = A.people, n = P.length, bot = U_BOT[UAPP], app = U_NAME[UAPP];
    var inn = P.filter(function (p) { return p.last; }).sort(function (a, b) { return a.last < b.last ? 1 : -1; });
    var not = P.filter(function (p) { return !p.last; }).sort(function (a, b) { return String(a.school + a.name).localeCompare(b.school + b.name, 'he'); });
    var wk = P.filter(function (p) { return p.week; }).length;
    var qs = A.bots.filter(function (b) { return !b.error; });
    function stat(num, of, label, hint, color) {
      var pc = of ? Math.round(100 * num / of) : 0;
      return '<div class="pstat" style="cursor:default"><span class="t">' + label + '</span><span class="v">' + num + (of ? ' <em>מתוך ' + of + '</em>' : '') + '</span>' +
        (of ? '<span class="bar"><i style="width:' + pc + '%;background:' + color + '"></i></span>' : '') + '<span class="hint">' + hint + '</span></div>';
    }
    h += '<div class="pstats">' +
      stat(inn.length, n, 'נכנסו ל' + app, UAPP === 'tuva' ? 'מפקחים ורויטל' : UAPP === 'neta' ? 'רכזים פדגוגיים' : 'מנהלי בתי הספר', 'var(--brand)') +
      stat(wk, n, 'פעילים ב-7 הימים האחרונים', 'נכנסו או עשו פעולה', 'var(--brand-sky)') +
      stat(qs.length, 0, 'שאלות ובקשות ל' + bot, qs.length ? 'אחרונה ' + uDate(qs[0].at) : 'עוד לא נשאלה', '') + '</div>';

    /* טרם נכנסו — עם העתקה ומייל תזכורת */
    var mails = [];
    not.forEach(function (p) { if (p.emails[0]) mails.push(p.emails[0]); });
    LISTS.uNot = not.map(function (p) { return p.name + (uWho(p) ? ' · ' + uWho(p) : ''); }).join('\n');
    var txt = 'שלום,\n\n' + app + ' כבר מחכה לך: ' + U_URL[UAPP] + '\n\nנכנסים עם המייל, וקוד כניסה נשלח למייל.\n' +
      'אם משהו לא עובד, אפשר לכתוב לי ואעזור.\n\nבחום,\nמיטל';
    var M = { to: [], bcc: mails, subject: 'מחכה לך ב' + app, text: txt,
      html: '<div dir="rtl" style="text-align:right">' + txt.split('\n').map(function (l) { return l ? '<p dir="rtl" style="margin:0 0 6px;text-align:right">' + esc(l) + '</p>' : ''; }).join('') + '</div>' };
    h += sec('u-not', I.users, 'טרם נכנסו', not.length ? tag('bad', not.length + ' מתוך ' + n) : tag('ok', 'כולם נכנסו'),
      (not.length ? '<ul class="list">' + not.map(function (p) {
        return '<li><span class="li"><b>' + esc(p.name) + '</b><span>' + esc(uWho(p)) + '</span></span></li>';
      }).join('') + '</ul><div class="acts row-end" style="margin-top:10px"><button type="button" class="btn" data-copy="uNot">' + I.copy + 'העתקת הרשימה</button>' +
        mailBtn('uNot', M, 'מייל תזכורת (' + mails.length + ' בעותק מוסתר)') + '</div>' : '<div class="empty">כולם כבר נכנסו.</div>'));

    /* מי נכנס */
    h += sec('u-in', I.check, 'מי נכנס', tag('ok', inn.length + ' נכנסו'),
      inn.length ? '<ul class="list">' + inn.map(function (p) {
        var top = Object.keys(p.secs || {}).sort(function (a, b) { return p.secs[b] - p.secs[a]; }).slice(0, 3);
        return '<li><span class="li"><b>' + esc(p.name) + '</b>' + (uWho(p) ? '<small>' + esc(uWho(p)) + '</small>' : '') +
          '<span>אחרון ' + uDate(p.last) + ' · ' + p.days + ' ימים' + (p.acts ? ' · ' + p.acts + ' פעולות' : '') + '</span>' +
          (top.length ? '<small style="flex-basis:100%">הכי נקרא: ' + top.map(esc).join(' · ') + '</small>' : '') + '</span></li>';
      }).join('') + '</ul>' : '<div class="empty">עוד אף אחד לא נכנס.</div>');

    /* המקטעים הכי נקראים */
    var mx = A.secs.length ? A.secs[0].views : 1;
    h += sec('u-secs', I.chart, 'המקטעים הכי נקראים', A.secs.length ? esc(A.secs[0].sec) : 'אין עדיין נתונים',
      (A.secs.length ? '<ul class="list">' + A.secs.slice(0, 40).map(function (x) {
        return '<li><span class="li" style="display:block"><span style="display:flex;justify-content:space-between;gap:10px"><b>' + esc(x.sec) + '</b><span>' + x.views + ' צפיות · ' + x.people + ' אנשים</span></span>' +
          '<span class="bar" style="display:block;margin-top:6px"><i style="display:block;height:6px;border-radius:3px;width:' + Math.max(3, Math.round(100 * x.views / mx)) + '%;background:var(--brand)"></i></span></span></li>';
      }).join('') + '</ul>' : '<div class="empty">המדידה של המקטעים מתחילה מהיום. הנתונים יופיעו כאן אחרי הכניסות הבאות.</div>'));

    /* פעילות */
    h += sec('u-act', I.doc, 'פעילות', A.activity.length ? A.activity.length + ' פעולות' : 'אין עדיין',
      A.activity.length ? '<ul class="list">' + A.activity.map(function (a) {
        return '<li><span class="li"><b>' + esc(a.name) + '</b><span>' + uDate(a.at) + '</span><small style="flex-basis:100%">' + esc(a.what) + '</small></span></li>';
      }).join('') + '</ul>' : '<div class="empty">עוד לא נרשמו פעולות.</div>');

    /* שאלות ותקרה (11.10.26): כמה שואלים ביום, מי נחסם ומה זה עולה — לקביעת תקרה יומית הגיונית */
    var C = A.caps;
    if (C) {
      var L = C.limits || {}, kinds = Object.keys(C.byKind || {});
      var rec = !C.personDays ? 'עוד אין מספיק נתונים להמלצה.' :
        (C.p90 <= Math.ceil((L.perUser || 10) / 2) ? 'ב-90% מהימים אדם שאל עד ' + C.p90 + '. התקרה (' + (L.perUser || '—') + ') רחוקה — אפשר להשאיר.' :
         C.p90 >= (L.perUser || 10) ? 'ב-10% מהימים אנשים מגיעים לתקרה (' + L.perUser + '). כדאי לשקול להגדיל.' :
         'ב-90% מהימים אדם שאל עד ' + C.p90 + ' — קרוב לתקרה (' + L.perUser + '). לעקוב.') + (C.blocked.length ? ' נחסמו ' + C.blocked.length + ' פעמים.' : ' אף אחד לא נחסם.');
      h += sec('u-cap', I.chart, 'שאלות ותקרה', C.total ? C.total + ' בקשות · $' + C.cost : 'אין עדיין',
        '<div class="note" style="margin-bottom:10px"><b>' + esc(rec) + '</b></div>' +
        '<div class="small" style="margin-bottom:8px">התקרה היום: ' + esc(L.user || '—') + ' · ' + esc(L.total || '') + '</div>' +
        (C.personDays ? '<div class="small" style="margin-bottom:10px">לאדם ביום (בימים ששאל): חציון ' + C.p50 + ' · 90% עד ' + C.p90 + ' · הכי הרבה ' + C.max + ' · ' + C.personDays + ' ימי־אדם</div>' : '') +
        (kinds.length ? '<div class="small" style="margin-bottom:10px">' + kinds.map(function (k) { var x = C.byKind[k]; return esc(U_KIND[k] || k) + ': ' + x.n + ' (ממוצע $' + x.avg + ')'; }).join(' · ') + '</div>' : '') +
        (C.days.length ? '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;min-width:560px"><tr><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">יום</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">שאלות</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">תוכניות</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">חומרים/עזרה</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">אנשים</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">הכי הרבה לאדם</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">נחסמו</th><th style=\"padding:6px 8px;border-bottom:2px solid var(--line);text-align:right;white-space:nowrap;font-size:13px\">עלות</th></tr>' +
          C.days.map(function (d) {
            return '<tr><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + uDate(d.day) + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + d.ask + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + d.plan + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + d.help + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + d.people + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + d.max + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">' + (d.blocked ? '<b style="color:var(--bad)">' + d.blocked + '</b>' : 0) + '</td><td style=\"padding:6px 8px;border-bottom:1px solid var(--line);text-align:right;font-size:13.5px\">$' + d.cost + '</td></tr>';
          }).join('') + '</table></div>' : '<div class="empty">עוד אין שאלות.</div>') +
        (C.blocked.length ? '<p class="eyebrow" style="margin-top:12px">מי נחסם</p><ul class="list">' + C.blocked.map(function (b) {
          return '<li><span class="li"><b>' + esc(b.name) + '</b><span>' + uDate(b.at) + ' · ' + esc(U_KIND[b.kind] || b.kind) + ' · ' + esc(b.reason === 'total' ? 'תקרת המערכת' : 'תקרה אישית') + '</span></span></li>';
        }).join('') + '</ul>' : ''));
    }

    /* השאלות לבוט והתשובות */
    var err = A.bots.filter(function (b) { return b.error; })[0];
    h += sec('u-bot', I.chat, 'מה שואלים את ' + bot, qs.length ? qs.length + ' שאלות ובקשות' : 'עוד לא נשאלה',
      (err ? '<div class="empty">היומן של ' + bot + ' לא נקרא: ' + esc(err.error) + '</div>' : '') +
      (qs.length ? qs.map(function (b) {
        return '<details class="card" style="margin:0 0 8px;padding:10px 12px"><summary style="cursor:pointer"><b>' + esc(b.name) + '</b> · ' + uDate(b.at) +
          (b.action ? ' · ' + esc(U_KIND[b.action] || b.action) : '') + (b.blocked ? ' · <b style="color:var(--bad)">נחסם</b>' : '') + (b.school ? ' · ' + esc(b.school.slice(0, 60)) : '') +
          '<div style="margin-top:4px">' + esc(b.q ? b.q.slice(0, 220) : '(בלי נוסח)') + '</div></summary>' +
          (b.q && b.q.length > 220 ? '<p class="eyebrow" style="margin-top:10px">השאלה המלאה</p><div class="pre">' + esc(b.q) + '</div>' : '') +
          '<p class="eyebrow" style="margin-top:10px">התשובה של ' + bot + '</p><div class="pre">' + esc(b.a || (b.err ? 'לא נענתה: ' + b.err : '—')) + '</div>' +
          '<div class="small">עלות ' + (b.cost ? '$' + b.cost.toFixed(3) : '—') + '</div></details>';
      }).join('') : (err ? '' : '<div class="empty">עוד לא נשאלה אף שאלה.</div>')));

    h += '<div class="small" style="margin:6px 4px">עודכן ' + uDate(USG.now) + ' · <button type="button" class="linkbtn" data-ureload>רענון</button>' +
      (UAPP === 'tuva' ? ' · עד 10.10 נספרו רק כניסות ופעולות מהיומן. מעבר בין מקטעים נמדד מהיום.' : '') + '</div>';
    $('main').innerHTML = h;
  }

  /* ===== שימוש במחולל השיעורים (מיטל, 11.10.26: "להבין עלויות, הרגלי שימוש, צרכים — נתחיל ונדייק") =====
     הנתונים מהשער (usageMecholel ← מחולל.js), שקורא את היומן של השרת "מחולל - מוח". הכול מקופל.
     תלמידים — רק ספירות. מיטל עצמה לא נספרת בהרגלי השימוש; העלות שלה מוצגת בנפרד. */
  var MUSG = null, MUSG_ST = '', MUSG_ERR = '';
  function loadMecholel() {
    MUSG_ST = 'load';
    fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'usageMecholel', token: token() }) }, 90000, 2).then(function (d) {
      if (!d || !d.ok) throw new Error((d && (d.detail || d.error)) || 'err');
      MUSG = d; MUSG_ST = 'ok';
    }).catch(function (e) { MUSG_ST = 'err'; MUSG_ERR = String(e && e.message || e); })
      .then(function () { if (CUR === 'U' && UAPP === 'mecholel') usagePage(); });
  }
  var M_KIND = { lesson: 'מערך שיעור', opener: 'פעילות פתיחה', deck: 'מצגת', game: 'משחק', sheet: 'דף עבודה', quiz: 'בוחן' };
  var M_GAME = { millionaire: 'סולם הפרסים', wheel: 'גלגל השאלות', escape: 'חדר בריחה', trivia: 'טריוויה', memory: 'זיכרון', matching: 'התאמה',
    groups: 'מיון לקבוצות', ordering: 'סדר נכון', truefalse: 'נכון / לא נכון', fillblank: 'השלמת חסר', sentence: 'סדר את המשפט', hangman: 'נחשו את המילה', 'הפתעה': 'תפתיעו אותי' };
  var M_OPEN = { question: 'שאלה עם טיימר', riddle: 'חידה', dilemma: 'דילמה', twotruths: 'שתי אמיתות ושקר', truefalse: 'נכון / לא נכון', story: 'סיפור',
    guessnumber: 'נחשו את המספר', vote: 'הצבעה מהטלפונים', wordcloud: 'ענן מילים', 'הפתעה': 'תפתיעו אותי' };
  var M_EV = [['לשונית', 'פתחו לשונית של תוצר', M_KIND], ['הצגה לכיתה', 'הציגו לכיתה', M_KIND], ['הורדה', 'הורידו', null], ['הדפסה', 'הדפיסו', M_KIND],
    ['שליחה לכיתה', 'פתחו "שליחה לכיתה"', M_KIND], ['העתקת קישור', 'העתיקו קישור לתלמידים', M_KIND], ['וואטסאפ', 'שלחו בוואטסאפ', M_KIND], ['QR', 'הציגו QR', M_KIND],
    ['תוצאות', 'פתחו את התוצאות', null], ['לוח חי', 'הפעילו לוח חי', null], ['הצבעה חיה', 'הצבעה או ענן מהטלפונים', null],
    ['שיעור קודם', 'חזרו לשיעור קודם', null], ['שיעור מהבנק', 'קיבלו שיעור מוכן מהבנק', null], ['שוב', 'בנו תוצר שוב אחרי כישלון', M_KIND]];
  function mUsd(x) { return '$' + (Number(x) || 0).toFixed(2); }
  function mBars(obj, names, unit) {
    var keys = Object.keys(obj || {}).filter(function (k) { return k; }).sort(function (a, b) { return obj[b] - obj[a]; });
    if (!keys.length) return '<div class="empty">אין עדיין נתונים.</div>';
    var mx = obj[keys[0]] || 1;
    return '<ul class="list">' + keys.map(function (k) {
      return '<li><span class="li" style="display:block"><span style="display:flex;justify-content:space-between;gap:10px"><b>' + esc((names && names[k]) || k) + '</b><span>' + obj[k] + ' ' + (unit || '') + '</span></span>' +
        '<span class="bar" style="display:block;margin-top:6px"><i style="display:block;height:6px;border-radius:3px;width:' + Math.max(3, Math.round(100 * obj[k] / mx)) + '%;background:var(--brand)"></i></span></span></li>';
    }).join('') + '</ul>';
  }
  function mStat(num, of, label, hint, color) {
    var pc = of ? Math.round(100 * num / of) : 0;
    return '<div class="pstat" style="cursor:default"><span class="t">' + label + '</span><span class="v">' + num + (of ? ' <em>מתוך ' + of + '</em>' : '') + '</span>' +
      (of ? '<span class="bar"><i style="width:' + pc + '%;background:' + color + '"></i></span>' : '') + '<span class="hint">' + hint + '</span></div>';
  }
  function mecholelPage(h) {
    if (MUSG_ST !== 'ok') {
      $('main').innerHTML = h + '<div class="card">' + (MUSG_ST === 'err'
        ? '<div class="empty">הנתונים של המחולל לא נטענו' + (MUSG_ERR ? ' (' + esc(MUSG_ERR.slice(0, 160)) + ')' : '') + '. <button type="button" class="linkbtn" data-ureload>לנסות שוב</button></div>'
        : '<div class="empty">טוען את נתוני המחולל…</div>') + '</div>';
      return;
    }
    var M = MUSG, C = M.cost, B = M.build, F = M.funnel, K = M.cls, FB = M.feedback;
    var n = M.people.length;
    h += '<div class="pstats">' +
      mStat(B.lessons, 0, 'שיעורים שנבנו', B.kit + ' ערכות מלאות · ' + B.pick + ' בחירה · ' + B.material + ' עם חומר של המורה', '') +
      mStat(n, 0, 'מורים ובעלי תפקידים שבנו', M.teachers + ' מורים · ' + M.staff + ' בעלי תפקידים · ' + M.schools + ' בתי ספר', '') +
      mStat(mUsd(C.month), 0, 'עלות החודש', 'היום ' + mUsd(C.today) + ' · 7 ימים ' + mUsd(C.week), '') +
      mStat(mUsd(C.perLesson), 0, 'עלות ממוצעת לשיעור', C.lessonsCosted ? 'לפי ' + C.lessonsCosted + ' שיעורים, כולל הבודק' : 'עוד אין שיעורים עם עלות מלאה', '') + '</div>';

    /* עלויות */
    var L = M.limits, kinds = Object.keys(C.byKind).filter(function (k) { return k.indexOf('בדיקה:') !== 0; }).sort(function (a, b) { return C.byKind[b].cost - C.byKind[a].cost; });
    var fixes = Object.keys(C.byKind).filter(function (k) { return k.indexOf('בדיקה:') === 0; });
    h += sec('m-cost', I.chart, 'עלויות', mUsd(C.month) + ' החודש',
      '<ul class="list"><li><span class="li"><b>היום</b><span>' + mUsd(C.today) + '</span></span></li><li><span class="li"><b>7 הימים האחרונים</b><span>' + mUsd(C.week) + '</span></span></li>' +
      '<li><span class="li"><b>החודש</b><span>' + mUsd(C.month) + '</span></span></li><li><span class="li"><b>מתחילת המדידה</b><span>' + mUsd(C.all) +
      (C.self ? ' · מתוכם הבדיקות שלך ' + mUsd(C.self) : '') + '</span></span></li></ul>' +
      '<p class="small" style="margin:10px 2px">התקרה היום: ' + L.user + ' שיעורים ביום לאדם · ' + L.day + ' ביום במערכת · ' + L.month.toLocaleString('he-IL') + ' בחודש.' +
      (C.perLesson ? ' בעלות הממוצעת, יום מלא בתקרה עולה בערך ' + mUsd(C.perLesson * L.day) + '.' : '') + '</p>' +
      '<p class="eyebrow" style="margin-top:12px">לפי סוג קריאה</p><ul class="list">' + kinds.map(function (k) {
        var x = C.byKind[k];
        return '<li><span class="li"><b>' + esc(k) + '</b><span>' + x.n + ' קריאות · ' + mUsd(x.cost) + ' · ממוצע ' + mUsd(x.avg) + '</span></span></li>';
      }).join('') + '</ul>' +
      (fixes.length ? '<p class="eyebrow" style="margin-top:12px">כמה הבודק תיקן (ממוצע לתוצר)</p><ul class="list">' + fixes.map(function (k) {
        var x = C.byKind[k];
        return '<li><span class="li"><b>' + esc(k.slice(6)) + '</b><span>' + x.fixAvg + ' תיקונים בממוצע · ' + x.checks + ' בדיקות</span></span></li>';
      }).join('') + '</ul>' : '') +
      '<p class="eyebrow" style="margin-top:12px">לפי יום</p>' + (M.days.length ? '<ul class="list">' + M.days.map(function (d) {
        return '<li><span class="li"><b>' + uDate(d.day) + '</b><span>' + d.lessons + ' שיעורים · ' + d.people + ' אנשים · ' + mUsd(d.cost) +
          (d.blocked ? ' · ' + d.blocked + ' נחסמו בתקרה' : '') + (d.errors ? ' · ' + d.errors + ' שגיאות' : '') + '</span></span></li>';
      }).join('') + '</ul>' : '<div class="empty">אין עדיין נתונים.</div>'));

    /* מי משתמש */
    h += sec('m-people', I.users, 'מי משתמש', n ? n + ' אנשים' : 'עוד אף אחד',
      n ? '<ul class="list">' + M.people.map(function (p) {
        return '<li><span class="li"><b>' + esc(p.name) + '</b>' + ([p.role, p.school].filter(Boolean).length ? '<small>' + esc([p.role, p.school].filter(Boolean).join(' · ')) + '</small>' : '') +
          '<span>' + p.lessons + ' שיעורים · ' + p.days + ' ימים · אחרון ' + uDate(p.last) + '</span>' +
          (p.subjects.length ? '<small style="flex-basis:100%">' + p.subjects.map(esc).join(' · ') + '</small>' : '') + '</span></li>';
      }).join('') + '</ul>' : '<div class="empty">עוד אף אחד לא בנה שיעור.</div>');

    /* מה בונים */
    h += sec('m-build', I.book, 'מה בונים', B.lessons + ' שיעורים',
      '<p class="eyebrow">תחומי דעת</p>' + mBars(B.subjects, null, 'שיעורים') +
      '<p class="eyebrow" style="margin-top:12px">תוצרים שהוזמנו</p>' + mBars(B.kinds, M_KIND) +
      '<p class="eyebrow" style="margin-top:12px">ערכה מלאה או בחירה · עם חומר או בלי</p>' + mBars({ 'ערכה מלאה': B.kit, 'בחירה של תוצרים': B.pick, 'עם חומר של המורה': B.material, 'בלי חומר': B.lessons - B.material }) +
      '<p class="eyebrow" style="margin-top:12px">שכבות</p>' + mBars(B.grades) +
      '<p class="eyebrow" style="margin-top:12px">נתיבים</p>' + mBars(B.tracks) +
      '<p class="eyebrow" style="margin-top:12px">סוגי משחק</p>' + mBars(B.games, M_GAME) +
      '<p class="eyebrow" style="margin-top:12px">סוגי פתיחה</p>' + mBars(B.openers, M_OPEN) +
      '<p class="eyebrow" style="margin-top:12px">רמת דף העבודה</p>' + mBars(B.levels));

    /* האשף */
    var base = F.visit || 1;
    h += sec('m-funnel', I.flag, 'האשף · איפה עוזבים', F.visit ? F.built + ' בנו מתוך ' + F.visit + ' שנכנסו' : 'אין עדיין נתונים',
      '<div class="pstats">' + mStat(F.visit, 0, 'נכנסו לעמוד', F.anon + ' בלי כניסה דרך מנור', '') +
      mStat(F.s2, base, 'עברו לצעד 2 (חומר)', '', 'var(--brand-sky)') + mStat(F.s3, base, 'הגיעו לצעד 3 (מה לבנות)', '', 'var(--brand-sky)') +
      mStat(F.built, base, 'בנו שיעור', 'שלד שנבנה בהצלחה', 'var(--brand)') + '</div>' +
      '<p class="small" style="margin:8px 2px">אנשים, לא כניסות: כל אחד נספר פעם אחת בכל שלב. מי שנכנס ולא מחובר דרך מנור נספר לפי המכשיר.</p>');

    /* מה עושים עם השיעור */
    var A = M.after;
    h += sec('m-after', I.check, 'מה עושים עם השיעור', A['הצגה לכיתה'] ? A['הצגה לכיתה'].people + ' הציגו לכיתה' : 'אין עדיין נתונים',
      '<ul class="list">' + M_EV.filter(function (e) { return A[e[0]]; }).map(function (e) {
        var x = A[e[0]], ds = Object.keys(x.d || {}).filter(Boolean).sort(function (a, b) { return x.d[b] - x.d[a]; }).slice(0, 6);
        return '<li><span class="li"><b>' + esc(e[1]) + '</b><span>' + x.n + ' פעמים · ' + x.people + ' אנשים</span>' +
          (ds.length ? '<small style="flex-basis:100%">' + ds.map(function (k) { var nm = e[2] ? (e[2][k] || k) : k.replace(/^(\w+)/, function (w) { return M_KIND[w] || w; }); return esc(nm) + ' ' + x.d[k]; }).join(' · ') + '</small>' : '') + '</span></li>';
      }).join('') + '</ul>' + (Object.keys(A).length ? '' : '<div class="empty">המדידה מתחילה מהיום.</div>'));

    /* בכיתה */
    var S = K.subs || {};
    h += sec('m-class', I.users, 'בכיתה · תלמידים', K.lessons ? K.lessons + ' שיעורים עם תלמידים' : 'עוד אין הגשות',
      '<ul class="list">' +
      '<li><span class="li"><b>שיעורים שתלמידים ענו בהם</b><span>' + (K.lessons || 0) + '</span></span></li>' +
      '<li><span class="li"><b>מכשירים של תלמידים</b><span>' + (K.students || 0) + '</span></span></li>' +
      '<li><span class="li"><b>הגשות</b><span>בוחן ' + (S.quiz || 0) + ' · משחק ' + (S.game || 0) + ' · דף עבודה ' + (S.sheet || 0) + ' · הצבעה ' + (S.vote || 0) + ' · ענן ' + (S.cloud || 0) + '</span></span></li>' +
      '<li><span class="li"><b>מיילים מסכמים שמורים ביקשו</b><span>' + (K.mails || 0) + '</span></span></li>' +
      '<li><span class="li"><b>דפי עבודה ש-Claude הציע להם ציון</b><span>' + (K.grades || 0) + (K.gradeCost ? ' · ' + mUsd(K.gradeCost) : '') + '</span></span></li></ul>' +
      '<p class="small" style="margin:8px 2px">רק ספירות. שמות התלמידים נשמרים ביומן ומוצגים רק למורה שבנה/תה את השיעור.</p>');

    /* משוב */
    var fbn = FB.yes + FB.partly + FB.no;
    h += sec('m-fb', I.chat, 'מה אומרים · "השיעור שימושי?"', fbn ? 'כן ' + FB.yes + ' · חלקית ' + FB.partly + ' · לא ' + FB.no : 'עוד אין משוב',
      (fbn ? mBars({ 'כן': FB.yes, 'חלקית': FB.partly, 'לא': FB.no }) : '') +
      (FB.items.filter(function (x) { return x.text; }).length ? '<p class="eyebrow" style="margin-top:12px">מה חסר</p><ul class="list">' + FB.items.filter(function (x) { return x.text; }).map(function (x) {
        return '<li><span class="li"><b>' + esc(x.name) + '</b><span>' + uDate(x.at) + (x.rating ? ' · ' + esc(x.rating) : '') + '</span>' +
          (x.topic ? '<small>' + esc(x.topic) + '</small>' : '') + '<small style="flex-basis:100%">' + esc(x.text) + '</small></span></li>';
      }).join('') + '</ul>' : (fbn ? '' : '<div class="empty">אחרי כל בנייה המורה נשאל/ת אם השיעור שימושי ומה חסר. התשובות יופיעו כאן.</div>')));

    /* השאלון הקצר למשתמשים (12.10.26) — mecholel.html?seker=<קוד אישי> */
    var SV = FB.survey || [];
    h += sec('m-seker', I.chat, 'שאלון משתמשים', SV.length ? SV.length + ' ענו' : 'עוד אף אחד',
      SV.length ? '<ul class="list">' + SV.map(function (x) {
        var bits = [x.used && 'בכיתה: ' + x.used, x.best && 'הכי עזר: ' + x.best, x.saved && 'חסך זמן: ' + x.saved, x.ease && 'קלות: ' + x.ease + '/5'].filter(Boolean);
        return '<li><span class="li"><b>' + esc(x.name) + '</b><span>' + uDate(x.at) + (x.school ? ' · ' + esc(x.school) : '') + '</span>' +
          (bits.length ? '<small style="flex-basis:100%">' + esc(bits.join(' · ')) + '</small>' : '') +
          (x.text ? '<small style="flex-basis:100%">' + esc(x.text) + '</small>' : '') + '</span></li>';
      }).join('') + '</ul>' : '<div class="empty">התשובות לשאלון שנשלח במייל יופיעו כאן.</div>');

    /* השיעורים האחרונים */
    h += sec('m-recent', I.doc, 'השיעורים האחרונים', M.recent.length ? uDate(M.recent[0].at) : 'אין עדיין',
      M.recent.length ? '<ul class="list">' + M.recent.map(function (x) {
        return '<li><span class="li"><b>' + esc(x.topic) + '</b><span>' + uDate(x.at) + ' · ' + mUsd(x.cost) + (x.fixes ? ' · ' + x.fixes + ' תיקוני בודק' : '') + (x.errors ? ' · ' + x.errors + ' שגיאות' : '') + '</span>' +
          '<small style="flex-basis:100%">' + esc(x.name) + (x.self ? ' (בדיקה שלך)' : '') + (x.school ? ' · ' + esc(x.school) : '') + ' · ' + esc(x.subject) + ' · ' + esc(x.grade) + ' · ' +
          esc(x.kinds.split(',').map(function (k) { return M_KIND[k] || k; }).join(', ')) + '</small></span></li>';
      }).join('') + '</ul>' : '<div class="empty">עוד לא נבנה שיעור.</div>');

    /* תקלות */
    h += sec('m-err', I.flag, 'תקלות וחסימות', (M.errors.length ? M.errors.length + ' שגיאות' : 'אין שגיאות') + (M.blocked ? ' · ' + M.blocked + ' נחסמו בתקרה' : ''),
      M.errors.length ? '<ul class="list">' + M.errors.map(function (x) {
        return '<li><span class="li"><b>' + esc(x.name) + '</b><span>' + uDate(x.at) + ' · ' + esc(x.action) + '</span><small style="flex-basis:100%">' + esc(x.error) + '</small></span></li>';
      }).join('') + '</ul>' : '<div class="empty">לא נרשמו שגיאות.</div>');

    h += '<div class="small" style="margin:6px 4px">עודכן ' + uDate(M.now) + ' · <button type="button" class="linkbtn" data-ureload>רענון</button>' +
      (M.logUrl ? ' · <a href="' + esc(M.logUrl) + '" target="_blank" rel="noopener">היומן המלא בגיליון</a>' : '') + '</div>';
    $('main').innerHTML = h;
  }

  /* ===== ערכת המפקח.ת (מיטל, 10.10.26) =====
     מחליפה את "מרחב הפיקוח" באתר: כל הידע במקום אחד, בתוך תובה.
     המסמכים לא מועתקים — נטענים מהאתר (מקור אחד) ומוצגים במסגרת בלי התפריט והתחתית של האתר.
     הצ׳ק ליסט הישן בדף הביקור (נשמר בדפדפן בלבד) מוחלף בהפניה לצ׳ק ליסט של תובה.
     קבוצה: [כותרת, פריטים]. פריט: [מזהה, כותרת, תיאור, סוג] — page = דף מהאתר, img = תמונה, ext = קישור חיצוני */
  var SITE = 'https://pedagogiamh.co.il/';
  var KIT = [
    ['התפקיד', [
      ['tafkid-mefakeach', 'תפקיד המפקח.ת הפדגוגי.ת', 'התפיסה, העקרונות, תחומי הפעולה, חלוקת הזמן ומדדי ההצלחה', 'page'],
      ['pikuah-shnati', 'תוכנית העבודה השנתית', 'ליווי בעלי התפקידים, שגרות העבודה והגאנט החודשי', 'page'],
      ['madrich-pedagogi', 'המדריך.ה הפדגוגי.ת למקצוע', 'הגדרת התפקיד, מדדי ההצלחה ואיך מלווים את המדריכים', 'page']]],
    ['הביקור, הדוח והוועדה', [
      ['bikur-mefakeach', 'הביקור בבית הספר', 'מבנה יום הביקור וטבלת הפעולות', 'page'],
      ['doch-pedagogi', 'הדוח הפדגוגי', 'עקרונות הכתיבה, מבנה הדוח ומתי מדווחים למפקחת הארצית', 'page'],
      ['vaada-mefakeach', 'ועדה מלווה · צד המפקח.ת', 'ההכנה, הניהול והמעקב, וטופס הרמזורים', 'page'],
      ['vaada-melava', 'ועדות מלוות · המבנה', 'מבנה הוועדה, סדר יום מומלץ ותבנית סיכום', 'page']]],
    ['בתי הספר והמגמות', [
      ['prisat-pikuah', 'פריסת הפיקוח · תשפ״ז', 'מי מלווה כל מוסד, לפי מפקח.ת, מחוז, רשת ומגזר', 'page'],
      ['pikuah-miktzoi', 'פיקוח מקצועי · מגמות ומפקחים', 'כל המגמות בכל מוסד ומי המפקח.ת המקצועי.ת', 'page'],
      ['tashpaz', 'תכנון תשפ״ז', 'מסמך ההיערכות, נספח ג׳ ולוח מועדי הוועדה', 'page']]],
    ['קישורים ואנשי קשר', [
      ['sachar', 'יחידת השכר · למי פונים', 'עובדי השכר לפי מחוז ותחום', 'img', SITE + 'img/yechidat-hasachar.jpg'],
      ['vaadat-hishtalmuyot', 'ועדת ההשתלמויות · סרטון הדרכה', 'הגשת בקשה מקוונת דרך פורטל השירות לעובד', 'ext',
        'https://www.canva.com/design/DAHPhfCKa_o/dRTK3Wn9NtGl9gllFCuGzA/watch'],
      ['drive', 'דרייב הפיקוח', 'חומרים רגישים ותוכניות אישיות · רק עם הרשאת דרייב', 'ext', 'https://drive.google.com/drive/folders/1UTIbgT-ftevtPIPFkabyb4E2j9BB2CaA'],
      ['sikumim', 'סיכומי מפגשי הפיקוח', 'פרוטוקולים עם מידע אישי · רק עם הרשאת דרייב', 'ext', 'https://drive.google.com/drive/folders/1NSSMTXrenR2lIJXQBEUfj3R1eUAgOuIn']]]
  ];
  function kitItem(id) {
    var hit = null;
    KIT.forEach(function (g) { g[1].forEach(function (it) { if (it[0] === id) hit = it; }); });
    return hit;
  }
  function kitPage() {
    $('main').innerHTML = '<div class="card head" id="kitBox"><h1>ערכת המפקח.ת</h1><div class="meta">כל ההנחיות, הטבלאות והקישורים של הפיקוח במקום אחד</div></div>' +
      KIT.map(function (g) {
        return '<div class="card"><p class="eyebrow">' + I.book + esc(g[0]) + '</p><div class="tiles">' + g[1].map(function (it) {
          var inner = '<span><b>' + esc(it[1]) + '</b><small>' + esc(it[2]) + '</small></span>';
          return it[3] === 'ext'
            ? '<a class="tile" href="' + esc(it[4]) + '" target="_blank" rel="noopener">' + inner + I.ext + '</a>'
            : '<button type="button" class="tile" data-go="k:' + esc(it[0]) + '">' + inner + '</button>';
        }).join('') + '</div></div>';
      }).join('');
  }
  var KITC = {};   /* מטמון: מזהה → HTML מוכן למסגרת */
  function kitDocPage(id) {
    var it = kitItem(id);
    if (!it) { go('K'); return; }
    /* במסמך מהאתר הכותרת כבר בראש הדף — כאן רק "חזרה" */
    var head = '<div class="kithead">' + backLink() + '</div>';
    if (it[3] === 'img') {
      $('main').innerHTML = '<div class="card head">' + backLink() + '<h1>' + esc(it[1]) + '</h1><div class="meta">' + esc(it[2]) + '</div></div><div class="card"><a href="' + esc(it[4]) + '" target="_blank" rel="noopener"><img class="kitimg" src="' + esc(it[4]) + '" alt="' + esc(it[1]) + '"></a></div>';
      return;
    }
    $('main').innerHTML = head + '<div class="card kitbox"><div class="empty" id="kitWait">טוען…</div><iframe class="kitf" id="kitF" title="' + esc(it[1]) + '" hidden></iframe></div>';
    if (KITC[id]) { kitShow(id); return; }
    fetch(SITE + id + '.html', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (t) {
      KITC[id] = kitClean(t, id);
      if (CUR === 'k:' + id) kitShow(id);
    }).catch(function () {
      if (CUR !== 'k:' + id || !$('kitWait')) return;
      $('kitWait').innerHTML = 'המסמך לא נטען כרגע. <a href="' + SITE + id + '.html" target="_blank" rel="noopener">פתיחה באתר</a>';
    });
  }
  /* מורידים מהדף את מה שכבר יש בתובה: תפריט האתר, התחתית, השער (תובה כבר נעולה), עוגן, חיפוש, משוב ופס הניווט הדביק */
  function kitClean(t, id) {
    t = t.replace(/<!-- nav:start[\s\S]*?<!-- nav:end -->/, '')
         .replace(/<!-- foot:start[\s\S]*?<!-- foot:end -->/, '')
         .replace(/<script\b[^>]*\bsrc="([^"]*)"[^>]*>\s*<\/script>/g, function (all, src) {
           return /(analytics|auth|search|feedback|pagenav|ogen-widget)[^\/]*\.js/.test(src) ? '' : all;
         })
         .replace(/<script>\s*window\.OGEN_WIDGET_POSITION[^<]*<\/script>/g, '')
         .replace(/<body([^>]*)>/i, function (all, attrs) { return '<body' + attrs.replace(/\sdata-back="[^"]*"/, '') + ' data-pn="off">'; })
         .replace(/<head>/i, '<head><base href="' + SITE + '">' +
           '<style>html,body{min-height:0!important;height:auto!important;background:#fff!important}' +
           '.skip,.crumb,.govbar,.scrim,.drawer{display:none!important}' +
           '.hero{padding-top:14px!important}.hero .kicker{display:none!important}</style>');
    return t;
  }
  function kitShow(id) {
    var f = $('kitF');
    if (!f) return;
    f.onload = function () { kitWire(f, id); };
    f.srcdoc = KITC[id];
  }
  function kitWire(f, id) {
    var d = f.contentDocument;
    if (!d || !d.body) return;
    if ($('kitWait')) $('kitWait').remove();
    f.hidden = false;
    if (id === 'bikur-mefakeach') kitCkSwap(d);
    function fit() { f.style.height = Math.max(d.documentElement.scrollHeight, d.body.scrollHeight) + 'px'; }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(d.body);
    Array.prototype.forEach.call(d.images, function (im) { if (!im.complete) im.addEventListener('load', fit); });
    setTimeout(fit, 700);
    /* קישורים: עוגן בתוך הדף = גלילה בתובה; דף אחר מהערכה = נפתח בתובה; כל השאר = לשונית חדשה */
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-tuva-ck]')) { e.preventDefault(); go(''); return; }
      var a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented) return;
      var raw = a.getAttribute('href') || '';
      if (raw.charAt(0) === '#') {
        e.preventDefault();
        var el = raw.length > 1 && d.getElementById(decodeURIComponent(raw.slice(1)));
        if (el) window.scrollTo({ top: f.getBoundingClientRect().top + window.pageYOffset + el.getBoundingClientRect().top - 70, behavior: 'smooth' });
        return;
      }
      var u;
      try { u = new URL(a.href); } catch (err) { return; }
      e.preventDefault();
      var m = u.origin + '/' === SITE && u.pathname.match(/^\/([\w-]+)\.html$/);
      if (m && kitItem(m[1]) && kitItem(m[1])[3] === 'page') { go('k:' + m[1]); return; }
      if (u.protocol === 'mailto:' || u.protocol === 'tel:') { location.href = a.href; return; }
      window.open(a.href, '_blank', 'noopener');
    });
  }
  /* בדף הביקור: הצ׳ק ליסט של האתר נשמר רק בדפדפן — בתובה עובדים עם הצ׳ק ליסט שנשמר ומגיע לתובי */
  function kitCkSwap(d) {
    var hs = d.querySelectorAll('h2.sub-sec'), from = null;
    Array.prototype.forEach.call(hs, function (h) { if (!from && h.textContent.indexOf('צ׳ק ליסט') > -1) from = h; });
    if (!from) return;
    var parent = from.parentNode, n = from, stop = null;
    while (n && !stop) {
      var nx = n.nextElementSibling;
      if (n !== from && n.classList && n.classList.contains('callout')) { stop = n; break; }
      if (n.tagName !== 'SCRIPT') n.remove();
      n = nx;
    }
    var box = d.createElement('div');
    box.innerHTML = '<h2 class="sub-sec">צ׳ק ליסט לביקור</h2><div class="callout"><span class="ttl">הצ׳ק ליסט נמצא בתובה</span>' +
      'הצ׳ק ליסט של הביקור (30 סעיפים, עם צעדי פעולה) נשמר בתובה לכל בית ספר, ותובי משתמש בו בתדריך לביקור הבא. ' +
      'הוא נמצא בראש הדשבורד, ובעמוד בית הספר בלשונית "ביקורים ומשימות".' +
      '<p style="margin:12px 0 0"><a class="btn primary" href="#" data-tuva-ck>לצ׳ק ליסט בדשבורד</a></p></div>';
    parent.insertBefore(box, stop);
  }

  /* ----- מה חסר לכל בית ספר (דף הבית) ----- */
  var LISTS = {};
  var GQ = '', GSUP = '', GKIND = '', GVIEW = 'all';
  try { GVIEW = localStorage.getItem('revital.gapview') === 'sup' ? 'sup' : 'all'; } catch (e) {}
  function gapRows() {
    var q = norm(GQ);
    return SCHOOLS.map(function (s) {
      var r = BY[s.name];
      var g = gaps(r).filter(function (x) { return !GKIND || x.k === GKIND; });
      return { r: r, g: g };
    }).filter(function (z) {
      if (!z.g.length) return false;
      if (GSUP && supsOf(z.r.s).indexOf(GSUP) < 0) return false;
      return !q || norm(z.r.s.name + ' ' + z.r.s.network + ' ' + z.r.s.semel).indexOf(q) > -1;
    });
  }
  /* שורה = כפתור שפותח את בית הספר + כפתור מייל למנהל.ת (מחוץ לכפתור — אין כפתור בתוך כפתור) */
  function gapLi(z, withSup) {
    return '<li class="gapw"><button type="button" class="gapi" data-go="s:' + esc(z.r.s.semel) + '"><span class="gn">' + esc(z.r.s.name) +
      (withSup ? '<small>' + esc(supsOf(z.r.s).join(' · ')) + '</small>' : '') + '</span><span class="gc">' +
      z.g.map(function (x) { return '<span class="chip k-' + x.k + '">' + esc(x.t) + '</span>'; }).join('') + '</span>' +
      tgLast(z.r) + '</button>' +
      principalBtn(z.r, gaps(z.r), 'pm-' + z.r.s.semel) + replyBtn(z.r) + '</li>';
  }
  /* ===== תגובת מפקח.ת על חוסר (מיטל, 8.10.26) =====
     נשמרת בשער (לשונית "תגובות מפקחים") ונשלחת משם במייל לרויטל ולמיטל, עם replyTo של המפקח.ת.
     הכפתור למפקחים (וגם באדמין בתצוגת ?as=). התגובות עצמן מוצגות לכולם */
  function tgWhen(row) { var m = String(row['תאריך'] || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + '.' + (+m[2]) : ''; }
  function tgLast(r) {
    var x = r.tg && r.tg[0];
    if (!x) return '';
    var t = String(x['תגובה'] || '');
    return '<span class="tgl">' + I.chat + '<span><b>' + esc(x['מפקח.ת']) + ' · ' + esc(tgWhen(x)) + ':</b> ' + esc(t.length > 160 ? t.slice(0, 160) + '…' : t) + '</span></span>';
  }
  function tgList(r) {
    if (!r.tg || !r.tg.length) return '';
    return '<ul class="tglist">' + r.tg.map(function (x) {
      return '<li>' + I.chat + '<div><div class="tgh"><b>' + esc(x['מפקח.ת']) + '</b> · ' + esc(tgWhen(x)) +
        (x['החוסר'] && x['החוסר'] !== 'כל החוסרים' ? ' · ' + esc(x['החוסר']) : '') + '</div><div class="pre">' + esc(x['תגובה']) + '</div></div></li>';
    }).join('') + '</ul>';
  }
  function replyBtn(r) {
    if (adminView() || ST.tg !== 'ok' || !gaps(r).length) return '';
    return '<span class="pmail"><button type="button" class="btn sm" data-reply="' + esc(r.s.semel) + '">' + I.chat + 'תגובה</button></span>';
  }
  function replyOpen(semel) {
    var r = BYSEMEL[semel];
    if (!r) return;
    var g = gaps(r), box = document.createElement('div');
    box.className = 'tgdlg';
    box.innerHTML = '<form class="tgcard" role="dialog" aria-modal="true" aria-labelledby="tgT">' +
      '<h2 id="tgT">תגובה על חוסר · ' + esc(r.s.name) + '</h2>' +
      '<label>על מה התגובה<select id="tgGap"><option value="">כל החוסרים</option>' +
      g.map(function (x, i) { return '<option value="' + i + '">' + esc(x.t) + '</option>'; }).join('') + '</select></label>' +
      '<label>התגובה<textarea id="tgTxt" rows="5" maxlength="3000" placeholder="למשל: המנהל הבטיח להגיש עד יום ראשון"></textarea></label>' +
      '<p class="small">התגובה תישמר בתובה, ליד החוסר, ותישלח במייל לרויטל ולמיטל. תשובה מהן תגיע ישירות למייל שלך.</p>' +
      '<div class="acts"><button type="submit" class="btn primary" id="tgSend">שליחה</button><button type="button" class="btn" id="tgCancel">ביטול</button></div></form>';
    document.body.appendChild(box);
    function close() { if (box.parentNode) box.parentNode.removeChild(box); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    $('tgCancel').onclick = close;
    $('tgTxt').focus();
    box.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var text = $('tgTxt').value.trim(), gi = $('tgGap').value;
      if (!text) { $('tgTxt').focus(); return; }
      var btn = $('tgSend'); btn.disabled = true; btn.textContent = 'שולח…';
      fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'gapReply', token: token(), semel: String(r.s.semel), school: r.s.name,
          gap: gi === '' ? 'כל החוסרים' : g[+gi].t, text: text }) }, 60000, 1).then(function (d) {
        if (!d || !d.ok) throw new Error(d && d.error || 'err');
        r.tg.unshift(d.row);
        close();
        toast(d.mailed ? 'התגובה נשמרה ונשלחה' : 'התגובה נשמרה (המייל לא נשלח)');
        render();
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = 'שליחה';
        var m = String(err.message);
        toast(m === 'quota' ? 'הגעת למספר התגובות היומי' : m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש' : m === 'notyours' ? 'בית הספר לא משויך לחשבון הזה' : 'השליחה לא הצליחה. נסו שוב בעוד רגע.');
      });
    };
  }
  /* מייל למנהל.ת עם החוסרים — המייל מגיליון אנשי הקשר (שורת המנהל.ת לפי סמל) */
  function principalOf(r) {
    var cs = ST.contacts === 'ok' ? contactsFor(r.s) : [];
    var c = cs.filter(function (x) { return /מנהל/.test(String(x['תפקיד'] || x['סוג'] || '')); })[0] || cs[0];
    return { name: c ? c['שם'] : ((r.nispach && r.nispach.principal) || ''), mails: cleanMails([cMail(c)]) };
  }
  function principalMail(r, g) {
    var pr = principalOf(r), me = ($('meName').textContent || '').trim(), date = new Date().toLocaleDateString('he-IL');
    var hello = 'שלום' + (pr.name ? ' ' + pr.name : '') + ',';
    var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">' +
      esc(hello) + '<br><br>ריכזנו מה עוד חסר ב' + esc(r.s.name) + ', נכון ל-' + esc(date) + ':<ul style="margin:6px 0;padding-right:20px">' +
      g.map(function (x) { return '<li>' + esc(x.t) + '</li>'; }).join('') + '</ul>אשמח להשלמה בהקדם. אם משהו כאן לא מדויק, כתבו לי.<br><br>תודה,<br>' + esc(me) + '</div>';
    var text = hello + '\n\nריכזנו מה עוד חסר ב' + r.s.name + ', נכון ל-' + date + ':\n' +
      g.map(function (x) { return '• ' + x.t; }).join('\n') + '\n\nאשמח להשלמה בהקדם. אם משהו כאן לא מדויק, כתבו לי.\n\nתודה,\n' + me;
    return { to: pr.mails, cc: [], subject: 'מה חסר · ' + r.s.name, html: html, text: text };
  }
  function principalBtn(r, g, id) {
    if (!g.length) return '';
    if (ST.contacts !== 'ok') return '<span class="pmail muted">' + (ST.contacts === 'load' ? '…' : '') + '</span>';
    var M = principalMail(r, g);
    if (!M.to.length) return '<span class="pmail muted" title="אין מייל של המנהל.ת בגיליון אנשי הקשר">אין מייל למנהל.ת</span>';
    MAILS[id] = M;
    var href = esc(mailHref(M));
    return '<span class="pmail"><a class="btn sm primary" data-mail="' + esc(id) + '" href="' + href + '">' + I.mail + 'מייל למנהל.ת</a>' +
      (IS_MOBILE ? '' : '<a class="btn sm" href="' + href + '" title="בתוכנת המייל (Outlook)">Outlook</a>') + '</span>';
  }
  function gapsMail(name, rows) {
    var c = contactByName(name);
    var to = cleanMails([cMail(c)]);
    var date = new Date().toLocaleDateString('he-IL');
    var me = ($('meName').textContent || '').trim();
    var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">' +
      'שלום ' + esc(name) + ',<br><br>ריכזתי מה עוד חסר בבתי הספר שלך, נכון ל-' + esc(date) + ':<br>' +
      rows.map(function (z) {
        return '<div style="margin:12px 0 2px;font-weight:bold">' + esc(z.r.s.name) + '</div><ul style="margin:0;padding-right:20px">' +
          z.g.map(function (x) { return '<li>' + esc(x.t) + '</li>'; }).join('') + '</ul>';
      }).join('') + '<br>אשמח שתעבור/י על זה מול המנהלים.<br><br>תודה,<br>' + esc(me) + '</div>';
    var text = 'שלום ' + name + ',\n\nריכזתי מה עוד חסר בבתי הספר שלך, נכון ל-' + date + ':\n\n' +
      rows.map(function (z) { return z.r.s.name + ':\n' + z.g.map(function (x) { return '  • ' + x.t; }).join('\n'); }).join('\n\n') +
      '\n\nאשמח שתעבור/י על זה מול המנהלים.\n\nתודה,\n' + me;
    return { to: to, subject: 'מה חסר בבתי הספר שלך · ' + date, html: html, text: text };
  }
  function overview() {
    if (!$('gapBox')) {
      var kinds = GAP_KINDS.map(function (k) { return '<option value="' + k[0] + '"' + (GKIND === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('');
      $('main').innerHTML = '<div class="card head" id="gapBox"><h1>מה חסר לכל בית ספר</h1><div class="meta" id="gapMeta"></div>' +
        '<div class="kinds" id="gapKinds"></div>' +
        '<div class="filters"><input id="gq" type="search" placeholder="חיפוש בית ספר, רשת או סמל" value="' + esc(GQ) + '">' +
        '<select id="gkind"><option value="">כל סוגי החוסרים</option>' + kinds + '</select>' +
        '<select id="gsup"><option value="">כל המפקחים</option>' + supNames().map(function (n) {
          return '<option' + (n === GSUP ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
        '<div class="views"><div class="seg" role="group" aria-label="תצוגה">' +
        '<button type="button" data-gview="all">רשימה אחת</button><button type="button" data-gview="sup">לפי מפקח.ת</button></div>' +
        '<div class="acts"><button class="btn" data-copy="gaps">' + I.copy + 'העתקה לאקסל</button></div></div></div><div id="gapList"></div>';
      $('gq').oninput = function () { GQ = this.value; drawGaps(); };
      $('gkind').onchange = function () { GKIND = this.value; drawGaps(); };
      $('gsup').onchange = function () { GSUP = this.value; drawGaps(); };
    }
    drawGaps();
  }
  /* ===== דשבורד = דף הבית (מיטל, 7.10.26) =====
     ברוכים הבאים (מלא בכניסה הראשונה, אחר כך שורה קצרה) · 4 מספרים · מצב המיפוי לפי צבע · סיכום מה חסר ודורש תשומת לב */
  var MAP_ST = [['ok', 'תפקוד יציב', 'ליווי שגרתי'], ['warn', 'פערים ממוקדים', 'ליווי מוגבר'], ['bad', 'סיכון מערכתי', 'התערבות צמודה'], ['none', 'אין מיפוי', '']];
  function mapState(r) {
    var ov = r.mipui && r.mipui[0] ? field(r.mipui[0], 'דירוג כולל') : '';
    if (ov.indexOf('תפקוד יציב') === 0) return 'ok';
    if (ov.indexOf('פערים') === 0) return 'warn';
    if (ov.indexOf('סיכון') === 0) return 'bad';
    return 'none';
  }
  var WELCOME_NOW = false;
  try { if (localStorage.getItem('revital.welcome') !== 'seen') { WELCOME_NOW = true; localStorage.setItem('revital.welcome', 'seen'); } } catch (e) { WELCOME_NOW = true; }
  /* מה מחכה לפעולה של המפקח.ת. היום: אישור השתלמות מוסדית. סוג חדש = עוד push ב-waitItems() */
  function waitItems() {
    var out = [];
    WAIT.forEach(function (w) {
      var byName = BY[SN.canon(String(w['בית הספר'] || '').trim())];
      var r = BYSEMEL[String(w['סמל מוסד'] || '').trim()] || (byName && BYSEMEL[String(byName.s.semel)]);
      if (!r) return;                      /* לא מבתי הספר שבתצוגה (?as=) */
      out.push({
        t: 'אישור השתלמות מוסדית', school: r.s.name, sups: supsOf(r.s),
        sub: [w['שם ההשתלמות'], w['חריגים'] ? 'חורגת מתנאי הסף — לשיחה עם המנהל.ת' : ''].filter(Boolean).join(' · '),
        when: String(w['חותמת זמן'] || '').split(' ')[0], href: String(w['קישור'] || ''), act: 'לאישור הבקשה'
      });
    });
    return out;
  }
  function dashWait() {
    var adm = adminView(), items = ST.wait === 'ok' ? waitItems() : [];
    var body = ST.wait === 'load' ? '<div class="empty">טוען…</div>'
      : ST.wait !== 'ok' ? '<div class="empty">לא הצלחתי לטעון כרגע.</div>'
      : !items.length ? '<div class="empty">' + (adm ? 'אין כרגע בקשות שממתינות למפקחים.' : 'אין כרגע משהו שמחכה לך.') + '</div>'
      : '<ul class="list wait">' + items.map(function (x) {
          return '<li><a class="li" href="' + esc(x.href) + '" target="_blank" rel="noopener"><span class="wt"><b>' + esc(x.t) + ' · ' + esc(x.school) + '</b>' +
            '<small>' + esc(x.sub) + (x.when ? ' · הוגשה ' + esc(x.when) : '') + (adm ? ' · ' + esc(x.sups.join(' · ')) : '') + '</small></span>' +
            '<span class="btn primary">' + esc(x.act) + ' ←</span></a></li>';
        }).join('') + '</ul>';
    return '<div class="card" id="dashWait"><h2 class="h2">' + (adm ? 'מה מחכה למפקחים' : 'מה מחכה לך?') +
      (items.length ? ' <span class="wn">' + items.length + '</span>' : '') + '</h2>' + body + '</div>';
  }
  function firstName() { return String(($('meName').textContent || '').trim()).split(/\s+/)[0] || ''; }
  function dashboard() {
    var n = SCHOOLS.length, done = allLoaded(), pk = ST.pk === 'ok';
    var gapN = done ? SCHOOLS.filter(function (s) { return issues(BY[s.name]).length; }).length : null;
    var attN = pk ? SCHOOLS.filter(function (s) { return flags(BY[s.name]).length; }).length : null;
    var riskN = pk ? SCHOOLS.filter(function (s) { return flags(BY[s.name]).some(function (x) { return x.k === 'risk'; }); }).length : null;
    var name = firstName(), h = '';

    h += WELCOME_NOW
      ? '<div class="card welcome" id="welcome"><h1>' + (name ? 'שלום ' + esc(name) + ', ' : '') + 'ברוכים הבאים לתובה</h1>' +
        '<p>שמחים שאת/ה איתנו. מטרת תובה היא לעזור לך לייעל את תהליכי העבודה ואת העבודה מול הצוותים השונים.</p>' +
        '<div class="acts"><button type="button" class="btn primary" data-tour-start>' + I.flag + 'לסיור במערכת</button>' +
        '<button type="button" class="btn" id="welcomeOk">לדשבורד</button></div></div>'
      : '<div class="hello" id="hello">' + (name ? 'שלום ' + esc(name) + ' · ' : '') + 'טוב לראות אותך שוב' +
        '<button type="button" class="linkbtn" data-tour-start>' + I.flag + 'סיור במערכת</button></div>';

    /* 11.10.26 (מיטל): בעמוד הראשי רק סיכום + כרטיסי התפריט — "כדי לא ליצור רעש ועומס".
       הצ׳ק ליסט ודוח הביקור = עיגולים קבועים בפס העליון (#C, #V); מה מחכה, המיפוי — עמודים משלהם */
    /* "כמה מתוך N" עם פס (מיטל, 7.10.26: חלופה ב׳, בצבעי הלוגו) — המספר ביחס לכלל בתי הספר */
    function stat(go, num, label, hint, color, extra) {
      var pc = num === null || !n ? 0 : Math.round(100 * num / n);
      return '<button type="button" class="pstat" data-go="' + go + '"' + (extra || '') + '><span class="t">' + label + '</span>' +
        '<span class="v">' + (num === null ? '…' : num) + ' <em>מתוך ' + n + '</em></span>' +
        '<span class="bar"><i style="width:' + pc + '%;background:' + color + '"></i></span><span class="hint">' + hint + '</span></button>';
    }
    h += '<div id="dashStats"><div class="head64"><b>' + n + '</b> בתי ספר</div><div class="pstats">' +
      stat('G', gapN, 'עם חוסרים להשלמה', 'נספח, השתלמויות, מנור, סל תוכניות', 'var(--brand)', ' data-gk=""') +
      stat('A', attN, 'דורשים תשומת לב', 'ביקור, מדדים בסיכון, יעדים', 'var(--brand-sky)', ' data-ak=""') +
      stat('A', riskN, 'עם מדד במצב סיכון', 'לפי המיפוי האחרון', 'var(--blue)', ' data-ak="risk"') + '</div></div>';
    h += dashTiles();
    setMainKeepCk(h);
    var ok = $('welcomeOk');
    if (ok) ok.onclick = function () { WELCOME_NOW = false; dashboard(); };
  }
  /* ===== כרטיסי התפריט בדשבורד (11.10.26) — אותם עמודים כמו בתפריט הצד, עם מספר קטן אחד ===== */
  function waitN() { return ST.wait === 'ok' ? waitItems().length : 0; }
  function dashTiles() {
    var n = SCHOOLS.length, done = allLoaded(), pk = ST.pk === 'ok', adm = adminView();
    var gapN = done ? SCHOOLS.filter(function (s) { return issues(BY[s.name]).length; }).length : null;
    var attN = pk ? SCHOOLS.filter(function (s) { return flags(BY[s.name]).length; }).length : null;
    var cnt = { ok: 0, warn: 0, bad: 0, none: 0 };
    if (pk) SCHOOLS.forEach(function (s) { cnt[mapState(BY[s.name])]++; });
    var fo = 0, fopen = adm && ST.forms === 'ok' ? FORMS.filter(function (f) { return f.open; }) : [];
    fopen.forEach(function (f) { if (!fIsG(f)) fo += fOpenN(f); });
    var wn = waitN();
    function t(go, icon, title, sub, hot) {
      return '<button type="button" class="dtile' + (hot ? ' hot' : '') + '" data-go="' + go + '"><span class="ic">' + icon + '</span>' +
        '<span class="tx"><b>' + title + '</b><small>' + sub + '</small></span></button>';
    }
    return '<div id="dashTiles" class="dtiles">' +
      t('Q', I.flag, adm ? 'מה מחכה למפקחים' : 'מה מחכה לך', ST.wait !== 'ok' ? '…' : wn ? wn + ' ממתינים לאישור' : 'אין כרגע בקשות', wn) +
      t('G', I.check, 'מה חסר לכל בית ספר', gapN === null ? '…' : gapN + ' בתי ספר עם חוסרים') +
      t('A', I.chart, 'דורש תשומת לב', attN === null ? '…' : attN + ' בתי ספר') +
      t('O', I.chart, 'מצב במיפוי', !pk ? '…' : cnt.bad + ' בסיכון · ' + cnt.warn + ' עם פערים') +
      t('S', I.book, 'בתי הספר', n + ' בתי ספר') +
      t('R', I.users, 'בעלי תפקידים', 'לפי תפקיד, מכל בתי הספר') +
      t('M', I.send, 'הודעה למנהלים', 'הודעה אחת לכמה מנהלים') +
      t('F', I.doc, adm ? 'טפסים פעילים' : 'טפסים וקישורים', adm ? (ST.forms !== 'ok' ? '…' : fo ? fo + ' פניות פתוחות' : fopen.length + ' טפסים פתוחים') : 'מי מילא ומי עוד לא') +
      (adm ? t('P', I.mail, 'מפקחים', 'מצב ושליחה') : t('W', I.doc, 'תוכנית העבודה שלי', 'טיוטה מתובי לפי נספח ב')) +
      t('K', I.book, 'ערכת המפקח.ת', 'הנחיות, ביקור, ועדות מלוות') +
      (adm ? t('U', I.chart, 'שימוש', 'תובה, צוהר, נטע ומחולל · מי נכנס, מה שואלים ומה עולה') : '') +
      '</div>';
  }
  function mapCard() {
    var n = SCHOOLS.length, pk = ST.pk === 'ok', h = '';
    /* מצב במיפוי — פס אחד לפי הדירוג הכולל, עם מקרא שהוא גם הטבלה */
    var cnt = { ok: 0, warn: 0, bad: 0, none: 0 };
    if (pk) SCHOOLS.forEach(function (s) { cnt[mapState(BY[s.name])]++; });
    h += '<div class="card" id="dashMap"><h2 class="h2">מצב בתי הספר במיפוי</h2><div class="meta">לפי הדירוג הכולל במיפוי האחרון (מרץ 2026) · לחיצה על צבע מציגה את בתי הספר</div>' +
      (!pk ? '<div class="empty">' + (ST.pk === 'load' ? 'טוען…' : 'נתוני המיפוי לא נטענו כרגע.') + '</div>' :
        '<div class="mbar" role="img" aria-label="' + MAP_ST.map(function (m) { return m[1] + ' ' + cnt[m[0]]; }).join(', ') + '">' +
        MAP_ST.filter(function (m) { return cnt[m[0]]; }).map(function (m) {
          return '<button type="button" class="seg-' + m[0] + '" style="flex-grow:' + cnt[m[0]] + '" data-go="m:' + m[0] + '" title="' + m[1] + ': ' + cnt[m[0]] + ' בתי ספר">' +
            (cnt[m[0]] / n > 0.07 ? cnt[m[0]] : '') + '</button>';
        }).join('') + '</div>' +
        '<ul class="mleg">' + MAP_ST.map(function (m) {
          return '<li><button type="button" data-go="m:' + m[0] + '"><i class="sw seg-' + m[0] + '"></i><b>' + cnt[m[0]] + '</b> ' + m[1] +
            (m[2] ? '<small>' + m[2] + '</small>' : '') + '</button></li>';
        }).join('') + '</ul>') + '</div>';

    return h;
  }
  /* עמודים משלהם — מה שעבר מהדשבורד (11.10.26) */
  function ckPage() { OPENSEC.dashck = true; setMainKeepCk(dashCk()); }
  function repPage() { OPENSEC.dashrep = true; setMainKeepCk(dashRep()); }
  function waitPage() { $('main').innerHTML = dashWait(); }
  function mapPage() { $('main').innerHTML = mapCard(); }
  /* בתי הספר בצבע אחד של המיפוי */
  function mapList(k) {
    var m = MAP_ST.filter(function (x) { return x[0] === k; })[0] || MAP_ST[3];
    var list = SCHOOLS.filter(function (s) { return ST.pk === 'ok' && mapState(BY[s.name]) === k; });
    $('main').innerHTML = backLink() + '<div class="card head"><h1><i class="sw seg-' + k + '"></i> ' + esc(m[1]) + '</h1><div class="meta">' +
      (ST.pk !== 'ok' ? 'טוען…' : list.length + ' בתי ספר' + (m[2] ? ' · ' + m[2] : '') + ' · לפי הדירוג הכולל במיפוי האחרון') + '</div></div>' +
      '<div class="card"><div class="tiles">' + list.map(function (s) {
        var r = BY[s.name], rk = riskOf(r).length;
        return '<button type="button" class="tile" data-go="s:' + esc(s.semel) + '"><i class="sw seg-' + k + '"></i><span><b>' + esc(s.name) + '</b><small>' +
          esc(supsOf(s).join(' · ')) + (rk ? ' · ' + rk + ' במצב סיכון' : '') + '</small></span></button>';
      }).join('') + '</div>' + (list.length ? '' : '<div class="empty">אין בתי ספר בקבוצה הזו.</div>') + '</div>';
  }

  /* דורש תשומת לב — עמוד משלו בתפריט, עם סינון משלו */
  function attPage() {
    if (!$('attBox')) {
      $('main').innerHTML = '<div class="card head" id="attBox"><h1>דורש תשומת לב</h1><div class="meta" id="attMeta"></div>' +
        '<div class="kinds" id="attKinds"></div>' +
        '<div class="filters"><select id="asup"><option value="">כל המפקחים</option>' + supNames().map(function (n) {
          return '<option' + (n === ASUP ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
        '<div class="views"><div class="seg" role="group" aria-label="תצוגה">' +
        '<button type="button" data-aview="all">רשימה אחת</button><button type="button" data-aview="sup">לפי מפקח.ת</button></div>' +
        '<div class="acts"><button class="btn" data-copy="att">' + I.copy + 'העתקה לאקסל</button></div></div>' +
        '<div data-tovi-insight="focus:all"></div></div><div id="attList"></div>';   /* תובי: על מה להתמקד השבוע (tovi.js) */
      $('asup').onchange = function () { ASUP = this.value; drawAtt(); };
    }
    drawAtt();
  }

  var ASUP = '', AKIND = '', AVIEW = 'all';
  try { AVIEW = localStorage.getItem('revital.attview') === 'sup' ? 'sup' : 'all'; } catch (e) {}
  function attRows() {
    return SCHOOLS.map(function (s) {
      var r = BY[s.name];
      return { r: r, g: flags(r).filter(function (x) { return !AKIND || x.k === AKIND; }) };
    }).filter(function (z) { return z.g.length && (!ASUP || supsOf(z.r.s).indexOf(ASUP) > -1); });
  }
  function attLi(z, withSup) {
    var onlyAkl = z.g.every(function (x) { return x.k === 'aklim'; });
    return '<li class="gapw"><button type="button" class="gapi" data-go="s:' + esc(z.r.s.semel) + (onlyAkl ? '&t=akl' : '') + '"><span class="gn">' + esc(z.r.s.name) +
      (withSup ? '<small>' + esc(supsOf(z.r.s).join(' · ')) + '</small>' : '') + '</span><span class="gc">' +
      z.g.map(function (x) { return '<span class="chip k-' + x.k + '">' + esc(x.t) + '</span>'; }).join('') + '</span></button></li>';
  }
  function attMail(name, rows) {
    var c = contactByName(name), to = cleanMails([cMail(c)]);
    var date = new Date().toLocaleDateString('he-IL'), me = ($('meName').textContent || '').trim();
    var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">' +
      'שלום ' + esc(name) + ',<br><br>אלה בתי הספר שלך שדורשים תשומת לב, נכון ל-' + esc(date) + ':<br>' +
      rows.map(function (z) {
        return '<div style="margin:12px 0 2px;font-weight:bold">' + esc(z.r.s.name) + '</div><ul style="margin:0;padding-right:20px">' +
          z.g.map(function (x) { return '<li>' + esc(x.t) + '</li>'; }).join('') + '</ul>';
      }).join('') + '<br>אשמח שנדבר על זה.<br><br>תודה,<br>' + esc(me) + '</div>';
    var text = 'שלום ' + name + ',\n\nאלה בתי הספר שלך שדורשים תשומת לב, נכון ל-' + date + ':\n\n' +
      rows.map(function (z) { return z.r.s.name + ':\n' + z.g.map(function (x) { return '  • ' + x.t; }).join('\n'); }).join('\n\n') +
      '\n\nאשמח שנדבר על זה.\n\nתודה,\n' + me;
    return { to: to, subject: 'דורש תשומת לב · בתי הספר שלך · ' + date, html: html, text: text };
  }
  /* מונה לסוג חוסר/אות — אותו עיצוב כמו בדשבורד: "כמה מתוך N" עם פס, בצבע התחום (מיטל, 10.10.26: לא כרטיסים עם קו צד) */
  function kindStat(attr, k, label, num, on) {
    var n = SCHOOLS.length, pc = typeof num === 'number' && n ? Math.round(100 * num / n) : 0;
    return '<button type="button" class="pstat kstat k-' + k + (on ? ' on' : '') + '" ' + attr + '="' + k + '" aria-pressed="' + !!on + '">' +
      '<span class="t">' + esc(label) + '</span><span class="v">' + num + (typeof num === 'number' ? ' <em>מתוך ' + n + '</em>' : '') + '</span>' +
      '<span class="bar"><i style="width:' + pc + '%;background:var(--kc)"></i></span></button>';
  }
  /* מונה בעמוד "מה חסר" (מיטל, 7.12.26): המספר הגדול = מי שהשלים ("הגישו 64 מתוך 64"), והחוסרים בשורה מתחת.
     הלחיצה עדיין מסננת את הרשימה לבתי הספר עם החוסר הזה */
  function gapStat(k, label, miss, on) {
    var n = SCHOOLS.length, num = typeof miss === 'number', done = num ? n - miss : miss, pc = num && n ? Math.round(100 * done / n) : 0;
    var hint = num ? (GAP_DONE[k] || '') + ' · ' + (miss ? (miss === 1 ? 'בית ספר אחד חסר' : miss + ' חסרים') : 'אין חוסרים') : '';
    if (k === 'nispach' && num) {
      var vac = SCHOOLS.filter(function (s) { var x = BY[s.name].nispach; return x && x.submitted && x.missing && x.missing.length; }).length;
      if (vac) hint += ' · ב-' + vac + ' תפקיד לא מאויש';
    }
    return '<button type="button" class="pstat kstat k-' + k + (on ? ' on' : '') + '" data-gkind="' + k + '" aria-pressed="' + !!on + '">' +
      '<span class="t">' + esc(label) + '</span><span class="v">' + done + (num ? ' <em>מתוך ' + n + '</em>' : '') + '</span>' +
      '<span class="bar"><i style="width:' + pc + '%;background:var(--kc)"></i></span>' + (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</button>';
  }
  function drawAtt() {
    if (!$('attList')) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-aview]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-aview') === AVIEW); });
    var cnt = {};
    SCHOOLS.forEach(function (s) { flags(BY[s.name]).forEach(function (x) { cnt[x.k] = (cnt[x.k] || 0) + 1; }); });
    function stOf(k) { return k === 'visit' ? (ST.pk === 'ok' && ST.mv === 'ok' ? 'ok' : (ST.pk === 'load' || ST.mv === 'load' ? 'load' : 'err')) : ST.pk; }
    $('attKinds').innerHTML = FLAG_KINDS.map(function (k) {
      var st = stOf(k[0]);
      return kindStat('data-akind', k[0], k[1], st === 'ok' ? (cnt[k[0]] || 0) : (st === 'load' ? '…' : '—'), AKIND === k[0]);
    }).join('');
    var rows = attRows();
    var fail = [];
    if (ST.pk === 'err') fail.push('מיפוי, ביקורים ויעדים');
    if (ST.mv === 'err') fail.push('הביקורים מהבית של המפקח');
    $('attMeta').innerHTML = 'אותות לפיקוח, לא דברים שבית הספר צריך להשלים · ' + rows.length + ' בתי ספר' +
      (ST.pk === 'load' || ST.mv === 'load' ? ' · טוען…' : '') +
      (fail.length ? ' · <span style="color:var(--bad)">לא נטען: ' + esc(fail.join(', ')) + '</span>' : '');
    LISTS.att = ['בית ספר', 'מפקח.ת', 'דורש תשומת לב'].join('\t') + '\n' + rows.map(function (z) {
      return [z.r.s.name, supsOf(z.r.s).join(' · '), z.g.map(function (x) { return x.t; }).join(' | ')].join('\t');
    }).join('\n');
    var h = '';
    if (!rows.length) h = '<div class="card"><div class="empty">' + (ST.pk === 'load' ? 'טוען…' : 'אין בתי ספר שמתאימים לסינון.') + '</div></div>';
    else if (AVIEW === 'all') h = '<div class="card"><ul class="glist">' + rows.map(function (z) { return attLi(z, true); }).join('') + '</ul></div>';
    else {
      var bySup = {};
      rows.forEach(function (z) { supsOf(z.r.s).forEach(function (n) { if (!ASUP || n === ASUP) (bySup[n] = bySup[n] || []).push(z); }); });
      Object.keys(bySup).sort(function (a, b) { return a.localeCompare(b, 'he'); }).forEach(function (n, k) {
        var list = bySup[n], M = attMail(n, list);
        h += sec('att-' + n, I.users, n, tag('', list.length + ' בתי ספר'),
          '<div class="acts row-end">' + (M.to.length ? mailBtn('a' + k, M, 'שליחת הרשימה ל' + n) : '<span class="small">אין מייל של המפקח.ת בגיליון אנשי הקשר</span>') + '</div>' +
          '<ul class="glist">' + list.map(function (z) { return attLi(z, false); }).join('') + '</ul>');
      });
    }
    $('attList').innerHTML = h;
  }
  function drawGaps() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-gview]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-gview') === GVIEW); });
    var waiting = ['nispach', 'menor', 'bs', 'rg', 'sal', 'vaad'].filter(function (k) { return ST[k] === 'load'; }).length;
    var failed = GAP_KINDS.filter(function (k) { return ST[k[0]] === 'err'; }).map(function (k) { return k[1]; });
    var rows = gapRows();
    /* מונה לכל סוג — על כל בתי הספר, בלי הסינונים */
    var cnt = {};
    SCHOOLS.forEach(function (s) { gaps(BY[s.name]).forEach(function (x) { cnt[x.k] = (cnt[x.k] || 0) + 1; }); });
    $('gapKinds').innerHTML = GAP_KINDS.map(function (k) {
      var st = ST[k[0]];
      return gapStat(k[0], k[1], st === 'ok' ? cnt[k[0]] || 0 : (st === 'load' ? '…' : '—'), GKIND === k[0]);
    }).join('') + '<div class="pstat kstat soon"><span class="t">הגשת תוכנית עבודה</span><span class="v">בבנייה</span></div>';
    $('gapMeta').innerHTML = rows.length + ' בתי ספר עם חוסרים' + (waiting ? ' · עוד ' + waiting + ' מקורות נטענים…' : '') +
      (failed.length ? ' · <span style="color:var(--bad)">לא נטען: ' + esc(failed.join(', ')) + '</span>' : '') +
      '';
    LISTS.gaps = ['בית ספר', 'מפקח.ת', 'מה חסר'].join('\t') + '\n' + rows.map(function (z) {
      return [z.r.s.name, supsOf(z.r.s).join(' · '), z.g.map(function (x) { return x.t; }).join(' | ')].join('\t');
    }).join('\n');
    MAILS = {};
    var h = '';
    if (!rows.length) h = '<div class="card"><div class="empty">' + (waiting ? 'טוען…' : 'אין חוסרים שמתאימים לסינון.') + '</div></div>';
    else if (GVIEW === 'all') h = '<div class="card"><ul class="glist">' + rows.map(function (z) { return gapLi(z, true); }).join('') + '</ul></div>';
    else {
      var bySup = {};
      rows.forEach(function (z) { supsOf(z.r.s).forEach(function (n) { if (!GSUP || n === GSUP) (bySup[n] = bySup[n] || []).push(z); }); });
      Object.keys(bySup).sort(function (a, b) { return a.localeCompare(b, 'he'); }).forEach(function (n, k) {
        var list = bySup[n], M = gapsMail(n, list);
        h += sec('gap-' + n, I.users, n, tag('', list.length + ' בתי ספר עם חוסרים'),
          '<div class="acts row-end">' + (M.to.length ? mailBtn('g' + k, M, 'שליחת הרשימה ל' + n) : '<span class="small">אין מייל של המפקח.ת בגיליון אנשי הקשר</span>') + '</div>' +
          '<ul class="glist">' + list.map(function (z) { return gapLi(z, false); }).join('') + '</ul>');
      });
    }
    $('gapList').innerHTML = h;
    drawAtt();   /* drawGaps מאפס את MAILS — ציור מחדש רושם שוב את מיילי "דורש תשומת לב" */
  }

  /* ----- אנשים ----- */
  function contactsFor(s) {
    return CONTACTS.filter(function (c) { return String(c['סמל מוסד'] || '').trim() === String(s.semel); });
  }
  function contactByName(n) {
    var k = norm(n);
    for (var i = 0; i < CONTACTS.length; i++) if (norm(CONTACTS[i]['שם']) === k) return CONTACTS[i];
    return null;
  }
  function personHtml(role, name, phone, email, extra) {
    var links = [telA(phone), mailA(email)].filter(Boolean).join('');
    return '<div class="person"><div class="av">' + initials(name) + '</div><div class="tx">' +
      '<div class="r">' + esc(role) + '</div><div class="nm">' + esc(name) + '</div>' +
      (links ? '<div class="lk">' + links + '</div>' : '') + (extra ? '<div class="x">' + extra + '</div>' : '') + '</div></div>';
  }
  function holderExtra(q) {
    if (q.note) return esc(q.note);
    return [q.hours ? q.hours + ' ש״ש' : '', q.scope ? 'משרה ' + q.scope + '%' : '', q.seniority ? 'ותק ' + q.seniority : '', q.other ? 'גם: ' + q.other : '']
      .filter(Boolean).map(esc).join(' · ');
  }

  /* ----- הבית של המפקח ----- */
  function loadMef(semel) {
    /* ניסיון חוזר רק פעמיים — בלי זה שרת שלא עונה מצייר את עמוד בית הספר מחדש בלולאה (וקוטע סימון בצ׳ק ליסט) */
    var tries = (MEF[semel] && MEF[semel].tries) || 0;
    if (MEF[semel] && (MEF[semel].st !== 'err' || tries >= 2)) return;
    MEF[semel] = { st: 'load', tries: tries + 1 };
    fetchJson(MEF_EXEC, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'school.get', token: token(), id: semel })
    }, 30000, 2).then(function (d) {
      if (d && d.ok) MEF[semel] = { st: 'ok', d: d };
      else MEF[semel] = { st: d && (d.error === 'notregistered' || d.error === 'unauthorized') ? 'noaccess' : 'err', tries: tries + 1 };
      if (CUR === 's:' + semel) render();
    }).catch(function () { MEF[semel] = { st: 'err', tries: tries + 1 }; if (CUR === 's:' + semel) render(); });
  }
  /* צ׳ק ליסט: נתון שנטען באמצע הקלדה מצייר את הדף מחדש — מחזירים את הפוקוס לאותו שדה */
  function setMainKeepCk(h) {
    var ae = document.activeElement, ckf = ae && ae.getAttribute && ae.getAttribute('data-ckf'), cpos = ckf && (ae.type === 'text' || ae.type === 'textarea') ? ae.selectionStart : null;
    $('main').innerHTML = h;
    if (ckf) {
      var back = document.querySelector('[data-ckf="' + ckf + '"]');
      if (back) { back.hidden = false; back.focus(); if (cpos !== null) try { back.setSelectionRange(cpos, cpos); } catch (err) {} }
    }
  }
  function fmtDate(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (+m[3]) + '.' + (+m[2]) + '.' + m[1] : esc(iso);
  }

  /* ----- עמוד בית ספר ----- */
  function school(r) {
    var s = r.s, x = r.nispach, h = '', P = {};
    var principal = (x && x.principal) || (r.matz && r.matz.principal) || '';
    var cs = ST.contacts === 'ok' ? contactsFor(s) : [];
    var office = cs.map(function (c) { return c['טלפון מוסד']; }).filter(Boolean)[0];
    var p = rate(r);
    loadMef(String(s.semel));

    /* כותרת — תמיד פתוחה */
    h += backLink() + '<div class="card head"><h1>' + esc(s.name) + '</h1><div class="meta">' +
      esc(s.network) + ' · סמל <b>' + esc(s.semel) + '</b> · ' + esc(s.district) + ' · ' + esc(s.sector) +
      (office ? ' · טלפון בית הספר ' + telA(office) : '') + '</div>' +
      '<div class="facts">' +
      '<div class="fact"><span>תלמידים</span><b>' + (studentsOf(r) || (ST.matz === 'load' || ST.pk === 'load' ? '…' : '—')) + '</b></div>' +
      '<div class="fact"><span>כיתות</span><b>' + (x && x.classes ? x.classes : (ST.nispach === 'ok' ? '—' : '…')) + '</b></div>' +
      '<div class="fact"><span>בעלי תפקידים</span><b>' + (x && x.submitted ? x.people.length : (ST.nispach === 'ok' ? '—' : '…')) + '</b></div>' +
      '<div class="fact"><span>מורים שנרשמו למנור</span><b class="' + (p === null ? '' : (p < MENOR_LOW ? 'bad' : 'ok')) + '">' +
        (r.menor && r.menor.t ? r.menor.r + '/' + r.menor.t : (ST.menor === 'ok' ? '—' : '…')) + '</b></div>' +
      '</div>' + (function () {
        var g = gaps(r);
        if (!g.length) return tgList(r);
        return '<div class="views"><div class="gc">' + g.map(function (x) { return '<span class="chip k-' + x.k + '">' + esc(x.t) + '</span>'; }).join('') +
          '</div>' + principalBtn(r, g, 'pm-head') + replyBtn(r) + '</div>' + tgList(r);
      })() + '</div>' +
      '<div data-tovi-slot="' + esc(s.semel) + '"></div>';   /* תובי: תדריך לפני ביקור (tovi.js) */

    /* אנשי קשר */
    var cBody = '', cSum = '';
    if (ST.contacts !== 'ok') { cBody = pending('contacts'); cSum = ST.contacts === 'load' ? 'טוען…' : 'לא נטען'; }
    else {
      var pr = cs[0];
      cSum = esc(pr ? pr['שם'] : principal) + (pr && pr['טלפון'] ? ' · ' + esc(phoneOf(pr['טלפון'])) : '');
      if (cs.length) cBody += cs.map(function (c) { return personHtml(c['תפקיד'] || 'מנהל.ת', c['שם'], c['טלפון'] || c['e164'], cMail(c)); }).join('');
      else if (principal) cBody += personHtml('מנהל.ת', principal, '', '', 'אין פרטי קשר בגיליון אנשי הקשר');
      else cBody += '<div class="empty">אין רשומת מנהל.ת לבית הספר הזה.</div>';
      supsOf(s).forEach(function (n) {
        var c = contactByName(n);
        cBody += personHtml('מפקח.ת פדגוגי.ת', n, c && (c['טלפון'] || c['e164']), cMail(c),
          s.changed && s.supPrev ? 'בתשפ״ו: ' + esc(s.supPrev) : '');
      });
    }
    P.contacts = sec('contacts', I.phone, 'אנשי קשר', cSum, cBody);

    /* מגמות */
    var megs = (s.megamot || []).filter(function (m) { return m.name; });
    P.megamot = sec('megamot', I.book, 'מגמות', megs.length + ' מגמות',
      megs.length ? '<ul class="megs">' + megs.map(function (m) {
        var sub = [m.grades ? 'שכבות ' + m.grades : '', m.sups && m.sups.length ? 'מפקח.ת מקצועי.ת: ' + m.sups.join(', ') : ''].filter(Boolean).join(' · ');
        return '<li>' + esc(m.name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</li>';
      }).join('') + '</ul>' : '<div class="empty">אין מגמות רשומות בפריסה.</div>');

    /* בעלי תפקידים */
    var rBody = '', rSum = '';
    if (ST.nispach !== 'ok') { rBody = pending('nispach'); rSum = ST.nispach === 'load' ? 'טוען…' : 'לא נטען'; }
    else if (!x || !x.submitted) { rSum = tag('warn', 'הנספח לא הוגש'); rBody = '<div class="empty">בית הספר עוד לא הגיש את נספח בעלי התפקידים.</div>'; }
    else {
      rSum = x.people.length + ' · ' + (x.missing.length ? tag('', x.missing.length === 1 ? 'תפקיד אחד לא מאויש' : x.missing.length + ' תפקידים לא מאוישים') : tag('ok', 'מאויש'));
      rBody += '<div class="small" style="margin:0 0 10px">הנספח הוגש ' + esc(x.ts) + (x.six ? ' · תפקידי 6%: ' + esc(x.six) : '') + '</div>';
      if (x.missing.length) rBody += '<div class="miss">' + x.missing.map(function (m) { return tag('', 'חסר: ' + m); }).join('') + '</div>';
      if (x.notes) rBody += '<div class="note"><b>הערות בית הספר:</b> ' + esc(x.notes) + '</div>';
      rBody += x.people.map(function (q) {
        return personHtml(shortRole(q.role) + (q.detail ? ' · ' + q.detail : ''), q.name, q.phone, q.email, holderExtra(q));
      }).join('');
    }
    P.roles = sec('roles', I.users, 'בעלי תפקידים', rSum, rBody);

    /* מנור */
    var mBody = '', mSum = '';
    if (ST.menor !== 'ok') { mBody = pending('menor'); mSum = ST.menor === 'load' ? 'טוען…' : 'לא נטען'; }
    else if (!r.menor || !r.menor.t) { mSum = 'אין מורים'; mBody = '<div class="empty">אין מורים רשומים במנור לבית הספר הזה.</div>'; }
    else {
      var pc = Math.round(100 * r.menor.r / r.menor.t);
      mSum = r.menor.r + ' מתוך ' + r.menor.t + ' · ' + (pc < 50 ? tag('', pc + '%') : tag('ok', pc + '%'));
      mBody = '<div class="meter"><div class="b"><i class="' + (pc < 50 ? 'low' : (pc < 80 ? 'mid' : '')) + '" style="width:' + pc + '%"></i></div><span>' + pc + '%</span></div>' +
        '<div class="small">נרשמו <b>' + r.menor.r + '</b> מתוך <b>' + r.menor.t + '</b> מורים · השלימו את כל הפרטים: <b>' + r.menor.d + '</b>' +
        ' · <a href="' + MENOR_LINK + '" target="_blank" rel="noopener">מי לא נרשם (במנור)</a></div>';
    }
    P.menor = sec('menor', I.chart, 'מנור · רישום המורים', mSum, mBody);

    /* השתלמויות: מוסדית + רישום להשתלמויות המקוונות */
    var hBody = '', hSum = [];
    if (ST.bs !== 'ok') { hBody += pending('bs'); }
    else if (!r.bs) { hSum.push(tag('', 'מוסדית לא הוגשה')); hBody += '<div class="miss">' + tag('', 'השתלמות מוסדית לא הוגשה') + '</div>'; }
    else {
      var bst = r.bs.status, bcls = bst.indexOf('מאושר') > -1 ? 'ok' : (bst.indexOf('ממתין') > -1 ? 'warn' : '');
      hSum.push(tag(bcls, 'מוסדית: ' + bst.split(' — ')[0]));
      hBody += '<div class="person"><div class="tx"><div class="r">השתלמות מוסדית</div><div class="nm">' + esc(r.bs.name) + '</div>' +
        '<div class="x">' + tag(bcls, bst) + (r.bs.ts ? ' · הוגשה ' + esc(r.bs.ts.split(' ')[0]) : '') + '</div></div></div>';
    }
    if (ST.rg !== 'ok') { hBody += pending('rg'); }
    else {
      var tot = rgTotal(r);
      hSum.push(tot ? tot + ' נרשמו' : tag('', 'אין נרשמים'));
      hBody += '<h4 class="subh" style="margin-top:12px">רישום להשתלמויות המקוונות</h4>' + (tot ? '<ul class="megs">' + WS.map(function (w) {
        var n = Number(r.rg && r.rg[w[0]]) || 0;
        return '<li>' + esc(w[1]) + '<small>' + (n ? n + ' נרשמו' : 'אף אחד לא נרשם') + '</small></li>';
      }).join('') + '</ul>' : '<div class="empty">אף אחד מבית הספר עוד לא נרשם להשתלמויות.</div>');
      hBody += '<div class="small"><a href="' + BS_LINK + '" target="_blank" rel="noopener">מעקב ההשתלמות המוסדית</a> · ' +
        '<a href="' + RG_LINK + '" target="_blank" rel="noopener">מעקב הרישום להשתלמויות</a></div>';
      hBody += '<div data-tovi-insight="hisht:' + esc(s.semel) + '"></div>';   /* תובי: איזו השתלמות תקדם את בית הספר (tovi.js) */
    }
    P.hisht = sec('hisht', I.book, 'השתלמויות', hSum.join(' · ') || 'טוען…', hBody);

    /* בנות שירות */
    var sh = r.sherut || [];
    P.sherut = sec('sherut', I.users, 'בנות שירות',
      ST.sherut === 'ok' ? (sh.length ? (sh.length === 1 ? 'בת שירות אחת' : sh.length + ' בנות שירות') : 'אין') : (ST.sherut === 'load' ? 'טוען…' : 'לא נטען'),
      ST.sherut !== 'ok' ? pending('sherut') : (sh.length ? sh.map(function (row) {
        var q = sherutPerson(row);
        return personHtml('בת שירות' + (q.detail ? ' · ' + q.detail : ''), q.name, q.phone, q.email, esc(q.note));
      }).join('') : '<div class="empty">אין בנות שירות משובצות בבית הספר הזה.</div>'));

    /* הבית של המפקח: ביקורים ודוחות, משימות, מסמכים */
    var mf = MEF[String(s.semel)] || { st: 'load' };
    var vBody = '', vSum = '', tBody = '', tSum = '';
    if (mf.st !== 'ok') {
      var msg = mf.st === 'load' ? 'טוען…' : (mf.st === 'noaccess'
        ? 'החשבון הזה לא רשום כ"מטה" בבית של המפקח. מיטל מוסיפה אותו בלשונית "מפקחים".'
        : 'המקור לא נטען כרגע. רענון הדף ינסה שוב.');
      vBody = tBody = '<div class="empty">' + msg + '</div>';
      vSum = tSum = mf.st === 'load' ? 'טוען…' : 'לא נטען';
    } else {
      var d = mf.d, vis = d.visits || [], tasks = d.tasks || [], docs = (d.docs || []).filter(function (z) { return !z.superseded; });
      var waiting = vis.filter(function (v) { return v.status !== 'open' && !v.hasReport; }).length;
      vSum = vis.length ? (vis.length === 1 ? 'ביקור אחד' : vis.length + ' ביקורים') + (waiting ? ' · ' + tag('warn', waiting === 1 ? 'דוח אחד ממתין' : waiting + ' דוחות ממתינים') : '') : 'אין ביקורים';
      vBody = vis.length ? '<ul class="list">' + vis.map(function (v) {
        var st = v.status === 'open' ? tag('', 'ביקור פתוח') : (v.hasReport ? tag('ok', 'דוח מאושר') : tag('warn', 'דוח ממתין'));
        var href = v.hasReport && v.reportId ? '../mefakeach/report.html?id=' + encodeURIComponent(v.reportId) : '../mefakeach/visit.html?id=' + encodeURIComponent(v.id);
        return '<li><a class="li" href="' + href + '" target="_blank" rel="noopener"><b>' + fmtDate(v.date) + '</b>' +
          (v.purpose ? ' · ' + esc(v.purpose) : '') + '<span>' + st + '</span></a></li>';
      }).join('') + '</ul>' : '<div class="empty">המפקח.ת עוד לא תיעד.ה ביקור בבית הספר הזה.</div>';
      vBody += '<div class="small">' + docs.length + ' מסמכים בתיק · <a href="../mefakeach/schools.html" data-mefpick="' + esc(s.semel) + '" target="_blank" rel="noopener">לתיק בבית של המפקח</a></div>';
      var open = tasks.filter(function (t) { return t.status !== 'done'; });
      var late = open.filter(function (t) { return t.late; }).length;
      tSum = open.length ? (open.length === 1 ? 'משימה פתוחה אחת' : open.length + ' משימות פתוחות') + (late ? ' · ' + tag('', late === 1 ? 'אחת באיחור' : late + ' באיחור') : '') : 'אין משימות פתוחות';
      tBody = open.length ? '<ul class="list">' + open.map(function (t) {
        return '<li><span class="li"><b>' + esc(t.title) + '</b>' + (t.owner_role ? ' · ' + esc(t.owner_role) : '') +
          '<span>' + (t.due ? tag(t.late ? '' : 'warn', 'עד ' + fmtDate(t.due)) : '') + '</span></span></li>';
      }).join('') + '</ul>' : '<div class="empty">אין משימות פתוחות לבית הספר הזה.</div>';
      tBody += '<div class="calsync">' + calSyncHtml() + '</div>';
    }
    P.visits = sec('visits', I.doc, 'ביקורי פיקוח ודוחות', vSum, vBody);
    P.tasks = sec('tasks', I.check, 'משימות', tSum, tBody);

    /* לשוניות (מיטל, 7.10.26: "הדף ארוך מדי") — הכותרת תמיד למעלה, מתחתיה תפריט משנה */
    var K = pikuahSecs(r);
    var ppl = cSum, lrn = [mSum, hSum.join(' · ')].filter(Boolean).join(' · ');
    var SL = salTab(r);
    var VD = vaadTab(r);
    var AK = aklimTab(r);
    var fl = flags(r);
    var T = {
      ov: (fl.length ? '<div class="card"><p class="eyebrow">' + I.chart + 'דורש תשומת לב</p><div class="gc">' +
            fl.map(function (z) {
              return z.k === 'aklim' ? '<button type="button" class="chip k-aklim" data-tab="akl">' + esc(z.t) + '</button>'
                : '<span class="chip k-' + z.k + '">' + esc(z.t) + '</span>';
            }).join('') + '</div></div>' : '') +
          '<div class="card"><ul class="tabsum">' +
          [['ppl', I.users, ppl], ['map', I.chart, K.sumMap], ['vaad', I.doc, VD.sum], ['akl', I.chart, AK.sum], ['vis', I.doc, [ckSum(r), K.sumVis, K.sumTich, vSum].filter(Boolean).join(' · ')], ['sal', I.doc, SL.sum], ['lrn', I.book, lrn]]
            .map(function (z) {
              var lbl = TABS.filter(function (t) { return t[0] === z[0]; })[0][1];
              return '<li><button type="button" data-tab="' + z[0] + '"><span class="st">' + z[1] + esc(lbl) + '</span><span class="sum">' + (z[2] || '') + '</span><span class="go">←</span></button></li>';
            }).join('') + '</ul></div>' + noarSec(r) + rasmiSec(r) + schoolForms(s),
      ppl: P.contacts + P.roles + P.sherut,
      map: K.yaad + (K.ishit || '') + K.mipui,
      vaad: VD.body,
      akl: AK.body,
      vis: (K.tich || '') + ckSec(r) + repSec(r) + '<div data-tovi-insight="visits:' + esc(s.semel) + '"></div>' + K.bik + P.visits + P.tasks,   /* תובי: תובנות מהביקורים (tovi.js) */
      sal: SL.body + (r.sal ? '<div data-tovi-insight="sal:' + esc(s.semel) + '"></div>' : ''),   /* תובי: הסל מול הצרכים (tovi.js) */
      lrn: P.megamot + P.hisht + P.menor
    };
    h += '<nav class="tabs" id="schTabs" role="tablist" aria-label="חלקי העמוד">' + TABS.map(function (t) {
      return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (STAB === t[0]) + '">' + esc(t[1]) + '</button>';
    }).join('') + '</nav><div class="tabp" role="tabpanel">' + (T[STAB] || T.ov) + '</div>';
    setMainKeepCk(h);
    /* בנייד הלשוניות גוללות לרוחב — הלשונית הנבחרת נכנסת למסך (רק בתוך הפס, בלי לגלול את הדף) */
    var nav = $('schTabs'), sel = nav && nav.querySelector('[aria-selected="true"]');
    if (sel) {
      var a = nav.getBoundingClientRect(), b = sel.getBoundingClientRect();
      if (b.right > a.right) nav.scrollLeft += b.right - a.right + 8;
      else if (b.left < a.left) nav.scrollLeft -= a.left - b.left + 8;
    }
  }

  /* ===== מנוער ומהתכנון (מיטל, 7.12.26) =====
     מספרים בלבד, מהשער (pikuah-data → noar), מסונן לבתי הספר של המחובר.ת. התכנון = מצב בלבד, לא חוסר (אין עדיין מועד) */
  var HE_YEAR = { '5782': 'תשפ״ב', '5783': 'תשפ״ג', '5784': 'תשפ״ד', '5785': 'תשפ״ה', '5786': 'תשפ״ו', '5787': 'תשפ״ז', '5788': 'תשפ״ח' };
  var TCN_STAGE = { draft: 'בהכנה אצל המנהל.ת', sup: 'ממתין למפקח.ת הפדגוגי.ת', mateh: 'ממתין לאישור מטה', budget: 'ממתין לאישור תקציבים',
                    sapiens: 'ממתין להזנה לספיאנס', done: 'הוזן לספיאנס' };
  var VA_ST = { none: 'טרם נפתחה', prep: 'בהכנה', closed: 'התקיימה' };
  function pctOf(v) { return typeof v === 'number' ? Math.round(100 * v) + '%' : '—'; }
  function isoDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? (+m[3]) + '.' + (+m[2]) + '.' + m[1] : ''; }
  function noarSec(r) {
    if (ST.noar === 'load') return sec('noar', I.chart, 'מנוער ומהתכנון', 'טוען…', '<div class="empty">טוען…</div>');
    if (ST.noar !== 'ok' || !r.noar) return sec('noar', I.chart, 'מנוער ומהתכנון', 'לא נטען', '<div class="empty">הנתונים מנוער לא נטענו כרגע. רענון הדף ינסה שוב.</div>');
    var z = r.noar, sum = [], h = '', semel = String(r.s.semel);
    function row(t, v, sub) { return '<li>' + esc(t) + '<small>' + v + (sub ? ' · ' + esc(sub) : '') + '</small></li>'; }

    /* תלמידים לאורך השנים + נובמבר תשפ"ז ממעגל */
    var ys = Object.keys(z.talmidim || {}).sort(), va = z.sys.vaada && z.sys.vaada.d;
    var tl = ys.map(function (y) { return row(HE_YEAR[y] || y, '<b>' + z.talmidim[y] + '</b> תלמידים'); });
    if (va && typeof va.studentsNov === 'number') tl.push(row('תשפ״ז · נובמבר', '<b>' + va.studentsNov + '</b> תלמידים', va.studentsSrc === 'plan' ? 'לפי התכנון, טרם אושר בטופס' : 'כפי שבית הספר דיווח במעגל'));
    h += '<h4 class="subh">תלמידים לאורך השנים</h4>' + (tl.length ? '<ul class="megs">' + tl.join('') + '</ul>' : '<div class="empty">אין נתוני תלמידים.</div>');
    if (va && typeof va.studentsNov === 'number') sum.push(va.studentsNov + ' תלמידים');
    else if (ys.length) sum.push(z.talmidim[ys[ys.length - 1]] + ' תלמידים');

    /* התמדה ויציבות */
    var ht = z.hatmada || {}, ps = Object.keys(ht.persist || {}).sort().reverse(), sm = ht.summary;
    var hl = ps.map(function (y) { var p = ht.persist[y]; return row('מחזור ' + (p.cohort || HE_YEAR[y] || y), '<b>' + pctOf(p.rate) + '</b>', 'התחילו ' + p.starters + ', סיימו ' + p.finishers); });
    if (sm) {
      if (typeof sm.ratio === 'number') hl.push(row('יחס התמדה', '<b>' + pctOf(sm.ratio) + '</b>'));
      if (typeof sm.growth === 'number') hl.push(row('יחס צמיחה / יציבות', '<b dir="ltr">' + pctOf(sm.growth) + '</b>'));
      if (typeof sm.avg3 === 'number') hl.push(row('ממוצע 3 השנים הקודמות', '<b>' + sm.avg3 + '</b> תלמידים'));
    }
    h += '<h4 class="subh" style="margin-top:12px">התמדה ויציבות</h4>' + (hl.length ? '<ul class="megs">' + hl.join('') + '</ul>' : '<div class="empty">אין נתוני התמדה לבית הספר הזה.</div>');
    if (ps.length) sum.push('התמדה ' + pctOf(ht.persist[ps[0]].rate));

    /* חניכות */
    h += '<h4 class="subh" style="margin-top:12px">חניכות</h4>';
    if (NO_CHANICHUT[semel]) h += '<div class="empty">בית הספר לא בחניכות.</div>';
    else if (!z.sys.chanichut) h += '<div class="empty">אין עדיין נתון מהחניכות.</div>';
    else {
      var c = z.sys.chanichut.d, mo = c.months || {}, ms = Object.keys(mo).sort();
      var lastDone = ms.filter(function (m) { return mo[m] && (mo[m].state === 'done' || mo[m].state === 'partial'); }).pop();
      var lm = lastDone ? mo[lastDone] : null;
      var cl = [];
      if (typeof c.learners === 'number') cl.push(row('לומדים', '<b>' + c.learners + '</b>'));
      if (lm) cl.push(row('מועסקים', '<b>' + ((lm.out || 0) + (lm['in'] || 0)) + '</b>', 'מחוץ לבית הספר ' + (lm.out || 0) + ', בבית הספר ' + (lm['in'] || 0)));
      if (lm && typeof lm.attT === 'number' && lm.attT > 0) cl.push(row('נוכחות', '<b>' + Math.round(100 * (lm.attP || 0) / lm.attT) + '%</b>'));
      if (typeof c.hrsN === 'number' && c.hrsN > 0) cl.push(row('עומדים ביעד השעות', '<b>' + (c.hrsOk || 0) + '</b> מתוך ' + c.hrsN, 'מצטבר מספטמבר'));
      var silent = ms.filter(function (m) { return mo[m] && mo[m].state === 'silent'; });
      h += cl.length ? '<ul class="megs">' + cl.join('') + '</ul>' : '<div class="empty">אין עדיין נתון מהחניכות.</div>';
      if (silent.length) h += '<div class="small">חודשים שטרם דווחו: ' + esc(silent.map(function (m) { return m.slice(5) + '.' + m.slice(2, 4); }).join(', ')) + '</div>';
      if (typeof c.learners === 'number') sum.push(c.learners + ' בחניכות');
    }

    /* מעגל — ועדה מלווה */
    h += '<h4 class="subh" style="margin-top:12px">ועדה מלווה (מעגל)</h4>';
    if (!va) h += '<div class="empty">אין עדיין נתון ממעגל.</div>';
    else {
      var vl = [];
      [['a', 'ועדה א׳'], ['b', 'ועדה ב׳']].forEach(function (k) {
        var v = va[k[0]];
        if (!v) return;
        vl.push(row(k[1], (v.date ? '<b>' + isoDate(v.date) + '</b> · ' : '') + esc(VA_ST[v.status] || '—'),
          typeof v.total === 'number' && v.total ? 'הושלמו ' + (v.done || 0) + ' מתוך ' + v.total + ' תחומים' : ''));
      });
      h += vl.length ? '<ul class="megs">' + vl.join('') + '</ul>' : '<div class="empty">אין מועד ועדה.</div>';
      if (va.a && va.a.date) sum.push('ועדה ' + isoDate(va.a.date));
    }

    /* תכנון תשפ"ח — מצב בלבד */
    h += '<h4 class="subh" style="margin-top:12px">תכנון תשפ״ח</h4>';
    var pl = z.plan;
    if (ST.tcn !== 'ok') h += '<div class="empty">הנתון ממערכת התכנון לא נטען.</div>';
    else if (!pl) { h += '<div class="empty">טרם התחיל.</div>'; sum.push('תכנון: טרם התחיל'); }
    else {
      var tl2 = [row('שלב', '<b>' + esc(TCN_STAGE[pl.stage] || pl.stage) + '</b>')];
      if (typeof pl.total === 'number') tl2.push(row('תלמידים מתוכננים', '<b>' + pl.total + '</b>'));
      if (typeof pl.approvedN === 'number') tl2.push(row('תלמידים מאושרים', '<b>' + pl.approvedN + '</b>'));
      h += '<ul class="megs">' + tl2.join('') + '</ul>';
      sum.push('תכנון: ' + (TCN_STAGE[pl.stage] || pl.stage));
    }
    h += '<div class="small" style="margin-top:10px">המקור: נוער · יחידת הנוער ומערכת התכנון. מתעדכן לבד.</div>';
    return sec('noar', I.chart, 'מנוער ומהתכנון', esc(sum.join(' · ')) || 'אין נתונים', h);
  }

  /* ===== חניכות וגמר לאורך השנים · נתוני המשרד (מיטל, 11.12.26) =====
     מהשער (pikuah-data → noar → rasmi) = לשונית "נתוני המשרד" בנוער. מספרים בלבד.
     pct ו-p60 כבר באחוזים שלמים (לא pctOf). פירוט המגמות מאחורי בחירת שנה — בלי גלילה ארוכה.
     אותו קוד בצוהר (pedagogia-mh/tzohar/app.js) — לשנות בשניהם */
  var RSM_CH_Y = ['5783', '5784', '5785', '5786'], RSM_GM_Y = ['5782', '5783', '5784', '5785', '5786'];
  var RSM_Y = {}, RSM_OPEN = false;   /* השנה שנבחרה בפירוט המגמות (לכל בית ספר) והאם הפירוט פתוח — נשמרים בין רינדורים */
  function rsmTd(v, suf) { return typeof v === 'number' ? '<td>' + v + (suf || '') + '</td>' : '<td class="na">—</td>'; }
  function rsmTable(head, rows) {
    return '<div class="rsm-tw"><table class="rsm"><thead><tr>' + head.map(function (x) { return '<th scope="col">' + x + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function rasmiHtml(z, semel) {
    z = z || {};
    var ch = z.chanichut || {}, zk = z.zakaut || {}, gr = z.grades || {}, sum = [], h = '';
    h += '<h4 class="subh">חניכות · ממוצע חודשי</h4>';
    if (NO_CHANICHUT[semel]) { h += '<div class="empty">בית הספר לא בחניכות.</div>'; sum.push('לא בחניכות'); }
    else if (!RSM_CH_Y.some(function (y) { return ch[y]; })) h += '<div class="empty">אין נתוני חניכות מהמשרד.</div>';
    else {
      h += rsmTable(['שנה', 'לומדים', 'מועסקים', '% מועסקים', 'בתוך ביה״ס', 'מחוץ לביה״ס'], RSM_CH_Y.map(function (y) {
        var c = ch[y] || {};
        return '<tr><th scope="row">' + HE_YEAR[y] + '</th>' + rsmTd(c.learners) + rsmTd(c.emp) + rsmTd(c.pct, '%') + rsmTd(c['in']) + rsmTd(c.out) + '</tr>';
      }));
      var my = RSM_CH_Y.filter(function (y) { return ch[y] && ch[y].megamot && ch[y].megamot.length; });
      if (my.length) {
        var sel = my.indexOf(RSM_Y[semel]) > -1 ? RSM_Y[semel] : my[my.length - 1];
        h += '<details class="rsm-meg"' + (RSM_OPEN ? ' open' : '') + '><summary>פירוט לפי מגמה</summary>' +
          '<div class="rsm-ys" role="group" aria-label="שנה">' + my.map(function (y) {
            return '<button type="button" data-rsmy="' + y + '" data-rsms="' + esc(semel) + '" aria-pressed="' + (y === sel) + '">' + HE_YEAR[y] + '</button>';
          }).join('') + '</div>' + my.map(function (y) {
            return '<div data-rsmp="' + y + '"' + (y === sel ? '' : ' hidden') + '>' + rsmTable(['מגמה', 'לומדים', 'מועסקים', '% מועסקים'], ch[y].megamot.map(function (m) {
              return '<tr><th scope="row" class="mg">' + esc(m[0]) + '</th>' + rsmTd(m[2]) + rsmTd(m[3]) + rsmTd(m[4], '%') + '</tr>';
            })) + '</div>';
          }).join('') + '</details>';
      }
      var lc = RSM_CH_Y.filter(function (y) { return ch[y] && typeof ch[y].pct === 'number'; }).pop();
      if (lc) sum.push('חניכות ' + HE_YEAR[lc] + ': ' + ch[lc].pct + '% מועסקים');
    }
    h += '<h4 class="subh" style="margin-top:14px">גמר · זכאות וציונים</h4>';
    if (!RSM_GM_Y.some(function (y) { return zk[y] || gr[y]; })) h += '<div class="empty">אין נתוני גמר מהמשרד.</div>';
    else {
      h += rsmTable(['שנה', 'לומדים', 'נבחנים', 'זכאים', '% זכאות', 'ממוצע ציונים', 'ציון <bdi dir="ltr">60+</bdi>'], RSM_GM_Y.map(function (y) {
        var a = zk[y] || {}, g = gr[y] || {};
        return '<tr><th scope="row">' + HE_YEAR[y] + '</th>' + rsmTd(a.lomdim) + rsmTd(a.nivchanim) + rsmTd(a.zakaim) + rsmTd(a.pct, '%') + rsmTd(g.avg) + rsmTd(g.p60, '%') + '</tr>';
      }));
      var lz = RSM_GM_Y.filter(function (y) { return zk[y] && typeof zk[y].pct === 'number'; }).pop();
      if (lz) sum.push('זכאות ' + HE_YEAR[lz] + ': ' + zk[lz].pct + '%');
    }
    h += '<div class="small" style="margin-top:10px">המקור: נתוני המשרד · חניכות — ממוצע חודשי אוקטובר–יוני · גמר — זכאות במבחני הגמר וממוצע הציונים.</div>';
    return { sum: sum.join(' · '), h: h };
  }
  function rsmPick(b) {
    var y = b.getAttribute('data-rsmy'), box = b.closest('.rsm-meg');
    RSM_Y[b.getAttribute('data-rsms')] = y;
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-rsmy]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-rsmp]'), function (p) { p.hidden = p.getAttribute('data-rsmp') !== y; });
  }
  function rasmiSec(r) {
    var T = 'חניכות וגמר לאורך השנים · נתוני המשרד';
    if (ST.rasmi === 'old') return '';
    if (ST.noar === 'load') return sec('rasmi', I.chart, T, 'טוען…', '<div class="empty">טוען…</div>');
    if (ST.rasmi !== 'ok' || !r.noar) return sec('rasmi', I.chart, T, 'לא נטען', '<div class="empty">נתוני המשרד לא נטענו כרגע. רענון הדף ינסה שוב.</div>');
    var x = rasmiHtml(r.noar.rasmi, String(r.s.semel));
    return sec('rasmi', I.chart, T, esc(x.sum) || 'אין נתונים', x.h);
  }

  /* ===== צ׳ק ליסט ביקור (מיטל, 8.10.26) =====
     "צ׳ק ליסט מומלץ למפקח בביקור בית ספר מקצועי" (מחלקת חניכות ונוער) — 30 סעיפים, מילה במילה.
     המפקח.ת מסמנ.ת תוך כדי הביקור; נשמר אוטומטית בשער (checkSave → לשונית "צ׳ק ליסט").
     שורה = בית ספר + תאריך + המפקח.ת. מפתח סעיף = אות התחום + מספר — לא לשנות סדר/אותיות, השמירות נשענות עליהם.
     הסעיפים כאן הם המקור היחיד; גם תובי קורא אותם משורות הגיליון לפי אותם מפתחות (CK_ITEMS בשרת של תובי). */
  var CK = [
    ['h', 'חניכות', [
      'יש תמונת מצב עדכנית: כמה תלמידים משובצים, באיזה מקצועות, ובאיזה מודל חניכות',
      'יש רצף פדגוגי ברור בין כיתה–סדנה–חניכות, ומה לומדים בכל מרחב שמקדם את אותו יעד',
      'יש תהליך סינון ובחירת מקום חניכות ומנטור, כולל התאמה לתלמיד ולצרכיו',
      'מתקיימות שגרות ליווי: ביקורי רכז חניכות, שיחות משוב עם תלמיד ומנטור, ורפלקציה על התקדמות',
      'יש טיפול באי התאמות: נשירה מחניכות, החלפת מקום, קשיים מול המעסיק, ותכנית תיקון קצרה',
      'יש מדדים ברורים לחניכות מיטיבה: נוכחות, תפקוד, מיומנויות, אחריות ויוזמה']],
    ['n', 'נוכחות תלמידים', [
      'בדיקת נתוני נוכחות חודשית ושבועית, כולל איתור דפוסים חוזרים והצלבת מידע בין מחנכים ורכזים',
      'יש מנגנון התערבות מהיר להיעדרויות: קשר הורים, שיחה אישית, תיווך רגשי, ותכנית חזרה מדורגת',
      'יש הבחנה בין היעדרות "טכנית" לבין סימני מצוקה, והתאמת מענה בהתאם',
      'יש שגרות שמחזקות שייכות ומשמעות שמקטינות היעדרויות לאורך זמן']],
    ['f', 'התקדמות בפעילויות נוספות', [
      'הפעילויות הנוספות מחוברות לסיפור הבית ספרי ולדמות הבוגר, ולא "עוד משהו בצד"',
      'יש מיפוי השתתפות: מי בפנים, מי בחוץ, ומה נעשה כדי להרחיב נגישות ורלוונטיות לכל תלמיד',
      'יש תוצרים נראים: פרויקטים, תערוכות, יוזמות קהילתיות, האקתונים, תחרויות, ימי שיא',
      'יש קשר לפיתוח מיומנויות המאה ה-21: עבודת צוות, תקשורת, פתרון בעיות, יצירתיות והתמדה']],
    ['s', 'השתלמות מוסדית', [
      'קיימת תכנית השתלמות שנתית עם מטרות, נושאים, לוחות זמנים ותיעוד מפגשים',
      'ההשתלמות מחוברת לעקרונות החינוך היוצר ולפדגוגיה דואלית הלכה למעשה, ולא רק "העשרה"',
      'יש השתתפות עקבית של צוותי ליבה ומקצוע, כולל מנגנון השלמות למי שנעדר',
      'יש מעבר מהדרכה ליישום: מה כל מורה מנסה השבוע בכיתה, ומה בודקים בביקור הבא']],
    ['c', 'מצב הצוות', [
      'תמונת כוח אדם: איושים, יציבות, קליטת מורים חדשים, וחוסרים שמסכנים רצף הוראה',
      'איכות עבודה צוותית: שגרות ישיבות, שיח מקצועי, שיתוף פעולה בין ליבה–מקצוע–טיפולי',
      'אקלים צוות: עומסים, שחיקה, קונפליקטים, ופעולות חיזוק מיידיות ומערכתיות',
      'תפקוד בעלי תפקידים מרכזיים: רכז פדגוגי, רכז חניכות, רכז חינוך חברתי, מחנכים, יועצת']],
    ['d', 'פדגוגיה דואלית בכיתה', [
      'בשיעורים רואים רלוונטיות לעולם החיים והעבודה ולא רק העברת חומר',
      'יש למידה מבוססת עשייה ופרויקטים, והערכה שמודדת גם תהליך ולא רק מבחן']],
    ['a', 'אדם ויחסים במרכז', [
      'יש מרחבים/שגרות שמחזקים קשר, אמון ושייכות בין מורים לתלמידים',
      'יש זיהוי מוקדם של תלמידים בקצה ותכנית ליווי מותאמת אישית']],
    ['m', 'עבודה מבוססת נתונים ושיפור מתמיד', [
      'לצוות יש "תמונת מצב" קצרה: נוכחות, חניכות, הישגים, אקלים, והתערבויות שבוצעו',
      'בסוף ביקור נקבעים 2–3 צעדי פעולה מדידים עד הביקור הבא, עם אחראי ותאריך']],
    ['p', 'שותפויות עם מעסיקים וקהילה', [
      'יש קשר פעיל עם מעסיקים: תיאום ציפיות, משוב, ושימור מקומות חניכות איכותיים',
      'יש מהלכים שמקדמים אופקים: חשיפה למסלולי המשך, תעודה בעלת ערך, וחיבור להזדמנויות']]
  ];
  var CK_N = CK.reduce(function (a, g) { return a + g[2].length; }, 0);
  var CK_ST = { y: ['קיים', 'ok'], p: ['חלקי', 'warn'], n: ['לא קיים', 'bad'] };
  /* נוכחים בביקור (מיטל, 8.10.26) — בעלי התפקידים מנספח א בהנחיות התפקיד + שדה חופשי. נשמר כטקסט אחד מופרד בפסיקים */
  var CK_ROLES = ['מנהל.ת', 'רכז.ת פדגוגי.ת', 'רכז.ת חניכות', 'רכז.ת חברתי.ת', 'מת״לית', 'יועצת'];
  /* צ׳ק ליסט לפי בעל.ת תפקיד (מיטל + יששכר, 14.10.26: "כשיששכר יושב עם רכז חברתי הוא יפתח את הצ׳ק ליסט שלו").
     אותם 30 סעיפים, כל סעיף אצל בעל.ת התפקיד שאחראי.ת עליו. רק תצוגה — הסימונים נשמרים בביקור אחד לכל תאריך.
     מת״לית — בינתיים בלי צ׳ק ליסט משלה (מיטל) */
  var CK_OWN = [
    ['מנהל.ת', ['c1', 'c2', 'c3', 'c4', 'm1', 'm2', 'p2']],
    ['רכז.ת פדגוגי.ת', ['s1', 's2', 's3', 's4', 'd1', 'd2']],
    ['רכז.ת חניכות', ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p1']],
    ['רכז.ת חברתי.ת', ['f1', 'f2', 'f3', 'f4', 'a1']],
    ['יועצת', ['n1', 'n2', 'n3', 'n4', 'a2']]
  ];
  var CKR = '';   /* התפקיד שהצ׳ק ליסט שלו פתוח; '' = הכול */
  try { CKR = String(localStorage.getItem('revital.ckr') || ''); } catch (e) {}
  function ckRoleIds(role) { var x = CK_OWN.filter(function (o) { return o[0] === role; })[0]; return x ? x[1] : null; }
  function ckProg(d) {
    var ids = ckRoleIds(CKR);
    if (!ids) return 'נבדקו ' + ckCount(d.marks) + ' מתוך ' + CK_N;
    return 'נבדקו ' + ids.filter(function (k) { return d.marks[k] && d.marks[k].s; }).length + ' מתוך ' + ids.length + ' · ' + CKR;
  }
  function ckPres(str) {
    var parts = String(str || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return { roles: CK_ROLES.filter(function (x) { return parts.indexOf(x) > -1; }),
             other: parts.filter(function (x) { return CK_ROLES.indexOf(x) < 0; }).join(', ') };
  }
  function ckPresSet(d, roles, other) {
    d.present = CK_ROLES.filter(function (x) { return roles.indexOf(x) > -1; }).concat(other ? [other] : []).join(', ');
  }
  var CKD = {};          /* סמל → טיוטת הביקור שבעריכה {date, marks, steps, open} */
  var CK_T = {};         /* סמל → טיימר שמירה */
  var CK_BUSY = {};      /* סמל → שמירה בדרך / עוד שמירה ממתינה */
  function ckParse(row) {
    function js(v, dflt) { try { var o = JSON.parse(String(v || '')); return o && typeof o === 'object' ? o : dflt; } catch (e) { return dflt; } }
    return { date: String(row['תאריך ביקור'] || '').slice(0, 10), name: String(row['מפקח.ת'] || ''), email: String(row['מייל'] || '').trim().toLowerCase(),
             upd: String(row['עודכן'] || ''), marks: js(row['סימונים'], {}), steps: js(row['צעדי פעולה'], []), present: String(row['נוכחים'] || '').trim() };
  }
  function ckMe() { return String((ME && ME.email) || '').trim().toLowerCase(); }
  function ckToday() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ckRowOf(r, date) { return (r.ck || []).filter(function (x) { return x.date === date && x.email === ckMe(); })[0]; }
  function ckLoad(r, date) {
    var row = ckRowOf(r, date);
    CKD[r.s.semel] = { date: date, marks: row ? JSON.parse(JSON.stringify(row.marks)) : {}, steps: row ? row.steps.slice() : [], present: row ? row.present : '', open: {} };
    return CKD[r.s.semel];
  }
  function ckDraft(r) { return CKD[r.s.semel] || ckLoad(r, ckToday()); }
  function ckCount(marks) { return Object.keys(marks).filter(function (k) { return marks[k] && marks[k].s; }).length; }
  function ckItemText(id) {
    var g = CK.filter(function (x) { return x[0] === id.charAt(0); })[0];
    return g ? g[2][+id.slice(1) - 1] || '' : '';
  }
  function ckStepsHtml(st) {
    st = (st || []).filter(function (x) { return x.t; });
    return st.length ? '<ol class="cksteps">' + st.map(function (x) {
      return '<li>' + esc(x.t) + (x.who || x.due ? '<small>' + [x.who ? 'אחראי: ' + esc(x.who) : '', x.due ? 'עד ' + fmtDate(x.due) : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</li>';
    }).join('') + '</ol>' : '';
  }
  /* ביקור שנשמר — לקריאה: רק מה שלא סומן "קיים", עם ההערות, וצעדי הפעולה */
  function ckPastHtml(x) {
    var gaps = [];
    CK.forEach(function (g) {
      g[2].forEach(function (t, i) {
        var m = x.marks[g[0] + (i + 1)];
        if (m && (m.s === 'p' || m.s === 'n' || m.n)) gaps.push('<li>' + (m.s ? tag(CK_ST[m.s][1], CK_ST[m.s][0]) + ' ' : '') + esc(t) +
          (m.n ? '<small>' + esc(m.n) + '</small>' : '') + '</li>');
      });
    });
    return (x.present ? '<p class="small"><b>נוכחים:</b> ' + esc(x.present) + '</p>' : '') + (gaps.length ? '<ul class="ckpast">' + gaps.join('') + '</ul>' : '<div class="empty">כל מה שנבדק סומן "קיים".</div>') +
      (x.steps && x.steps.length ? '<h4 class="subh">צעדי פעולה עד הביקור הבא</h4>' + ckStepsHtml(x.steps) : '');
  }
  function ckSum(r) {
    if (ST.ck !== 'ok') return ST.ck === 'load' ? 'טוען…' : 'לא נטען';
    var x = (r.ck || [])[0];
    return x ? 'צ׳ק ליסט אחרון ' + fmtDate(x.date) + ' · נבדקו ' + ckCount(x.marks) + ' מתוך ' + CK_N : 'צ׳ק ליסט עוד לא מולא';
  }
  function ckSec(r) { return sec('ck', I.check, 'צ׳ק ליסט ביקור', ckSum(r), ckBody(r)); }
  function ckBody(r) {
    if (ST.ck !== 'ok') return pending('ck');
    var d = ckDraft(r), sm = esc(r.s.semel), own = ckRoleIds(CKR);
    if (!own) CKR = '';
    var b = '<p class="small ckintro">לפי "צ׳ק ליסט מומלץ למפקח בביקור בית ספר מקצועי". מסמנים תוך כדי הביקור, והכול נשמר לבד. לחיצה חוזרת על סימון מבטלת אותו.</p>' +
      '<div class="ckbar"><label>תאריך הביקור<input type="date" id="ckDate" data-cksemel="' + sm + '" value="' + esc(d.date) + '" max="' + ckToday() + '"></label>' +
      '<span class="ckprog" id="ckCount">' + esc(ckProg(d)) + '</span><span class="small" id="ckSaved" aria-live="polite">' +
      (ckRowOf(r, d.date) ? 'שמור' : '') + '</span></div>' +
      '<div class="ckpres ckown"><span class="ckpl">עם מי יושבים? פותחים את הצ׳ק ליסט של בעל.ת התפקיד</span><div class="ckb" role="group" aria-label="הצ׳ק ליסט של">' +
      CK_OWN.concat([['', null]]).map(function (o) {
        var ids = o[1], done = ids ? ids.filter(function (k) { return d.marks[k] && d.marks[k].s; }).length : 0;
        return '<button type="button" class="ckv ck-r" data-ckrt="' + esc(o[0]) + '" data-cksemel="' + sm + '" aria-pressed="' + (CKR === o[0]) + '">' +
          (o[0] ? esc(o[0]) + ' <small>' + done + '/' + ids.length + '</small>' : 'הכול') + '</button>';
      }).join('') + '</div></div>';
    var pr = ckPres(d.present);
    b += '<div class="ckpres"><span class="ckpl">נוכחים בביקור</span><div class="ckb">' + CK_ROLES.map(function (x) {
      return '<button type="button" class="ckv ck-r" data-ckrole="' + esc(x) + '" data-cksemel="' + sm + '" aria-pressed="' + (pr.roles.indexOf(x) > -1) + '">' + esc(x) + '</button>';
    }).join('') + '</div><input type="text" class="cknote" maxlength="300" placeholder="עוד נוכחים (שמות או תפקידים)" data-ckf="pres" data-ckpres="1" data-cksemel="' + sm + '" value="' + esc(pr.other) + '"></div>';
    CK.forEach(function (g) {
      var items = g[2].map(function (t, i) { return [t, g[0] + (i + 1)]; }).filter(function (x) { return !own || own.indexOf(x[1]) > -1; });
      if (!items.length) return;
      if (g[0] === 'd' && !own) b += '<p class="eyebrow ckmore">עוד בדיקות מומלצות לפי עקרונות החינוך היוצר</p>';
      b += '<h4 class="subh">' + esc(g[1]) + '</h4><ul class="ckl">' + items.map(function (x) {
        var t = x[0], id = x[1], m = d.marks[id] || {}, showNote = m.n || d.open[id];
        return '<li data-ckli="' + id + '"><div class="ckq">' + esc(t) + '</div><div class="ckb" role="group" aria-label="סימון">' +
          ['y', 'p', 'n'].map(function (v) {
            return '<button type="button" class="ckv ck-' + v + '" data-ck="' + id + '" data-v="' + v + '" data-cksemel="' + sm + '" aria-pressed="' + (m.s === v) + '">' + CK_ST[v][0] + '</button>';
          }).join('') +
          '<button type="button" class="ckv cknb" data-cknote="' + id + '" data-cksemel="' + sm + '"' + (showNote ? ' hidden' : '') + '>הערה</button></div>' +
          '<input type="text" class="cknote" maxlength="500" placeholder="הערה קצרה" data-ckf="n' + id + '" data-ckn="' + id + '" data-cksemel="' + sm + '" value="' + esc(m.n || '') + '"' + (showNote ? '' : ' hidden') + '></li>';
      }).join('') + '</ul>';
    });
    var st = d.steps.slice();
    while (st.length < 3) st.push({ t: '', who: '', due: '' });
    b += '<h4 class="subh">צעדי פעולה עד הביקור הבא</h4><p class="small">2–3 צעדים מדידים, עם אחראי ותאריך.</p><ol class="ckstep">' + st.slice(0, 3).map(function (x, i) {
      return '<li><input type="text" maxlength="300" placeholder="מה עושים" data-ckf="t' + i + '" data-ckstep="' + i + '" data-ckk="t" data-cksemel="' + sm + '" value="' + esc(x.t) + '">' +
        '<input type="text" maxlength="80" placeholder="אחראי.ת" data-ckf="w' + i + '" data-ckstep="' + i + '" data-ckk="who" data-cksemel="' + sm + '" value="' + esc(x.who) + '">' +
        '<input type="date" aria-label="עד תאריך" data-ckf="d' + i + '" data-ckstep="' + i + '" data-ckk="due" data-cksemel="' + sm + '" value="' + esc(x.due) + '"></li>';
    }).join('') + '</ol>';
    b += '<div class="acts"><button type="button" class="btn primary sm" data-ckrep="' + sm + '"' + (CKREP[r.s.semel] ? ' disabled' : '') + '>' + I.doc +
      (CKREP[r.s.semel] ? 'תובי כותב את הדוח… (עד דקה)' : 'דוח ביקור מהצ׳ק ליסט') + '</button>' +
      '<button type="button" class="btn sm" data-ckcopy="' + sm + '">' + I.doc + 'העתקה</button>' +
      '<button type="button" class="btn sm" data-ckprint="' + sm + '">' + I.doc + 'הדפסה</button></div>' +
      '<p class="small">"דוח ביקור מהצ׳ק ליסט" — תובי כותב מהסימונים, מההערות ומצעדי הפעולה (של כל בעלי התפקידים באותו ביקור) דוח ביקור מסודר. אם הביקור הוקלט באותו תאריך, גם ההקלטה נכנסת.</p>';
    /* ביקורים קודמים — כל השורות של בית הספר חוץ מזו שבעריכה, החדש ראשון */
    var past = (r.ck || []).filter(function (x) { return !(x.date === d.date && x.email === ckMe()); });
    if (past.length) {
      b += '<h4 class="subh">ביקורים קודמים</h4>' + past.map(function (x) {
        var nn = Object.keys(x.marks).filter(function (k) { return x.marks[k].s === 'n'; }).length;
        return '<details class="ckold"><summary><b>' + fmtDate(x.date) + '</b> · ' + esc(x.name) + ' · נבדקו ' + ckCount(x.marks) + ' מתוך ' + CK_N +
          (nn ? ' · ' + tag('bad', nn === 1 ? 'סעיף אחד לא קיים' : nn + ' לא קיימים') : '') + '</summary><div class="ckob">' + ckPastHtml(x) +
          (x.email === ckMe() ? '<button type="button" class="btn sm" data-ckedit="' + esc(x.date) + '" data-cksemel="' + sm + '">עריכה</button>' : '') + '</div></details>';
      }).join('');
    }
    return b;
  }
  /* צ׳ק ליסט בדשבורד (מיטל, 8.10.26: "למעלה במקום בולט" + בחירת בית ספר לפי המפקח).
     אדמין: מפקח.ת ואז בית ספר · מפקח.ת (וגם ?as=): רק בתי הספר שלו/ה. הבחירה נשמרת בדפדפן */
  var DCK = { sup: '', semel: '' };
  try { var dck0 = JSON.parse(localStorage.getItem('revital.dck') || 'null'); if (dck0 && typeof dck0 === 'object') DCK = { sup: String(dck0.sup || ''), semel: String(dck0.semel || '') }; } catch (e) {}
  function dckKeep() { try { localStorage.setItem('revital.dck', JSON.stringify(DCK)); } catch (e) {} }
  function dashCk() {
    var admin = adminView(), sups = admin ? supNames() : [];
    if (!admin || sups.indexOf(DCK.sup) < 0) DCK.sup = '';
    var list = SCHOOLS.filter(function (s) { return !DCK.sup || supsOf(s).indexOf(DCK.sup) > -1; })
      .slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
    if (DCK.semel && !list.some(function (s) { return String(s.semel) === DCK.semel; })) DCK.semel = '';
    var r = DCK.semel ? BYSEMEL[DCK.semel] : null;
    /* מקופל כברירת מחדל (מיטל, 8.10.26: "שלא ימלא את כל העמוד"). פתוח/סגור נזכר ב-OPENSEC */
    var h = '<div class="meta">בוחרים בית ספר ומסמנים תוך כדי הביקור. הכול נשמר לבד.</div><div class="dckpick">' +
      (admin ? '<label>מפקח.ת<select id="dckSup"><option value="">כל המפקחים</option>' + sups.map(function (n) {
        return '<option value="' + esc(n) + '"' + (n === DCK.sup ? ' selected' : '') + '>' + esc(n) + '</option>';
      }).join('') + '</select></label>' : '') +
      '<label>בית ספר<select id="dckSchool"><option value="">בחירת בית ספר…</option>' + list.map(function (s) {
        return '<option value="' + esc(s.semel) + '"' + (String(s.semel) === DCK.semel ? ' selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('') + '</select></label>' +
      (r ? '<button type="button" class="btn sm" data-go="s:' + esc(DCK.semel) + '&t=vis">לעמוד בית הספר ←</button>' : '') + '</div>';
    h += r ? '<div class="dckbody">' + ckBody(r) + '</div>' : '';
    return sec('dashck', I.check, 'צ׳ק ליסט ביקור', r ? esc(r.s.name) + ' · ' + ckSum(r) : 'בוחרים בית ספר ומסמנים תוך כדי הביקור', h)
      .replace('<details class="card sec"', '<details id="dashCk" class="card sec dck"');
  }
  /* שמירה: מחכים שנייה וחצי אחרי השינוי האחרון; שמירה אחת בכל רגע לכל בית ספר */
  function ckLater(semel) {
    clearTimeout(CK_T[semel]);
    ckSaved(semel, 'שומר…');
    CK_T[semel] = setTimeout(function () { ckSave(semel); }, 1500);
  }
  function ckSaved(semel, t) { var el = $('ckSaved'); if (el && $('ckDate') && $('ckDate').getAttribute('data-cksemel') === semel) el.textContent = t; }
  function ckSave(semel) {
    clearTimeout(CK_T[semel]); CK_T[semel] = null;
    if (CK_BUSY[semel]) { CK_BUSY[semel] = 'again'; return Promise.resolve(); }
    var r = BYSEMEL[semel], d = CKD[semel];
    if (!r || !d) return Promise.resolve();
    CK_BUSY[semel] = true;
    var steps = d.steps.filter(function (x) { return x && (x.t || x.who || x.due); });
    var body = { action: 'checkSave', token: token(), semel: String(semel), school: r.s.name, date: d.date, marks: d.marks, steps: steps, present: d.present || '' };
    return fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, 45000, 2).then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error || 'err');
      r.ck = (r.ck || []).filter(function (x) { return !(x.date === body.date && x.email === ckMe()); });
      if (res.row) { r.ck.push(ckParse(res.row)); r.ck.sort(function (a, b) { return b.date.localeCompare(a.date); }); }
      var now = new Date();
      ckSaved(semel, res.deleted ? '' : 'נשמר ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2));
    }).catch(function (err) {
      var m = String(err && err.message);
      ckSaved(semel, 'לא נשמר');
      toast(m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש' : m === 'notyours' ? 'בית הספר לא משויך לחשבון הזה' : 'השמירה לא הצליחה. ננסה שוב בשינוי הבא.');
    }).then(function () {
      var again = CK_BUSY[semel] === 'again';
      CK_BUSY[semel] = false;
      if (again) return ckSave(semel);
    });
  }
  function ckMark(btn) {
    var semel = btn.getAttribute('data-cksemel'), id = btn.getAttribute('data-ck'), v = btn.getAttribute('data-v');
    var d = CKD[semel]; if (!d) return;
    var m = d.marks[id] || {};
    m.s = m.s === v ? '' : v;
    if (m.s || m.n) d.marks[id] = m; else delete d.marks[id];
    var li = btn.closest('[data-ckli]');
    Array.prototype.forEach.call(li.querySelectorAll('[data-v]'), function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-v') === m.s); });
    var c = $('ckCount'); if (c) c.textContent = ckProg(d);
    var rt = document.querySelector('[data-ckrt="' + CKR + '"] small'), ids = ckRoleIds(CKR);
    if (rt && ids) rt.textContent = ids.filter(function (k) { return d.marks[k] && d.marks[k].s; }).length + '/' + ids.length;
    ckLater(semel);
  }
  function ckRole(btn) {
    var semel = btn.getAttribute('data-cksemel'), d = CKD[semel]; if (!d) return;
    var role = btn.getAttribute('data-ckrole'), pr = ckPres(d.present), i = pr.roles.indexOf(role);
    if (i > -1) pr.roles.splice(i, 1); else pr.roles.push(role);
    ckPresSet(d, pr.roles, pr.other);
    btn.setAttribute('aria-pressed', i < 0);
    ckLater(semel);
  }
  /* פתיחת הצ׳ק ליסט של בעל.ת תפקיד — ובעל.ת התפקיד נכנס.ת לנוכחים בביקור */
  function ckRt(btn) {
    var semel = btn.getAttribute('data-cksemel'), d = CKD[semel], role = btn.getAttribute('data-ckrt');
    CKR = role;
    try { localStorage.setItem('revital.ckr', CKR); } catch (e) {}
    if (d && role) {
      var pr = ckPres(d.present);
      if (pr.roles.indexOf(role) < 0) { pr.roles.push(role); ckPresSet(d, pr.roles, pr.other); ckLater(semel); }
    }
    render();
  }
  /* ----- דוח ביקור מהצ׳ק ליסט (14.10.26): הסימונים, ההערות והצעדים → תובי → אותו מסמך מסודר של "דוח ביקור בהקלטה".
     הקלטה של אותו תאריך (אם יש) נכנסת יחד. הדוח נכנס לטיוטת הדוח של בית הספר, ומשם שמירה / הדפסה / מונדיי כרגיל ----- */
  var CKREP = {};
  function ckRepText(d) {
    var out = ['סיכום צ׳ק ליסט הביקור (סימוני המפקח.ת: קיים / חלקי / לא קיים, והערות)'];
    if (d.present) out.push('נוכחים: ' + d.present);
    CK.forEach(function (g) {
      var L = [];
      g[2].forEach(function (t, i) {
        var m = d.marks[g[0] + (i + 1)];
        if (m && (m.s || m.n)) L.push('• [' + (m.s ? CK_ST[m.s][0] : 'הערה') + '] ' + t + (m.n ? ' — ' + m.n : ''));
      });
      if (L.length) out.push('', g[1] + ':', L.join('\n'));
    });
    var st = (d.steps || []).filter(function (x) { return x && x.t; });
    if (st.length) out.push('', 'צעדי פעולה שנקבעו:', st.map(function (x) { return '- ' + x.t + (x.who ? ' (אחראי: ' + x.who + ')' : '') + (x.due ? ' עד ' + x.due : ''); }).join('\n'));
    return out.join('\n');
  }
  function ckRep(semel) {
    var r = BYSEMEL[semel], d = CKD[semel], x = repGet(semel);
    if (!r || !d || CKREP[semel]) return;
    if (!Object.keys(d.marks).length && !(d.steps || []).some(function (s) { return s && s.t; })) { toast('עוד לא סומן כלום בצ׳ק ליסט של הביקור הזה'); return; }
    if (!window.TOVI_POST) { toast('תובי לא נטען בדף. רענון הדף ינסה שוב.'); return; }
    if (x.r && !confirm('כבר יש טיוטת דוח ביקור לבית הספר הזה. להחליף אותה בדוח מהצ׳ק ליסט של ' + fmtDate(d.date) + '?')) return;
    var text = ckRepText(d), rec = String(x.text || '').trim();
    if (rec && (x.date || ckToday()) === d.date) text += '\n\nמה שהמפקח.ת הקליט.ה אחרי הביקור:\n' + rec;
    CKREP[semel] = true; render();
    var p = CK_T[semel] ? ckSave(semel) : Promise.resolve();
    p.then(function () {
      return window.TOVI_POST({ action: 'report', semel: String(semel), date: d.date, sup: SUPNAME || (ME && ME.name) || '', text: text.slice(0, 12000) });
    }).then(function (res) {
      if (res && res.ok && res.limited) throw new Error(res.message);
      if (!res || !res.ok || !res.report) throw new Error(REP_ERR[res && res.error] || 'תובי לא הצליח לכתוב את הדוח. אפשר לנסות שוב.');
      x.r = res.report; x.r.principal = repPrincipal(r); x.ck = {}; x.saved = ''; x.st = ''; x.date = d.date; x.fromCk = true;
      repKeep(semel);
      CKREP[semel] = false;
      toast('דוח הביקור מוכן');
      OPENSEC.rep = true;
      if (CUR === 's:' + semel) { render(); var el = document.querySelector('details[data-k="rep"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      else { DRP = String(semel); try { localStorage.setItem('revital.drp', DRP); } catch (e) {} go('V'); }
    }).catch(function (err) {
      CKREP[semel] = false;
      var m = String(err && err.message || '');
      toast(/fetch|network|json/i.test(m) || !m ? 'אין חיבור לתובי כרגע. אפשר לנסות שוב.' : m);
      render();
    });
  }
  function ckInput(el) {
    var semel = el.getAttribute('data-cksemel'), d = CKD[semel]; if (!d) return;
    if (el.hasAttribute('data-ckpres')) {
      ckPresSet(d, ckPres(d.present).roles, el.value.trim());
    } else if (el.hasAttribute('data-ckn')) {
      var id = el.getAttribute('data-ckn'), m = d.marks[id] || {};
      m.n = el.value.trim();
      if (m.s || m.n) d.marks[id] = m; else delete d.marks[id];
    } else {
      var i = +el.getAttribute('data-ckstep');
      while (d.steps.length <= i) d.steps.push({ t: '', who: '', due: '' });
      d.steps[i][el.getAttribute('data-ckk')] = el.value.trim();
    }
    ckLater(semel);
  }
  /* מעבר לביקור אחר (תאריך אחר / "עריכה") — קודם שומרים את מה שבדרך */
  function ckSwitch(semel, date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    var r = BYSEMEL[semel]; if (!r) return;
    var p = CK_T[semel] ? ckSave(semel) : Promise.resolve();
    p.then(function () { ckLoad(r, date); render(); });
  }
  function ckText(semel) {
    var r = BYSEMEL[semel], d = CKD[semel], out = ['צ׳ק ליסט ביקור · ' + r.s.name + ' · ' + fmtDate(d.date)].concat(d.present ? ['נוכחים: ' + d.present] : []).concat(['']);
    CK.forEach(function (g) {
      out.push(g[1] + ':');
      g[2].forEach(function (t, i) {
        var m = d.marks[g[0] + (i + 1)] || {};
        out.push('• ' + (m.s ? '[' + CK_ST[m.s][0] + '] ' : '[לא נבדק] ') + t + (m.n ? ' — ' + m.n : ''));
      });
      out.push('');
    });
    var st = d.steps.filter(function (x) { return x.t; });
    if (st.length) {
      out.push('צעדי פעולה עד הביקור הבא:');
      st.forEach(function (x, i) { out.push((i + 1) + '. ' + x.t + (x.who ? ' · אחראי: ' + x.who : '') + (x.due ? ' · עד ' + fmtDate(x.due) : '')); });
    }
    return out.join('\n');
  }
  function ckPrint(semel) {
    var r = BYSEMEL[semel], d = CKD[semel];
    var h = '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>צ׳ק ליסט ביקור · ' + esc(r.s.name) + '</title><style>' +
      'body{font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#231a2b;margin:24px;direction:rtl;text-align:right}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:14px 0 4px}' +
      'table{width:100%;border-collapse:collapse}td{border:1px solid #d9d2e4;padding:4px 6px;vertical-align:top}td.s{width:72px;font-weight:700;white-space:nowrap}' +
      '.n{color:#6c6478;font-size:12px}</style></head><body><h1>צ׳ק ליסט ביקור · ' + esc(r.s.name) + '</h1><div class="n">' + fmtDate(d.date) + ' · ' + esc(SUPNAME || (ME && ME.name) || '') + '</div>' + (d.present ? '<div class="n">נוכחים: ' + esc(d.present) + '</div>' : '');
    CK.forEach(function (g) {
      h += '<h2>' + esc(g[1]) + '</h2><table>' + g[2].map(function (t, i) {
        var m = d.marks[g[0] + (i + 1)] || {};
        return '<tr><td class="s">' + (m.s ? CK_ST[m.s][0] : '☐') + '</td><td>' + esc(t) + (m.n ? '<div class="n">' + esc(m.n) + '</div>' : '') + '</td></tr>';
      }).join('') + '</table>';
    });
    h += '<h2>צעדי פעולה עד הביקור הבא</h2>' + (ckStepsHtml(d.steps) || '<div class="n">—</div>') + '</body></html>';
    var w = window.open('', '_blank');
    if (!w) { toast('הדפדפן חסם חלון חדש'); return; }
    w.document.open(); w.document.write(h); w.document.close();
    setTimeout(function () { w.focus(); w.print(); }, 300);
  }

  /* ===== דוח ביקור בהקלטה (מיטל, 8.10.26) =====
     המפקח.ת מקליט.ה בדף מה היה בביקור (MediaRecorder) → transcribe בשרת של תובי (OpenAI) → הטקסט נכנס לתיבה →
     report בשרת של תובי מסדר לשדות של "תשפ"ו - טופס פיקוח פדגוגי" במונדיי. אפשר גם להקליד. עורכים, ואז:
     שמירה בתובה (bikurSave בשער → לשונית "ביקורים", ליד ביקורי המונדיי) · הורדת Excel למונדיי · ורשות: העברה לצ׳ק ליסט.
     נפרד מהצ׳ק ליסט (מיטל: "צריך להפריד... כרגע זה לא ברור"): מקטע וכרטיס משלו בדשבורד, ותאריך משלו.
     ההכתבה במקלדת לא עבדה (מיטל) — לכן הקלטה. הטיוטה (טקסט ודוח, לא השמע) נשמרת בדפדפן עד השמירה. */
  var REP_PRESENT = ['מנהל/ת בית הספר', 'רכז/ת פדגוגי/ת', 'רכז/ת חניכות', 'מת"לית', 'צוות הנהלה', 'אחר'];
  var REP_GOALS = ['ביקור שוטף', 'ועדה מלווה', 'סיור / אירוע / פרויקט', 'חניכות', 'ועדת התמדה / ועדת משמעת', 'נוכחות תלמידים', 'אחר'];
  var REP_TOPICS = ['הכרות וזהות מוסדית', 'מצבת תלמידים וגיוס תלמידים', 'נוכחות וביקור סדיר של תלמידים הורים', 'תוכניות עבודה', 'חניכות', 'פיתוח צוות', 'תצפיות בשיעורים', 'אחר'];
  /* נוכחים במונדיי → כפתורי הנוכחים בצ׳ק ליסט */
  var REP_ROLE_CK = { 'מנהל/ת בית הספר': 'מנהל.ת', 'רכז/ת פדגוגי/ת': 'רכז.ת פדגוגי.ת', 'רכז/ת חניכות': 'רכז.ת חניכות', 'מת"לית': 'מת״לית' };
  var REP_ERR = { short: 'ההכתבה קצרה מדי. כדאי לספר עוד קצת על הביקור.', noschool: 'אין לתובי נתונים על בית הספר הזה.',
    badsession: 'החיבור פג. צריך להיכנס מחדש', nodata: 'נתוני הפיקוח לא נטענו כרגע. אפשר לנסות שוב בעוד רגע.',
    'no-stt-key': 'התמלול עוד לא מחובר. מיטל משלימה את ההגדרה.', sttfail: 'התמלול לא הצליח. ההקלטה עדיין כאן, אפשר לשלוח שוב.',
    toolong: 'ההקלטה ארוכה מדי לשליחה אחת.', sttlimit: 'הגעת לתקרת דקות ההקלטה להיום.', badaudio: 'סוג ההקלטה לא נתמך בדפדפן הזה.', noaudio: 'ההקלטה ריקה.' };
  var I_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  var REP = {};   /* סמל → { date, text, st, msg, r, ck: {id: false = לא להוסיף}, saved } */
  function repKey(semel) { return 'revital.rep.' + semel; }
  function repGet(semel) {
    if (REP[semel]) return REP[semel];
    var x = null;
    try { x = JSON.parse(localStorage.getItem(repKey(semel)) || 'null'); } catch (e) {}
    REP[semel] = x && typeof x === 'object' ? { date: x.date || '', text: String(x.text || ''), r: x.r || null, saved: x.saved || '', fromCk: !!x.fromCk, ck: {}, st: '' } : { date: '', text: '', r: null, saved: '', ck: {}, st: '' };
    return REP[semel];
  }
  function repKeep(semel) {
    var x = REP[semel]; if (!x) return;
    try {
      if (!x.text && !x.r && !x.date) localStorage.removeItem(repKey(semel));
      else localStorage.setItem(repKey(semel), JSON.stringify({ date: x.date, text: x.text, r: x.r, saved: x.saved, fromCk: !!x.fromCk }));
    } catch (e) {}
  }
  /* לדוח תאריך משלו (ברירת מחדל: היום) — לא תלוי בצ׳ק ליסט */
  function repDate(r) { return repGet(r.s.semel).date || ckToday(); }
  function repPrincipal(r) {
    var b = (r.bik || []).filter(function (v) { return String(v['מנהל.ת'] || '').trim(); })[0];
    return b ? String(b['מנהל.ת']).trim() : principalOf(r).name || '';
  }
  function repChips(semel, f, list, sel) {
    return '<div class="ckb">' + list.map(function (x) {
      return '<button type="button" class="ckv ck-r" data-repchip="' + f + '" data-v="' + esc(x) + '" data-repsemel="' + semel + '" aria-pressed="' + (sel.indexOf(x) > -1) + '">' + esc(x) + '</button>';
    }).join('') + '</div>';
  }
  function repBody(r) {
    var sm = esc(r.s.semel), x = repGet(r.s.semel), date = repDate(r);
    var b = '<div class="ckbar"><label>תאריך הביקור<input type="date" data-repdate="' + sm + '" value="' + esc(date) + '" max="' + ckToday() + '"></label></div>' +
      recHtml(sm, x) +
      '<details class="reptype"' + (x.text ? ' open' : '') + '><summary>' + (x.text ? 'הטקסט של הביקור (אפשר לתקן)' : 'או להקליד במקום להקליט') + '</summary>' +
      '<textarea class="reptext" rows="7" maxlength="12000" data-ckf="rep-text" data-reptext="' + sm + '" placeholder="למשל: נפגשתי עם המנהלת ורכזת החניכות. דיברנו על השיבוץ בחניכות…">' + esc(x.text) + '</textarea>' +
      '<div class="acts"><button type="button" class="btn sm" data-repgo="' + sm + '"' + (x.st === 'busy' ? ' disabled' : '') + '>' + I.doc +
      (x.r ? 'תובי: לסדר מחדש מהטקסט' : 'תובי: הפוך לדוח ביקור') + '</button></div></details>' +
      '<div class="acts">' + (x.st === 'busy' ? '<span class="small" aria-live="polite">תובי כותב את הדוח… (עד דקה)</span>' : '') +
      (x.st === 'err' ? '<span class="small repbad" aria-live="polite">' + esc(x.msg) + '</span>' : '') + '</div>';
    if (!x.r) return b;
    var R = x.r;
    /* 14.10.26 (מיטל: "שהדוח ביקור יהיה כמו של הגמיני") — הדוח מוצג כמסמך מסודר (prot.css), עורכים ישירות בתוכו.
       שדות הבחירה של המונדיי — מקופלים מתחת, רק בשביל ה-Excel והשמירה */
    b += '<div class="repout">' +
      ((R.unclear || []).length ? '<div class="repwarn"><b>כדאי להשלים:</b><ul>' + R.unclear.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<p class="small">אפשר לתקן כל שורה ישירות בדוח. לחיצה על תגית המצב מחליפה אותה.</p>' +
      repDoc(r, true) +
      '<div class="acts"><button type="button" class="btn primary sm" data-repsave="' + sm + '"' + (x.st === 'saving' ? ' disabled' : '') + '>' + I.check + (x.st === 'saving' ? 'שומר…' : 'שמירה בתובה') + '</button>' +
      '<button type="button" class="btn sm" data-repprint="' + sm + '">' + I.doc + 'הדפסה / PDF</button>' +
      '<button type="button" class="btn sm" data-repxl="' + sm + '">' + I.doc + 'הורדה למונדיי (Excel)</button>' +
      '<button type="button" class="btn sm" data-repcopy="' + sm + '">' + I.doc + 'העתקה</button>' +
      (x.saved ? '<span class="small">נשמר בתובה ' + esc(x.saved) + ' · מופיע ב"ביקורי פיקוח"</span>' : '') + '</div>' +
      '<details class="reptype"><summary>שדות הטופס במונדיי (נוכחים, מטרות, נושאים)</summary>' +
      '<label class="repl">שם מנהל.ת בית הספר<input type="text" maxlength="120" data-ckf="rep-pr" data-repf="principal" data-repsemel="' + sm + '" value="' + esc(R.principal || '') + '"></label>' +
      '<span class="ckpl">נוכחים בביקור</span>' + repChips(sm, 'present', REP_PRESENT, R.present || []) +
      '<input type="text" class="cknote repother" maxlength="300" placeholder="נוכחים נוספים (שמות או תפקידים)" data-ckf="rep-po" data-repf="presentOther" data-repsemel="' + sm + '" value="' + esc(R.presentOther || '') + '">' +
      '<span class="ckpl">מטרות הביקור</span>' + repChips(sm, 'goals', REP_GOALS, R.goals || []) +
      '<span class="ckpl">נושאים שעלו בביקור</span>' + repChips(sm, 'topics', REP_TOPICS, R.topics || []) + '</details>';
    var cks = (R.checklist || []).filter(function (c) { return ckItemText(c.id); });
    var steps = (R.steps || []).filter(function (s) { return s && s.t; });
    if (x.fromCk) b += '<p class="small">הדוח נכתב מהצ׳ק ליסט של ' + esc(fmtDate(date)) + '.</p>';
    else if (cks.length || steps.length) {
      b += '<details class="reptype repckbox"><summary>רשות: להעביר לצ׳ק ליסט של אותו ביקור (' + (cks.length + (steps.length ? 1 : 0)) + ')</summary>' +
        '<p class="small">תובי זיהה בהקלטה סעיפים מהצ׳ק ליסט. מסמנים מה להעביר; סימון שכבר קיים בצ׳ק ליסט של ' + esc(fmtDate(date)) + ' יוחלף.</p><ul class="repck">' +
        cks.map(function (c) {
          return '<li><label><input type="checkbox" data-repck="' + esc(c.id) + '" data-repsemel="' + sm + '"' + (x.ck[c.id] === false ? '' : ' checked') + '> ' +
            tag(CK_ST[c.s][1], CK_ST[c.s][0]) + ' ' + esc(ckItemText(c.id)) + (c.n ? '<small>' + esc(c.n) + '</small>' : '') + '</label></li>';
        }).join('') + '</ul>' +
        (steps.length ? '<p class="small"><b>צעדי פעולה</b> (נכנסים רק אם בצ׳ק ליסט עוד אין' + (steps.length > 3 ? '; בצ׳ק ליסט יש מקום ל-3 הראשונים' : '') + '):</p>' + ckStepsHtml(steps.slice(0, 3)) : '') +
        '<div class="acts"><button type="button" class="btn sm" data-repckapply="' + sm + '">' + I.check + 'העברה לצ׳ק ליסט</button></div></details>';
    }
    return b + '</div>';
  }
  function repSec(r) {
    var x = repGet(r.s.semel);
    return sec('rep', I_MIC, 'דוח ביקור בהקלטה', REC.semel === String(r.s.semel) && REC.st === 'rec' ? tag('bad', 'מקליט') : x.saved ? 'נשמר ' + esc(x.saved) : x.r ? tag('warn', 'טיוטה, עוד לא נשמרה') : 'מקליטים, ותובי כותב דוח ביקור מסודר', repBody(r));
  }
  /* ----- הדוח כמסמך (prot.css). ed = עריכה בדף; בלי ed — להדפסה ----- */
  var REP_ST = { ok: 'מתנהל באופן תקין', part: 'חלקי / דורש הסדרה', bad: 'חסר / דורש טיפול מיידי', info: 'לידיעה' };
  var REP_ST_NEXT = { ok: 'part', part: 'bad', bad: 'info', info: 'ok' };
  function repPresent(R) {
    return (R.present || []).filter(function (p) { return p !== 'אחר'; }).concat(String(R.presentOther || '').trim() ? [String(R.presentOther).trim()] : []).join(', ');
  }
  function repDoc(r, ed) {
    var x = repGet(r.s.semel), R = x.r || {}, sm = esc(r.s.semel), sup = SUPNAME || (ME && ME.name) || '';
    function E(path, val, tg, ph, at) {
      return '<' + tg + (at ? ' ' + at : '') + (ed ? ' contenteditable="true" data-rp="' + path + '" data-repsemel="' + sm + '"' + (ph ? ' data-ph="' + esc(ph) + '"' : '') : '') + '>' + esc(val || '') + '</' + tg + '>';
    }
    var areas = (R.areas || []).filter(function (a) { return a; }), steps = (R.steps || []).filter(function (s) { return s && (s.t || ed); });
    var h = '<article class="pd" id="repDoc-' + sm + '"><div class="pd-top"><div><h1>פרוטוקול ביקור פיקוח</h1>' +
      '<p class="pd-sub">' + esc((R.goals || []).filter(function (g) { return g !== 'אחר'; }).join(' · ') || 'ביקור פיקוח פדגוגי') + '</p></div><span class="pd-badge">דוח ביקור</span></div>' +
      '<div class="pd-meta"><div><small>מוסד חינוכי</small><b>' + esc(r.s.name) + '</b></div><div><small>תאריך הביקור</small><b>' + esc(fmtDate(repDate(r))) + '</b></div>' +
      '<div><small>מפקח.ת מלווה</small><b>' + esc(sup) + '</b></div><div><small>נוכחים בפגישה</small><b id="repPres-' + sm + '">' + esc(repPresent(R) || '—') + '</b></div></div>';
    var n = 0;
    if (R.purpose || ed) h += '<h2 class="pd-h"><span class="n">' + (++n) + '</span>מטרת הביקור ותחומי המיקוד</h2>' + E('purpose', R.purpose, 'p', 'מטרת הביקור') ;
    if (areas.length) {
      h += '<h2 class="pd-h"><span class="n">' + (++n) + '</span>תמונת מצב וממצאים</h2>' + areas.map(function (a, i) {
        var st = REP_ST[a.st] ? a.st : 'info', lb = a.label || REP_ST[st];
        return '<section class="pd-card"><div class="pd-ch">' + E('areas.' + i + '.h', a.h, 'h3', 'שם התחום') +
          (ed ? '<button type="button" class="pd-pill ' + st + '" data-rpst="' + i + '" data-repsemel="' + sm + '" title="לחיצה מחליפה את המצב">' + esc(lb) + '</button>' : '<span class="pd-pill ' + st + '">' + esc(lb) + '</span>') +
          '</div><ul>' + (a.points || []).map(function (p, k) {
            return '<li>' + E('areas.' + i + '.points.' + k + '.b', p.b, 'b') + (ed || p.b ? ': ' : '') + E('areas.' + i + '.points.' + k + '.t', p.t, 'span') + '</li>';
          }).join('') + '</ul></section>';
      }).join('');
    } else if (R.summary) {
      /* טיוטה ישנה (לפני 14.10.26): סיכום בטקסט אחד */
      h += '<h2 class="pd-h"><span class="n">' + (++n) + '</span>סיכום הביקור</h2><div class="pd-card">' +
        (ed ? '<div contenteditable="true" data-rp="summary" data-repsemel="' + sm + '" style="white-space:pre-wrap">' + esc(R.summary) + '</div>' : '<div style="white-space:pre-wrap">' + esc(R.summary) + '</div>') + '</div>' +
        (R.followup ? '<h2 class="pd-h"><span class="n">' + (++n) + '</span>פעולות נדרשות ונושאים למעקב</h2><div class="pd-card" style="white-space:pre-wrap">' + esc(R.followup) + '</div>' : '');
    }
    if (steps.length) {
      var due = steps.some(function (s) { return s.due; });
      h += '<h2 class="pd-h"><span class="n">' + (++n) + '</span>צעדי פעולה מחייבים עד לביקור הבא</h2><div class="pd-tw"><table class="pd-tbl"><thead><tr><th>#</th><th>תחום היעד</th><th>פירוט המשימה והמדד להצלחה</th><th>גורם אחראי</th>' +
        (due ? '<th>עד מתי</th>' : '') + '</tr></thead><tbody>' + steps.map(function (s, i) {
          return '<tr><td class="c-n">' + (i + 1) + '</td>' + E('steps.' + i + '.area', s.area, 'td', '', 'class="c-a" data-l="תחום"') +
            E('steps.' + i + '.t', s.t, 'td', '', 'data-l="משימה"') + E('steps.' + i + '.who', s.who, 'td', '', 'class="c-w" data-l="אחראי"') +
            (due ? '<td class="c-d' + (s.due ? '' : ' none') + '" data-l="עד">' + esc(s.due ? fmtDate(s.due) : '—') + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    return h + '<div class="pd-sign"><div><b>' + esc(sup) + '</b><small>מפקח.ת מלווה</small></div><div><b>הנהלת בית הספר</b><small>' + esc(r.s.name) + '</small></div></div></article>';
  }
  function repDocInput(el) {
    var semel = el.getAttribute('data-repsemel'), x = repGet(semel); if (!x.r) return;
    var p = el.getAttribute('data-rp').split('.'), o = x.r;
    for (var i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) return; o = o[p[i]]; }
    o[p[p.length - 1]] = p[0] === 'summary' ? el.innerText.trim() : el.textContent.replace(/\s+/g, ' ').trim();
    repKeep(semel);
  }
  function repStCycle(btn) {
    var semel = btn.getAttribute('data-repsemel'), x = repGet(semel), a = x.r && (x.r.areas || [])[+btn.getAttribute('data-rpst')]; if (!a) return;
    a.st = REP_ST_NEXT[a.st] || 'ok'; a.label = REP_ST[a.st];
    btn.className = 'pd-pill ' + a.st; btn.textContent = a.label;
    repKeep(semel);
  }
  /* prot.css כטקסט — מוטבע בחלון ההדפסה (קישור לקובץ מחלון ריק לא תמיד נטען) */
  function protCss() {
    var out = '';
    [].forEach.call(document.styleSheets, function (s) {
      if (!/prot\.css/.test(s.href || '')) return;
      try { [].forEach.call(s.cssRules, function (r) { out += r.cssText + '\n'; }); } catch (e) {}
    });
    return out;
  }
  /* הדפסה / PDF — אותו מסמך בחלון נקי, עם prot.css ועם הצבעים של תובה */
  function repPrint(semel) {
    var r = BYSEMEL[semel]; if (!r || !repGet(semel).r) return;
    var cs = getComputedStyle(document.documentElement), vars = ['--navy', '--line', '--muted', '--paper', '--ink', '--ok', '--ok-soft', '--bad', '--bad-soft', '--warn', '--warn-soft'].map(function (v) {
      return v + ':' + cs.getPropertyValue(v).trim();
    }).filter(function (s) { return !/:$/.test(s); }).join(';');
    var w = window.open('', '_blank');
    if (!w) { toast('הדפדפן חסם חלון חדש'); return; }
    w.document.open();
    w.document.write('<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc('פרוטוקול ביקור - ' + r.s.name + ' - ' + fmtDate(repDate(r))) + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700&family=Rubik:wght@600;700&display=swap" rel="stylesheet">' +
      '<style>' + protCss() + '</style>' +
      '<style>:root{' + vars + '}body{margin:0;background:#fff;font-family:Assistant,Arial,sans-serif}.wrapp{max-width:860px;margin:24px auto;padding:0 16px}@page{margin:14mm}</style></head><body><div class="wrapp">' +
      repDoc(r, false) + '</div><script>window.onload=function(){setTimeout(function(){window.focus();window.print()},250)}<\/script></body></html>');
    w.document.close();
  }
  function repInput(el) {
    var semel = el.getAttribute('data-reptext') || el.getAttribute('data-repsemel'), x = repGet(semel);
    if (el.hasAttribute('data-reptext')) x.text = el.value;
    else if (x.r) x.r[el.getAttribute('data-repf')] = el.value;
    repKeep(semel);
    if (x.r && el.getAttribute('data-repf') === 'presentOther') repPresSync(semel);
  }
  /* הנוכחים בראש המסמך מתעדכנים בלי לבנות את הדף מחדש */
  function repPresSync(semel) {
    var x = repGet(semel), el = $('repPres-' + semel);
    if (el && x.r) el.textContent = repPresent(x.r) || '—';
  }
  function repChip(btn) {
    var semel = btn.getAttribute('data-repsemel'), x = repGet(semel); if (!x.r) return;
    var f = btn.getAttribute('data-repchip'), v = btn.getAttribute('data-v'), a = (x.r[f] = x.r[f] || []), i = a.indexOf(v);
    if (i > -1) a.splice(i, 1); else a.push(v);
    btn.setAttribute('aria-pressed', i < 0);
    repKeep(semel);
    if (f === 'present') repPresSync(semel);
  }
  function repGo(semel) {
    var r = BYSEMEL[semel], x = repGet(semel);
    if (!r || x.st === 'busy') return;
    if (String(x.text).trim().length < 30) { x.st = 'err'; x.msg = REP_ERR.short; return render(); }
    if (!window.TOVI_POST) { x.st = 'err'; x.msg = 'תובי לא נטען בדף. רענון הדף ינסה שוב.'; return render(); }
    if (x.r && !confirm('הדוח שבעריכה יוחלף בדוח חדש מהטקסט של הביקור. להמשיך?')) return;
    x.st = 'busy'; x.msg = ''; render();
    window.TOVI_POST({ action: 'report', semel: String(semel), date: repDate(r), sup: SUPNAME || (ME && ME.name) || '', text: x.text }).then(function (d) {
      if (d && d.ok && d.limited) throw new Error(d.message);
      if (!d || !d.ok || !d.report) throw new Error(REP_ERR[d && d.error] || 'תובי לא הצליח לכתוב את הדוח. אפשר לנסות שוב.');
      x.r = d.report; x.r.principal = repPrincipal(r); x.ck = {}; x.saved = ''; x.st = ''; x.fromCk = false;
      repKeep(semel);
    }).catch(function (err) {
      x.st = 'err'; x.msg = String(err && err.message || '') || 'תובי לא הצליח לכתוב את הדוח. אפשר לנסות שוב.';
      if (/fetch|network|json/i.test(x.msg)) x.msg = 'אין חיבור לתובי כרגע. הטקסט שמור, אפשר לנסות שוב.';
    }).then(function () { OPENSEC.rep = true; render(); });
  }
  /* השדות כפי שהם בטופס במונדיי. נוכחים שלא ברשימה הנפתחת של המונדיי — שורה בראש הסיכום */
  function repFields(r) {
    var x = repGet(r.s.semel), R = x.r || {};
    var other = String(R.presentOther || '').trim();
    var present = (R.present || []).slice();
    if (other && present.indexOf('אחר') < 0) present.push('אחר');
    /* מ-14.10.26 הדוח בנוי ממטרה + תחומים + צעדים; לטופס במונדיי הם נכתבים כטקסט. טיוטה ישנה — summary/followup כמו שהם */
    var summary = String(R.summary || '').trim(), followup = String(R.followup || '').trim();
    if (R.areas) {
      summary = [String(R.purpose || '').trim() ? 'מטרת הביקור: ' + String(R.purpose).trim() : ''].concat((R.areas || []).map(function (a) {
        var pts = (a.points || []).filter(function (p) { return p && (p.b || p.t); }).map(function (p) { return '• ' + (p.b ? p.b + ': ' : '') + (p.t || ''); });
        return (a.h || '') + (a.label ? ' (' + a.label + ')' : '') + ':\n' + pts.join('\n');
      })).filter(Boolean).join('\n\n');
      followup = (R.steps || []).filter(function (s) { return s && s.t; }).map(function (s) {
        var tail = [s.who ? 'אחראי: ' + s.who : '', /^\d{4}-\d{2}-\d{2}$/.test(s.due || '') ? 'עד ' + fmtDate(s.due) : ''].filter(Boolean).join(', ');
        return '- ' + (s.area ? s.area + ': ' : '') + s.t + (tail ? ' (' + tail + ')' : '');
      }).join('\n');
    }
    return { principal: String(R.principal || '').trim(), present: present.join(', '), goals: (R.goals || []).join(', '), topics: (R.topics || []).join(', '),
             summary: (other ? 'נוכחים נוספים: ' + other + '\n\n' : '') + summary, followup: followup };
  }
  function repSave(semel, replace) {
    var r = BYSEMEL[semel], x = repGet(semel); if (!r || !x.r) return;
    var f = repFields(r);
    if (!f.summary) { toast('הסיכום ריק'); return; }
    x.st = 'saving'; render();
    var body = { action: 'bikurSave', token: token(), semel: String(semel), school: r.s.name, date: repDate(r), principal: f.principal,
                 present: f.present, goals: f.goals, topics: f.topics, summary: f.summary, followup: f.followup, replace: !!replace };
    fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, 45000, 1).then(function (res) {
      x.st = '';
      if (res && res.error === 'exists') {
        render();
        if (confirm('כבר שמור ביקור שלך בבית הספר הזה בתאריך ' + fmtDate(body.date) + ' (אולי מהמונדיי). להחליף אותו בדוח הזה?')) repSave(semel, true);
        return;
      }
      if (!res || !res.ok) throw new Error(res && res.error || 'err');
      r.bik = (r.bik || []).filter(function (v) { return !(String(v['תאריך']).slice(0, 10) === res.row['תאריך'] && v['מפקח.ת'] === res.row['מפקח.ת']); });
      r.bik.push(res.row);
      r.bik.sort(function (a, b) { return String(b['תאריך']).localeCompare(String(a['תאריך'])); });
      var now = new Date();
      x.saved = fmtDate(body.date) + ', ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
      repKeep(semel);
      toast(res.updated ? 'הביקור עודכן בתובה' : 'הדוח נשמר בתובה');
      render();
    }).catch(function (err) {
      var m = String(err && err.message);
      x.st = ''; render();
      toast(m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש' : m === 'notyours' ? 'בית הספר לא משויך לחשבון הזה' : 'השמירה לא הצליחה. הדוח שמור בדפדפן, אפשר לנסות שוב.');
    });
  }
  function repText(r) {
    var f = repFields(r);
    return ['דוח ביקור · ' + r.s.name + ' · ' + fmtDate(repDate(r)), 'מפקח.ת: ' + (SUPNAME || (ME && ME.name) || ''),
      f.principal ? 'מנהל.ת: ' + f.principal : '', 'נוכחים: ' + f.present, 'מטרות הביקור: ' + f.goals, 'נושאים שעלו: ' + f.topics, '',
      'סיכום הביקור:', f.summary, '', f.followup ? 'פעולות נדרשות ונושאים למעקב:\n' + f.followup : ''].filter(function (l, i) { return l || i > 5; }).join('\n').trim();
  }
  /* Excel בעמודות של ייצוא הלוח במונדיי — לייבוא לאותו לוח. SheetJS נטען רק כשצריך */
  var XLSX_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  function xlsxLib() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = XLSX_SRC; s.onload = function () { window.XLSX ? ok(window.XLSX) : no(new Error('xlsx')); }; s.onerror = no;
      document.head.appendChild(s);
    });
  }
  function repXl(semel) {
    var r = BYSEMEL[semel]; if (!r || !repGet(semel).r) return;
    var f = repFields(r), date = repDate(r), sup = SUPNAME || (ME && ME.name) || '';
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var dd = date.split('-'), school = r.s.semel + ' - ' + r.s.name;
    var row = {
      'Name': school + ' - ' + dd[2] + ' ' + MON[+dd[1] - 1] + ' ' + dd[0], 'שם בית הספר': school, 'מחוז': '',
      'שם מנהל.ת בית הספר': f.principal, 'תאריך הביקור': date, 'שם מפקח.ת פדגוגי.ת': sup,
      'נוכחים בביקור': f.present, 'מטרות הביקור': f.goals, 'נושאים שעלו בביקור': f.topics,
      'סיכום הביקור': f.summary, 'פעולות נדרשות ונושאים למעקב': f.followup
    };
    xlsxLib().then(function (X) {
      var ws = X.utils.json_to_sheet([row]), wb = X.utils.book_new();
      ws['!cols'] = Object.keys(row).map(function (k) { return { wch: /סיכום|פעולות/.test(k) ? 60 : 22 }; });
      X.utils.book_append_sheet(wb, ws, 'טופס פיקוח פדגוגי');
      wb.Workbook = { Views: [{ RTL: true }] };
      X.writeFile(wb, 'דוח ביקור - ' + r.s.name.replace(/[\\\/:*?"<>|]/g, ' ') + ' - ' + date + '.xlsx');
    }).catch(function () { toast('ההורדה לא הצליחה. אפשר להשתמש בהעתקה.'); });
  }
  /* הצעות תובי → הצ׳ק ליסט של אותו ביקור. צעדי פעולה ונוכחים — רק אם עוד ריקים בצ׳ק ליסט */
  function repCkApply(semel) {
    var r = BYSEMEL[semel], x = repGet(semel); if (!r || !x.r) return;
    if (ST.ck !== 'ok') { toast('הצ׳ק ליסט לא נטען כרגע. אפשר לנסות שוב בעוד רגע.'); return; }
    /* לצ׳ק ליסט של אותו תאריך כמו הדוח. צ׳ק ליסט פתוח בתאריך אחר — קודם נשמר מה שבדרך */
    var date = repDate(r);
    if (CKD[semel] && CKD[semel].date !== date && CK_T[semel]) ckSave(semel);
    var d = CKD[semel] && CKD[semel].date === date ? CKD[semel] : ckLoad(r, date), n = 0;
    (x.r.checklist || []).forEach(function (c) {
      if (x.ck[c.id] === false || !ckItemText(c.id)) return;
      var m = d.marks[c.id] || {};
      d.marks[c.id] = { s: c.s, n: m.n || c.n || '' };
      if (!d.marks[c.id].n) delete d.marks[c.id].n;
      n++;
    });
    var steps = (x.r.steps || []).filter(function (s) { return s && s.t; });
    if (steps.length && !d.steps.some(function (s) { return s && s.t; })) {
      d.steps = steps.slice(0, 3).map(function (s) { return { t: s.t, who: s.who || '', due: /^\d{4}-\d{2}-\d{2}$/.test(s.due) ? s.due : '' }; });
    }
    if (!d.present) {
      var roles = (x.r.present || []).map(function (p) { return REP_ROLE_CK[p]; }).filter(Boolean);
      if (roles.length || x.r.presentOther) ckPresSet(d, roles, String(x.r.presentOther || '').trim());
    }
    ckLater(semel);
    OPENSEC.ck = true;
    toast((n ? (n === 1 ? 'סעיף אחד הועבר' : n + ' סעיפים הועברו') : 'הצ׳ק ליסט עודכן') + ' · צ׳ק ליסט ' + fmtDate(date));
    render();
  }

  /* ----- הקלטה (MediaRecorder) — אחת בכל רגע. השמע נשאר רק בזיכרון של הדף עד השליחה ----- */
  var REC = { semel: '', st: '' };   /* st: '' | rec | done | send */
  var REC_MAX = 35 * 60;             /* 35 דקות — מעבר לזה הקובץ גדול מדי לשליחה אחת */
  function recMime() {
    var c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4'];
    for (var i = 0; i < c.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  function recClock(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function recHtml(sm, x) {
    var mine = REC.semel === sm, other = REC.semel && !mine && (REC.st === 'rec' || REC.st === 'send');
    if (!window.MediaRecorder || !navigator.mediaDevices) return '<div class="repwarn">הדפדפן הזה לא מאפשר הקלטה. אפשר להקליד למטה, או לפתוח את תובה ב-Chrome או ב-Safari.</div>';
    if (other) return '<div class="small">יש הקלטה פעילה בבית ספר אחר.</div>';
    if (mine && REC.st === 'rec') return '<div class="recbox on"><span class="recdot" aria-hidden="true"></span><b id="recT">' + recClock((Date.now() - REC.t0) / 1000) + '</b>' +
      '<span class="small">מקליט… להשאיר את המסך דלוק</span><button type="button" class="btn primary" data-recstop="' + sm + '">סיום הקלטה</button></div>';
    if (mine && REC.st === 'send') return '<div class="recbox"><span class="small" aria-live="polite">' + esc(REC.msg || 'מתמלל את ההקלטה…') + '</span></div>';
    if (mine && REC.st === 'done') return '<div class="recbox done"><b>הקלטה של ' + recClock(REC.secs) + '</b><audio controls preload="metadata" src="' + REC.url + '"></audio>' +
      '<div class="acts"><button type="button" class="btn primary" data-recsend="' + sm + '">' + I_MIC + 'שליחה לתובי</button>' +
      '<button type="button" class="btn sm" data-recdrop="' + sm + '">מחיקה והקלטה מחדש</button></div></div>';
    return '<div class="recbox"><button type="button" class="btn primary recgo" data-recstart="' + sm + '">' + I_MIC + (x.text ? 'הקלטה נוספת' : 'התחלת הקלטה') + '</button>' +
      '<span class="small">' + (x.text ? 'מה שיוקלט יתווסף לטקסט הקיים.' : 'מספרים מה היה: מי נכח, מה עלה, מה סוכם ומה הלאה. בסיום לוחצים "סיום הקלטה" ושולחים לתובי.') + '</span></div>';
  }
  function recClear() {
    if (REC.timer) clearInterval(REC.timer);
    if (REC.stream) REC.stream.getTracks().forEach(function (t) { t.stop(); });
    if (REC.wake) { try { REC.wake.release(); } catch (e) {} }
    if (REC.url) { try { URL.revokeObjectURL(REC.url); } catch (e) {} }
    REC = { semel: '', st: '' };
  }
  function recStart(semel) {
    if (REC.st === 'rec' || REC.st === 'send') return;
    if (REC.st === 'done' && !confirm('יש הקלטה שעוד לא נשלחה. למחוק אותה ולהקליט מחדש?')) return;
    recClear();
    var mime = recMime();
    if (!mime) { toast('הדפדפן הזה לא מאפשר הקלטה. אפשר להקליד.'); return; }
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 }), chunks = [];
      REC = { semel: String(semel), st: 'rec', stream: stream, mr: mr, mime: mime, t0: Date.now() };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () {
        var secs = (Date.now() - REC.t0) / 1000;
        if (REC.timer) clearInterval(REC.timer);
        stream.getTracks().forEach(function (t) { t.stop(); });
        if (REC.wake) { try { REC.wake.release(); } catch (e) {} REC.wake = null; }
        REC.blob = new Blob(chunks, { type: mime.split(';')[0] });
        REC.secs = secs; REC.st = 'done'; REC.url = URL.createObjectURL(REC.blob);
        OPENSEC.rep = true; render();
      };
      mr.start(1000);
      REC.timer = setInterval(function () {
        var t = (Date.now() - REC.t0) / 1000, el = $('recT');
        if (el) el.textContent = recClock(t);
        if (t >= REC_MAX && REC.mr && REC.mr.state === 'recording') { toast('הגענו ל-35 דקות. ההקלטה נעצרה.'); REC.mr.stop(); }
      }, 1000);
      /* מסך שנכבה עוצר את ההקלטה בטלפון — מבקשים להשאיר אותו דלוק */
      if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function (w) { REC.wake = w; }, function () {});
      OPENSEC.rep = true; render();
    }, function () { toast('אין גישה למיקרופון. צריך לאשר לדפדפן להשתמש במיקרופון.'); });
  }
  function recStop() { if (REC.mr && REC.mr.state === 'recording') REC.mr.stop(); }
  function recSend(semel) {
    var r = BYSEMEL[semel], x = repGet(semel);
    if (!r || REC.st !== 'done' || REC.semel !== String(semel)) return;
    if (!window.TOVI_POST) { toast('תובי לא נטען בדף. רענון הדף ינסה שוב.'); return; }
    if (REC.secs < 3) { toast('ההקלטה קצרה מדי.'); return; }
    REC.st = 'send'; REC.msg = 'מתמלל את ההקלטה… (עד דקה)'; x.st = ''; render();
    var fr = new FileReader();
    fr.onload = function () {
      var b64 = String(fr.result || '').replace(/^data:[^,]*,/, '');
      window.TOVI_POST({ action: 'transcribe', semel: String(semel), audio: b64, mime: REC.mime, secs: Math.round(REC.secs) }).then(function (d) {
        if (!d || !d.ok || !d.text) throw new Error(REP_ERR[d && d.error] || REP_ERR.sttfail);
        x.text = (String(x.text || '').trim() ? String(x.text).trim() + '\n\n' : '') + d.text;
        repKeep(semel);
        recClear();
        repGo(semel);
      }).catch(function (err) {
        var m = String(err && err.message || '');
        if (/fetch|network|json/i.test(m)) m = 'אין חיבור לתובי כרגע. ההקלטה עדיין כאן, אפשר לשלוח שוב.';
        REC.st = 'done'; x.st = 'err'; x.msg = m || REP_ERR.sttfail; render();
      });
    };
    fr.onerror = function () { REC.st = 'done'; toast('לא הצלחתי לקרוא את ההקלטה.'); render(); };
    fr.readAsDataURL(REC.blob);
  }
  window.addEventListener('beforeunload', function (e) {
    if (REC.st === 'rec' || REC.st === 'done' || REC.st === 'send') { e.preventDefault(); e.returnValue = ''; }
  });
  /* כרטיס נפרד בדשבורד (מיטל: "להפריד בין הצ׳ק ליסט להקלטה"). בחירת בית הספר נשמרת בדפדפן */
  var DRP = '';
  try { DRP = String(localStorage.getItem('revital.drp') || ''); } catch (e) {}
  function dashRep() {
    var list = SCHOOLS.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
    if (DRP && !list.some(function (s) { return String(s.semel) === DRP; })) DRP = '';
    var r = DRP ? BYSEMEL[DRP] : null, x = r ? repGet(r.s.semel) : null, live = REC.st === 'rec' || REC.st === 'send' || REC.st === 'done';
    if (live) OPENSEC.dashrep = true;   /* הקלטה פעילה — הכרטיס לא נסגר */
    var sum = REC.st === 'rec' ? tag('bad', 'מקליט') : REC.st === 'done' ? tag('warn', 'הקלטה ממתינה לשליחה') :
      !r ? 'אחרי הביקור: מקליטים, ותובי כותב דוח ביקור מסודר' : esc(r.s.name) + (x.saved ? ' · נשמר ' + esc(x.saved) : x.r ? ' · ' + tag('warn', 'טיוטה') : '');
    return sec('dashrep', I_MIC, 'דוח ביקור בהקלטה', sum,
      '<div class="meta">אחרי הביקור: מקליטים מה היה, ותובי כותב דוח ביקור מסודר: מטרה, ממצאים לפי תחום וצעדי פעולה. אפשר להדפיס, לשמור כ-PDF ולהוריד למונדיי.</div><div class="dckpick">' +
      '<label>בית ספר<select id="drpSchool"><option value="">בחירת בית ספר…</option>' + list.map(function (s) {
        return '<option value="' + esc(s.semel) + '"' + (String(s.semel) === DRP ? ' selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('') + '</select></label>' +
      (r ? '<button type="button" class="btn sm" data-go="s:' + esc(DRP) + '&t=vis">לעמוד בית הספר ←</button>' : '') + '</div>' +
      (r ? '<div class="dckbody">' + repBody(r) + '</div>' : ''))
      .replace('<details class="card sec"', '<details id="dashRep" class="card sec dck drp"');
  }

  /* ===== תוכנית העבודה של המפקח.ת (מיטל, 8.10.26) =====
     תובי מכין טיוטה לפי נספח ב בהנחיות התפקיד (action 'plan' בשרת של תובי), המפקח.ת עורכ.ת — נשמר לבד כטיוטה —
     ומגיש.ה. השמירה בשער (planSave → לשונית "תוכניות עבודה"). מפקח.ת: פריט "תוכנית העבודה שלי" בתפריט (#W).
     אדמין: מקטע בעמוד המפקח.ת + "מי טרם הגיש" בעמוד המפקחים */
  var PLAN_TOVI = 'https://script.google.com/macros/s/AKfycbyPIgTKy0onNXTOSkd-kr4vyGAzWeVlFHe8oWMS9K7pMTIJPNofFcbKAqcX91lamk-xrA/exec';
  var PL_SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6 4.6 1.9-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
  var PLAN_PERIODS = ['ספטמבר–אוקטובר', 'נובמבר–דצמבר', 'ינואר–פברואר', 'מרץ–אפריל', 'מאי', 'יוני', 'יולי–אוגוסט'];
  var PLANS = {};      /* מפקח.ת → {status, content, updated, submitted, by} מהשער */
  var PD = {};         /* מפקח.ת → טיוטה בעריכה */
  var PL_T = {}, PL_BUSY = {}, PL_GEN = {}, PL_EDIT = {};
  function planParse(row) {
    var c = {};
    try { c = JSON.parse(String(row['תוכן'] || '{}')) || {}; } catch (e) { c = {}; }
    return { status: String(row['מצב'] || ''), content: c, updated: String(row['עודכן'] || ''), submitted: String(row['הוגש'] || ''), by: String(row['עודכן ע"י'] || '') };
  }
  function planSchoolsOf(name) {
    return SCHOOLS.filter(function (s) { return supsOf(s).indexOf(name) > -1; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
  }
  /* ===== תוכנית אישית לבית ספר (מיטל, 13.10.26) =====
     המבנה של "תוכנית עבודה אישית למפקח לליווי בתי הספר": תובנה, חסם, שאלות מנחות, איך אני מקדם/ת, פעולות.
     הקובץ שמולא בקיץ 2026 יושב בלשונית "תוכנית אישית" (ishit בשער, לפי בית ספר). בתוכנית העבודה כל בית ספר
     מקבל את אותם שדות, ומולאים מהקובץ כשהם עדיין ריקים. שדה = [מפתח, כותרת כמו בקובץ, עמודה בלשונית] */
  var PL_SF = [
    ['insight', 'תובנה ניהולית שלי ביחס לבית הספר והמנהל.ת', 'תובנה ניהולית'],
    ['challenge', 'חסם/אתגר מרכזי שעל בית הספר לפתור עד תחילת שנת הלימודים הבאה', 'חסם/אתגר מרכזי'],
    ['questions', 'שאלות מנחות שהייתי שואל.ת את עצמי או את המנהל.ת כדי לחדד את התובנות', 'שאלות מנחות'],
    ['promote', 'כיצד אני כמפקח.ת יכול.ה לקדם', 'איך אני מקדם/ת'],
    ['actions', 'הפעולות שלי לפי חודשים', '']
  ];
  var ISHIT_M = [['פעולות ביוני', 'יוני'], ['פעולות ביולי', 'יולי'], ['פעולות באוגוסט', 'אוגוסט'], ['פעולות בספטמבר', 'ספטמבר']];
  function ishitV(row, k) { return String(row[k] || '').replace(/\n[ \t]*(\n[ \t]*)+/g, '\n').trim(); }
  function ishitHas(row) { return PL_SF.some(function (f) { return f[2] && ishitV(row, f[2]); }) || ISHIT_M.some(function (m) { return ishitV(row, m[0]); }); }
  function ishitRows(r) { return (r && r.ishit || []).filter(ishitHas); }
  function ishitSec(r) {
    if (ST.ishit !== 'ok') return '';
    var rows = ishitRows(r), cur = supsOf(r.s);
    var prev = rows.filter(function (x) { return cur.indexOf(ishitV(x, 'נכתב ע"י')) < 0; });
    var sum = rows.length ? 'קיץ 2026' + (prev.length ? ' · ' + esc(prev.map(function (x) { return ishitV(x, 'נכתב ע"י'); }).join(', ')) : '') : 'לא נכתבה';
    var body = rows.length ? rows.map(function (x) {
      var by = ishitV(x, 'נכתב ע"י'), h = '<p class="small">נכתבה ע"י ' + esc(by) + (cur.indexOf(by) < 0 ? ' (המפקח.ת של בית הספר אז)' : '') +
        ' · מתוך "תוכנית עבודה אישית למפקח לליווי בתי הספר", קיץ 2026</p>';
      PL_SF.forEach(function (f) { var v = f[2] && ishitV(x, f[2]); if (v) h += '<h4 class="subh">' + esc(f[1]) + '</h4>' + para(v); });
      var ms = ISHIT_M.filter(function (m) { return ishitV(x, m[0]); });
      if (ms.length) h += '<h4 class="subh">הפעולות שתוכננו</h4>' + ms.map(function (m) {
        return '<div class="plm"><span>' + m[1] + '</span>' + para(ishitV(x, m[0])) + '</div>';
      }).join('');
      return '<div class="ishit">' + h + '</div>';
    }).join('') : '<div class="empty">לבית הספר הזה אין שורה בקובץ התוכנית האישית מקיץ 2026.</div>';
    var ic = icItemsOf(r);
    if (ic.length) {
      var mk = icMarks(r), done = ic.filter(function (t, i) { return mk['c' + (i + 1)] && mk['c' + (i + 1)].s === 'y'; }).length;
      sum += ' · עמדו ב-' + done + ' מתוך ' + ic.length;
      body += icHtml(r, ic, mk);
    }
    return sec('ishit', I.doc, 'תוכנית אישית לבית הספר', sum, body);
  }

  /* ===== האם עמדו בתוכנית האישית (מיטל, 7.12.26) =====
     צ׳ק ליסט לכל סעיף בחסם/אתגר, עם הערה, והערה כללית. שורה אחת לבית ספר בשער (ishitCheck), משותפת למפקחים של בית הספר.
     מפתח סעיף = c + מספר הסעיף בטקסט — אם הטקסט בקובץ ישתנה, הסימונים נשארים לפי המספר */
  var IC_ST = { y: ['עמדו', 'ok'], p: ['חלקית', 'warn'], n: ['לא עמדו', 'bad'] };
  var ICD = {}, IC_T = {}, IC_BUSY = {};
  /* "1. ... 2 ... 3. ..." → סעיפים. בלי מספור: שורה = סעיף. בלי כלום מזה: הטקסט כולו סעיף אחד */
  function ishitItems(t) {
    t = String(t || '').trim();
    if (!t) return [];
    var cuts = [], from = 0;
    for (var n = 1; n <= 20; n++) {
      var re = new RegExp('(^|[\\s.;,:])' + n + '\\s*[.)\\-]?\\s+', 'g');
      re.lastIndex = from;
      var m = re.exec(t);
      if (!m) break;
      var at = m.index + m[1].length;
      cuts.push([at, m.index + m[0].length]);
      from = m.index + m[0].length;
    }
    if (cuts.length < 2) {
      var ls = t.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      return ls.length ? ls : [t];
    }
    return cuts.map(function (c, i) { return t.slice(c[1], i + 1 < cuts.length ? cuts[i + 1][0] : t.length).trim().replace(/[\s.;,]+$/, ''); }).filter(Boolean);
  }
  function icItemsOf(r) {
    var cur = supsOf(r.s), rows = ishitRows(r).filter(function (x) { return ishitV(x, 'חסם/אתגר מרכזי'); });
    var row = rows.filter(function (x) { return cur.indexOf(ishitV(x, 'נכתב ע"י')) > -1; })[0] || rows[0];
    return row ? ishitItems(ishitV(row, 'חסם/אתגר מרכזי')) : [];
  }
  function icMarks(r) {
    var k = String(r.s.semel);
    if (!ICD[k]) ICD[k] = JSON.parse(JSON.stringify((r.ic && r.ic.marks) || {}));
    return ICD[k];
  }
  function icHtml(r, items, mk) {
    var sm = esc(r.s.semel), g = mk.g0 || {};
    return '<div class="ishit"><h4 class="subh">האם עמדו בתוכנית?</h4>' +
      '<p class="small">סימון לכל סעיף בחסם/אתגר, עם הערה. נשמר לבד' + (r.ic && r.ic.by ? ' · עודכן לאחרונה ע"י ' + esc(r.ic.by) : '') +
      ' · <span data-icsaved="' + sm + '" aria-live="polite"></span></p><ul class="ckl">' +
      items.map(function (t, i) {
        var id = 'c' + (i + 1), m = mk[id] || {};
        return '<li><div class="ckq"><b>' + (i + 1) + '.</b> ' + esc(t) + '</div><div class="ckb" role="group" aria-label="האם עמדו">' +
          ['y', 'p', 'n'].map(function (v) {
            return '<button type="button" class="ckv ck-' + v + '" data-ic="' + id + '" data-v="' + v + '" data-icsemel="' + sm + '" aria-pressed="' + (m.s === v) + '">' + IC_ST[v][0] + '</button>';
          }).join('') + '</div>' +
          '<input type="text" class="cknote" maxlength="1000" placeholder="הערה" data-icn="' + id + '" data-icsemel="' + sm + '" value="' + esc(m.n || '') + '"></li>';
      }).join('') + '</ul>' +
      '<label class="small" style="display:block;margin-top:10px">הערה כללית' +
      '<textarea class="cknote" rows="2" maxlength="1000" style="display:block;width:100%;margin-top:4px" data-icn="g0" data-icsemel="' + sm + '">' + esc(g.n || '') + '</textarea></label></div>';
  }
  function icSaved(semel, t) { Array.prototype.forEach.call(document.querySelectorAll('[data-icsaved="' + semel + '"]'), function (el) { el.textContent = t; }); }
  function icLater(semel) { clearTimeout(IC_T[semel]); icSaved(semel, 'שומר…'); IC_T[semel] = setTimeout(function () { icSave(semel); }, 1200); }
  function icSave(semel) {
    clearTimeout(IC_T[semel]); IC_T[semel] = null;
    if (IC_BUSY[semel]) { IC_BUSY[semel] = 'again'; return; }
    var r = BYSEMEL[semel], mk = ICD[semel];
    if (!r || !mk) return;
    IC_BUSY[semel] = true;
    var body = { action: 'ishitCheck', token: token(), semel: String(semel), school: r.s.name, marks: mk };
    fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, 45000, 2).then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error || 'err');
      r.ic = { marks: JSON.parse(JSON.stringify(mk)), by: SUPNAME || (r.ic && r.ic.by) || '', at: res.at || '' };
      var now = new Date();
      icSaved(semel, 'נשמר ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2));
    }).catch(function (err) {
      var m = String(err && err.message);
      icSaved(semel, 'לא נשמר');
      toast(m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש' : m === 'notyours' ? 'בית הספר לא משויך לחשבון הזה' : 'השמירה לא הצליחה. ננסה שוב בשינוי הבא.');
    }).then(function () {
      var again = IC_BUSY[semel] === 'again';
      IC_BUSY[semel] = false;
      if (again) icSave(semel);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ic]');
    if (!b) return;
    var semel = b.getAttribute('data-icsemel'), id = b.getAttribute('data-ic'), v = b.getAttribute('data-v'), mk = ICD[semel];
    if (!mk) return;
    var m = mk[id] || {};
    m.s = m.s === v ? '' : v;
    if (m.s || m.n) mk[id] = m; else delete mk[id];
    Array.prototype.forEach.call(b.parentNode.querySelectorAll('[data-ic]'), function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-v') === m.s); });
    icLater(semel);
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.hasAttribute('data-icn')) return;
    var semel = el.getAttribute('data-icsemel'), id = el.getAttribute('data-icn'), mk = ICD[semel];
    if (!mk) return;
    var m = mk[id] || {};
    m.n = el.value;
    if (m.s || String(m.n).trim()) mk[id] = m; else delete mk[id];
    icLater(semel);
  });
  /* שורת הקובץ שממנה ממלאים: של המפקח.ת עצמו/ה אם יש, אחרת הראשונה */
  function ishitFor(schoolName, sup) {
    var rows = ishitRows(BY[schoolName]);
    return rows.filter(function (x) { return ishitV(x, 'נכתב ע"י') === sup; })[0] || rows[0] || null;
  }
  /* שדות התוכנית האישית לבית ספר בתוכנית העבודה. undefined = עוד לא נפתח — ממלאים מהקובץ פעם אחת */
  function planFill(sup, sc) {
    if (sc.insight !== undefined) return sc;
    var row = ST.ishit === 'ok' ? ishitFor(sc.name, sup) : null;
    PL_SF.forEach(function (f) { if (f[0] !== 'actions') sc[f[0]] = row && f[2] ? ishitV(row, f[2]) : ''; });
    sc.actions = sc.actions || [];
    sc.from = row ? ishitV(row, 'נכתב ע"י') : '';
    return sc;
  }
  function planSHas(sc) { return PL_SF.some(function (f) { return f[0] === 'actions' ? (sc.actions || []).length : sc[f[0]]; }); }
  function planEmpty(name) {
    return { focus: [], schools: planSchoolsOf(name).map(function (s) { return planFill(name, { name: s.name, freq: '', focus: [] }); }),
             months: PLAN_PERIODS.map(function (p) { return { period: p, items: [] }; }), roles: [], mate: '', missing: '' };
  }
  function planDraft(name) {
    if (!PD[name]) {
      var p = PLANS[name];
      PD[name] = p && p.content && p.content.months ? JSON.parse(JSON.stringify(p.content)) : planEmpty(name);
      (PD[name].schools || []).forEach(function (sc) { planFill(name, sc); });   /* תוכנית שנשמרה לפני 13.10.26 */
    }
    return PD[name];
  }
  function planHas(c) { return !!(c && ((c.focus || []).length || (c.months || []).some(function (m) { return (m.items || []).length; }) || c.mate || (c.schools || []).some(planSHas))); }
  function planState(name) {
    var p = PLANS[name];
    if (!p || !planHas(p.content)) return ['none', 'לא התחיל.ה'];
    return p.status === 'הוגשה' ? ['ok', 'הוגשה ' + fmtDate(p.submitted)] : ['warn', 'טיוטה · עודכנה ' + fmtDate(p.updated)];
  }
  function planLines(a) { return (a || []).join('\n'); }
  function planArr(v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function planTa(name, key, val, rows, ph) {
    return '<textarea class="pl-ta" rows="' + rows + '" data-pl="' + key + '" data-plsup="' + esc(name) + '" data-ckf="pl-' + esc(key) + '" placeholder="' + esc(ph || 'שורה לכל פריט') + '">' + esc(val) + '</textarea>';
  }
  function planBody(name) {
    if (ST.plan !== 'ok') return pending('plan');
    var p = PLANS[name], st = planState(name), d = planDraft(name), locked = p && p.status === 'הוגשה' && !PL_EDIT[name];
    var nm = esc(name), has = planHas(d);
    var h = '<div class="plbar"><span class="chip ' + (st[0] === 'none' ? '' : st[0]) + '">' + esc(st[1]) + '</span><span class="small" id="plSaved" aria-live="polite"></span></div>';
    if (PL_GEN[name]) h += '<div class="plgen">' + PL_SPARK + '<span>תובי מכין טיוטה לפי נספח ב בהנחיות התפקיד ולפי הנתונים של בתי הספר. זה לוקח עד דקה וחצי.</span></div>';
    h += '<div class="acts placts">';
    if (locked) {
      h += '<button type="button" class="btn" data-plopen="' + nm + '">פתיחה לעריכה</button>';
    } else {
      h += '<button type="button" class="btn primary" data-plgen="' + nm + '"' + (PL_GEN[name] ? ' disabled' : '') + '>' + PL_SPARK + (has ? 'טיוטה חדשה עם תובי' : 'הכנת טיוטה עם תובי') + '</button>' +
        (has ? '<button type="button" class="btn" data-plsubmit="' + nm + '">' + I.check + 'הגשה</button>' : '');
    }
    if (has) h += '<button type="button" class="btn sm" data-plcopy="' + nm + '">' + I.copy + 'העתקה</button><button type="button" class="btn sm" data-plprint="' + nm + '">' + I.doc + 'הדפסה</button>';
    h += '</div>';
    if (!has && !PL_GEN[name]) {
      h += '<p class="small">התוכנית נבנית לפי נספח ב בהנחיות התפקיד: תדירות ביקור לכל בית ספר, דגשים מהנתונים, גאנט חודשי וליווי בעלי תפקידים. ' +
        'אפשר לבקש מתובי טיוטה ולערוך אותה, או למלא ישירות למטה. הכול נשמר לבד כטיוטה עד ההגשה.</p>';
    }
    if (locked) return h + planView(d);
    h += '<h4 class="subh">שלושה מוקדים לשנה</h4>' + planTa(name, 'focus', planLines(d.focus), 3);
    h += '<h4 class="subh">בתי הספר שלי</h4><div class="plschools">' + (d.schools || []).map(function (s, i) {
      return '<div class="pls"><b>' + esc(s.name) + '</b><label>תדירות ביקור<input type="text" maxlength="80" data-pl="sfreq:' + i + '" data-plsup="' + nm + '" data-ckf="pl-sf' + i + '" value="' + esc(s.freq) + '" placeholder="למשל: אחת לחודש וחצי"></label>' +
        planTa(name, 'sfocus:' + i, planLines(s.focus), 2, 'דגשים לשנה — שורה לכל דגש') + planSForm(name, s, i) + '</div>';
    }).join('') + '</div>';
    h += '<h4 class="subh">גאנט חודשי</h4>' + (d.months || []).map(function (m, i) {
      return '<label class="plm"><span>' + esc(m.period) + '</span>' + planTa(name, 'month:' + i, planLines(m.items), 3) + '</label>';
    }).join('');
    h += '<h4 class="subh">ליווי בעלי תפקידים ומדריכים</h4>' + planTa(name, 'roles', planLines(d.roles), 4);
    h += '<h4 class="subh">עבודת מטה</h4><p class="small">תחום המטה שלך, קהילות מקצועיות וליווי המדריכים. תובי לא ממלא את החלק הזה.</p>' + planTa(name, 'mate', d.mate || '', 3, 'מה את.ה מוביל.ה השנה');
    if (d.missing) h += '<p class="small"><b>תובי:</b> ' + esc(d.missing) + '</p>';
    return h;
  }
  /* התוכנית האישית לבית הספר בתוך כרטיס בית הספר — מקופלת; פותחים כשרוצים לעבוד עליה */
  function planSForm(name, s, i) {
    var n = PL_SF.filter(function (f) { return f[0] === 'actions' ? (s.actions || []).length : s[f[0]]; }).length;
    return '<details class="plx"><summary>תוכנית אישית לבית הספר<span class="small"> · ' + n + ' מתוך ' + PL_SF.length + '</span></summary>' +
      (s.from ? '<p class="small">מולא מהתוכנית האישית מקיץ 2026 (' + esc(s.from) + '). כדאי לעדכן לתשפ״ז.</p>' : '') +
      PL_SF.map(function (f) {
        var act = f[0] === 'actions';
        return '<label>' + esc(f[1]) + planTa(name, 's' + f[0] + ':' + i, act ? planLines(s.actions) : (s[f[0]] || ''), act ? 3 : 2,
          act ? 'שורה לכל פעולה, עם החודש. למשל: אוקטובר — פגישה עם המנהל.ת והצוות המוביל' : ' ') + '</label>';
      }).join('') + '</details>';
  }
  function planSView(s) {
    return PL_SF.map(function (f) {
      if (f[0] === 'actions') return (s.actions || []).length ? '<h4 class="subh">' + esc(f[1]) + '</h4><ul class="plv">' + s.actions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
      return s[f[0]] ? '<h4 class="subh">' + esc(f[1]) + '</h4>' + para(s[f[0]]) : '';
    }).join('');
  }
  function planView(d) {
    function ul(a) { return (a || []).length ? '<ul class="plv">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<div class="empty">—</div>'; }
    return '<h4 class="subh">שלושה מוקדים לשנה</h4>' + ul(d.focus) +
      '<h4 class="subh">בתי הספר שלי</h4>' + (d.schools || []).map(function (s) {
        return '<div class="pls"><b>' + esc(s.name) + '</b>' + (s.freq ? '<span class="small"> · ' + esc(s.freq) + '</span>' : '') + ul(s.focus) + planSView(s) + '</div>';
      }).join('') +
      '<h4 class="subh">גאנט חודשי</h4>' + (d.months || []).map(function (m) { return '<div class="plm"><span>' + esc(m.period) + '</span>' + ul(m.items) + '</div>'; }).join('') +
      '<h4 class="subh">ליווי בעלי תפקידים ומדריכים</h4>' + ul(d.roles) +
      '<h4 class="subh">עבודת מטה</h4>' + (d.mate ? '<p class="pre">' + esc(d.mate) + '</p>' : '<div class="empty">—</div>');
  }
  function planPage() {
    var name = SUPNAME;
    setMainKeepCk('<div class="card head"><h1>תוכנית העבודה שלי · תשפ״ז</h1><div class="meta">' + esc(name) + ' · ' + planSchoolsOf(name).length + ' בתי ספר · לפי נספח ב בהנחיות התפקיד</div></div>' +
      '<div class="card plcard">' + planBody(name) + '</div>');
  }
  /* עמוד המפקחים (אדמין): מי הגיש, ומי טרם */
  function planTrack() {
    if (ST.plan !== 'ok') return '';
    var names = supNames(), not = names.filter(function (n) { return !(PLANS[n] && PLANS[n].status === 'הוגשה'); });
    LISTS.plannot = not.join('\n');
    return sec('plantrack', I.doc, 'תוכניות עבודה תשפ״ז', not.length ? tag('warn', not.length + ' טרם הגישו') : tag('ok', 'כולם הגישו'),
      (not.length ? '<div class="acts"><button type="button" class="btn sm" data-copy="plannot">' + I.copy + 'העתקת מי שטרם הגיש (' + not.length + ')</button></div>' : '') +
      '<ul class="list">' + names.map(function (n) {
        var st = planState(n);
        return '<li><button type="button" data-go="p:' + esc(n) + '">' + esc(n) + '<span>' + tag(st[0] === 'none' ? '' : st[0], st[1]) + '</span></button></li>';
      }).join('') + '</ul>');
  }
  function planRedraw() { if (CUR === 'W' || CUR.charAt(0) === 'p') render(); }
  function planInput(el) {
    var name = el.getAttribute('data-plsup'), d = planDraft(name), k = el.getAttribute('data-pl'), v = el.value;
    var m = k.split(':'), i = +m[1];
    if (k === 'focus') d.focus = planArr(v);
    else if (k === 'roles') d.roles = planArr(v);
    else if (k === 'mate') d.mate = v.trim();
    else if (m[0] === 'sfreq' && d.schools[i]) d.schools[i].freq = v.trim();
    else if (m[0] === 'sfocus' && d.schools[i]) d.schools[i].focus = planArr(v);
    else if (m[0] === 'sactions' && d.schools[i]) d.schools[i].actions = planArr(v);
    else if (/^s(insight|challenge|questions|promote)$/.test(m[0]) && d.schools[i]) d.schools[i][m[0].slice(1)] = v.trim();
    else if (m[0] === 'month' && d.months[i]) d.months[i].items = planArr(v);
    planLater(name);
  }
  function planLater(name) {
    clearTimeout(PL_T[name]);
    var el = $('plSaved'); if (el) el.textContent = 'שומר…';
    PL_T[name] = setTimeout(function () { planSave(name, 'draft'); }, 2000);
  }
  function planSave(name, status) {
    clearTimeout(PL_T[name]); PL_T[name] = null;
    if (PL_BUSY[name]) { PL_BUSY[name] = status === 'submitted' ? 'submit' : 'again'; return Promise.resolve(); }
    PL_BUSY[name] = true;
    var body = { action: 'planSave', token: token(), sup: name, status: status, content: JSON.stringify(planDraft(name)) };
    return fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, 45000, 2).then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error || 'err');
      PLANS[name] = planParse(res.row);
      var now = new Date(), el = $('plSaved');
      if (el) el.textContent = 'נשמר ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
      if (status === 'submitted') { PL_EDIT[name] = false; toast('התוכנית הוגשה'); planRedraw(); }
    }).catch(function (err) {
      var m = String(err && err.message), el = $('plSaved');
      if (el) el.textContent = 'לא נשמר';
      toast(m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש' : m === 'toobig' ? 'התוכנית ארוכה מדי לשמירה' : 'השמירה לא הצליחה. ננסה שוב בשינוי הבא.');
    }).then(function () {
      var again = PL_BUSY[name];
      PL_BUSY[name] = false;
      if (again === 'submit') return planSave(name, 'submitted');
      if (again === 'again') return planSave(name, 'draft');
    });
  }
  function planGen(name) {
    var d = planDraft(name);
    if (planHas(d) && !confirm('הטיוטה של תובי תחליף את מה שכתוב עכשיו בתוכנית (חוץ מעבודת המטה והתוכנית האישית לכל בית ספר). להמשיך?')) return;
    PL_GEN[name] = true; planRedraw();
    var list = planSchoolsOf(name), snap = {};
    list.forEach(function (s) { snap[s.semel] = snapOf(BY[s.name]); });
    var body = { action: 'plan', token: token(), sup: name, snap: snap };
    if (AS) body.only = list.map(function (s) { return String(s.semel); });
    fetchJson(PLAN_TOVI, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }, 170000, 1).then(function (res) {
      if (res && res.limited) throw new Error('limit:' + (res.message || ''));
      if (!res || !res.ok || !res.plan) throw new Error(res && res.error || 'err');
      var j = res.plan, mate = d.mate || '';
      /* בתי הספר — לפי הרשימה בתובה; מה שתובי כתב מותאם לפי השם */
      var bySchool = {};
      (j.schools || []).forEach(function (s) { bySchool[SN.canon ? SN.canon(s.name) : s.name] = s; });
      PD[name] = {
        focus: (j.focus || []).slice(0, 5),
        schools: list.map(function (s) {
          var t = bySchool[SN.canon ? SN.canon(s.name) : s.name] || {};
          /* התוכנית האישית לבית הספר נשארת כמו שהיא — תובי לא כותב אותה (13.10.26) */
          var old = (d.schools || []).filter(function (x) { return x.name === s.name; })[0] || {}, sc = { name: s.name, freq: t.freq || '', focus: t.focus || [] };
          PL_SF.forEach(function (f) { if (old[f[0]] !== undefined) sc[f[0]] = old[f[0]]; });
          if (old.from !== undefined) sc.from = old.from;
          return planFill(name, sc);
        }),
        months: PLAN_PERIODS.map(function (p, i) {
          var t = (j.months || []).filter(function (m) { return m.period === p; })[0] || (j.months || [])[i] || {};
          return { period: p, items: t.items || [] };
        }),
        roles: j.roles || [], mate: mate, missing: j.missing || '', at: res.at || ''
      };
      PL_GEN[name] = false; planRedraw();
      return planSave(name, 'draft');
    }).catch(function (err) {
      PL_GEN[name] = false; planRedraw();
      var m = String(err && err.message);
      toast(m.indexOf('limit:') === 0 ? m.slice(6) || 'תובי הגיע לתקרה היומית' : m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש' : m === 'nosup' ? 'לא נמצאו בתי ספר למפקח.ת הזה.' : 'תובי לא הצליח להכין טיוטה. נסו שוב בעוד רגע.');
    });
  }
  function planText(name) {
    var d = planDraft(name), out = ['תוכנית עבודה תשפ״ז · ' + name, ''];
    function list(t, a) { out.push(t + ':'); (a || []).forEach(function (x) { out.push('• ' + x); }); out.push(''); }
    list('שלושה מוקדים לשנה', d.focus);
    out.push('בתי הספר שלי:');
    (d.schools || []).forEach(function (s) {
      out.push('◦ ' + s.name + (s.freq ? ' — ' + s.freq : '')); (s.focus || []).forEach(function (x) { out.push('   • ' + x); });
      PL_SF.forEach(function (f) {
        if (f[0] === 'actions') { if ((s.actions || []).length) { out.push('   ' + f[1] + ':'); s.actions.forEach(function (x) { out.push('     - ' + x); }); } }
        else if (s[f[0]]) out.push('   ' + f[1] + ': ' + s[f[0]]);
      });
    });
    out.push('');
    out.push('גאנט חודשי:');
    (d.months || []).forEach(function (m) { out.push('◦ ' + m.period); (m.items || []).forEach(function (x) { out.push('   • ' + x); }); });
    out.push('');
    list('ליווי בעלי תפקידים ומדריכים', d.roles);
    out.push('עבודת מטה:'); out.push(d.mate || '—');
    return out.join('\n');
  }
  function planPrint(name) {
    var d = planDraft(name);
    var h = '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>תוכנית עבודה · ' + esc(name) + '</title><style>' +
      'body{font-family:Arial,sans-serif;font-size:13px;line-height:1.55;color:#231a2b;margin:24px;direction:rtl;text-align:right}h1{font-size:19px;margin:0 0 4px}h2{font-size:15px;margin:16px 0 4px;border-bottom:1px solid #d9d2e4;padding-bottom:3px}' +
      'h3{font-size:13.5px;margin:10px 0 2px}ul{margin:2px 0 6px;padding-right:20px}.n{color:#6c6478;font-size:12px}</style></head><body>' +
      '<h1>תוכנית עבודה תשפ״ז · ' + esc(name) + '</h1><div class="n">לפי נספח ב בהנחיות תפקיד המפקח.ת</div>';
    function ul(a) { return '<ul>' + (a || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
    h += '<h2>שלושה מוקדים לשנה</h2>' + ul(d.focus) + '<h2>בתי הספר שלי</h2>' + (d.schools || []).map(function (s) {
      return '<h3>' + esc(s.name) + (s.freq ? ' <span class="n">· ' + esc(s.freq) + '</span>' : '') + '</h3>' + ul(s.focus) +
        PL_SF.map(function (f) {
          if (f[0] === 'actions') return (s.actions || []).length ? '<p class="n">' + esc(f[1]) + '</p>' + ul(s.actions) : '';
          return s[f[0]] ? '<p><b>' + esc(f[1]) + ':</b> ' + esc(s[f[0]]) + '</p>' : '';
        }).join('');
    }).join('') + '<h2>גאנט חודשי</h2>' + (d.months || []).map(function (m) { return '<h3>' + esc(m.period) + '</h3>' + ul(m.items); }).join('') +
      '<h2>ליווי בעלי תפקידים ומדריכים</h2>' + ul(d.roles) + '<h2>עבודת מטה</h2><p>' + esc(d.mate || '—') + '</p></body></html>';
    var w = window.open('', '_blank');
    if (!w) { toast('הדפדפן חסם חלון חדש'); return; }
    w.document.open(); w.document.write(h); w.document.close();
    setTimeout(function () { w.focus(); w.print(); }, 300);
  }

  /* ----- לשונית אקלים: כרטיס לכל קהל, פס לכל ממד מול ההשוואה, חץ מול תשפ"ה, 3 ההיגדים החלשים ----- */
  function aklimTab(r) {
    var head = '<p class="eyebrow">' + I.chart + 'שאלון אקלים תשפ״ו</p>';
    if (ST.akl !== 'ok') {
      var sm = ST.pk === 'load' ? 'טוען…' : 'לא נטען';
      return { sum: sm, body: '<div class="card">' + head + (ST.pk === 'load' ? pending('pk') : '<div class="empty">נתוני האקלים לא נטענו כרגע. רענון הדף ינסה שוב.</div>') + '</div>' };
    }
    if (!r.akl.length) return { sum: 'לא התקבל דוח', body: '<div class="card">' + head + '<div class="empty">לא התקבל דוח אקלים תשפ״ו לבית הספר הזה.</div></div>' };

    var cards = [], by = {};
    r.akl.forEach(function (row) {
      var k = row['קהל'] + '|' + (row['יחידה'] || '');
      if (!by[k]) { by[k] = []; cards.push(k); }
      by[k].push(row);
    });
    cards.sort(function (a, b) { return AKL_AUD.indexOf(a.split('|')[0]) - AKL_AUD.indexOf(b.split('|')[0]) || a.localeCompare(b); });
    var nBad = aklBad(r).length;

    function n1(v) { var x = aklNum(v); return x === null ? '' : String(Math.round(x * 10) / 10); }
    function bar(row) {
      var cur = aklNum(row['תשפ"ו']), cmp = aklNum(row['השוואה']), chg = aklNum(row['שינוי מתשפ"ה']);
      var low = !aklDup(row) && aklLow(row), clamp = function (x) { return Math.max(0, Math.min(100, x)); };
      var tip = 'תשפ״ו ' + n1(cur) + (cmp !== null ? ' · ' + (aklCmpName(row) === 'דומים' ? 'בתי ספר דומים ' : 'קבוצת התייחסות ') + n1(cmp) : '') +
        (aklNum(row['תשפ"ה']) !== null ? ' · תשפ״ה ' + n1(row['תשפ"ה']) : '') + (aklNum(row['תשפ"ד']) !== null ? ' · תשפ״ד ' + n1(row['תשפ"ד']) : '');
      var arrow = chg === null ? '' : '<span class="akd' + (aklDrop(row) && !aklFew(row) ? ' bad' : '') + '">' +
        (Math.abs(chg) < 0.5 ? '= ' : (chg > 0 ? '↑ ' : '↓ ')) + Math.abs(Math.round(chg)) + '</span>';
      return '<li class="akb' + (low ? ' low' : '') + '"><div class="akn">' + esc(row['ממד']) + '</div>' +
        '<div class="akr"><div class="akt" title="' + esc(tip) + '"><i class="akf" style="width:' + clamp(cur || 0) + '%"></i>' +
        (cmp !== null ? '<i class="akc" style="inset-inline-start:' + clamp(cmp) + '%"></i>' : '') + '</div>' +
        '<div class="akv"><b>' + Math.round(cur) + '</b>' + (cmp !== null ? '<span>' + aklCmpName(row) + ' ' + Math.round(cmp) + '</span>' : '') + arrow + '</div></div>' +
        (low ? '<div class="akw">' + esc(aklReason(row)) + '</div>' : '') +
        (aklDup(row) ? '<div class="akw muted">אותו ממד כמו בכרטיס המורים — מסומן שם</div>' : '') + '</li>';
    }

    var body = cards.map(function (k) {
      var rows = by[k], aud = k.split('|')[0], unit = k.split('|')[1], f = rows[0];
      var few = aklFew(f), bad = rows.filter(function (x) { return !aklDup(x) && aklLow(x); }).length;
      var resp = aklNum(f['משיבים']), reg = aklNum(f['רשומים']), rt = aklNum(f['שיעור משיבים']);
      var sum = (resp !== null ? resp + ' משיבים' + (reg && reg >= resp ? ' מתוך ' + reg : '') : '') +
        (few ? ' ' + tag('warn', 'מעט משיבים') : (bad ? ' ' + tag('k-aklim', bad === 1 ? 'ממד אחד חריג' : bad + ' ממדים חריגים') : ''));
      var kinds = rows.map(function (x) { return x['סוג השוואה']; }).filter(Boolean);
      var weak = r.aklWeak.filter(function (x) { return x['קהל'] === aud && String(x['יחידה'] || '') === unit; })
        .sort(function (a, b) { return Number(a['דירוג בכרטיס']) - Number(b['דירוג בכרטיס']); });
      var b = '<div class="small akkey">הפס: ציון תשפ״ו (0–100)' + (kinds.length ? ' · הקו: ' + esc(kinds[0]) : '') + ' · החץ: שינוי מתשפ״ה' +
        (rt !== null && rt <= 100 ? ' · שיעור משיבים ' + rt + '%' : '') + '</div>' +
        (few ? '<div class="note">ענו רק ' + resp + '. הציונים פחות אמינים, ולכן הכרטיס לא נכנס ל"דורש תשומת לב".</div>' : '') +
        '<ul class="akl">' + rows.map(bar).join('') + '</ul>' +
        (weak.length ? '<details class="vis" style="margin-top:12px"><summary><b>3 ההיגדים החלשים</b></summary><div class="vb"><ul class="lvl">' +
          weak.map(function (x) {
            return '<li><span>' + esc(x['היגד']) + '<small style="display:block;color:var(--muted)">' + esc(x['ממד']) +
              (String(x['אחוז במידה רבה / מאוד']) !== '' ? ' · ' + esc(x['אחוז במידה רבה / מאוד']) + '% במידה רבה / רבה מאוד' : '') + '</small></span>' +
              '<span class="chip warn">' + Math.round(aklNum(x['ממוצע'])) + '</span></li>';
          }).join('') + '</ul></div></details>' : '');
      return sec('akl-' + aud + unit, aud === 'פדגוגיה' ? I.book : I.users,
        aud + (unit ? ' · ' + unit : ''), sum, b);
    }).join('');

    var got = AKL_AUD.filter(function (a) { return cards.some(function (k) { return k.split('|')[0] === a; }); });
    return {
      sum: nBad ? tag('k-aklim', nBad === 1 ? 'ממד אחד חריג' : nBad + ' ממדים חריגים') : 'אין פער או ירידה',
      body: '<div class="card">' + head + '<div class="small">התקבלו: ' + esc(got.join(' · ')) +
        (got.length < 3 ? ' · לא התקבל: ' + esc(AKL_AUD.filter(function (a) { return got.indexOf(a) < 0; }).join(' · ')) : '') +
        ' · חריג = ' + AKL_GAP + ' נקודות ומעלה מתחת להשוואה, או ירידה של ' + AKL_GAP + ' ומעלה מתשפ״ה</div></div>' +
        '<div data-tovi-insight="aklim:' + esc(r.s.semel) + '"></div>' + body   /* תובי: תובנות על האקלים (tovi.js) */
    };
  }

  /* ----- לשונית סל תוכניות: סטטוס, הערת האישור, המסמך (בדרייב של אורט, משותף עם רויטל ועם המפקח.ת) ----- */
  function salTab(r) {
    if (ST.sal !== 'ok') return { sum: ST.sal === 'load' ? 'טוען…' : 'לא נטען', body: '<div class="card">' + pending('sal') + '</div>' };
    var x = r.sal;
    if (!x) return { sum: tag('k-sal', 'לא הוגש'),
      body: '<div class="card"><p class="eyebrow">' + I.doc + 'סל תוכניות להעשרה וטיפוח הלומד · תשפ״ז</p><div class="gc"><span class="chip k-sal">סל התוכניות לא הוגש</span></div>' +
        '<div class="small">אין מסמך הגשה של בית הספר בקובץ שהתקבל.</div>' + salUpBox(r) + '</div>' };
    var note = String(x['הערה'] || '').trim(), fid = String(x['מזהה קובץ בדרייב'] || '').trim();
    return {
      sum: tag('ok', 'הוגש') + (note ? ' ' + tag('warn', note) : ''),
      body: '<div class="card"><p class="eyebrow">' + I.doc + 'סל תוכניות להעשרה וטיפוח הלומד · תשפ״ז</p>' +
        '<div class="gc">' + tag('ok', 'הוגש') + '</div>' +
        (note ? '<div class="note" style="margin-top:10px"><b>הערה לאישור:</b> ' + esc(note) + '</div>' : '') +
        '<div class="acts" style="margin-top:10px">' + (fid
          ? '<button type="button" class="btn primary" data-saldoc="' + esc(r.s.semel) + '">' + I.doc + 'פתיחת המסמך</button>'
          : '<span class="small">המסמך עוד לא הועלה לדרייב.</span>') + '</div>' +
        '<div class="small">' + esc(x['שם הקובץ'] || '') + ' · המסמך נפתח דרך הבית, רק למי שבית הספר משויך אליו/ה.</div></div>' +
        salSummary(x) + salSumBox(r, x, fid)
    };
  }

  /* העלאת הסל בידי המפקח.ת (מיטל, 12.10.26): הקובץ עולה דרך השער (salUpload) לתיקיית הסלים,
     נכנסת שורה ללשונית "סל תוכניות" והחוסר יורד. למפקחים (וגם באדמין בתצוגת ?as=), כמו "תגובה" */
  var SAL_MAX = 10 * 1024 * 1024;
  function salUpBox(r) {
    if (adminView()) return '';
    return '<div class="acts" style="margin-top:10px"><label class="btn primary">' + I.doc + 'העלאת הסל של בית הספר' +
      '<input type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png" data-salup="' + esc(r.s.semel) + '"></label></div>' +
      '<div class="small" id="salSt-' + esc(r.s.semel) + '">PDF, Word, Excel או צילום, עד 10MB. אחרי ההעלאה החוסר יורד, והמסמך נפתח כאן לכל מי שבית הספר משויך אליו/ה.</div>';
  }
  function salUpload(inp) {
    var semel = inp.getAttribute('data-salup'), r = BYSEMEL[semel], f = inp.files && inp.files[0];
    var st = $('salSt-' + semel);
    if (!r || !f) return;
    inp.value = '';
    if (f.size > SAL_MAX) { st.textContent = 'הקובץ גדול מ-10MB. אפשר לשמור אותו כ-PDF קטן יותר ולנסות שוב.'; return; }
    if (!confirm('להעלות את "' + f.name + '" כסל התוכניות של ' + r.s.name + '?')) return;
    st.textContent = 'מעלה את ' + f.name + '…';
    var rd = new FileReader();
    rd.onerror = function () { st.textContent = 'לא הצלחתי לקרוא את הקובץ.'; };
    rd.onload = function () {
      var data = String(rd.result).split(',')[1] || '';
      fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'salUpload', token: token(), semel: String(semel), school: r.s.name, network: r.s.network || '',
          name: f.name, mime: f.type, data: data }) }, 120000, 1).then(function (d) {
        if (!d || !d.ok) throw new Error(d && d.error || 'err');
        r.sal = d.row;
        toast('הסל עלה, והחוסר ירד');
        salSum(semel);
      }).catch(function (err) {
        var m = String(err.message), el = $('salSt-' + semel);
        if (el) el.textContent = m === 'toobig' ? 'הקובץ גדול מ-10MB.' :
          m === 'badtype' ? 'סוג הקובץ לא נתמך. אפשר PDF, Word, Excel, PowerPoint או צילום.' :
          m === 'exists' ? 'לבית הספר כבר יש סל בגיליון. כדי להחליף אותו כתבו למיטל.' :
          m === 'notyours' ? 'בית הספר לא משויך לחשבון הזה.' :
          m === 'quota' ? 'הגעת למספר ההעלאות היומי.' : m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש.' :
          'ההעלאה לא הצליחה. נסו שוב בעוד רגע.';
      });
    };
    rd.readAsDataURL(f);
  }

  /* תקציר אוטומטי (12.10.26): אחרי ההעלאה תובי קורא את המסמך וכותב את התקציר לגיליון (salsum ב-tovi-gas).
     סל בלי תקציר — כפתור "הכנת תקציר" (גם לניסיון חוזר). SALSUM[semel] = { st: 'busy' | 'err', msg } */
  var SALSUM = {};
  var SALSUM_ERR = { nodoc: 'לא הצלחתי לפתוח את המסמך מהשער.', notext: 'לא מצאתי טקסט בקובץ. אפשר להעלות אותו כ-PDF.',
    limited: 'תובי הגיע לתקרה היומית. אפשר לנסות מחר.', noschool: 'בית הספר לא משויך לחשבון הזה.' };
  function salSumBox(r, x, fid) {
    if (!fid || String(x['תקציר'] || '').trim()) return '';
    var z = SALSUM[r.s.semel] || {};
    if (z.st === 'busy') return '<div class="card"><p class="eyebrow">' + I.book + 'מה בית הספר הגיש · תקציר</p><div class="small">תובי קורא את המסמך ומכין תקציר. זה לוקח עד שתי דקות, ואפשר להמשיך לעבוד בינתיים.</div></div>';
    if (adminView()) return '';
    return '<div class="card"><p class="eyebrow">' + I.book + 'מה בית הספר הגיש · תקציר</p>' +
      (z.st === 'err' ? '<div class="small">' + esc(z.msg) + '</div>' : '<div class="small">עוד אין תקציר למסמך הזה.</div>') +
      '<div class="acts" style="margin-top:10px"><button type="button" class="btn" data-salsum="' + esc(r.s.semel) + '">' + I.book + 'הכנת תקציר בתובי</button></div></div>';
  }
  function salSum(semel) {
    var r = BYSEMEL[semel];
    if (!r || !r.sal) return render();
    if (!window.TOVI_POST) { SALSUM[semel] = { st: 'err', msg: 'תובי לא נטען בדף. רענון הדף ינסה שוב.' }; return render(); }
    SALSUM[semel] = { st: 'busy' }; render();
    window.TOVI_POST({ action: 'salsum', semel: String(semel) }).then(function (d) {
      if (!d || !d.ok || !d.summary) throw new Error(SALSUM_ERR[d && d.error] || (d && d.message) || 'התקציר לא נוצר. אפשר לנסות שוב.');
      r.sal['תקציר'] = d.summary;
      delete SALSUM[semel];
      toast('התקציר מוכן');
      render();
    }).catch(function (e) {
      SALSUM[semel] = { st: 'err', msg: /^[A-Za-z]/.test(String(e.message)) ? 'התקציר לא נוצר. אפשר לנסות שוב.' : String(e.message) };
      render();
    });
  }

  /* תקציר המסמך (עמודת "תקציר" בגיליון, JSON) — מוכן מראש מכל מסמך, כולל סרוקים. משמש גם את הבוט */
  function salSummary(x) {
    var j = null;
    try { j = JSON.parse(String(x['תקציר'] || '')); } catch (e) { j = null; }
    if (!j) return '';
    var goals = Object.keys(j.goals || {}).filter(function (k) { return String(j.goals[k] || '').trim(); });
    var progs = j.programs || [];
    var facts = [j.approved_students ? ['תלמידים מאושרים', j.approved_students] : null, j.approved_classes ? ['כיתות מאושרות', j.approved_classes] : null,
                 progs.length ? ['תוכניות בסל', progs.length] : null].filter(Boolean);
    return '<div class="card"><p class="eyebrow">' + I.book + 'מה בית הספר הגיש · תקציר' +
      '<span class="end">' + (j.source === 'סרוק' ? 'נקרא ממסמך סרוק · ' : '') + 'אמינות ' + esc(j.confidence || '') + '</span></p>' +
      (facts.length ? '<div class="facts">' + facts.map(function (f) { return '<div class="fact"><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join('') + '</div>' : '') +
      ((j.megamot || []).length ? '<div class="note" style="margin-top:10px"><b>מגמות:</b> ' + esc(j.megamot.join(', ')) + '</div>' : '') +
      (j.background ? '<div class="note"><b>רקע:</b> ' + esc(j.background) + '</div>' : '') +
      (goals.length ? '<h4 class="subh">מטרות בית הספר</h4><ul class="lvl">' + goals.map(function (k) {
        return '<li><span><b>' + esc(k) + ':</b> ' + esc(j.goals[k]) + '</span></li>'; }).join('') + '</ul>' : '') +
      (progs.length ? '<details class="vis" style="margin-top:12px"><summary><b>התוכניות שהוגשו</b> · ' + progs.length + '</summary><div class="vb"><ul class="lvl">' +
        progs.map(function (p) {
          return '<li><span><b>' + esc(p.name) + '</b>' + (p.target ? ' · ' + esc(p.target) : '') + (p.details ? '<small style="display:block;color:var(--muted)">' + esc(p.details) + '</small>' : '') +
            '</span>' + (p.domain ? '<span class="chip ok">' + esc(p.domain) + '</span>' : '') + '</li>';
        }).join('') + '</ul></div></details>' : '') +
      (j.notes ? '<div class="small">' + esc(j.notes) + '</div>' : '') + '</div>';
  }

  /* ----- לשונית ועדה מלווה (מיטל, 8.10.26): ועדות תשפ״ו, החדשה למעלה. ועדה = סמל + שלב;
     לכל ועדה התקציר המובנה (עמודת "תקציר", JSON — רק מה שכתוב במסמך) וכפתור לכל מסמך ----- */
  var VAAD_SECS = [['topics', 'נושאים מרכזיים'], ['strengths', 'חוזקות'], ['gaps', 'פערים ואתגרים'], ['decisions', 'החלטות וצעדים להמשך'], ['facts', 'נתונים']];
  function vaadTab(r) {
    var head = '<p class="eyebrow">' + I.doc + 'ועדה מלווה · תשפ״ו</p>';
    if (ST.vaadDoc !== 'ok') return { sum: ST.vaadDoc === 'load' ? 'טוען…' : 'לא נטען', body: '<div class="card">' + pending('vaad') + '</div>' };
    var rows = r.vaad || [];
    if (!rows.length && VAAD_NEW[String(r.s.semel)]) return { sum: 'בית ספר חדש',
      body: '<div class="card">' + head + '<div class="small">בית ספר חדש — לא היה קיים בתשפ״ו, ולכן אין לו ועדה מלווה מתשפ״ו.</div></div>' };
    if (!rows.length) return { sum: tag('k-vaad', 'חסר מסמך'),
      body: '<div class="card">' + head + '<div class="gc"><span class="chip k-vaad">חסר מסמך ועדה מלווה תשפ״ו</span></div>' +
        '<div class="small">לא התקבל מסמך של ועדה מלווה מתשפ״ו. ייתכן שהוועדה התקיימה והמסמך לא הועבר.</div></div>' };
    var by = {}, order = [];
    rows.forEach(function (x) {
      var st = String(x['שלב'] || '').trim() || 'ועדה מלווה';
      if (!by[st]) { by[st] = []; order.push(st); }
      by[st].push(x);
    });
    function dateOf(st) { return by[st].map(function (x) { return String(x['תאריך'] || ''); }).sort().pop() || ''; }
    order.sort(function (a, b) {   /* החדשה למעלה: סוף שנה לפני תחילת שנה, ואז לפי תאריך */
      var ra = a === 'סוף שנה' ? 2 : a === 'תחילת שנה' ? 1 : 0, rb = b === 'סוף שנה' ? 2 : b === 'תחילת שנה' ? 1 : 0;
      return rb - ra || dateOf(b).localeCompare(dateOf(a));
    });
    var last = order.map(dateOf).filter(Boolean).sort().pop();
    var cards = order.map(function (st, i) {
      var docs = by[st], d = dateOf(st), J = {}, ppl = [], seen = {};
      docs.forEach(function (x) {
        var j = null;
        try { j = JSON.parse(String(x['תקציר'] || '')); } catch (e) { j = null; }
        if (!j) return;
        VAAD_SECS.forEach(function (k) { (j[k[0]] || []).forEach(function (t) { J[k[0]] = J[k[0]] || []; if (J[k[0]].indexOf(t) < 0) J[k[0]].push(t); }); });
        (j.participants || []).forEach(function (t) { if (ppl.indexOf(t) < 0) ppl.push(t); });
      });
      var btns = docs.map(function (x) {
        var fid = String(x['מזהה קובץ בדרייב'] || '').trim(), kind = String(x['סוג'] || 'מסמך');
        var lbl = 'פתיחה: ' + kind + (seen[kind] ? ' (עותק נוסף)' : '');
        seen[kind] = 1;
        return fid ? '<button type="button" class="btn" data-semel="' + esc(r.s.semel) + '" data-vaadadoc="' + esc(fid) + '">' + I.doc + esc(lbl) + '</button>'
          : '<span class="small">' + esc(kind) + ' עוד לא הועלה לדרייב.</span>';
      }).join('');
      var body = (ppl.length ? '<div class="note"><b>משתתפים:</b> ' + esc(ppl.join(' · ')) + '</div>' : '') +
        VAAD_SECS.map(function (k) {
          var L = J[k[0]] || [];
          return L.length ? '<h4 class="subh">' + esc(k[1]) + '</h4><ul class="lvl">' + L.map(function (t) { return '<li><span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' : '';
        }).join('') +
        (!J.decisions ? '<div class="small">במסמך לא נרשמו החלטות.</div>' : '');
      return '<div class="card"><p class="eyebrow">' + I.doc + 'ועדה מלווה · ' + esc(st === 'ועדה מלווה' ? 'תשפ״ו' : st) +
          '<span class="end">' + (d ? esc(fmtDate(d)) : 'תאריך לא מצוין') + '</span></p>' +
        '<div class="acts">' + btns + '</div>' +
        '<div class="small">המסמכים נפתחים דרך הבית, רק למי שבית הספר משויך אליו/ה.</div>' +
        /* הוועדה החדשה פתוחה; הקודמת מקופלת (מיטל: "תקפל כל מה שאפשר") */
        (i === 0 ? body : '<details class="vis" style="margin-top:12px"><summary><b>התקציר</b></summary><div class="vb">' + body + '</div></details>') +
        '</div>';
    }).join('');
    return {
      sum: tag('ok', order.length === 1 ? 'ועדה אחת' : order.length + ' ועדות') + (last ? ' · אחרונה ' + esc(fmtDate(last)) : ''),
      body: cards
    };
  }

  /* פתיחת מסמך הסל: חלון נפתח מיד בלחיצה (אחרת הדפדפן חוסם), והמסמך נטען אליו מהשער.
     השער בודק שבית הספר משויך למי שנכנס.ה — בלי שיתוף בדרייב (מיטל, 7.10.26) */
  var GATE_EXEC = GAS + 'AKfycbywIY6p7ZaAqABYVDfZi7lWXJavv0OLa0ocyU3V4Cc6ZTnc1lTVmHRe1bJmQ0a8F359/exec';
  /* fid = מסמך ועדה מלווה (vaadaDoc, 8.10.26) — אותו מסלול, השער בודק שהקובץ שייך לבית הספר */
  function openSalDoc(semel, fid) {
    var w = window.open('', '_blank');
    if (w) w.document.write('<p dir="rtl" style="font-family:Arial,sans-serif;padding:24px">טוען את המסמך…</p>');
    toast('טוען את המסמך…');
    var req = fid ? { action: 'vaadaDoc', token: token(), semel: semel, fid: fid } : { action: 'salDoc', token: token(), semel: semel };
    fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req) }, 120000, 1).then(function (d) {
      if (!d || !d.ok) throw new Error(d && d.error || 'err');
      var bin = atob(d.b64), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([arr], { type: d.mime || 'application/pdf' }));
      if (w) w.location.href = url; else location.href = url;
    }).catch(function (e) {
      if (w) w.close();
      toast(String(e.message) === 'notyours' ? 'המסמך לא שייך לבתי הספר שלך' : 'לא הצלחתי לפתוח את המסמך. נסו שוב בעוד רגע.');
    });
  }

  /* ----- עמוד בית ספר: יעדים, מיפוי, ביקורי תשפ״ו (pikuah-data) ----- */
  function para(t) { return '<div class="pre">' + esc(t) + '</div>'; }
  function linksOf(t) {
    return String(t || '').split(/[\s,]+/).filter(function (u) { return /^https?:\/\//.test(u); }).map(function (u, i) {
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener">קובץ ' + (i + 1) + I.ext + '</a>';
    }).join(' · ');
  }
  function pikuahSecs(r) {
    var K = {};
    if (ST.pk !== 'ok') {
      var sm = ST.pk === 'load' ? 'טוען…' : 'לא נטען';
      return { yaad: sec('yaad', I.check, 'יעדים מהוועדה המלווה', sm, pending('pk')),
        mipui: sec('mipui', I.chart, 'מיפוי בית הספר', sm, pending('pk')),
        bik: sec('bik', I.doc, 'ביקורי פיקוח (מונדיי)', sm, pending('pk')), sumMap: sm, sumVis: '' };
    }

    /* יעדים */
    K.yaad = sec('yaad', I.check, 'יעדים מהוועדה המלווה', r.yaad ? 'יש יעדים' : tag('k-goals', 'אין יעדים'),
      r.yaad ? para(r.yaad) + '<div data-tovi-insight="goals:' + esc(r.s.semel) + '"></div>'   /* תובי: תובנות להשגת היעדים (tovi.js) */
        : '<div class="empty">אין יעדים מהוועדה המלווה האחרונה בקובץ.</div>');

    /* תוכנית אישית לבית הספר — קובץ המפקחים מקיץ 2026 (13.10.26). קריאה בלבד; העבודה השוטפת בתוכנית העבודה */
    K.ishit = ishitSec(r);

    /* מיפוי — לפעמים שני מיפויים (שני מפקחים). החדש למעלה */
    var mp = r.mipui || [];
    var mSum = 'אין מיפוי';
    if (mp.length) {
      var rk = riskOf(r), ov = field(mp[0], 'דירוג כולל');
      mSum = (ov ? tag(ov.indexOf('סיכון') === 0 ? '' : (ov.indexOf('פערים') === 0 ? 'warn' : 'ok'), ov.split(',')[0]) : '') +
        (rk.length ? ' ' + tag('', rk.length === 1 ? 'מדד אחד במצב סיכון' : rk.length + ' במצב סיכון') : '') +
        ' · ' + fmtDate(field(mp[0], 'תאריך קליטת טופס'));
    }
    K.mipui = sec('mipui', I.chart, 'מיפוי בית הספר', mSum, mp.length ? mp.map(function (row, i) {
      var who = esc(field(row, 'מפקח')) + ' · ' + fmtDate(field(row, 'תאריך קליטת טופס'));
      /* מיפוי קודם (מפקח.ת נוסף.ת) — מקופל, שהעמוד לא יתארך */
      if (i) return '<details class="vis"><summary><b>מיפוי קודם</b> · ' + who + '</summary><div class="vb">' + mipuiBody(row) + '</div></details>';
      return (mp.length > 1 ? '<h4 class="subh">המיפוי האחרון · ' + who + '</h4>' : '<div class="small" style="margin:0 0 10px">מילא.ה: ' + who + '</div>') +
        mipuiBody(row);
    }).join('') + '<div data-tovi-insight="mipui:' + esc(r.s.semel) + '"></div>'   /* תובי: תובנות על המדדים החלשים (tovi.js) */
      : '<div class="empty">אין מיפוי לבית הספר הזה בקובץ (מרץ 2026).</div>');
    function mipuiBody(row) {
      var lv = levels(row), groups = [];
      lv.forEach(function (x) { var g = groups[groups.length - 1]; if (!g || g.n !== x.grp) groups.push(g = { n: x.grp, l: [] }); g.l.push(x); });
      var nums = [['מספר תלמידים מט', 'תלמידים ט–יב'], ['מספר תלמידי קורסים', 'תלמידי קורסים'],
                  ['אחוז התלמידים הזכאים לתעודת מקצוע', 'זכאים לתעודת מקצוע %'], ['אחוז התלמידים הזכאים לתעודה טכנולוגית', 'זכאים לתעודה טכנולוגית %'],
                  ['אחוז התלמידים הזכאים לתעודת בגרות', 'זכאים לבגרות %'], ['אחוז התלמידים המועסקים', 'מועסקים בתחום %'], ['אחוז גיוס', 'גיוס / שירות / מכינה %']]
        .map(function (n) { return [n[1], field(row, n[0])]; }).filter(function (n) { return n[1]; });
      var txts = [['תמונת מצב', 'תמונת מצב מחצית'], ['נימוק קצר', 'נימוק'], ['החלטה אופרטיבית', 'החלטה אופרטיבית למחצית ב׳'],
                  ['יעד פיקוח מרכזי', 'יעד הפיקוח המרכזי עד סוף השנה'], ['מגמות לימוד', 'מגמות']]
        .map(function (n) { return [n[1], field(row, n[0])]; }).filter(function (n) { return n[1]; });
      return txts.map(function (t) { return '<div class="note"><b>' + esc(t[0]) + ':</b> ' + esc(t[1]) + '</div>'; }).join('') +
        (nums.length ? '<div class="facts">' + nums.map(function (n) { return '<div class="fact"><span>' + esc(n[0]) + '</span><b>' + esc(n[1]) + '</b></div>'; }).join('') + '</div>' : '') +
        groups.map(function (g) {
          return '<h4 class="subh">' + esc(g.n) + '</h4><ul class="lvl">' + g.l.map(function (x) {
            return '<li>' + esc(x.name) + '<span class="chip ' + (x.cls === 'bad' ? '' : x.cls) + '">' + esc(x.v) + '</span></li>';
          }).join('') + '</ul>';
        }).join('');
    }

    /* ביקורים וועדות מתוכננים (לו"ז המפקח.ת, 13.10.26) — רק מהיום והלאה */
    var today = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
    var tc = (r.tich || []).filter(function (v) { return String(v['תאריך']).slice(0, 10) >= today; });
    K.sumTich = tc.length ? 'הבא: ' + fmtDate(tc[0]['תאריך']) + ' · ' + esc(tc[0]['סוג']) : '';
    K.tich = tc.length ? sec('tich', I.doc, 'ביקורים מתוכננים (לו"ז המפקח.ת)', (tc.length === 1 ? 'אחד' : tc.length) + ' · ' + K.sumTich,
      '<ul class="tich">' + tc.map(function (v) {
        return '<li><b>' + fmtDate(v['תאריך']) + '</b>' + (v['שעה'] ? ' · ' + esc(v['שעה']) : '') + ' · ' + esc(v['סוג']) +
          (v['פירוט'] ? '<span class="small"> — ' + esc(v['פירוט']) + '</span>' : '') + '</li>';
      }).join('') + '</ul><div class="small">' + esc(tc[0]['מקור'] || '') + '</div>') : '';

    /* ביקורי פיקוח מהייצוא של מונדיי (תשפ״ו וגם תחילת תשפ״ז). כל ביקור מקופל בפני עצמו */
    var bk = r.bik || [];
    K.bik = sec('bik', I.doc, 'ביקורי פיקוח (מונדיי ותובה)', bk.length ? (bk.length === 1 ? 'ביקור אחד' : bk.length + ' ביקורים') + ' · אחרון ' + fmtDate(bk[0]['תאריך']) : 'אין ביקורים',
      bk.length ? bk.map(function (v) {
        var parts = [['נוכחים', v['נוכחים']], ['מטרות', v['מטרות']], ['נושאים שעלו', v['נושאים']], ['סיכום', v['סיכום']], ['פעולות ונושאים למעקב', v['פעולות למעקב']]]
          .filter(function (p) { return String(p[1] || '').trim(); });
        var files = linksOf(v['מסמכים']);
        return '<details class="vis"><summary><b>' + fmtDate(v['תאריך']) + '</b> · ' + esc(v['מפקח.ת']) +
          (v['מטרות'] ? '<span>' + esc(String(v['מטרות']).slice(0, 80)) + '</span>' : '') + '</summary><div class="vb">' +
          parts.map(function (p) { return '<h5>' + esc(p[0]) + '</h5>' + para(p[1]); }).join('') +
          (files ? '<div class="small">קבצים במונדיי: ' + files + '</div>' : '') + '</div></details>';
      }).join('') : '<div class="empty">אין ביקורים במונדיי לבית הספר הזה.</div>');
    K.sumMap = (r.yaad ? 'יש יעדים מהוועדה' : tag('k-goals', 'אין יעדים')) + ' · ' + mSum;
    K.sumVis = bk.length ? (bk.length === 1 ? 'ביקור אחד במונדיי' : bk.length + ' ביקורים במונדיי') + ' · אחרון ' + fmtDate(bk[0]['תאריך']) : 'אין ביקורים במונדיי';
    return K;
  }

  /* ----- לפי תפקיד ----- */
  var ROLEVIEW = 'all';   /* all = רשימה אחת · sup = לפי מפקח.ת */
  try { ROLEVIEW = localStorage.getItem('revital.roleview') === 'sup' ? 'sup' : 'all'; } catch (e) {}
  /* ===== מייל =====
     נייד = <a href="mailto:"> אמיתי שנבנה בזמן הציור; מחשב = טיוטת Gmail בחלון חדש.
     גוף ארוך במחשב: HTML מימין לשמאל מועתק ללוח לפני פתיחת החלון, ומדביקים ב-Ctrl+V (ראו /mail-button).
     לרשימות תפקיד הנמענים בעותק מוסתר — רכזים לא רואים זה את זה. */
  var IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (window.matchMedia && matchMedia('(pointer:coarse)').matches && innerWidth < 900);
  var MAILS = {};
  function cleanMails(list) {
    var seen = {}, out = [];
    list.forEach(function (raw) {
      String(raw || '').split(/[\s,;]+/).forEach(function (m) {
        m = m.trim();
        if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m) && !seen[m.toLowerCase()]) { seen[m.toLowerCase()] = 1; out.push(m); }
      });
    });
    return out;
  }
  function mailsOf(rows) { return cleanMails(rows.map(function (z) { return z[1].email; })); }
  /* M = {to:[], bcc:[], subject, text, html} */
  function mailHref(M) {
    var q = [];
    if (M.bcc && M.bcc.length) q.push('bcc=' + M.bcc.map(encodeURIComponent).join(','));
    q.push('subject=' + encodeURIComponent(M.subject || ''));
    if (M.text) q.push('body=' + encodeURIComponent(M.text));
    return 'mailto:' + (M.to || []).map(encodeURIComponent).join(',') + '?' + q.join('&');
  }
  function mailBtn(id, M, label) {
    MAILS[id] = M;
    if (!(M.to && M.to.length) && !(M.bcc && M.bcc.length)) return '';
    var n = (M.to || []).length + (M.bcc || []).length;
    /* במחשב שני מסלולים: Gmail (ראשי) ותוכנת המייל — Outlook (mailto, גוף קצר) */
    return '<a class="btn primary" data-mail="' + id + '" href="' + esc(mailHref(M)) + '">' + I.mail + esc(label || ('מייל ל-' + n)) +
      (IS_MOBILE ? '' : ' · Gmail') + '</a>' +
      (IS_MOBILE ? '' : '<a class="btn" href="' + esc(mailHref(M)) + '">' + I.mail + 'בתוכנת המייל (Outlook)</a>');
  }
  function copyHtml(html, text) {
    var ok = false, div = document.createElement('div');
    div.contentEditable = 'true';
    div.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    div.innerHTML = html;
    document.body.appendChild(div);
    try {
      var r = document.createRange(); r.selectNodeContents(div);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      ok = document.execCommand('copy');
      sel.removeAllRanges();
    } catch (e) { ok = false; }
    document.body.removeChild(div);
    if (!ok) { try { fallbackText(text); ok = true; } catch (e2) {} }
    return ok;
  }
  function fallbackText(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
  function openDraft(M) {
    var url = 'https://mail.google.com/mail/?view=cm&fs=1' +
      (M.to && M.to.length ? '&to=' + encodeURIComponent(M.to.join(',')) : '') +
      (M.bcc && M.bcc.length ? '&bcc=' + encodeURIComponent(M.bcc.join(',')) : '') +
      '&su=' + encodeURIComponent(M.subject || '');
    if (M.html) {
      var copied = copyHtml(M.html, M.text || '');
      if (!copied) url += '&body=' + encodeURIComponent(M.text || '');
      window.open(url, '_blank', 'noopener');
      toast(copied ? 'התוכן הועתק. לחצי בגוף המייל ו-Ctrl+V' : 'נפתחה טיוטה');
    } else {
      window.open(url, '_blank', 'noopener');
    }
  }

  /* ----- הודעה למנהלים (מיטל, 8.10.26) -----
     המפקח.ת כותב.ת או מדביק.ה הודעה (עם עיצוב וקישורים), והיא נפתחת כטיוטה מהמייל שלו/ה,
     כשהמנהלים של בתי הספר שלו/ה בעותק מוסתר. קבצים מצרפים בטיוטה. בלי שליחה מהשרת ובלי עותק לרויטל.
     הטיוטה נשמרת בזיכרון הדף (MSG) — מעבר לעמוד אחר וחזרה לא מוחק אותה */
  var MSG = { subject: '', html: '', off: {} };
  function msgRecips() {
    return SCHOOLS.map(function (s) { var r = BY[s.name], pr = principalOf(r); return { s: s, name: pr.name, mails: pr.mails }; })
      .sort(function (a, b) { return a.s.name.localeCompare(b.s.name, 'he'); });
  }
  function msgPage() {
    if (ST.contacts !== 'ok') {
      $('main').innerHTML = '<div class="card head"><h1>הודעה למנהלים</h1>' + pending('contacts') + '</div>';
      return;
    }
    if (!$('msgBox')) {
      $('main').innerHTML = '<div class="card head" id="msgBox"><h1>הודעה למנהלים</h1>' +
        '<div class="meta">כותבים או מדביקים הודעה, והיא נפתחת כטיוטה מהמייל שלך. המנהלים בעותק מוסתר (bcc), ולא רואים זה את זה.</div></div>' +
        '<div class="card msgw">' +
        '<label class="fl" for="msub">נושא</label><input id="msub" class="fi" type="text" value="' + esc(MSG.subject) + '" placeholder="למשל: עדכון לקראת ביקורי אוקטובר">' +
        '<label class="fl" for="med">ההודעה</label>' +
        '<div id="med" class="editor" contenteditable="true" dir="rtl" role="textbox" aria-multiline="true" data-ph="כותבים כאן, או מדביקים הודעה מוכנה. ההדגשות והקישורים נשמרים."></div>' +
        '<div class="mlink"><input id="mlUrl" class="fi" type="url" dir="ltr" placeholder="https://"><input id="mlTxt" class="fi" type="text" placeholder="טקסט הקישור (לא חובה)">' +
        '<button type="button" class="btn" id="mlAdd">' + I.ext + 'הוספת קישור</button></div>' +
        '<div class="mfile"><label class="btn" for="mfIn">' + I.doc + 'הוספת קובץ</label>' +
        '<input id="mfIn" type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.txt,.csv,.odt,.ods,.odp">' +
        '<span class="small" id="mfSt">הקובץ עולה לדרייב, וההודעה מקבלת קישור לצפייה בו. עד 10MB.</span></div>' +
        '<div class="acts msgacts" id="msgActs"></div></div>' +
        '<details class="card sec" data-k="msgto"' + (OPENSEC.msgto ? ' open' : '') + '><summary><span class="st">' + I.users + 'נמענים</span><span class="sum" id="msgSum"></span>' + I.car + '</summary>' +
        '<div class="sb"><div class="acts" style="margin-bottom:8px"><button type="button" class="btn sm" data-msgall="1">סימון הכול</button><button type="button" class="btn sm" data-msgall="0">ניקוי</button></div>' +
        '<ul class="mto" id="msgTo"></ul></div></details>';
      $('med').innerHTML = MSG.html;
      $('med').oninput = function () { MSG.html = this.innerHTML; msgActs(); };
      $('msub').oninput = function () { MSG.subject = this.value; msgActs(); };
      $('msgTo').onchange = function (e) {
        var cb = e.target;
        if (cb && cb.getAttribute('data-msgto')) { if (cb.checked) delete MSG.off[cb.getAttribute('data-msgto')]; else MSG.off[cb.getAttribute('data-msgto')] = 1; msgActs(); }
      };
      $('mlUrl').onkeydown = $('mlTxt').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); msgAddLink(); } };
      $('mfIn').onchange = function () { if (this.files && this.files[0]) msgUpload(this.files[0]); this.value = ''; };
    }
    msgTo();
  }
  function msgTo() {
    $('msgTo').innerHTML = msgRecips().map(function (x) {
      var k = String(x.s.semel), has = x.mails.length;
      return '<li><label' + (has ? '' : ' class="off"') + '><input type="checkbox" data-msgto="' + esc(k) + '"' + (has && !MSG.off[k] ? ' checked' : '') + (has ? '' : ' disabled') + '>' +
        '<span><b>' + esc(x.s.name) + '</b><small>' + (x.name ? esc(x.name) + ' · ' : '') + (has ? '<span dir="ltr">' + esc(x.mails.join(', ')) + '</span>' : 'אין מייל בגיליון אנשי הקשר') + '</small></span></label></li>';
    }).join('');
    msgActs();
  }
  function msgSetAll(on) {
    msgRecips().forEach(function (x) { if (on) delete MSG.off[x.s.semel]; else MSG.off[x.s.semel] = 1; });
    msgTo();
  }
  function msgChosen() {
    var out = [], n = 0;
    msgRecips().forEach(function (x) { if (x.mails.length && !MSG.off[x.s.semel]) { n++; out = out.concat(x.mails); } });
    return { n: n, bcc: cleanMails(out) };
  }
  /* טקסט פשוט מהעורך — לנייד ול-Outlook (mailto לא נושא HTML). קישור = "טקסט (כתובת)" */
  function htmlToText(node) {
    var out = '';
    Array.prototype.forEach.call(node.childNodes, function (c) {
      if (c.nodeType === 3) { out += c.nodeValue.replace(/\s+/g, ' '); return; }
      if (c.nodeType !== 1) return;
      var tg = c.tagName;
      if (tg === 'BR') { out += '\n'; return; }
      if (tg === 'STYLE' || tg === 'SCRIPT') return;
      var inner = htmlToText(c);
      if (tg === 'A') { var u = c.getAttribute('href') || ''; out += inner && u && inner.trim() !== u ? inner + ' (' + u + ')' : (u || inner); return; }
      if (tg === 'LI') { out += '\n• ' + inner.trim(); return; }
      if (/^(P|DIV|H[1-6]|UL|OL|TR|BLOCKQUOTE|TABLE)$/.test(tg)) { out += '\n' + inner + '\n'; return; }
      out += inner;
    });
    return out;
  }
  function msgText() { return htmlToText($('med')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
  function msgMail() {
    var ch = msgChosen();
    return { to: [], bcc: ch.bcc, n: ch.n, subject: MSG.subject.trim(), text: msgText(),
      html: '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">' + $('med').innerHTML + '</div>' };
  }
  function msgActs() {
    if (!$('msgActs')) return;
    var M = msgMail(), href = esc(mailHref(M));
    $('msgSum').innerHTML = tag(M.n ? 'ok' : '', M.n + ' מנהלים מתוך ' + SCHOOLS.length);
    if (!M.n) { $('msgActs').innerHTML = '<span class="small">לא נבחרו נמענים.</span>'; return; }
    /* נייד = <a href="mailto:"> אמיתי שמתעדכן בכל הקלדה; מחשב = Gmail (HTML מועתק) + Outlook */
    $('msgActs').innerHTML = IS_MOBILE
      ? '<a class="btn primary" href="' + href + '">' + I.mail + 'פתיחת טיוטה ל-' + M.n + ' מנהלים</a>' +
        '<button type="button" class="btn" data-copy="msgtext">' + I.copy + 'העתקת ההודעה</button>'
      : '<button type="button" class="btn primary" id="msgGmail">' + I.mail + 'טיוטה ב-Gmail ל-' + M.n + ' מנהלים</button>' +
        '<a class="btn" href="' + href + '">' + I.mail + 'בתוכנת המייל (Outlook)</a>';
    LISTS.msgtext = M.text;
    if (IS_MOBILE && M.text.length > 1500) $('msgActs').innerHTML += '<p class="small">הודעה ארוכה: אם היא נקטעת בטיוטה, מדביקים אותה מ"העתקת ההודעה".</p>';
  }
  function msgGmail() {
    var M = msgMail();
    if (!M.n) return;
    if (!M.subject && !confirm('אין נושא להודעה. לפתוח בכל זאת?')) return;
    openDraft(M);
  }
  /* קובץ בהודעה (מיטל, 8.10.26): טיוטה מ-mailto/Gmail לא יכולה לשאת קובץ, ולכן הוא עולה דרך השער
     לתיקייה בדרייב (msgFile), וההודעה מקבלת קישור לצפייה בו */
  var MSGFILE_MAX = 10 * 1024 * 1024;
  function msgUpload(f) {
    var st = $('mfSt');
    if (f.size > MSGFILE_MAX) { st.textContent = 'הקובץ גדול מ-10MB. אפשר לשתף אותו מהדרייב ולהוסיף כקישור.'; return; }
    st.textContent = 'מעלה את ' + f.name + '…';
    var rd = new FileReader();
    rd.onerror = function () { st.textContent = 'לא הצלחתי לקרוא את הקובץ.'; };
    rd.onload = function () {
      var data = String(rd.result).split(',')[1] || '';
      fetchJson(GATE_EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'msgFile', token: token(), name: f.name, mime: f.type, data: data }) }, 120000, 1).then(function (d) {
        if (!d || !d.ok) throw new Error(d && d.error || 'err');
        var a = '<a href="' + esc(d.url) + '">קובץ מצורף: ' + esc(d.name) + '</a>&nbsp;';
        if ($('med')) { $('med').innerHTML += (MSG.html.trim() ? '<br>' : '') + a; MSG.html = $('med').innerHTML; msgActs(); }
        else MSG.html += (MSG.html.trim() ? '<br>' : '') + a;
        if ($('mfSt')) $('mfSt').textContent = 'הקובץ עלה, והקישור נוסף להודעה.';
        toast('הקובץ נוסף להודעה כקישור');
      }).catch(function (err) {
        var m = String(err.message);
        if ($('mfSt')) $('mfSt').textContent = m === 'toobig' ? 'הקובץ גדול מ-10MB.' :
          m === 'badtype' ? 'סוג הקובץ לא נתמך. אפשר PDF, Word, Excel, PowerPoint ותמונות.' :
          m === 'quota' ? 'הגעת למספר הקבצים היומי.' : m === 'badsession' ? 'החיבור פג. צריך להיכנס מחדש.' :
          m === 'share' ? 'הקובץ לא שותף לצפייה. כתבו למיטל.' : 'ההעלאה לא הצליחה. נסו שוב בעוד רגע.';
      });
    };
    rd.readAsDataURL(f);
  }
  function msgAddLink() {
    var u = $('mlUrl').value.trim(), t = $('mlTxt').value.trim();
    if (!u) { $('mlUrl').focus(); return; }
    if (!/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
    var a = '<a href="' + esc(u) + '">' + esc(t || u) + '</a>';
    $('med').innerHTML += (MSG.html.trim() ? '<br>' : '') + a + '&nbsp;';
    MSG.html = $('med').innerHTML;
    $('mlUrl').value = ''; $('mlTxt').value = '';
    msgActs();
    toast('הקישור נוסף');
  }

  /* ----- לפי תפקיד ----- */
  var ROLEQ = '', ROLESUP = '';
  function roleRows(role) {
    var rows = [], missing = [];
    if (role === SHERUT_ROLE) {
      SCHOOLS.forEach(function (s) { (BY[s.name].sherut || []).forEach(function (row) { rows.push([s, sherutPerson(row)]); }); });
      rows.sort(function (a, b) { return a[0].name.localeCompare(b[0].name, 'he'); });
      return { rows: rows, missing: [] };
    }
    SCHOOLS.forEach(function (s) {
      var x = BY[s.name].nispach;
      if (!x || !x.submitted) { missing.push([s, 'לא הוגש נספח']); return; }
      x.people.forEach(function (p) { if (p.role === role) rows.push([s, p]); });
      x.missing.forEach(function (m) {
        if (m === role) missing.push([s, 'טרם אויש']);
        else if (m.indexOf(role + ' — ') === 0) missing.push([s, m.slice(role.length + 3) + ' — טרם אויש']);
      });
    });
    rows.sort(function (a, b) { return a[0].name.localeCompare(b[0].name, 'he'); });
    return { rows: rows, missing: missing };
  }
  function supNames() {
    var sups = {};
    SCHOOLS.forEach(function (s) { supsOf(s).forEach(function (n) { sups[n] = 1; }); });
    return Object.keys(sups).sort(function (a, b) { return a.localeCompare(b, 'he'); });
  }
  function rolePage(role) {
    var need = role === SHERUT_ROLE ? 'sherut' : 'nispach';
    if (ST[need] !== 'ok') { $('main').innerHTML = '<div class="card head"><h1>' + esc(shortRole(role)) + '</h1>' + pending(need) + '</div>'; return; }
    var box = $('roleBox');
    if (!box || box.getAttribute('data-role') !== role) {
      ROLEQ = ''; ROLESUP = '';
      $('main').innerHTML = backLink() + '<div class="card head" id="roleBox" data-role="' + esc(role) + '"><h1>' + esc(role) + '</h1>' +
        '<div class="meta" id="roleMeta"></div>' +
        '<div class="filters"><input id="rq" type="search" placeholder="חיפוש שם, בית ספר או פירוט">' +
        '<select id="rsup"><option value="">כל המפקחים</option>' +
        supNames().map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
        '<div class="views"><div class="seg" role="group" aria-label="תצוגה">' +
        '<button type="button" data-rview="all" aria-pressed="' + (ROLEVIEW === 'all') + '">רשימה אחת</button>' +
        '<button type="button" data-rview="sup" aria-pressed="' + (ROLEVIEW === 'sup') + '">לפי מפקח.ת</button></div>' +
        '<div class="acts" id="roleActs"></div></div></div><div id="roleList"></div>';
      $('rq').oninput = function () { ROLEQ = this.value; drawRole(role); };
      $('rsup').onchange = function () { ROLESUP = this.value; drawRole(role); };
    } else {
      Array.prototype.forEach.call(document.querySelectorAll('[data-rview]'), function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-rview') === ROLEVIEW);
      });
    }
    drawRole(role);
  }
  function drawRole(role) {
    var R = roleRows(role), q = norm(ROLEQ);
    var rows = R.rows.filter(function (z) {
      if (ROLESUP && supsOf(z[0]).indexOf(ROLESUP) < 0) return false;
      return !q || norm(z[0].name + ' ' + z[1].name + ' ' + z[1].detail + ' ' + z[0].network).indexOf(q) > -1;
    });
    var missing = R.missing.filter(function (z) { return !ROLESUP || supsOf(z[0]).indexOf(ROLESUP) > -1; });
    $('roleMeta').textContent = (rows.length !== R.rows.length ? rows.length + ' מתוך ' + R.rows.length : R.rows.length) +
      (role === SHERUT_ROLE ? ' בנות שירות' : ' בעלי תפקידים') + (missing.length ? ' · חסר ב-' + missing.length + ' בתי ספר' : '');
    LISTS.role = ['בית ספר', 'מפקח.ת', 'פירוט', 'שם', 'נייד', 'מייל', 'שעות', 'משרה', 'ותק'].join('\t') + '\n' +
      rows.map(function (z) {
        var p = z[1];
        return [z[0].name, supsOf(z[0]).join(' · '), p.detail, p.name, p.phone, p.email, p.hours, p.scope, p.seniority].join('\t');
      }).join('\n');
    LISTS.roleMiss = missing.map(function (z) { return z[0].name + ' — ' + z[1]; }).join('\n');
    MAILS = {};
    var subj = shortRole(role);
    var all = mailsOf(rows);
    LISTS.roleMails = all.join(', ');
    $('roleActs').innerHTML = mailBtn('all', { bcc: all, subject: subj }) +
      (all.length ? '<button class="btn" data-copy="roleMails">' + I.copy + 'העתקת הכתובות</button>' : '') +
      '<button class="btn" data-copy="role">' + I.copy + 'העתקה לאקסל</button>';

    var h = '';
    if (!rows.length) h += '<div class="card"><div class="empty">אין בעלי תפקידים שמתאימים לחיפוש.</div></div>';
    else if (ROLEVIEW === 'all') {
      h += '<div class="card">' + rows.map(function (z) {
        var p = z[1];
        return personHtml(z[0].name + (p.detail ? ' · ' + p.detail : '') + ' · ' + supsOf(z[0]).join(' · '), p.name, p.phone, p.email, holderExtra(p));
      }).join('') + '</div>';
    } else {
      var bySup = {};
      rows.forEach(function (z) { supsOf(z[0]).forEach(function (n) { if (!ROLESUP || n === ROLESUP) (bySup[n] = bySup[n] || []).push(z); }); });
      Object.keys(bySup).sort(function (a, b) { return a.localeCompare(b, 'he'); }).forEach(function (n, k) {
        var list = bySup[n];
        h += sec('role-' + n, I.users, n, list.length + ' בעלי תפקידים',
          '<div class="acts row-end">' + mailBtn('s' + k, { bcc: mailsOf(list), subject: subj }) + '</div>' +
          list.map(function (z) {
            var p = z[1];
            return personHtml(z[0].name + (p.detail ? ' · ' + p.detail : ''), p.name, p.phone, p.email, holderExtra(p));
          }).join(''));
      });
    }
    if (missing.length) {
      h += sec('role-miss', I.chart, 'בתי ספר שבהם התפקיד חסר', tag('', missing.length + ' בתי ספר'),
        '<div class="row-end"><button class="btn" data-copy="roleMiss">' + I.copy + 'העתקה</button></div><ul class="list">' +
        missing.map(function (z) {
          return '<li><button type="button" data-go="s:' + esc(z[0].semel) + '">' + esc(z[0].name) + '<span>' + esc(z[1]) + '</span></button></li>';
        }).join('') + '</ul>');
    }
    $('roleList').innerHTML = h;
  }

  /* ----- עמוד מפקח.ת: מצב בתי הספר + שליחה במייל ----- */
  var SUP_PAGE = 'https://tfasim.pedagogiamh.co.il/baaley-tafkidim/';
  function supMail(name, list) {
    var c = contactByName(name);
    var to = cleanMails([cMail(c)]);
    var date = new Date().toLocaleDateString('he-IL');
    var td = 'style="border:1px solid #d9dee8;padding:6px 8px;text-align:right;vertical-align:top"';
    var th = 'style="border:1px solid #d9dee8;padding:6px 8px;text-align:right;background:#eef2fb"';
    var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#16203c">' +
      'שלום ' + esc(name) + ',<br><br>זו תמונת המצב של בתי הספר שלך, נכון ל-' + esc(date) + '.<br><br>' +
      '<table dir="rtl" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%">' +
      '<tr><th ' + th + '>בית הספר</th><th ' + th + '>נספח בעלי תפקידים</th><th ' + th + '>מנור</th></tr>' +
      list.map(function (r) {
        var x = r.nispach;
        var nis = ST.nispach !== 'ok' ? '' : (!x || !x.submitted ? '<b style="color:#c43c47">לא הוגש</b>' :
          (x.missing.length ? '<span style="color:#c43c47">חסר: ' + esc(x.missing.map(shortRole).join(', ')) + '</span>' : 'מאויש'));
        var men = r.menor && r.menor.t ? r.menor.r + ' מתוך ' + r.menor.t : '';
        return '<tr><td ' + td + '><b>' + esc(r.s.name) + '</b></td><td ' + td + '>' + nis + '</td><td ' + td + '>' + men + '</td></tr>';
      }).join('') + '</table><br>';
    list.forEach(function (r) {
      var x = r.nispach;
      if (!x || !x.submitted || !x.people.length) return;
      html += '<div style="font-weight:bold;margin:14px 0 4px">בעלי התפקידים · ' + esc(r.s.name) + '</div>' +
        '<table dir="rtl" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%">' +
        '<tr><th ' + th + '>תפקיד</th><th ' + th + '>שם</th><th ' + th + '>נייד</th><th ' + th + '>מייל</th></tr>' +
        x.people.map(function (q) {
          return '<tr><td ' + td + '>' + esc(shortRole(q.role) + (q.detail ? ' · ' + q.detail : '')) + '</td><td ' + td + '>' + esc(q.name) +
            '</td><td ' + td + ' dir="ltr">' + esc(q.phone) + '</td><td ' + td + ' dir="ltr">' + esc(q.email) + '</td></tr>';
        }).join('') + '</table>';
    });
    html += '<br>הרשימה המלאה ומתעדכנת נמצאת גם בדף שלך: <a href="' + SUP_PAGE + '">בעלי התפקידים בבתי הספר שלי</a>.<br><br>תודה,<br>' +
      esc(($('meName').textContent || '').trim()) + '</div>';
    /* בנייד הגוף עובר בתוך קישור mailto, ולכן קצר: רק מה שפתוח */
    var open = list.filter(function (r) { return issues(r).length; });
    var text = 'שלום ' + name + ',\n\nזו תמונת המצב של בתי הספר שלך, נכון ל-' + date + ':\n\n' +
      (open.length ? open.map(function (r) { return '• ' + r.s.name + ': ' + issues(r).join(' · '); }).join('\n') : 'בכל בתי הספר הכול תקין.') +
      (open.length && open.length < list.length ? '\n\nבשאר ' + (list.length - open.length) + ' בתי הספר הכול תקין.' : '') +
      '\n\nהרשימה המלאה של בעלי התפקידים, עם טלפונים ומיילים, נמצאת בדף שלך:\n' + SUP_PAGE + '\n\nתודה,\n' + ($('meName').textContent || '').trim();
    return { to: to, subject: 'תמונת מצב · בתי הספר שלך · ' + date, html: html, text: text };
  }
  function supPage(name) {
    var list = SCHOOLS.filter(function (s) { return supsOf(s).indexOf(name) > -1; }).map(function (s) { return BY[s.name]; });
    var c = ST.contacts === 'ok' ? contactByName(name) : null;
    MAILS = {};
    var M = supMail(name, list);
    var h = backLink() + '<div class="card head"><h1>' + esc(name) + '</h1><div class="meta">מפקח.ת פדגוגי.ת · ' + list.length + ' בתי ספר' +
      (c ? ' · ' + telA(c['טלפון'] || c['e164']) + (cMail(c) ? ' · ' + mailA(cMail(c)) : '') : '') + '</div>' +
      '<div class="views"><div class="small" style="margin:0">' + (M.to.length ? 'המייל כולל טבלת מצב לכל בית ספר ואת כל בעלי התפקידים.' :
        'אין מייל של המפקח.ת בגיליון אנשי הקשר.') + '</div>' +
      '<div class="acts">' + mailBtn('sup', M, 'שליחת המצב במייל') +
      '<a class="btn" href="?as=' + encodeURIComponent(name) + '" target="_blank" rel="noopener">' + I.home + 'הבית כמו ש' + esc(name) + ' רואה' + I.ext + '</a></div></div></div>';
    if (adminView()) h += sec('plan', I.doc, 'תוכנית עבודה תשפ״ז', ST.plan === 'ok' ? esc(planState(name)[1]) : (ST.plan === 'load' ? 'טוען…' : 'לא נטען'), planBody(name));   /* מיטל, 8.10.26 */
    if (adminView() && list.length) h += '<div data-tovi-insight="sup:' + esc(name) + '"></div>';   /* תובי: תמונת מצב של המפקח.ת — אדמין בלבד, השרת בודק שוב (tovi.js) */
    var bad = list.filter(function (r) { return issues(r).length; });
    h += sec('sup-state', I.chart, 'מצב בתי הספר', bad.length ? tag('', bad.length + ' עם משהו פתוח') : tag('ok', 'הכול תקין'),
      '<ul class="list">' + list.map(function (r) {
        var is = issues(r);
        return '<li><button type="button" data-go="s:' + esc(r.s.semel) + '">' + esc(r.s.name) +
          '<span>' + (is.length ? esc(is.join(' · ')) : 'תקין') + '</span></button></li>';
      }).join('') + '</ul>');
    var people = 0;
    var body = list.map(function (r) {
      var x = r.nispach;
      if (!x || !x.submitted) return '<div class="person"><div class="tx"><div class="nm">' + esc(r.s.name) + '</div><div class="x">הנספח לא הוגש</div></div></div>';
      people += x.people.length;
      return '<h4 class="subh">' + esc(r.s.name) + '</h4>' + x.people.map(function (q) {
        return personHtml(shortRole(q.role) + (q.detail ? ' · ' + q.detail : ''), q.name, q.phone, q.email, holderExtra(q));
      }).join('');
    }).join('');
    h += sec('sup-people', I.users, 'בעלי התפקידים בבתי הספר', ST.nispach === 'ok' ? people + ' בעלי תפקידים' : 'טוען…',
      ST.nispach === 'ok' ? body : pending('nispach'));
    setMainKeepCk(h);   /* תוכנית העבודה: שומר פוקוס בהקלדה */
  }

  /* ===== טפסים פעילים (נקראו בהתחלה "טפסים נקודתיים", 7.10.26) =====
     טפסי רישום/דיווח זמניים. שרת וגיליון משלהם ("טפסים נקודתיים — הבית של רויטל"); הטופס הציבורי: tfasim/f.html?id=<מזהה>.
     טופס חדש = שורה בלשונית "טפסים". סגירה = כפתור כאן — הטופס עובר לארכיון והפניות נשמרות.
     אדמין בלבד: השרת מאמת את הטוקן מול השער (מרחב all). */
  var FORMS_EXEC = GAS + 'AKfycbwbyYKAW4g1p5vxJtLkOzqkM4BmnfCKwJ4vo-01nQVhF1YJpXTZEKZdH4u37RpfASsJ/exec';
  var FORM_URL = 'https://tfasim.pedagogiamh.co.il/f.html?id=';
  var F_DONE = 'טופל', F_OPEN = 'פתוח';
  var FORMS = [], FFILT = 'open';
  ST.forms = 'load';
  function loadForms(then) {
    if (!adminView()) { ST.forms = 'na'; return; }
    fetchJson(FORMS_EXEC, { method: 'POST', body: JSON.stringify({ action: 'admin', token: token() }) }, 45000).then(function (d) {
      if (!d || !d.ok) throw new Error((d && d.error) || 'fail');
      FORMS = d.forms || [];
      if (then) { ST.forms = 'ok'; then(); } else loaded('forms', true);
    }).catch(function () { loaded('forms', false); });
  }

  /* ----- בונה טפסים: רויטל יוצרת טופס בעצמה (מיטל, 7.10.26) -----
     השדות הקבועים (בית ספר מ-64, שם מלא, מייל) נוספים תמיד בדף הטופס — כאן רק השאלות הנוספות.
     "כן / לא" נשמר כבחירה מרשימה עם שתי אפשרויות. הטיוטה נשמרת ב-NF עד היצירה. */
  var NF = null;
  var NF_TYPES = [['text', 'טקסט קצר'], ['textarea', 'טקסט ארוך'], ['select', 'בחירה מרשימה'], ['yesno', 'כן / לא']];
  var NF_RESERVED = ['חותמת זמן', 'מזהה פנייה', 'בית ספר', 'שם מלא', 'מייל', 'סטטוס', 'עודכן'];
  function nfReset() { NF = { title: '', intro: '', track: false, fields: [{ label: '', type: 'textarea', req: true, options: '', other: false }] }; }
  function newFormPage(force) {
    if ($('nfBox') && !force) return;   /* render() מכל מקור שנטען לא מוחק את מה שהוקלד */
    if (!NF) nfReset();
    var h = backLink() + '<div class="card head" id="nfBox"><h1>טופס חדש</h1><div class="meta">בכל טופס יש תמיד: <b>בית ספר</b> (בחירה מ-64), <b>שם מלא</b> ו<b>מייל לחזרה</b>. כאן מוסיפים את השאר.</div></div>' +
      '<div class="card nf"><label class="nfl">כותרת הטופס <span class="req">*</span><input id="nfTitle" maxlength="120" value="' + esc(NF.title) + '" placeholder="למשל: רישום ליום עיון רכזים"></label>' +
      '<label class="nfl">הסבר קצר שיופיע מתחת לכותרת<textarea id="nfIntro" maxlength="1000" rows="3">' + esc(NF.intro) + '</textarea></label></div>' +
      '<div class="card nf"><p class="eyebrow">' + I.doc + 'השאלות</p>' + NF.fields.map(function (f, i) {
        var sel = f.type === 'select';
        return '<div class="nfq" data-i="' + i + '"><div class="nfrow"><span class="nfn">' + (i + 1) + '</span>' +
          '<input class="nfLabel" maxlength="150" placeholder="השאלה, למשל: תפקיד" value="' + esc(f.label) + '">' +
          '<select class="nfType" aria-label="סוג התשובה">' + NF_TYPES.map(function (t) {
            return '<option value="' + t[0] + '"' + (f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
          (sel ? '<textarea class="nfOpts" rows="4" placeholder="אפשרות אחת בכל שורה">' + esc(f.options) + '</textarea>' : '') +
          '<div class="nfrow2"><label><input type="checkbox" class="nfReq"' + (f.req ? ' checked' : '') + '> חובה</label>' +
          (sel ? '<label><input type="checkbox" class="nfOther"' + (f.other ? ' checked' : '') + '> אפשרות "אחר" עם שדה כתיבה</label>' : '') +
          (NF.fields.length > 1 ? '<button type="button" class="linkbtn" data-nfdel="' + i + '">הסרת השאלה</button>' : '') + '</div></div>';
      }).join('') + '<button type="button" class="btn" data-nfadd>+ הוספת שאלה</button></div>' +
      '<div class="card nf"><label class="nfchk"><input type="checkbox" id="nfTrack"' + (NF.track ? ' checked' : '') + '><span><b>לעקוב מי לא מילא</b>' +
      '<small>בדף המעקב תופיע רשימת בתי הספר שטרם מילאו, עם העתקה ומייל למנהלים. מתאים לרישום שכל בתי הספר צריכים למלא.</small></span></label>' +
      '<div class="nferr" id="nfErr" role="alert"></div>' +
      '<div class="acts" style="margin-top:14px"><button type="button" class="btn primary" id="nfCreate">יצירת הטופס</button></div></div>';
    $('main').innerHTML = h;
  }
  function nfSync() {
    if (!$('nfBox') || !NF) return;
    NF.title = $('nfTitle').value; NF.intro = $('nfIntro').value; NF.track = $('nfTrack').checked;
    Array.prototype.forEach.call(document.querySelectorAll('.nfq'), function (q) {
      var f = NF.fields[+q.getAttribute('data-i')];
      if (!f) return;
      f.label = q.querySelector('.nfLabel').value;
      f.type = q.querySelector('.nfType').value;
      f.req = q.querySelector('.nfReq').checked;
      var o = q.querySelector('.nfOpts'); if (o) f.options = o.value;
      var ot = q.querySelector('.nfOther'); if (ot) f.other = ot.checked;
    });
  }
  function nfCreate() {
    nfSync();
    var err = '', seen = {}, fields = [];
    var title = NF.title.trim();
    if (!title) err = 'חסרה כותרת לטופס.';
    NF.fields.forEach(function (f, i) {
      var label = f.label.trim();
      if (err || !label) return;
      if (NF_RESERVED.indexOf(label) > -1) { err = 'השאלה "' + label + '" כבר קיימת בכל טופס — אין צורך להוסיף אותה.'; return; }
      if (seen[label]) { err = 'השאלה "' + label + '" מופיעה פעמיים.'; return; }
      seen[label] = 1;
      var x = { label: label, type: f.type, req: f.req };
      if (f.type === 'yesno') { x.type = 'select'; x.options = ['כן', 'לא']; }
      else if (f.type === 'select') {
        x.options = f.options.split('\n').map(function (o) { return o.trim(); }).filter(Boolean);
        x.other = f.other;
        if (!x.options.length) { err = 'בשאלה ' + (i + 1) + ' ("' + label + '") חסרות אפשרויות לבחירה.'; return; }
      }
      fields.push(x);
    });
    $('nfErr').textContent = err;
    if (err) return;
    var btn = $('nfCreate');
    btn.disabled = true; btn.textContent = 'יוצר את הטופס…';
    fPost({ action: 'createForm', title: title, intro: NF.intro.trim(), fields: fields, track: NF.track }).then(function (d) {
      NF = null;
      loadForms(function () {
        go('f:' + d.id);
        copy(FORM_URL + encodeURIComponent(d.id));
        toast('הטופס נוצר והקישור הועתק');
      });
    }, function () {
      btn.disabled = false; btn.textContent = 'יצירת הטופס';
      $('nfErr').textContent = 'היצירה לא הצליחה. נסי שוב בעוד רגע.';
    });
  }
  function fPost(body) {
    body.token = token();
    return fetchJson(FORMS_EXEC, { method: 'POST', body: JSON.stringify(body) }, 45000).then(function (d) {
      if (!d || !d.ok) throw new Error((d && d.error) || 'fail');
      return d;
    });
  }
  function fById(id) { return FORMS.filter(function (f) { return f.id === id; })[0] || null; }
  function fIsDone(r) { return String(r['סטטוס']) === F_DONE; }
  function fOpenN(f) { return fIsG(f) ? 0 : (f.rows || []).filter(function (r) { return !fIsDone(r); }).length; }
  /* טופס גוגל מחובר (src=gform): השורות = לשונית התשובות כמו שהיא. מזהים עמודות לפי שם השאלה */
  function fIsG(f) { return f.src === 'gform'; }
  function fCol(f, re) { return (f.head || []).filter(function (h) { return re.test(h); })[0] || ''; }
  function fSchoolOf(f, r) {
    if (!fIsG(f)) return String(r['בית ספר'] || '').trim();
    return String(r[fCol(f, /בית הספר|ביה"ס|ביה״ס|בית ספר/)] || '').trim();
  }
  function fNameOf(f, r) {
    if (!fIsG(f)) return String(r['שם מלא'] || '').trim();
    var a = fCol(f, /^שם פרטי/), b = fCol(f, /^שם משפחה/);
    if (a) return (String(r[a] || '').trim() + ' ' + String(r[b] || '').trim()).trim();
    return String(r[fCol(f, /^שם (המנהל|מלא)|^שם$/)] || '').trim();
  }
  function fPhoneNorm(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('972') === 0) d = '0' + d.slice(3);
    if (d.length === 9 && d.charAt(0) === '5') d = '0' + d;
    return d;
  }
  function fPhoneOf(f, r) { var c = fCol(f, /פלאפון|נייד|טלפון/); return c ? fPhoneNorm(r[c]) : ''; }
  /* מי שנרשם פעמיים נספר פעם אחת — לפי נייד, ואם אין נייד לפי שם + בית ספר. החדשים למעלה */
  function fRegs(f) {
    var seen = {}, out = [];
    (f.rows || []).slice().reverse().forEach(function (r) {
      var k = fPhoneOf(f, r) || (fNameOf(f, r) + '|' + SN.canon(fSchoolOf(f, r)));
      if (seen[k]) return;
      seen[k] = 1; out.push(r);
    });
    return out;
  }
  function fNavCount() {
    if (ST.forms !== 'ok') return '';
    var n = 0;
    FORMS.forEach(function (f) { if (f.open) n += fOpenN(f); });
    return n ? String(n) : '';
  }
  /* 'yyyy-MM-ddTHH:mm' → '7.10.26 · 14:30' */
  function fDate(v, dayOnly) {
    var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/);
    if (!m) return String(v || '');
    var d = (+m[3]) + '.' + (+m[2]) + '.' + m[1].slice(2);
    return dayOnly || !m[4] ? d : d + ' · ' + m[4];
  }
  /* תוכן הפנייה — השדה הארוך הראשון (למשל "מהות התקלה") */
  function fMainField(f) { return (f.fields || []).filter(function (x) { return x.type === 'textarea'; })[0] || null; }
  function fRoleOf(f, r) {
    var x = (f.fields || []).filter(function (y) { return y.type === 'select'; })[0];
    return x ? String(r[x.label] || '') : '';
  }

  /* קישורים פתוחים (8.10.26): המבט האישי במנור + הטפסים הפתוחים שנשלחים לבתי הספר. גם למפקחים */
  function openLinks() {
    var mv = myMenorView(), h = '<div class="card"><p class="eyebrow">' + I.ext + 'קישורים פתוחים</p><div class="tiles">';
    if (mv) h += '<div class="tile ftile">' + I.chart + '<span class="ftx"><b class="fttl">המבט שלי במנור</b><small>' +
      (adminView() ? 'המבט הארצי' : 'המורים בבתי הספר שלך: רישום, השתלמות ונוכחות במפגשים') + ' · הכניסה בקוד שנשלח למייל · קישור אישי, לא להעביר</small>' +
      '<span class="fbt"><a class="btn sm primary" href="' + esc(mv) + '" target="_blank" rel="noopener">' + I.ext + 'פתיחה</a></span></span></div>';
    OPEN_LINKS.forEach(function (l, i) {
      LISTS['olink' + i] = l[2];
      h += '<div class="tile ftile">' + I.doc + '<span class="ftx"><b class="fttl">' + esc(l[0]) + '</b><small>' + esc(l[1]) + '</small>' +
        '<span class="fbt"><a class="btn sm" href="' + esc(l[2]) + '" target="_blank" rel="noopener">' + I.ext + 'פתיחה</a>' +
        '<button type="button" class="btn sm" data-copy="olink' + i + '">' + I.copy + 'העתקת הקישור</button>' + olCount(i) + '</span></span></div>';
    });
    return h + '</div></div>' + olTrack();
  }
  /* מצב בית ספר אחד מול קישור פתוח: ok = מילאו, t = פירוט */
  function olOne(k, r) {
    if (k === 'nispach') {
      if (!r.nispach || !r.nispach.submitted) return { ok: false, t: 'לא הוגש' };
      return { ok: true, t: r.nispach.missing.length ? 'חסרים: ' + r.nispach.missing.map(shortRole).join(', ') : '' };
    }
    if (k === 'bs') {
      if (!r.bs) return { ok: false, t: 'לא הוגשה' };
      var st = String(r.bs.status || '');
      if (st.indexOf('נדח') > -1 || st.indexOf('הוחזר') > -1) return { ok: false, t: st + ' · צריך להגיש מחדש' };
      return { ok: true, t: st.indexOf('ממתין') > -1 ? (adminView() ? 'ממתינה לאישור המפקח.ת' : 'ממתינה לאישורך') : st };
    }
    if (k === 'rg') {
      var no = WS.filter(function (w) { return !(Number(r.rg && r.rg[w[0]]) > 0); }).map(function (w) { return w[1]; });
      if (no.length === WS.length) return { ok: false, t: 'לא נרשם אף אחד' };
      return { ok: true, t: no.length ? 'לא נרשמו ל: ' + no.join(', ') : '' };
    }
    if (!r.menor || !r.menor.t) return { ok: false, t: 'אין מורים רשומים לבית הספר' };
    return r.menor.r < r.menor.t ? { ok: false, t: (r.menor.t - r.menor.r) + ' מתוך ' + r.menor.t + ' מורים טרם נרשמו' } : { ok: true, t: 'כל ' + r.menor.t + ' המורים' };
  }
  function olStatus(i) {
    var k = OL_TRACK[i][0], done = [], miss = [];
    SCHOOLS.forEach(function (s) { var r = BY[s.name], x = olOne(k, r); (x.ok ? done : miss).push({ r: r, t: x.t }); });
    return { done: done, miss: miss, all: SCHOOLS.length };
  }
  function olCount(i) {
    if (ST[OL_TRACK[i][0]] !== 'ok') return '';
    var t = olStatus(i);
    return '<button type="button" class="btn sm" data-olt="' + i + '">' + I.chart + 'מילאו ' + t.done.length + ' מתוך ' + t.all + '</button>';
  }
  function olLi(z) {
    return '<li><button type="button" data-go="s:' + esc(z.r.s.semel) + '">' + esc(z.r.s.name) + '<span>' + esc(z.t || '') + '</span></button></li>';
  }
  /* תזכורת למנהלים שטרם מילאו: טיוטה מהמייל של מי שלוחץ, המנהלים ב-bcc, הקישור בגוף ההודעה */
  function olMail(i, list, id) {
    if (ST.contacts !== 'ok') return '';
    var bcc = [], n = 0;
    list.forEach(function (z) { var m = principalOf(z.r).mails; if (m.length) { n++; bcc = bcc.concat(m); } });
    if (!n) return '';
    var me = ($('meName').textContent || '').trim(), what = OL_TRACK[i][1], url = OPEN_LINKS[i][2];
    var text = 'שלום רב,\n\nתזכורת קטנה: לפי הנתונים אצלנו, עדיין חסר בבית הספר שלכם ' + what + '.\nהקישור: ' + url +
      '\n\nאם כבר השלמתם, תודה רבה, ואפשר להתעלם מההודעה.\n\nבתודה,\n' + me;
    var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">' +
      'שלום רב,<br><br>תזכורת קטנה: לפי הנתונים אצלנו, עדיין חסר בבית הספר שלכם ' + esc(what) + '.<br>' +
      '<a href="' + esc(url) + '">' + esc(OPEN_LINKS[i][0].split(' · ')[0]) + ' · לחצו כאן</a><br><br>' +
      'אם כבר השלמתם, תודה רבה, ואפשר להתעלם מההודעה.<br><br>בתודה,<br>' + esc(me) + '</div>';
    return mailBtn(id + 'm', { to: [], bcc: cleanMails(bcc), subject: 'תזכורת · ' + OPEN_LINKS[i][0].split(' · ')[0], text: text, html: html },
      'תזכורת ל-' + n + ' מנהלים');
  }
  /* מקטע מעקב לכל קישור: טרם מילאו (העתקה + תזכורת; באדמין לפי מפקח.ת) ואחריו מילאו */
  function olTrack() {
    var h = '', multi = adminView() && supNames().length > 1;
    OL_TRACK.forEach(function (o, i) {
      var title = 'מעקב · ' + OPEN_LINKS[i][0].split(' · ')[0];
      if (ST[o[0]] !== 'ok') { h += sec('olt' + i, I.chart, title, '', pending(o[0])); return; }
      var t = olStatus(i), groups = {}, body = '';
      t.miss.forEach(function (z) { (multi ? supsOf(z.r.s) : ['']).forEach(function (n) { (groups[n] = groups[n] || []).push(z); }); });
      if (!t.miss.length) body += '<div class="empty">כל בתי הספר מילאו.</div>';
      else body += '<p class="eyebrow">טרם מילאו · ' + t.miss.length + ' מתוך ' + t.all + '</p>';
      Object.keys(groups).sort(function (a, b) { return groups[b].length - groups[a].length || a.localeCompare(b, 'he'); }).forEach(function (n, g) {
        var list = groups[n], id = 'olm' + i + '_' + g;
        LISTS[id] = list.map(function (z) { var p = principalOf(z.r); return z.r.s.name + (p.name ? ' · ' + p.name : '') + (z.t ? ' — ' + z.t : ''); }).join('\n');
        body += (n ? '<p class="eyebrow ol-sup">' + esc(n) + ' · ' + list.length + '</p>' : '') +
          '<div class="acts ol-acts"><button type="button" class="btn" data-copy="' + id + '">' + I.copy + 'העתקת הרשימה</button>' + olMail(i, list, id) + '</div>' +
          '<ul class="list">' + list.map(olLi).join('') + '</ul>';
      });
      if (t.done.length) body += '<p class="eyebrow ol-sup">מילאו · ' + t.done.length + '</p><ul class="list">' + t.done.map(olLi).join('') + '</ul>';
      h += sec('olt' + i, I.chart, title, tag(t.miss.length ? 'warn' : 'ok', 'מילאו ' + t.done.length + ' מתוך ' + t.all), body);
    });
    return h;
  }
  function formsPage() {
    if (!adminView()) {
      $('main').innerHTML = '<div class="card head"><h1>טפסים וקישורים</h1><div class="meta">הקישורים הפתוחים שאפשר לשלוח למנהלים ולבעלי התפקידים, והמבט שלך במנור.</div></div>' + openLinks();
      return;
    }
    var h = '<div class="card head"><h1>טפסים פעילים</h1><div class="meta">טפסי רישום ודיווח זמניים. טופס שנסגר עובר לארכיון, והפניות שלו נשמרות.</div>' +
      '<div class="acts" style="margin-top:12px"><button type="button" class="btn primary" data-go="N">+ טופס חדש</button></div></div>' + openLinks();
    if (ST.forms !== 'ok') { $('main').innerHTML = h + '<div class="card">' + pending('forms') + '</div>'; return; }
    var open = FORMS.filter(function (f) { return f.open; }), closed = FORMS.filter(function (f) { return !f.open; });
    h += '<div class="card"><p class="eyebrow">' + I.doc + 'טפסים פתוחים</p>' +
      (open.length ? '<div class="tiles">' + open.map(fTile).join('') + '</div>' : '<div class="empty">אין כרגע טפסים פתוחים.</div>') + '</div>';
    if (closed.length) {
      h += '<details class="card sec" data-k="farch"' + (OPENSEC.farch ? ' open' : '') + '><summary><span class="st">' + I.doc + 'ארכיון</span><span class="sum">' +
        (closed.length === 1 ? 'טופס סגור אחד' : closed.length + ' טפסים סגורים') + '</span>' + I.car + '</summary>' +
        '<div class="sb"><div class="tiles">' + closed.map(fTile).join('') + '</div></div></details>';
    }
    $('main').innerHTML = h;
  }
  /* אריח = כותרת + שני כפתורים: הטופס עצמו (נפתח בלשונית חדשה) ודף המעקב (מיטל, 7.10.26) */
  function fTile(f) {
    var n = (f.rows || []).length, o = fOpenN(f), g = fIsG(f);
    var link = g ? (f.link || '') : FORM_URL + encodeURIComponent(f.id);
    return '<div class="tile ftile">' + I.doc + '<span class="ftx"><button type="button" class="fttl" data-go="f:' + esc(f.id) + '">' + esc(f.title) + '</button><small>' +
      (g ? (f.error ? 'אין גישה לגיליון' : 'טופס גוגל · ' + fRegs(f).length + ' נרשמו') :
        (f.track === 'schools' ? 'מילאו ' + fFilled(f).n + ' מתוך ' + SCHOOLS.length + ' · ' : '') +
        (n ? n + ' פניות' + (o ? ' · ' + o + ' פתוחות' : ' · כולן טופלו') : 'אין פניות עדיין')) +
      (f.open ? ' · נפתח ' + esc(fDate(f.opened, true)) : (f.closed ? ' · נסגר ' + esc(fDate(f.closed, true)) : '')) + '</small>' +
      '<span class="fbt">' + (link ? '<a class="btn sm" href="' + esc(link) + '" target="_blank" rel="noopener">' + I.ext + 'הטופס</a>' : '') +
      '<button type="button" class="btn sm primary" data-go="f:' + esc(f.id) + '">' + I.chart + 'מעקב</button></span></span></div>';
  }
  /* בתי הספר שמילאו (לפי השם האחיד) — לטפסים עם מעקב */
  function fFilled(f) {
    var set = {}, n = 0;
    (f.rows || []).forEach(function (r) { set[SN.canon(fSchoolOf(f, r))] = 1; });
    SCHOOLS.forEach(function (s) { if (set[s.name]) n++; });
    return { set: set, n: n };
  }
  /* "טרם מילאו" — מקופל, עם העתקה ומייל למנהלים (עותק מוסתר) */
  function fMissing(f) {
    var fl = fFilled(f), miss = SCHOOLS.filter(function (s) { return !fl.set[s.name]; });
    if (!miss.length) return '<div class="card"><p class="eyebrow">' + I.check + 'מעקב</p><div class="empty">כל ' + SCHOOLS.length + ' בתי הספר מילאו.</div></div>';
    LISTS.formMiss = ['בית ספר\tמפקח.ת'].concat(miss.map(function (s) { return s.name + '\t' + supsOf(s).join(', '); })).join('\n');
    var link = fIsG(f) && f.link ? f.link : FORM_URL + encodeURIComponent(f.id), mailPart = '';
    if (ST.contacts === 'ok') {
      var bcc = [], noMail = 0;
      miss.forEach(function (s) { var m = principalOf(BY[s.name]).mails; if (m.length) bcc = bcc.concat(m); else noMail++; });
      var me = ($('meName').textContent || '').trim();
      var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">שלום,<br><br>' +
        'עוד לא קיבלנו מבית הספר שלכם את "' + esc(f.title) + '".<br>אפשר למלא כאן: <a href="' + esc(link) + '" dir="ltr">' + esc(link) + '</a><br><br>תודה,<br>' + esc(me) + '</div>';
      var text = 'שלום,\n\nעוד לא קיבלנו מבית הספר שלכם את "' + f.title + '".\nאפשר למלא כאן: ' + link + '\n\nתודה,\n' + me;
      mailPart = mailBtn('fmiss-' + f.id, { to: [], bcc: cleanMails(bcc), subject: 'תזכורת · ' + f.title, html: html, text: text }, 'מייל למנהלים (' + (miss.length - noMail) + ')') +
        (noMail ? '<span class="small">' + noMail + ' בלי מייל של מנהל.ת בגיליון אנשי הקשר</span>' : '');
    } else mailPart = '<span class="small">' + (ST.contacts === 'load' ? 'טוען את אנשי הקשר…' : 'אנשי הקשר לא נטענו — אין כרגע מייל למנהלים') + '</span>';
    return sec('fmiss', I.check, fIsG(f) ? 'טרם נרשמו' : 'טרם מילאו', tag('warn', miss.length + ' בתי ספר') + (fIsG(f) ? ' · נרשמו ' : ' · מילאו ') + fl.n + ' מתוך ' + SCHOOLS.length,
      '<div class="acts" style="margin-bottom:12px"><button type="button" class="btn" data-copy="formMiss">' + I.copy + 'העתקת הרשימה</button>' + mailPart + '</div>' +
      '<ul class="list">' + miss.map(function (s) {
        return '<li><button type="button" data-go="s:' + esc(s.semel) + '">' + esc(s.name) + '<span>' + esc(supsOf(s).join(' · ')) + '</span></button></li>';
      }).join('') + '</ul>');
  }

  function formPage(id) {
    var f = fById(id);
    if (ST.forms !== 'ok' || !f) {
      $('main').innerHTML = backLink() + '<div class="card">' + (ST.forms === 'ok' ? '<div class="empty">הטופס לא נמצא.</div>' : pending('forms')) + '</div>';
      return;
    }
    if (fIsG(f)) return gFormPage(f);
    MAILS = {};
    var rows = (f.rows || []).slice().reverse();   /* החדשות למעלה */
    var o = fOpenN(f), done = rows.length - o;
    var shown = rows.filter(function (r) { return FFILT === 'all' || (FFILT === 'done') === fIsDone(r); });
    var link = FORM_URL + encodeURIComponent(f.id);
    LISTS.formLink = link;
    LISTS.form = fTsv(f, shown);
    var h = backLink() + '<div class="card head"><h1>' + esc(f.title) + '</h1><div class="meta">' +
      (f.open ? tag('ok', 'פתוח') + ' · נפתח ' + esc(fDate(f.opened, true)) : tag('warn', 'סגור') + (f.closed ? ' · נסגר ' + esc(fDate(f.closed, true)) : '')) +
      ' · <b>' + rows.length + '</b> פניות · <b>' + o + '</b> פתוחות</div>' +
      '<div class="views"><div class="seg" role="group" aria-label="סינון">' +
      [['open', 'פתוחות (' + o + ')'], ['done', 'טופלו (' + done + ')'], ['all', 'הכול (' + rows.length + ')']].map(function (b) {
        return '<button type="button" data-ffilt="' + b[0] + '" aria-pressed="' + (FFILT === b[0]) + '">' + b[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="acts"><button type="button" class="btn" data-copy="formLink">' + I.copy + 'העתקת הקישור לטופס</button>' +
      '<a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">' + I.ext + 'פתיחת הטופס</a>' +
      (shown.length ? '<button type="button" class="btn" data-copy="form">' + I.copy + 'העתקה לאקסל</button>' : '') +
      '<button type="button" class="btn" data-fopen="' + (f.open ? '0' : '1') + '" data-fid="' + esc(f.id) + '">' + (f.open ? 'סגירת הטופס' : 'פתיחה מחדש') + '</button>' +
      (f.open ? '' : '<button type="button" class="btn fdel" data-fdel="' + esc(f.id) + '">מחיקת הטופס</button>') +
      '</div></div></div>';
    if (f.track === 'schools') h += fMissing(f);
    h += shown.length ? shown.map(function (r) { return fItem(f, r); }).join('')
      : '<div class="card"><div class="empty">' + (FFILT === 'open' ? (rows.length ? 'כל הפניות טופלו.' : 'עוד לא הגיעו פניות.') : 'אין פניות להצגה.') + '</div></div>';
    $('main').innerHTML = h;
  }
  function fItem(f, r) {
    var done = fIsDone(r), rid = String(r['מזהה פנייה'] || ''), role = fRoleOf(f, r);
    var sum = esc(r['שם מלא']) + (role ? ' · ' + esc(role) : '') + ' · ' + esc(fDate(r['חותמת זמן'])) + ' ' + (done ? tag('ok', F_DONE) : tag('warn', F_OPEN));
    var body = (f.fields || []).filter(function (x) { return x.type !== 'select'; }).map(function (x) {
      return '<div class="fv"><span>' + esc(x.label) + '</span><div>' + esc(r[x.label]).replace(/\n/g, '<br>') + '</div></div>';
    }).join('') +
      '<div class="small">' + esc(r['שם מלא']) + (role ? ' · ' + esc(role) : '') + ' · ' + mailA(r['מייל']) +
      (done && r['עודכן'] ? ' · סומן כטופל ' + esc(fDate(r['עודכן'])) : '') + '</div>' +
      '<div class="acts" style="margin-top:12px">' + mailBtn('fm-' + rid, fReplyMail(f, r), 'מענה במייל') +
      '<button type="button" class="btn" data-fst="' + (done ? F_OPEN : F_DONE) + '" data-fid="' + esc(f.id) + '" data-rid="' + esc(rid) + '">' +
      (done ? 'החזרה לפתוח' : I.check + 'סימון כטופל') + '</button></div>';
    return sec('f-' + rid, I.doc, r['בית ספר'], sum, body);
  }
  function fReplyMail(f, r) {
    var me = ($('meName').textContent || '').trim(), name = String(r['שם מלא'] || '').trim();
    var mf = fMainField(f), said = mf ? String(r[mf.label] || '').trim() : '', day = fDate(r['חותמת זמן'], true);
    var hello = 'שלום' + (name ? ' ' + name : '') + ',';
    var html = '<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#16203c">' +
      esc(hello) + '<br><br>תודה על הפנייה מ-' + esc(day) + ' (' + esc(f.title) + ').' +
      (said ? '<div style="margin:8px 0;padding:8px 12px;border-right:3px solid #c9d6ff;background:#f6f8fd;color:#3d4a70">' + esc(said).replace(/\n/g, '<br>') + '</div>' : '<br>') +
      '<br><br>בברכה,<br>' + esc(me) + '</div>';
    var text = hello + '\n\nתודה על הפנייה מ-' + day + ' (' + f.title + ').' + (said ? '\n\n> ' + said.replace(/\n/g, '\n> ') : '') +
      '\n\n\n\nבברכה,\n' + me;
    return { to: cleanMails([r['מייל']]), subject: 'בנוגע לפנייה שלך · ' + f.title, html: html, text: text };
  }
  function fTsv(f, rows) {
    var head = (f.head || []).filter(function (k) { return k !== 'מזהה פנייה'; });
    function cell(v) { return String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim(); }
    return [head.join('\t')].concat(rows.map(function (r) {
      return head.map(function (k) { return cell(/^(חותמת זמן|עודכן)$/.test(k) ? fDate(r[k]) : r[k]); }).join('\t');
    })).join('\n');
  }
  function fSetStatus(id, rid, status) {
    var f = fById(id), r = f && (f.rows || []).filter(function (x) { return String(x['מזהה פנייה']) === rid; })[0];
    if (!r) return;
    var prev = r['סטטוס'], prevUp = r['עודכן'];
    r['סטטוס'] = status;
    r['עודכן'] = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    side(); render();
    fPost({ action: 'setStatus', id: id, rid: rid, status: status }).then(function () {
      toast(status === F_DONE ? 'סומן כטופל' : 'הוחזר לפתוח');
    }, function () {
      r['סטטוס'] = prev; r['עודכן'] = prevUp;
      side(); render();
      toast('השמירה לא הצליחה. נסי שוב');
    });
  }
  function fSetOpen(id, open) {
    var f = fById(id);
    if (!f) return;
    if (!open && !window.confirm('לסגור את הטופס "' + f.title + '"?\nמי שייכנס לקישור יראה "הטופס נסגר". הפניות נשמרות, והטופס עובר לארכיון.')) return;
    fPost({ action: 'setOpen', id: id, open: open }).then(function (d) {
      if (d.warn === 'gform') window.alert('בבית הטופס ' + (open ? 'נפתח' : 'נסגר') + ', אבל לא הצלחתי ' + (open ? 'לפתוח' : 'לסגור') + ' את טופס הגוגל עצמו. צריך לעשות את זה ידנית בטופס (תגובות ← מקבל תגובות).');
      f.open = open;
      if (open) f.closed = ''; else f.closed = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
      toast(open ? 'הטופס נפתח מחדש' : 'הטופס נסגר');
      side(); render();
    }, function () { toast('הפעולה לא הצליחה. נסי שוב'); });
  }
  /* ----- דף מעקב לטופס גוגל מחובר: מי נרשם (בלי כפילויות) + טרם נרשמו (בתי ספר / בנות שירות) ----- */
  var FOUT = [];
  function gFormPage(f) {
    MAILS = {};
    var regs = fRegs(f), dup = (f.rows || []).length - regs.length;
    var nameC = fCol(f, /^שם/), skip = { 'חותמת זמן': 1 };
    LISTS.formLink = f.link || '';
    LISTS.form = [(f.head || []).join('\t')].concat(regs.map(function (r) {
      return (f.head || []).map(function (k) { return String(r[k] == null ? '' : (k === 'חותמת זמן' ? fDate(r[k]) : r[k])).replace(/[\t\r\n]+/g, ' ').trim(); }).join('\t');
    })).join('\n');
    var h = backLink() + '<div class="card head"><h1>' + esc(f.title) + '</h1><div class="meta">' +
      (f.open ? tag('ok', 'פתוח') : tag('warn', 'סגור')) + ' · טופס גוגל · <b>' + regs.length + '</b> נרשמו' +
      (dup ? ' · ' + dup + (dup === 1 ? ' הרשמה כפולה לא נספרה' : ' הרשמות כפולות לא נספרו') : '') + '</div>' +
      '<div class="views"><div class="acts">' +
      (f.link ? '<button type="button" class="btn" data-copy="formLink">' + I.copy + 'העתקת הקישור לטופס</button>' +
        '<a class="btn" href="' + esc(f.link) + '" target="_blank" rel="noopener">' + I.ext + 'פתיחת הטופס</a>' : '') +
      (regs.length ? '<button type="button" class="btn" data-copy="form">' + I.copy + 'העתקה לאקסל</button>' : '') +
      '<button type="button" class="btn" data-fopen="' + (f.open ? '0' : '1') + '" data-fid="' + esc(f.id) + '">' + (f.open ? 'סגירת הטופס' : 'פתיחה מחדש') + '</button>' +
      (f.open ? '' : '<button type="button" class="btn fdel" data-fdel="' + esc(f.id) + '">מחיקת הטופס</button>') +
      '</div></div></div>';
    if (f.error) {
      $('main').innerHTML = h + '<div class="card"><div class="empty">אין גישה לגיליון התשובות של הטופס. צריך לשתף אותו עם meytalp@bethaarava.ort.org.il.</div></div>';
      return;
    }
    if (f.track === 'schools') h += fMissing(f);
    else if (f.track === 'sherut') h += fSherutTrack(f, regs);
    h += '<div class="card"><p class="eyebrow">' + I.users + 'מי נרשם (' + regs.length + ')</p>' + (regs.length ? '' : '<div class="empty">עוד אין נרשמים.</div>') + '</div>';
    h += regs.map(function (r, i) {
      var sch = fSchoolOf(f, r), c = SN.canon(sch);
      var body = (f.head || []).filter(function (k) { return !skip[k] && k !== nameC && String(r[k] == null ? '' : r[k]).trim(); }).map(function (k) {
        return '<div class="fv"><span>' + esc(k) + '</span><div>' + esc(r[k]).replace(/\n/g, '<br>') + '</div></div>';
      }).join('');
      return sec('g-' + f.id + '-' + i, I.users, fNameOf(f, r) || '—', esc(BY[c] ? c : sch) + ' · ' + esc(fDate(r['חותמת זמן'])), body);
    }).join('');
    $('main').innerHTML = h;
  }
  /* בנות שירות: ההתאמה לפי נייד מול הרשימה שבבית (admin-sherut) */
  function fSherutTrack(f, regs) {
    if (ST.sherut !== 'ok') return '<div class="card">' + pending('sherut') + '</div>';
    var regPh = {}, all = [], listPh = {};
    regs.forEach(function (r) { var p = fPhoneOf(f, r); if (p) regPh[p] = 1; });
    SCHOOLS.forEach(function (s) {
      (BY[s.name].sherut || []).forEach(function (row) {
        var p = fPhoneNorm(row['נייד'] || row['e164']);
        all.push({ s: s, name: String(row['שם'] || ''), ph: p });
        if (p) listPh[p] = 1;
      });
    });
    var miss = all.filter(function (x) { return !x.ph || !regPh[x.ph]; });
    FOUT = regs.filter(function (r) { var p = fPhoneOf(f, r); return p && !listPh[p]; }).map(function (r) {
      return { name: fNameOf(f, r), phone: fPhoneOf(f, r), raw: fSchoolOf(f, r) };
    });
    LISTS.formMiss = ['שם\tבית ספר\tנייד'].concat(miss.map(function (x) { return x.name + '\t' + x.s.name + '\t' + x.ph; })).join('\n');
    var h = miss.length
      ? sec('fmiss', I.check, 'טרם נרשמו', tag('warn', miss.length + ' בנות שירות') + ' · נרשמו ' + (all.length - miss.length) + ' מתוך ' + all.length,
        '<div class="acts" style="margin-bottom:12px"><button type="button" class="btn" data-copy="formMiss">' + I.copy + 'העתקת שמות וניידים</button></div>' +
        '<ul class="list">' + miss.map(function (x) {
          return '<li><span class="li"><b>' + esc(x.name) + '</b><span>' + esc(x.s.name) + (x.ph ? ' · ' + telA(x.ph) : '') + '</span></span></li>';
        }).join('') + '</ul>')
      : '<div class="card"><p class="eyebrow">' + I.check + 'מעקב</p><div class="empty">כל ' + all.length + ' בנות השירות נרשמו.</div></div>';
    if (FOUT.length) {
      var opts = SCHOOLS.map(function (s) { return s.name; }).sort();
      h += sec('fout', I.users, 'נרשמו ולא ברשימת בנות השירות', FOUT.length + ' נרשמות',
        '<div class="small" style="margin:0 0 10px">הנייד שלהן לא נמצא ברשימה. בוחרים בית ספר ולוחצים "הוספה לרשימה". הן יופיעו מעכשיו בבית ובאדמין המוסדות.</div>' +
        '<ul class="list">' + FOUT.map(function (x, i) {
          var c = SN.canon(x.raw);
          return '<li class="foutli"><span><b>' + esc(x.name) + '</b> · ' + esc(x.raw) + ' · <span dir="ltr">' + esc(x.phone) + '</span></span>' +
            '<span class="foutact"><select id="fosch' + i + '" aria-label="בית ספר"><option value="">בחרו בית ספר</option>' + opts.map(function (n) {
              return '<option' + (n === c ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="btn sm primary" data-foadd="' + i + '">הוספה לרשימה</button></span></li>';
        }).join('') + '</ul>');
    }
    return h;
  }
  function fAddSherut(i) {
    var x = FOUT[i], school = $('fosch' + i) && $('fosch' + i).value;
    if (!x) return;
    if (!school || !BY[school]) { toast('צריך לבחור בית ספר'); return; }
    var semel = String(BY[school].s.semel);
    fPost({ action: 'addSherut', name: x.name, phone: x.phone, school: school, semel: semel }).then(function () {
      (BY[school].sherut = BY[school].sherut || []).push({ 'בית ספר': school, 'שם': x.name, 'נייד': x.phone.slice(0, 3) + '-' + x.phone.slice(3), 'e164': '972' + x.phone.slice(1) });
      toast(x.name + ' נוספה לרשימה');
      render();
    }, function () { toast('ההוספה לא הצליחה. נסי שוב'); });
  }

  /* מחיקה — רק טופס סגור. בשרת ההגדרה עוברת ללשונית "נמחקו" והפניות נשמרות בלשונית מוסתרת (אפשר לשחזר) */
  function fDelete(id) {
    var f = fById(id);
    if (!f || f.open) return;
    var n = (f.rows || []).length;
    if (!window.confirm('למחוק את הטופס "' + f.title + '"?\n' + (n === 1 ? 'פנייה אחת תוסר מהבית. ' : (n ? n + ' פניות יוסרו מהבית. ' : '')) +
      'הטופס ייעלם מהרשימה ומהארכיון. הנתונים נשמרים בגיליון, ומיטל יכולה לשחזר במקרה הצורך.')) return;
    fPost({ action: 'deleteForm', id: id }).then(function () {
      FORMS = FORMS.filter(function (x) { return x.id !== id; });
      toast('הטופס נמחק');
      go('F');
    }, function () { toast('המחיקה לא הצליחה. נסי שוב'); });
  }
  /* דשבורד — שורה מרוכזת אחת, רק כשיש טופס פתוח */
  function dashForms() {
    if (!adminView() || ST.forms !== 'ok') return '';
    var open = FORMS.filter(function (f) { return f.open; });
    if (!open.length) return '';
    var n = 0;
    open.forEach(function (f) { n += fOpenN(f); });
    return '<div class="card" id="dashForms"><h2 class="h2">טפסים פעילים</h2><div class="sumrow">' +
      '<button type="button" class="sumh" data-go="F">' + (n ? n + ' פניות פתוחות' : 'אין פניות פתוחות') + ' · ' +
      (open.length === 1 ? 'טופס פתוח אחד' : open.length + ' טפסים פתוחים') + ' ←</button><div class="gc">' +
      open.map(function (f) {
        if (fIsG(f)) return '<button type="button" class="chip ok" data-go="f:' + esc(f.id) + '">' + esc(f.title) + ' · ' + fRegs(f).length + ' נרשמו</button>';
        var o = fOpenN(f);
        return '<button type="button" class="chip ' + (o ? 'warn' : 'ok') + '" data-go="f:' + esc(f.id) + '">' + esc(f.title) + ' · ' + o + '</button>';
      }).join('') + '</div></div></div>';
  }
  /* עמוד בית ספר (סקירה) — הפניות של בית הספר מכל הטפסים */
  function schoolForms(s) {
    if (!adminView() || ST.forms !== 'ok') return '';
    var items = [];
    FORMS.forEach(function (f) {
      (fIsG(f) ? fRegs(f) : (f.rows || [])).forEach(function (r) { if (SN.canon(fSchoolOf(f, r)) === s.name) items.push({ f: f, r: r }); });
    });
    if (!items.length) return '';
    items.sort(function (a, b) { return String(b.r['חותמת זמן']).localeCompare(String(a.r['חותמת זמן'])); });
    return '<div class="card"><p class="eyebrow">' + I.doc + 'בטפסים הפעילים</p><ul class="list">' + items.map(function (z) {
      return '<li><button type="button" data-go="f:' + esc(z.f.id) + '">' + esc(z.f.title) + ' · ' + esc(fNameOf(z.f, z.r)) +
        '<span>' + esc(fDate(z.r['חותמת זמן'], true)) + ' · ' + (fIsG(z.f) ? 'נרשם.ה' : (fIsDone(z.r) ? F_DONE : F_OPEN)) + '</span></button></li>';
    }).join('') + '</ul></div>';
  }

  /* ===== אירועים ===== */
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d && d.classList && d.classList.contains('sec')) {
      OPENSEC[d.getAttribute('data-k')] = d.open;
      /* מדידה: מקטע מקופל שנפתח, בתוך העמוד שבו הוא נמצא */
      var st = d.open && CUR !== 'U' && d.querySelector('summary .st');
      if (st && st.textContent.trim()) track('sec', pageLabel().split(' · ')[0] + ' › ' + st.textContent.trim().slice(0, 50));
    }
    if (d && d.classList && d.classList.contains('rsm-meg')) RSM_OPEN = d.open;
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var ry = t.closest('[data-rsmy]');
    if (ry) { rsmPick(ry); return; }
    var cb = t.closest('[data-cal]');
    if (cb) {
      var ck = cb.getAttribute('data-cal');
      if (ck === 'get') { cb.disabled = true; calLink(false); }
      else if (ck === 'reset') { if (confirm('להחליף את הקישור? היומן שכבר מחובר יתרוקן, וצריך לחבר מחדש.')) calLink(true).then(function () { if (CALT) toast('נוצר קישור חדש'); }); }
      else if (ck === 'copy') {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(CALT).then(function () { toast('הקישור הועתק'); }, function () { prompt('להעתקה:', CALT); });
        else prompt('להעתקה:', CALT);
      }
      return;
    }
    var mp = t.closest('[data-mefpick]');
    if (mp) { try { localStorage.setItem('mefakeach.school', mp.getAttribute('data-mefpick')); } catch (err) {} return; }
    /* לפני data-go: כפתור שמסנן ואז עובר לרשימה */
    var sd = t.closest('[data-saldoc]');
    if (sd) { e.preventDefault(); openSalDoc(sd.getAttribute('data-saldoc')); return; }
    var ss = t.closest('[data-salsum]');
    if (ss) { e.preventDefault(); salSum(ss.getAttribute('data-salsum')); return; }
    var rp = t.closest('[data-reply]');
    if (rp) { e.preventDefault(); replyOpen(rp.getAttribute('data-reply')); return; }
    /* צ׳ק ליסט ביקור */
    /* תוכנית עבודה */
    var plg = t.closest('[data-plgen]');
    if (plg) { planGen(plg.getAttribute('data-plgen')); return; }
    var pls = t.closest('[data-plsubmit]');
    if (pls) { if (confirm('להגיש את תוכנית העבודה? אחרי ההגשה אפשר לפתוח אותה שוב לעריכה.')) planSave(pls.getAttribute('data-plsubmit'), 'submitted'); return; }
    var plo = t.closest('[data-plopen]');
    if (plo) { PL_EDIT[plo.getAttribute('data-plopen')] = true; render(); return; }
    var plc = t.closest('[data-plcopy]');
    if (plc) { copy(planText(plc.getAttribute('data-plcopy'))); return; }
    var plp = t.closest('[data-plprint]');
    if (plp) { planPrint(plp.getAttribute('data-plprint')); return; }
    var ckt = t.closest('[data-ckrt]');
    if (ckt) { ckRt(ckt); return; }
    var ckq = t.closest('[data-ckrep]');
    if (ckq) { ckRep(ckq.getAttribute('data-ckrep')); return; }
    var ckr = t.closest('[data-ckrole]');
    if (ckr) { ckRole(ckr); return; }
    var ckb = t.closest('[data-ck]');
    if (ckb) { ckMark(ckb); return; }
    var ckn = t.closest('[data-cknote]');
    if (ckn) {
      var li = ckn.closest('[data-ckli]'), inp = li && li.querySelector('.cknote');
      var cd = CKD[ckn.getAttribute('data-cksemel')]; if (cd) cd.open[ckn.getAttribute('data-cknote')] = true;
      ckn.hidden = true; if (inp) { inp.hidden = false; inp.focus(); }
      return;
    }
    var cke = t.closest('[data-ckedit]');
    if (cke) { ckSwitch(cke.getAttribute('data-cksemel'), cke.getAttribute('data-ckedit')); return; }
    var ckc = t.closest('[data-ckcopy]');
    if (ckc) { copy(ckText(ckc.getAttribute('data-ckcopy'))); return; }
    /* דוח ביקור בהכתבה */
    var rcs = t.closest('[data-recstart]');
    if (rcs) { recStart(rcs.getAttribute('data-recstart')); return; }
    if (t.closest('[data-recstop]')) { recStop(); return; }
    var rcd = t.closest('[data-recsend]');
    if (rcd) { recSend(rcd.getAttribute('data-recsend')); return; }
    if (t.closest('[data-recdrop]')) { if (confirm('למחוק את ההקלטה?')) { recClear(); render(); } return; }
    var rpc = t.closest('[data-repchip]');
    if (rpc) { repChip(rpc); return; }
    var rpt = t.closest('[data-rpst]');
    if (rpt) { repStCycle(rpt); return; }
    var rpp = t.closest('[data-repprint]');
    if (rpp) { repPrint(rpp.getAttribute('data-repprint')); return; }
    var rpg = t.closest('[data-repgo]');
    if (rpg) { repGo(rpg.getAttribute('data-repgo')); return; }
    var rps = t.closest('[data-repsave]');
    if (rps) { repSave(rps.getAttribute('data-repsave')); return; }
    var rpx = t.closest('[data-repxl]');
    if (rpx) { repXl(rpx.getAttribute('data-repxl')); return; }
    var rpy = t.closest('[data-repcopy]');
    if (rpy) { var rr = BYSEMEL[rpy.getAttribute('data-repcopy')]; if (rr) copy(repText(rr)); return; }
    var rpa = t.closest('[data-repckapply]');
    if (rpa) { repCkApply(rpa.getAttribute('data-repckapply')); return; }
    var ckp = t.closest('[data-ckprint]');
    if (ckp) { ckPrint(ckp.getAttribute('data-ckprint')); return; }
    if (t.closest('#msgGmail')) { e.preventDefault(); msgGmail(); return; }
    if (t.closest('#mlAdd')) { e.preventDefault(); msgAddLink(); return; }
    var ma = t.closest('[data-msgall]');
    if (ma) { msgSetAll(ma.getAttribute('data-msgall') === '1'); return; }
    var vd = t.closest('[data-vaadadoc]');
    if (vd) { e.preventDefault(); openSalDoc(vd.getAttribute('data-semel'), vd.getAttribute('data-vaadadoc')); return; }
    var gk2 = t.closest('[data-gk]');
    if (gk2) { GKIND = gk2.getAttribute('data-gk'); go('G'); return; }
    var ak2 = t.closest('[data-ak]');
    if (ak2) { AKIND = ak2.getAttribute('data-ak'); go('A'); return; }
    var ua = t.closest('[data-uapp]');
    if (ua) { UAPP = ua.getAttribute('data-uapp'); try { localStorage.setItem('revital.uapp', UAPP); } catch (err) {} usagePage(); return; }
    if (t.closest('[data-ureload]')) { USG_ST = ''; MUSG_ST = ''; usagePage(); return; }
    var g = t.closest('[data-go]');
    if (g) { e.preventDefault(); go(g.getAttribute('data-go')); return; }
    var gv = t.closest('[data-gview]');
    if (gv) { GVIEW = gv.getAttribute('data-gview'); try { localStorage.setItem('revital.gapview', GVIEW); } catch (err) {} drawGaps(); return; }
    var gk = t.closest('[data-gkind]');
    if (gk) { var kk = gk.getAttribute('data-gkind'); GKIND = GKIND === kk ? '' : kk; if ($('gkind')) $('gkind').value = GKIND; drawGaps(); return; }
    var tb = t.closest('[data-tab]');
    if (tb) { STAB = tb.getAttribute('data-tab'); setHash(); render(); return; }
    var av = t.closest('[data-aview]');
    if (av) { AVIEW = av.getAttribute('data-aview'); try { localStorage.setItem('revital.attview', AVIEW); } catch (err) {} drawAtt(); return; }
    var ak = t.closest('[data-akind]');
    if (ak) { var ka = ak.getAttribute('data-akind'); AKIND = AKIND === ka ? '' : ka; drawAtt(); return; }
    if (t.closest('[data-nfadd]')) { nfSync(); NF.fields.push({ label: '', type: 'text', req: false, options: '', other: false }); newFormPage(true); return; }
    var nd = t.closest('[data-nfdel]');
    if (nd) { nfSync(); NF.fields.splice(+nd.getAttribute('data-nfdel'), 1); newFormPage(true); return; }
    if (t.closest('#nfCreate')) { nfCreate(); return; }
    var ff = t.closest('[data-ffilt]');
    if (ff) { FFILT = ff.getAttribute('data-ffilt'); render(); return; }
    var fs = t.closest('[data-fst]');
    if (fs) { fSetStatus(fs.getAttribute('data-fid'), fs.getAttribute('data-rid'), fs.getAttribute('data-fst')); return; }
    var fa = t.closest('[data-foadd]');
    if (fa) { fAddSherut(+fa.getAttribute('data-foadd')); return; }
    var fd = t.closest('[data-fdel]');
    if (fd) { fDelete(fd.getAttribute('data-fdel')); return; }
    var fo = t.closest('[data-fopen]');
    if (fo) { fSetOpen(fo.getAttribute('data-fid'), fo.getAttribute('data-fopen') === '1'); return; }
    var rv = t.closest('[data-rview]');
    if (rv) { ROLEVIEW = rv.getAttribute('data-rview'); try { localStorage.setItem('revital.roleview', ROLEVIEW); } catch (err) {} render(); return; }
    var olt = t.closest('[data-olt]');
    if (olt) {
      var od = document.querySelector('details[data-k="olt' + olt.getAttribute('data-olt') + '"]');
      if (od) { od.open = true; OPENSEC[od.getAttribute('data-k')] = true; od.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return;
    }
    var ml = t.closest('[data-mail]');
    if (ml && !IS_MOBILE) {
      var M = MAILS[ml.getAttribute('data-mail')];
      if (M) { e.preventDefault(); openDraft(M); }
      return;
    }
    var c = t.closest('[data-copy]');
    if (c) { e.preventDefault(); copy(LISTS[c.getAttribute('data-copy')] || ''); return; }
    if (t.closest('#burger')) { document.body.classList.toggle('nav-on'); return; }
    if (t.closest('#scrim')) { document.body.classList.remove('nav-on'); return; }
  });
  /* בונה הטפסים: שינוי סוג תשובה מציג/מסתיר את שדה האפשרויות */
  document.addEventListener('change', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-salup')) { salUpload(e.target); return; }
    if (e.target && e.target.classList && e.target.classList.contains('nfType')) { nfSync(); newFormPage(true); }
    if (e.target && e.target.id === 'dckSup') { DCK.sup = e.target.value; DCK.semel = ''; dckKeep(); render(); return; }
    if (e.target && e.target.id === 'dckSchool') { DCK.semel = e.target.value; dckKeep(); render(); return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-repck')) { repGet(e.target.getAttribute('data-repsemel')).ck[e.target.getAttribute('data-repck')] = e.target.checked; return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-repdate')) {
      var rds = e.target.getAttribute('data-repdate');
      if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { repGet(rds).date = e.target.value; repKeep(rds); }
      return;
    }
    if (e.target && e.target.id === 'drpSchool') { DRP = e.target.value; try { localStorage.setItem('revital.drp', DRP); } catch (err) {} render(); return; }
    if (e.target && e.target.id === 'ckDate') ckSwitch(e.target.getAttribute('data-cksemel'), e.target.value);
    else if (e.target && e.target.type === 'date' && e.target.hasAttribute('data-ckstep')) ckInput(e.target);
  });
  /* צ׳ק ליסט: הערות וצעדי פעולה נשמרים תוך כדי הקלדה */
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el && el.hasAttribute && el.hasAttribute('data-pl')) { planInput(el); return; }
    if (el && el.type !== 'date' && (el.hasAttribute && (el.hasAttribute('data-ckn') || el.hasAttribute('data-ckstep') || el.hasAttribute('data-ckpres')))) ckInput(el);
    if (el && el.hasAttribute && (el.hasAttribute('data-reptext') || el.hasAttribute('data-repf'))) repInput(el);
    if (el && el.hasAttribute && el.hasAttribute('data-rp')) repDocInput(el);
  });
  window.addEventListener('hashchange', function () { CUR = fromHash(); side(); render(); });

  /* לסיור (tour.js): ניווט בין עמודי הבית */
  window.REVITAL = {
    go: function (to) { go(to); },
    at: function () { return CUR; },
    firstSchool: function () {
      var s = SCHOOLS.filter(function (x) { return BY[x.name].mipui && BY[x.name].mipui.length; })[0] || SCHOOLS[0];
      return s ? 's:' + s.semel : '';
    },
    /* תובי (7.10.26): מה שהדף מחשב ולשרת של תובי אין — חוסרים, דגלים, מנור, נספח, הבית של המפקח.
       רק בתי הספר שבתצוגה. השרת של תובי מקבל רק סמלים שהשער אישר למחובר.ת */
    token: function () { return token(); },
    snap: function () {
      var out = {};
      SCHOOLS.forEach(function (s) { out[s.semel] = snapOf(BY[s.name]); });
      return out;
    }
  };
  function snapOf(r) {
    var s = r.s, x = r.nispach, mf = MEF[String(s.semel)], mef = [];
    if (mf && mf.st === 'ok') {
      (mf.d.visits || []).forEach(function (v) {
        mef.push('ביקור ' + String(v.date || '').slice(0, 10) + (v.purpose ? ' · ' + v.purpose : '') +
          ' · ' + (v.status === 'open' ? 'ביקור פתוח' : (v.hasReport ? 'דוח מאושר' : 'דוח ממתין')));
      });
      (mf.d.tasks || []).filter(function (t) { return t.status !== 'done'; }).forEach(function (t) {
        mef.push('משימה פתוחה: ' + t.title + (t.owner_role ? ' · ' + t.owner_role : '') + (t.due ? ' · עד ' + t.due : '') + (t.late ? ' · באיחור' : ''));
      });
    }
    return {
      n: s.name, sup: supsOf(s).join(', '),
      gaps: gaps(r).map(function (g) { return g.t; }),
      flags: flags(r).map(function (f) { return f.t; }),
      menor: r.menor && r.menor.t ? 'נרשמו ' + r.menor.r + ' מתוך ' + r.menor.t + ' מורים' : '',
      roles: ST.nispach !== 'ok' ? '' : (!x || !x.submitted ? 'הנספח לא הוגש' :
        'הוגש ' + x.ts + ' · ' + x.people.length + ' בעלי תפקידים' + (x.missing.length ? ' · חסרים: ' + x.missing.join(', ') : '') +
        /* שמות לפי תפקיד (16.10.26: "מי בעלי התפקידים?" → תובי ענה "אין לי נתון על שמות"). בלי טלפון ומייל */
        (x.people.length ? '\nבעלי התפקידים: ' + x.people.map(function (q) { return shortRole(q.role) + (q.detail ? ' (' + q.detail + ')' : '') + ': ' + (q.name || 'לא צוין שם'); }).join('; ') : '')),
      mef: mef, lastMef: r.mvLast || '',
      /* מספר התלמידים (12.10.26) — לשאלות רוחב בתובי ("בתי ספר קטנים") */
      st: String(studentsOf(r) || ''),
      /* השתלמויות (8.10.26): המוסדית + כמה נרשמו לכל אחת מההשתלמויות המקוונות */
      hisht: [ST.bs !== 'ok' ? '' : (r.bs ? 'השתלמות מוסדית: ' + r.bs.status + (r.bs.name ? ' · ' + r.bs.name : '') : 'השתלמות מוסדית: לא הוגשה'),
        ST.rg !== 'ok' ? '' : 'נרשמו להשתלמויות המקוונות: ' + WS.map(function (w) { return w[1] + ' ' + (Number(r.rg && r.rg[w[0]]) || 0); }).join(', ')
      ].filter(Boolean).join(' · ')
    };
  }

  var started = false;
  function boot() {
    if (started) return; started = true;
    whoAmI();
    var nm = SUPNAME || ME.name || 'מטה';
    $('meName').textContent = nm;
    var first = String(nm).split(/\s+/)[0];
    /* "תובה" = שם המערכת (מיטל, 7.10.26); השם של המחובר.ת נשאר בתפריט הצד */
    $('brandName').textContent = 'תובה';
    document.title = 'תובה · ' + first;
    if (AS) {
      var bar = document.createElement('div');
      bar.className = 'asbar';
      bar.innerHTML = 'תצוגה כמו ש<b>' + esc(AS) + '</b> רואה את הבית · <a href="' + location.pathname + '">חזרה לתצוגה שלי</a>';
      document.body.insertBefore(bar, document.body.firstChild);
    }
    $('out').onclick = function () { PMH_AUTH.logout(); };

    track('open', '');
    start();
  }
  document.addEventListener('pmh:in', boot);
  document.addEventListener('DOMContentLoaded', function () {
    if (document.documentElement.classList.contains('pmh-in')) boot();
  });
})();
