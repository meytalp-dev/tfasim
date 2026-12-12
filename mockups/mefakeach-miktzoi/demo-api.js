/* דמו לאישור (12.12.26): אותו דף ואותה לוגיקה (logic.js = Logic.js של השרת), אבל "השרת" רץ בדפדפן על נתוני דוגמה.
   שום דבר לא נשמר ולא נשלח. הדף האמיתי: tfasim.pedagogiamh.co.il/mefakeach-miktzoi/#k=<קישור אישי>. */
(function () {
  'use strict';
  var API = 'https://demo.invalid/api';
  window.MEF_API = API;
  var MEGAMOT = { '2249': 'אוטוטק/אוטוטרוניקה', '1630': 'מכטרוניקה', '8122': 'שיווק דיגיטלי' };
  var SUP = { k: 'demo-key-0000', name: 'מפקח.ת לדוגמה', megamot: ['2249', '1630', '8122'] };
  var now = Date.now(), n = 0;
  function iso(d) { return new Date(now - d * 864e5).toISOString(); }
  function id() { return 'd' + (++n); }
  var items = [
    { id: id(), createdAt: iso(6), supK: SUP.k, kind: 'tour', megamot: '2249', grades: 'י,יא', title: 'סיור במוסך חשמלי — רכב היברידי', desc: 'ביקור של שעתיים, כולל הדגמת אבחון ממוחשב. מתאים לקבוצה של עד 20 תלמידים.', link: '', fileId: '', fileName: '', status: 'באתר', note: '', approvedAt: iso(5) },
    { id: id(), createdAt: iso(2), supK: SUP.k, kind: 'deck', megamot: '1630', grades: 'all', title: 'מצגת פתיחת שנה — מכטרוניקה', desc: '', link: '', fileId: 'demo', fileName: 'מכטרוניקה-פתיחה.pptx', status: 'באתר', note: '', approvedAt: iso(2) }
  ];
  var terms = [
    { id: id(), supK: SUP.k, code: '2249', subject: 'en', term: 'torque wrench', explain: 'מפתח מומנט — מהדקים ברגים לפי הוראות היצרן', grade: 'י', status: 'באתר' },
    { id: id(), supK: SUP.k, code: '2249', subject: 'en', term: 'diagnostic scanner', explain: 'מכשיר אבחון ממוחשב', grade: 'all', status: 'באתר' }
  ];
  var chunks = {};
  function url() { return '#demo-file'; }
  var BOT = {
    en: [['spark plug', 'מצת — חלק במנוע שמצית את התערובת', 'ט'], ['fault code', 'קוד תקלה שמופיע במחשב האבחון', 'י'], ['hybrid battery', 'סוללת רכב היברידי — כולל כללי בטיחות במתח גבוה', 'יא'],
      ['service manual', 'מדריך שירות של היצרן', 'י'], ['coolant', 'נוזל קירור', 'ט'], ['brake caliper', 'קליפר בלמים', 'י']],
    math: [['יחס העברה', 'כמה סיבובים של גלגל השיניים המניע לסיבוב אחד של המונע — 3:1', 'יא'], ['סבולת', 'קוטר 20 מ"מ ± 0.05 — מה הטווח המותר', 'י'],
      ['אחוז הנחה', 'חלק במחיר 480 ₪ עם 15% הנחה ללקוח קבוע', 'ט'], ['המרת יחידות', 'ניוטון-מטר ל-פאונד-פיט במפתח המומנט', 'יא']]
  };
  function handle(b) {
    if (b.k !== SUP.k) return { ok: false, error: 'key' };
    switch (b.action) {
      case 'me': var v = myView(SUP, items, terms, MEGAMOT, url); v.ok = true; v.requireApproval = REQUIRE_APPROVAL; return v;
      case 'start':
        var c = cleanItem(b.f, SUP);
        if (!c.ok) return { ok: false, error: 'fields', fields: c.errors };
        var r = c.clean, f = r.file;
        var row = { id: id(), createdAt: new Date().toISOString(), supK: SUP.k, kind: r.kind, megamot: r.megamot, grades: r.grades,
          title: r.title, desc: r.desc, link: r.link, fileId: '', fileName: f ? f.name : '', fileSize: f ? f.size : '',
          chunks: f ? chunkCount(f.size) : 0, status: f ? 'טיוטה' : finalStatus(), note: '' };
        items.push(row);
        return { ok: true, id: row.id, chunks: row.chunks, chunkSize: CHUNK_RAW, status: row.status };
      case 'chunk': (chunks[b.id] = chunks[b.id] || [])[b.i] = 1; return { ok: true, i: b.i, f: 'x' };
      case 'done':
        var it = items.filter(function (x) { return x.id === b.id; })[0];
        it.fileId = 'demo'; it.status = finalStatus(); return { ok: true, status: it.status };
      case 'delItem': items.forEach(function (x) { if (x.id === b.id) x.status = 'נמחק'; }); return { ok: true };
      case 'addTerms':
        var ct = cleanTerms(b.terms, SUP); if (!ct.terms.length) return { ok: false, error: 'fields' };
        var have = {}; terms.forEach(function (t) { if (t.status !== 'נמחק') have[termKey(t)] = 1; });
        var added = 0, dup = 0;
        ct.terms.forEach(function (t) { if (have[termKey(t)]) { dup++; return; } have[termKey(t)] = 1; added++;
          terms.push({ id: id(), supK: SUP.k, code: t.code, subject: t.subject, term: t.term, explain: t.explain, grade: t.grade, status: finalStatus() }); });
        return { ok: true, added: added, dup: dup };
      case 'delTerm': terms.forEach(function (t) { if (t.id === b.id) t.status = 'נמחק'; }); return { ok: true };
      case 'ask':
        var a = cleanAsk(b, SUP, MEGAMOT); if (!a.ok) return { ok: false, error: 'fields' };
        var list = BOT[a.subject].map(function (x) { return { term: x[0], explain: x[1], grade: x[2] }; });
        return { ok: true, reply: { intro: 'בדמו אלה הצעות קבועות. בדף האמיתי העוזר מציע מושגים לפי המקצוע והשכבות שבחרת.', terms: list,
          next: a.subject === 'en' ? ['עוד מושגים של בטיחות', 'מושגים לשיחה עם לקוח'] : ['עוד חישובים מהמוסך', 'תרגיל לדוגמה'] } };
    }
    return { ok: false, error: 'action' };
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (u, opt) {
    if (String(u).indexOf(API) !== 0) return realFetch(u, opt);
    var out;
    try { out = handle(JSON.parse((opt && opt.body) || '{}')); } catch (e) { out = { ok: false, error: 'server' }; }
    return new Promise(function (res) {
      setTimeout(function () { res({ json: function () { return Promise.resolve(JSON.parse(JSON.stringify(out))); } }); }, 250);
    });
  };
  if (!/[#&]k=/.test(location.hash)) location.hash = 'k=' + SUP.k;
  /* קישורי קבצים בדמו לא פותחים כלום */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#demo-file"]');
    if (a) { e.preventDefault(); var t = document.getElementById('toast'); t.textContent = 'בדמו הקבצים לא נשמרים. בדף האמיתי הקובץ נפתח מהדרייב.'; t.hidden = false; setTimeout(function () { t.hidden = true; }, 3500); }
  });
})();
