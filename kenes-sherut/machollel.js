/* מחולל פרומפטים לפעילות + כרטיס למאגר (7.12.26).
   קובץ אחד משותף: הדף המלווה של הכנס (tfasim/kenes-sherut/) ומדור בני ובנות השירות באתר (pedagogiamh.co.il/sherut/).
   שינוי כאן = להעתיק לשני המקומות.
   MACH.mount(el, {post, school, authors, askSchool, schools, toast, onSent, onNext, nextLabel})
   - onNext (רשות): בשלב הפרומפט, הכפתור "הלאה" קורא לה במקום לעבור לכרטיס (הסדנה בכנס).
   - mode:'sadna' (רשות): פרומפט של מערך מלא + הצעה ל-4 תוצרים (sadna.js). linkLabel (רשות): תווית שדה הקישור בכרטיס.
   - post(obj) → Promise<{ok}> ששולחת {a:'card',...} לשרת kenes-sherut-gas
   - askSchool=true: הכרטיס מבקש בית ספר ושמות (באתר). בדף המלווה הם מגיעים מהכניסה.
   המצב נשמר ב-localStorage, כי בטלפון יוצאים ל-Gemini וחוזרים. */
(function () {
  'use strict';
  var KEY = 'machollel-v1';
  var TOPICS = ['הפסקה פעילה', 'חג ומועד', 'טקס', 'היכרות וגיבוש', 'מוגנות ושייכות', 'שיח ערכי', 'יצירה'];
  var OPEN = 'נושא פתוח';
  /* נושאים שחייבים פירוט: [כותרת השדה, דוגמה] */
  var MUST = { 'חג ומועד': ['איזה חג או מועד?', 'למשל: חנוכה'], 'טקס': ['איזה טקס?', 'למשל: יום הזיכרון'], 'שיח ערכי': ['איזה ערך?', 'למשל: כבוד הדדי'] };
  MUST[OPEN] = ['על מה הפעילות?', 'למשל: יום המשפחה'];
  function tfLabel(t) { return MUST[t] ? MUST[t][0] : 'פרטו (רשות)'; }
  function tfPh(t) { return MUST[t] ? MUST[t][1] : ''; }
  var GEMINI = 'https://gemini.google.com/app';
  var GUIDE = 'https://tfasim.pedagogiamh.co.il/shagririm/mifgash-04/';
  var Q = [
    { k: 'topic', t: 'נושא', req: 1, one: 1, o: TOPICS.concat([OPEN]) },
    { k: 'grade', t: 'כיתה', req: 1, o: ['ט׳', 'י׳', 'י״א', 'י״ב', 'י״ג–י״ד'] },
    { k: 'goal', t: 'מטרה', req: 1, o: ['גיבוש', 'היכרות', 'למידה', 'עבודת צוות', 'שיתוף פעולה', 'דיון', 'אחר'] },
    { k: 'desc', t: 'ספרו בקצרה על הכיתה', req: 1, text: 1, ph: 'למשל: 18 תלמידים, אנרגטיים, חלקם מתקשים בקריאה, עוד לא ממש מגובשים' },
    { k: 'means', t: 'אילו אמצעים עומדים לרשותכן?', req: 1, o: ['כרטיסיות להדפסה', 'דף להדפסה', 'מצגת על המסך', 'הטלפונים של התלמידים', 'לוח וטושים', 'בלי ציוד'] },
    { k: 'dur', t: 'משך', req: 1, one: 1, o: ['10 דק׳', '15 דק׳', '20 דק׳', '30 דק׳', '45 דק׳', 'אחר'] },
    { k: 'ppl', t: 'כמה משתתפים', req: 1, one: 1, o: ['עד 10', 'חצי כיתה', 'כיתה שלמה', 'שכבה', 'כל בית הספר'] },
    { k: 'place', t: 'איפה', req: 1, one: 1, o: ['כיתה', 'חצר', 'אולם'] },
    { k: 'kind', t: 'סוג הפעילות', o: ['משחק', 'חידון', 'תחנות', 'דיון', 'יצירה', 'תנועה', 'בינגו', 'טאבו', 'מלחמת קלפים', 'דומינו'] },
    { k: 'energy', t: 'אנרגיה', one: 1, o: ['רגועה', 'עם תנועה ורעש'] },
    { k: 'sens', t: 'רגישויות', text: 1, ph: 'למשל: תלמיד שאיבד הורה, נושא שמעורר מחלוקת בכיתה' },
    { k: 'close', t: 'איך סוגרים את הפעילות', o: ['שאלה לדיון', 'משפט אישי', 'תוצר שנשאר על הקיר', 'סבב מילה אחת'] }
  ];
  var CSS = '.mc-kick{font-size:.85rem;color:#7a6f60;margin:0}.mc-l{display:block;font-weight:700;margin:16px 0 8px}.mc-l small{font-weight:400;color:#7a6f60}' +
    '.mc-more{margin-top:18px;border-top:1px dashed #d8cdb6;padding-top:6px}.mc-more summary{cursor:pointer;font-weight:700;padding:8px 0}' +
    '.mc-box{background:#fff;border:1.5px solid #E3D9C6;border-radius:12px;padding:12px 14px;white-space:pre-wrap;font-size:.92rem;line-height:1.55;max-height:300px;overflow:auto;direction:rtl;text-align:right}' +
    '.mc-steps{margin:10px 0 0;padding-inline-start:20px}.mc-steps li{margin:4px 0}' +
    '.mc-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.mc-acts .btn{flex:1 1 180px}' +
    '.mc-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.mc-tags span{background:#fff;border:1px solid #E3D9C6;border-radius:99px;padding:3px 10px;font-size:.82rem}' +
    '.mc-guide{display:inline-block;margin-top:10px;font-size:.9rem;color:#2F6FB5;font-weight:700}' +
    '.mc-card{background:#fff;border:1.5px solid #E3D9C6;border-radius:14px;padding:12px 14px;margin:14px 0}.mc-card h3{margin:0 0 6px}.mc-card h4{margin:12px 0 4px;font-size:.95rem}.mc-card p{margin:4px 0}.mc-card ol{margin:4px 0;padding-inline-start:20px}' +
    '.mc-nav{display:flex;gap:6px;margin:0 0 12px}.mc-nav i{flex:1;height:5px;border-radius:9px;background:#E3D9C6}.mc-nav i.on{background:var(--mc-acc,#A57A2E)}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { step: 1, a: {} }; } catch (e) { return { step: 1, a: {} }; } }
  function save(S) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var OTH = { goal: { l: 'מה המטרה?', ph: 'למשל: הנצחה וכבוד', er: 'כתבו מה המטרה.' }, dur: { l: 'כמה זמן?', ph: 'למשל: 60 דק׳', er: 'כתבו כמה זמן.' } };
  function hasOth(a, k) { var v = a[k]; return Array.isArray(v) ? v.indexOf('אחר') >= 0 : v === 'אחר'; }
  function val(a, k) { var v = a[k]; if (OTH[k]) { var f = (a[k + 'Free'] || '').trim(); v = Array.isArray(v) ? v.map(function (x) { return x === 'אחר' ? f : x; }).filter(Boolean) : v === 'אחר' ? f : v; } return Array.isArray(v) ? v.join(', ') : (v || ''); }
  function topicText(a) { var f = (a.topicFree || '').trim(); return a.topic === OPEN ? f : (a.topic || '') + (f ? ' · ' + f : ''); }

  function buildPrompt(a, mode) {
    if (mode === 'sadna') return buildSadna(a);
    var L = [];
    L.push('אני בת שירות לאומי בבית ספר תיכון מקצועי. עזור לי לתכנן פעילות לתלמידים.');
    L.push('');
    L.push('נושא: ' + topicText(a));
    L.push('כיתה: ' + val(a, 'grade'));
    L.push('מטרה: ' + val(a, 'goal'));
    L.push('על הכיתה: ' + (a.desc || '').trim());
    L.push('משך: ' + val(a, 'dur'));
    L.push('משתתפים: ' + val(a, 'ppl'));
    L.push('מקום: ' + val(a, 'place'));
    L.push('אמצעים: ' + val(a, 'means'));
    if (val(a, 'kind')) L.push('סוג הפעילות: ' + val(a, 'kind'));
    if (val(a, 'energy')) L.push('אנרגיה: ' + val(a, 'energy'));
    if ((a.sens || '').trim()) L.push('רגישויות שחשוב לדעת: ' + a.sens.trim());
    L.push('');
    L.push('מה אני צריכה ממך:');
    L.push('1. מהלך הפעילות צעד אחר צעד, עם זמן לכל שלב.');
    L.push('2. כל החומרים מוכנים לשימוש. אם צריך כרטיסיות או דפים, בנה אותם ב-Canvas כך שאפשר להדפיס ישר.');
    L.push('3. איך סוגרים את הפעילות' + (val(a, 'close') ? ': ' + val(a, 'close') + '.' : ', עם הצעה אחת.'));
    L.push('4. טיפ אחד למי שמנחה.');
    L.push('');
    L.push('כללים: עברית פשוטה שמתאימה לגיל. החוקים צריכים להיות קצרים, כך שאפשר להסביר אותם בדקה. אל תמציא עובדות, שמות או תאריכים. במקום שחסר מידע כתוב [להשלים].');
    L.push('');
    L.push('בסוף התשובה כתוב בנפרד, בדיוק בפורמט הזה:');
    L.push('שם הפעילות: (עד 5 מילים)');
    L.push('תקציר למאגר: (2–3 משפטים: מה עושים, למי זה מתאים, ומה התלמידים לוקחים מזה)');
    return L.join('\n');
  }
  /* הסדנה בכנס (sadna.js): מערך פעילות מלא + הצעה לארבעה תוצרים שנבנים בתחנה 2 */
  function buildSadna(a) {
    var L = [];
    L.push('אני בת שירות לאומי בבית ספר תיכון מקצועי. בנה לי ב-Canvas מערך פעילות מלא לתלמידים, שאוכל להעביר בכיתה. כתוב אותו כמסמך טקסט, לא כדף אינטרנט ולא כקוד.');
    L.push('');
    L.push('נושא: ' + topicText(a));
    L.push('כיתה: ' + val(a, 'grade'));
    L.push('מטרה: ' + val(a, 'goal'));
    L.push('על הכיתה: ' + (a.desc || '').trim());
    L.push('משך: ' + val(a, 'dur'));
    L.push('משתתפים: ' + val(a, 'ppl'));
    L.push('מקום: ' + val(a, 'place'));
    L.push('אמצעים: ' + val(a, 'means'));
    if (val(a, 'kind')) L.push('סוג הפעילות: ' + val(a, 'kind'));
    if (val(a, 'energy')) L.push('אנרגיה: ' + val(a, 'energy'));
    if ((a.sens || '').trim()) L.push('רגישויות שחשוב לדעת: ' + a.sens.trim());
    L.push('');
    L.push('מה צריך להיות במערך:');
    L.push('1. מטרת הפעילות, במשפט אחד.');
    L.push('2. פתיחה, עם זמן.');
    L.push('3. מהלך הפעילות צעד אחר צעד, עם זמן לכל שלב, והוראות שאפשר להגיד לכיתה בקול.');
    L.push('4. סיכום' + (val(a, 'close') ? ': ' + val(a, 'close') + '.' : ', עם הצעה אחת.'));
    L.push('5. רשימת חומרים וציוד.');
    L.push('6. טיפ אחד למי שמנחה, ומה עושים אם חלק מהכיתה לא משתף פעולה.');
    L.push('7. הצעה לתוצרים: בהמשך אבנה לפעילות הזו ארבעה תוצרים: כרטיסיות עבודה, חידון, משחק ופעילות סיכום קצרה. כתוב לכל אחד משפט אחד: מה יהיה בו ואיפה הוא נכנס במהלך הפעילות. עוד לא לבנות אותם.');
    L.push('');
    L.push('כללים: מותאם לגיל: בני נוער בתיכון מקצועי, לא ילדים. שפה, דוגמאות ורמת חשיבה של בני נוער, בלי משימות ברמת בית ספר יסודי. החוקים צריכים להיות קצרים, כך שאפשר להסביר אותם בדקה. אל תמציא עובדות, שמות או תאריכים. במקום שחסר מידע כתוב [להשלים].');
    return L.join('\n');
  }
  /* פרטי הפעילות למאגר (מצב הסדנה): מבקשים מ-Gemini בסוף, אחרי הבדיקה, כדי שייכנסו התיקונים */
  var REPO = ['כתוב את מערך השיעור למאגר הפעילויות, כולל כל התיקונים שעשינו. טקסט רגיל, בלי כוכביות ובלי טבלה, עד 4,000 תווים, בדיוק בפורמט הזה:',
    'שם הפעילות: (עד 5 מילים)',
    'תקציר למאגר: (2–3 משפטים: מה עושים, למי זה מתאים, ומה התלמידים לוקחים מזה)',
    'שלבים:',
    '1. (כל ההנחיות למפעילה, שלב אחר שלב: מה עושים, מה אומרים לכיתה, באיזה תוצר משתמשים, וכמה דקות)',
    '2. ...',
    'חומרים: (שורה אחת)',
    'טיפ: (משפט אחד או שניים למי שמנחה)'].join('\n');
  /* פרטי הפעילות: שם, תקציר, ובמצב הסדנה גם שלבים, חומרים וטיפ */
  function parseTail(txt) {
    var t = String(txt || '').replace(/\*\*/g, '').replace(/\r/g, '');
    if (/^\s*שלבים\s*[:：]/m.test(t)) {
      var lab = { title: 'שם הפעילות', summary: 'תקציר למאגר', steps: 'שלבים', materials: 'חומרים[^:：\\n]{0,20}', tip: 'טיפ[^:：\\n]{0,25}' }, keys = Object.keys(lab), out = {};
      keys.forEach(function (k, i) {
        var nxt = keys.slice(i + 1).map(function (x) { return lab[x]; }).join('|');
        var m = t.match(new RegExp('^\\s*' + lab[k] + '\\s*[:：]\\s*([\\s\\S]*?)' + (nxt ? '(?=^\\s*(?:' + nxt + ')\\s*[:：]|$(?![\\s\\S]))' : '$(?![\\s\\S])'), 'm'));
        out[k] = m ? m[1].trim().replace(/\n{2,}/g, '\n') : '';
      });
      return out;
    }
    return parseOld(t);
  }
  function parseOld(txt) {
    var t = String(txt || '').replace(/\*\*/g, '').replace(/\r/g, '');
    var m1 = t.match(/שם הפעילות\s*[:：]\s*(.+)/), m2 = t.match(/תקציר למאגר\s*[:：]\s*([\s\S]+)/);
    return { title: m1 ? m1[1].trim() : '', summary: m2 ? m2[1].trim().replace(/\n{2,}/g, '\n') : '' };
  }
  function durNum(a) { var m = val(a, 'dur').match(/\d+/); return m ? m[0] : ''; }

  function mount(el, o) {
    o = o || {};
    if (!document.getElementById('mc-css')) { var st = document.createElement('style'); st.id = 'mc-css'; st.textContent = CSS; document.head.appendChild(st); }
    var S = load();
    function $(id) { return el.querySelector('#' + id); }
    function nav(n) { return '<div class="mc-nav" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<i' + (i <= n ? ' class="on"' : '') + '></i>'; }).join('') + '</div>'; }
    function go(n) { S.step = n; save(S); draw(); el.scrollIntoView({ block: 'start' }); }
    function draw() { (S.step === 3 ? vCard : S.step === 2 ? vPrompt : S.step === 4 ? vDone : vAsk)(); }

    function field(q) {
      var a = S.a, lab = '<span class="mc-l" style="font-size:1.15rem" id="lb_' + q.k + '">' + esc(q.t) + (q.req ? '' : ' <small>(רשות)</small>') + (!q.one && !q.text ? ' <small>אפשר כמה</small>' : '') + '</span>';
      if (q.text) return '<label class="mc-l" style="font-size:1.15rem" for="f_' + q.k + '">' + esc(q.t) + (q.req ? '' : ' <small>(רשות)</small>') + '</label><textarea class="inp" id="f_' + q.k + '" maxlength="400" placeholder="' + esc(q.ph || '') + '" style="min-height:76px">' + esc(a[q.k] || '') + '</textarea><div class="err" id="e_' + q.k + '"></div>';
      var cur = a[q.k], on = function (x) { return q.one ? cur === x : (cur || []).indexOf(x) >= 0; };
      var h = lab + '<div class="chips" role="group" aria-labelledby="lb_' + q.k + '" data-k="' + q.k + '">' + q.o.map(function (x) { return '<button type="button" class="chip" aria-pressed="' + on(x) + '" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>';
      if (q.k === 'topic') h += '<div id="tfw" hidden><label class="mc-l" id="tfl" for="f_topicFree"></label><input class="inp" id="f_topicFree" maxlength="60" value="' + esc(a.topicFree || '') + '"></div>';
      if (OTH[q.k]) h += '<div id="ofw_' + q.k + '"' + (hasOth(a, q.k) ? '' : ' hidden') + '><label class="mc-l" for="f_' + q.k + 'Free">' + OTH[q.k].l + '</label><input class="inp oth" id="f_' + q.k + 'Free" maxlength="80" placeholder="' + OTH[q.k].ph + '" value="' + esc(a[q.k + 'Free'] || '') + '"></div>';
      return h + '<div class="err" id="e_' + q.k + '"></div>';
    }
    function okQ(q) {
      var v = S.a[q.k];
      if (q.k === 'topic' && MUST[v]) return (S.a.topicFree || '').trim().length > 1;
      if (OTH[q.k] && hasOth(S.a, q.k) && (S.a[q.k + 'Free'] || '').trim().length < 2) return false;
      return q.text ? (v || '').trim().length > 2 : q.one ? !!v : (v || []).length > 0;
    }
    function bind() {
      el.querySelectorAll('.chips[data-k]').forEach(function (g) {
        var q = Q.filter(function (x) { return x.k === g.getAttribute('data-k'); })[0];
        g.onclick = function (e) {
          var b = e.target.closest('.chip'); if (!b) return; var v = b.getAttribute('data-v');
          if (q.one) { S.a[q.k] = S.a[q.k] === v && !q.req ? '' : v; g.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b && S.a[q.k] === v); }); }
          else { var l = S.a[q.k] || []; var i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); S.a[q.k] = l; b.setAttribute('aria-pressed', i < 0); }
          if (OTH[q.k]) $('ofw_' + q.k).hidden = !hasOth(S.a, q.k);
          if (q.k === 'topic') { $('tfw').hidden = !S.a.topic; $('tfl').textContent = tfLabel(S.a.topic); $('f_topicFree').placeholder = tfPh(S.a.topic); }
          $('e_' + q.k).textContent = ''; save(S);
        };
      });
      el.querySelectorAll('textarea.inp,#f_topicFree,input.oth').forEach(function (t) { t.oninput = function () { S.a[t.id.slice(2)] = t.value; save(S); }; });
    }
    var REQ = Q.filter(function (q) { return q.req; }), OPT = Q.filter(function (q) { return !q.req; });
    function vAsk() {
      var i = Math.min(S.qi || 0, REQ.length), last = i === REQ.length;
      el.innerHTML = nav(1) + '<p class="mc-kick">' + (last ? 'כמעט סיימנו · שאלות רשות' : 'שאלה ' + (i + 1) + ' מתוך ' + REQ.length) + '</p>' +
        (last ? OPT.map(field).join('') : field(REQ[i])) +
        '<div class="mc-acts">' + (i ? '<button class="btn ghost" id="pv" type="button">הקודמת</button>' : '') +
        '<button class="btn" id="mk" type="button">' + (last ? 'צרו לי פרומפט' : 'הבאה') + '</button></div>';
      bind();
      if (!last && REQ[i].k === 'topic' && S.a.topic) { $('tfw').hidden = false; $('tfl').textContent = tfLabel(S.a.topic); $('f_topicFree').placeholder = tfPh(S.a.topic); }
      if ($('pv')) $('pv').onclick = function () { S.qi = i - 1; save(S); draw(); };
      $('mk').onclick = function () {
        if (!last) {
          var q = REQ[i];
          if (!okQ(q)) { $('e_' + q.k).textContent = q.k === 'topic' && MUST[S.a.topic] ? 'מלאו את השדה: ' + tfLabel(S.a.topic) : OTH[q.k] && hasOth(S.a, q.k) ? OTH[q.k].er : q.text ? 'כתבו משפט קצר.' : q.one ? 'בחרו אחת.' : 'בחרו לפחות אחת.'; return; }
          S.qi = i + 1; save(S); draw(); return;
        }
        var miss = REQ.filter(function (q) { return !okQ(q); })[0];
        if (miss) { S.qi = REQ.indexOf(miss); save(S); draw(); return; }
        S.prompt = buildPrompt(S.a, o.mode); go(2);
      };
    }
    function copy(txt) {
      var done = function () { o.toast && o.toast('הפרומפט הועתק'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, fb); else fb();
      function fb() { var t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
    }
    function vPrompt() {
      el.innerHTML = nav(2) + '<h2 style="margin-top:4px">הפרומפט שלכן</h2>' +
        '<div class="mc-box" id="pb">' + esc(S.prompt) + '</div>' +
        '<div class="mc-acts"><button class="btn" id="cp" type="button">העתיקו את הפרומפט</button><a class="btn ghost" href="' + GEMINI + '" target="_blank" rel="noopener">פתחו את Gemini</a></div>' +
        '<ol class="mc-steps"><li>ב-Gemini לוחצים על <b>כלים</b> ובוחרים <b>Canvas</b>.</li><li>מדביקים את הפרומפט ושולחים.</li><li>משפרים עם Gemini עד שהפעילות טובה, למשל "תקצר את החוקים" או "תוסיף עוד 5 כרטיסיות".</li><li>חוזרות לכאן וממלאות את הכרטיס למאגר.</li></ol>' +
        '<a class="mc-guide" href="' + GUIDE + '" target="_blank" rel="noopener">איך עובדים עם Canvas ב-Gemini? מצגת הסבר</a>' +
        '<div class="mc-acts"><button class="btn ghost" id="bk" type="button">לשנות תשובות</button><button class="btn" id="nx" type="button">קיבלנו פעילות, לכרטיס</button></div>';
      $('cp').onclick = function () { copy(S.prompt); };
      $('bk').onclick = function () { go(1); };
      if (o.onNext) {
        /* בחדר הבריחה ההוראות כבר כתובות מעל המחולל */
        el.querySelectorAll('.mc-steps,.mc-guide').forEach(function (x) { x.remove(); });
        $('nx').textContent = o.nextLabel || 'הלאה'; $('nx').onclick = function () { o.onNext(); };
      }
      else $('nx').onclick = function () { go(3); };
    }
    function vCard() {
      var c = S.c || (S.c = {}), a = S.a, full = o.mode === 'sadna';
      el.innerHTML = nav(3) + '<h2 style="margin-top:4px">כרטיס למאגר הפעילויות</h2>' +
        (full ? '<ol class="mc-steps"><li>העתיקו את הפרומפט והדביקו ב-Gemini, באותו צ׳אט.</li><li>העתיקו את התשובה של Gemini והדביקו כאן. השדות יתמלאו לבד.</li></ol>' +
          '<div class="mc-box">' + esc(REPO) + '</div><div class="mc-acts"><button class="btn" id="cpr" type="button">העתיקו את הפרומפט</button><a class="btn ghost" href="' + GEMINI + '" target="_blank" rel="noopener">פתחו את Gemini</a></div>' +
          '<label class="mc-l" for="pt">הדביקו כאן את התשובה של Gemini</label><textarea class="inp" id="pt" style="min-height:110px"></textarea>'
        : '<p style="color:#7a6f60">בסוף התשובה של Gemini יש "שם הפעילות" ו"תקציר למאגר". מעתיקים את שתי השורות ומדביקים כאן.</p>' +
          '<label class="mc-l" for="pt">הדביקו כאן</label><textarea class="inp" id="pt" placeholder="שם הפעילות: ...&#10;תקציר למאגר: ..." style="min-height:80px"></textarea>') +
        (full ? '<div id="cpv"></div><details class="mc-more" id="ced"><summary>עריכת הפרטים</summary>' : '') +
        '<label class="mc-l" for="ct">שם הפעילות</label><input class="inp" id="ct" maxlength="80" value="' + esc(c.title || '') + '"><div class="err" id="e_ct"></div>' +
        '<label class="mc-l" for="cs">תקציר</label><textarea class="inp" id="cs" maxlength="600" style="min-height:90px">' + esc(c.summary || '') + '</textarea><div class="err" id="e_cs"></div>' +
        (full ? '<label class="mc-l" for="cst">שלבי הפעילות</label><textarea class="inp" id="cst" maxlength="5000" style="min-height:160px">' + esc(c.steps || '') + '</textarea><div class="err" id="e_cst"></div>' +
          '<label class="mc-l" for="cm">חומרים</label><input class="inp" id="cm" maxlength="500" value="' + esc(c.materials != null ? c.materials : val(a, 'means')) + '">' +
          '<label class="mc-l" for="ctp">טיפ למי שמנחה</label><textarea class="inp" id="ctp" maxlength="600" style="min-height:60px">' + esc(c.tip || '') + '</textarea>' : '') +
        '<label class="mc-l" for="cl">' + (full ? 'הקישור למצגת לכיתה' : o.linkLabel || 'קישור לפעילות ב-Gemini <small>(רשות: שיתוף ← העתקת קישור)</small>') + '</label><input class="inp" id="cl" dir="ltr" inputmode="url" maxlength="400" placeholder="https://" value="' + esc(c.link || '') + '"><div class="err" id="e_cl"></div>' +
        (o.askSchool ? '<label class="mc-l" for="csc">בית ספר</label><select class="inp" id="csc"><option value="">בחרו בית ספר</option>' + (o.schools || []).map(function (s) { return '<option' + (c.school === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select><div class="err" id="e_csc"></div>' : '') +
        '<label class="mc-l" for="ca">מי בנו</label><input class="inp" id="ca" maxlength="120" value="' + esc(c.authors || o.authors || '') + '">' + (full ? '</details>' : '') +
        '<div class="mc-tags" aria-label="יתווסף לכרטיס מהתשובות">' + [topicText(a), val(a, 'grade'), val(a, 'dur'), val(a, 'goal'), val(a, 'place')].filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
        '<div class="err" id="e_send" role="alert"></div>' +
        '<div class="mc-acts">' + (full ? '' : '<button class="btn ghost" id="bk" type="button">חזרה לפרומפט</button>') + '<button class="btn" id="sd" type="button">שליחה למאגר</button></div>';
      /* תצוגה של הכרטיס כפי שיופיע במאגר: נבנית לבד מהתשובה של Gemini ומהקישורים */
      function pv() {
        if (!full) return;
        var st = String(c.steps || '').split('\n').map(function (x) { return x.replace(/^\s*\d+[.)]\s*/, '').trim(); }).filter(String), ln = o.links || [];
        $('cpv').innerHTML = !c.title ? '' : '<div class="mc-card"><h3>' + esc(c.title) + '</h3>' + (c.summary ? '<p>' + esc(c.summary) + '</p>' : '') +
          (ln.length ? '<h4>הקישורים</h4><div class="mc-tags">' + ln.map(function (l) { return '<span>' + esc(l.n) + '</span>'; }).join('') + '</div>' : '') +
          (c.materials ? '<h4>מה צריך</h4><p>' + esc(c.materials) + '</p>' : '') +
          (st.length ? '<h4>ההנחיות למפעילה</h4><ol>' + st.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '') +
          (c.tip ? '<p><b>טיפ:</b> ' + esc(c.tip) + '</p>' : '') + '</div>';
      }
      function keep() { c.title = $('ct').value; c.summary = $('cs').value; c.link = $('cl').value; c.authors = $('ca').value; if ($('csc')) c.school = $('csc').value; if (full) { c.steps = $('cst').value; c.materials = $('cm').value; c.tip = $('ctp').value; } save(S); pv(); }
      ['ct', 'cs', 'cl', 'ca', 'csc', 'cst', 'cm', 'ctp'].forEach(function (id) { var x = $(id); if (x) x.oninput = x.onchange = keep; });
      $('pt').oninput = function () { $('e_send').textContent = ''; var p = parseTail(this.value); [['title', 'ct'], ['summary', 'cs'], ['steps', 'cst'], ['materials', 'cm'], ['tip', 'ctp']].forEach(function (f) { if (p[f[0]] && $(f[1])) { $(f[1]).value = p[f[0]]; var e = $('e_' + f[1]); if (e) e.textContent = ''; } }); keep(); };
      if ($('cpr')) $('cpr').onclick = function () { copy(REPO); };
      if ($('bk')) $('bk').onclick = function () { go(2); };
      pv();
      $('sd').onclick = function () {
        keep();
        var link = (c.link || '').trim(), e = {
          ct: (c.title || '').trim() ? '' : 'חסר שם לפעילות.',
          cs: (c.summary || '').trim().length > 10 ? '' : 'חסר תקציר.',
          cst: !full || (c.steps || '').trim().length > 10 ? '' : 'חסרים שלבי הפעילות.',
          cl: !link || /^https:\/\/\S+$/.test(link) ? '' : 'הקישור צריך להתחיל ב-https://',
          csc: o.askSchool && !c.school ? 'בחרו בית ספר.' : ''
        }, bad = null;
        Object.keys(e).forEach(function (k) { var x = $('e_' + k); if (x) x.textContent = e[k]; if (e[k] && !bad) bad = k; });
        if (bad) {
          if (full && $('ced').contains($(bad))) { $('ced').open = true; if (!(c.title || '').trim()) $('e_send').textContent = 'הדביקו את התשובה של Gemini.'; }
          $(bad).focus(); return;
        }
        var btn = this; btn.disabled = true; $('e_send').textContent = '';
        o.post({
          a: 'card', title: c.title.trim(), summary: c.summary.trim(), link: link, prompt: S.prompt,
          topic: a.topic === OPEN ? 'אחר' : a.topic, topicFree: (a.topicFree || '').trim(),
          ages: val(a, 'grade'), duration: durNum(a), goal: val(a, 'goal'), participants: val(a, 'ppl'), place: val(a, 'place'),
          materials: full ? (c.materials || '').trim() : val(a, 'means'), steps: full ? (c.steps || '').trim() : '', tip: full ? (c.tip || '').trim() : '', kind: val(a, 'kind'), school: o.askSchool ? c.school : (o.school || ''), authors: (c.authors || '').trim(),
          links: full ? (o.links || []) : []
        }).then(function (r) {
          btn.disabled = false;
          if (!r || !r.ok) { $('e_send').textContent = 'לא נשלח. נסו שוב.'; return; }
          S.sent = (S.sent || 0) + 1; S.lastTitle = c.title.trim(); go(4); o.onSent && o.onSent();
        }).catch(function () { btn.disabled = false; $('e_send').textContent = 'לא נשלח. בדקו את החיבור ונסו שוב.'; });
      };
    }
    function vDone() {
      el.innerHTML = '<h2 style="margin-top:4px">הכרטיס נשלח</h2><p>"' + esc(S.lastTitle || '') + '" יופיע במאגר הפעילויות אחרי אישור.</p>' +
        '<div class="mc-acts"><button class="btn" id="nw" type="button">פעילות חדשה</button><a class="btn ghost" href="https://pedagogiamh.co.il/sherut/maagar.html" target="_blank" rel="noopener">למאגר הפעילויות</a></div>';
      $('nw').onclick = function () { S = { step: 1, qi: 0, a: {}, sent: S.sent }; save(S); draw(); };
    }
    draw();
  }
  window.MACH = { mount: mount, buildPrompt: buildPrompt, parseTail: parseTail, TOPICS: TOPICS };
})();
