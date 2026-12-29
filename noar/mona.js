/* מונה: הבוט של המטה בתוך נוער. כפתור צף בכל הדפים ופאנל שיחה. מוצג רק כשהשרת החזיר home.mona במבט המטה.
   החישוב, ההרשאה והמכסה בשרת (Mona.js). כאן רק תצוגה: שום נתון לא נשמר בדפדפן, ויציאה או החלפת מבט מנקות את השיחה. */
(function () {
  var X = null, T = [], GEN = 0, LEFT = null, OPEN = false, BUSY = false, B = null, P = null;
  var SHOW = 10, PHONE = window.matchMedia('(max-width:700px)');
  var ERR = {
    mona_off: 'מונה סגורה כרגע.', forbidden: 'מונה פתוחה רק במבט המטה.', bad: 'השאלה קצרה מדי או ארוכה מדי.',
    mona_user: 'הגעתם למספר השאלות היומי. אפשר להמשיך מחר.', mona_total: 'מכסת השאלות של כל המטה להיום נגמרה. אפשר להמשיך מחר.',
    mona_fail: 'לא הצלחתי לענות. השאלה לא נספרה, ואפשר לנסות שוב.', network: 'לא התקבלה תשובה מהשרת. אפשר לנסות שוב.'
  };
  var IC = {
    chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 9.5h8M8 13h5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', send: '<path d="M20 12H5"/><path d="M11 6l-6 6 6 6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>', flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>', add: '<path d="M12 5v14M5 12h14"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  /* ===== ארבע שאלות מוכנות לפי הדף ===== */
  var ASK = {
    home: ['אילו בתי ספר אדומים, ובמה כל אחד מהם לא עמד?', 'מי טרם דיווח על חניכות בחודש שעבר?', 'באילו בתי ספר מספר התלמידים נמוך ממה שאושר?', 'אילו תפקידים עוד לא אוישו, ובכמה בתי ספר?'],
    levels: ['כמה בתי ספר אדומים, כתומים וירוקים יש בכל רשת?', 'באילו בתי ספר ההתמדה הנמוכה ביותר?', 'באילו בתי ספר הייתה הירידה הגדולה ביותר במספר התלמידים?', 'כמה בתי ספר אדומים יש אצל כל מפקח.ת?'],
    chanichut: ['מי טרם דיווח על חניכות בחודש שעבר?', 'באילו בתי ספר אחוז המועסקים הנמוך ביותר?', 'איך השתנה אחוז המועסקים מחודש לחודש?', 'מה אחוז המועסקים בכל רשת?'],
    vaada: ['באילו בתי ספר התקיימה הוועדה הראשונה?', 'מי עוד לא התחיל למלא את הוועדה הראשונה?', 'כמה ועדות התקיימו אצל כל מפקח.ת?', 'אילו ועדות ראשונות עוד לא התקיימו?'],
    tichnun: ['באיזה שלב נמצאת התוכנית של כל בית ספר?', 'אילו תוכניות הוחזרו לתיקון?', 'באילו בתי ספר מספר התלמידים נמוך ממה שאושר?', 'מה הפער בין מה שאושר לנובמבר בכל רשת?'],
    menor: ['מה אחוז הנוכחות בהדרכות בכל בית ספר?', 'באילו בתי ספר הנוכחות בהדרכות הנמוכה ביותר?', 'באילו מקצועות חסר מורה, ובאילו בתי ספר?', 'כמה מורים רשומים מתוך כל המורים, לפי רשת?'],
    nispach: ['אילו תפקידים עוד לא אוישו, ובכמה בתי ספר?', 'מי עוד לא הגיש את בעלי התפקידים?', 'באילו בתי ספר חסרים הכי הרבה תפקידים?', 'כמה תפקידים חסרים אצל כל מפקח.ת?'],
    tochnit: ['מי מהמפקחים עוד לא סיים את משימות החודש?', 'אילו ביקורים שמועדם עבר עוד לא סומנו?', 'כמה ביקורים התקיימו אצל כל מפקח.ת מתחילת השנה?', 'אילו ועדות מתוכננות לחודש הקרוב?'],
    tehuda: ['אילו בתי ספר בתחתית הדירוג של תהודה?', 'אילו בתי ספר בראש הדירוג של תהודה?', 'באילו מדדים יש הכי הרבה בתי ספר חלשים?', 'מה המקום הממוצע של כל רשת בתהודה?'],
    school: ['אילו חוסרים פתוחים יש ב$?', 'איך השתנו מספר התלמידים וההתמדה ב$ לאורך השנים?', 'מה מצב החניכות ב$ מתחילת השנה?', 'אילו יעדים נקבעו ל$?']
  };
  var ASK_G = { home: ['מה מספר התלמידים וההתמדה בכל בית ספר אדום?'].concat(ASK.home.slice(1)),
    levels: ['כמה בתי ספר יש בכל קבוצה, לפי רשת?'].concat(ASK.levels.slice(1)) };
  function here() {
    var p = location.hash.replace(/^#\/?/, '').split('/'), s = p[0] === 's' && /^\d{1,8}$/.test(p[1] || '') ? X.school(p[1]) : null;
    if (s) return { semel: s.semel, q: ASK.school.map(function (q) { return q.replace('$', function () { return s.name; }); }) };
    var k = p[0] === 'd' ? p[1] : /^(adumim|ktumim|yerukim|g-\w+)$/.test(p[0]) ? 'levels' : p[0];
    /* למטה החלוקה נקבעה ידנית, בלי כתומים (מיטל, 29.12.26) */
    if (X.groups && X.groups()) { if (k === 'levels') return { semel: '', q: ASK_G.levels }; if (!Object.prototype.hasOwnProperty.call(ASK, k) || k === 'home' || k === 'school') return { semel: '', q: ASK_G.home }; }
    return { semel: '', q: Object.prototype.hasOwnProperty.call(ASK, k) && k !== 'school' ? ASK[k] : ASK.home };
  }

  /* ===== שלד ===== */
  function build() {
    B = document.createElement('button'); B.type = 'button'; B.className = 'mona-btn'; B.id = 'monaBtn';
    B.setAttribute('aria-controls', 'mona'); B.innerHTML = ic('chat') + '<span>מונה</span>';
    P = document.createElement('section'); P.className = 'mona'; P.id = 'mona'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'מונה, שאלות על הנתונים בנוער');
    P.innerHTML = '<header class="mona-h"><b>מונה</b><span class="mona-left" id="monaLeft"></span>' +
      '<button type="button" class="mona-i" data-mona="new" id="monaNew">' + ic('add') + '<span>שיחה חדשה</span></button>' +
      '<button type="button" class="mona-i" data-mona="close" aria-label="סגירה">' + ic('x') + '</button></header>' +
      '<div class="mona-b" id="monaB"><div class="mona-ask" id="monaAsk"></div><div id="monaLog" role="log" aria-live="polite"></div></div>' +
      '<form class="mona-f" id="monaF"><textarea id="monaQ" rows="1" maxlength="600" placeholder="שאלה על הנתונים בנוער" aria-label="שאלה למונה" enterkeyhint="send"></textarea>' +
      '<button type="submit" class="mona-send" aria-label="שליחה">' + ic('send') + '</button></form>';
    B.hidden = P.hidden = true; document.body.appendChild(B); document.body.appendChild(P);
    B.addEventListener('click', function () { open(true); });
    P.addEventListener('click', click);
    P.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
    var q = P.querySelector('#monaQ');
    q.addEventListener('input', grow);
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
    P.querySelector('#monaF').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    if (window.visualViewport) ['resize', 'scroll'].forEach(function (n) { window.visualViewport.addEventListener(n, fit); });
    window.addEventListener('hashchange', function () { if (OPEN) asks(); });
  }
  function grow() { var q = P.querySelector('#monaQ'); q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight + 2, 130) + 'px'; }
  /* בטלפון: הפאנל בגובה של מה שנשאר מעל המקלדת */
  function fit() {
    var v = window.visualViewport, on = OPEN && PHONE.matches && v;
    P.style.height = on ? v.height + 'px' : ''; P.style.top = on ? v.offsetTop + 'px' : '';
  }
  function open(on) {
    if (!P) return;
    OPEN = on; P.hidden = !on; B.hidden = on; document.body.classList.toggle('mona-open', on); fit();
    if (on) { asks(); draw(); if (!PHONE.matches) P.querySelector('#monaQ').focus(); } else B.focus({ preventScroll: true });
  }
  function asks() {
    P.querySelector('#monaAsk').innerHTML = here().q.map(function (q) { return '<button type="button" data-mona="ask">' + X.esc(q) + '</button>'; }).join('');
    lock();
  }
  function lock() {
    X.each('[data-mona=ask],.mona-send,[data-mona=again]', P, function (b) { b.disabled = BUSY; });
    P.querySelector('#monaNew').hidden = !T.length;
    P.querySelector('#monaLeft').textContent = LEFT === null || LEFT > 5 ? '' : LEFT === 0 ? 'לא נשארו שאלות להיום' : LEFT === 1 ? 'נשארה שאלה אחת להיום' : 'נשארו ' + LEFT + ' שאלות להיום';
  }

  /* ===== תשובה ===== */
  function link(s, n) { return '<a href="#/s/' + encodeURIComponent(s) + '" data-mona="go">' + X.esc(n) + '</a>'; }
  /* שם בית ספר שמופיע בתשובה הוא קישור לתיק. מי שלא הוזכר בשמו מוצג מתחת */
  function answer(r) {
    var L = (r.schools || []).slice().sort(function (a, b) { return b.n.length - a.n.length; }), seen = {}, h = '', t = r.answer;
    while (t) {
      var at = -1, hit = null;
      L.forEach(function (s) { var i = s.n ? t.indexOf(s.n) : -1; if (i > -1 && (at < 0 || i < at)) { at = i; hit = s; } });
      if (!hit) break;
      h += X.esc(t.slice(0, at)) + link(hit.s, hit.n); seen[hit.s] = 1; t = t.slice(at + hit.n.length);
    }
    var inTable = {}; ((r.table || {}).rows || []).forEach(function (x) { inTable[x.s] = 1; });
    var rest = (r.schools || []).filter(function (s) { return !seen[s.s] && !inTable[s.s]; });
    return '<p class="mona-t">' + h + X.esc(t) + '</p>' + (rest.length ? '<p class="mona-s">' + rest.map(function (s) { return link(s.s, s.n); }).join('') + '</p>' : '');
  }
  function cell(v) { return v === '' || v == null ? '—' : X.esc(v); }
  function table(x, i) {
    var t = x.r.table; if (!t) return '';
    var rows = x.all ? t.rows : t.rows.slice(0, SHOW), hide = t.rows.length - rows.length;
    var h = (t.title ? '<h3>' + X.esc(t.title) + '</h3>' : '') + '<div class="mona-tw"><table class="' + (t.cols.length > 3 ? 'wide' : '') + '"><thead><tr>' + t.cols.map(function (c) { return '<th scope="col"' + (c.n ? ' class="n"' : '') + '>' + X.esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' + r.c.map(function (v, k) {
          return '<td data-t="' + X.esc(t.cols[k].t) + '"' + (t.cols[k].n ? ' class="n"' : '') + '><span>' + (k === 0 && r.s && v ? link(r.s, v) : cell(v)) + '</span></td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    if (hide) h += '<button type="button" class="mona-l" data-mona="all" data-i="' + i + '">הצגת כל ' + t.rows.length + ' השורות</button>';
    if (t.more && !hide) h += '<p class="mona-src">מוצגות ' + t.rows.length + ' שורות מתוך ' + (t.rows.length + t.more) + '.</p>';
    return h;
  }
  function srcs(r) { return (r.sources || []).map(function (s) { return s.t + (s.d ? ' (' + X.fmtDate(s.d) + ')' : ''); }).join(' · '); }
  function item(x, i) {
    var h = '<div class="mona-q">' + X.esc(x.q) + '</div>';
    if (x.st === 'load') return h + '<div class="mona-a wait">מונה בודקת בנתונים…</div>';
    if (x.st === 'err') return h + '<div class="mona-a err"><p class="mona-t">' + X.esc(x.msg) + '</p>' + (x.again ? '<div class="mona-acts"><button type="button" data-mona="again" data-i="' + i + '">לנסות שוב</button></div>' : '') + '</div>';
    var s = srcs(x.r);
    return h + '<div class="mona-a">' + answer(x.r) + table(x, i) + (s ? '<p class="mona-src">מקור: ' + X.esc(s) + '</p>' : '') +
      '<div class="mona-acts"><button type="button" data-mona="copy" data-i="' + i + '">' + ic('copy') + 'העתקה</button>' +
      '<button type="button" data-mona="wrong" data-i="' + i + '"' + (x.bad ? ' disabled' : '') + '>' + ic('flag') + (x.bad ? 'סומן ביומן' : 'התשובה לא נכונה') + '</button></div></div>';
  }
  function draw(toEnd) {
    if (!P) return;
    P.querySelector('#monaLog').innerHTML = T.map(item).join('');
    P.classList.toggle('big', T.some(function (x) { return x.r && x.r.table && x.r.table.cols.length > 3; }));
    lock();
    if (toEnd) { var L = P.querySelectorAll('.mona-q'), b = P.querySelector('#monaB'), q = L[L.length - 1]; if (q) b.scrollTop += q.getBoundingClientRect().top - b.getBoundingClientRect().top - 10; }
  }

  /* ===== שליחה ===== */
  function submit() {
    var el = P.querySelector('#monaQ'), q = el.value.trim();
    if (q.length < 2 || BUSY) return;
    el.value = ''; grow(); ask(q, here().semel);
  }
  function ask(q, semel) {
    if (BUSY) return;
    var x = { q: q, semel: semel, st: 'load' }, g = GEN;
    var ids = T.filter(function (y) { return y.st === 'ok'; }).slice(-4).map(function (y) { return y.r.id; });
    T.push(x); BUSY = true; draw(true);
    var role = X.role();
    X.api('monaAsk', { q: q, as: role, semel: semel || undefined, thread: ids }).catch(function () { return { ok: false, error: 'network' }; }).then(function (r) {
      if (g !== GEN) return;   /* יציאה, החלפת מבט או שיחה חדשה: תשובה מאוחרת לא מוצגת */
      BUSY = false;
      if (r && typeof r.left === 'number') LEFT = r.left;
      if (r && r.ok) { x.st = 'ok'; x.r = r; }
      else {
        var e = (r && r.error) || 'mona_fail';
        x.st = 'err'; x.msg = ERR[e] || ERR.network; x.again = !/^(mona_off|mona_user|mona_total|forbidden|bad)$/.test(e);
        if (e === 'mona_user') LEFT = 0;
      }
      draw(true);
    });
  }
  function click(e) {
    var b = e.target.closest('[data-mona]'); if (!b) return;
    var k = b.getAttribute('data-mona'), i = Number(b.getAttribute('data-i')), x = T[i];
    if (k === 'close') return open(false);
    if (k === 'go') { if (PHONE.matches) open(false); return; }
    if (k === 'new') { clear(); asks(); draw(); return; }
    if (k === 'ask') return ask(b.textContent, here().semel);
    if (!x) return;
    if (k === 'again') { if (BUSY) return; T.splice(i, 1); return ask(x.q, x.semel); }
    if (k === 'all') { x.all = true; return draw(); }
    if (k === 'copy') return X.toast(copy(x) ? 'הועתק' : 'ההעתקה לא הצליחה');
    if (k === 'wrong' && !x.bad) {
      var g = GEN; b.disabled = true;
      X.api('monaWrong', { id: x.r.id, as: X.role() }).catch(function () { return {}; }).then(function (r) {
        if (g !== GEN) return;
        x.bad = !!(r && r.ok); X.toast(x.bad ? 'סומן ביומן' : 'הסימון לא נשמר. אפשר לנסות שוב.'); draw();
      });
    }
  }

  /* ===== העתקה: מימין לשמאל, על כל אלמנט (Chrome משמיט את העטיפה) ===== */
  function copy(x) {
    var r = x.r, D = ' dir="rtl" style="direction:rtl;text-align:right;', t = r.table, s = srcs(r), F = 'font-family:Arial,sans-serif;font-size:14px;';
    var html = '<div' + D + F + '"><p' + D + F + 'margin:0 0 6px"><b>' + X.esc(x.q) + '</b></p><p' + D + F + 'margin:0 0 10px">' + X.esc(r.answer).replace(/\n/g, '<br>') + '</p>';
    var text = x.q + '\n' + r.answer + '\n';
    if (t) {
      var td = D + F + 'border:1px solid #DCD3C2;padding:5px 9px';
      html += '<table' + D + 'border-collapse:collapse"><tr>' + t.cols.map(function (c) { return '<th' + td + ';background:#EFEADF">' + X.esc(c.t) + '</th>'; }).join('') + '</tr>' +
        t.rows.map(function (w) { return '<tr>' + w.c.map(function (v) { return '<td' + td + '">' + cell(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      text += '\n' + [t.cols.map(function (c) { return c.t; })].concat(t.rows.map(function (w) { return w.c.map(function (v) { return v || '—'; }); })).map(function (w) { return w.join('\t'); }).join('\n') + '\n';
    }
    if (s) { html += '<p' + D + 'font-family:Arial,sans-serif;font-size:12px;color:#6B7272;margin:8px 0 0">מקור: ' + X.esc(s) + '</p>'; text += '\nמקור: ' + s; }
    html += '</div>';
    var ok = false, on = function (e) { e.preventDefault(); e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', text); ok = true; };
    document.addEventListener('copy', on);
    /* בספארי אירוע ההעתקה נורה רק כשיש טקסט מסומן */
    var d = document.createElement('div'), sel = window.getSelection(); d.textContent = '.'; d.style.cssText = 'position:fixed;top:0;right:0;opacity:0;user-select:text;-webkit-user-select:text'; document.body.appendChild(d);
    try { var g = document.createRange(); g.selectNodeContents(d); sel.removeAllRanges(); sel.addRange(g); document.execCommand('copy'); } catch (e) { ok = false; }
    sel.removeAllRanges(); d.remove(); document.removeEventListener('copy', on);
    return ok;
  }

  function clear() { GEN++; T = []; BUSY = false; }
  window.NoarMona = {
    init: function (x) { X = x; },
    /* אחרי שדף הבית נטען: מציגים או מסתירים לפי השרת */
    sync: function (home) {
      var on = !!(home && home.mona) && X.role() === 'mateh';
      if (!on) { if (P) this.reset(); return; }
      if (!P) build();
      if (!OPEN) B.hidden = false; else asks();
    },
    reset: function () {
      clear(); LEFT = null;
      if (!P) return;
      OPEN = false; B.hidden = P.hidden = true; document.body.classList.remove('mona-open'); P.querySelector('#monaQ').value = ''; draw(); fit();
    }
  };
})();
