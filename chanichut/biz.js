/* ===================================================================
   עסקים בית-ספריים — מבט ארצי ולפי בית ספר (v2, 24.12.26, בקשת מיטל)
   נרשם ב-Mabat (national.js) כמסך 'biz' ל-system, ל-staff ול-biz (נתלי וענבר, genbiz: רואות רק את המסך הזה).
   הנתונים: bizNat (כל בתי הספר, מהספירה הלילית) ו-bizSchool (בית ספר אחד, מחושב עכשיו). gas/עסקים.js.
   בלי שמות חניכים, בלי תעסוקת חוץ ובלי פרטי קשר. ה-CSS כאן (קידומת .bz-).
   =================================================================== */
(function () {
  'use strict';
  var CSS = [
    '.bz{display:grid;gap:18px;min-width:0}.bz .nat-months{margin:0}.bz .kpis,#sub .bz .kpis{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}',
    '.bz .sub-h{margin:8px 0 8px}.bz-note{color:var(--muted);font-size:.9em;margin:0}',
    '.bz-months{background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);padding:6px 16px}',
    '.bz-m{display:grid;grid-template-columns:6em minmax(0,1fr) 7em 13em;gap:4px 14px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}.bz-m:first-child{border-top:0}',
    '.bz-m b{font-family:var(--head);color:var(--ink)}.bz-m strong{font-family:var(--head);color:var(--ink)}.bz-m small{color:var(--muted);font-size:.88em}',
    '.bz-t{display:block;height:10px;background:#EDE7DA;border-radius:5px;overflow:hidden}.bz-t i{display:block;height:100%;background:#C4862A;border-radius:5px}',
    '.bz-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}',
    '.bz-card{background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);padding:14px 16px;min-width:0;display:grid;gap:8px;align-content:start}',
    '.bz-card h4{margin:0;font-family:var(--head);font-size:1.12em;color:var(--ink);overflow-wrap:anywhere}.bz-card p{margin:0;font-size:.9em;color:var(--muted)}',
    '.bz-card dl{display:grid;grid-template-columns:repeat(2,1fr);gap:8px 12px;margin:4px 0 0;border-top:1px solid var(--line);padding-top:10px}.bz-card dt{font-size:.82em;color:var(--muted)}.bz-card dd{margin:0;font-weight:700;font-family:var(--head);color:var(--ink)}',
    '.bz-g{display:grid;gap:4px;min-width:0}.bz-g small{color:var(--muted);font-size:.85em}',
    '.bz .mg-row>span{min-width:0;overflow-wrap:anywhere}',
    '.bz .kpi.g{background:#DCEEDF;border-color:#A9D0B0}.bz .kpi.g b{color:#1F6B37}.bz .kpi.r{background:#F7D9D6;border-color:#E3A9A3}.bz .kpi.r b{color:#A3271C}.bz .kpi.g span,.bz .kpi.r span{color:var(--text)}',
    '.bz-rz{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}.bz-b{background:var(--card);border:1px solid var(--line);border-top:5px solid;border-radius:var(--r-card);padding:12px;min-width:0}.bz-b.g{border-top-color:#2E8049}.bz-b.o{border-top-color:#D08A2C}.bz-b.r{border-top-color:#C2463A}',
    '.bz-b h4{display:flex;justify-content:space-between;gap:8px;margin:0 0 10px;font-family:var(--head);color:var(--ink)}.bz-b h4 small{font-weight:400;color:var(--muted)}.bz-b p{margin:0;color:var(--muted)}',
    '.bz-s{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:44px;margin-top:6px;padding:6px 12px;border:0;border-radius:10px;font:inherit;text-align:start;cursor:pointer}.bz-s span{min-width:0;overflow-wrap:anywhere}.bz-s small{display:block;font-size:.8em}.bz-s:hover{filter:brightness(.97)}.bz-b.g .bz-s{background:#DCEEDF;color:#1F6B37}.bz-b.o .bz-s{background:#FBE7CC;color:#8F4E00}.bz-b.r .bz-s{background:#F7D9D6;color:#A3271C}',
    '@media (max-width:760px){.bz-rz{grid-template-columns:1fr}.bz-m{grid-template-columns:1fr auto}.bz-m .bz-t{grid-column:1/-1;order:3}.bz-m small{grid-column:1/-1;order:4}.bz .kpis,#sub .bz .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.bz .mg-table.cards .mg-row>span.bz-w{grid-column:1/-1}}'
  ].join('\n');
  function style() { if (document.getElementById('bz-style')) return; var s = document.createElement('style'); s.id = 'bz-style'; s.textContent = CSS; document.head.appendChild(s); }

  var GOAL = 150, YEAR = 'year', TITLE = 'עסקים בית-ספריים';
  var MN = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  var mName = function (m) { return MN[+String(m).split('-')[1] - 1] || m; };
  var num = function (v) { return (Math.round((+v || 0) * 10) / 10).toLocaleString('he-IL'); };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : null; };
  var pcT = function (v) { return v == null ? '—' : v + '%'; };
  var ST = { mon: YEAR, q: '', sort: 'h' }, LAST = null, ESC = String;

  /* ---------- חישובים. o = ספירה (ארצי, בית ספר, עסק או מגמה), mon = חודש או "מתחילת השנה" ---------- */
  var tot = function (o, k, mon) { var x = o[k] || {}; return mon === YEAR ? Object.keys(x).reduce(function (a, m) { return a + (+x[m] || 0); }, 0) : +x[mon] || 0; };
  function of(o, mon) {
    var h = tot(o, 'h', mon), p = tot(o, 'p', mon), t = tot(o, 't', mon);
    return { n: o.n || 0, h: h, avg: o.n ? h / o.n : null, rep: mon === YEAR ? o.any || 0 : tot(o, 'rep', mon), m15: mon === YEAR ? o.any15 || 0 : tot(o, 'm15', mon), att: pct(p, t) };
  }
  function addUp(list) {
    var r = { n: 0, any: 0, any15: 0, h: {}, rep: {}, m15: {}, p: {}, t: {} };
    list.forEach(function (s) { ['n', 'any', 'any15'].forEach(function (k) { r[k] += +s[k] || 0; }); ['h', 'rep', 'm15', 'p', 't'].forEach(function (k) { Object.keys(s[k] || {}).forEach(function (m) { r[k][m] = (r[k][m] || 0) + s[k][m]; }); }); });
    return r;
  }
  /* החודשים שמוצגים: מהחודש הראשון שיש בו נתונים ועד היום */
  function monthsOf(o, all, cur) { var i = all.findIndex(function (m) { return (o.h || {})[m] || (o.t || {})[m]; }); return i < 0 ? [cur] : all.slice(i); }

  /* ---------- חלקים משותפים ---------- */
  var L15 = function (mon) { return mon === YEAR ? '15 שעות ומעלה, לפחות בחודש אחד' : '15 שעות ומעלה בחודש'; };
  function chips(ms, cur) {
    return '<div class="nat-months noprint"><div class="nm"><b>חודש</b>' + [YEAR].concat(ms).map(function (m) {
      return '<button type="button" class="chip ' + (m === ST.mon ? 'on' : '') + '" data-bzm="' + m + '" aria-pressed="' + (m === ST.mon) + '">' + (m === YEAR ? 'מתחילת השנה' : mName(m) + (m === cur ? ' · החודש פתוח' : '')) + '</button>'; }).join('') + '</div></div>';
  }
  /* mid: הקוביות שבין "חניכים משובצים" ל-15+. בארצי: ירוקים ואדומים (מיטל 25.12.26); בבית ספר: שעות וממוצע */
  function kpis(first, x, mid, e, rm) {
    var y = rm ? e : x;
    var c = first.concat([[num(x.n), 'חניכים משובצים']], mid || [[num(x.h), 'סה"כ שעות'], [x.avg == null ? '—' : num(x.avg), 'ממוצע שעות לחניך.ה']], [[num(y.m15) + (y.n ? ' <small>(' + pct(y.m15, y.n) + '%)</small>' : ''), rm ? '15 שעות ומעלה ב' + mName(rm) : L15(ST.mon)]]);
    return '<div class="kpis">' + c.map(function (k) { return '<div class="kpi' + (k[2] ? ' ' + k[2] : '') + '"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('') + '</div>';
  }
  /* מיטל 25.12.26: תעסוקה ורמזור רק לפי חודש שהדיווח עליו הסתיים — אחרי ה-15 בחודש שאחריו. מאוקטובר 2026 (כלל 15 השעות).
     נבחר חודש כזה → הוא; אחרת (מתחילת השנה, חודש פתוח, ספטמבר) → האחרון שהסתיים */
  function doneMonth(all) {
    var d = new Date(), back = d.getDate() > 15 ? 1 : 2, x = new Date(d.getFullYear(), d.getMonth() - back, 1), last = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2);
    var ok = all.filter(function (m) { return m >= '2026-10' && m <= last; });
    return ok.indexOf(ST.mon) > -1 ? ST.mon : ok[ok.length - 1] || '';
  }
  /* רמזור לפי תעסוקה = אחוז החניכים עם 15 שעות ומעלה. אותם ספים כמו במבט הארצי (lvl ב-national.js) */
  var BANDS = [['g', 'ירוק', 'מעל 70%'], ['o', 'כתום', '40%–70%'], ['r', 'אדום', 'מתחת ל-40%']];
  var emp = function (x) { return pct(x.m15, x.n); }, band = function (x) { var p = emp(x); return p == null ? '' : p > 70 ? 'g' : p >= 40 ? 'o' : 'r'; };
  function ramzor(R, rm) {
    if (!rm) return '<p class="bz-note">הרמזור יוצג אחרי שיסתיים הדיווח על החודש הראשון.</p>';
    return '<div><h3 class="sub-h">רמזור בתי הספר לפי תעסוקה · ' + mName(rm) + '</h3><div class="bz-rz">' + BANDS.map(function (b) {
      var l = R.filter(function (r) { return band(r.e) === b[0]; }).sort(function (p, q) { return emp(q.e) - emp(p.e) || p.name.localeCompare(q.name, 'he'); });
      return '<section class="bz-b ' + b[0] + '"><h4><span>' + b[1] + ' <small>' + b[2] + '</small></span><span>' + l.length + '</span></h4>' + (l.length ? l.map(function (r) { return '<button type="button" class="bz-s" data-bzs="' + ESC(r.name) + '"><span>' + ESC(r.name) + (r.e.rep ? '' : '<small>לא דווחו שעות</small>') + '</span><b>' + emp(r.e) + '%</b></button>'; }).join('') : '<p>אין בתי ספר</p>') + '</section>'; }).join('')
      + '</div><p class="bz-note" style="margin-top:8px">תעסוקה = אחוז החניכים עם 15 שעות ומעלה ב' + mName(rm) + (rm === ST.mon ? '' : ', החודש האחרון שהדיווח עליו הסתיים') + '</p></div>';
  }
  function byMonth(o, ms) {
    var max = Math.max.apply(null, [1].concat(ms.map(function (m) { return tot(o, 'h', m); })));
    return '<div><h3 class="sub-h">שעות וחניכים לפי חודש</h3><div class="bz-months">' + ms.map(function (m) {
      var x = of(o, m); return '<div class="bz-m"><b>' + mName(m) + '</b><span class="bz-t" aria-hidden="true"><i style="width:' + (x.h / max * 100).toFixed(1) + '%"></i></span><strong>' + num(x.h) + ' שעות</strong><small>' + num(x.rep) + ' חניכים עם שעות · ' + num(x.m15) + ' עם 15+</small></div>'; }).join('') + '</div></div>';
  }
  function table(cols, rows, c) {
    return '<div class="mg-table cards nat9" style="--c:' + (c || Math.max(1, cols.length - 2)) + '"><div class="mg-row mg-head">' + cols.map(function (k) { return '<span>' + k[0] + '</span>'; }).join('') + '</div>'
      + (rows.length ? rows.map(function (r) { return '<div class="mg-row">' + cols.map(function (k, i) { return '<span' + (i ? ' data-l="' + ESC(k[0]) + '"' : '') + (k[2] ? ' class="' + k[2] + '"' : '') + '>' + k[1](r) + '</span>'; }).join('') + '</div>'; }).join('') : '<div class="mg-row"><span class="empty">לא נמצא.</span></div>') + '</div>';
  }
  var statCols = [['חניכים', function (r) { return num(r.x.n); }], ['שעות', function (r) { return '<b>' + num(r.x.h) + '</b>'; }], ['ממוצע לחניך.ה', function (r) { return r.x.avg == null ? '—' : num(r.x.avg); }], ['15+ שעות', function (r) { return num(r.x.m15) + (r.x.n ? ' (' + pct(r.x.m15, r.x.n) + '%)' : ''); }], ['נוכחות', function (r) { return pcT(r.x.att); }]];
  var icon = function (ctx, n, t, act) { return '<button type="button" class="btn noprint" data-bz="' + act + '">' + ctx.ic(n) + t + '</button>'; };
  var note = function (at) { return '<p class="bz-note">לפי השיבוץ הנוכחי של החניכים' + (at ? ' · עודכן ' + String(at).slice(8, 10) + '.' + String(at).slice(5, 7) + ' בשעה ' + String(at).slice(11, 16) : '') + '</p>'; };

  /* ---------- אקסל: מה שמוצג, מימין לשמאל ---------- */
  function lib() { return window.XLSX ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'xlsx.full.min.js'; s.onload = res; s.onerror = function () { rej(new Error('ספריית האקסל לא נטענה')); }; document.head.appendChild(s); }); }
  function excel(ctx, name, sheets) {
    lib().then(function () {
      var X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
      sheets.forEach(function (s) { var ws = X.utils.aoa_to_sheet(s[1].concat([[], ['נבנה על ידי impactos · https://impactos.co.il/']])); ws['!cols'] = s[1][0].map(function (h, i) { return { wch: i ? 16 : 28 }; }); ws['!views'] = [{ RTL: true }]; X.utils.book_append_sheet(wb, ws, s[0]); });
      X.writeFile(wb, name.replace(/[\\/:*?"<>|]/g, '') + '.xlsx'); ctx.toast('הקובץ ירד');
    }).catch(function (e) { ctx.toast(e.message || 'ההורדה לא הצליחה'); });
  }
  var r1 = function (v) { return v == null ? '' : Math.round(v * 10) / 10; };
  var period = function () { return ST.mon === YEAR ? 'מתחילת השנה' : mName(ST.mon); };
  var XH = ['חניכים', 'שעות', 'ממוצע שעות לחניך.ה', '15 שעות ומעלה', 'אחוז נוכחות'], xr = function (x) { return [x.n, r1(x.h), r1(x.avg), x.m15, x.att == null ? '' : x.att]; };

  /* ---------- מבט ארצי ---------- */
  function render(el, ctx) {
    style(); ESC = ctx.esc;
    var head = '<div class="sec-head row-head"><h2>' + TITLE + '</h2>', fail = function (e) { el.innerHTML = '<div class="bz">' + head + '</div><p class="warn">הנתונים לא נטענו (' + ESC(e || 'רשת') + '). כדאי לרענן את הדף.</p></div>'; };
    if (LAST) paint(); else {
      el.innerHTML = '<div class="bz">' + head + '</div><p class="mb-load">טוען את הנתונים…</p></div>';
      ctx.api('bizNat').then(function (r) { if (!r || !r.ok) { if (r && r.error === 'badsession') return expired(); return fail(r && r.error); } LAST = r; paint(); }, function (e) { fail(e && e.message); });
    }
    function expired() { var b = document.getElementById('logout'); if (b) b.click(); }
    function paint() {
      var S = LAST.schools, A = addUp(S.map(function (s) { return s.stats; })), ms = monthsOf(A, LAST.months, LAST.ym);
      if (ST.mon !== YEAR && ms.indexOf(ST.mon) < 0) ST.mon = YEAR;
      var rm = doneMonth(LAST.months);
      var R = S.map(function (s) { return { s: s, name: s.school, x: of(s.stats, ST.mon), e: of(s.stats, rm) }; }), no = R.filter(function (r) { return !r.x.rep; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
      var at = S.reduce(function (m, s) { return s.at > m ? s.at : m; }, '');
      el.innerHTML = '<div class="bz">' + head + icon(ctx, 'download', 'הורדה לאקסל', 'xls') + '</div>' + chips(ms, LAST.ym)
        + kpis([[S.length, 'בתי ספר עם עסק'], [S.reduce(function (n, s) { return n + s.stats.biz.length; }, 0), 'עסקים']], of(A, ST.mon), [['g', 'ירוקים'], ['r', 'אדומים']].map(function (b) { return [rm ? R.filter(function (r) { return band(r.e) === b[0]; }).length : '—', 'בתי ספר ' + b[1] + (rm ? ' ב' + mName(rm) : ''), b[0]]; }), of(A, rm), rm) + ramzor(R, rm) + byMonth(A, ms)
        + '<div><h3 class="sub-h">בתי הספר · ' + period() + '</h3><div class="nx-tools noprint"><label class="nx-search">' + ctx.ic('search') + '<input type="search" autocomplete="off" placeholder="חיפוש בית ספר או עסק" value="' + ESC(ST.q) + '"></label>'
        + '<label class="nx-tb nx-sort">' + ctx.ic('sort') + '<span class="nx-sl">מיון:&nbsp;</span><span data-bz="sl"></span><select aria-label="מיון">' + Object.keys(SORT).map(function (k) { return '<option value="' + k + '"' + (k === ST.sort ? ' selected' : '') + '>' + SORT[k][0] + '</option>'; }).join('') + '</select></label></div><div data-bz="list"></div></div>'
        + (no.length ? '<details class="grp"><summary>טרם דיווחו שעות · ' + period() + '<small>' + no.length + ' בתי ספר</small></summary><ul class="chk-items">' + no.map(function (r) { return '<li><span><b>' + ESC(r.name) + '</b> · ' + r.x.n + ' חניכים</span></li>'; }).join('') + '</ul><button type="button" class="lnk noprint" data-bz="copy">' + ctx.ic('copy') + 'העתקת הרשימה</button></details>' : '')
        + note(at) + '</div>';
      var list = function () {
        var q = ST.q.trim().toLowerCase();
        return R.filter(function (r) { return !q || [r.name, r.s.semel].concat(r.s.stats.biz.map(function (b) { return b.name; })).join(' ').toLowerCase().indexOf(q) > -1; })
          .sort(function (a, b) { return SORT[ST.sort][1](a, b) || a.name.localeCompare(b.name, 'he'); });
      };
      var draw = function () {
        el.querySelector('[data-bz="sl"]').textContent = SORT[ST.sort][0];
        el.querySelector('[data-bz="list"]').innerHTML = table([['בית ספר', function (r) { return '<button type="button" class="name" data-bzs="' + ESC(r.name) + '">' + ESC(r.name) + '<small>' + r.s.stats.biz.length + (r.s.stats.biz.length === 1 ? ' עסק' : ' עסקים') + '</small></button>'; }]].concat(statCols), list());
      };
      draw();
      el.querySelector('input[type=search]').oninput = function (e) { ST.q = e.target.value; draw(); };
      el.querySelector('select').onchange = function (e) { ST.sort = e.target.value; draw(); };
      el.onclick = function (e) {
        var m = e.target.closest('[data-bzm]'); if (m) { ST.mon = m.dataset.bzm; return paint(); }
        var s = e.target.closest('[data-bzs]'); if (s) return window.Mabat.sub(schoolSpec(ctx, s.dataset.bzs));
        var b = e.target.closest('button[data-bz]'); if (!b) return;
        if (b.dataset.bz === 'copy') return copy(no.map(function (r) { return r.name; }).join('\n')).then(function () { ctx.toast('הרשימה הועתקה'); }, function () { ctx.toast('ההעתקה לא הצליחה'); });
        if (b.dataset.bz === 'xls') excel(ctx, TITLE + ' - ' + period(), [
          ['בתי ספר', [['בית ספר', 'סמל', 'עסקים'].concat(XH)].concat(list().map(function (r) { return [r.name, r.s.semel, r.s.stats.biz.length].concat(xr(r.x)); }))],
          ['עסקים', [['בית ספר', 'עסק', 'מגמות'].concat(XH)].concat([].concat.apply([], list().map(function (r) { return r.s.stats.biz.map(function (z) { return [r.name, z.name, z.mgs.join(', ')].concat(xr(of(z, ST.mon))); }); })))]]);
      };
    }
  }
  var desc = function (k) { return function (a, b) { var x = a.x[k], y = b.x[k]; return (y == null ? -1 : y) - (x == null ? -1 : x); }; };
  var SORT = { h: ['שעות', desc('h')], n: ['חניכים', desc('n')], m15: ['15+ שעות', desc('m15')], att: ['נוכחות', desc('att')], name: ['שם', function () { return 0; }] };
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); ok ? res() : rej(); });
  }

  /* ---------- מבט בית ספר ---------- */
  function schoolSpec(ctx, school) {
    var D = null, spec = {
      title: ESC(school),
      load: function () { return ctx.api('bizSchool', { school: school }).then(function (r) { if (!r || !r.ok) throw new Error(r && r.error || 'רשת'); D = r; if (LAST) LAST.schools.forEach(function (s) { if (s.school === r.school) { s.stats = r.stats; s.at = r.at; } }); }); },
      html: function () {
        if (spec.err) return '<p class="warn">הנתונים לא נטענו (' + ESC(spec.err) + '). כדאי לחזור ולנסות שוב.</p>';
        if (!D) return '<p class="mb-load">טוען את הנתונים…</p>';
        var A = D.stats, ms = monthsOf(A, D.months, D.ym); if (ST.mon !== YEAR && ms.indexOf(ST.mon) < 0) ST.mon = YEAR;
        var name = {}; A.biz.forEach(function (b) { name[b.id] = b.name; });
        var mg = Object.keys(A.mg).map(function (k) { return { k: k, x: of(A.mg[k], ST.mon) }; }).sort(function (a, b) { return b.x.n - a.x.n; });
        var card = function (b) { var x = of(b, ST.mon); return '<article class="bz-card"><h4>' + ESC(b.name) + '</h4>' + (b.mgr ? '<p>אחראי.ת: ' + ESC(b.mgr) + '</p>' : '') + (b.mgs.length ? '<p>' + b.mgs.map(ESC).join(' · ') + '</p>' : '')
          + '<dl><div><dt>חניכים</dt><dd>' + num(x.n) + '</dd></div><div><dt>שעות</dt><dd>' + num(x.h) + '</dd></div><div><dt>15+ שעות</dt><dd>' + num(x.m15) + '</dd></div><div><dt>נוכחות</dt><dd>' + pcT(x.att) + '</dd></div></dl></article>'; };
        var stuCols = [['חניך.ה', function (s) { return '<b>חניך.ה ' + s.n + '</b>'; }], ['עסק', function (s) { return s.biz.map(function (i) { return ESC(name[i] || ''); }).join(' + '); }], ['מגמה', function (s) { return ESC(s.mg); }]]
          .concat(ms.map(function (m) { return [mName(m), function (s) { return s.h[m] ? num(s.h[m]) : '—'; }]; }))
          .concat([['התקדמות ל-' + GOAL + ' שעות', function (s) { return '<span class="bz-g"><span class="bz-t" aria-hidden="true"><i style="width:' + Math.min(100, s.sum / GOAL * 100).toFixed(1) + '%"></i></span><small>' + num(s.sum) + ' מתוך ' + GOAL + '</small></span>'; }, 'bz-w']]);
        return '<div class="bz"><div>' + icon(ctx, 'download', 'הורדה לאקסל', 'xls') + '</div>' + chips(ms, D.ym) + kpis([[A.biz.length, 'עסקים']], of(A, ST.mon)) + byMonth(A, ms)
          + '<div><h3 class="sub-h">העסקים · ' + period() + '</h3><div class="bz-cards">' + A.biz.map(card).join('') + '</div></div>'
          + (mg.length ? '<div><h3 class="sub-h">לפי מגמה · ' + period() + '</h3>' + table([['מגמה', function (r) { return '<b>' + ESC(r.k) + '</b>'; }]].concat(statCols), mg) + '</div>' : '')
          + (D.stu.length ? '<details class="grp"><summary>החניכים<small>' + D.stu.length + ' · בלי שמות</small></summary>' + table(stuCols, D.stu) + '</details>' : '') + note(D.at) + '</div>';
      },
      bind: function (body) {
        body.onclick = function (e) {
          var m = e.target.closest('[data-bzm]'); if (m) { ST.mon = m.dataset.bzm; var o = body.querySelector('details'), was = o && o.open; body.innerHTML = spec.html(); o = body.querySelector('details'); if (o) o.open = !!was; return; }
          if (!e.target.closest('button[data-bz="xls"]') || !D) return;
          var A = D.stats, ms = monthsOf(A, D.months, D.ym), name = {}; A.biz.forEach(function (b) { name[b.id] = b.name; });
          excel(ctx, TITLE + ' - ' + school + ' - ' + period(), [
            ['עסקים', [['עסק', 'מגמות'].concat(XH)].concat(A.biz.map(function (b) { return [b.name, b.mgs.join(', ')].concat(xr(of(b, ST.mon))); }))],
            ['מגמות', [['מגמה'].concat(XH)].concat(Object.keys(A.mg).map(function (k) { return [k].concat(xr(of(A.mg[k], ST.mon))); }))],
            ['חניכים', [['חניך.ה', 'עסק', 'מגמה'].concat(ms.map(mName), ['סה"כ שעות'])].concat(D.stu.map(function (s) { return ['חניך.ה ' + s.n, s.biz.map(function (i) { return name[i]; }).join(' + '), s.mg].concat(ms.map(function (m) { return s.h[m] || 0; }), [s.sum]); }))]]);
        };
      }
    };
    return spec;
  }

  function register() {
    if (!window.Mabat || typeof window.Mabat.register !== 'function') return false;
    window.Mabat.register('biz', { title: TITLE, icon: 'building', roles: ['system', 'staff', 'biz'], render: render });
    return true;
  }
  if (!register()) document.addEventListener('DOMContentLoaded', register);
})();
