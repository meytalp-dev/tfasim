/* הדמיית התהליך המלא (17.12.26) — רק בדף ההדגמה (נבנה ב-build.mjs).
   בלוח: קישור בולט לבית הספר לבדיקה. בבית הספר לבדיקה: פס 8 השלבים, "המשך" (השרת מבצע את הפעולה הבאה בשם האחראי.ת),
   "לראות את המסך של…" (מחליף מבט לאותו אדם), "חזרה למבט הכללי" ו"להתחיל מחדש" (רק בית הספר הזה). */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbxYqljlX5_DF2hAGMPLGk4B3AJDn-nwwN92vbOkN09Xtto3mAnph-ERRO1pWV59z9l8/exec', SEMEL = '90001';
  var VROLE = { 'מנהל': 'מנהלים', 'מפקח מקצועי': 'מפקחים מקצועיים', 'מפקח טיפולי': 'מפקחות טיפוליות', 'מפקח': 'מפקחים פדגוגיים', 'רשת': 'רשתות', 'רפרנט אופק': 'רפרנט אופק תעסוקתי', 'ספיאנס': 'דורית · עולים', 'מאשר סלים': 'מאשר הסלים', 'מטה': 'רכזת הוועדה', 'ועדה': 'ועדת תכנון תקציבים ונוער' };
  var GO = { draft: 'send', pro: 'signs', sup: '', net: 'send', mateh: 'send', vaada: 'send', fin: 'send', done: '' };
  var css = '.simbar{max-width:1180px;margin:14px auto 0;padding:14px 16px;border:1px solid #C9D6EA;border-radius:10px;background:#F3F7FD;color:#14305A;font:400 15px/1.5 "IBM Plex Sans Hebrew",system-ui,sans-serif}' +
    '.simbar h2{margin:0 0 8px;font-size:17px;font-weight:600}.simbar .lead{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.simbar .lead span{flex:1;min-width:200px}' +
    '.simbar ol{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px;padding:0;counter-reset:s}' +
    '.simbar li{counter-increment:s;display:flex;align-items:center;gap:6px;padding:5px 10px;border:1px solid #C9D6EA;border-radius:999px;background:#fff;font-size:14px;color:#5B6B80}' +
    '.simbar li::before{content:counter(s);display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#E3EAF5;font-size:12px;font-weight:600}' +
    '.simbar li.ok{color:#1F6B3A;border-color:#B7DCC3;background:#F1FAF4}.simbar li.ok::before{content:"✓";background:#CDEBD7}' +
    '.simbar li.now{color:#fff;background:#14305A;border-color:#14305A;font-weight:600}.simbar li.now::before{background:#E8913A;color:#fff}' +
    '.simbar .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.simbar .simwho{flex:1 1 100%;margin-bottom:2px}' +
    '.simbar button,.simbar a.sb{font:inherit;font-size:15px;border:1px solid #14305A;background:#fff;color:#14305A;border-radius:8px;padding:7px 14px;cursor:pointer;text-decoration:none}' +
    '.simbar button.main,.simbar a.sb.main{background:#14305A;color:#fff}.simbar button.lite{border-color:#B9C3D0;color:#5B6B80}.simbar button:disabled{opacity:.6;cursor:wait}' +
    '.simbar .err{color:#B3261E;flex:1 1 100%}' +
    '@media (max-width:700px){.simbar{margin:10px 10px 0}.simbar .row>button{flex:1 1 100%;text-align:center}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var bar = document.createElement('section'); bar.className = 'simbar'; bar.id = 'simbar'; bar.dir = 'rtl'; bar.hidden = true;
  var app = document.getElementById('app'); app.parentNode.insertBefore(bar, app);
  var S = null, busy = false, err = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function call(step) {
    var go = function (u) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'sbxSim', step: step }) }).then(function (r) { return r.json(); }); };
    return (window.ApiRoute ? ApiRoute.url(API) : Promise.resolve(API)).then(go);
  }
  function where() { var h = location.hash.replace(/^#/, ''); return /^s\//.test(h) ? (h.split('/')[1] === SEMEL ? 'sim' : 'other') : 'board'; }
  function sel() { return document.getElementById('vsel'); }
  function curView() { var s = sel(); if (!s || !s.value) return ''; var o = s.options[s.selectedIndex]; return o ? o.textContent : ''; }
  function optFor(w) {
    var s = sel(); if (!s) return null;
    return Array.prototype.find.call(s.options, function (o) { return o.textContent.indexOf(w.name) === 0 && o.parentElement.label === VROLE[w.role]; }) || null;
  }
  function draw() {
    var w = where();
    if (w === 'other') { bar.hidden = true; return; }
    bar.hidden = false;
    if (w === 'board') {
      bar.innerHTML = '<div class="lead"><span><b>הדמיית התהליך המלא</b> · בית ספר לבדיקה שעובר את כל השלבים, מהמנהל.ת ועד אישור סופי, בלחיצה על "המשך".</span>' +
        '<a class="sb main" href="#s/' + SEMEL + '">להדמיית התהליך המלא</a></div>';
      return;
    }
    if (!S) { bar.innerHTML = '<h2>הדמיית התהליך · בית ספר לבדיקה</h2><div>טוען…</div>'; return; }
    var ol = S.stages.map(function (s, i) { return '<li class="' + (i < S.at ? 'ok' : i === S.at ? 'now' : '') + '">' + esc(s.label) + '</li>'; }).join('');
    var mine = S.who && curView().indexOf(S.who.name) === 0;
    var h = '<h2>הדמיית התהליך · בית ספר לבדיקה</h2><ol>' + ol + '</ol><div class="row">' +
      '<div class="simwho">' + (S.status === 'done' ? 'התכנון אושר סופית. אפשר להתחיל מחדש.' : 'עכשיו אצל: <b>' + esc(S.who.label) + '</b>') +
      (curView() ? ' · מוצג המסך של ' + esc(mine ? S.who.label : curView().split(' · ')[0]) : '') + '</div>';
    if (S.next) h += '<button type="button" class="main" data-a="next"' + (busy ? ' disabled' : '') + '>' + esc(S.next) + '</button>';
    if (!mine && S.status !== 'done') h += '<button type="button" data-a="view"' + (busy ? ' disabled' : '') + '>לראות את המסך של ' + esc(S.who.label) + '</button>';
    if (curView()) h += '<button type="button" data-a="all"' + (busy ? ' disabled' : '') + '>חזרה למבט הכללי</button>';
    h += '<button type="button" class="lite" data-a="reset"' + (busy ? ' disabled' : '') + '>להתחיל מחדש</button>';
    if (err) h += '<div class="err">' + esc(err) + '</div>';
    bar.innerHTML = h + '</div>';
  }
  function load() { call('state').then(function (r) { if (r && r.ok) { S = r; draw(); } }).catch(function () {}); }
  /* מחליף מבט דרך בורר "מצב בדיקה" של הדף, ונשאר בבית הספר לבדיקה, בלשונית שבה מחליטים */
  function view(v, sec) {
    var s = sel(); if (!s) return;
    s.value = v; s.dispatchEvent(new Event('change'));
    var n = 0, t = setInterval(function () {
      if (s.disabled && n++ < 60) return;
      clearInterval(t);
      location.hash = '#s/' + SEMEL + (sec ? '/' + sec : '');
      draw();
    }, 250);
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b || busy) return;
    var a = b.getAttribute('data-a');
    if (a === 'view') { var o = optFor(S.who); if (o) view(o.value, GO[S.status]); return; }
    if (a === 'all') { view('', ''); return; }
    if (a === 'reset' && !confirm('להחזיר את בית הספר לבדיקה להתחלה? רק בית הספר הזה מתאפס.')) return;
    busy = true; err = ''; draw();
    call(a).then(function (r) {
      busy = false;
      if (!r || !r.ok) { err = 'הפעולה לא הצליחה. מנסים שוב בעוד רגע.'; draw(); return; }
      S = r;
      /* הדף מציג את בית הספר מחדש, עם השלב החדש */
      location.reload();
    }).catch(function () { busy = false; err = 'אין חיבור לשרת. מנסים שוב בעוד רגע.'; draw(); });
  });
  window.addEventListener('hashchange', draw);
  /* הבורר של מצב בדיקה נבנה אחרי הכניסה — מציירים שוב כשהוא מופיע או משתנה */
  new MutationObserver(function () { if (where() === 'sim') draw(); }).observe(document.getElementById('viewbar'), { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  draw(); load();
})();
