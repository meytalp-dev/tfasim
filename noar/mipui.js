/* מיפוי בית ספרי לפיקוח (מיטל, 29.12.26). השרת: Mipui.js. השאלות: mipui-kit.js. מאגר ציבורי: אין כאן נתון על בית ספר, אדם או מייל.
   #/mipui = בתי הספר שלי, ובמטה מי מילא · #/mipui/<סמל>/<חלק> = המיפוי, חלק אחד בכל פעם. נשמר לבד, לפי שאלה. */
window.NoarMipui = (function () {
  'use strict';
  var X = null, KIT = window.MIPUI_KIT, L = null, D = null, Q = {}, BUSY = null, TM = 0, GEN = 0;
  /* L = המצב של כל בתי הספר · D = בית הספר הפתוח {semel, a} · Q = מה שעוד לא נשמר: 'סמל|שאלה' */
  var ERR = { network: 'אין חיבור לשרת.', forbidden: 'אין הרשאה למיפוי הזה.' };
  function esc(s) { return X.esc(s); }
  function el(id) { return document.getElementById(id); }
  function sees() { var r = X.role(); return X.open() && (r === 'mefakeach' || r === 'mateh'); }
  function nm(s) { var x = X.school(s); return x ? x.name : s; }
  function pending() { return !!(BUSY || Object.keys(Q).length); }
  function reset() { GEN++; L = D = BUSY = null; Q = {}; clearTimeout(TM); }
  function menu(page) { return !sees() ? '' : '<a href="#/mipui"' + (page === 'mipui' ? ' class="on" aria-current="page"' : '') + '>' + X.ic('doc') + 'מיפוי בית ספרי</a>'; }
  function tile(semel) { return !sees() ? '' : '<a href="#/mipui/' + esc(semel) + '">' + X.ic('doc') + 'מיפוי בית ספרי</a>'; }
  function api(a, o) { return X.api(a, Object.assign({ as: X.role() }, o || {})); }
  function st(s, p) { return L.schools.filter(function (x) { return x.semel === s; })[0][p]; }
  function name(k) { return k.n === 0 ? 'none' : k.n < k.of ? 'mid' : 'done'; }
  var ST = { done: ['green', 'מולא'], mid: ['amber', 'באמצע'], none: ['grey', 'טרם מולא'] };
  function tag(k) { var s = name(k); return '<span class="tag ' + ST[s][0] + '">' + ST[s][1] + '</span>'; }
  function bar(k) { return '<span class="mp-bar" aria-hidden="true"><i style="width:' + (k.of ? Math.round(100 * k.n / k.of) : 0) + '%"></i></span>'; }

  /* ===== מסך הבית של המיפוי ===== */
  function page(p) {
    var hash = location.hash, gen = GEN;
    return flush().then(function () { return api('mipuiGet', p[0] ? { semel: p[0] } : {}); }).then(function (r) {
      if (gen !== GEN || location.hash !== hash) return;
      if (!r.ok) { X.side({ page: 'mipui' }); X.app.innerHTML = X.back('#/', 'חזרה') + '<div class="card"><p>' + (ERR[r.error] || 'המיפוי לא נטען. מרעננים את הדף ומנסים שוב.') + '</p></div>'; return; }
      L = r; X.side({ page: 'mipui' });
      if (p[0]) { D = { semel: r.semel, a: r.answers }; return form(Number(p[1])); }
      D = null; X.app.innerHTML = '<div id="mp">' + (r.part && r.part !== 'all' ? mine() : nat()) + '</div>';
    });
  }
  function mine() {
    var p = L.part, S = L.schools.slice().sort(function (a, b) { return nm(a.semel).localeCompare(nm(b.semel), 'he'); }), c = count(S, p);
    return '<h1>מיפוי בית ספרי</h1><p class="lead">בוחרים בית ספר וממלאים. התשובות נשמרות לבד, ואפשר לעצור ולהמשיך אחר כך.</p>' +
      '<div class="card"><p class="mp-sum">' + sum(c, S.length) + '</p><ul class="mp-list">' + S.map(function (s) {
        var k = s[p], to = name(k) === 'none' ? 'להתחיל' : name(k) === 'mid' ? 'להמשיך' : 'לצפייה ולתיקון';
        return '<li><a href="#/mipui/' + esc(s.semel) + '"><b>' + esc(nm(s.semel)) + '</b>' + tag(k) + '<span class="mp-n n">' + k.n + ' מתוך ' + k.of + '</span>' + bar(k) + '<span class="mp-go">' + to + '</span></a></li>';
      }).join('') + '</ul></div>';
  }
  function count(S, p) { var c = { done: 0, mid: 0, none: 0 }; S.forEach(function (s) { c[name(s[p])]++; }); return c; }
  function sum(c, of) { return '<b>' + c.done + '</b> מתוך ' + of + ' מולאו' + (c.mid ? ' · <b>' + c.mid + '</b> באמצע' : '') + (c.none ? ' · <b>' + c.none + '</b> טרם מולאו' : ''); }

  /* ===== המטה: מי מילא ומי טרם ===== */
  function by(s) { return L.schools.filter(function (x) { return x.semel === s; })[0]; }
  function nat() {
    var ther = L.ther.length;
    return '<h1>מיפוי בית ספרי: מי מילא</h1><p class="lead">התשובות נפתחות לצפייה אחרי שהמפקח.ת ענו על כל השאלות.</p>' +
      block('פיקוח פדגוגי', L.sups, 'ped') + (ther ? block('פיקוח טיפולי (חלק ו׳)', L.ther, 'ther') : '<div class="card"><h2>פיקוח טיפולי (חלק ו׳)</h2><p class="muted">עוד לא הוגדרו מפקחות טיפוליות במיפוי, ולכן החלק הזה לא נספר.' + (L.part === 'all' ? ' אפשר למלא אותו מתוך כל בית ספר.' : '') + '</p></div>');
  }
  function block(title, sups, p) {
    var all = {}; sups.forEach(function (s) { s.semels.forEach(function (x) { all[x] = 1; }); });
    var S = Object.keys(all).map(by).filter(Boolean), c = count(S, p);
    return '<div class="card"><div class="mp-h"><h2>' + title + '</h2>' + (c.mid + c.none ? '<button type="button" class="btn ghost" data-mpcopy="' + p + '">העתקת מי שטרם סיימו</button>' : '') + '</div><p class="mp-sum">' + sum(c, S.length) + '</p>' +
      sups.map(function (s) {
        var R = s.semels.map(by).filter(Boolean), k = count(R, p);
        return '<details class="mp-sup"><summary><b>' + esc(s.name) + '</b><span class="n">' + k.done + ' מתוך ' + R.length + '</span>' + bar({ n: k.done, of: R.length }) + '</summary><ul class="mp-list">' + R.map(function (x) {
          var q = x[p], done = name(q) === 'done', in_ = '<b>' + esc(nm(x.semel)) + '</b>' + tag(q) + '<span class="mp-n n">' + q.n + ' מתוך ' + q.of + '</span>' + bar(q);
          return '<li>' + (done || canEdit(p) ? '<a href="#/mipui/' + esc(x.semel) + (p === 'ther' ? '/6' : '') + '">' + in_ + '<span class="mp-go">' + (!canEdit(p) ? 'לצפייה' : done ? 'לצפייה ולתיקון' : q.n ? 'להמשיך' : 'למילוי') + '</span></a>' : '<div>' + in_ + '</div>') + '</li>';
        }).join('') + '</ul></details>';
      }).join('') + '</div>';
  }
  function copyMiss(p) {
    var t = (p === 'ther' ? L.ther : L.sups).map(function (s) {
      var g = function (w) { return s.semels.filter(function (x) { return by(x) && name(by(x)[p]) === w; }).map(nm); }, a = g('none'), b = g('mid');
      return a.length + b.length ? s.name + '\n' + (a.length ? 'טרם מולא: ' + a.join(', ') + '\n' : '') + (b.length ? 'באמצע: ' + b.join(', ') + '\n' : '') : '';
    }).filter(Boolean).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { X.toast('הרשימה הועתקה'); }, function () { window.prompt('להעתקה:', t); });
  }

  /* ===== הטופס ===== */
  function info() { return by(D.semel); }
  function skip(n) { return info().noChan && KIT.some(function (k) { return k.q.some(function (q) { return q.n === n && q.x; }); }); }
  function canEdit(part) { return L.part === 'all' || L.part === part; }
  function done(q) { var a = D.a[q.n]; return !!a && (q.c.length ? !!a.v : q.f.every(function (f, i) { return !!(a.t && a.t[i]); })); }
  function qs(k) { return k.q.filter(function (q) { return q.n && !skip(q.n); }); }
  function cnt(k) { var A = qs(k); return { n: A.filter(done).length, of: A.length }; }
  function form(i) {
    if (!(i >= 1 && i <= KIT.length)) {   /* נכנסים לחלק הראשון שעוד לא הושלם */
      i = 0; KIT.forEach(function (k, j) { if (!i && canEdit(k.part)) { var c = cnt(k); if (c.n < c.of) i = j + 1; } });
      if (!i) KIT.forEach(function (k, j) { if (!i && canEdit(k.part)) i = j + 1; });
      i = i || 1;
    }
    D.i = i; var k = KIT[i - 1], ed = canEdit(k.part), s = st(D.semel, k.part), A = qs(k), h;
    X.app.innerHTML = '<div id="mp">' + X.back('#/mipui', L.part && L.part !== 'all' ? 'לכל בתי הספר שלי' : 'לכל בתי הספר') + '<h1>' + esc(nm(D.semel)) + '</h1><p class="muted">מיפוי בית ספרי · תשפ״ז</p><div id="mpP"></div>' +
      '<nav class="seg mp-tabs" id="mpT" aria-label="חלקי המיפוי"></nav><section class="card mp-form" id="mpF"></section><p id="mpSt" role="status" class="mp-st"></p></div>'; window.scrollTo(0, 0);
    if (!ed && s.n < s.of) h = '<p class="muted">' + (k.part === 'ther' ? 'את החלק הזה ממלא הפיקוח הטיפולי.' : 'את החלק הזה ממלא הפיקוח הפדגוגי.') + ' עד עכשיו נענו ' + s.n + ' מתוך ' + s.of + ' שאלות, והתשובות יופיעו כאן כשהמילוי יסתיים.</p>';
    else if (!A.length) h = '<p class="muted">בית הספר לא בחניכות, ולכן אין כאן שאלות למילוי.</p>';
    else h = k.q.map(function (q) { return typeof q === 'string' ? '<h3>' + esc(q) + '</h3>' : skip(q.n) ? '' : ask(q, ed); }).join('');
    el('mpF').innerHTML = '<h2>' + esc(k.t) + '</h2>' + h + '<div class="btns mp-mv">' + (i > 1 ? '<a class="btn ghost" href="#/mipui/' + esc(D.semel) + '/' + (i - 1) + '">הקודם</a>' : '') +
      (i < KIT.length ? '<a class="btn" href="#/mipui/' + esc(D.semel) + '/' + (i + 1) + '">לחלק הבא</a>' : '<a class="btn" href="#/mipui">סיום</a>') + '</div>';
    prog();
  }
  function ask(q, ed) {
    var a = D.a[q.n] || {}, dis = ed ? '' : ' disabled', lone = !q.c.length && q.f.length === 1;
    return '<fieldset id="mpq' + q.n + '"><legend id="mpl' + q.n + '"><span class="n">' + q.n + '.</span> ' + esc(q.t) + '</legend>' + (q.c.length ? '<div class="mp-op">' + q.c.map(function (c) {
      return '<label class="k-' + c[0] + '"><input type="radio" name="mpq' + q.n + '" value="' + c[0] + '"' + (a.v === c[0] ? ' checked' : '') + dis + '><span>' + esc(c[1]) + '</span></label>';
    }).join('') + '</div>' : '') + q.f.map(function (f, i) {
      var v = esc((a.t || [])[i] || ''), at = ' data-mpt="' + q.n + '|' + i + '"' + dis + (lone || !f[1] ? ' aria-labelledby="mpl' + q.n + '"' : '');
      return '<label class="mp-f">' + (f[1] ? '<span>' + esc(f[1]) + (q.c.length ? ' (לא חובה)' : '') + '</span>' : '') + (f[0] === 'num' ? '<input type="text" inputmode="numeric" maxlength="4"' + at + ' value="' + v + '">' : f[0] === 'line' ? '<input type="text" maxlength="200"' + at + ' value="' + v + '">' : '<textarea rows="3" maxlength="600"' + at + '>' + v + '</textarea>') + '</label>';
    }).join('') + '<p class="mp-err" role="alert"></p></fieldset>';
  }
  function prog() {
    var k = KIT[D.i - 1], ed = !!L.part, c = { n: 0, of: 0 };
    el('mpT').innerHTML = KIT.map(function (x, j) {
      var on = j + 1 === D.i, z = canEdit(x.part) ? cnt(x) : null; if (z) { c.n += z.n; c.of += z.of; }
      return '<a href="#/mipui/' + esc(D.semel) + '/' + (j + 1) + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + esc(x.t) + (z && z.of ? ' <small class="n">' + (z.n === z.of ? '✓' : z.n + '/' + z.of) + '</small>' : '') + '</a>';
    }).join('');
    el('mpP').innerHTML = ed ? '<p class="mp-sum">' + (c.n === c.of ? 'כל השאלות נענו. אפשר לתקן בכל זמן.' : 'נענו <b>' + c.n + '</b> מתוך ' + c.of + ' שאלות') + '</p>' + bar(c) : '';
  }

  /* ===== שמירה: שמירה אחת בכל רגע, ומה שהשתנה בינתיים יוצא בשמירה הבאה ===== */
  function say(t, bad) { var m = el('mpSt'); if (m) { m.textContent = t; m.classList.toggle('bad', !!bad); } }
  function changed(n, now) {
    var f = el('mpq' + n), q = null; KIT.forEach(function (k) { k.q.forEach(function (x) { if (x.n === n) q = x; }); });
    var r = f.querySelector('input[type=radio]:checked'), t = q.f.map(function (x, i) { return f.querySelector('[data-mpt="' + n + '|' + i + '"]').value.trim(); }), a = {};
    if (r) a.v = r.value; if (t.some(Boolean)) a.t = t;
    if (q.f.some(function (x, i) { return x[0] === 'num' && t[i] && !/^\d+$/.test(t[i]); })) { f.querySelector('.mp-err').textContent = 'כאן כותבים מספר בלבד.'; return; }
    if (JSON.stringify(a) === JSON.stringify(D.a[n] || {})) return;   /* כבר נשמר, או בתור */
    f.querySelector('.mp-err').textContent = '';
    if (a.v || a.t) D.a[n] = a; else delete D.a[n];
    Q[D.semel + '|' + n] = a; say('שומר…'); prog(); clearTimeout(TM); TM = setTimeout(push, now ? 150 : 900);
  }
  function push() {
    clearTimeout(TM);
    if (BUSY) return BUSY.then(function () { return Object.keys(Q).length ? push() : null; });
    var ks = Object.keys(Q); if (!ks.length || !X.live()) return Promise.resolve();
    var semel = ks[0].split('|')[0], set = {}, sent = {}, gen = GEN;
    ks.forEach(function (k) { var x = k.split('|'); if (x[0] === semel) { set[x[1]] = sent[k] = Q[k]; delete Q[k]; } });
    return BUSY = X.api('mipuiSave', { as: Object.keys(set).length && L && L.part === 'all' ? 'mateh' : 'mefakeach', semel: semel, set: set, ver: window.MIPUI_VER }).then(function (r) {
      if (gen !== GEN) return; BUSY = null;
      if (!r.ok) {
        if (r.error === 'forbidden' || r.error === 'bad') { say('לא נשמר. ' + (ERR[r.error] || 'מרעננים את הדף ומנסים שוב.'), true); return; }
        Object.keys(sent).forEach(function (k) { if (!Q[k]) Q[k] = sent[k]; }); say('לא נשמר. ' + (ERR[r.error] || '') + ' ננסה שוב בעוד רגע.', true); TM = setTimeout(push, 10000); return;
      }
      X.saved(semel);
      if (D && D.semel === semel) {
        r.refused.forEach(function (n) { if (Q[semel + '|' + n]) return; delete D.a[n]; var f = el('mpq' + n); if (f) f.querySelector('.mp-err').textContent = 'התשובה לא נשמרה: יש בה מייל, טלפון או מספר זהות. מוחקים אותו והיא תישמר.'; });
        if (r.refused.length) prog();
        if (r.refused.length) say('תשובה אחת לא נשמרה', true); else if (!Object.keys(Q).length) say('נשמר');
      } else if (r.refused.length) X.toast('תשובה אחת ב' + nm(semel) + ' לא נשמרה: יש בה מייל, טלפון או מספר זהות.');
      if (Object.keys(Q).length) return push();
    }, function () { if (gen === GEN) BUSY = null; });
  }
  /* לפני מעבר למסך אחר. בלי חיבור לא נתקעים: מה שלא נשמר נשאר בתור */
  function flush() { return pending() ? Promise.race([push(), new Promise(function (ok) { setTimeout(ok, 6000); })]) : Promise.resolve(); }

  document.addEventListener('change', function (e) { var t = e.target; if (!D || !t.closest('#mpF')) return; var m = /^mpq(\d+)$/.exec(t.name || ''); if (m) changed(+m[1], true); else if (t.hasAttribute('data-mpt')) changed(+t.getAttribute('data-mpt').split('|')[0], true); });
  document.addEventListener('input', function (e) { var t = e.target; if (D && t.closest('#mpF') && t.hasAttribute('data-mpt')) changed(+t.getAttribute('data-mpt').split('|')[0]); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-mpcopy]'); if (b) copyMiss(b.getAttribute('data-mpcopy')); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && Object.keys(Q).length) push(); });
  window.addEventListener('beforeunload', function (e) { if (pending()) { e.preventDefault(); e.returnValue = ''; } });
  return { init: function (x) { X = x; }, sees: sees, menu: menu, tile: tile, page: page, reset: reset, pending: pending };
})();
