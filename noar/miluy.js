/* מילוי שאלוני אקלים תשפ"ז בתוך נוער (מיטל, 31.12.26). זמני: יורד לבד כשהמתג aklimNoar בשרת = "לא". השרת: Aklim.js.
   מספר ואחוז בלבד. ריבוע בתיק ובדף האקלים, שורה בבית, ו-#/miluy לפי רשת. הנתון נטען אחרי שהדף כבר על המסך. */
window.NoarMiluy = (function () {
  'use strict';
  var X = null, D = null, P = null, AT = 0, GEN = 0, NET = '';
  function reset() { GEN++; D = P = null; NET = ''; }
  function sees() { return X.open(); }
  function load() {
    if (D && Date.now() - AT < 6e5) return Promise.resolve(D);
    if (!P) {
      var gen = GEN;
      P = X.api('aklimNoar', { as: X.role() }).then(function (r) { if (gen !== GEN) return null; P = null; if (!r.ok) throw r; D = r; AT = Date.now(); return r; }, function (e) { if (gen === GEN) P = null; throw e; });
    }
    return P;
  }
  function pct(n, of) { return Math.round(100 * n / of); }
  /* ענו יותר מהמספר הכולל = המספר הכולל ישן, ולא מחשבים ממנו אחוז */
  function known(x) { return x.n != null && !!x.of && x.n <= x.of; }
  function sum(l, k) { var n = 0, of = 0; l.forEach(function (s) { if (known(s[k])) { n += s[k].n; of += s[k].of; } }); return { n: n, of: of }; }
  function num(n) { return n.toLocaleString('he'); }
  function line(x, title) {
    return '<span class="ml-l"><i>' + title + '</i>' + (x.n == null ? '<em>לא מופיע בקובץ</em>' : known(x) ? '<b>' + pct(x.n, x.of) + '%</b><em>' + num(x.n) + ' מתוך ' + num(x.of) + '</em>' : '<b>' + num(x.n) + '</b><em>ענו</em>') + '</span>';
  }
  function lines(t, s) { return line(t, 'מורים') + line(s, 'תלמידים'); }
  function tile(semel) { return '<div class="kn ml-kn"><span class="t">מילוי שאלוני אקלים תשפ"ז</span><span data-miluy="' + X.esc(semel) + '"><span class="hint">טוען…</span></span></div>'; }
  function homeStat() { return !sees() ? '' : '<a class="pstat ml-kn" href="#/miluy"><span class="t">מילוי שאלוני אקלים תשפ"ז</span><span data-miluy="all"><span class="hint">טוען…</span></span></a>'; }
  function menu(page) { return !sees() ? '' : '<a href="#/miluy"' + (page === 'miluy' ? ' class="on" aria-current="page"' : '') + '>' + X.ic('climate') + 'מילוי שאלוני אקלים</a>'; }
  function fill() {
    var q = [].slice.call(document.querySelectorAll('[data-miluy]'));
    if (!q.length || !sees()) return;
    load().then(function (r) {
      if (!r) return;
      q.forEach(function (e) {
        var k = e.dataset.miluy, s = r.schools.filter(function (x) { return x.semel === k; })[0];
        e.innerHTML = k === 'all' ? lines(sum(r.schools, 't'), sum(r.schools, 's')) : s ? lines(s.t, s.s) : '<span class="hint">אין נתון</span>';
      });
    }).catch(function () { q.forEach(function (e) { e.innerHTML = '<span class="hint">הנתון לא נטען כרגע</span>'; }); });
  }
  function when(a) { var m = /^\d{4}-(\d\d)-(\d\d) (\d\d:\d\d)$/.exec(a || ''); return m ? Number(m[2]) + '.' + Number(m[1]) + ' בשעה ' + m[3] : ''; }
  function page() {
    var hash = location.hash;
    X.side({ page: 'miluy' });
    return load().then(function (r) {
      if (!r || location.hash !== hash) return;
      var l = r.schools.map(function (s) { var h = X.school(s.semel) || {}; return { semel: s.semel, name: h.name || s.semel, network: h.network || '', t: s.t, s: s.s }; });
      var size = {}; l.forEach(function (s) { size[s.network] = (size[s.network] || 0) + 1; });
      var G = {}; l.forEach(function (s) { var k = size[s.network] > 1 ? s.network : 'נוספות'; (G[k] = G[k] || []).push(s); });
      var keys = Object.keys(G).sort(function (a, b) { return (a === 'נוספות') - (b === 'נוספות') || G[b].length - G[a].length; });
      if (keys.length < 2 || l.length <= 14) { G = { '': l }; keys = ['']; }
      if (keys.indexOf(NET) < 0) NET = keys[0];
      var draw = function () {
        /* מהנמוך לגבוה, לפי התלמידים. בלי אחוז = בסוף */
        var v = function (s) { return known(s.s) ? s.s.n / s.s.of : 9; };
        var list = G[NET].slice().sort(function (a, b) { return v(a) - v(b) || a.name.localeCompare(b.name, 'he'); });
        X.app.innerHTML = X.back('#/', 'חזרה לכל בתי הספר') + '<div class="page-head"><h1>מילוי שאלוני אקלים תשפ"ז</h1><div class="meta">' + (l.length === 1 ? 'בית ספר אחד' : l.length + ' בתי ספר') + ' · נתוני ' + when([r.at.t, r.at.s].filter(Boolean).sort()[0]) + '</div></div>' +
          '<div class="card ml-sum">' + lines(sum(l, 't'), sum(l, 's')) + '</div>' +
          (keys.length > 1 ? '<div class="ctrl"><div class="seg ml-seg" role="group" aria-label="רשת">' + keys.map(function (k, i) { return '<button type="button" data-i="' + i + '" aria-pressed="' + (k === NET) + '"' + (k === NET ? ' class="on"' : '') + '>' + X.esc(k) + ' (' + G[k].length + ')</button>'; }).join('') + '</div></div>' : '') +
          '<div class="ml-g">' + list.map(function (s) { return '<a class="kn ml-kn" href="#/s/' + X.esc(s.semel) + '"><span class="t">' + X.esc(s.name) + '</span>' + lines(s.t, s.s) + '</a>'; }).join('') + '</div>' +
          '<p class="src">אחוז התלמידים מחושב מנוכחות נובמבר, ואחוז המורים ממספר המורים בתשפ"ו. כשאין מספר כולל מעודכן מוצג רק מספר העונים, והוא לא נכלל באחוז הכולל.</p>';
        [].forEach.call(X.app.querySelectorAll('.ml-seg button'), function (b) { b.onclick = function () { NET = keys[Number(b.dataset.i)]; draw(); }; });
      };
      draw(); window.scrollTo(0, 0);
    }, function (e) {
      if (location.hash !== hash) return;
      if (e && e.message === 'session') return;
      X.app.innerHTML = X.back('#/', 'חזרה לכל בתי הספר') + '<div class="card"><p>קובץ המעקב לא נקרא כרגע. מנסים שוב בעוד כמה דקות.</p></div>';
    });
  }
  return { init: function (x) { X = x; }, reset: reset, sees: sees, menu: menu, tile: tile, homeStat: homeStat, fill: fill, page: page };
})();
