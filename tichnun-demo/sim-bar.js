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
    '.simbar .simwait{flex:1 1 100%;display:flex;gap:10px;align-items:center;background:#fff;border:1px solid #C9D6EA;border-radius:8px;padding:8px 12px;font-weight:500}.simbar .simwait i{width:18px;height:18px;flex:none;border:3px solid #C9D6EA;border-top-color:#E8913A;border-radius:50%;animation:simspin .8s linear infinite}@keyframes simspin{to{transform:rotate(360deg)}}.simbar .simsec{color:#5B6B80;font-weight:400}' +
    '.simbar .simsign{flex:1 1 100%;display:flex;gap:6px;flex-wrap:wrap;align-items:center;border-top:1px solid #C9D6EA;padding-top:10px}.simbar .simsign button{font-size:14px;padding:5px 10px;border-color:#B9C3D0}.simbar .simsign button.ok{color:#1F6B3A;border-color:#B7DCC3;background:#F1FAF4}.simbar .simsign button.cur{outline:2px solid #E8913A}' +
    '.simbar .err{color:#B3261E;flex:1 1 100%}' +
    '@media (max-width:700px){.simbar{margin:10px 10px 0}.simbar .row>button{flex:1 1 100%;text-align:center}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var bar = document.createElement('section'); bar.className = 'simbar'; bar.id = 'simbar'; bar.dir = 'rtl'; bar.hidden = true;
  var app = document.getElementById('app'); app.parentNode.insertBefore(bar, app);
  var S = null, busy = false, err = '', waitText = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var KEY = 'tichnun_demo_session';
  function call(step, from, i) {
    var go = function (u) {
      var ab = new AbortController(), t = setTimeout(function () { ab.abort(); }, 60000);
      return fetch(u, { method: 'POST', signal: ab.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'sbxSim', step: step, from: from || '', i: i }) })
        .then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
    };
    return (window.ApiRoute ? ApiRoute.url(API) : Promise.resolve(API)).then(go);
  }
  /* ניתוק או תשובה משובשת: פעם אחת נוספת. ב-next זה בטוח: השרת לא מתקדם פעמיים מאותו שלב (from) */
  function callSafe(step, from, i) {
    var again = function () { return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return call(step, from, i); }); };
    return call(step, from, i).then(function (r) { return r && r.ok ? r : again(); }, again);
  }
  /* 27.12.26: מעבר למסך של מי שהשלב אצלו.ה, בטעינה אחת. sess מגיע מהשרת */
  function goTo(r, sec) {
    try { localStorage.setItem(KEY, JSON.stringify(r.sess)); } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search + '#s/' + SEMEL + (sec ? '/' + sec : '')); } catch (e) {}
    location.reload();
  }
  var tick = null, t0 = 0;
  function wait(on, text) {
    clearInterval(tick);
    waitText = on ? text : '';
    if (on) { t0 = Date.now(); tick = setInterval(function () { var s = bar.querySelector('.simsec'); if (s) s.textContent = Math.round((Date.now() - t0) / 1000) + ' שנ׳'; }, 1000); }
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
    if (S.canNet) h += '<button type="button" class="main" data-a="net"' + (busy ? ' disabled' : '') + '>מעבר ישר לרשת</button>';
    if (!mine && S.status !== 'done') h += '<button type="button" data-a="view"' + (busy ? ' disabled' : '') + '>לראות את המסך של ' + esc(S.who.label) + '</button>';
    if (curView()) h += '<button type="button" data-a="all"' + (busy ? ' disabled' : '') + '>חזרה למבט הכללי</button>';
    h += '<button type="button" class="lite" data-a="reset"' + (busy ? ' disabled' : '') + '>להתחיל מחדש</button>';
    if (waitText) h += '<div class="simwait" role="status"><i></i><span>' + esc(waitText) + '</span><span class="simsec"></span></div>';
    if (S.signers && S.signers.length) h += '<div class="simsign"><b>המאשרים (' + S.signers.filter(function (x) { return x.ok; }).length + ' מתוך ' + S.signers.length + ' חתמו):</b>' + S.signers.map(function (x, i) {
      return '<button type="button" data-a="see" data-i="' + i + '" class="' + (x.ok ? 'ok' : '') + (curView().indexOf(x.name) === 0 ? ' cur' : '') + '"' + (busy ? ' disabled' : '') + '>' + (x.ok ? '✓ ' : '') + esc(x.label) + ' · ' + esc(x.name) + '</button>'; }).join('') + '</div>';
    if (err) h += '<div class="err">' + esc(err) + '</div>';
    bar.innerHTML = h + '</div>';
  }
  function load() {
    callSafe('state').then(function (r) { if (!r || !r.ok) throw 0; S = r; err = ''; draw(); }).catch(function () {
      if (where() !== 'sim') return;
      bar.innerHTML = '<h2>הדמיית התהליך · בית ספר לבדיקה</h2><div class="row"><div class="err">אין חיבור לשרת.</div><button type="button" class="main" data-a="load">לנסות שוב</button></div>';
    });
  }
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
    if (a === 'load') { S = null; draw(); load(); return; }
    if (a === 'view') { if (S.sess) { busy = true; wait(true, 'עוברים למסך של ' + S.who.label); draw(); goTo(S, GO[S.status]); } else { var o = optFor(S.who); if (o) view(o.value, GO[S.status]); } return; }
    if (a === 'see') {
      busy = true; err = ''; wait(true, 'פותחים את המסך…'); draw();
      callSafe('see', '', Number(b.getAttribute('data-i'))).then(function (r) { if (!r || !r.ok) throw 0; goTo(r, 'signs'); })
        .catch(function () { busy = false; wait(false); err = 'המסך לא נפתח. מנסים שוב בעוד רגע.'; draw(); });
      return;
    }
    if (a === 'all') { view('', ''); return; }
    if (a === 'reset' && !confirm('להחזיר את בית הספר לבדיקה להתחלה? רק בית הספר הזה מתאפס.')) return;
    busy = true; err = '';
    wait(true, a === 'reset' ? 'מחזירים את בית הספר להתחלה…' : ('השלב מתבצע ונשמר. מיד יוצג המסך הבא…'));
    draw();
    callSafe(a, a === 'next' ? S.key : '').then(function (r) {
      if (!r || !r.ok) { busy = false; wait(false); err = 'הפעולה לא הצליחה. מנסים שוב בעוד רגע.'; draw(); return; }
      S = r;
      /* אחרי "המשך" ו"להתחיל מחדש": המסך של מי שהשלב אצלו.ה עכשיו. בסוף: המבט הכללי */
      goTo(r, a === 'reset' ? '' : GO[r.status]);
    }).catch(function () { busy = false; wait(false); err = 'אין חיבור לשרת. מנסים שוב בעוד רגע.'; draw(); });
  });
  window.addEventListener('hashchange', draw);
  /* הבורר של מצב בדיקה נבנה אחרי הכניסה — מציירים שוב כשהוא מופיע או משתנה */
  new MutationObserver(function () { if (where() === 'sim') draw(); }).observe(document.getElementById('viewbar'), { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  draw(); load();
})();
