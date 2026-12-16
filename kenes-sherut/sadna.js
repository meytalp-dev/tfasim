/* הסדנה של מיטל בכנס 16.12.26: "הפעילות שלי — 4 תוצרים", הכול ב-Gemini החינמי (בלי Canva).
   נטען בדף המלווה (melave.html), בשלב kartis. SADNA.mount(el, {post, me, toast})
   תחנה 1: המחולל (machollel.js, mode:'sadna') → פרומפט → מערך פעילות ב-Gemini Canvas + הצעה לתוצרים
   תחנה 2: ארבעה תוצרים: כרטיסיות עבודה, חידון, משחק, פעילות סיכום
   תחנה 3: הזמנה ב-Gemini Canvas, עם ברקוד לאחד התוצרים
   תחנה 4: מצגת לכיתה, מוכנה להקרנה, עם ברקודים לתוצרים
   תחנה 5: הארות בזוגות על המערך, ואז כרטיס למאגר: פרטי המערך מ-Gemini + כל הקישורים (links)
   הקישורים שהמשתתפת מדביקה נשמרים ב-localStorage ונכנסים לבד לפרומפטים של תחנות 3 ו-4. */
(function () {
  'use strict';
  var KEY = 'sherut-sadna', MKEY = 'machollel-v1';
  var GEMINI = 'https://gemini.google.com/app';
  var QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  var ST = [
    { t: 'המערך', out: 'מערך פעילות מלא ב-Gemini, עם הצעה לארבעה תוצרים.' },
    { t: 'התוצרים', out: 'כרטיסיות עבודה, חידון, משחק או פעילות סיכום: תוצר אחד או יותר, עם קישור לכל תוצר.' },
    { t: 'ההזמנה', out: 'הזמנה לאירוע עם ברקוד, מוכנה לשליחה בוואטסאפ.' },
    { t: 'המצגת', out: 'מצגת לכיתה, מוכנה להקרנה בזמן הפעילות.' },
    { t: 'הארות בזוגות', out: 'הארות מהזוגית, וכרטיס במאגר עם מערך השיעור וכל הקישורים.' }
  ];
  var PR = [
    { k: 'cards', t: 'כרטיסיות עבודה', d: 'כרטיסיות להדפסה, עם משימה אחת בכל כרטיסייה.' },
    { k: 'quiz', t: 'חידון', d: 'חידון שהתלמידים פותחים בטלפון, עם משוב וציון.' },
    { k: 'game', t: 'משחק', d: 'משחק לכיתה, עם דף להדפסה כשצריך (למשל לוחות בינגו).' },
    { k: 'close', t: 'פעילות סיכום', d: 'פעילות של 5 דקות שהתלמידים ממלאים בסוף, מוכנה לשימוש.' }
  ];
  var LINK_NAMES = { plan: 'מערך הפעילות', cards: 'כרטיסיות עבודה', quiz: 'חידון', game: 'משחק', close: 'פעילות סיכום', inv: 'ההזמנה', deck: 'המצגת לכיתה' };
  var CSS =
    '.sd-tabs{display:flex;gap:6px;margin:0 0 14px}.sd-tabs button{flex:1;border:1.5px solid var(--line,#E3D9C6);background:#fff;border-radius:12px;padding:7px 2px;font:inherit;font-size:.78rem;line-height:1.25;cursor:pointer;color:var(--ink,#2b2722)}' +
    '.sd-tabs button b{display:block;font-size:1.05rem}.sd-tabs button[aria-current="step"]{background:var(--ink,#2b2722);color:#fff;border-color:var(--ink,#2b2722)}.sd-tabs button.fin:not([aria-current]){border-color:var(--ok,#2E7D4F);color:var(--ok,#2E7D4F)}' +
    '.sd-out{background:#FFF7E0;border:1.5px solid #E9D49A;border-radius:12px;padding:10px 14px;margin:8px 0 4px}.sd-out b{color:var(--gold,#A57A2E)}' +
    '.sd-how{background:#fff;border:1px solid var(--line,#E3D9C6);border-radius:12px;padding:12px 14px 12px 12px;margin:12px 0}.sd-how h3{margin:0 0 6px;font-size:1rem}.sd-how ol{margin:0;padding-inline-start:22px}.sd-how li{margin:6px 0}' +
    '.sd-how .tip{color:var(--mute,#7a6f60);font-size:.88rem;margin:8px 0 0}' +
    '.sd-box{background:#fff;border:1.5px dashed #CDBF9F;border-radius:12px;padding:12px 14px;white-space:pre-wrap;font-size:.88rem;line-height:1.55;max-height:220px;overflow:auto;direction:rtl;text-align:right;margin-top:8px}' +
    '.sd-pr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:6px 0 12px}.sd-pr button{border:1.5px solid var(--line,#E3D9C6);background:#fff;border-radius:12px;padding:8px 2px;font:inherit;font-size:.82rem;cursor:pointer;color:var(--ink,#2b2722)}' +
    '.sd-pr button[aria-pressed="true"]{border-color:var(--red,#C8453A);color:var(--red,#C8453A);font-weight:700}.sd-pr button.fin::before{content:"✓ ";color:var(--ok,#2E7D4F);font-weight:700}' +
    '.sd-l{display:block;font-weight:700;margin:14px 0 6px}.sd-l small{font-weight:400;color:var(--mute,#7a6f60)}' +
    '.sd-ck{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid var(--line,#E3D9C6);border-radius:12px;padding:10px 12px;margin:6px 0;cursor:pointer}.sd-ck input{width:20px;height:20px;margin-top:2px;flex:none;accent-color:var(--ok,#2E7D4F)}' +
    '.sd-links{list-style:none;padding:0;margin:8px 0}.sd-links li{background:#fff;border:1px solid var(--line,#E3D9C6);border-radius:10px;padding:8px 12px;margin:6px 0;display:flex;justify-content:space-between;gap:10px}.sd-links a{color:var(--blue,#2F6FB5);font-weight:700}' +
    '.sd-nav{display:flex;gap:10px;margin-top:18px}.sd-nav .btn{flex:1}.sd-ok{color:var(--ok,#2E7D4F);font-size:.88rem;min-height:1.2em;margin-top:6px}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function isUrl(u) { return /^https:\/\/\S+$/.test(String(u || '').trim()); }

  function mount(el, o) {
    if (!document.getElementById('sd-css')) { var st = document.createElement('style'); st.id = 'sd-css'; st.textContent = CSS; document.head.appendChild(st); }
    var S = load(KEY, null) || { s: 1, p: 'cards', L: {}, ck: {} };
    S.L = S.L || {}; S.ck = S.ck || {};
    function save() { store(KEY, S); }
    function $(id) { return el.querySelector('#' + id); }
    function mk() { return load(MKEY, { step: 1, a: {} }); }
    function A() { return mk().a || {}; }
    function copy(txt, msg) {
      var done = function () { o.toast && o.toast(msg || 'הועתק'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, fb); else fb();
      function fb() { var t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
    }
    /* אי אפשר להתקדם בלי הקישור לתוצר של כל תחנה */
    var NEED = { 1: ['plan'], 2: ['cards', 'quiz', 'game', 'close'], 3: ['inv'], 4: ['deck'] };
    function missing(n) {
      for (var i = 1; i < n; i++) {
        var ks = NEED[i].filter(function (k) { return !isUrl(S.L[k]); });
        /* בתחנה 2 מספיק תוצר אחד עם קישור */
        if (i === 2) { if (ks.length < NEED[2].length) continue; return { i: 2, keys: [NEED[2].indexOf(S.p) >= 0 ? S.p : NEED[2][0]], any: true }; }
        if (ks.length) return { i: i, keys: ks };
      }
      return null;
    }
    function showNeed(m) {
      if (m.i !== S.s || (m.i === 2 && m.keys.indexOf(S.p) < 0)) { S.s = m.i; if (m.i === 2) S.p = m.keys[0]; save(); draw(); }
      var box = $('sd_need'); if (box) box.textContent = m.any ? 'חסר קישור לתוצר. הדביקו קישור לתוצר אחד לפחות כדי להמשיך.' : 'חסר קישור ל' +m.keys.map(function (k) { return LINK_NAMES[k]; }).join(', ל') + '. הדביקו אותו כדי להמשיך.';
      var f = $('ln_' + (m.i === 2 ? S.p : m.keys[0]));
      if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); var er = $('er_' + f.getAttribute('data-link')); if (er) er.textContent = 'חובה להדביק כאן את הקישור.'; }
    }
    function go(n) {
      if (n > 1) { var m = missing(n); if (m) { showNeed(m); return; } }
      S.s = n; save(); draw(); el.scrollIntoView({ block: 'start' });
    }
    function stDone(i) {
      if (i === 1) return !!S.L.plan || mk().step >= 2;
      if (i === 2) return PR.some(function (p) { return isUrl(S.L[p.k]); });
      if (i === 3) return isUrl(S.L.inv);
      if (i === 4) return isUrl(S.L.deck);
      return !!S.sent;
    }
    function tabs() {
      return '<nav class="sd-tabs" aria-label="התחנות בסדנה">' + ST.map(function (x, k) {
        var i = k + 1;
        return '<button type="button" data-go="' + i + '" class="' + (stDone(i) ? 'fin' : '') + '"' + (S.s === i ? ' aria-current="step"' : '') + '><b>' + i + '</b>' + esc(x.t) + '</button>';
      }).join('') + '</nav>';
    }
    function head(i) {
      return tabs() + '<p class="kick">תחנה ' + i + ' מתוך 5</p><h2 style="margin-top:2px">' + esc(ST[i - 1].t) + '</h2>' +
        '<div class="sd-out"><b>התוצר מהתחנה:</b> ' + esc(ST[i - 1].out) + '</div>';
    }
    function how(title, items, tip) {
      return '<div class="sd-how"><h3>' + title + '</h3><ol>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' + (tip ? '<p class="tip">' + tip + '</p>' : '') + '</div>';
    }
    function promptBlock(id, txt, label) {
      return '<div class="sd-box" id="bx_' + id + '">' + esc(txt) + '</div>' +
        '<div class="row"><button class="btn" type="button" data-copy="' + id + '">' + (label || 'העתקת הפרומפט') + '</button>' +
        '<a class="btn ghost" href="' + GEMINI + '" target="_blank" rel="noopener">פתיחת Gemini</a></div>';
    }
    function linkField(k, label, ph) {
      return '<label class="sd-l" for="ln_' + k + '">' + label + '</label>' +
        '<input class="inp" id="ln_' + k + '" data-link="' + k + '" dir="ltr" inputmode="url" autocomplete="off" placeholder="' + (ph || 'https://') + '" value="' + esc(S.L[k] || '') + '">' +
        '<div class="err" id="er_' + k + '"></div><div class="sd-ok" id="ok_' + k + '">' + (isUrl(S.L[k]) ? 'נשמר' : '') + '</div>';
    }
    function nav(i, nextLabel) {
      return '<div class="sd-nav">' + (i > 1 ? '<button class="btn ghost" type="button" data-go="' + (i - 1) + '">לתחנה הקודמת</button>' : '') +
        (i < 5 ? '<button class="btn" type="button" data-go="' + (i + 1) + '">' + (nextLabel || 'לתחנה ' + (i + 1)) + '</button>' : '') + '</div>' +
        '<div class="err" id="sd_need" role="alert"></div>';
    }
    /* הסבר שחוזר בכל תחנה: איך מוציאים קישור מ-Gemini */
    var SHARE = 'בראש ה-Canvas לחצו <b>שיתוף</b> ← <b>יצירת קישור ציבורי</b> ← <b>העתקה</b>, והדביקו כאן.';
    var CONT = 'נפתחה הודעה באנגלית: <span dir="ltr">This app was created by another person</span>? זו הודעה רגילה. לחצו <b>Continue</b>.';
    var SAME_CHAT = 'עבדו <b>באותו צ׳אט</b> של המערך, כדי ש-Gemini יכיר את הפעילות.';

    function bindCommon(prompts) {
      [].forEach.call(el.querySelectorAll('[data-go]'), function (b) { b.onclick = function () { go(+b.getAttribute('data-go')); }; });
      [].forEach.call(el.querySelectorAll('[data-copy]'), function (b) { b.onclick = function () { copy(prompts[b.getAttribute('data-copy')], 'הפרומפט הועתק'); }; });
      [].forEach.call(el.querySelectorAll('[data-link]'), function (x) {
        x.oninput = function () {
          var k = x.getAttribute('data-link'), v = x.value.trim(); S.L[k] = v; save();
          $('er_' + k).textContent = v && !isUrl(v) ? 'הקישור צריך להתחיל ב-https://' : '';
          $('ok_' + k).textContent = isUrl(v) ? 'נשמר' : '';
        };
      });
    }

    /* ---- תחנה 1: המחולל ← מערך ---- */
    function v1() {
      var m = mk(); if (m.step > 2) { m.step = 2; store(MKEY, m); }
      el.innerHTML = head(1) +
        '<p>ענו על השאלות. בסוף לחצו <b>צרו לי פרומפט</b>.</p>' +
        '<div class="note" id="mc"></div>' +
        how('שלבי העבודה ב-Gemini', [
          'העתיקו את הפרומפט ופתחו את Gemini.',
          'פתחו צ׳אט חדש. לחצו <b>כלים</b> (Tools) ← <b>Canvas</b>.',
          'הדביקו את הפרומפט ושלחו.',
          'כדי לשנות משהו, כתבו ל-Gemini. למשל: "קצר את הפתיחה".',
          SHARE
        ], 'הופיעה הודעה על מגבלה? לחצו על שם המודל למעלה ובחרו <b>מהיר</b> (Fast).') +
        linkField('plan', 'הקישור למערך') +
        nav(1);
      window.MACH.mount($('mc'), { post: o.post, school: (o.me || {}).school, authors: (o.me || {}).name, toast: o.toast, mode: 'sadna',
        nextLabel: 'לתחנה 2', onNext: function () { go(2); } });
      bindCommon({});
    }

    /* ---- תחנה 2: ארבעה תוצרים ---- */
    function prPrompt(k) {
      var a = A(), grade = Array.isArray(a.grade) ? a.grade.join(', ') : (a.grade || ''), kind = Array.isArray(a.kind) ? a.kind.join(', ') : (a.kind || ''), close = Array.isArray(a.close) ? a.close.join(', ') : (a.close || '');
      var age = '- מותאם לגיל: תלמידי ' + (grade ? 'כיתה ' + grade : 'תיכון') + ' בבית ספר תיכון מקצועי, בני נוער ולא ילדים. שפה, דוגמאות ורמת חשיבה של בני נוער. בלי שאלות או משימות ברמת בית ספר יסודי.';
      var print = '- אם צריך חומרים לכיתה (למשל לוחות בינגו, קלפים או כרטיסיות), צור גם דף להדפסה: לוח או קלף שונה לכל תלמיד, כמה בכל עמוד A4, וכפתור הדפסה בתוך הדף.';
      if (k === 'cards') return [
        'על בסיס מערך הפעילות שבנית למעלה, צור ב-Canvas כרטיסיות עבודה לתלמידים, מוכנות להדפסה.',
        '- 6 עד 8 כרטיסיות, שתיים בכל עמוד A4, וכפתור הדפסה בתוך הדף.',
        '- בכל כרטיסייה: כותרת, משימה אחת ברורה, והוראה של משפט אחד.',
        age,
        '- אל תמציא עובדות. במקום שחסר מידע כתוב [להשלים].'].join('\n');
      if (k === 'quiz') return [
        'צור ב-Canvas חידון אינטראקטיבי לטלפון, על הנושא של הפעילות שבנית למעלה.',
        '- 8 שאלות אמריקאיות, עם 4 תשובות לכל שאלה.',
        age,
        '- שאלות שדורשות לחשוב ולהבין, לא רק לזכור עובדה פשוטה.',
        '- משוב מיד אחרי כל תשובה, וציון בסוף.',
        '- כל הטקסט בעברית, מימין לשמאל. כפתורים גדולים שנוחים ללחיצה באצבע.',
        '- רק עובדות שאתה בטוח בהן. אל תשאל על תאריכים או מספרים שאינך בטוח בהם.'].join('\n');
      if (k === 'game') return [
        'צור ב-Canvas משחק לכיתה, שמתאים לפעילות שבנית למעלה.',
        '- בחר את סוג המשחק שהכי מתאים, למשל בינגו, טאבו, זיכרון, התאמה או נכון/לא נכון.' + (kind ? ' העדפה שלי: ' + kind + '.' : ''),
        age,
        print,
        '- הוראות של משפט אחד בראש המסך.',
        '- כל הטקסט בעברית, מימין לשמאל.',
        '- משחק של 5 עד 10 דקות, שאפשר לשחק בקבוצות.'].join('\n');
      return [
        'צור ב-Canvas את פעילות הסיכום עצמה, מוכנה לשימוש בכיתה. לא מערך שיעור ולא הוראות למנחה: את התוצר שהתלמידים רואים וממלאים.',
        '- פעילות של 5 דקות לסוף הפעילות שבנית למעלה' + (close ? ', בסגנון: ' + close : '') + '.',
        '- למשל: כרטיס יציאה להדפסה, כרטיסיות לסבב, או מסך עם שאלות שמציגים בכיתה. בחר את מה שהכי מתאים.',
        age,
        print,
        '- כל הטקסט בעברית, מימין לשמאל.'].join('\n');
    }
    function v2() {
      var p = PR.filter(function (x) { return x.k === S.p; })[0] || PR[0], pr = {};
      pr[p.k] = prPrompt(p.k);
      el.innerHTML = head(2) +
        '<p>בחרו תוצר אחד או יותר. כדי להמשיך לתחנה 3 מספיק קישור לתוצר אחד.</p>' +
        '<div class="sd-pr" role="group" aria-label="התוצרים">' + PR.map(function (x) {
          return '<button type="button" data-p="' + x.k + '" aria-pressed="' + (x.k === p.k) + '" class="' + (isUrl(S.L[x.k]) ? 'fin' : '') + '">' + esc(x.t) + '</button>';
        }).join('') + '</div>' +
        '<h2 style="margin-top:4px">' + esc(p.t) + '</h2><p class="mute" style="margin:0">' + esc(p.d) + '</p>' +
        promptBlock(p.k, pr[p.k]) +
        how('שלבי העבודה ב-Gemini', [
          'העתיקו את הפרומפט. ' + SAME_CHAT,
          'הדביקו ושלחו. Gemini יבנה את ה' + esc(p.t) + ' ב-Canvas.',
          (p.k === 'quiz' || p.k === 'game')
            ? 'לחצו <b>תצוגה מקדימה</b> (Preview) ונסו. משהו לא עובד? כתבו ל-Gemini מה, והוא יתקן.'
            : 'כדי לשנות משהו, כתבו ל-Gemini. למשל: "הוסף עוד 2 כרטיסיות".',
          SHARE + (p.k === 'quiz' ? ' שם אפשר גם להפעיל <b>Add leaderboard</b> (טבלת מובילים).' : '')
        ], p.k === 'cards' || p.k === 'close' ? 'להדפסה: <b>ייצוא ל-Docs</b> בראש ה-Canvas, ומשם הדפסה.' : '') +
        linkField(p.k, 'הקישור ל' + esc(p.t)) +
        '<div class="row"><button class="btn ghost" type="button" id="nextp">' + (PR.indexOf(p) < 3 ? 'לתוצר הבא: ' + esc(PR[PR.indexOf(p) + 1].t) : 'סיימתי את התוצרים') + '</button></div>' +
        nav(2);
      bindCommon(pr);
      [].forEach.call(el.querySelectorAll('[data-p]'), function (b) { b.onclick = function () { S.p = b.getAttribute('data-p'); save(); draw(); }; });
      $('nextp').onclick = function () { var i = PR.indexOf(p); if (i < 3) { S.p = PR[i + 1].k; save(); draw(); } else go(3); };
    }

    /* ---- תחנה 3: הזמנה ב-Gemini Canvas ---- */
    function evDefault() { var a = A(); return (a.topicFree || '').trim() || (a.topic && a.topic !== 'נושא פתוח' ? a.topic : ''); }
    function invPrompt() {
      var e = S.inv || {}, tgt = e.qr || 'quiz', link = S.L[tgt], cap = { quiz: 'סורקים ומשחקים בחידון', game: 'סורקים ומשחקים', cards: 'סורקים לכרטיסיות', close: 'סורקים לפעילות' }[tgt];
      var L = [
        'צור ב-Canvas הזמנה מעוצבת לאירוע בבית הספר, כדף אינטרנט שמותאם למסך טלפון לאורך.',
        '- שם האירוע: ' + (evDefault() || '[להשלים]'),
        '- תאריך: ' + ((e.date || '').trim() || '[להשלים]'),
        '- שעה: ' + ((e.time || '').trim() || '[להשלים]'),
        '- משפט הזמנה קצר וחם לתלמידים, שמתאים לפעילות שבנינו בצ׳אט הזה.',
        '- כל הטקסט בעברית, מימין לשמאל.',
        '- עיצוב צבעוני וחגיגי שמתאים לאירוע ולבני נוער בתיכון, לא ילדותי. קישוטים מ-SVG ואימוג׳י, בלי תמונות מבחוץ.'
      ];
      if (isUrl(link)) L.push('- בתחתית: ברקוד QR אמיתי שמוביל לכתובת ' + link.trim() + ' , ומתחתיו הכיתוב "' + cap + '". צור את הברקוד עם הספרייה qrcodejs מהכתובת ' + QR_LIB);
      L.push('- כל ההזמנה צריכה להיכנס במסך אחד, כדי שאפשר יהיה לצלם אותה ולשלוח בוואטסאפ.');
      return L.join('\n');
    }
    function v3() {
      var e = S.inv || (S.inv = {}), have = PR.filter(function (x) { return isUrl(S.L[x.k]); });
      if (!e.qr || !isUrl(S.L[e.qr])) e.qr = have.length ? (isUrl(S.L.quiz) ? 'quiz' : have[0].k) : 'quiz';
      el.innerHTML = head(3) +
        '<p>האירוע: <b>' + esc(evDefault() || 'הפעילות שבניתן') + '</b>. מלאו תאריך ושעה, והם ייכנסו לפרומפט.</p>' +
        '<div class="row" style="margin-top:0"><div style="flex:1 1 140px"><label class="sd-l" for="iv_date">תאריך</label><input class="inp" id="iv_date" maxlength="30" value="' + esc(e.date || '') + '" placeholder="למשל: 3.2"></div>' +
        '<div style="flex:1 1 100px"><label class="sd-l" for="iv_time">שעה</label><input class="inp" id="iv_time" maxlength="20" value="' + esc(e.time || '') + '" placeholder="10:00"></div></div>' +
        '<label class="sd-l">בהזמנה יהיה ברקוד. מה ייפתח לתלמידים כשיסרקו אותו?</label>' +
        (have.length ? '<div class="chips" id="iv_qr">' + have.map(function (x) { return '<button type="button" class="chip" data-q="' + x.k + '" aria-pressed="' + (x.k === e.qr) + '">' + esc(x.t) + '</button>'; }).join('') + '</div>'
          : '<p class="err" style="margin:0">אין עדיין קישורים מתחנה 2, ולכן ההזמנה תהיה בלי ברקוד.</p>') +
        promptBlock('inv', invPrompt()) +
        how('שלבי העבודה ב-Gemini', [
          'העתיקו את הפרומפט. ' + SAME_CHAT,
          'הדביקו ושלחו. לחצו <b>תצוגה מקדימה</b> (Preview).',
          'כדי לשנות משהו, כתבו ל-Gemini. למשל: "כותרת גדולה יותר". אין ברקוד? כתבו: "הברקוד לא מופיע, תקן".',
          'צלמו את המסך. באייפון: כפתור הצד + הגברת עוצמה. באנדרואיד: כפתור ההפעלה + החלשת עוצמה.',
          SHARE
        ]) +
        linkField('inv', 'הקישור להזמנה') +
        nav(3);
      var pr = { inv: invPrompt() };
      bindCommon(pr);
      function upd() { pr.inv = invPrompt(); $('bx_inv').textContent = pr.inv; save(); }
      ['date', 'time'].forEach(function (k) { $('iv_' + k).oninput = function () { e[k] = this.value; upd(); }; });
      if ($('iv_qr')) $('iv_qr').onclick = function (ev) { var b = ev.target.closest('.chip'); if (!b) return; e.qr = b.getAttribute('data-q'); this.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b); }); upd(); };
    }

    /* ---- תחנה 4: מצגת לכיתה ---- */
    function deckPrompt() {
      var L = [
        'צור ב-Canvas מצגת לכיתה, שאני מקרינה לתלמידים בזמן הפעילות שבנית למעלה. היא צריכה להיות מוכנה להעברה, בלי עריכה נוספת.',
        '- כל הטקסט בעברית, מימין לשמאל. טקסט קצר וגדול שקורא היטב מסוף הכיתה, מתאים לבני נוער בתיכון.',
        '- שקף פתיחה: שם הפעילות ומשפט שמסקרן את התלמידים.',
        '- שקף לכל שלב במהלך הפעילות, לפי הסדר: מה התלמידים עושים עכשיו, בהוראה קצרה אליהם, וכמה זמן.',
        '- שקף סיכום שסוגר את הפעילות.',
        '- בלי הערות למנחה בשקפים. השקפים פונים לתלמידים.'
      ];
      var ks = ['quiz', 'game', 'cards', 'close'].filter(function (k) { return isUrl(S.L[k]); });
      if (ks.length) {
        L.push('- בשלב שבו משתמשים בתוצר, הוסף לשקף ברקוד QR אמיתי שמוביל אליו, כדי שהתלמידים יסרקו מהטלפון. צור את הברקודים עם הספרייה qrcodejs מהכתובת ' + QR_LIB + '. הקישורים:');
        ks.forEach(function (k) { L.push('  ' + LINK_NAMES[k] + ': ' + S.L[k].trim()); });
      }
      return L.join('\n');
    }
    function v4() {
      var pr = { deck: deckPrompt() };
      el.innerHTML = head(4) +
        '<p>מצגת שמקרינים לתלמידים בזמן הפעילות, עם ברקוד לחידון ולמשחק.</p>' +
        promptBlock('deck', pr.deck) +
        how('שלבי העבודה ב-Gemini', [
          'העתיקו את הפרומפט. ' + SAME_CHAT,
          'הדביקו ושלחו. דפדפו במצגת ובדקו שהברקודים נסרקים.',
          'כדי לשנות משהו, כתבו ל-Gemini. למשל: "פחות טקסט בכל שקף".',
          CONT,
          SHARE
        ]) +
        linkField('deck', 'הקישור למצגת לכיתה') +
        nav(4, 'לתחנה 5');
      bindCommon(pr);
    }

    /* ---- תחנה 5: הארות בזוגות + כרטיס למאגר ---- */
    function cardLinks() {
      return ['plan', 'deck', 'cards', 'quiz', 'game', 'close', 'inv'].filter(function (k) { return isUrl(S.L[k]); }).map(function (k) { return { n: LINK_NAMES[k], u: S.L[k].trim() }; });
    }
    function v5() {
      el.innerHTML = head(5) +
        how('שלבי העבודה בזוגות', [
          'התחלקו לזוגות.',
          'כל אחת מראה לשנייה את מערך השיעור שלה.',
          'הזוגית נותנת הארות: מה טוב, מה לא ברור, מה כדאי לשנות.',
          'תקנו ב-Gemini לפי ההארות, באותו צ׳אט.'
        ]) +
        '<div class="note" id="mc"></div>' + nav(5);
      bindCommon({});
      var m = mk(); m.c = m.c || {};
      if (isUrl(S.L.deck)) m.c.link = S.L.deck.trim();
      if (m.step < 3) m.step = 3;
      store(MKEY, m);
      window.MACH.mount($('mc'), { post: o.post, school: (o.me || {}).school, authors: (o.me || {}).name, toast: o.toast, mode: 'sadna',
        links: cardLinks(), onSent: function () { S.sent = true; save(); var t = el.querySelector('.sd-tabs button[data-go="5"]'); if (t) t.classList.add('fin'); } });
    }

    function draw() { ([v1, v2, v3, v4, v5][(S.s || 1) - 1] || v1)(); }
    draw();
  }
  window.SADNA = { mount: mount };
})();
