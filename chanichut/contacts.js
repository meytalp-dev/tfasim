/* ===================================================================
   רכזי חניכות ומנהלים — מסך אנשי קשר למטה (v2, 20.12.26, בקשת מיטל)
   נרשם ב-Mabat (national.js) כמסך 'contacts' לתפקידים system ו-staff בלבד, ומצייר רק בתוך ה-el שקיבל.
   הנתונים: פעולת contacts בשרת — לכל אחד מ-64 בתי הספר רכז.ת ומנהל.ת פעילים מלשונית ההרשאות (שם, טלפון, מייל).
   טלפון חסר = "—", לא משלימים. בתי ספר בלי רכז.ת פעיל.ה מקופלים בתחתית. ה-CSS כאן (קידומת .ct-).
   =================================================================== */
(function () {
  'use strict';
  var CSS = [
    '.ct{display:grid;gap:16px;min-width:0}',
    '.ct-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px 16px;flex-wrap:wrap}',
    '.ct-head h2{font-size:1.7em;font-weight:800;letter-spacing:-.01em;margin:0}',
    '.ct-tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center}',
    '.ct-find{position:relative;flex:1 1 260px}.ct-find input{width:100%;min-height:44px;padding:.6em 1em;padding-inline-start:2.6em;border:1px solid var(--line);border-radius:var(--r-btn);background:var(--card);font:inherit;color:inherit}',
    '.ct-find .ct-i{position:absolute;inset-inline-start:.9em;top:.85em;color:var(--muted)}',
    '.ct-cp{display:inline-flex;align-items:center;gap:.4em;min-height:44px;padding:0 .9em;border:1px solid var(--line);border-radius:var(--r-btn);background:var(--card);font:inherit;font-weight:600;color:var(--ink);cursor:pointer}',
    '.ct-i{width:1.1em;height:1.1em;flex:none;vertical-align:-.2em}',
    '.ct-count{color:var(--muted);font-size:.9em;margin:0}',
    '.ct-table{background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);overflow:hidden;min-width:0}',
    '.ct-th,.ct-row{display:grid;grid-template-columns:1.3fr 2fr 2fr;gap:12px;padding:12px 16px;align-items:start;border-top:1px solid var(--line)}',
    '.ct-th{border-top:0;font-size:.82em;color:var(--muted);background:var(--tint);align-items:center}',
    '.ct-name{font-family:var(--head);font-weight:700;color:var(--ink)}.ct-name small{display:block;color:var(--muted);font-weight:400;font-family:var(--body);font-size:.8em}',
    '.ct-cell{display:grid;gap:10px;min-width:0}',
    '.ct-p{display:grid;gap:2px;min-width:0}.ct-p b{font-weight:600;color:var(--text)}',
    '.ct-p a{color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;gap:.35em;min-height:44px;overflow-wrap:anywhere;word-break:break-word}.ct-p a:hover{text-decoration:underline}',
    '.ct-p a span{direction:ltr;unicode-bidi:isolate}',
    '.ct-none{color:var(--muted)}.ct-miss{color:var(--warn)}',
    '.ct-lbl{display:none;font-size:.8em;color:var(--muted)}',
    '.ct-empty{color:var(--muted);padding:14px 16px;margin:0}.ct-err{color:var(--warn);margin:0}',
    '.ct-more{background:var(--card);border:1px solid var(--line);border-inline-start:5px solid var(--no);border-radius:var(--r-card)}',
    '.ct-more summary{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 16px;cursor:pointer;list-style:none;font-family:var(--head);font-weight:700}',
    '.ct-more summary::-webkit-details-marker{display:none}',
    '.ct-more summary .ct-n{margin-inline-start:auto;color:var(--warn);white-space:nowrap}',
    '.ct-more summary::after{content:"";width:9px;height:9px;border-inline-start:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .15s;flex:none}',
    '.ct-more[open] summary::after{transform:rotate(135deg)}',
    '.ct-more .ct-table{border:0;border-top:1px solid var(--line);border-radius:0}',
    '@media (max-width:760px){',
    '.ct-th{display:none}',
    '.ct-row{grid-template-columns:1fr;gap:10px;padding:14px 16px}',
    '.ct-lbl{display:block}',
    '}'
  ].join('\n');
  function style() { if (document.getElementById('ct-style')) return; var s = document.createElement('style'); s.id = 'ct-style'; s.textContent = CSS; document.head.appendChild(s); }

  var ICO = {
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'
  };
  var svg = function (n) { return '<svg class="ct-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[n] + '</svg>'; };
  var ROLE = { rakaz: 'רכז.ת חניכות', principal: 'מנהל.ת' };
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); ok ? res() : rej();
    });
  }

  var LAST = null, Q = '';
  function render(el, ctx) {
    style();
    var esc = ctx.esc, api = ctx.api, toast = ctx.toast;
    el.innerHTML = '<div class="ct"><div class="ct-head"><h2>רכזי חניכות ומנהלים</h2></div><p class="ct-count">טוען…</p></div>';
    var p = LAST ? Promise.resolve(LAST) : api('contacts');
    p.then(function (r) {
      if (!r || !r.ok) { el.querySelector('.ct').innerHTML = '<div class="ct-head"><h2>רכזי חניכות ומנהלים</h2></div><p class="ct-err">הרשימה לא נטענה (' + esc(r && r.error || 'רשת') + ')</p>'; return; }
      LAST = r; paint();
    }, function (e) { el.querySelector('.ct').innerHTML = '<div class="ct-head"><h2>רכזי חניכות ומנהלים</h2></div><p class="ct-err">הרשימה לא נטענה (' + esc(e && e.message || 'רשת') + ')</p>'; });

    function list() { return (LAST.schools || []).slice().sort(function (a, b) { return a.school.localeCompare(b.school, 'he'); }); }
    function match(x) {
      var q = Q.trim(); if (!q) return true;
      var hay = [x.school, x.semel].concat((x.rakaz || []).concat(x.principal || []).map(function (p) { return p.name + ' ' + p.email + ' ' + p.phone; })).join(' ').toLowerCase();
      return hay.indexOf(q.toLowerCase()) > -1;
    }
    function person(p) {
      var tel = String(p.phone || '').replace(/[^\d+]/g, '');
      return '<div class="ct-p"><b>' + esc(p.name || '—') + '</b>'
        + (tel ? '<a href="tel:' + esc(tel) + '">' + svg('phone') + '<span>' + esc(p.phone) + '</span></a>' : '<span class="ct-none">טלפון: —</span>')
        + (p.email ? '<a href="mailto:' + esc(p.email) + '">' + svg('mail') + '<span>' + esc(p.email) + '</span></a>' : '')
        + '</div>';
    }
    function cell(x, r) {
      var L = x[r] || [];
      return '<div class="ct-cell"><span class="ct-lbl">' + ROLE[r] + '</span>' + (L.length ? L.map(person).join('') : '<span class="' + (r === 'rakaz' ? 'ct-miss' : 'ct-none') + '">אין ' + (r === 'rakaz' ? 'רכז.ת פעיל.ה' : 'מנהל.ת פעיל.ה') + ' במערכת</span>') + '</div>';
    }
    function rows(L) {
      return '<div class="ct-table"><div class="ct-th"><span>בית הספר</span><span>' + ROLE.rakaz + '</span><span>' + ROLE.principal + '</span></div>'
        + L.map(function (x) { return '<div class="ct-row"><div class="ct-name">' + esc(x.school) + (x.semel ? '<small>סמל ' + esc(x.semel) + '</small>' : '') + '</div>' + cell(x, 'rakaz') + cell(x, 'principal') + '</div>'; }).join('')
        + '</div>';
    }
    function paint() {
      var all = list(), L = all.filter(match), has = L.filter(function (x) { return (x.rakaz || []).length; }), no = L.filter(function (x) { return !(x.rakaz || []).length; });
      var nr = all.filter(function (x) { return (x.rakaz || []).length; }).length;
      var box = el.querySelector('.ct');
      box.innerHTML = '<div class="ct-head"><h2>רכזי חניכות ומנהלים</h2></div>'
        + '<div class="ct-tools"><label class="ct-find">' + svg('search') + '<input type="search" autocomplete="off" placeholder="חיפוש לפי בית ספר, שם, טלפון או מייל" value="' + esc(Q) + '"></label>'
        + '<button class="ct-cp" type="button" data-ct="copy">' + svg('copy') + 'העתקת הרשימה</button></div>'
        + '<p class="ct-count">' + all.length + ' בתי ספר · ל-' + nr + ' יש רכז.ת חניכות פעיל.ה במערכת' + (Q.trim() ? ' · בחיפוש: ' + L.length : '') + '</p>'
        + (has.length ? rows(has) : '<p class="ct-empty">אין תוצאות</p>')
        + (no.length ? '<details class="ct-more"' + (Q.trim() ? ' open' : '') + '><summary>בלי רכז.ת חניכות פעיל.ה במערכת<span class="ct-n">' + no.length + '</span></summary>' + rows(no) + '</details>' : '');
      var inp = box.querySelector('input');
      inp.oninput = function () { Q = inp.value; var pos = inp.selectionStart; paint(); var n = el.querySelector('.ct-find input'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
      box.querySelector('[data-ct="copy"]').onclick = function () {
        var out = ['בית ספר\tסמל\tתפקיד\tשם\tטלפון\tמייל'];
        L.forEach(function (x) {
          var any = false;
          ['rakaz', 'principal'].forEach(function (r) { (x[r] || []).forEach(function (p) { any = true; out.push([x.school, x.semel || '', ROLE[r], p.name || '', p.phone || '', p.email || ''].join('\t')); }); });
          if (!any) out.push([x.school, x.semel || '', '', 'אין רכז.ת ומנהל.ת פעילים במערכת', '', ''].join('\t'));
        });
        copy(out.join('\n')).then(function () { toast('הרשימה הועתקה · אפשר להדביק באקסל'); }, function () { toast('ההעתקה לא הצליחה'); });
      };
    }
  }

  function register() {
    if (!window.Mabat || typeof window.Mabat.register !== 'function') return false;
    window.Mabat.register('contacts', { title: 'רכזים ומנהלים', icon: 'user', roles: ['system', 'staff'], render: render });
    return true;
  }
  if (!register()) document.addEventListener('DOMContentLoaded', register);
})();
