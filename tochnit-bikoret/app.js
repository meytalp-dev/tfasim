/* תוכנית עבודה · המלצות הביקורת (7.12.26).
   השרת: Downloads\bikoret-comments-gas (Plan.js) — אותו שרת של ההערות בדף מעקב הביקורת, דרך ApiRoute ברשת המשרד.
   כניסה בקישור אישי: #k=<מפתח> (נשמר בדפדפן ונמחק מהכתובת). #r=<מס'> פותח המלצה.
   מאגר ציבורי: אין כאן שמות, מיילים או תוכן המלצות — הכול מגיע מהשרת לפי המפתח. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbyC_3QXwClwGIImqO5gGVlECtMSuLsqnUfKXUusms_y1frcCAkhAUG93-9HUICS5WYi/exec';
  var DOC = 'bakara-plan', KEY = 'tochnit_bikoret_k';
  var APP = document.getElementById('app');
  var S = { k: '', me: null, people: [], rows: [], open: '', f: { q: '', who: '', st: '' }, dirty: {}, draft: {}, opened: {}, grpOpen: {} };
  var SEVS = ['ליקוי מהותי – דחוף ביותר', 'ליקוי מהותי (מיידי)', 'ליקוי עם המלצות ליישום', 'ליקוי פחות מהותי'];
  var SEV_SHORT = ['דחוף ביותר', 'מהותי', 'עם המלצות', 'פחות מהותי'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4000); }
  function heDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Number(m[3]) + '.' + Number(m[2]) + '.' + m[1].slice(2) : ''; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function daysLeft(due) { return Math.round((Date.parse(due + 'T00:00:00Z') - Date.parse(today() + 'T00:00:00Z')) / 86400000); }
  function sevIx(s) { var i = SEVS.indexOf(s); return i < 0 ? 2 : i; }
  var IC = {
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    alert: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17h.01"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.4c1.6.7 2.6 2.4 3 4.6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    save: '<path d="M5 12l4.5 4.5L19 7"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  var ERR = {
    network: 'אין חיבור לשרת. בודקים את האינטרנט ומנסים שוב.', server: 'משהו השתבש בשרת. מנסים שוב בעוד רגע.',
    busy: 'השרת עסוק. מנסים שוב בעוד רגע.', forbidden: 'ההמלצה הזו לא באחריותך.', notfound: 'ההמלצה לא נמצאה.',
    baddate: 'התאריך לא תקין.', bad: 'הבקשה לא תקינה. מרעננים את הדף ומנסים שוב.'
  };

  function api(a, data) {
    var body = JSON.stringify(Object.assign({ doc: DOC, a: a, k: S.k }, data || {}));
    var route = window.ApiRoute ? window.ApiRoute.url(API) : Promise.resolve(API);
    return route.then(function (u) {
      return fetch(u, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body });
    })
      .then(function (r) { return r.json(); })
      .catch(function () { if (window.ApiRoute) window.ApiRoute.failed(); return { ok: false, error: 'network' }; })
      .then(function (r) { return r || { ok: false, error: 'server' }; });
  }

  /* ===== כניסה ===== */
  function readHash() {
    var h = location.hash.replace(/^#/, ''), p = {};
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    return p;
  }
  function boot() {
    var p = readHash();
    if (p.k && p.k.length >= 16) {
      try { localStorage.setItem(KEY, p.k); } catch (e) {}
      S.k = p.k;
      history.replaceState(null, '', location.pathname + location.search + (p.r ? '#r=' + encodeURIComponent(p.r) : ''));
    } else {
      try { S.k = localStorage.getItem(KEY) || ''; } catch (e) { S.k = ''; }
    }
    if (p.r) S.open = p.r;
    if (!S.k) return gate();
    load();
  }
  function gate(msg) {
    $('#out').hidden = true; $('#who').textContent = '';
    APP.innerHTML = '<div class="gate"><div class="gate-head"><img src="logo-minhal.png" alt="משרד העבודה · המנהל להכשרה מקצועית"><div class="gate-name"><b>תוכנית עבודה</b><small>המלצות הביקורת</small></div></div>' +
      (msg ? '<p class="msg err">' + esc(msg) + '</p>' : '') +
      '<p>הכניסה היא בקישור האישי שנשלח אליך במייל. פותחים את המייל ולוחצים על "לתוכנית העבודה".</p>' +
      '<p>לא קיבלת קישור? לוחצים על "נתקלתם בבעיה?" למטה.</p></div>';
  }
  function load() {
    APP.innerHTML = '<div class="loading">טוען…</div>';
    api('me').then(function (r) {
      if (!r.ok) {
        if (r.error === 'nokey') { try { localStorage.removeItem(KEY); } catch (e) {} S.k = ''; return gate('הקישור הזה לא פעיל. משתמשים בקישור מהמייל האחרון.'); }
        APP.innerHTML = '<p class="msg err">' + esc(ERR[r.error] || ERR.server) + '</p><div class="btns"><button class="btn" id="retry">ניסיון נוסף</button></div>';
        $('#retry').onclick = load; return;
      }
      take(r); render();
    });
  }
  function take(r) { S.me = r.me; S.people = r.people || []; S.rows = r.rows || []; }
  $('#out').onclick = function () { try { localStorage.removeItem(KEY); } catch (e) {} S.k = ''; S.me = null; gate(); };
  window.addEventListener('beforeunload', function (e) { if (Object.keys(S.dirty).length) { e.preventDefault(); e.returnValue = ''; } });

  /* ===== עזרים לנתונים ===== */
  function personBy(role) { for (var i = 0; i < S.people.length; i++) if (S.people[i].role === role) return S.people[i]; return null; }
  function ownerNames(r) { return r.owners.map(function (o) { var p = personBy(o); return p && p.name ? p.name : o; }).join(', '); }
  function filled(r) { return !!(r.plan && r.due); }
  function state(r) {
    if (r.done) return { t: 'בוצע ' + heDate(r.done), c: 'green' };
    if (!r.owners.length) return { t: 'ללא אחראי', c: 'grey' };
    if (!filled(r)) return { t: 'טרם מולא', c: 'amber' };
    var d = daysLeft(r.due);
    if (d < 0) return { t: 'הלו"ז עבר · ' + heDate(r.due), c: 'red' };
    if (d <= 7) return { t: 'בשבוע הקרוב · ' + heDate(r.due), c: 'red' };
    return { t: 'לו"ז ' + heDate(r.due), c: 'violet' };
  }

  /* ===== תצוגה ===== */
  function render() {
    var me = S.me;
    $('#who').textContent = (me.name || '') + (me.name && me.role !== me.name ? ' · ' + me.role : '');
    $('#out').hidden = false;
    var rows = S.rows, h = '';
    var nDone = rows.filter(function (r) { return r.done; }).length;
    var nFilled = rows.filter(function (r) { return !r.done && filled(r); }).length;
    var nWeek = rows.filter(function (r) { return !r.done && r.due && daysLeft(r.due) <= 7; }).length;
    h += '<div class="page-head"><h1>' + (me.admin ? 'תוכנית עבודה — כל ההמלצות' : 'שלום ' + esc(me.name || me.role)) + '</h1>' +
      '<div class="meta">' + (me.admin ? 'משייכים אחראי לכל המלצה. כל אחראי ממלא תוכנית עבודה ולו"ז לביצוע בקישור האישי שלו.'
        : 'אלה ההמלצות שבאחריותך. בכל אחת ממלאים תוכנית עבודה ולו"ז לביצוע, ומסמנים "בוצע" בסיום. שבוע לפני הלו"ז תגיע תזכורת במייל.') + '</div></div>';
    if (!rows.length) {
      h += '<div class="card"><p>עדיין לא שויכו המלצות לקישור הזה. כשתשויך המלצה, היא תופיע כאן.</p></div>';
      APP.innerHTML = h; return;
    }
    h += '<div class="pstats">' + stat(me.admin ? 'המלצות' : 'המשימות שלי', rows.length) +
      (me.admin ? stat('ללא אחראי', rows.filter(function (r) { return !r.owners.length; }).length) : '') +
      stat('עם תוכנית ולו"ז', nFilled + nDone, rows.length) + stat('לו"ז בשבוע הקרוב או שעבר', nWeek) + stat('בוצעו', nDone, rows.length) + '</div>';
    if (me.admin) h += missingCard() + linksCard();
    h += '<h2 class="section-title">' + ic('list') + (me.admin ? 'ההמלצות' : 'המשימות שלי') + '</h2>';
    h += filtersHtml();
    h += '<p class="count-line" id="cnt"></p><div class="tasks" id="tasks"></div>';
    APP.innerHTML = h;
    bindTop();
    drawTasks();
  }
  function stat(t, v, of) {
    var bar = of ? '<span class="bar"><i style="width:' + Math.round(v / of * 100) + '%"></i></span>' : '';
    return '<div class="pstat"><span class="t">' + esc(t) + '</span><span class="v n">' + v + (of ? ' <em>מתוך ' + of + '</em>' : '') + '</span>' + bar + '</div>';
  }

  function missingList() {
    var out = [];
    S.people.forEach(function (p) {
      var mine = S.rows.filter(function (r) { return !r.done && r.owners.indexOf(p.role) > -1; });
      var miss = mine.filter(function (r) { return !filled(r); });
      if (miss.length) out.push({ p: p, n: miss.length, of: mine.length, ids: miss.map(function (r) { return r.id; }) });
    });
    return out;
  }
  function missingCard() {
    var list = missingList();
    var none = S.rows.filter(function (r) { return !r.owners.length; }).length;
    var h = '<h2 class="section-title">' + ic('alert') + 'מי טרם מילא</h2><div class="card">';
    if (!list.length && !none) return h + '<p>כל האחראים מילאו תוכנית עבודה ולו"ז בכל המשימות שלהם.</p></div>';
    if (none) h += '<p class="note">' + none + ' המלצות עדיין ללא אחראי. משייכים בתוך כל המלצה (סינון "ללא אחראי").</p>';
    if (list.length) {
      h += '<ul class="who-list">' + list.map(function (x) {
        return '<li><span class="nm">' + esc(x.p.name || x.p.role) + '</span><span class="rl">' + esc(x.p.name ? x.p.role : 'טרם הוזן שם') + '</span>' +
          '<span class="tag amber">' + x.n + ' מתוך ' + x.of + ' טרם מולאו</span>' +
          '<span class="act"><button type="button" class="btn ghost sm" data-showwho="' + esc(x.p.role) + '">להצגה</button></span></li>';
      }).join('') + '</ul><div class="btns"><button type="button" class="btn ghost" id="copyMissing">' + ic('copy') + 'העתקת הרשימה</button></div>';
    }
    return h + '</div>';
  }
  function linksCard() {
    var h = '<details class="grp"><summary>' + ic('link') + 'הקישורים האישיים של האחראים<span class="c">' + S.people.length + '</span></summary><div class="in">' +
      '<p class="muted small">כל קישור פותח רק את ההמלצות של אותו אחראי. לא מעבירים קישור של אחד לאחר.</p><ul class="who-list">';
    h += S.people.map(function (p) {
      return '<li><span class="nm">' + esc(p.name || '— טרם הוזן שם') + '</span><span class="rl">' + esc(p.role) + '</span>' +
        (p.email ? '<span class="rl ltr" dir="ltr">' + esc(p.email) + '</span>' : '<span class="tag grey">אין מייל — לא יקבל התראות</span>') +
        '<span class="act">' + (p.link ? '<button type="button" class="btn ghost sm" data-copylink="' + esc(p.link) + '">' + ic('copy') + 'העתקת קישור</button>' : '') + '</span></li>';
    }).join('');
    return h + '</ul></div></details>';
  }
  function filtersHtml() {
    var f = S.f, h = '<div class="filters"><input type="search" id="fq" placeholder="חיפוש לפי מספר, נושא או מילה" value="' + esc(f.q) + '" aria-label="חיפוש">';
    if (S.me.admin) {
      h += '<select id="fwho" aria-label="אחראי"><option value="">כל האחראים</option><option value="-"' + (f.who === '-' ? ' selected' : '') + '>ללא אחראי</option>' +
        S.people.map(function (p) { return '<option value="' + esc(p.role) + '"' + (f.who === p.role ? ' selected' : '') + '>' + esc(p.name ? p.name + ' · ' + p.role : p.role) + '</option>'; }).join('') + '</select>';
    }
    h += '</div><div class="seg" id="fst" role="group" aria-label="סינון לפי מצב">' +
      [['', 'הכול'], ['miss', 'טרם מולא'], ['soon', 'בשבוע הקרוב'], ['done', 'בוצע']].map(function (s) {
        return '<button type="button" data-st="' + s[0] + '" class="' + (f.st === s[0] ? 'on' : '') + '" aria-pressed="' + (f.st === s[0]) + '">' + s[1] + '</button>';
      }).join('') + '</div>';
    return h;
  }
  function visible() {
    var f = S.f, q = f.q.trim();
    return S.rows.filter(function (r) {
      if (f.who === '-' && r.owners.length) return false;
      if (f.who && f.who !== '-' && r.owners.indexOf(f.who) < 0) return false;
      if (f.st === 'miss' && (r.done || filled(r))) return false;
      if (f.st === 'soon' && (r.done || !r.due || daysLeft(r.due) > 7)) return false;
      if (f.st === 'done' && !r.done) return false;
      if (q && !(r.id === q || (r.topic + ' ' + r.rec + ' ' + r.plan + ' ' + r.response).indexOf(q) > -1)) return false;
      return true;
    });
  }
  function bindTop() {
    var fq = $('#fq'); if (fq) fq.oninput = function () { S.f.q = fq.value; drawTasks(); };
    var fw = $('#fwho'); if (fw) fw.onchange = function () { S.f.who = fw.value; drawTasks(); };
    $$('#fst button').forEach(function (b) { b.onclick = function () { S.f.st = b.getAttribute('data-st'); $$('#fst button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); drawTasks(); }; });
    $$('[data-showwho]').forEach(function (b) { b.onclick = function () { S.f.who = b.getAttribute('data-showwho'); S.f.st = 'miss'; render(); $('#tasks').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    $$('[data-copylink]').forEach(function (b) { b.onclick = function () { copy(b.getAttribute('data-copylink'), 'הקישור הועתק'); }; });
    var cm = $('#copyMissing');
    if (cm) cm.onclick = function () {
      copy('אחראים שטרם מילאו תוכנית עבודה ולו"ז (המלצות הביקורת):\n' + missingList().map(function (x) {
        return '• ' + (x.p.name || x.p.role) + (x.p.name ? ' (' + x.p.role + ')' : '') + ' — ' + x.n + ' מתוך ' + x.of + ' (המלצות ' + x.ids.join(', ') + ')';
      }).join('\n'), 'הרשימה הועתקה');
    };
  }
  function copy(t, msg) {
    function fb() { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(msg); } catch (e) { toast('ההעתקה לא הצליחה'); } ta.remove(); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(msg); }, fb); else fb();
  }

  function drawTasks() {
    var list = visible(), box = $('#tasks');
    $('#cnt').textContent = list.length === S.rows.length ? list.length + ' המלצות' : list.length + ' מתוך ' + S.rows.length + ' המלצות';
    if (!list.length) box.innerHTML = '<div class="card"><p class="muted">אין המלצות שמתאימות לסינון.</p></div>';
    else if (S.me.admin && list.length > 12) {
      /* מנהלת: 63 המלצות מקובצות לפי רמזור, מקופלות. סינון פעיל או המלצה פתוחה → הקבוצה נפתחת */
      var filt = S.f.q || S.f.who || S.f.st;
      box.innerHTML = SEVS.map(function (sv, gi) {
        var g = list.filter(function (r) { return sevIx(r.sev) === gi; });
        if (!g.length) return '';
        var open = filt || S.grpOpen[gi] || g.some(function (r) { return r.id === S.open || S.opened[r.id]; });
        var miss = g.filter(function (r) { return !r.done && !filled(r); }).length;
        return '<details class="grp sevgrp" data-g="' + gi + '"' + (open ? ' open' : '') + '><summary><span class="sev sev-' + gi + '"></span>' + esc(sv) +
          '<span class="c">' + g.length + ' המלצות' + (miss ? ' · ' + miss + ' טרם מולאו' : '') + '</span></summary><div class="in">' + g.map(taskHtml).join('') + '</div></details>';
      }).join('');
      $$('details.sevgrp', box).forEach(function (d) { d.addEventListener('toggle', function () { S.grpOpen[d.getAttribute('data-g')] = d.open; }); });
    } else box.innerHTML = list.map(taskHtml).join('');
    list.forEach(function (r) { bindTask(r); });
    if (S.open) {
      var el = document.getElementById('t-' + S.open);
      if (el) { el.open = true; setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }
      S.open = '';
    }
  }
  /* טיוטה שלא נשמרה גוברת על הערך מהשרת, כדי שסינון או שמירה של שורה אחרת לא ימחקו טקסט שהוקלד */
  function cur(r) {
    var d = S.draft[r.id] || {};
    return { plan: 'plan' in d ? d.plan : r.plan, due: 'due' in d ? d.due : r.due, done: 'done' in d ? d.done : !!r.done,
      response: 'response' in d ? d.response : r.response, owners: 'owners' in d ? d.owners : r.owners };
  }
  function taskHtml(r) {
    var si = sevIx(r.sev), st = state(r), admin = S.me.admin, c = cur(r);
    var h = '<details class="task" id="t-' + esc(r.id) + '" data-id="' + esc(r.id) + '"' + (S.opened[r.id] ? ' open' : '') + '><summary>' +
      '<span class="no"><span class="sev sev-' + si + '" title="' + esc(r.sev) + '"></span>המלצה ' + esc(r.id) + '</span>' +
      '<span class="tt">' + esc(r.topic) + '</span><span class="st"><span class="tag ' + st.c + '">' + esc(st.t) + '</span></span>' +
      (admin || r.owners.length > 1 ? '<span class="ow">' + (r.owners.length ? 'אחריות: ' + esc(ownerNames(r)) : 'טרם שויך אחראי') + '</span>' : '') +
      '</summary><div class="in">';
    h += '<div class="fld"><span class="lb">נושא</span><div class="ro">' + esc(r.topic) + ' <span class="tag sevt-' + si + '">' + SEV_SHORT[si] + '</span> <span class="muted small">פרק ' + esc(r.chapter) + '</span></div></div>';
    h += '<div class="fld"><span class="lb">ההמלצה מתוך הדוח</span><div class="ro">' + esc(r.rec) + '</div></div>';
    h += admin ? '<div class="fld"><label class="lb" for="rs-' + esc(r.id) + '">התייחסות המינהל</label><textarea id="rs-' + esc(r.id) + '" data-f="response">' + esc(c.response) + '</textarea></div>'
      : '<div class="fld"><span class="lb">התייחסות המינהל</span><div class="ro">' + (r.response ? esc(r.response) : '<span class="muted">—</span>') + '</div></div>';
    h += '<div class="fld"><label class="lb" for="pl-' + esc(r.id) + '">תוכנית עבודה</label><textarea id="pl-' + esc(r.id) + '" data-f="plan" placeholder="מה עושים, באילו שלבים ועם מי">' + esc(c.plan) + '</textarea></div>';
    if (admin) {
      var groups = {}, order = [];
      S.people.forEach(function (p) { var g = p.group || ''; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(p); });
      h += '<div class="fld"><span class="lb">אחריות</span><div class="chips">' + order.map(function (g) {
        return (g ? '<span class="grp-lb">' + esc(g) + '</span>' : '') + groups[g].map(function (p) {
          return '<label><input type="checkbox" data-owner="' + esc(p.role) + '"' + (c.owners.indexOf(p.role) > -1 ? ' checked' : '') + '>' + esc(p.name ? p.name + ' · ' + p.role : p.role) + '</label>';
        }).join('');
      }).join('') + '</div><div class="hint">אפשר לסמן יותר מאחראי אחד. כל המסומנים יראו את ההמלצה ויקבלו תזכורת.</div></div>';
    } else if (r.owners.length > 1) {
      h += '<div class="fld"><span class="lb">אחריות</span><div class="ro">' + esc(ownerNames(r)) + '</div></div>';
    }
    h += '<div class="fld"><label class="lb" for="du-' + esc(r.id) + '">לו"ז לביצוע</label><input type="date" id="du-' + esc(r.id) + '" data-f="due" value="' + esc(c.due) + '"><div class="hint">שבוע לפני התאריך תישלח תזכורת במייל' + (admin ? ' לאחראים ולך.' : ' לאחראים ולמנהלת האגף.') + '</div></div>';
    h += '<div class="fld"><label class="donebox"><input type="checkbox" data-f="done"' + (c.done ? ' checked' : '') + '>בוצע' + (r.done ? ' <span class="muted small">(' + heDate(r.done) + ')</span>' : '') + '</label></div>';
    h += '<div class="btns"><button type="button" class="btn" data-save>' + ic('save') + 'שמירה</button>' +
      (r.at ? '<span class="saved-line">נשמר ' + heDate(r.at) + (r.by ? ' · ' + esc(r.by) : '') + '</span>' : '') + '</div>';
    return h + '</div></details>';
  }
  function bindTask(r) {
    var el = document.getElementById('t-' + r.id);
    if (!el) return;
    el.addEventListener('toggle', function () { if (el.open) S.opened[r.id] = 1; else delete S.opened[r.id]; });
    function grab() {
      var d = { plan: $('[data-f=plan]', el).value, due: $('[data-f=due]', el).value, done: $('[data-f=done]', el).checked };
      if (S.me.admin) {
        d.response = $('[data-f=response]', el).value;
        d.owners = $$('[data-owner]', el).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-owner'); });
      }
      return d;
    }
    function track() { S.dirty[r.id] = 1; S.draft[r.id] = grab(); }
    $$('[data-f],[data-owner]', el).forEach(function (i) { i.addEventListener('input', track); i.addEventListener('change', track); });
    $('[data-save]', el).onclick = function () {
      /* שולחים רק שדות ששונו, כדי לא לדרוס מה שמישהו אחר שמר בינתיים באותה המלצה */
      var btn = this, d = grab(), data = { id: r.id }, n = 0;
      if (d.plan !== r.plan) { data.plan = d.plan; n++; }
      if (d.due !== r.due) { data.due = d.due; n++; }
      if (d.done !== !!r.done) { data.done = d.done; n++; }
      if (S.me.admin && d.response !== r.response) { data.response = d.response; n++; }
      if (S.me.admin && d.owners.slice().sort().join('|') !== r.owners.slice().sort().join('|')) { data.owners = d.owners; n++; }
      if (!n) { delete S.dirty[r.id]; delete S.draft[r.id]; toast('אין שינויים לשמירה'); return; }
      btn.disabled = true; btn.lastChild.textContent = 'שומר…';
      api('save', data).then(function (res) {
        btn.disabled = false; btn.lastChild.textContent = 'שמירה';
        if (!res.ok) { toast(ERR[res.error] || ERR.server); return; }
        delete S.dirty[r.id]; delete S.draft[r.id];
        take(res);
        S.open = r.id;
        var y = window.scrollY;
        render();
        window.scrollTo(0, y);
        toast(data.done === true ? 'נשמר. סומן כבוצע' + (S.me.admin ? '' : ' ונשלחה הודעה למנהלת האגף') : 'נשמר');
      });
    };
  }

  boot();
})();
