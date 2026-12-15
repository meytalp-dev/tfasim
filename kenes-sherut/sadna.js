/* הסדנה של מיטל בכנס 16.12.26: "הפעילות שלי — 4 תוצרים", הכול ב-Gemini החינמי (בלי Canva).
   נטען בדף המלווה (melave.html), בשלב kartis. SADNA.mount(el, {post, me, toast})
   תחנה 1: המחולל (machollel.js, mode:'sadna') → פרומפט → מערך פעילות ב-Gemini Canvas + הצעה לתוצרים
   תחנה 2: ארבעה תוצרים: כרטיסיות עבודה, חידון, משחק, פעילות סיכום
   תחנה 3: הזמנה ב-Gemini Canvas, עם ברקוד לאחד התוצרים
   תחנה 4: מצגת שמרכזת את הפעילות ואת כל הקישורים, לטובת שאר בני ובנות השירות
   תחנה 5: בדיקה בזוגות של מה שה-AI כתב, ואז שליחת הכרטיס למאגר (הקישור = המצגת)
   הקישורים שהמשתתפת מדביקה נשמרים ב-localStorage ונכנסים לבד לפרומפטים של תחנות 3 ו-4. */
(function () {
  'use strict';
  var KEY = 'sherut-sadna', MKEY = 'machollel-v1';
  var GEMINI = 'https://gemini.google.com/app';
  var QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  var ST = [
    { t: 'המערך', out: 'מערך פעילות מלא ב-Gemini, עם הצעה לארבעה תוצרים. בסוף הסדנה הוא עולה למאגר באתר.' },
    { t: 'ארבעת התוצרים', out: 'כרטיסיות עבודה, חידון, משחק ופעילות סיכום, וקישור לכל אחד מהם.' },
    { t: 'ההזמנה', out: 'הזמנה מעוצבת לאירוע, עם ברקוד שמוביל לפעילות. מוכנה לשליחה בוואטסאפ.' },
    { t: 'המצגת', out: 'מצגת אחת שמרכזת את הפעילות ואת כל הקישורים, כדי שגם בני ובנות שירות אחרים יוכלו להעביר אותה.' },
    { t: 'בודקות את ה-AI', out: 'פעילות שבדקת בעיניים שלך, וכרטיס במאגר של בני ובנות השירות.' }
  ];
  var PR = [
    { k: 'cards', t: 'כרטיסיות עבודה', d: 'כרטיסיות להדפסה, עם משימה אחת בכל כרטיסייה.' },
    { k: 'quiz', t: 'חידון', d: 'חידון שהתלמידים פותחים בטלפון, עם משוב וציון.' },
    { k: 'game', t: 'משחק', d: 'משחק קצר לטלפון או למסך בכיתה.' },
    { k: 'close', t: 'פעילות סיכום', d: 'סגירה של 5 דקות, עם שאלות ומה שנשאר בכיתה.' }
  ];
  var LINK_NAMES = { plan: 'מערך הפעילות', cards: 'כרטיסיות עבודה', quiz: 'חידון', game: 'משחק', close: 'פעילות סיכום', inv: 'ההזמנה', deck: 'המצגת' };
  var CHECKS = [
    'עובדות: כל תאריך, מספר, שם או ציטוט נבדק בחיפוש בגוגל.',
    'החידון: בכל שאלה, התשובה שמסומנת כנכונה באמת נכונה.',
    'לא נשאר [להשלים], ואין פרט שלא מתאים לבית הספר שלנו.',
    'הזמנים מציאותיים. אפשר באמת להספיק את זה בכיתה.',
    'מתאים לגיל ולכיתה, ולא פוגע באף אחד.',
    'ההוראות ברורות. אפשר להסביר כל חלק בדקה.',
    'כל הקישורים נפתחים בטלפון של הזוגית, בלי להתחבר.',
    'ההזמנה: התאריך, השעה והמקום נכונים, והברקוד נסרק.'
  ];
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
    function go(n) { S.s = n; save(); draw(); el.scrollIntoView({ block: 'start' }); }
    function stDone(i) {
      if (i === 1) return !!S.L.plan || mk().step >= 2;
      if (i === 2) return PR.every(function (p) { return isUrl(S.L[p.k]); });
      if (i === 3) return isUrl(S.L.inv) || !!S.invShot;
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
        '<div class="sd-out"><b>מה יוצא לך מהתחנה:</b> ' + esc(ST[i - 1].out) + '</div>';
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
        (i < 5 ? '<button class="btn" type="button" data-go="' + (i + 1) + '">' + (nextLabel || 'לתחנה ' + (i + 1)) + '</button>' : '') + '</div>';
    }
    /* הסבר שחוזר בכל תחנה: איך מוציאים קישור מ-Gemini */
    var SHARE = 'לוחצות על <b>שיתוף</b> בראש ה-Canvas (או על סמל השיתוף), בוחרות <b>יצירת קישור ציבורי</b>, ואז <b>העתקה</b>. מדביקות את הקישור כאן.';
    var SAME_CHAT = 'כותבות <b>באותו צ׳אט</b> של המערך, ולא בצ׳אט חדש. כך Gemini זוכר את הפעילות שלך.';

    function bindCommon(prompts) {
      [].forEach.call(el.querySelectorAll('[data-go]'), function (b) { b.onclick = function () { go(+b.getAttribute('data-go')); }; });
      [].forEach.call(el.querySelectorAll('[data-copy]'), function (b) { b.onclick = function () { copy(prompts[b.getAttribute('data-copy')], 'הפרומפט הועתק. עכשיו ב-Gemini: הדבקה ושליחה'); }; });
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
        '<p><b>עונות על השאלות</b>, אחת אחרי השנייה. בסוף לוחצות <b>צרו לי פרומפט</b>.</p>' +
        '<div class="note" id="mc"></div>' +
        how('אחרי שיש פרומפט: איך עושים ב-Gemini', [
          'לוחצות <b>העתיקו את הפרומפט</b>, ואז <b>פתחו את Gemini</b>.',
          'ב-Gemini פותחות <b>צ׳אט חדש</b>. ליד שורת הכתיבה לוחצות על <b>כלים</b> (Tools) ובוחרות <b>Canvas</b>.',
          'לוחצות לחיצה ארוכה בשורת הכתיבה, בוחרות <b>הדבקה</b>, ושולחות. מחכות עד ש-Gemini מסיים לכתוב.',
          'קוראות את המערך. רוצות שינוי? כותבות ל-Gemini, למשל: "תקצר את הפתיחה" או "תוסיף שלב עם תנועה".',
          'בסוף המערך יש <b>הצעה לתוצרים</b>: כרטיסיות, חידון, משחק וסיכום. אותם בונים בתחנה 2.',
          'מתחת ל-Canvas, בצ׳אט, Gemini כותב <b>בלוק למאגר</b>: שם, תקציר, שלבים, חומרים וטיפ. הוא יעלה למאגר באתר בסוף תחנה 5, אחרי הבדיקה. בינתיים לא צריך לעשות איתו כלום.',
          '<b>קישור למערך:</b> ' + SHARE
        ], 'Gemini כותב שהגעת למגבלה? לוחצות על שם המודל למעלה, עוברות ל<b>מהיר</b> (Fast), וממשיכות.') +
        linkField('plan', 'הקישור למערך <small>(שיתוף ← יצירת קישור ציבורי ← העתקה)</small>') +
        nav(1, 'יש לי מערך. לתחנה 2');
      window.MACH.mount($('mc'), { post: o.post, school: (o.me || {}).school, authors: (o.me || {}).name, toast: o.toast, mode: 'sadna',
        nextLabel: 'יש לי מערך ב-Gemini. לתחנה 2', onNext: function () { go(2); } });
      bindCommon({});
    }

    /* ---- תחנה 2: ארבעה תוצרים ---- */
    function prPrompt(k) {
      var a = A(), grade = Array.isArray(a.grade) ? a.grade.join(', ') : (a.grade || ''), kind = Array.isArray(a.kind) ? a.kind.join(', ') : (a.kind || ''), close = Array.isArray(a.close) ? a.close.join(', ') : (a.close || '');
      if (k === 'cards') return [
        'על בסיס מערך הפעילות שבנית למעלה, צור ב-Canvas מסמך חדש: כרטיסיות עבודה לתלמידים, מוכנות להדפסה.',
        '- 6 עד 8 כרטיסיות, שתיים בכל עמוד A4.',
        '- בכל כרטיסייה: כותרת, משימה אחת ברורה, והוראה של משפט אחד.',
        '- עברית פשוטה' + (grade ? ' שמתאימה לכיתה ' + grade : '') + '.',
        '- אל תמציא עובדות. במקום שחסר מידע כתוב [להשלים].'].join('\n');
      if (k === 'quiz') return [
        'צור ב-Canvas חידון אינטראקטיבי לטלפון, על הנושא של הפעילות שבנית למעלה.',
        '- 8 שאלות אמריקאיות, עם 4 תשובות לכל שאלה.',
        '- משוב מיד אחרי כל תשובה, וציון בסוף.',
        '- כל הטקסט בעברית, מימין לשמאל.',
        '- עיצוב צבעוני וכפתורים גדולים שנוחים ללחיצה באצבע.',
        '- רק עובדות שאתה בטוח בהן. אל תשאל על תאריכים או מספרים שאינך בטוח בהם.'].join('\n');
      if (k === 'game') return [
        'צור ב-Canvas משחק קצר לטלפון או למסך בכיתה, שמתאים לפעילות שבנית למעלה.',
        '- בחר את סוג המשחק שהכי מתאים, למשל זיכרון, התאמה, טאבו, גלגל משימות או נכון/לא נכון.' + (kind ? ' העדפה שלי: ' + kind + '.' : ''),
        '- הוראות של משפט אחד בראש המסך.',
        '- כל הטקסט בעברית, מימין לשמאל.',
        '- משחק של 5 עד 10 דקות, שאפשר לשחק בקבוצות.'].join('\n');
      return [
        'כתוב ב-Canvas מסמך חדש: פעילות סיכום קצרה, של 5 דקות, לסוף הפעילות שבנית למעלה.',
        '- מה המנחה אומרת לכיתה, מילה במילה.',
        '- 3 שאלות סגירה' + (close ? ', בסגנון: ' + close : '') + '.',
        '- רעיון לתוצר קטן שנשאר בכיתה או על הקיר.',
        '- עברית פשוטה' + (grade ? ' שמתאימה לכיתה ' + grade : '') + '.'].join('\n');
    }
    function v2() {
      var p = PR.filter(function (x) { return x.k === S.p; })[0] || PR[0], pr = {};
      pr[p.k] = prPrompt(p.k);
      el.innerHTML = head(2) +
        '<p>בונות את ארבעת התוצרים אחד אחרי השני. בוחרות תוצר:</p>' +
        '<div class="sd-pr" role="group" aria-label="התוצרים">' + PR.map(function (x) {
          return '<button type="button" data-p="' + x.k + '" aria-pressed="' + (x.k === p.k) + '" class="' + (isUrl(S.L[x.k]) ? 'fin' : '') + '">' + esc(x.t) + '</button>';
        }).join('') + '</div>' +
        '<h2 style="margin-top:4px">' + esc(p.t) + '</h2><p class="mute" style="margin:0">' + esc(p.d) + '</p>' +
        promptBlock(p.k, pr[p.k]) +
        how('איך עושים', [
          'לוחצות <b>העתקת הפרומפט</b> וחוזרות ל-Gemini. ' + SAME_CHAT,
          'מדביקות ושולחות. Gemini פותח <b>Canvas חדש</b> עם ' + esc(p.t) + '.',
          (p.k === 'quiz' || p.k === 'game')
            ? 'לוחצות על <b>תצוגה מקדימה</b> (Preview) ומנסות בעצמכן. משהו לא עובד? כותבות ל-Gemini מה לא עובד, והוא מתקן.'
            : 'קוראות. רוצות שינוי? כותבות ל-Gemini, למשל "תוסיף עוד 2 כרטיסיות" או "תפשט את השפה".',
          SHARE + (p.k === 'quiz' ? ' בחלון השיתוף אפשר להפעיל <b>Add leaderboard</b>: טבלת מובילים שהתלמידים רואים.' : '')
        ], p.k === 'cards' || p.k === 'close' ? 'להדפסה: בראש ה-Canvas, <b>ייצוא ל-Docs</b>, ומשם הדפסה.' : '') +
        linkField(p.k, 'הקישור ל' + esc(p.t)) +
        '<div class="row"><button class="btn ghost" type="button" id="nextp">' + (PR.indexOf(p) < 3 ? 'לתוצר הבא: ' + esc(PR[PR.indexOf(p) + 1].t) : 'סיימתי את ארבעת התוצרים') + '</button></div>' +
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
        '- שם האירוע: ' + ((e.ev || evDefault()).trim() || '[להשלים]'),
        '- תאריך: ' + ((e.date || '').trim() || '[להשלים]'),
        '- שעה: ' + ((e.time || '').trim() || '[להשלים]'),
        '- מקום: ' + ((e.place || '').trim() || '[להשלים]'),
        '- משפט הזמנה קצר וחם לתלמידים, שמתאים לפעילות שבנינו בצ׳אט הזה.',
        '- כל הטקסט בעברית, מימין לשמאל.',
        '- עיצוב צבעוני וחגיגי שמתאים לאירוע, עם קישוטים מ-SVG ואימוג׳י. בלי תמונות מבחוץ.'
      ];
      if (isUrl(link)) L.push('- בתחתית: ברקוד QR אמיתי שמוביל לכתובת ' + link.trim() + ' , ומתחתיו הכיתוב "' + cap + '". צור את הברקוד עם הספרייה qrcodejs מהכתובת ' + QR_LIB);
      L.push('- כל ההזמנה צריכה להיכנס במסך אחד, כדי שאפשר יהיה לצלם אותה ולשלוח בוואטסאפ.');
      return L.join('\n');
    }
    function v3() {
      var e = S.inv || (S.inv = {}), have = PR.filter(function (x) { return isUrl(S.L[x.k]); });
      if (!e.qr || !isUrl(S.L[e.qr])) e.qr = have.length ? (isUrl(S.L.quiz) ? 'quiz' : have[0].k) : 'quiz';
      el.innerHTML = head(3) +
        '<p>ממלאות את פרטי האירוע. הם נכנסים לבד לפרומפט.</p>' +
        '<label class="sd-l" for="iv_ev">שם האירוע</label><input class="inp" id="iv_ev" maxlength="60" value="' + esc(e.ev != null ? e.ev : evDefault()) + '" placeholder="למשל: ט״ו בשבט בשכבה ט׳">' +
        '<div class="row" style="margin-top:0"><div style="flex:1 1 140px"><label class="sd-l" for="iv_date">תאריך</label><input class="inp" id="iv_date" maxlength="30" value="' + esc(e.date || '') + '" placeholder="למשל: 3.2"></div>' +
        '<div style="flex:1 1 100px"><label class="sd-l" for="iv_time">שעה</label><input class="inp" id="iv_time" maxlength="20" value="' + esc(e.time || '') + '" placeholder="10:00"></div></div>' +
        '<label class="sd-l" for="iv_place">מקום</label><input class="inp" id="iv_place" maxlength="40" value="' + esc(e.place || '') + '" placeholder="למשל: האולם">' +
        '<label class="sd-l">לאן הברקוד מוביל?</label>' +
        (have.length ? '<div class="chips" id="iv_qr">' + have.map(function (x) { return '<button type="button" class="chip" data-q="' + x.k + '" aria-pressed="' + (x.k === e.qr) + '">' + esc(x.t) + '</button>'; }).join('') + '</div>'
          : '<p class="err" style="margin:0">עוד אין קישורים מתחנה 2. בלי קישור, ההזמנה תצא בלי ברקוד. אפשר לחזור לתחנה 2 ולהוסיף.</p>') +
        promptBlock('inv', invPrompt()) +
        how('איך עושים', [
          'לוחצות <b>העתקת הפרומפט</b> וחוזרות ל-Gemini. ' + SAME_CHAT,
          'מדביקות ושולחות. לוחצות על <b>תצוגה מקדימה</b> (Preview) ורואות את ההזמנה.',
          'רוצות שינוי? כותבות ל-Gemini, למשל "צבעים יותר רגועים", "כותרת גדולה יותר" או "תוסיף קישוטים של פרחים".',
          'הברקוד לא מופיע? כותבות ל-Gemini: "הברקוד לא מופיע, תקן אותו".',
          '<b>שומרות כתמונה:</b> צילום מסך של ההזמנה. באייפון: כפתור הצד ביחד עם הגברת עוצמה. באנדרואיד: כפתור ההפעלה ביחד עם החלשת עוצמה. אחר כך חותכות את התמונה, והיא מוכנה לוואטסאפ.',
          '<b>בודקות את הברקוד:</b> מבקשות מהזוגית לסרוק אותו מהמסך שלך עם המצלמה שלה.',
          'בסוף: ' + SHARE
        ], 'עברית בתוך תמונה ש-Gemini מצייר יוצאת משובשת. לכן בונים את ההזמנה ב-Canvas, ושם העברית יוצאת נכונה.') +
        '<label class="sd-ck"><input type="checkbox" id="iv_shot"' + (S.invShot ? ' checked' : '') + '><span>צילמתי את ההזמנה, והיא שמורה אצלי בטלפון</span></label>' +
        linkField('inv', 'הקישור להזמנה') +
        nav(3);
      var pr = { inv: invPrompt() };
      bindCommon(pr);
      function upd() { pr.inv = invPrompt(); $('bx_inv').textContent = pr.inv; save(); }
      ['ev', 'date', 'time', 'place'].forEach(function (k) { $('iv_' + k).oninput = function () { e[k] = this.value; upd(); }; });
      if ($('iv_qr')) $('iv_qr').onclick = function (ev) { var b = ev.target.closest('.chip'); if (!b) return; e.qr = b.getAttribute('data-q'); this.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', c === b); }); upd(); };
      $('iv_shot').onchange = function () { S.invShot = this.checked; save(); };
    }

    /* ---- תחנה 4: מצגת עם כל הקישורים ---- */
    function deckPrompt() {
      var L = [
        'צור ב-Canvas מצגת בעברית, מימין לשמאל, שמציגה את הפעילות שבנינו בצ׳אט הזה לבני ובנות שירות אחרים, כדי שיוכלו להעביר אותה בעצמם.',
        'השקפים:',
        '1. שם הפעילות, לאיזו כיתה ולאיזה אירוע.',
        '2. המטרה, ומה צריך להכין מראש.',
        '3. מהלך הפעילות בקצרה, עם זמנים.',
        '4. שקף לכל אחד מהתוצרים, עם משפט אחד שמתאר אותו, ומתי משתמשים בו במהלך הפעילות.',
        '5. טיפים למי שמעבירה את הפעילות.'
      ];
      var ks = ['plan', 'cards', 'quiz', 'game', 'close', 'inv'].filter(function (k) { return isUrl(S.L[k]); });
      if (ks.length) {
        L.push('');
        L.push('בשקף של כל תוצר, כתוב את הקישור שלו במלואו, כך שאפשר ללחוץ עליו:');
        ks.forEach(function (k) { L.push('- ' + LINK_NAMES[k] + ': ' + S.L[k].trim()); });
        L.push('בשקף האחרון: רשימה של כל הקישורים יחד.');
      }
      return L.join('\n');
    }
    function v4() {
      var missing = ['plan', 'cards', 'quiz', 'game', 'close', 'inv'].filter(function (k) { return !isUrl(S.L[k]); }).map(function (k) { return LINK_NAMES[k]; });
      var pr = { deck: deckPrompt() };
      el.innerHTML = head(4) +
        '<p>המצגת מרכזת במקום אחד את הפעילות שלך ואת כל הקישורים. הקישור למצגת נכנס למאגר, וכל בני ובנות השירות יכולים להשתמש בפעילות שלך.</p>' +
        (missing.length ? '<p class="mute" style="margin:6px 0">עוד אין קישור ל: ' + esc(missing.join(', ')) + '. אפשר להוסיף בתחנות הקודמות, והפרומפט יתעדכן לבד.</p>' : '<p class="sd-ok">כל הקישורים כבר בפנים.</p>') +
        promptBlock('deck', pr.deck) +
        how('איך עושים', [
          'לוחצות <b>העתקת הפרומפט</b> וחוזרות ל-Gemini. ' + SAME_CHAT,
          'מדביקות ושולחות. Gemini בונה מצגת ב-Canvas. מדפדפות בחצים ובודקות.',
          'רוצות שינוי? כותבות ל-Gemini, למשל "תוסיף שקף עם תמונה" או "פחות טקסט בכל שקף".',
          'לוחצות על הקישורים במצגת ובודקות שהם נפתחים.',
          SHARE,
          'רוצות לערוך בעצמכן? בראש ה-Canvas: <b>ייצוא ל-Slides</b>. המצגת נשמרת ב-Google Drive שלך.'
        ]) +
        linkField('deck', 'הקישור למצגת') +
        nav(4, 'לבדיקה בזוגות');
      bindCommon(pr);
    }

    /* ---- תחנה 5: בדיקה בזוגות + כרטיס למאגר ---- */
    function v5() {
      var mine = ['plan', 'cards', 'quiz', 'game', 'close', 'inv', 'deck'].filter(function (k) { return isUrl(S.L[k]); });
      el.innerHTML = head(5) +
        '<div class="note"><b>למה בודקות?</b> בינה מלאכותית כותבת בביטחון גם כשהיא טועה: ממציאה תאריך, מסמנת תשובה לא נכונה בחידון או מציעה זמנים לא מציאותיים. מי שמעבירה את הפעילות אחראית על כל מילה בה.</div>' +
        how('איך עושים', [
          'מתחלקות לזוגות ומחליפות טלפונים.',
          'כל אחת פותחת את הקישורים של הזוגית (למטה) ועוברת על הרשימה. 5 דקות לכל אחת.',
          'מסמנות מה בדקתן, ואומרות לזוגית מה מצאתן.',
          'מתקנות ב-Gemini באותו צ׳אט, למשל: "בשאלה 3 בחידון התשובה הנכונה היא... תקן".',
          'אחרי תיקון יוצרות שוב קישור ציבורי, ומחליפות את הקישור בתחנה הנכונה.',
          'תיקנתן את המערך? כותבות ל-Gemini: "כתוב שוב את הבלוק למאגר עם כל התיקונים". את הבלוק החדש מדביקות בכרטיס למטה.'
        ]) +
        '<h2>הקישורים שלי</h2>' +
        (mine.length ? '<ul class="sd-links">' + mine.map(function (k) { return '<li><span>' + esc(LINK_NAMES[k]) + '</span><a href="' + esc(S.L[k].trim()) + '" target="_blank" rel="noopener">פתיחה</a></li>'; }).join('') + '</ul>' : '<p class="mute">עוד אין קישורים.</p>') +
        '<h2>רשימת הבדיקה</h2>' +
        CHECKS.map(function (c, i) { return '<label class="sd-ck"><input type="checkbox" data-ck="' + i + '"' + (S.ck[i] ? ' checked' : '') + '><span>' + esc(c) + '</span></label>'; }).join('') +
        '<label class="sd-l" for="sd_fix">מה מצאנו ותיקנו <small>(נשאר רק אצלך)</small></label><textarea class="inp" id="sd_fix" maxlength="800">' + esc(S.fix || '') + '</textarea>' +
        '<h2>הכרטיס למאגר</h2><p class="mute" style="margin:0">אחרי הבדיקה שולחות את הפעילות למאגר באתר. המערך המלא יופיע שם כתוב, והכפתור "לפעילות המלאה" יוביל למצגת עם כל התוצרים.</p>' +
        '<div class="note" id="mc"></div>' + nav(5);
      bindCommon({});
      [].forEach.call(el.querySelectorAll('[data-ck]'), function (x) { x.onchange = function () { S.ck[x.getAttribute('data-ck')] = x.checked; save(); }; });
      $('sd_fix').oninput = function () { S.fix = this.value; save(); };
      var m = mk(); m.c = m.c || {};
      var lk = (S.L.deck || S.L.plan || '').trim(); if (isUrl(lk)) m.c.link = lk;
      if (m.step < 3) m.step = 3;
      store(MKEY, m);
      window.MACH.mount($('mc'), { post: o.post, school: (o.me || {}).school, authors: (o.me || {}).name, toast: o.toast, mode: 'sadna',
        linkLabel: 'הקישור למצגת <small>(מתחנה 4)</small>', onSent: function () { S.sent = true; save(); var t = el.querySelector('.sd-tabs button[data-go="5"]'); if (t) t.classList.add('fin'); } });
    }

    function draw() { ([v1, v2, v3, v4, v5][(S.s || 1) - 1] || v1)(); }
    draw();
  }
  window.SADNA = { mount: mount };
})();
