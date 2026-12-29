/* ===================================================================
   המבט הארצי ומבטי הפיקוח — מערכת רכזי החניכות v2 (3.11.26)
   לתפקידים בלי מפתח בית ספר: system, staff, ped, pro, net. gate.js קורא ל-window.startMabat(me, { logout }).
   כל המספרים מהשרת בלבד: natStats (חודשים ותמונת מצב), natBaseline (נקודת הפתיחה החיצונית, בנפרד),
   schoolAnon ("תלמיד.ה N", בלי שמות), schoolEmps (מעסיקים, ל-system/ped/pro). השרת כבר מסנן לפי ההיקף של התפקיד.
   המבנה והעיצוב מהמוקאפ המאושר (מוקאפ-כיוונים/mock2.js מ-renderNatHome ואילך, b2.html).
   window.Mabat = { register, open, sub } מוגדר לפני startMabat: schools-admin.js רושם את "בתי ספר" ל-system.
   =================================================================== */
(function () {
  'use strict';
  const I = {
    check: '<path d="m5 12 4 4L19 7"/>', back: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    building: '<path d="M4 21V5h10v16M14 10h6v11M8 9h2M8 13h2M8 17h2"/>',
    file: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    download: '<path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    out: '<path d="M10 4H5v16h5"/><path d="M14 8l-4 4 4 4"/><path d="M10 12h10"/>'
  };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n] || I.chart}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = id => document.getElementById(id);
  const chev = '<span class="arr" aria-hidden="true"></span>';
  const LOGO = '<svg class="brand-mark" viewBox="0 0 320 350" aria-hidden="true"><path d="M74 300 V118 C74 72 102 44 148 44 H160" fill="none" stroke="#1D4F5E" stroke-width="76" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 6 H226 A60 60 0 0 1 286 66 V74 C262 78 246 94 238 116 L222 82 H166 Z" fill="#C4862A"/><rect x="206" y="22" width="80" height="312" rx="40" fill="#7F9A8E" stroke="#F6F2E9" stroke-width="9" paint-order="stroke"/></svg>';
  const heb = n => n == null ? '—' : Number(n).toLocaleString('he');
  const dash = v => v == null ? '—' : v;

  /* ================= הממשק לסוכנים אחרים: Mabat.register / open / sub ================= */
  const REG = [];
  let CTX = null, OPEN = null, SUB = null;
  window.Mabat = {
    register(id, o) { if (!id || REG.some(r => r.id === id)) return; REG.push(Object.assign({ id: String(id), roles: [] }, o || {})); if (CTX) CTX.nav(); },
    open(id) { if (OPEN) OPEN(String(id)); },
    sub(spec) { if (SUB) SUB(spec); }
  };

  /* ================= 64 בתי הספר (schools.js) והמגמות עם המפקחים המקצועיים (megamot.js). רק שמות וסיווגים, בלי מספרים ================= */
  const SCHOOLS = window.SCHOOLS || [];
  const BY_NAME = {}; SCHOOLS.forEach(x => { if (!BY_NAME[x.name]) BY_NAME[x.name] = x; });
  const nkey = s => String(s || '').replace(/[^א-ת0-9A-Za-z]/g, '');
  const NO_PS = 'ללא מפקח.ת מקצועי.ת';
  let MEG = {}, MG_NAME = {};
  /* megamot.js נטען כאן אם index.html לא טען אותו (הקובץ ליד national.js) */
  function loadMeg() {
    return new Promise(res => {
      const done = () => { MEG = window.MEGAMOT || {}; const c = {}; Object.values(MEG).forEach(l => l.forEach(([mg, code]) => { if (!code) return; const k = c[code] = c[code] || {}; k[mg] = (k[mg] || 0) + 1; })); MG_NAME = {}; for (const k in c) MG_NAME[k] = Object.entries(c[k]).sort((a, b) => b[1] - a[1])[0][0]; res(); };
      if (window.MEGAMOT) return done();
      const s = document.createElement('script'); s.src = 'megamot.js'; s.onload = done; s.onerror = done; document.head.appendChild(s);
    });
  }
  function psOf(semel, code, name) { const l = MEG[semel] || []; let m = code ? l.find(r => String(r[1]) === String(code)) : null; if (!m) m = l.find(r => nkey(r[0]) === nkey(name)); return m ? m[2] : ''; }

  /* ================= חישובים: אחוז רק על מי שדיווחו, null במקום 0 ================= */
  const sum = (l, k) => l.reduce((a, x) => a + (+x[k] || 0), 0);
  const empPct = x => { const d = x && (x.nRep != null ? x.nRep : x.n); return x && x.w != null && d ? Math.round(x.w / d * 100) : null; };   /* בסיכום (agg): רק מהמדווחים (מאסטרו F-074) */
  const lvl = p => p == null ? 'x' : p > 70 ? 'g' : p >= 40 ? 'o' : 'r';
  const pc = p => p == null ? '<span class="pc x">—</span>' : `<span class="pc ${lvl(p)}">${p}%</span>`;
  const BANDS = [['g', 'מעל 70%'], ['o', '40%–70%'], ['r', 'מתחת ל-40%']];
  const STATE_T = { ext: 'דיווח חיצוני', nofile: 'לא בקובץ', none: 'אין מרחב', pending: 'לא הופעל', silent: 'טרם דיווח', partial: 'בדיווח', done: 'דיווח מלא' };
  const stateTag = x => x.state === 'ext' ? '<em class="tag mid">דיווח חיצוני</em>' : x.state === 'done' ? '<em class="tag ok">דיווח מלא</em>' : x.state === 'partial' ? `<em class="tag part">בדיווח${x.allMg ? ` · ${x.subMg || 0} מתוך ${x.allMg} מגמות` : ''}</em>` : `<em class="tag x">${STATE_T[x.state] || 'טרם דיווח'}</em>`;
  /* סיכום של רשימה: מספרים רק מהמדווחים, והכיסוי לצידם */
  function agg(l) {
    const R = l.filter(x => x.rep), io = R.length > 0 && R.every(x => x.out != null), T = sum(R, 'attT');
    return { cnt: l.length, rep: R.length, n: l.some(x => x.n != null) ? sum(l.filter(x => x.n != null), 'n') : null, nRep: R.length ? sum(R, 'n') : null,
      w: R.length ? sum(R, 'w') : null, out: io ? sum(R, 'out') : null, inn: io ? sum(R, 'inn') : null, none: R.length ? sum(R, 'none') : null, noData: R.some(x => x.noData != null) ? sum(R, 'noData') : null,
      places: R.length && R.some(x => x.places != null) ? sum(R, 'places') : null, att: T ? Math.round(sum(R, 'attP') / T * 100) : null, attT: T, attP: sum(R, 'attP'), attS: R.filter(x => x.attT).length, rule: R.some(x => x.rule), rep1: R.length > 0, ext: l.some(x => x.ext),
      hrs: hrsSum(R), hrsExp: (R.find(x => x.hrsExp != null) || {}).hrsExp ?? null, ...h15Agg(R) };
  }
  /* 150 שעות בשנה: ממוצע השעות למועסק.ת מתוך 150, סימון של הצפי עד עכשיו, וכמה בקצב */
  const HRS_GOAL = 150;
  const hrsSum = l => { const H = l.filter(x => x.hrs).map(x => x.hrs); return H.length ? { n: sum(H, 'n'), sum: Math.round(sum(H, 'sum') * 10) / 10, ok: sum(H, 'ok'), mrep: sum(H, 'mrep'), m15: sum(H, 'm15'), u15: sum(H, 'u15') } : null; };
  /* הגדרת משרד העבודה (מיטל 23.12.26): מועסק.ת = 15 שעות ומעלה בחודש, ובית ספר בלי דיווח שעות = 0%. השרת מסמן rule15, גם בחודש הפתוח */
  const RULE_T = '15 שעות ומעלה', OPEN_T = 'החודש עוד פתוח';
  /* 15 שעות ומעלה בחודש (מיטל 17.12.26): רק בבתי ספר שדיווחו שעות באותו חודש. בלי mrep = "לא דיווח שעות" */
  const hasH15 = x => !!(x && x.hrs && x.hrs.mrep > 0);
  const h15Of = x => x && x.h15n !== undefined ? (x.h15n ? { n: x.h15n, m: x.h15m } : null) : hasH15(x) ? { n: x.n || 0, m: x.hrs.m15 + (x.hrs.u15 || 0) } : null;
  const h15Pct = x => { const h = h15Of(x); return h && h.n ? Math.round(h.m / h.n * 100) : null; };
  const h15Agg = R => { const H = R.filter(hasH15); return { h15n: sum(H, 'n'), h15m: H.reduce((a, x) => a + (x.hrs.m15 || 0) + (x.hrs.u15 || 0), 0), h15s: H.length, h15no: R.length - H.length }; };
  const hrsAvg = x => { const h = x && x.hrs; return h && h.n && h.sum ? h.sum / h.n : null; };
  const hrsGap = x => { const a = hrsAvg(x); return a == null || x.hrsExp == null ? null : x.hrsExp - a; };
  function hrsBar(x) {
    const h = x && x.hrs, a = hrsAvg(x), e = x && x.hrsExp;
    if (a == null) return '<span class="hb-no">טרם דווחו שעות</span>';
    const av = Math.round(a), pct = v => Math.min(100, Math.max(0, v / HRS_GOAL * 100)).toFixed(1);
    return `<span class="hb" data-tip="ממוצע ${a.toFixed(1)} שעות למשובץ.ת${e != null ? ` · הצפי עד עכשיו ${e} מתוך ${HRS_GOAL}` : ''} · ${h.ok} מתוך ${h.n} בקצב"><span class="hb-t"><i class="hb-f" style="width:${pct(a)}%"></i>${e != null ? `<i class="hb-m" style="inset-inline-start:${pct(e)}%"></i>` : ''}</span><small><span>ממוצע ${av} מתוך ${HRS_GOAL}</span> · <span>${h.ok} מתוך ${h.n} בקצב</span></small></span>`;
  }
  const hrsCol = ['שעות חניכות', hrsBar, 'hc'];
  const covTxt = A => A.rule ? `${A.h15s} מתוך ${A.rep} בתי ספר דיווחו שעות` + (A.h15no ? ' · השאר נספרים כ-0%' : '') : A.ext ? `דיווח חיצוני · ${A.rep} מתוך ${A.cnt} בתי ספר בקובץ` : (A.cnt === A.rep ? `דיווחו כל ${A.cnt} בתי הספר` : `דיווחו ${A.rep} מתוך ${A.cnt} בתי ספר` + (A.n != null && A.nRep != null ? ` · ${heb(A.nRep)} מתוך ${heb(A.n)} תלמידים` : '')) + (A.rep ? ` · ${A.attS} סימנו נוכחות` : '');
  const dl = (now, was, u = '') => { if (now == null || was == null) return '<span class="dl">—</span>'; const d = now - was; return `<span class="dl">${d ? (d > 0 ? '▲' : '▼') + ' ' + Math.abs(d) + u : 'ללא שינוי'}</span>`; };
  const ioSeg = (out, inn) => (out ? `<i class="io-o" style="flex:${out} 1 0"></i>` : '') + (inn ? `<i class="io-i" style="flex:${inn} 1 0"></i>` : '');
  const monName = ym => { const p = String(ym || '').split('-'); const N = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר']; return N[+p[1] - 1] || ym; };
  const table = (cols, rows, cls) => `<div class="mg-row mg-head">${cols.map(c => `<span>${c[0]}</span>`).join('')}</div>` + rows.map(r => `<div class="mg-row ${cls ? cls(r) : ''}">${cols.map((c, i) => `<span${i ? ` data-l="${c[0]}"` : ''}${c[2] ? ` class="${c[2]}"` : ''}>${c[1](r)}</span>`).join('')}</div>`).join('') + (rows.length ? '' : '<div class="mg-row"><span class="empty">לא נמצא.</span></div>');
  /* עמודת השעות רחבה יותר: --a עמודות לפניה, --b אחריה */
  const hwAt = cols => cols.findIndex(c => c[2] === 'hc');
  const gridVars = cols => { const h = hwAt(cols); return h > 2 && h < cols.length - 1 ? `--a:${h - 2};--b:${cols.length - h - 1}` : `--c:${Math.max(1, cols.length - 2)}`; };
  const setGrid = (el, cols) => { el.setAttribute('style', gridVars(cols)); el.classList.toggle('hw', /--a/.test(gridVars(cols))); };
  const tbl = (cols, rows, cls) => `<div class="mg-table cards nat9${/--a/.test(gridVars(cols)) ? ' hw' : ''}" style="${gridVars(cols)}">${table(cols, rows, cls)}</div>`;
  const kpiHtml = ([v, l, d, c, act]) => { const t = act ? 'button' : 'div'; return `<${t} class="kpi ${act ? 'kpi-btn' : ''}" ${act ? 'data-zero="1"' : ''}><b class="${c || ''}">${v}</b><span>${l}</span>${d ? `<small class="kd">${d}</small>` : ''}${act ? `<small class="kpi-go">לרשימה ${chev}</small>` : ''}</${t}>`; };

  /* ================= המבט ================= */
  window.startMabat = function (me, hooks) {
    const ROLE = me.role, API_ = window.API;
    const ROLE_LBL = { system: 'מנהל.ת המערכת', staff: 'מטה', ped: 'מפקח.ת פדגוגי.ת', pro: 'מפקח.ת מקצועי.ת', net: 'מנהל.ת רשת', principal: 'מנהל.ת בית הספר', biz: 'עסקים בית-ספריים' };
    const TITLE = { system: 'החניכות בכל הארץ', staff: 'המבט שלך · מטה', ped: 'המבט שלך · מפקח.ת פדגוגי.ת', pro: 'המבט שלך · מפקח.ת מקצועי.ת', net: 'המבט שלך · מנהל.ת רשת' };
    const SEE_EMPS = ['system', 'ped', 'pro', 'principal'].includes(ROLE);
    /* מנהל.ת שמחכה לגישה מלאה (gate.js, 11.11.26): בית הספר שלו.ה בלי שמות, עד שהרכז.ת נכנס.ת והגישה נפתחת לבד */
    const PRIN = ROLE === 'principal';
    const BIZ = ROLE === 'biz';   /* רואה רק את מסך העסקים הבית-ספריים (biz.js), בלי שום קריאה לנתונים הארציים (מיטל 24.12.26) */
    const HOME = BIZ ? 'mb-biz' : ROLE === 'pro' ? 'pikuah' : PRIN ? 'pschool' : 'national';
    document.body.dataset.role = ROLE;
    const root = $('app');
    root.innerHTML = `
  <header class="top">
    <div class="brand">${LOGO}<div><b>חניכות</b><small id="roleLbl">${esc(me.school)} · ${ROLE_LBL[ROLE] || ROLE}</small></div><img class="top-minhal" src="logo-minhal.png" alt="משרד העבודה · מינהל הכשרה מקצועית"></div>
    <nav class="nav" id="nav"></nav>
    <div class="actions"><button class="btn quiet" id="logout">יציאה</button></div>
  </header>
  <main class="page"><div class="content">
    <section class="sec natv" id="national">
      <div class="sec-head row-head"><h2>${TITLE[ROLE] || 'המבט שלך'} <span id="natTag"></span></h2><button class="btn noprint" data-act="print">${ic('print')}הדפסה</button></div>
      <div class="nat-months noprint" id="natMonths"></div>
      <div class="noprint" id="natGap"></div>
      <div class="nh-grid" id="natHome"></div>
      <div id="natBase"></div>
      <h3 class="sub-h">הקטגוריות</h3>
      <div class="nc-grid" id="natCats"></div>
      <details class="insights nc-more" id="natMore"><summary>${ic('layers')}חיתוכים נוספים<small id="natMoreN"></small></summary><div class="nc-grid" id="natCatsMore"></div></details>
      <p class="hint" id="natHomeNo"></p>
    </section>
    <section class="sec natv" id="natcat">
      <div class="sec-head row-head sub-head"><button class="btn quiet noprint" data-act="nat-back">${ic('back')}חזרה</button><h2><span id="natCatT"></span> <span id="natCatTag"></span></h2></div>
      <div class="nx-when noprint" id="natWhen"></div>
      <section class="nx-sum" id="natSum"></section>
      <p class="print-only" id="natPrintMeta"></p>
      <div id="natChart"></div>
      <div class="nx-tools noprint">
        <label class="nx-search">${ic('search')}<input id="natFind" type="search" autocomplete="off" placeholder="חיפוש"></label>
        <button class="nx-tb" id="natFBtn" type="button">${ic('filter')}סינון<span class="nx-n" id="natFN" hidden></span></button>
        <label class="nx-tb nx-sort">${ic('sort')}<span class="nx-sl">מיון:&nbsp;</span><span id="natSortL"></span><select id="natSort" aria-label="מיון"></select></label>
      </div>
      <div class="nx-active noprint" id="natActive"></div>
      <p class="nx-count" id="natCount"></p>
      <div class="nx-list" id="natTable"></div>
      <div id="natUnrep"></div>
      <div class="nx-after noprint"><button class="lnk" data-act="copy-cat">${ic('copy')}העתקת הרשימה</button><button class="lnk" data-act="print">${ic('print')}הדפסה</button></div>
    </section>
    <section class="sec natv" id="pikuah">
      <div class="sec-head row-head"><h2>${TITLE.pro} <span id="pkTag"></span></h2><button class="btn noprint" data-act="print">${ic('print')}הדפסה</button></div>
      <div class="nat-months noprint" id="pkMonths"></div>
      <p class="cov" id="pkCov"></p>
      <div class="kpis" id="pkKpis"></div>
      <div id="pkBase"></div>
      <div id="pkChart"></div>
      <p class="pc-leg"><span class="pc g">מעל 70%</span><span class="pc o">40%–70%</span><span class="pc r">מתחת ל-40%</span><span class="pc x">טרם דיווח</span></p>
      <div class="cmp-row noprint"><div id="pkCmpC"></div></div>
      <div class="mg-table cards" id="pkTable"></div>
      <div id="pkUnrep"></div>
    </section>
    ${PRIN ? `<section class="sec natv" id="pschool">
      <div class="sec-head row-head"><h2>${esc(me.school)}</h2></div>
      ${hooks && hooks.waiting ? `<div class="ps-wait noprint"><p><b>שמות התלמידים ייפתחו לך אוטומטית</b> בכניסה הבאה של רכז.ת החניכות למערכת. בינתיים מוצגים הנתונים של בית הספר, ובמקום שם: "תלמיד.ה 1", "תלמיד.ה 2".</p><button class="btn" data-act="ps-recheck">${ic('check')}בדיקה אם השמות נפתחו</button></div>` : ''}
      <div class="nat-months noprint" id="psMonths"></div>
      <div id="psBody"></div>
    </section>` : ''}
    <section class="sec" id="sub">
      <div class="sec-head row-head sub-head"><button class="btn quiet noprint" data-act="sub-back">${ic('back')}חזרה</button><h2 id="subTitle"></h2></div>
      <div id="subBody"></div>
    </section>
  </div></main>
  <footer class="foot">המרחב הפדגוגי · המנהל להכשרה מקצועית · משרד העבודה<br><a href="https://impactos.co.il/" dir="ltr">impactos</a> נבנה על ידי</footer>
  <nav class="tabbar mb" id="tabbar"></nav>
  <div class="toast" id="toast" hidden></div>
  <div class="nx-scrim noprint" id="nxScrim"></div>
  <aside class="nx-sheet noprint" id="nxSheet" role="dialog" aria-modal="true" aria-labelledby="nxT"><div class="nx-grab"></div><div class="nx-sh"><h2 id="nxT">סינון</h2><button class="nx-x" type="button" data-nx="close" aria-label="סגירה">${ic('x')}</button></div><div class="nx-sb" id="nxBody"></div><div class="nx-sf" id="nxFoot"></div></aside>`;
    let toastT; function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }

    /* ---------- ניווט, מסכי משנה והיסטוריה (כמו ב-app.js: "חזרה" של הטלפון חוזרת מסך אחד) ---------- */
    const content = root.querySelector('.content');
    const mine = () => REG.filter(r => (r.roles || []).includes(ROLE));
    const VIEWS = () => [HOME, 'natcat', 'sub'].concat(mine().map(r => 'mb-' + r.id));
    const cur = () => document.body.dataset.view;
    const SUBS = []; let subParent = HOME; const SCROLL = {};
    function secFor(id) { let el = $('mb-' + id); if (!el) { el = document.createElement('section'); el.className = 'sec'; el.id = 'mb-' + id; content.insertBefore(el, $('sub')); } return el; }
    function renderNav() {
      const items = (BIZ ? [] : [[HOME, 'chart', 'סקירה']]).concat(mine().map(r => ['mb-' + r.id, r.icon || 'building', r.title || r.id]));
      $('nav').innerHTML = items.map(([v, i, l]) => `<a href="#${v}" data-v="${v}">${ic(i)}<span>${esc(l)}</span></a>`).join('');
      $('tabbar').innerHTML = items.map(([v, i, l]) => `<a href="#${v}" data-v="${v}">${ic(i)}<span>${esc(l)}</span></a>`).join('') + `<button type="button" data-act="logout">${ic('out')}<span>יציאה</span></button>`;
      markNav();
    }
    function markNav() {
      const v = cur() === 'sub' ? subParent : cur(), top = v === 'natcat' ? HOME : v;
      document.querySelectorAll('#nav a, #tabbar a').forEach(a => a.classList.toggle('cur', a.dataset.v === top));
    }
    function show(view) { content.querySelectorAll(':scope>.sec').forEach(s => s.classList.toggle('mb-cur', s.id === view)); document.body.dataset.view = view; markNav(); }
    function go(view, o = {}) {
      if (!VIEWS().includes(view) || view === 'sub') view = HOME;
      if (!o.pop) SUBS.length = 0;
      const same = cur() === view;
      if (view.startsWith('mb-')) { const r = REG.find(x => 'mb-' + x.id === view); if (r && typeof r.render === 'function') { const el = secFor(r.id); try { r.render(el, CTX); } catch (e) { el.innerHTML = `<p class="warn">המסך לא נטען (${esc(e.message)})</p>`; } } }
      show(view); window.scrollTo(0, o.scroll || 0);
      try { if (o.pop) { } else if (o.replace || same) history.replaceState({ v: view, d: 0 }, '', '#' + view); else history.pushState({ v: view, d: 0 }, '', '#' + view); } catch (e) {}
    }
    const topSub = () => SUBS[SUBS.length - 1];
    function paintSub() {
      const s = topSub(); if (!s) return; subParent = s.parent || subParent;
      $('subTitle').innerHTML = typeof s.title === 'function' ? s.title() : s.title;
      const old = $('subBody'), body = old.cloneNode(false); old.replaceWith(body); body.innerHTML = s.html();
      if (s.bind) s.bind(body, s);
      markNav();
    }
    function openSub(spec, o = {}) {
      const from = cur();
      if (from !== 'sub') { SCROLL[from] = window.scrollY; spec.parent = spec.parent || from; } else spec.parent = spec.parent || topSub().parent;
      if (o.replace && SUBS.length) { SUBS[SUBS.length - 1] = spec; history.replaceState({ v: 'sub', d: SUBS.length }, '', '#sub'); }
      else { SUBS.push(spec); history.pushState({ v: 'sub', d: SUBS.length }, '', '#sub'); }
      paintSub(); show('sub'); window.scrollTo(0, 0);
      if (typeof spec.load === 'function') spec.load().then(() => { if (topSub() === spec && cur() === 'sub') paintSub(); }, e => { if (topSub() === spec) { spec.err = e && e.message || 'רשת'; if (cur() === 'sub') paintSub(); } });
    }
    function closeSub() { history.back(); }
    window.addEventListener('popstate', e => {
      const st = e.state || { v: HOME, d: 0 };
      if (st.v === 'sub') {
        while (SUBS.length > st.d) SUBS.pop();
        if (SUBS.length && SUBS.length === st.d) { paintSub(); show('sub'); window.scrollTo(0, 0); return; }
        SUBS.length = 0; go(subParent, { pop: true, scroll: SCROLL[subParent] }); return;
      }
      const fromSub = SUBS.length > 0; SUBS.length = 0; go(st.v, { pop: true, scroll: fromSub ? SCROLL[st.v] : 0 });
    });
    const logout = () => hooks && hooks.logout ? hooks.logout() : location.reload();
    $('logout').onclick = logout;
    document.addEventListener('click', e => {
      if (e.target.closest('[data-act="logout"]')) return logout();
      if (e.target.closest('[data-act="print"]')) return window.print();
      if (e.target.closest('[data-act="sub-back"]') || e.target.closest('[data-act="nat-back"]')) return closeSub();
      const a = e.target.closest('a[href^="#"]'); if (!a || !a.dataset.v) return;
      e.preventDefault(); go(a.dataset.v);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && cur() === 'sub') closeSub(); });
    /* הדפסה: פותחים את המקופל (תובנות, תלמידים, מעסיקים) ומדפיסים את המסך הנוכחי */
    addEventListener('beforeprint', () => document.querySelectorAll('.sec details').forEach(d => { d.dataset.wasOpen = d.open ? '1' : ''; d.open = true; }));
    addEventListener('afterprint', () => document.querySelectorAll('.sec details').forEach(d => { if (d.dataset.wasOpen === '') d.open = false; }));
    /* ריחוף מעל פס בגרף: המספרים המלאים */
    const ntip = document.createElement('div'); ntip.className = 'ntip noprint'; ntip.hidden = true; document.body.appendChild(ntip);
    document.addEventListener('mousemove', e => { const t = e.target.closest && e.target.closest('[data-tip]'); ntip.hidden = !t; if (!t) return; ntip.textContent = t.dataset.tip; ntip.style.left = Math.max(8, Math.min(innerWidth - ntip.offsetWidth - 8, e.clientX - ntip.offsetWidth / 2)) + 'px'; ntip.style.top = Math.max(8, e.clientY - ntip.offsetHeight - 12) + 'px'; });

    /* ---------- השרת ---------- */
    async function api(action, body) {
      const r = await API_.call(action, body);
      if (!r || !r.ok) { if (r && r.error === 'badsession') { logout(); throw new Error('badsession'); } throw new Error((r && r.error) || 'רשת'); }
      return r;
    }
    CTX = { me, api: (a, b) => API_.call(a, b), toast, esc, ic, nav: renderNav };
    OPEN = id => go('mb-' + id); SUB = spec => openSub(spec);

    /* ---------- הנתונים: חודשים מהשרת בלבד, שורה לכל בית ספר ---------- */
    const DATA = {};   /* ym → שורות */
    let MONTHS = [], BASE = null, YEARS = 1, EXT = '', NOW = '';   /* NOW: החודש הנוכחי מהשרת — הפעלה ושיבוץ הם מצב של עכשיו, לא של החודש שנבחר */   /* EXT: חודש נקודת הפתיחה (דיווח חיצוני), נבנה בדפדפן מ-natBaseline */
    function rowOf(r) {
      const b = BY_NAME[r.school] || {}, st = r.stats, rule = !!(st && st.rule15), rep = rule || r.state === 'partial' || r.state === 'done';
      const x = { name: r.school, label: r.school, semel: r.semel || b.semel || '', net: b.net || '', d: b.d || '', s: b.s || '', sup: b.sup || '', state: r.state || 'none', rep, rule, locked: r.locked, calcAt: r.calcAt || '',
        n: st && st.n != null ? st.n : null, w: null, out: null, inn: null, none: null, noData: null, places: null, att: null, attP: 0, attT: 0, stage: null, subMg: st ? st.subMg : null, allMg: st ? st.allMg : null, conf: st ? st.conf : null, mgs: [], hrs: null, hrsExp: null };
      if (!rep || !st) return x;
      x.w = (+st.out || 0) + (+st.in || 0); x.out = +st.out || 0; x.inn = +st.in || 0; x.none = (x.n || 0) - x.w; x.noData = st.noData == null ? null : +st.noData; x.places = st.places == null ? null : +st.places;
      x.att = st.attPct == null ? null : +st.attPct; x.attP = st.att ? +st.att.p || 0 : 0; x.attT = st.att ? +st.att.t || 0 : 0; x.stage = st.stage || null; x.why = st.why || null;
      /* שעות: תמונת מצב ישנה בלי hrs → null ("טרם דווחו שעות") */
      const hr = h => h ? { n: +h.n || 0, sum: +h.sum || 0, ok: +h.ok || 0, mrep: +h.mrep || 0, m15: +h.m15 || 0, u15: +h.u15 || 0 } : null;
      x.hrs = hr(st.hrs); x.hrsExp = st.hrsExp == null ? null : +st.hrsExp;
      x.mgs = Object.keys(st.mg || {}).map(k => { const m = st.mg[k], w = (+m.out || 0) + (+m.in || 0), code = m.code ? String(m.code) : ''; return { mg: k, code, key: code || nkey(k), label: code && MG_NAME[code] || k, ps: psOf(x.semel, code, k) || NO_PS, rep: true, rule, n: +m.n || 0, w, out: +m.out || 0, inn: +m.in || 0, none: (+m.n || 0) - w, noData: m.noData == null ? null : +m.noData, places: m.places == null ? null : +m.places, att: m.attPct == null ? null : +m.attPct, attP: m.att ? +m.att.p || 0 : 0, attT: m.att ? +m.att.t || 0 : 0, sub: !!m.sub, sch: x, hrs: hr(m.hrs), hrsExp: x.hrsExp }; });
      return x;
    }
    /* שורות החודש החיצוני: רק מה שיש בקובץ. בלי נוכחות, הגשה, מקומות ושלבים. במגמה אין חלוקה לחוץ ופנים */
    function extRows(L) {
      const by = {}; BASE.rows.forEach(r => { by[r.school] = r.stats; });
      return L.map(r => {
        const st = by[r.name], has = st && st.n != null;
        const x = Object.assign({}, r, { ext: true, state: has ? 'ext' : 'nofile', rep: !!has, locked: false, calcAt: '', n: has ? +st.n || 0 : null, w: null, out: null, inn: null, none: null, noData: null, places: null, att: null, attP: 0, attT: 0, stage: null, why: null, subMg: null, allMg: null, conf: null, mgs: [], hrs: null, hrsExp: null });
        if (!has) return x;
        x.w = baseW(st); x.none = x.n - x.w; if (ROLE !== 'pro') { x.out = +st.out || 0; x.inn = +st.in || 0; }
        x.mgs = baseMg(st).map(([k, m]) => { const me = (MEG[x.semel] || []).find(q => nkey(q[0]) === nkey(k)), code = me && me[1] ? String(me[1]) : '', n = +m.n || 0, w = +m.w || 0; return { mg: k, code, key: code || nkey(k), label: code && MG_NAME[code] || k, ps: me && me[2] || NO_PS, ext: true, rep: true, n, w, out: null, inn: null, none: n - w, noData: null, places: null, att: null, attP: 0, attT: 0, sub: false, sch: x, hrs: null, hrsExp: null }; });
        return x;
      });
    }
    async function loadMonth(ym) { if (DATA[ym]) return DATA[ym]; const r = await api('natStats', ym ? { ym } : {}); const rows = (r.schools || []).map(rowOf); DATA[r.ym || ym] = rows; return { ym: r.ym || ym, months: r.months || [], rows }; }
    const rows = ym => DATA[ym] || [];
    const NOF = () => ({ lv: [], s: [], d: [], net: [], sup: [], io: [], hr: [], mg: '' });
    const F = { mon: '', cmp: '', slice: 'school', q: '', f: NOF(), sort: 'pct' };
    const hrsCols = () => F.mon === EXT ? [] : [hrsCol];   /* בחודש החיצוני אין שעות */
    const mLbl = ym => monName(ym) + (YEARS > 1 ? ' ' + String(ym).slice(0, 4) : '');
    const isRule = m => rows(m).some(x => x.rule), cmpAble = m => m !== F.mon && m !== EXT && isRule(m) === isRule(F.mon);   /* השוואה רק בין חודשים שנספרו באותה שיטה */
    const monTag = () => F.mon === EXT ? `<em class="tag mid">${esc(mLbl(F.mon))} · דיווח חיצוני</em>` : `<em class="tag ok">${esc(mLbl(F.mon))}</em>${isRule(F.mon) ? ` <em class="tag mid">מועסק.ת = ${RULE_T}</em>` : ''}${F.mon === NOW ? ` <em class="tag part">${OPEN_T}</em>` : ''}`;
    const NOREP = () => F.mon === EXT ? 'לא בקובץ' : 'טרם דיווחו';
    const prevMap = () => { const m = {}; if (F.cmp) rows(F.cmp).forEach(x => { m[x.name] = x; }); return m; };
    const withPrev = L => { const pm = prevMap(); return L.map(x => Object.assign({}, x, { prev: F.cmp && pm[x.name] && pm[x.name].rep ? pm[x.name] : null })); };
    const prevMg = (pm, m) => { const p = F.cmp && pm[m.sch.name]; if (!p || !p.rep) return null; return p.mgs.find(q => q.key === m.key) || null; };
    const SECTORS = [...new Set(SCHOOLS.map(x => x.s).filter(Boolean))], DISTRICTS = [...new Set(SCHOOLS.map(x => x.d).filter(Boolean))];

    /* ---------- סינון, חיתוכים, תובנות ---------- */
    /* בתי ספר שאינם בחניכות: לא ברשימות "טרם דיווחו", מסומנים "לא בחניכות" */
    const NOT_IN = ['צור באהר', 'סור באהר', 'כפר עקב', 'אור דניאל'], notIn = x => NOT_IN.includes(x.name);
    /* סוג התעסוקה של בית ספר */
    const IO_T = ['רק חוץ', 'בעיקר חוץ', 'בעיקר עסק בית-ספרי', 'רק עסק בית-ספרי', 'אין מועסקים'];
    const HR_T = { y: 'דיווחו שעות', n: 'לא דיווחו שעות' };
    const ioType = x => !x.rep || x.out == null ? null : !x.w ? 4 : !x.inn ? 0 : !x.out ? 3 : x.out >= x.inn ? 1 : 2;
    /* הסינון לפי בית ספר (בלי הרמזור, שמסנן את השורות אחרי החיתוך) */
    function pass(x, f, q) {
      if (q && !(x.name.includes(q) || x.net.includes(q) || x.d.includes(q) || x.sup.includes(q) || x.s === q)) return false;
      if (f.s.length && !f.s.includes(x.s)) return false;
      if (f.d.length && !f.d.includes(x.d)) return false;
      if (f.net.length && !f.net.includes(x.net)) return false;
      if (f.sup.length && !f.sup.includes(x.sup)) return false;
      if (f.io.length && !f.io.includes(String(ioType(x)))) return false;
      if (f.hr && f.hr.length && !f.hr.includes(hasH15(x) ? 'y' : x.rep ? 'n' : '-')) return false;
      if (f.mg && !x.mgs.some(m => m.label === f.mg)) return false;
      return true;
    }
    function filt(f) { const q = (f && f.q || '').trim(); return rows(F.mon).filter(x => !notIn(x) && pass(x, F.f, q)); }
    const nActive = f => f.lv.length + f.s.length + f.d.length + f.net.length + f.sup.length + f.io.length + (f.hr ? f.hr.length : 0) + (f.mg ? 1 : 0);
    const allMgs = L => L.flatMap(x => x.mgs);
    const KF = { sector: x => x.s || 'אחר', net: x => x.net || 'אחר', sup: x => x.sup || 'ללא מפקח.ת' };
    /* קבוצה: המספרים מהמדווחים, ולצידם כמה דיווחו מתוך כמה */
    function groupRows(L, slice) {
      if (KF[slice]) { const kf = KF[slice]; return Object.entries(L.reduce((o, x) => ((o[kf(x)] = o[kf(x)] || []).push(x), o), {})).map(([k, l]) => { const A = agg(l); return Object.assign({ k, label: k, sc: l.length, rep: A.rep1, items: l }, A); }); }
      const M = allMgs(L), key = slice === 'ps' ? m => m.ps || NO_PS : m => m.key;
      return Object.entries(M.reduce((o, m) => ((o[key(m)] = o[key(m)] || []).push(m), o), {})).map(([k, l]) => { const A = agg(l); return Object.assign({ k, label: slice === 'ps' ? k : l[0].label, sc: new Set(l.map(m => m.sch.name)).size, mgc: l.length, rep: A.rep1, items: l }, A); });
    }
    function insights(L) {
      const R = L.filter(x => x.rep); if (!L.length) return [];
      const out = [], A = agg(L);
      if (A.rep < A.cnt) out.push(A.ext ? `${A.cnt - A.rep} מתוך ${A.cnt} בתי ספר לא מופיעים בקובץ של ${mLbl(F.mon)}. המספרים כאן על ${A.rep} שבקובץ.` : `${A.cnt - A.rep} מתוך ${A.cnt} בתי ספר טרם דיווחו ל${mLbl(F.mon)}. המספרים כאן על ${A.rep} שדיווחו.`);
      if (!R.length) return out;
      out.push(`${heb(A.w)} מתוך ${heb(A.nRep)} תלמידים מועסקים (${empPct(A)}%).`);
      const byS = groupRows(R, 'sector').filter(g => g.nRep >= 30).sort((a, b) => empPct(a) - empPct(b));
      if (byS.length > 1) out.push(`בתעסוקה, המגזר ה${esc(byS[0].label)} הכי נמוך (${empPct(byS[0])}%) והמגזר ה${esc(byS[byS.length - 1].label)} הכי גבוה (${empPct(byS[byS.length - 1])}%).`);
      const zero = R.filter(x => x.n && !x.w), red = R.filter(x => empPct(x) < 40);
      if (zero.length) out.push(`ב-${zero.length} בתי ספר שדיווחו אין עוד אף תלמיד.ה מועסק.ת.`);
      if (red.length) out.push(`${red.length} מתוך ${R.length} בתי ספר שדיווחו מתחת ל-40% תעסוקה.`);
      const green = R.filter(x => empPct(x) > 70).sort((a, b) => empPct(b) - empPct(a));
      if (green.length) out.push(`מעל 70% תעסוקה: ${green.slice(0, 4).map(x => `${esc(x.name)} (${empPct(x)}%)`).join(', ')}${green.length > 4 ? ' ועוד' : ''}.`);
      const byM = groupRows(R, 'mg').filter(g => g.nRep >= 40).sort((a, b) => empPct(a) - empPct(b));
      if (byM.length > 1) out.push(`מבין המגמות הגדולות, ${esc(byM[byM.length - 1].label)} הכי גבוהה בתעסוקה (${empPct(byM[byM.length - 1])}%) ו${esc(byM[0].label)} הכי נמוכה (${empPct(byM[0])}%).`);
      if (A.w && A.inn != null) out.push(`${Math.round(A.inn / A.w * 100)}% מהמועסקים בתעסוקת פנים (${A.inn} תלמידים).`);
      if (A.noData) out.push(`ל-${A.noData} תלמידים אין עדיין מידע על תעסוקה (לא מועסקים ובלי סיבה).`);
      if (A.att != null) { const lowAtt = R.filter(x => x.att != null && x.att < 70).length; if (lowAtt) out.push(`ב-${lowAtt} בתי ספר הנוכחות בתעסוקה מתחת ל-70%.`); }
      if (F.cmp) { const P = agg(withPrev(R).map(x => x.prev).filter(Boolean)); if (P.rep1) out.unshift(`מול ${mLbl(F.cmp)}: מ-${heb(P.w)} ל-${heb(A.w)} מועסקים, מ-${empPct(P)}% ל-${empPct(A)}%.`); }
      return out;
    }
    const UNIT = { school: 'בתי ספר', io: 'בתי ספר', net: 'רשתות', sector: 'מגזרים', sup: 'מפקחים פדגוגיים', ps: 'מפקחים', mg: 'מגמות' };
    const PH = { school: 'בית ספר, רשת או מחוז', io: 'בית ספר, רשת או מחוז', net: 'שם הרשת', sector: 'מגזר', sup: 'שם המפקח.ת', ps: 'שם המפקח.ת', mg: 'שם המגמה' };
    const CATS = [['school', 'building', 'בתי ספר'], ['sector', 'layers', 'מגזרים'], ['net', 'building', 'רשתות'], ['mg', 'chart', 'מגמות'], ['sup', 'user', 'מפקחים פדגוגיים'], ['ps', 'user', 'מפקחים מקצועיים'], ['io', 'layers', 'תעסוקת פנים וחוץ']];
    const CAT_NAME = Object.fromEntries(CATS.map(c => [c[0], c[2]])), MAIN_CATS = ['school', 'mg'];
    const ioCols = [['תעסוקת חוץ', r => dash(r.out)], ['תעסוקת פנים', r => dash(r.inn)]];
    const tailCols = [['נוכחות', r => r.rep ? pc(r.att) : '—'], ['מקומות תעסוקה', r => dash(r.places)]];
    const cmpCols = () => F.cmp ? [['ב' + mLbl(F.cmp), r => r.prev ? pc(empPct(r.prev)) : '—'], ['שינוי', r => r.prev && r.rep ? dl(empPct(r), empPct(r.prev), ' נק׳') : '—']] : [];
    /* מיון: לפי אחוז מהנמוך, "טרם דיווח" בסוף */
    const byPct = (a, b) => (a.rep === b.rep ? 0 : a.rep ? -1 : 1) || (a.rep ? empPct(a) - empPct(b) : String(a.label).localeCompare(String(b.label), 'he'));
    const schName = x => `<button class="name" data-natsch="${esc(x.name)}">${esc(x.name)}<small>${x.rep ? (x.mgs.length ? x.mgs.length + ' מגמות · ' : '') + STATE_T[x.state] : STATE_T[x.state] || 'טרם דיווח'}</small></button>`;

    /* ---------- בורר החודש וההשוואה ---------- */
    const monBar = () => `<div class="nm"><b>חודש</b>${MONTHS.map(m => `<button class="chip ${m === F.mon ? 'on' : ''}" data-mon="${m}" aria-pressed="${m === F.mon}">${esc(mLbl(m))}${m === EXT ? ' · דיווח חיצוני' : ''}</button>`).join('')}</div>`;
    const cmpBar = () => F.mon === EXT || !MONTHS.some(cmpAble) ? '' : `<div class="nm"><b>השוואה ל</b><button class="chip ${F.cmp ? '' : 'on'}" data-cmp="" aria-pressed="${!F.cmp}">בלי</button>${MONTHS.filter(cmpAble).map(m => `<button class="chip ${m === F.cmp ? 'on' : ''}" data-cmp="${m}" aria-pressed="${m === F.cmp}">${esc(mLbl(m))}</button>`).join('')}</div>`;
    function setMon(k) { if (!MONTHS.includes(k)) return; F.mon = k; if (F.cmp && !cmpAble(F.cmp)) F.cmp = ''; if (k === EXT) { F.cmp = ''; F.byCh = false; } renderAll(); }
    function setCmp(k) { F.cmp = MONTHS.includes(k) && cmpAble(k) ? k : ''; if (!F.cmp) F.byCh = false; renderAll(); }
    function renderAll() { if (ROLE === 'pro') renderPikuah(); else if (PRIN) renderPschool(); else { renderNational(); renderNatHome(); } if (cur() === 'sub' && topSub()) paintSub(); }
    /* ---------- מנהל.ת שמחכה: מסך בית הספר של המבט (natSchoolSpec) כמסך הבית ---------- */
    let PS = null, PS_YM = null;
    function renderPschool() {
      $('psMonths').innerHTML = monBar();
      PS = PS || natSchoolSpec(me.school);
      const paint = () => { const old = $('psBody'), body = old.cloneNode(false); old.replaceWith(body); body.innerHTML = PS.html(); if (PS.bind) PS.bind(body, PS); };
      paint();
      if (PS_YM !== F.mon) { PS_YM = F.mon; const ym = F.mon; PS.err = ''; PS.load().then(() => { if (ym === F.mon) paint(); }, e => { PS.err = e && e.message || 'רשת'; if (ym === F.mon) paint(); }); }
    }
    if (PRIN) $('pschool').addEventListener('click', async e => {
      const m = e.target.closest('[data-mon]'); if (m) return setMon(m.dataset.mon);
      const c = e.target.closest('[data-cmp]'); if (c) return setCmp(c.dataset.cmp);
      const r = e.target.closest('[data-act="ps-recheck"]');
      if (r) { r.disabled = true; let ok = false; try { ok = hooks && hooks.recheck ? await hooks.recheck() : false; } catch (x) {} if (!ok) { r.disabled = false; toast('עוד לא נפתח. השמות ייפתחו בכניסה הבאה של הרכז.ת'); } }
    });

    /* ---------- המסך הראשי: המספר הארצי, הגרף לפי חודש, הרמזור, נקודת הפתיחה והקטגוריות ---------- */
    function renderNatHome() {
      const L = rows(F.mon), A = agg(L), P = F.cmp ? agg(rows(F.cmp)) : null, R = L.filter(x => x.rep);
      const months = MONTHS.map(m => ({ m, A: agg(rows(m)) })), maxP = Math.max(10, ...months.map(r => empPct(r.A) || 0));
      const band = k => R.filter(x => lvl(empPct(x)) === k).length, unrep = L.filter(x => !x.rep && !notIn(x)).length;
      $('natTag').innerHTML = `· ${monTag()}`;
      $('natMonths').innerHTML = monBar();
      { const G = gapLists(); $('natGap').innerHTML = G.off.length || G.idle.length ? `<button class="nat-gap" data-act="gap">${ic('building')}<span><b>בתי ספר שלא הופעלו או לא שיבצו</b><small>${G.off.length} לא הופעלו · ${G.idle.length} הופעלו ולא שיבצו אף תלמיד.ה</small></span><small class="kpi-go">לרשימה ${chev}</small></button>` : '';
        const nh = noHrsList(); if (nh.length) $('natGap').innerHTML += `<button class="nat-gap" data-act="nohrs">${ic('cal')}<span><b>לא דיווחו שעות ב${esc(mLbl(F.mon))}</b><small>${nh.length} בתי ספר</small></span><small class="kpi-go">לרשימה ${chev}</small></button>`; }
      $('natHome').innerHTML =`<div class="nh-card nh-hero"><h3>תעסוקה בחניכות</h3><b class="nh-big">${pc(empPct(A))}</b><p>${A.w == null ? 'אף בית ספר טרם דיווח' : `<b>${heb(A.w)}</b> מועסקים מתוך <b>${heb(A.nRep)}</b> לומדים`}</p><p class="nh-cov">${covTxt(A)}</p>${P && P.rep1 ? `<small class="kd">${dl(empPct(A), empPct(P), ' נק׳')} מול ${esc(mLbl(F.cmp))}</small>` : ''}</div>
      <div class="nh-card"><h3>התעסוקה לפי חודש</h3><div class="nh-cols">${months.map(r => { const p = empPct(r.A); return `<button class="nh-col ${p == null ? 'none' : ''} ${r.m === EXT ? 'ext' : ''} ${r.m === F.mon ? 'cur' : ''}" data-mon="${r.m}" data-tip="${esc(mLbl(r.m))}: ${p == null ? 'טרם דיווח' : `${heb(r.A.w)} מתוך ${heb(r.A.nRep)} מועסקים · ${covTxt(r.A)}`}"><b>${p == null ? '—' : p + '%'}</b><i style="height:${p == null ? 2 : Math.max(2, Math.round(p / maxP * 110))}px"></i><span>${esc(mLbl(r.m))}<small>${r.m === EXT ? 'דיווח חיצוני' : r.m === NOW ? OPEN_T : r.A.rule ? RULE_T : `${r.A.rep} מתוך ${r.A.cnt} דיווחו`}</small></span></button>`; }).join('')}</div><div class="nh-cmp noprint">${cmpBar()}</div></div>
      <div class="nh-card nh-tl"><h3>רמזור בתי הספר</h3><div class="tl">${BANDS.map(([k, l]) => `<button class="tl-l ${k}" data-band="${k}"><b>${band(k)}</b><span>${l}</span></button>`).join('')}<button class="tl-l x tl-x" data-band="x"><b>${unrep}</b><span>${NOREP()}</span></button></div></div>`;
      $('natBase').innerHTML = '';   /* כרטיס נקודת הפתיחה הוסר מהמבט (מיטל, 11.11.26). ספטמבר נשאר בבורר החודשים */
      /* בגלוי רק "בתי ספר" ו"מגמות". שאר החיתוכים בשורה מקופלת "חיתוכים נוספים" (15.11.26) */
      const card = ([k, i, t]) => {
        let mini, line;
        if (k === 'io') { mini = A.w ? `<span class="ios">${ioSeg(A.out, A.inn)}</span>` : '<span class="hint">—</span>'; line = A.w == null ? 'טרם דיווח' : `חוץ ${heb(A.out)} · פנים ${heb(A.inn)}`; }
        else if (k === 'school') { mini = `<span class="nc-bands">${BANDS.map(([b]) => band(b) ? `<i class="mgc-f ${b}" style="flex:${band(b)} 1 0"></i>` : '').join('')}${unrep ? `<i class="mgc-f x" style="flex:${unrep} 1 0"></i>` : ''}</span>`; line = `${band('g')} ירוק · ${band('o')} כתום · ${band('r')} אדום · ${unrep} ${NOREP()}`; }
        else {
          const G = groupRows(L, k), top3 = G.slice().sort((a, b) => (b.nRep || 0) - (a.nRep || 0)).slice(0, 3), mx = Math.max(10, ...top3.map(g => empPct(g) || 0)), big = G.filter(g => g.rep && g.nRep >= 30), best = (big.length ? big : G.filter(g => g.rep)).sort((a, b) => empPct(b) - empPct(a))[0];
          mini = top3.map(g => `<span class="nc-m"><span class="nc-ml">${esc(g.label)}</span><span class="nc-mt"><i class="mgc-f ${lvl(empPct(g))}" style="width:${(empPct(g) || 0) / mx * 100}%"></i></span><b>${empPct(g) == null ? '—' : empPct(g) + '%'}</b></span>`).join('') || '<span class="hint">—</span>';
          line = best ? `הכי גבוה: ${esc(best.label)}, ${empPct(best)}%` : 'טרם דיווח';
        }
        const count = k === 'school' || k === 'io' ? L.length + ' בתי ספר' : groupRows(L, k).length + ' ' + (k === 'sup' ? 'מפקחים' : UNIT[k]);
        return `<button class="nc-card" data-cat="${k}"><span class="nc-h">${ic(i)}<b>${t}</b><small>${count}</small>${chev}</span><span class="nc-mini">${mini}</span><span class="nc-line">${line}</span></button>`;
      };
      const more = CATS.filter(c => !MAIN_CATS.includes(c[0]));
      $('natCats').innerHTML = MAIN_CATS.map(k => card(CATS.find(c => c[0] === k))).join('');
      $('natCatsMore').innerHTML = more.map(card).join(''); $('natMoreN').textContent = more.length;
      $('natHomeNo').textContent = L.length ? '' : 'אין בתי ספר בהיקף שלך';
    }
    /* נקודת הפתיחה: דיווח חיצוני, מסומן. בבורר ובגרף כן, בהשוואה לא */
    /* מועסקים בנקודת הפתיחה: במגמות יש רק סך (w), בלי חלוקה לחוץ ופנים. למפקח.ת מקצועי.ת השרת מחזיר רק את המגמות שלו.ה */
    const baseMg = st => Object.entries((st && st.mg) || {}), baseW = st => { const m = baseMg(st); return m.length ? m.reduce((a, [, x]) => a + (+x.w || 0), 0) : (+st.out || 0) + (+st.in || 0); };
    function baseCard() {
      if (!BASE || !BASE.rows.length) return '';
      const l = BASE.rows.filter(r => r.stats && r.stats.n != null), n = sum(l.map(r => r.stats), 'n'), w = l.reduce((a, r) => a + baseW(r.stats), 0), p = n ? Math.round(w / n * 100) : null;
      if (!l.length) return `<div class="nh-card nh-base"><h3>נקודת הפתיחה <em class="tag mid">דיווח חיצוני · ${esc(BASE.mon)}</em></h3><p class="hint">אין בנקודת הפתיחה נתון למגמות שבהיקף שלך.</p></div>`;
      return `<div class="nh-card nh-base"><h3>נקודת הפתיחה <em class="tag mid">דיווח חיצוני · ${esc(BASE.mon)}</em></h3><p><b class="nh-big">${pc(p)}</b> <b>${heb(w)}</b> מועסקים מתוך <b>${heb(n)}</b> לומדים · ${l.length} בתי ספר</p><p class="hint">מקור: ${esc(BASE.source)} · ${esc(BASE.date)}. בבורר ובגרף מסומן "דיווח חיצוני", ולא נכנס להשוואה.</p></div>`;
    }
    /* ---------- מסך קטגוריה: סיכום, גרף, סינון, חיפוש, טבלה, רמזור ---------- */
    let NAT_ITEMS = [];
    const LV_T = { r: 'מתחת ל-40%', o: '40%–70%', g: 'מעל 70%', x: 'טרם דיווחו' }, LV_K = ['r', 'o', 'g', 'x'];
    const bandOf = x => x.rep ? lvl(empPct(x)) : 'x';
    const SORTS = sl => [['pct', 'אחוז תעסוקה · מהנמוך'], ['pctd', 'אחוז תעסוקה · מהגבוה'], ...(sl === 'io' ? [['inn', 'חלק תעסוקת הפנים']] : []), ['chg', 'השינוי מהחודש הקודם'], ['none', 'מספר הלא מועסקים'], ...(F.mon === EXT ? [] : isRule(F.mon) ? [['hrs', 'הפער בשעות']] : [['hrs', 'הפער בשעות'], ['h15', 'תעסוקה לפי שעות (15+)']]), ['n', 'מספר התלמידים'], ['name', 'שם']];
    const nOf = x => x.nRep != null ? x.nRep : x.n;
    const chgOf = x => !x.prev || !x.rep || !x.prev.rep ? null : empPct(x) - empPct(x.prev);
    /* החיתוך: בתי הספר אחרי הסינון, והשורות (בית ספר או קבוצה) */
    function catItems(sl, f, q) {
      const bySch = sl === 'school' || sl === 'io';
      const L = withPrev(rows(F.mon).filter(x => !notIn(x) && pass(x, f, bySch ? q : '')));
      if (bySch) return { L, items: L };
      const pg = F.cmp ? Object.fromEntries(groupRows(withPrev(rows(F.cmp)).filter(x => L.some(y => y.name === x.name)), sl).map(g => [g.k, g])) : {};
      const items = groupRows(L, sl).filter(g => !q || g.label.includes(q)).map(g => Object.assign(g, { prev: pg[g.k] && pg[g.k].rep ? pg[g.k] : null }));
      return { L, items };
    }
    const fTags = f => [...f.s.map(v => ['s', v, 'מגזר ' + v]), ...f.d.map(v => ['d', v, 'מחוז ' + v]), ...f.net.map(v => ['net', v, 'רשת ' + v]), ...f.sup.map(v => ['sup', v, v]), ...f.io.map(v => ['io', v, IO_T[v]]), ...(f.hr || []).map(v => ['hr', v, HR_T[v]]), ...(f.mg ? [['mg', f.mg, 'מגמת ' + f.mg]] : []), ...f.lv.map(v => ['lv', v, LV_T[v]])];
    let SHOWN = [];
    function renderNational() {
      const sl = F.slice, q = F.q.trim(), bySch = sl === 'school' || sl === 'io';
      const { L, items } = catItems(sl, F.f, q), A = agg(L), P = F.cmp ? agg(L.map(x => x.prev).filter(Boolean)) : null;
      NAT_ITEMS = items;
      $('natCatTag').innerHTML = `· ${monTag()}`; $('natCatT').textContent = CAT_NAME[sl];
      /* חודש והשוואה */
      const cmpOk = F.mon !== EXT && MONTHS.some(cmpAble);
      $('natWhen').innerHTML = `<label class="nx-pick"><span>חודש</span><select id="natMonSel">${MONTHS.map(m => `<option value="${m}" ${m === F.mon ? 'selected' : ''}>${esc(mLbl(m))}${m === EXT ? ' · דיווח חיצוני' : ''}</option>`).join('')}</select></label>` +
        (cmpOk ? `<label class="nx-pick"><span>השוואה</span><select id="natCmpSel"><option value="">בלי</option>${MONTHS.filter(cmpAble).map(m => `<option value="${m}" ${m === F.cmp ? 'selected' : ''}>${esc(mLbl(m))}</option>`).join('')}</select></label>` : '');
      /* הסיכום של החיתוך */
      const R = items.filter(x => x.rep), RS = R.slice().sort((a, b) => empPct(b) - empPct(a) || nOf(b) - nOf(a)), hi = RS[0], lo = RS[RS.length - 1];
      const UN = L.filter(x => !x.rep), zero = R.filter(x => nOf(x) && !x.w), mean = R.length ? Math.round(R.reduce((a, x) => a + empPct(x), 0) / R.length) : null;
      const CH = F.cmp ? R.filter(x => chgOf(x) != null) : [], up = CH.filter(x => chgOf(x) > 0).length, dn = CH.filter(x => chgOf(x) < 0).length;
      const cnt = k => items.filter(x => bandOf(x) === k).length, p = empPct(A), pp = P && P.rep1 ? empPct(P) : null;
      const grpT = fTags(Object.assign({}, F.f, { lv: [] })).map(t => t[2]).concat(q ? ['חיפוש: ' + q] : []).join(' · ') || 'כל בתי הספר';
      const att = x => bySch ? `data-natsch="${esc(x.name)}"` : `data-grp="${sl}" data-k="${esc(x.k)}"`;
      const who = x => `<button class="nx-fl" ${att(x)}>${esc(x.label)}</button> ${pc(empPct(x))}`;
      const hav = hrsAvg(A);
      /* תעסוקה לפי שעות: הערה בולטת שזה רק מבתי הספר שדיווחו שעות */
      const h15Box = F.mon === EXT || !A.rep ? '' : A.rule ? `<div class="nx-h15"><div class="nx-h15-t"><b>מועסק.ת = ${RULE_T} בחודש</b> · לפי הגדרת משרד העבודה</div><p class="nx-warn">${heb(A.hrs ? A.hrs.n - A.hrs.m15 : 0)} תלמידים שמשובצים כיום ${F.mon === NOW ? 'עוד ' : ''}לא השלימו 15 שעות ב${esc(mLbl(F.mon))}, ולכן לא נספרים כמועסקים.${A.h15no ? ` <button class="nx-fl" data-hr="n">${A.h15no} בתי ספר לא דיווחו שעות</button> ונספרים כ-0%.` : ''}${A.hrs && A.hrs.u15 ? ` תלמידים שהשלימו 15 שעות והמעסיק כבר לא רשום בתיק: ${heb(A.hrs.u15)}. נספרים כמועסקים, בתעסוקת חוץ.` : ''}${F.mon === NOW ? ' החודש עוד פתוח, והאחוז עולה ככל שמדווחים שעות.' : ''}</p></div>` : `<div class="nx-h15"><div class="nx-h15-t"><b>לפי שעות: ${A.h15n ? Math.round(A.h15m / A.h15n * 100) + '%' : '—'}</b>${A.h15n ? ` · <b>${heb(A.h15m)}</b> מתוך <b>${heb(A.h15n)}</b> לומדים עבדו 15 שעות ומעלה ב${esc(mLbl(F.mon))}` : ''}</div><p class="nx-warn">שימו לב: רק לפי ${A.h15s} בתי הספר שדיווחו שעות ב${esc(mLbl(F.mon))}. מועסק.ת = עבד.ה לפחות 15 שעות בחודש.${A.h15no ? ` <button class="nx-fl" data-hr="n">${A.h15no} בתי ספר לא דיווחו שעות</button>` : ''}${F.mon === NOW ? ' החודש עוד פתוח: אחוז התעסוקה למעלה לפי שיבוץ, וכשהחודש ייסגר הוא יחושב לפי 15 שעות ומעלה.' : ''}</p></div>`;
      const facts = [
        R.length > 1 && ['הכי גבוה', who(hi)],
        R.length > 1 && ['הכי נמוך', who(lo)],
        R.length > 1 && ['ממוצע ' + (bySch ? 'בתי הספר' : UNIT[sl]), mean + '%'],
        [NOREP(), UN.length ? `${UN.length} בתי ספר${UN.length <= 3 ? ` <span class="nx-fs">${UN.map(x => esc(x.name)).join(', ')}</span>` : ''}` : '0'],
        zero.length && ['בלי אף מועסק.ת', `<button class="nx-fl" data-zero="1">${zero.length} ${UNIT[sl]}</button>`],
        A.out != null && R.length && ['תעסוקת חוץ ופנים', `חוץ ${heb(A.out)} · פנים ${heb(A.inn)}`],
        A.none != null && ['לא מועסקים', heb(A.none)],
        F.mon !== EXT && hav != null && ['שעות למשובץ.ת', `${Math.round(hav)}${A.hrsExp != null ? ` <span class="nx-fs">מתוך צפי ${Math.round(A.hrsExp)}</span>` : ''}`],
        CH.length && ['מול ' + mLbl(F.cmp), `<span class="dl nx-up">${up} עלו</span> · <span class="dl nx-dn">${dn} ירדו</span> · ${CH.length - up - dn} ללא שינוי`]
      ].filter(Boolean);
      $('natSum').innerHTML = `<h3 class="nx-gt">${esc(grpT)} <small>${items.length} ${UNIT[sl]}${bySch ? '' : ` · ${L.length} בתי ספר`}</small></h3>
        <div class="nx-big">${p == null ? '—' : p + '%'}${pp != null && p != null ? `<small>${dl(p, pp, ' נק׳')}</small>` : ''}</div>
        <p class="nx-line">${A.w == null ? `${NOREP()}: אין נתונים ל${esc(mLbl(F.mon))}` : `<b>${heb(A.w)}</b> מועסקים מתוך <b>${heb(A.nRep)}</b> לומדים`} · ${covTxt(A)}</p>${h15Box}
        <div class="nx-tl ${F.f.lv.length ? 'has' : ''}">${LV_K.map(k => cnt(k) ? `<button class="${k} ${F.f.lv.includes(k) ? 'on' : ''}" data-lv="${k}" style="flex:${cnt(k)} 1 0" title="${LV_T[k]}" aria-pressed="${F.f.lv.includes(k)}">${cnt(k)}</button>` : '').join('')}</div>
        <div class="nx-key">${LV_K.map(k => `<span><i class="${k}"></i>${k === 'x' ? NOREP() : LV_T[k]}</span>`).join('')}<span class="nx-u">${UNIT[sl]}</span></div>
        <dl class="nx-facts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
      /* הגרף נשאר רק בחוץ ופנים: לפי חודש ולפי רשת */
      $('natChart').innerHTML = sl === 'io' ? ioCharts(L) : '';
      /* כלים */
      $('natFind').placeholder = PH[sl];
      const S = SORTS(sl); if (!S.some(x => x[0] === F.sort) || (F.sort === 'chg' && !F.cmp)) F.sort = sl === 'io' ? 'inn' : 'pct';
      $('natSort').innerHTML = S.map(([k, l]) => `<option value="${k}" ${k === F.sort ? 'selected' : ''} ${k === 'chg' && !F.cmp ? 'disabled' : ''}>${l}${k === 'chg' && !F.cmp ? ' (בחרו השוואה)' : ''}</option>`).join('');
      $('natSortL').textContent = S.find(x => x[0] === F.sort)[1].split(' · ')[0];
      const na = nActive(F.f); $('natFN').hidden = !na; $('natFN').textContent = na;
      const tags = fTags(F.f);
      $('natActive').innerHTML = tags.map(([k, v, l]) => `<button class="nx-tag" data-rm="${k}" data-v="${esc(v)}">${esc(l)}${ic('x')}</button>`).join('') + (tags.length > 1 ? '<button class="nx-clear" data-rm="*">ניקוי הכול</button>' : '');
      /* השורות */
      const gap = x => hrsGap(x);
      const BY = { pct: (a, b) => empPct(a) - empPct(b), pctd: (a, b) => empPct(b) - empPct(a), inn: (a, b) => (b.w ? b.inn / b.w : -1) - (a.w ? a.inn / a.w : -1) || (b.w || 0) - (a.w || 0),
        chg: (a, b) => (chgOf(a) ?? 999) - (chgOf(b) ?? 999), none: (a, b) => (b.none || 0) - (a.none || 0), hrs: (a, b) => (gap(b) ?? -999) - (gap(a) ?? -999), h15: (a, b) => (h15Pct(a) ?? 999) - (h15Pct(b) ?? 999), n: (a, b) => nOf(b) - nOf(a), name: (a, b) => String(a.label).localeCompare(String(b.label), 'he') }[F.sort];
      const lvOk = x => !F.f.lv.length || F.f.lv.includes(bandOf(x));
      const rep = items.filter(x => x.rep && lvOk(x)).sort((a, b) => BY(a, b) || String(a.label).localeCompare(String(b.label), 'he'));
      const un = items.filter(x => !x.rep && lvOk(x));
      SHOWN = rep;
      $('natCount').textContent = `${rep.length} ${UNIT[sl]} · ${mLbl(F.mon)}${F.cmp ? ' מול ' + mLbl(F.cmp) : ''}`;
      const side = x => {
        if (F.sort === 'hrs') { const g = gap(x); return `<span class="nx-aux">${g == null ? 'אין שעות' : g > 0 ? 'חסרות ' + Math.round(g) + ' ש׳' : 'בקצב'}</span>`; }
        if (F.sort === 'h15') { const p = h15Pct(x); return `<span class="nx-aux">${p == null ? 'לא דיווח שעות' : 'לפי שעות ' + p + '%'}</span>`; }
        if (F.sort === 'none') return `<span class="nx-aux">${heb(x.none)} לא מועסקים</span>`;
        if (sl === 'io') return `<span class="nx-aux">חוץ ${heb(x.out)} · פנים ${heb(x.inn)}</span>`;
        if (F.cmp) return chgOf(x) == null ? '<span class="nx-aux">—</span>' : dl(empPct(x), empPct(x.prev), '');
        return '';
      };
      const meta = x => bySch ? `${esc(x.s)} · ${esc(x.d)}${x.net ? ' · ' + esc(x.net) : ''} · ${heb(x.n)} תלמידים` : `${x.sc === 1 ? 'בית ספר אחד' : x.sc + ' בתי ספר'}${x.mgc ? ` · ${x.mgc} מגמות` : ''}${x.rep < x.cnt && KF[sl] ? ` · דיווחו ${x.rep}` : ''} · ${heb(x.nRep)} לומדים`;
      /* פס 150 השעות (15.11.26) נשאר בכל שורה של בית ספר ומגמה */
      const hrsRow = x => F.mon === EXT || !(bySch || sl === 'mg') ? '' : `<span class="nx-hrs">${hrsBar(x)}</span>`;
      const h15Line = x => { if (F.mon === EXT || !x.rep) return ''; if (x.rule) return `<small class="nx-h15l">${hasH15(x) || x.h15s ? `<b>${heb(x.w)}</b> השלימו 15 שעות · ${heb(x.hrs ? x.hrs.n - x.hrs.m15 : 0)} משובצים כיום שלא השלימו${!bySch && x.h15no ? ` · ${x.h15no} בלי דיווח שעות` : ''}` : 'לא דיווחו שעות, נספר כ-0%'}</small>`; const p = h15Pct(x), h = h15Of(x); return `<small class="nx-h15l">${p == null ? (bySch ? 'לא דיווח שעות ב' + esc(mLbl(F.mon)) : 'אין דיווח שעות') : `לפי שעות (15+): <b>${p}%</b> · ${heb(h.m)} מתוך ${heb(h.n)}${!bySch && x.h15no ? ` · ${x.h15no} בלי דיווח שעות` : ''}`}</small>`; };
      const mgLine = x => { if (!bySch || !F.f.mg) return ''; const m = x.mgs.find(y => y.label === F.f.mg); return m ? `<small class="nx-mgl">מגמת ${esc(m.label)}: ${m.w} מתוך ${m.n} מועסקים</small>` : ''; };
      const track = x => { const pc_ = empPct(x), l = lvl(pc_), pv = x.prev && x.prev.rep ? empPct(x.prev) : null;
        const fill = sl === 'io' && x.w ? `<i class="io-o" style="width:${x.out / x.n * 100}%"></i><i class="io-i" style="width:${x.inn / x.n * 100}%"></i>` : `<i class="${l}" style="width:${pc_ ? Math.max(pc_, 1) : 0}%"></i>`;
        return `<span class="nx-bar"><span class="nx-track">${fill}${F.cmp && pv != null ? `<u style="inset-inline-start:${Math.min(100, pv)}%" title="${esc(mLbl(F.cmp))}"></u>` : ''}</span><b class="nx-pct ${l}">${pc_}%</b></span>`; };
      $('natTable').innerHTML = rep.length ? rep.map(x => `<button class="nx-row" ${att(x)}><span class="nx-nm"><b>${esc(x.label)}</b><small>${meta(x)}</small>${mgLine(x)}${hrsRow(x)}${h15Line(x)}</span>${track(x)}<span class="nx-side">${side(x)}${chev}</span></button>`).join('')
        : `<div class="nx-empty">${items.length ? 'אין שורות שמתאימות לסינון.' : `אין ${UNIT[sl]} שמתאימים לסינון.`}</div>`;
      /* טרם דיווחו + לא בחניכות, מקופלים */
      const nh = bySch && F.mon !== EXT ? items.filter(x => x.rep && !hasH15(x)) : [];
      const ni = bySch && !F.f.lv.length ? rows(F.mon).filter(x => notIn(x) && pass(x, F.f, q)) : [];
      $('natUnrep').innerHTML = (un.length ? `<details class="nx-un" ${F.f.lv.includes('x') ? 'open' : ''}><summary>${NOREP()} ב${esc(mLbl(F.mon))} <small>${un.length} ${UNIT[sl]}</small></summary>${un.map(x => `<button class="nx-ur" ${att(x)}><b>${esc(x.label)}</b><span>${bySch ? STATE_T[x.state] || 'טרם דיווח' : `${x.sc} בתי ספר`}</span></button>`).join('')}<div class="nx-after noprint"><button class="lnk" data-act="copy-unrep">${ic('copy')}העתקת הרשימה</button></div></details>` : '') +
        (nh.length ? `<details class="nx-un" ${F.f.hr.includes('n') ? 'open' : ''}><summary>לא דיווחו שעות ב${esc(mLbl(F.mon))} <small>${nh.length} בתי ספר</small></summary>${nh.map(x => `<button class="nx-ur" ${att(x)}><b>${esc(x.label)}</b><span>${heb(x.n)} תלמידים</span></button>`).join('')}<div class="nx-after noprint"><button class="lnk" data-act="copy-nohrs">${ic('copy')}העתקת הרשימה</button></div></details>` : '') +
        (ni.length ? `<details class="nx-un"><summary>לא בחניכות <small>${ni.length} בתי ספר</small></summary>${ni.map(x => `<div class="nx-ur"><b>${esc(x.name)}</b><span>לא בחניכות</span></div>`).join('')}</details>` : '');
      $('natPrintMeta').textContent = [mLbl(F.mon), F.cmp && 'מול ' + mLbl(F.cmp), CAT_NAME[sl], grpT, ...F.f.lv.map(v => LV_T[v]), rep.length + ' ' + UNIT[sl], covTxt(A)].filter(Boolean).join(' · ');
    }
    /* ---------- חלונית הסינון ---------- */
    let DRAFT = null;
    function nxBody() {
      const f = DRAFT, sl = F.slice, q = F.q.trim(), base = rows(F.mon).filter(x => !notIn(x));
      const nSch = (k, v) => base.filter(x => pass(x, Object.assign({}, f, { [k]: [v] }), (sl === 'school' || sl === 'io') ? q : '')).length;
      const { items } = catItems(sl, f, q), nb = k => items.filter(x => bandOf(x) === k).length;
      const vals = k => [...new Set(base.map(x => x[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he'));
      const grp = (t, k, opts, lab, num) => opts.length < 2 && k !== 'lv' && k !== 'io' ? '' : `<div class="nx-g"><h3>${t}${f[k].length ? `<small>${f[k].length} נבחרו</small>` : ''}</h3><div class="nx-opts">${opts.map(v => `<button type="button" class="nx-o ${f[k].includes(v) ? 'on' : ''}" data-k="${k}" data-v="${esc(v)}">${k === 'lv' ? `<i class="nx-dot ${v}"></i>` : ''}${esc(lab ? lab(v) : v)} <em>${num(v)}</em></button>`).join('')}</div></div>`;
      const MG = [...new Set(base.flatMap(x => x.mgs.map(m => m.label)))].sort((a, b) => a.localeCompare(b, 'he'));
      const shown = items.filter(x => !f.lv.length || f.lv.includes(bandOf(x))).length;
      $('nxBody').innerHTML = grp('מצב · אחוז תעסוקה (' + UNIT[sl] + ')', 'lv', LV_K, v => v === 'x' ? NOREP() : LV_T[v], nb) +
        grp('מגזר', 's', vals('s'), null, v => nSch('s', v)) + grp('מחוז', 'd', vals('d'), null, v => nSch('d', v)) + grp('רשת', 'net', vals('net'), null, v => nSch('net', v)) +
        grp('מפקח.ת פדגוגי.ת', 'sup', vals('sup'), null, v => nSch('sup', v)) +
        (MG.length ? `<div class="nx-g"><h3>מגמה</h3><select class="nx-sel" id="nxMg"><option value="">כל המגמות</option>${MG.map(m => `<option ${m === f.mg ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div>` : '') +
        (F.mon === EXT ? '' : grp('סוג התעסוקה', 'io', ['0', '1', '2', '3', '4'], v => IO_T[v], v => nSch('io', v)) + grp('דיווח שעות ב' + mLbl(F.mon), 'hr', ['y', 'n'], v => HR_T[v], v => nSch('hr', v)));
      $('nxFoot').innerHTML = `<button type="button" class="nx-reset" data-nx="reset">ניקוי</button><button type="button" class="nx-go" data-nx="apply">הצגת ${shown} ${UNIT[sl]}</button>`;
    }
    function nxOpen() { DRAFT = JSON.parse(JSON.stringify(F.f)); nxBody(); document.body.classList.add('nx-open'); setTimeout(() => { const b = $('nxSheet').querySelector('[data-nx="close"]'); if (b) b.focus(); }, 60); }
    function nxClose() { document.body.classList.remove('nx-open'); }
    /* ---------- הגרפים ---------- */
    function mgChart(rowsIn) {
      const L = rowsIn.filter(g => g.rep).sort((a, b) => b.nRep - a.nRep); if (!L.length) return '';
      const max = L[0].nRep;
      return `<div class="mgc" role="img" aria-label="לומדים ומועסקים לפי מגמה"><div class="mgc-leg"><span><i class="mgc-w"></i>לומדים</span><span><i class="pc-dot g"></i><i class="pc-dot o"></i><i class="pc-dot r"></i>מועסקים, בצבע הרמזור</span>${F.cmp ? `<span><i class="mgc-ck"></i>${esc(mLbl(F.cmp))}</span>` : ''}</div>${L.map(g => `<button class="mgc-r" data-grp="mg" data-k="${esc(g.k)}" data-tip="${esc(g.label)}: ${g.w} מתוך ${g.nRep} מועסקים (${empPct(g)}%)${g.prev ? ` · ב${esc(mLbl(F.cmp))} ${empPct(g.prev)}%` : ''} · ${g.sc} בתי ספר"><span class="mgc-l">${esc(g.label)}</span><span class="mgc-t"><i class="mgc-b" style="width:${Math.max(2, g.nRep / max * 100)}%"><i class="mgc-f ${lvl(empPct(g))}" style="width:${g.w ? Math.max(3, empPct(g)) : 0}%"></i>${g.prev ? `<i class="mgc-c" style="inset-inline-start:${empPct(g.prev)}%"></i>` : ''}</i></span><span class="mgc-v">${g.w} מתוך ${g.nRep} · <b>${empPct(g)}%</b></span></button>`).join('')}</div>`;
    }
    function rateChart(rowsIn, o) {
      const L = rowsIn.filter(g => g.rep).sort((a, b) => empPct(b) - empPct(a) || (b.nRep || b.n) - (a.nRep || a.n)); if (!L.length) return '';
      const max = Math.max(10, Math.ceil(Math.max(...L.flatMap(g => [empPct(g), g.prev ? empPct(g.prev) : 0])) / 10) * 10), c = F.cmp && mLbl(F.cmp);
      return `<div class="mgc nc" role="img" aria-label="${esc(o.title)}"><h3 class="mgc-h">${esc(o.title)}</h3><div class="mgc-leg"><span><i class="pc-dot g"></i><i class="pc-dot o"></i><i class="pc-dot r"></i>${esc(mLbl(F.mon))}, בצבע הרמזור</span>${c ? `<span><i class="nb-p nb-key"></i>${esc(c)}</span>` : ''}</div>${L.map(g => { const n = g.nRep != null ? g.nRep : g.n; return `<button class="mgc-r" ${o.attr(g)} data-tip="${esc(g.label)}: ${g.w} מתוך ${n} מועסקים (${empPct(g)}%)${g.prev ? ` · ב${esc(c)} ${g.prev.w} מתוך ${g.prev.nRep != null ? g.prev.nRep : g.prev.n} (${empPct(g.prev)}%)` : ''}"><span class="mgc-l">${esc(g.label)}${g.sc ? ` <small>${g.sc === 1 ? 'בית ספר אחד' : g.sc + ' בתי ספר'}</small>` : ''}</span><span class="nc-t"><i class="nb mgc-f ${lvl(empPct(g))}" style="width:${empPct(g) / max * 100}%"></i>${g.prev ? `<i class="nb-p" style="width:${empPct(g.prev) / max * 100}%"></i>` : ''}</span><span class="mgc-v"><b>${empPct(g)}%</b>${g.prev ? ` · ב${esc(c)} ${empPct(g.prev)}%` : ''} · ${g.w} מתוך ${n}</span></button>`; }).join('')}</div>`;
    }
    function schDist(items) {
      const B = [['בלי מועסקים', 'r', p => p === 0], ['1%–19%', 'r', p => p > 0 && p < 20], ['20%–39%', 'r', p => p >= 20 && p < 40], ['40%–70%', 'o', p => p >= 40 && p <= 70], ['מעל 70%', 'g', p => p > 70], [NOREP(), 'x', p => p == null]], c = F.cmp && mLbl(F.cmp);
      const cnt = (l, f) => l.filter(x => f(x.rep && x.n ? empPct(x) : x.rep ? null : null)).length, pl = c ? items.map(x => x.prev).filter(Boolean) : [], max = Math.max(1, ...B.flatMap(b => [cnt(items, b[2]), cnt(pl, b[2])]));
      return `<div class="mgc nc" role="img" aria-label="כמה בתי ספר בכל טווח תעסוקה"><h3 class="mgc-h">כמה בתי ספר בכל טווח תעסוקה</h3>${c ? `<div class="mgc-leg"><span><i class="nb-p nb-key"></i>${esc(c)}</span></div>` : ''}${B.map(([l, k, f]) => { const v = cnt(items, f), p = c ? cnt(pl, f) : null, go = (l === 'בלי מועסקים' && v) ? 'data-zero="1"' : (k === 'x' && v) ? 'data-band="x"' : '', T = go ? 'button' : 'div'; return `<${T} class="mgc-r ${go ? '' : 'still'}" ${go} data-tip="${l}: ${v} בתי ספר${c ? ` · ב${esc(c)} ${p}` : ''}"><span class="mgc-l">${l}</span><span class="nc-t"><i class="nb mgc-f ${k}" style="width:${v / max * 100}%"></i>${c ? `<i class="nb-p" style="width:${p / max * 100}%"></i>` : ''}</span><span class="mgc-v"><b>${v}</b> בתי ספר${c ? ` · ב${esc(c)} ${p}` : ''}</span></${T}>`; }).join('')}</div>`;
    }
    const ioVal = r => `חוץ <b>${dash(r.out)}</b> · פנים <b>${dash(r.inn)}</b> · סה״כ <b>${dash(r.w)}</b>`;
    const ioTip = (l, r) => r.w == null ? `${l}: טרם דיווח` : `${l}: ${r.w} מועסקים · ${r.out} בתעסוקת חוץ, ${r.inn} בתעסוקת פנים${r.w ? ` (${Math.round(r.inn / r.w * 100)}% בפנים)` : ''}`;
    function ioCharts(L) {
      const leg = `<div class="mgc-leg"><span><i class="io-key io-o"></i>תעסוקת חוץ · אצל מעסיק מחוץ לבית הספר</span><span><i class="io-key io-i"></i>תעסוקת פנים · עסק בית-ספרי</span></div>`, c = F.cmp && mLbl(F.cmp);
      const months = MONTHS.map(m => Object.assign({ m }, agg(rows(m).filter(x => L.some(y => y.name === x.name))))), maxM = Math.max(1, ...months.map(r => r.w || 0));
      const nets = groupRows(L, 'net').sort((a, b) => (b.w || 0) - (a.w || 0) || (b.n || 0) - (a.n || 0)), pn = c ? Object.fromEntries(groupRows(rows(F.cmp).filter(x => L.some(y => y.name === x.name)), 'net').map(g => [g.k, g])) : {}, maxN = Math.max(1, ...nets.flatMap(g => [g.w || 0, pn[g.k] ? pn[g.k].w || 0 : 0]));
      const bar = (r, max) => `<span class="ios" style="width:${r.w ? Math.max(1.5, r.w / max * 100) : 0}%">${ioSeg(r.out, r.inn)}</span>`;
      return `<div class="mgc nc" role="img" aria-label="תעסוקת חוץ ותעסוקת פנים לפי חודש"><h3 class="mgc-h">תעסוקת חוץ ותעסוקת פנים לפי חודש</h3>${leg}${months.map(r => `<button class="mgc-r ${r.m === F.mon ? 'cur' : ''}" data-mon="${r.m}" data-tip="${esc(ioTip(mLbl(r.m), r))}"><span class="mgc-l">${esc(mLbl(r.m))} <small>${r.m === EXT ? 'דיווח חיצוני' : r.m === NOW ? OPEN_T : r.rule ? RULE_T : `${r.rep} מתוך ${r.cnt} דיווחו`}</small></span><span class="nc-t">${bar(r, maxM)}</span><span class="mgc-v">${ioVal(r)}</span></button>`).join('')}</div>
      <div class="mgc nc" role="img" aria-label="תעסוקת חוץ ותעסוקת פנים לפי רשת"><h3 class="mgc-h">לפי רשת · ${esc(mLbl(F.mon))}</h3>${c ? `<div class="mgc-leg"><span><i class="nb-p nb-key"></i>סך המועסקים ב${esc(c)}</span></div>` : ''}${nets.map(g => { const p = pn[g.k]; return `<button class="mgc-r" data-grp="net" data-k="${esc(g.k)}" data-tip="${esc(ioTip(g.label, g))}${p && p.w != null ? ` · ב${esc(c)} ${p.w} מועסקים` : ''}"><span class="mgc-l">${esc(g.label)} <small>${g.sc === 1 ? 'בית ספר אחד' : g.sc + ' בתי ספר'}${g.rep < g.cnt ? ` · דיווחו ${g.rep}` : ''}</small></span><span class="nc-t">${bar(g, maxN)}${p && p.w != null ? `<i class="nb-p" style="width:${p.w / maxN * 100}%"></i>` : ''}</span><span class="mgc-v">${ioVal(g)}</span></button>`; }).join('')}</div>
      <h3 class="sub-h">לפי בית ספר</h3>`;
    }
    /* הרמזור: כמה שורות בכל צבע. "טרם דיווח" אפור, לא צבע. לחיצה פותחת את הרשימה ומסננת את הטבלה */
    function renderLights(items, sl) {
      const bandOf = x => x.rep ? lvl(empPct(x)) : 'x', by = k => items.filter(x => bandOf(x) === k).sort((a, b) => (empPct(b) || 0) - (empPct(a) || 0)), on = F.band;
      const att = x => KF[sl] || sl === 'mg' || sl === 'ps' ? `data-grp="${sl}" data-k="${esc(x.k)}"` : `data-natsch="${esc(x.name)}"`;
      const ALL = BANDS.concat([['x', NOREP()]]);
      $('natLights').innerHTML = `<h3>רמזור התעסוקה <small>${items.length} ${UNIT[sl]}</small></h3><div class="tl">${ALL.map(([k, l]) => `<button class="tl-l ${k} ${k === 'x' ? 'tl-x' : ''} ${on === k ? 'on' : ''} ${on && on !== k ? 'dim' : ''}" data-band="${k}" aria-pressed="${on === k}"><b>${by(k).length}</b><span>${l}</span></button>`).join('')}</div>` +
        (on ? `<div class="tl-list"><div class="tl-h"><b>${UNIT[sl]} · ${ALL.find(b => b[0] === on)[1]}</b><button class="lnk" data-band="">ניקוי</button></div><ul>${by(on).map(x => `<li><button class="tl-s" ${att(x)}><span>${esc(x.label)}</span>${pc(empPct(x))}</button></li>`).join('') || '<li class="hint">אין</li>'}</ul>${on === 'x' && by(on).length ? `<button class="lnk" data-act="copy-unrep">${ic('file')}העתקת הרשימה</button>` : ''}</div>` : `<p class="hint tl-tip">לחיצה על צבע מציגה את הרשימה</p>`);
    }
    function openCat(sl, band) { F.slice = sl; F.q = ''; F.f = NOF(); if (band) F.f.lv = [band]; F.sort = sl === 'io' ? 'inn' : 'pct'; $('natFind').value = ''; renderNational(); go('natcat'); }
    function openGroup(sl, k) {
      if (sl === 'ps') return k === NO_PS ? toast('מגמות שלא נמצאו בטבלת הפיקוח המקצועי') : openSub(natPsSpec(k));
      if (sl === 'mg') return openSub(natMgSpec(k));
      openSub(natGroupSpec(sl, k));
    }
    const copyList = (l, what) => (navigator.clipboard ? navigator.clipboard.writeText(l.join('\n')) : Promise.reject()).then(() => toast(what || 'הרשימה הועתקה'), () => toast('ההעתקה לא הצליחה'));
    $('natChart').onclick = e => { const m = e.target.closest('[data-mon]'); if (m) return setMon(m.dataset.mon); const g = e.target.closest('[data-grp]'); if (g) openGroup(g.dataset.grp, g.dataset.k); };
    $('natHome').onclick = $('natCats').onclick = $('natCatsMore').onclick = e => {
      const d = e.target.closest('[data-cmp]'); if (d) return setCmp(d.dataset.cmp);
      const m = e.target.closest('[data-mon]'); if (m) return setMon(m.dataset.mon);
      const b = e.target.closest('[data-band]'); if (b) return openCat('school', b.dataset.band);
      const c = e.target.closest('[data-cat]'); if (c) openCat(c.dataset.cat);
    };
    $('natMonths').onclick = e => { const b = e.target.closest('[data-mon]'); if (b) setMon(b.dataset.mon); };
    $('natWhen').onchange = e => { if (e.target.id === 'natMonSel') setMon(e.target.value); else if (e.target.id === 'natCmpSel') setCmp(e.target.value); };
    $('natFind').oninput = e => { F.q = e.target.value; renderNational(); };
    $('natSort').onchange = e => { F.sort = e.target.value; renderNational(); };
    $('natFBtn').onclick = nxOpen;
    const openItem = e => { if (e.target.closest('[data-zero]')) { openSub(natZeroSpec(F.slice)); return true; } const s = e.target.closest('[data-natsch]'); if (s) { openSub(natSchoolSpec(s.dataset.natsch)); return true; } const g = e.target.closest('[data-grp]'); if (g) { openGroup(g.dataset.grp, g.dataset.k); return true; } return false; };
    $('natSum').onclick = e => { const hb = e.target.closest('[data-hr]'); if (hb) { F.f.hr = [hb.dataset.hr]; return renderNational(); } if (openItem(e)) return; const b = e.target.closest('[data-lv]'); if (!b) return; const a = F.f.lv, v = b.dataset.lv, i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); renderNational(); };
    $('natActive').onclick = e => { const t = e.target.closest('[data-rm]'); if (!t) return; const k = t.dataset.rm; if (k === '*') F.f = NOF(); else if (k === 'mg') F.f.mg = ''; else F.f[k] = F.f[k].filter(v => v !== t.dataset.v); renderNational(); };
    $('natUnrep').onclick = e => { if (e.target.closest('[data-act="copy-unrep"]')) return copyList(NAT_ITEMS.filter(x => !x.rep).map(x => x.label)); if (e.target.closest('[data-act="copy-nohrs"]')) return copyList(NAT_ITEMS.filter(x => x.rep && !hasH15(x)).map(x => x.label)); openItem(e); };
    $('natcat').addEventListener('click', e => { if (e.target.closest('[data-act="copy-cat"]')) copyList(SHOWN.map(x => `${x.label}\t${empPct(x)}%`)); });
    $('nxScrim').onclick = nxClose;
    $('nxSheet').addEventListener('click', e => {
      const a = e.target.closest('[data-nx]'); if (a) { const k = a.dataset.nx; if (k === 'close') return nxClose(); if (k === 'reset') { DRAFT = NOF(); return nxBody(); } if (k === 'apply') { F.f = DRAFT; nxClose(); return renderNational(); } }
      const o = e.target.closest('.nx-o'); if (!o) return; const l = DRAFT[o.dataset.k], v = o.dataset.v, i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1);
      const sc = $('nxBody').scrollTop; nxBody(); $('nxBody').scrollTop = sc;
    });
    $('nxSheet').addEventListener('change', e => { if (e.target.id === 'nxMg') { DRAFT.mg = e.target.value; const sc = $('nxBody').scrollTop; nxBody(); $('nxBody').scrollTop = sc; } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('nx-open')) { e.stopImmediatePropagation(); nxClose(); } }, true);
    $('natTable').onclick = e => { const s = e.target.closest('[data-natsch]'); if (s) return openSub(natSchoolSpec(s.dataset.natsch)); const g = e.target.closest('[data-grp]'); if (g) openGroup(g.dataset.grp, g.dataset.k); };

    /* ---------- מסכי משנה: "בלי אף מועסק.ת", קבוצה, מגמה, מפקח.ת מקצועי.ת ---------- */
    function natZeroSpec(sl) {
      const bySch = sl === 'school' || sl === 'io', rowsZ = NAT_ITEMS.filter(x => x.rep && x.n && !x.w).sort((a, b) => b.n - a.n);
      const cols = bySch ? [['בית ספר', x => `<button class="name" data-natsch="${esc(x.name)}">${esc(x.name)}</button>`], ['רשת', x => esc(x.net)], ['מגזר · מחוז', x => `${esc(x.s)} · ${esc(x.d)}`], ['מפקח.ת פדגוגי.ת', x => esc(x.sup)], ['תלמידים', x => x.n]] : [[CAT_NAME[sl], g => `<button class="name" data-grp="${sl}" data-k="${esc(g.k)}">${esc(g.label)}</button>`], ['בתי ספר', g => g.sc], ['תלמידים', g => dash(g.nRep)]];
      return { title: `${UNIT[sl]} בלי אף מועסק.ת`, html: () => `<div class="nat-sch-head"><p class="nat-sch-mon">${rowsZ.length} · ${monTag()} · מתוך מי שדיווחו</p><div class="emp-b noprint"><button class="btn" data-act="copy-zero">${ic('file')}העתקת הרשימה</button><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div>${tbl(cols, rowsZ)}`,
        bind: el => { el.onclick = e => { if (e.target.closest('[data-act="copy-zero"]')) return copyList(rowsZ.map(x => x.label)); const s = e.target.closest('[data-natsch]'); if (s) return openSub(natSchoolSpec(s.dataset.natsch)); const g = e.target.closest('[data-grp]'); if (g) openGroup(g.dataset.grp, g.dataset.k); }; } };
    }
    /* "לא הופעלו" = הרשימה מחכה מוצפנת (pending) או שאין לבית הספר רשימה (none).
       "לא שיבצו" = הופעל, ואין אף תלמיד.ה משובץ.ת אצל מעסיק (w ריק או 0). תמיד לפי החודש הנוכחי */
    function gapLists() {
      const L = rows(NOW).slice().sort((a, b) => a.name.localeCompare(b.name, 'he'));
      return { off: L.filter(x => x.state === 'pending' || x.state === 'none'), idle: L.filter(x => x.state !== 'pending' && x.state !== 'none' && !((x.rule && x.hrs ? x.hrs.n : x.w) > 0)) };
    }
    function natGapSpec() {
      const G = gapLists(), sch = x => `<button class="name" data-natsch="${esc(x.name)}">${esc(x.name)}</button>`;
      const cols = extra => [['בית ספר', sch], ['רשת', x => esc(x.net || '—')], ['מפקח.ת פדגוגי.ת', x => esc(x.sup || '—')], extra];
      const part = (id, title, l, extra, none) => l.length ? `<details class="insights gap-part"><summary>${title} <small>${l.length} בתי ספר</small></summary><div class="emp-b noprint"><button class="btn" data-act="copy-gap" data-g="${id}">${ic('file')}העתקת הרשימה</button></div>${tbl(cols(extra), l)}</details>` : `<h3 class="sub-h">${title} <small>0</small></h3><p class="hint">${none}</p>`;
      return { title: 'בתי ספר שלא הופעלו או לא שיבצו',
        html: () => `<div class="nat-sch-head"><p class="nat-sch-mon">נכון ל${esc(mLbl(NOW))}</p><div class="emp-b noprint"><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div>` +
          part('off', 'לא הופעלו', G.off, ['מצב', x => x.state === 'none' ? 'אין רשימת תלמידים' : 'הרשימה מחכה להפעלה'], 'כל בתי הספר הופעלו') +
          part('idle', 'הופעלו ולא שיבצו אף תלמיד.ה', G.idle, ['תלמידים', x => dash(x.n)], 'בכל בית ספר שהופעל יש לפחות תלמיד.ה משובץ.ת אחד.ת'),
        bind: el => { el.onclick = e => { const c = e.target.closest('[data-act="copy-gap"]'); if (c) return copyList(G[c.dataset.g].map(x => x.name)); const s = e.target.closest('[data-natsch]'); if (s) openSub(natSchoolSpec(s.dataset.natsch)); }; } };
    }
    /* מי לא דיווח שעות בחודש שנבחר (מיטל 29.12.26): כל בתי הספר שבחניכות בלי אף שעה מדווחת, גם מי שהגיש או לא הופעל. לפי מפקח.ת */
    const noHrsList = () => !isRule(F.mon) ? [] : rows(F.mon).filter(x => !notIn(x) && !hasH15(x)).sort((a, b) => (a.sup || 'ת').localeCompare(b.sup || 'ת', 'he') || a.name.localeCompare(b.name, 'he'));
    /* שמות המנהלים (מיטל 29.12.26): מפעולת contacts, שפתוחה בשרת רק למטה ולמנהלת המערכת. לשאר התפקידים אין עמודה */
    let MGRS = null, MGRS_P = null; const SEE_MGRS = ['system', 'staff'].includes(ROLE);
    const mgrOf = x => MGRS && MGRS[x.name] || '';
    const loadMgrs = () => MGRS_P = MGRS_P || api('contacts').then(r => { MGRS = {}; (r.schools || []).forEach(c => { MGRS[c.school] = (c.principal || []).map(p => p.name).filter(Boolean).join(', '); }); }).catch(e => { MGRS_P = null; throw e; });
    function natNoHrsSpec() {
      let mErr = false;
      const why = x => x.state === 'pending' || x.state === 'none' ? 'לא הופעל' : x.state === 'done' ? 'הוגש בלי שעות' : x.hrs && x.hrs.n ? 'יש משובצים, בלי שעות' : 'אין משובצים';
      const cols = [['בית ספר', x => `<button class="name" data-natsch="${esc(x.name)}">${esc(x.name)}</button>`], ...(SEE_MGRS ? [['מנהל.ת', x => MGRS ? esc(mgrOf(x) || 'לא רשום') : mErr ? 'לא נטען' : '…']] : []), ['מפקח.ת פדגוגי.ת', x => esc(x.sup || '—')], ['רשת', x => esc(x.net || '—')], ['תלמידים', x => dash(x.n)], ['משובצים כיום', x => dash(x.hrs ? x.hrs.n : null)], ['מצב', why]];
      return { title: 'בתי ספר שלא דיווחו שעות',
        html: () => { const l = noHrsList(); return `<div class="nat-sch-head"><p class="nat-sch-mon">${l.length} בתי ספר · ${monTag()}</p><div class="emp-b noprint"><button class="btn" data-act="copy-nh">${ic('file')}העתקת הרשימה</button><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div>${tbl(cols, l)}`; },
        bind: (el, spec) => { if (SEE_MGRS && !MGRS && !mErr) { const re = () => { if (cur() === 'sub' && topSub() === spec) paintSub(); }; loadMgrs().then(re, () => { mErr = true; re(); }); }
          el.onclick = e => { if (e.target.closest('[data-act="copy-nh"]')) return copyList(['לא דיווחו שעות ב' + mLbl(F.mon) + ':'].concat(noHrsList().map(x => x.name + (mgrOf(x) ? ' · מנהל.ת: ' + mgrOf(x) : '') + (x.sup ? ' · מפקח.ת: ' + x.sup : '')))); const s = e.target.closest('[data-natsch]'); if (s) openSub(natSchoolSpec(s.dataset.natsch)); }; } };
    }
    $('natGap').onclick = e => { if (e.target.closest('[data-act="gap"]')) openSub(natGapSpec()); else if (e.target.closest('[data-act="nohrs"]')) openSub(natNoHrsSpec()); };
    function grpKpis(l, sc) {
      const A = agg(l), pl = l.map(x => x.prev).filter(Boolean), P = pl.length && F.cmp ? agg(pl) : null, d = (a, b) => P && P.rep1 ? dl(a, b) : '';
      return [[sc, 'בתי ספר'], [dash(A.nRep), 'תלמידים בחניכות', d(A.nRep, P && P.nRep)], [dash(A.w), 'מועסקים', d(A.w, P && P.w)], [pc(empPct(A)), 'תעסוקה', P && P.rep1 ? dl(empPct(A), empPct(P), ' נק׳') : ''], ...(A.out != null ? [[A.out, 'תעסוקת חוץ', d(A.out, P && P.out)], [A.inn, 'תעסוקת פנים', d(A.inn, P && P.inn)]] : []), [dash(A.none), 'לא מועסקים', d(A.none, P && P.none)], ...(A.cnt > A.rep ? [[A.cnt - A.rep, NOREP(), '', 'x']] : [])];
    }
    const schCols = () => [['בית ספר', schName], ['מגזר · מחוז', x => `${esc(x.s)} · ${esc(x.d)}`], ['תלמידים', x => dash(x.n)], ['מועסקים', x => dash(x.w)], ['תעסוקה', x => pc(empPct(x))], ...cmpCols(), ...hrsCols(), ...ioCols, ['לא מועסקים', x => dash(x.none)]];
    function natGroupSpec(sl, k) {
      const kf = KF[sl], L = withPrev(rows(F.mon).filter(x => kf(x) === k)).map(x => Object.assign(x, { k: x.name, sc: 0 })).sort(byPct), A = agg(L);
      return { title: ({ sector: 'מגזר ', net: 'רשת ' }[sl] || '') + esc(k), html: () => `<div class="nat-sch-head"><p class="nat-sch-mon">${monTag()} · ${covTxt(A)}</p><div class="emp-b noprint"><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div><div class="kpis nat-k">${grpKpis(L, L.length).map(kpiHtml).join('')}</div>${L.filter(x => x.rep).length > 1 ? rateChart(L, { title: 'אחוז התעסוקה לפי בית ספר', attr: g => `data-natsch="${esc(g.name)}"` }) : ''}${tbl(schCols(), L, r => r.rep ? '' : 'unrep')}`,
        bind: el => { el.onclick = e => { const b = e.target.closest('[data-natsch]'); if (b) openSub(natSchoolSpec(b.dataset.natsch)); }; } };
    }
    const mgRowsCols = () => [['בית ספר', m => `<button class="name" data-natsch="${esc(m.sch.name)}">${esc(m.sch.name)}</button>`], ['מגמה', m => esc(m.mg)], ['מפקח.ת מקצועי.ת', m => esc(m.ps || '—')], ['תלמידים', m => m.n], ['מועסקים', m => m.w], ['תעסוקה', m => pc(empPct(m))], ...cmpCols(), ...hrsCols(), ...ioCols, ['לא מועסקים', m => m.none], ...tailCols];
    function mgItems(pred) { const pm = prevMap(); return allMgs(filt(Object.assign({}, F, { q: '' }))).filter(pred).map(m => Object.assign({}, m, { prev: prevMg(pm, m), label: m.sch.name, k: m.sch.name, sc: 0 })).sort((a, b) => empPct(a) - empPct(b)); }
    function natMgSpec(key) {
      const M = mgItems(m => m.key === key), L = rows(F.mon), unrep = L.filter(x => !x.rep && (MEG[x.semel] || []).some(r => (r[1] ? String(r[1]) : nkey(r[0])) === key));
      return { title: 'מגמת ' + esc(M[0] ? M[0].label : MG_NAME[key] || key), html: () => `<div class="nat-sch-head"><p class="nat-sch-mon">${monTag()}${unrep.length ? ` · ${unrep.length} בתי ספר עם המגמה ${F.mon === EXT ? 'לא בקובץ' : 'טרם דיווחו'}` : ''}</p><div class="emp-b noprint"><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div><div class="kpis nat-k">${grpKpis(M, new Set(M.map(m => m.sch.name)).size).map(kpiHtml).join('')}</div>${M.length > 1 ? rateChart(M, { title: 'אחוז התעסוקה לפי בית ספר', attr: g => `data-natsch="${esc(g.k)}"` }) : ''}${tbl(mgRowsCols(), M)}${unrep.length ? `<p class="hint">${NOREP()}: ${unrep.map(x => esc(x.name)).join(' · ')}</p>` : ''}`,
        bind: el => { el.onclick = e => { const b = e.target.closest('[data-natsch]'); if (b) openSub(natSchoolSpec(b.dataset.natsch)); }; } };
    }
    function natPsSpec(ps) {
      const M = mgItems(m => (m.ps || NO_PS) === ps);
      return { title: 'המגמות של ' + esc(ps), html: () => `<div class="nat-sch-head"><p class="nat-sch-mon">${monTag()}</p><div class="emp-b noprint"><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div><div class="kpis nat-k">${grpKpis(M, new Set(M.map(m => m.sch.name)).size).concat([[M.length, 'מגמות']]).map(kpiHtml).join('')}</div>${M.length > 1 ? rateChart(M.map(m => Object.assign({}, m, { label: m.sch.name + ' · ' + m.mg })), { title: 'אחוז התעסוקה לפי בית ספר ומגמה', attr: g => `data-natsch="${esc(g.k)}"` }) : ''}${tbl(mgRowsCols(), M)}`,
        bind: el => { el.onclick = e => { const b = e.target.closest('[data-natsch]'); if (b) openSub(natSchoolSpec(b.dataset.natsch)); }; } };
    }

    /* ---------- בית ספר במבט: מגמות, "תלמיד.ה N" (schoolAnon) ומעסיקים (schoolEmps). בלי שמות תלמידים ---------- */
    const STAGES = ['טרם משובץ.ת', 'שיבוץ', 'שימור', 'חניכות משמעותית', 'אופק תעסוקתי'];
    const placeOf = emp => !emp ? '' : String(emp)[0] === 'I' ? 'in' : 'out';
    function natSchoolSpec(name) {
      const S = {};   /* נטען אחרי הפתיחה */
      const spec = { title: esc(name), load: async () => {
        if (F.mon === EXT) return;
        const ym = F.mon, a = await api('schoolAnon', { school: name, ym }); S.stu = a.stu || []; S.ym = ym;
        if (SEE_EMPS) { try { const e = await api('schoolEmps', { school: name }); S.emps = e.emps || []; } catch (e) { S.emps = null; S.empErr = e.message; } }
      }, html: () => {
        const x = rows(F.mon).find(r => r.name === name); if (!x) return '<p class="hint">בית הספר לא בהיקף שלך</p>';
        if (x.state === 'none') S.stu = S.stu || [];
        const pm = prevMap(), P = F.cmp && pm[name] && pm[name].rep ? pm[name] : null, M = x.mgs.map(m => Object.assign({}, m, { prev: P ? P.mgs.find(q => q.key === m.key) || null : null })).sort((a, b) => empPct(a) - empPct(b));
        const cols = [['מגמה', m => `<b>${esc(m.mg)}</b>`], ['מפקח.ת מקצועי.ת', m => esc(m.ps === NO_PS ? '—' : m.ps)], ['תלמידים', m => m.n], ['מועסקים', m => m.w], ['תעסוקה', m => pc(empPct(m))], ...cmpCols(), ...(x.ext ? [] : [hrsCol, ...ioCols]), ['לא מועסקים', m => m.none], ...(x.ext ? [] : [...tailCols, ['הגשה', m => m.sub ? '<em class="tag ok">הוגש</em>' : '<em class="tag no">טרם</em>']])];
        const base = BASE && BASE.rows.find(r => r.school === name), bs = !x.ext && base && base.stats && base.stats.n != null ? base.stats : null, bw = bs ? baseW(bs) : null, bm = bs ? baseMg(bs).sort((a, b) => b[1].n - a[1].n) : [];
        const kp = x.rep ? [[heb(x.n), 'תלמידים בחניכות', P && dl(x.n, P.n)], [heb(x.w), 'מועסקים', P && dl(x.w, P.w)], [pc(empPct(x)), 'תעסוקה', P && dl(empPct(x), empPct(P), ' נק׳')], [heb(x.out), 'תעסוקת חוץ', P && dl(x.out, P.out)], [heb(x.inn), 'תעסוקת פנים', P && dl(x.inn, P.inn)], [heb(x.none), 'לא מועסקים', P && dl(x.none, P.none)], [dash(x.noData), 'בלי מידע על תעסוקה'], [pc(x.att), 'נוכחות בתעסוקה'], [dash(x.places), 'מקומות תעסוקה']] : [[heb(x.n), 'תלמידים בחניכות'], ['—', 'מועסקים'], [pc(null), 'תעסוקה']];
        return `<div class="nat-sch-head"><p class="hint">${esc(x.s)} · ${esc(x.net)} · ${esc(x.d)} · מפקח.ת פדגוגי.ת: ${esc(x.sup || '—')}</p><div class="emp-b noprint"><button class="btn" data-act="print">${ic('print')}הדפסה</button></div></div>
        <p class="nat-sch-mon">${monTag()} ${x.ext ? '' : stateTag(x)}${P ? ` <span class="hint">מול ${esc(mLbl(F.cmp))}</span>` : ''}${x.calcAt ? ` <span class="hint">חושב ${esc(x.calcAt)}</span>` : ''}</p>
        <h2 class="print-only">${esc(name)} · תעסוקה בחניכות · ${esc(mLbl(F.mon))}</h2>
        ${x.rep ? '' : `<p class="hint">${x.state === 'nofile' ? `בית הספר לא מופיע בקובץ של ${esc(mLbl(F.mon))}.` : x.state === 'pending' ? 'בית הספר עוד לא הופעל: הרשימה מחכה מוצפנת.' : x.state === 'none' ? 'לבית הספר אין עדיין מרחב במערכת.' : 'בית הספר טרם דיווח החודש (אין סימון נוכחות, הגשה או אישור). נתוני התעסוקה לא מוצגים.'}</p>`}
        <div class="kpis">${(x.ext ? kp.slice(0, 6) : kp).map(([v, l, d]) => `<div class="kpi"><b>${v}</b><span>${l}</span>${d ? `<small class="kd">${d}</small>` : ''}</div>`).join('')}</div>
        ${bs ? `<p class="hint"><em class="tag mid">דיווח חיצוני · ${esc(BASE.mon)}</em> ${heb(bw)} מתוך ${heb(bs.n)} מועסקים (${bs.n ? Math.round(bw / bs.n * 100) : '—'}%) · נקודת הפתיחה</p>` : ''}
        ${bm.length ? `<details class="grp base-mg"><summary>${esc(BASE.mon)} לפי מגמה <small>${bm.length} מגמות · דיווח חיצוני</small></summary>${tbl([['מגמה', r => esc(r[0])], ['לומדים', r => r[1].n], ['מועסקים', r => r[1].w], ['תעסוקה', r => r[1].n ? Math.round(r[1].w / r[1].n * 100) + '%' : '—']], bm)}</details>` : ''}
        ${x.rep ? `<h3 class="sub-h">לפי מגמה</h3>${tbl(cols, M)}` : ''}
        ${stuSection(x)}${empSection(x)}`;
      }, bind: el => { el.onclick = e => { const b = e.target.closest('[data-pk]'); if (b && ROLE !== 'pro') openSub(natPsSpec(b.dataset.pk)); }; } };
      function stuSection(x) {
        if (x.ext) return '';
        if (spec.err) return `<p class="warn">התלמידים לא נטענו (${esc(spec.err)})</p>`;
        if (!S.stu) return '<p class="mb-load">טוען את התלמידים…</p>';
        const L = S.stu, live = L.filter(s => s.status !== 'עזב'), attOf = s => { let p = 0, t = 0; Object.values(s.a || {}).forEach(v => { if (!v || v === 'n' || v === 'x') return; t++; if (v === 'p' || v === 's') p++; }); return t ? `${p} מתוך ${t}` : '—'; };
        const cols = [['תלמיד.ה', s => `<b>תלמיד.ה ${s.n}</b>${s.status && s.status !== 'לומד' ? ` <em class="tag ${s.status === 'עזב' ? 'x' : 'susp'}">${esc(s.status)}</em>` : ''}`], ['מגמה', s => esc(s.mg || '—')], ['קבוצה', s => esc(s.cls || '—')],
          /* שיבוץ נוסף (22.12.26): שיבוץ בחוץ באחד מהשניים → "תעסוקת חוץ", כמו בספירה */
          ...(x.rep ? [['שיבוץ', s => placeOf(s.emp) === 'out' || placeOf(s.emp2) === 'out' ? 'משובץ.ת בחוץ' : placeOf(s.emp) === 'in' ? 'משובץ.ת בבית הספר' : s.why ? `<span class="hint">לא משובץ.ת · ${esc(s.why)}</span>` : '<span class="hint">אין מידע</span>'], ['שלב', s => esc(STAGES[+s.stage] || '—')], ['נוכחות ' + mLbl(S.ym), s => attOf(s)]] : [])];
        return `<details class="grp stu-l"><summary>תלמידים <small>${live.length}${L.length - live.length ? ` · ${L.length - live.length} עזבו` : ''} · בלי שמות</small></summary>${tbl(cols, L)}</details>`;
      }
      function empSection(x) {
        if (!SEE_EMPS || x.ext || x.state === 'none' || x.state === 'pending') return '';
        if (S.emps === null) return `<p class="warn">המעסיקים לא נטענו (${esc(S.empErr || '')})</p>`;
        if (!S.emps) return '';
        const E = S.emps, cnt = id => (S.stu || []).filter(s => s.status !== 'עזב' && (s.emp === id || (s.emp && s.emp2 === id))).length;
        const mgsOf = e => Array.isArray(e.mg) ? e.mg : e.mg ? [e.mg] : [], names = [...new Set(E.flatMap(mgsOf).concat(x.mgs.map(m => m.mg)))];
        const contact = e => [e.mentor && `מנטור.ית: <b>${esc(e.mentor)}</b>`, e.manager && `מנהל.ת: <b>${esc(e.manager)}</b>`, e.phone && `<span dir="ltr">${esc(e.phone)}</span>`, e.mail && `<span dir="ltr">${esc(e.mail)}</span>`].filter(Boolean).join('<br>') || '—';
        const cols = [['מעסיק', r => `<b>${esc(r.name || r.id)}</b>${r.addr ? `<small class="hint">${esc(r.addr)}</small>` : ''}`], ['סוג', r => placeOf(r.id) === 'in' || r.kind === 'עסק בית-ספרי' ? '<em class="tag">תעסוקת פנים</em>' : 'תעסוקת חוץ'], ['פרטי קשר', r => `<span class="emp-contact">${contact(r)}</span>`], ['תלמידים', r => cnt(r.id)]];   /* 12.11.26: עמודת המסננת הוסרה בינתיים (מיטל) */
        const noMg = E.filter(e => !mgsOf(e).length);
        return `<h3 class="sub-h">מעסיקים לפי מגמה <small class="hint">${E.length} מעסיקים · כולל פרטי קשר</small></h3>` + (E.length ? names.map(mg => { const l = E.filter(e => mgsOf(e).includes(mg)).sort((a, b) => cnt(b.id) - cnt(a.id)); if (!l.length) return ''; return `<details class="grp"><summary>${esc(mg)}<small>${l.length} מעסיקים · ${l.reduce((a, r) => a + cnt(r.id), 0)} תלמידים</small></summary>${tbl(cols, l)}</details>`; }).join('') + (noMg.length ? `<details class="grp"><summary>ללא מגמה<small>${noMg.length} מעסיקים</small></summary>${tbl(cols, noMg)}</details>` : '') : '<p class="hint">הרכז.ת עוד לא הזין.ה מעסיקים.</p>');
      }
      return spec;
    }

    /* ---------- מבט המפקח.ת המקצועי.ת: המגמות שלו.ה בכל בתי הספר, על ההיקף שהשרת מחזיר. בלי בחירה חופשית של מפקח.ת ---------- */
    function renderPikuah() {
      const L = rows(F.mon), M = mgItems(() => true), A = agg(M), AS = agg(L), unrep = L.filter(x => !x.rep);
      $('pkTag').innerHTML = `· ${monTag()}`; $('pkMonths').innerHTML = monBar(); $('pkCmpC').innerHTML = cmpBar();
      $('pkCov').innerHTML = covTxt(AS) + (!AS.rule && AS.rep < AS.cnt ? ' · האחוזים רק על מי שדיווחו' : '');
      const pl = M.map(m => m.prev).filter(Boolean), P = pl.length && F.cmp ? agg(pl) : null, d = (a, b) => P && P.rep1 ? dl(a, b) : '';
      $('pkKpis').innerHTML = [AS.rule ? [`${AS.h15s} מתוך ${AS.rep}`, 'בתי ספר דיווחו שעות'] : [AS.rep + (AS.cnt > AS.rep ? ` מתוך ${AS.cnt}` : ''), 'בתי ספר דיווחו'], [M.length, 'מגמות'], [dash(A.nRep), 'תלמידים בחניכות', d(A.nRep, P && P.nRep)], [dash(A.w), 'מועסקים', d(A.w, P && P.w)], [pc(empPct(A)), 'תעסוקה', P && P.rep1 ? dl(empPct(A), empPct(P), ' נק׳') : ''], [dash(A.places), 'מקומות תעסוקה'], [A.out == null ? '—' : `${A.out} · ${A.inn}`, 'תעסוקת חוץ · פנים'], [pc(A.att), 'נוכחות בתעסוקה']].map(kpiHtml).join('');
      $('pkBase').innerHTML = '';
      $('pkChart').innerHTML = M.filter(m => m.rep).length > 1 ? rateChart(M.map(m => Object.assign({}, m, { label: m.sch.name + ' · ' + m.mg })), { title: 'אחוז התעסוקה לפי בית ספר ומגמה', attr: g => `data-natsch="${esc(g.k)}"` }) : '';
      const cols = [['בית ספר', m => `<button class="name" data-natsch="${esc(m.sch.name)}">${esc(m.sch.name)}</button>`], ['מגמה', m => esc(m.mg)], ['תלמידים', m => m.n], ['מועסקים', m => m.w], ['תעסוקה', m => pc(empPct(m))], ...cmpCols(), ...hrsCols(), ...ioCols, ['לא מועסקים', m => m.none], ...tailCols];
      const el = $('pkTable'); setGrid(el, cols); el.innerHTML = table(cols, M);
      $('pkUnrep').innerHTML = unrep.length ? `<details class="grp"><summary>${NOREP()} <small>${unrep.length} בתי ספר</small></summary><div class="mg-table cards nat9" style="--c:1">${table([['בית ספר', schName], ['מצב', x => stateTag(x)], ['תלמידים', x => dash(x.n)]], unrep, () => 'unrep')}</div><button class="lnk noprint" data-act="copy-unrep">${ic('file')}העתקת הרשימה</button></details>` : '';
    }
    $('pikuah').onclick = e => {
      if (e.target.closest('[data-act="copy-unrep"]')) return copyList(rows(F.mon).filter(x => !x.rep).map(x => x.name));
      const m = e.target.closest('[data-mon]'); if (m) return setMon(m.dataset.mon);
      const c = e.target.closest('[data-cmp]'); if (c) return setCmp(c.dataset.cmp);
      const s = e.target.closest('[data-natsch]'); if (s) openSub(natSchoolSpec(s.dataset.natsch));
    };

    /* ---------- התחלה: החודשים מהשרת, ואז כל חודש ונקודת הפתיחה ---------- */
    renderNav();
    content.querySelectorAll(':scope>.sec').forEach(s => s.classList.remove('mb-cur'));
    if (BIZ) { try { history.scrollRestoration = 'manual'; } catch (e) {} go(HOME, { replace: true }); return; }
    $(HOME).classList.add('mb-cur'); document.body.dataset.view = HOME;
    const LOADBOX = HOME === 'pikuah' ? 'pkKpis' : PRIN ? 'psBody' : 'natHome';
    $(LOADBOX).innerHTML = '<p class="mb-load">טוען את הנתונים מהשרת…</p>';
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    (async () => {
      try {
        await loadMeg();
        const first = await loadMonth('');
        MONTHS = [...new Set((first.months || []).concat([first.ym]).filter(m => /^\d{4}-\d{2}$/.test(m)))].sort();
        YEARS = new Set(MONTHS.map(m => m.slice(0, 4))).size;
        F.mon = MONTHS.includes(first.ym) ? first.ym : MONTHS[MONTHS.length - 1]; NOW = F.mon;
        await Promise.all(MONTHS.filter(m => !DATA[m]).map(m => loadMonth(m)));
        try { const b = await api('natBaseline'); const rowsB = b.rows || []; BASE = rowsB.length ? { rows: rowsB, source: rowsB[0].source || 'קובץ חיצוני', date: rowsB[0].date || '', mon: monName((rowsB[0].date || '').slice(0, 7)) } : null; } catch (e) { BASE = null; }
        { const ym = BASE ? String(BASE.date).slice(0, 7) : ''; if (/^\d{4}-\d{2}$/.test(ym) && !MONTHS.includes(ym)) { EXT = ym; DATA[ym] = extRows(rows(F.mon)); MONTHS = MONTHS.concat(ym).sort(); YEARS = new Set(MONTHS.map(m => m.slice(0, 4))).size; } }
        renderAll();
        if (cur() === HOME) go(HOME, { replace: true });   /* מי שכבר עבר.ה למסך אחר בזמן הטעינה נשאר.ת בו (25.12.26) */
      } catch (e) {
        if (String(e.message) === 'badsession') return;
        $(LOADBOX).innerHTML = `<p class="warn">הנתונים לא נטענו (${esc(e.message)}). כדאי לרענן את הדף.</p>`;
      }
    })();
  };
})();
