/* למידה בחירום: הדשבורד של המטה והמפקחים (2.1.27). הדיווח של בית הספר עצמו ב-app.js.
   מאגר ציבורי: אין כאן שמות או כתובות, הכול מגיע מהשרת. תזכורות במייל: רק מטה, והשרת בודק שוב (CherumMail.js). */
(function () {
  'use strict';
  var X = null, CH = null, F = { sup: '', net: '' }, PICK = {}, JOB = false;
  var WHO = [['menahel', 'מנהל.ת'], ['rakaz', 'רכז.ת פדגוגי.ת'], ['ped', 'מפקח.ת']];
  var DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳'], URL_ = 'https://tfasim.pedagogiamh.co.il/noar/#/cherum', DIV_ = 'https://tfasim.pedagogiamh.co.il/divuach/';
  var KIND = { 'למידה מרחוק': 'violet', 'למידה היברידית': 'amber', 'למידה פיזית': 'green', 'חופשה': 'grey' };
  var TXT = {
    staff: { subject: 'תזכורת: איך לומדים היום?', body: 'שלום {שם},\n\nעוד לא התקבל היום דיווח על אופן הלמידה: {בתי ספר}.\nנשמח אם תוכלו למלא אותו. זה דיווח קצר.\n\nנכנסים ל"דיווח למידה מרחוק" עם המייל הזה, מזינים את הקוד שמגיע ומסמנים איך לומדים היום:\n' + DIV_ + '\n\nמספיק דיווח אחד לבית הספר, של המנהל.ת או של הרכז.ת. אם כבר דיווחתם, תודה, ואפשר להתעלם מההודעה.\n\nצריכים עזרה? השיבו למייל הזה.' },
    ped: { subject: 'למידה בחירום: בתי ספר שעוד לא דיווחו היום', body: 'שלום {שם},\n\nמבתי הספר האלה עוד לא התקבל היום דיווח על אופן הלמידה:\n{בתי ספר}\n\nנשמח לעזרתכם בבירור מה שלומם ואם הם צריכים משהו, ובתזכורת למלא את הדיווח.\n\nתמונת המצב המלאה בנוער, תחת "למידה בחירום":\n' + URL_ }
  };
  var ERR = { shabbat: 'בשבת אין דיווח, ולכן גם לא שולחים תזכורות.', source: 'אין כרגע חיבור לנתוני הלמידה מרחוק. מנסים שוב בעוד רגע.', notready: 'החיבור לנתוני הלמידה מרחוק עוד לא הוגדר.', bad: 'חסרים נושא או תוכן, או שהטקסט ארוך מדי.', forbidden: 'אין הרשאה לשלוח מכאן.' };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return X.esc(s); }
  function whoName(k) { return WHO.filter(function (w) { return w[0] === k; })[0][1]; }
  function cnt(n, one, many) { return n === 1 ? one : n + ' ' + many; }
  function list(r) {
    return r.schools.filter(function (s) { return (!F.net || s.net === F.net) && (!F.sup || (s.sups || []).indexOf(F.sup) > -1); })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
  }
  function missing(r) { return list(r).filter(function (s) { return !s.days[r.date]; }); }
  function picked(r) { return missing(r).filter(function (s) { return PICK[s.semel]; }); }

  function seg(k, cur, xs) {
    return '<div class="ctrl"><div class="seg" role="group">' + xs.map(function (x) {
      return '<button type="button" data-' + k + '="' + x[0] + '"' + (cur === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>'; }).join('') + '</div></div>';
  }
  function filters(r) {
    var sups = {}, nets = {};
    r.schools.forEach(function (s) { (s.sups || []).forEach(function (x) { sups[x] = 1; }); if (s.net) nets[s.net] = 1; });
    var sel = function (id, label, o, cur) {
      var ks = Object.keys(o).sort(function (a, b) { return a.localeCompare(b, 'he'); });
      return ks.length < 2 ? '' : '<select id="' + id + '" aria-label="' + label + '"><option value="">' + label + '</option>' + ks.map(function (k) { return '<option' + (k === cur ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select>';
    };
    var h = sel('cdSup', 'כל המפקחים', sups, F.sup) + sel('cdNet', 'כל הרשתות', nets, F.net);
    return h ? '<div class="filters cd-f">' + h + '</div>' : '';
  }
  function tile(k, label, n, of) {
    var on = CH.list === k;
    return '<button type="button" class="pstat cd-t' + (on ? ' on' : '') + (k === 'miss' && n ? ' k-miss' : '') + '" data-cd="' + esc(k) + '" aria-pressed="' + on + '"><span class="t">' + esc(label) + '</span><span class="v n">' + n + (of != null ? ' <em>מתוך ' + of + '</em>' : '') + '</span></button>';
  }
  function last(r, s) {
    for (var i = 5; i >= 0; i--) { var d = X.add(r.weekStart, i); if (d < r.date && s.days[d]) return 'דיווח אחרון: יום ' + DAYS[i]; }
    return 'אין דיווח קודם השבוע';
  }
  function missHtml(r) {
    var L = missing(r);
    if (!L.length) return '<div class="card"><b>כל בתי הספר דיווחו</b></div>';
    var all = L.every(function (s) { return PICK[s.semel]; });
    var h = '<div class="card cd-list"><div class="cd-h"><h2>טרם דיווחו</h2><button type="button" class="btn ghost" data-copy="' + esc(L.map(function (s) { return s.name; }).join('\n')) + '">העתקת הרשימה</button></div>';
    if (r.canMail) h += '<label class="cd-all"><input type="checkbox" id="cdAll"' + (all ? ' checked' : '') + '><span>בחירת כולם</span></label>';
    return h + '<ul>' + L.map(function (s) {
      return '<li>' + (r.canMail ? '<label class="cd-c"><input type="checkbox" data-pick="' + esc(s.semel) + '"' + (PICK[s.semel] ? ' checked' : '') + ' aria-label="בחירת ' + esc(s.name) + '"></label>' : '') +
        '<div class="cd-m"><a href="#/cherum/' + esc(s.semel) + '">' + esc(s.name) + '</a><small>' + (s.sups && s.sups.length ? esc(s.sups.join(', ')) + ' · ' : '') + last(r, s) + '</small>' +
        (s.rem ? '<span class="tag green">נשלחה תזכורת ב-' + esc(s.rem.at) + ' · ' + s.rem.who.map(whoName).join(', ') + '</span>' : '') + '</div>' +
        (r.canMail ? '<button type="button" class="btn ghost cd-b" data-mail="' + esc(s.semel) + '" aria-label="תזכורת ל' + esc(s.name) + '">' + X.ic('mail') + '<span>תזכורת</span></button>' : '') + '</li>';
    }).join('') + '</ul></div>' + (r.canMail ? '<div class="cd-bar" id="cdBar" hidden><span role="status"></span><button type="button" class="btn" id="cdGo">' + X.ic('mail') + 'שליחת תזכורת</button></div>' : '');
  }
  function doneHtml(r, mode) {
    var L = list(r).filter(function (s) { var x = s.days[r.date]; return x && (!mode || x.mode === mode); });
    if (!L.length) return X.stateBox('info', mode ? 'אין בתי ספר שדיווחו על ' + mode : 'עוד לא התקבלו דיווחים ליום הזה', '');
    return '<div class="card cd-list"><h2>' + (mode ? esc(mode) : 'דיווחו') + '</h2><ul>' + L.map(function (s) {
      var x = s.days[r.date];
      return '<li><div class="cd-m"><a href="#/cherum/' + esc(s.semel) + '">' + esc(s.name) + '</a><small>' + (s.sups && s.sups.length ? esc(s.sups.join(', ')) + ' · ' : '') + (x.by ? 'דיווח: ' + esc(x.by) + ', ' : '') + 'שעה ' + esc(x.sent) + '</small>' + (x.note ? '<p>' + esc(x.note) + '</p>' : '') + '</div>' +
        '<div class="cd-d"><span class="tag ' + (KIND[x.mode] || 'grey') + '">' + esc(x.mode) + '</span>' + (x.grades ? '<small>בבית הספר: ' + esc(x.grades) + '</small>' : '') + '</div></li>';
    }).join('') + '</ul></div>';
  }
  function weekHtml(r) {
    return '<div class="card ch-grid"><div class="ch-row ch-head" aria-hidden="true"><b>בית ספר</b>' + DAYS.map(function (d, i) { return '<span>' + d + ' <small>' + X.fmtDate(X.add(r.weekStart, i)).slice(0, 5) + '</small></span>'; }).join('') + '</div>' + list(r).map(function (s) {
      return '<div class="ch-row"><a href="#/cherum/' + esc(s.semel) + '">' + esc(s.name) + '</a>' + DAYS.map(function (d, i) { var dt = X.add(r.weekStart, i), x = s.days[dt]; return '<span><i>' + d + '</i>' + (x ? X.tag(x) : '<span class="small muted">' + (dt > r.today ? '' : 'לא דווח') + '</span>') + '</span>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  function attHtml(r) {
    var L = list(r), yes = L.filter(function (s) { return s.att; }), miss = L.filter(function (s) { return !s.att; }), t = { present: 0, absent: 0, late: 0, unmarked: 0, lessons: 0 };
    yes.forEach(function (s) { Object.keys(t).forEach(function (k) { t[k] += s.att[k]; }); });
    return '<div class="pstats">' + X.stat('בתי ספר שדיווחו', yes.length, L.length) + '</div>' + (yes.length ? X.attStats(t) + '<div class="card"><ul class="list ch-cls">' + yes.map(function (s) {
      var a = s.att; return '<li><a href="#/cherum/' + esc(s.semel) + '"><b>' + esc(s.name) + '</b></a><span class="n">' + X.pct(a) + '</span><span class="small">' + cnt(a.classes, 'כיתה אחת', 'כיתות') + ' · נכחו ' + (a.present + a.late) + ' · לא נכחו ' + a.absent + '</span></li>'; }).join('') + '</ul></div>'
      : X.stateBox('info', 'אין דיווחי נוכחות ליום הזה', '')) +
      (miss.length && yes.length ? '<details class="card"><summary>בלי דיווח נוכחות (' + miss.length + ')</summary><p>' + miss.map(function (s) { return esc(s.name); }).join(' · ') + '</p><button type="button" class="btn ghost" data-copy="' + esc(miss.map(function (s) { return s.name; }).join('\n')) + '">העתקת הרשימה</button></details>' : '');
  }
  function html(r) {
    if (['today', 'week', 'att'].indexOf(CH.tab) < 0) CH.tab = 'today';
    var L = list(r), yes = L.filter(function (s) { return s.days[r.date]; });
    var h = X.backLink('#/', 'חזרה לכל בתי הספר') + '<div class="page-head"><h1>למידה בחירום</h1><div class="meta">' + esc(r.view.label) + ' · ' + cnt(r.schools.length, 'בית ספר אחד', 'בתי ספר') + '</div></div>';
    h += seg('cdtab', CH.tab, [['today', 'הדיווח היומי'], ['week', 'השבוע'], ['att', 'נוכחות']]) + X.dateBar(r) + filters(r);
    if (new Date(r.date + 'T12:00:00Z').getUTCDay() === 6 && CH.tab !== 'week') h += X.stateBox('clock', 'בשבת אין דיווח', '');
    else if (CH.tab === 'week') h += weekHtml(r);
    else if (CH.tab === 'att') h += attHtml(r);
    else {
      if (CH.list !== 'miss' && CH.list !== 'all' && r.modes.indexOf(CH.list) < 0) CH.list = 'miss';
      h += '<div class="pstats cd-tiles">' + tile('all', 'דיווחו', yes.length, L.length) + tile('miss', 'טרם דיווחו', L.length - yes.length) + r.modes.map(function (m) { return tile(m, m, yes.filter(function (s) { return s.days[r.date].mode === m; }).length); }).join('') + '</div>';
      h += CH.list === 'miss' ? missHtml(r) : doneHtml(r, CH.list === 'all' ? '' : CH.list);
    }
    if (r.admin) h += '<div class="card ch-sw cd-sw"><div><b>מצב חירום ' + (r.on ? 'פועל' : 'כבוי') + '</b><div class="small muted">' + (r.on ? 'מנהלים ורכזים פדגוגיים נכנסים לנוער ורואים רק את הדיווח של בית הספר שלהם.' : 'מנהלים ורכזים פדגוגיים לא יכולים להיכנס לנוער, והדף מוסתר מהמטה ומהמפקחים.') + '</div></div><button type="button" class="btn' + (r.on ? ' ghost' : '') + '" id="chSw">' + (r.on ? 'כיבוי מצב חירום' : 'הפעלת מצב חירום') + '</button></div>';
    return h;
  }

  /* ===== חלון התזכורת ===== */
  function mail(r, semels, reload) {
    var old = $('#cdDlg'); if (old) old.remove();
    var d = document.createElement('dialog'), names = semels.map(function (x) { return r.schools.filter(function (s) { return s.semel === x; })[0].name; });
    d.id = 'cdDlg'; d.className = 'cd-dlg'; d.setAttribute('aria-labelledby', 'cdT');
    var f = function (k, label) {
      return '<fieldset class="cd-x" id="cd_' + k + '"><legend>' + label + '</legend><label>נושא<input type="text" maxlength="200" data-x="' + k + '.subject" value="' + esc(TXT[k].subject) + '"></label><label>תוכן<textarea rows="9" maxlength="8000" data-x="' + k + '.body">' + esc(TXT[k].body) + '</textarea></label></fieldset>';
    };
    d.innerHTML = '<form method="dialog"><div class="cd-dh"><h2 id="cdT">תזכורת ל' + (names.length === 1 ? esc(names[0]) : '-' + names.length + ' בתי ספר') + '</h2><button type="button" class="cd-xb" id="cdX" aria-label="סגירה">' + X.ic('x') + '</button></div>' +
      '<div class="cd-who" role="group" aria-label="למי שולחים">' + WHO.map(function (w) { return '<label><input type="checkbox" value="' + w[0] + '"' + (w[0] !== 'ped' ? ' checked' : '') + '><span>' + w[1] + '</span></label>'; }).join('') + '</div>' +
      '<div id="cdP" class="cd-p" aria-live="polite"></div>' + f('staff', 'הנוסח למנהלים ולרכזים') + f('ped', 'הנוסח למפקחים') +
      '<p class="small muted">{שם} ו-{בתי ספר} מתמלאים לבד לכל נמען. המייל יוצא מהמרחב הפדגוגי עם החתימה הקבועה.</p>' +
      '<p class="msg" id="cdMsg" role="status"></p><div class="btns cd-go"><button type="button" class="btn" id="cdSend" disabled>שליחה</button><button type="button" class="btn ghost" id="cdNo">ביטול</button></div></form>';
    document.body.appendChild(d);
    var P = null, turn = 0, sent = false;
    var who = function () { return $$('.cd-who input:checked', d).map(function (i) { return i.value; }); };
    var again = function () { var a = $('#cdAgain', d); return !!a && a.checked; };
    var total = function () { return P ? P.list.filter(function (t) { return again() || t.open; }).length : 0; };
    var btn = function () { var n = total(), b = $('#cdSend', d); b.disabled = !n || n > P.left || JOB; b.textContent = n ? 'שליחת ' + cnt(n, 'מייל אחד', 'מיילים') : 'שליחה'; };
    var close = function () { if (JOB) return; d.close(); d.remove(); if (sent) reload(); };
    var say = function (t, bad) { var m = $('#cdMsg', d); m.textContent = t; m.classList.toggle('err', !!bad); };
    var preview = function () {
      var w = who(), me = ++turn, box = $('#cdP', d);
      $('#cd_staff', d).hidden = !w.some(function (x) { return x !== 'ped'; }); $('#cd_ped', d).hidden = w.indexOf('ped') < 0;
      P = null; btn(); say('');
      if (!w.length) { box.innerHTML = '<p class="muted">בוחרים למי לשלוח.</p>'; return; }
      box.innerHTML = '<p class="muted">בודקים מי הנמענים…</p>';
      X.api('cherumRemind', Object.assign({ dry: true, semels: semels, who: w }, X.as())).then(function (x) {
        if (me !== turn) return;
        if (!x.ok) { box.innerHTML = ''; say(ERR[x.error] || 'משהו השתבש. מנסים שוב בעוד רגע.', true); return; }
        P = x;
        var had = x.list.filter(function (t) { return !t.open; }), h = '<details' + (x.list.length < 7 ? ' open' : '') + '><summary>' + cnt(x.list.length, 'נמען אחד', 'נמענים') + '</summary><ul>' + x.list.map(function (t) {
          return '<li><b>' + esc(t.name) + '</b> <small>' + whoName(t.role) + ' · ' + esc(t.schools.join(', ')) + (t.at ? ' · כבר נשלחה תזכורת ב-' + esc(t.at) : '') + '</small></li>'; }).join('') + '</ul></details>';
        if (x.reported) h += '<p class="small">' + cnt(x.reported, 'בית ספר אחד כבר דיווח בינתיים וירד', 'בתי ספר כבר דיווחו בינתיים וירדו') + ' מהרשימה.</p>';
        if (x.noMail.length) h += '<p class="small cd-w">אין כתובת: ' + x.noMail.map(function (t) { return esc(t.name) + ' (' + whoName(t.role) + ')'; }).join(', ') + '</p>';
        if (had.length) h += '<label class="cd-all"><input type="checkbox" id="cdAgain"><span>לשלוח שוב גם למי שכבר קיבלו היום (' + had.length + ')</span></label>';
        box.innerHTML = h;
        if ($('#cdAgain', d)) $('#cdAgain', d).onchange = btn;
        btn();
        if (total() > x.left) say('נשארו להיום ' + x.left + ' מיילים. בוחרים פחות נמענים.', true);
      }, function () { if (me === turn) { box.innerHTML = ''; say('אין חיבור לשרת. מנסים שוב בעוד רגע.', true); } });
    };
    $$('.cd-who input', d).forEach(function (i) { i.onchange = preview; });
    $$('[data-x]', d).forEach(function (i) { i.oninput = function () { var k = i.dataset.x.split('.'); TXT[k[0]][k[1]] = i.value; }; });
    $('#cdX', d).onclick = $('#cdNo', d).onclick = close;
    d.oncancel = function (e) { e.preventDefault(); close(); };
    $('#cdSend', d).onclick = function () {
      var n = total(), w = who(), ok = 0, bad = [], body = Object.assign({ semels: semels, who: w, again: again(), batch: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12), staff: TXT.staff, ped: TXT.ped }, X.as());
      if (!n || JOB) return;
      JOB = true; btn(); $$('input,textarea,#cdNo,#cdX', d).forEach(function (i) { i.disabled = true; }); say('שולחים… 0 מתוך ' + n);
      var end = function (t, isBad) { JOB = false; $('#cdSend', d).hidden = true; $('#cdNo', d).disabled = $('#cdX', d).disabled = false; $('#cdNo', d).textContent = 'סגירה'; say(t, isBad); };
      var step = function () {
        X.api('cherumRemind', body).then(function (x) {
          if (!x.ok) return end((ok ? 'נשלחו ' + ok + ' מיילים, ואז השליחה נעצרה. ' : '') + (ERR[x.error] || 'משהו השתבש בשרת.'), true);
          sent = true; ok += x.sent; bad = bad.concat(x.bad); say('שולחים… ' + ok + ' מתוך ' + n);
          if (x.rest && !x.stop) return step();
          PICK = {};
          var t = ok === 1 ? 'נשלח מייל אחד.' : 'נשלחו ' + ok + ' מיילים.';
          if (x.stop) t += ' מכסת המיילים להיום נגמרה, והשאר לא יצאו.';
          else if (bad.length) t += ' לא אושרה שליחה אל: ' + bad.map(function (b) { return b.name; }).join(', ') + '.';
          end(t, x.stop || bad.length > 0);
        }, function () { sent = true; end('החיבור נותק אחרי ' + ok + ' מיילים. סוגרים ופותחים שוב: מי שכבר קיבלו לא יקבלו שוב.', true); });
      };
      step();
    };
    d.showModal(); preview();
  }

  function bind(r, draw, reload) {
    $$('[data-cdtab]').forEach(function (b) { b.onclick = function () { CH.tab = b.dataset.cdtab; draw(); }; });
    $$('[data-cd]').forEach(function (b) { b.onclick = function () { CH.list = b.dataset.cd; draw(); }; });
    if ($('#cdSup')) $('#cdSup').onchange = function () { F.sup = this.value; draw(); };
    if ($('#cdNet')) $('#cdNet').onchange = function () { F.net = this.value; draw(); };
    var bar = function () {
      var b = $('#cdBar'), n = picked(r).length; if (!b) return;
      b.hidden = !n; $('span', b).textContent = cnt(n, 'נבחר בית ספר אחד', 'בתי ספר נבחרו');
      $('#cdAll').checked = n > 0 && n === missing(r).length;
    };
    $$('[data-pick]').forEach(function (i) { i.onchange = function () { PICK[i.dataset.pick] = i.checked; bar(); }; });
    if ($('#cdAll')) $('#cdAll').onchange = function () { var on = this.checked; missing(r).forEach(function (s) { PICK[s.semel] = on; }); $$('[data-pick]').forEach(function (i) { i.checked = on; }); bar(); };
    $$('[data-mail]').forEach(function (b) { b.onclick = function () { mail(r, [b.dataset.mail], reload); }; });
    if ($('#cdGo')) $('#cdGo').onclick = function () { mail(r, picked(r).map(function (s) { return s.semel; }), reload); };
    bar();
  }
  window.NoarCherum = { init: function (x) { X = x; CH = x.state; }, html: html, bind: bind, reset: function () { PICK = {}; F = { sup: '', net: '' }; } };
})();
