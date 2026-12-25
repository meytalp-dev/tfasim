/* נוצר אוטומטית מ-noar/app.js (רויטל/noar-gas/build/plan-dash.cjs). לא לערוך ידנית. */
window.NoarDash = (function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function fmtDate(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); return m ? m[3] + '.' + m[2] + '.' + m[1].slice(2) : esc(d); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function fmtN(v) { return isNum(v) ? v.toLocaleString('he-IL') : ''; }
  function fmtPct(v) { return isNum(v) ? Math.round(v * 100) + '%' : ''; }
  function empty() { return '<span class="empty-v">טרם מולא</span>'; }
  function val(v) { return v === '' || v == null ? empty() : esc(v); }
  var HY = { 5780: 'תש"פ', 5781: 'תשפ"א', 5782: 'תשפ"ב', 5783: 'תשפ"ג', 5784: 'תשפ"ד', 5785: 'תשפ"ה', 5786: 'תשפ"ו', 5787: 'תשפ"ז', 5788: 'תשפ"ח', 5789: 'תשפ"ט', 5790: 'תש"צ' };
  function hy(y) { return HY[Number(y)] || esc(y); }
  var PAVG = {"AVG":{"nat":[[0.703,55],[0.677,61]],"net:סכנין":[[0.758,14],[0.777,15]],"sec:ערבי":[[0.734,20],[0.718,24]],"net:עמל":[[0.732,10],[0.673,10]],"net:אורט":[[0.757,7],[0.745,7]],"net:עתיד":[[0.654,12],[0.604,16]],"sec:יהודי":[[0.723,26],[0.695,27]],"sec:חרדי":[[0.495,9],[0.466,10]],"net:דרור":[[0.614,5],[0.638,6]]},"GAVG":{"nat":[-0.068,61],"net:סכנין":[-0.065,15],"sec:ערבי":[-0.125,24],"net:עמל":[-0.175,10],"net:אורט":[-0.056,7],"net:עתיד":[-0.052,16],"sec:יהודי":[-0.031,27],"sec:חרדי":[0.032,10],"net:דרור":[0.001,6]},"SCH":{"42919":["עתיד","יהודי"],"42924":["עתיד","חרדי"],"42925":["עתיד","חרדי"],"43403":["דרור","יהודי"],"44008":["עמל","יהודי"],"44011":["עמל","ערבי"],"44050":["עמל","יהודי"],"45001":["אורט","יהודי"],"45002":["אורט","יהודי"],"45005":["אורט","יהודי"],"45007":["אורט","יהודי"],"46101":["נחלים","חרדי"],"51511":["רימונים","יהודי"],"52901":["עתיד","יהודי"],"52909":["עתיד","ערבי"],"52916":["עתיד","ערבי"],"52918":["עתיד","ערבי"],"52919":["עתיד","יהודי"],"52920":["עתיד","יהודי"],"52921":["עתיד","יהודי"],"52922":["עתיד","ערבי"],"52923":["עתיד","חרדי"],"53403":["דרור","יהודי"],"53405":["דרור","יהודי"],"54008":["עמל","ערבי"],"54009":["עמל","חרדי"],"54017":["עמל","יהודי"],"54021":["עמל","יהודי"],"54040":["עמל","יהודי"],"54100":["סכנין","ערבי"],"54101":["סכנין","ערבי"],"54102":["סכנין","ערבי"],"54105":["סכנין","ערבי"],"54106":["סכנין","ערבי"],"54107":["סכנין","ערבי"],"54108":["סכנין","ערבי"],"54109":["סכנין","ערבי"],"54112":["סכנין","ערבי"],"54113":["סכנין","ערבי"],"55003":["אורט","ערבי"],"55400":["ישיבת חנוך לנער","חרדי"],"55501":["כפר זיתים","חרדי"],"55621":["בית אל","יהודי"],"58801":["טל חרמון","חרדי"],"61902":["בית שולמית","חרדי"],"62903":["עתיד","חרדי"],"63401":["דרור","יהודי"],"64001":["עמל","יהודי"],"64100":["סכנין","ערבי"],"64101":["סכנין","ערבי"],"64102":["סכנין","ערבי"],"64103":["סכנין","ערבי"],"65007":["אורט","יהודי"],"65079":["אורט","יהודי"],"82918":["עתיד","יהודי"],"82921":["עתיד","יהודי"],"82922":["עתיד","חרדי"],"82923":["עתיד","יהודי"],"83424":["דרור","יהודי"],"83425":["דרור","ערבי"],"84003":["עמל","ערבי"],"84101":["סכנין","ערבי"],"84102":["סכנין","ערבי"],"84104":["סכנין","ערבי"]}};
  function avgWho(semel, net) { return (PAVG.SCH && PAVG.SCH[String(semel)]) || [net || '', '']; }
  function gWords(x) { var n = Math.round(Math.abs(x) * 100); return n === 0 ? 'יציב (0%)' : (x > 0 ? 'עלייה ' : 'ירידה ') + n + '%'; }
  function avgCmp(val, avg, words) {
    if (!isNum(val) || !isNum(avg)) return { t: '—', c: '' };
    var d = Math.round((val - avg) * 100);
    return { t: words ? gWords(avg) : Math.round(avg * 100) + '%', c: d > 0 ? 'mk-good' : d < 0 ? 'mk-bad' : '' };
  }
  function pAvg(key, c) { var a = PAVG.AVG && PAVG.AVG[key]; if (!a) return null; if (c != null) return a[c] && a[c][1] > 1 ? a[c][0] : null; return a[0] && a[1] && a[0][1] > 1 && a[1][1] > 1 ? (a[0][0] + a[1][0]) / 2 : null; }
  function gAvg(key) { var a = PAVG.GAVG && PAVG.GAVG[key]; return a && a[1] > 1 ? a[0] : null; }
  function avgHeads(who) { return '<th>ממוצע ארצי</th><th>ממוצע רשת' + (who[0] ? ' ' + esc(who[0]) : '') + '</th><th>ממוצע מגזר' + (who[1] ? ' ' + esc(who[1]) : '') + '</th>'; }
  function avgTds(val, who, get, words) { return ['nat', 'net:' + who[0], 'sec:' + who[1]].map(function (k) { return '<td class="n">' + avgCmp(val, get(k), words).t + '</td>'; }).join(''); }
  function schoolTd(val, nat, txt) { return '<td class="n ' + avgCmp(val, nat).c + '"><b>' + txt + '</b></td>'; }
  var IC = {
    back: '<path d="M9 6l6 6-6 6"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    school: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.4c1.6.7 2.6 2.4 3 4.6"/>',
    climate: '<path d="M12 3v2M12 19v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M3 12h2M19 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
    hands: '<path d="M4 12l4-4 3 2 3-3 6 6"/><path d="M4 12l5 5c.8.8 2 .8 2.8 0l1.2-1.2"/><path d="M20 13l-5 5"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M22 9v5"/><path d="M6 11v4.5c1.7 1.3 3.7 2 6 2s4.3-.7 6-2V11"/>',
    alert: '<path d="M12 4l9 16H3l9-16z"/><path d="M12 10v4M12 17h.01"/>',
    gap: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>',
    basket: '<path d="M4 9h16l-1.6 9.6a2 2 0 0 1-2 1.4H7.6a2 2 0 0 1-2-1.4L4 9z"/><path d="M8.5 9l3.5-5 3.5 5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    scale: '<path d="M12 4v16M5 20h14"/><path d="M6 8h12M6 8l-3 6a3 3 0 0 0 6 0L6 8zM18 8l-3 6a3 3 0 0 0 6 0l-3-6z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10.5 7.5v5l4-2.5z"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    bars: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.info) + '</svg>'; }
  var HISHTAL = [['netivim', 'נתיבים לקריירה'], ['pedagogi', 'רכזים פדגוגיים'], ['tikshuv', 'תקשוב ושגרירי חדשנות']];
  function hishtalGaps(d) {
    return HISHTAL.map(function (x) {
      var o = d && d[x[0]];
      return !o ? '' : !o.reg ? x[1] + ': אין משתתף.ת רשום.ה מבית הספר' : o.of > 0 && !o.yes ? x[1] + ': אין נוכחות באף מפגש (0 מתוך ' + o.of + ')' : '';
    });
  }
  function heYm(ym) { var m = /^(\d{4})-(\d{2})$/.exec(String(ym)); return m ? ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'][Number(m[2]) - 1] + ' ' + m[1] : esc(ym); }
  function msIndex(s) {
    var out = {};
    ((s && s.systems) || []).forEach(function (x) { out[x.id] = { on: !!x.on, checked: x.checked || '', title: x.title, data: null }; });
    ((s && s.rows) || []).forEach(function (r) { if (out[r.sub]) out[r.sub].data = r.data; else out[r.sub] = { on: true, checked: '', data: r.data }; });
    if (out.hishtal && out.hishtal.data) { out.hishtal.on = true; out.hishtal.checked = out.hishtal.data.at || ''; }
    return out;
  }
  function pct(a, b) { return isNum(a) && isNum(b) && b > 0 ? Math.round(100 * a / b) : null; }
  function nispMiss(s, d) {
    return ((d && d.missing) || []).map(function (r) { return r && r[0]; }).filter(function (r) { return r && !(s.noChanichut && r === 'רכז.ת חניכות'); });
  }
  function dashRow(sc, secs) {
    secs = secs || {};
    var X = msIndex(secs.maarachot), out = [], base = '../noar/#/s/' + esc(sc.semel) + '/';
    var cell = function (href, t, v, hint, cls) { out.push('<a class="kn' + (cls ? ' ' + cls : '') + '" href="' + base + href + '"><span class="t">' + esc(t) + '</span><span class="v">' + v + '</span>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</a>'); };
    var tx = function (t) { return '<span class="tx">' + esc(t) + '</span>'; };
    /* תלמידים: השנה האחרונה שיש בה מספר */
    /* מיטל 15.12.26: שתי קוביות; 24.12.26: תשפ"ז ראשונה ואחריה תשפ"ו. תשפ"ז = נוכחות נובמבר (בלי קורסים), לכל בתי הספר */
    var tg = gapOf(secs.tichnunGap);
    cell('tichnunGap', 'תלמידים תשפ"ז', tg && isNum(tg.nov) ? '<span class="n">' + fmtN(tg.nov) + '</span>' : tx('אין נתון'), tg && isNum(tg.nov) ? 'נוכחות נובמבר 2026' : '');
    var tr = ((secs.talmidim && secs.talmidim.rows) || []).filter(function (r) { return String(r.year) === '5786' && r.data && isNum(r.data.n); })[0];
    cell('talmidim', 'תלמידים תשפ"ו', tr ? '<span class="n">' + fmtN(tr.data.n) + '</span>' : tx('אין נתון'), tr && /אוגוסט/.test(String(tr.data.kind || '')) ? 'נתון מאוגוסט' : '');
    /* פער בתכנון (מיטל, 10.12.26): הנוכחות בנובמבר מול מה שאושר לתשפ"ז, שניהם בלי קורסים. מינוס = פחות תלמידים מהמאושר */
    if (!secs.tichnunGap) cell('tichnunGap', 'פער בתכנון', tx('אין נתון'), '');
    else if (tg && isNum(tg.gap)) cell('tichnunGap', 'פער בתכנון', '<span class="n ltr">' + (tg.gap > 0 ? '+' : '') + fmtN(tg.gap) + '</span>', 'נובמבר ' + fmtN(tg.nov) + ' מול ' + fmtN(tg.plan) + ' שאושרו', tg.gap < 0 ? 'k-warn' : '');
    else cell('tichnunGap', 'פער בתכנון', tx('אין נתון'), tg && isNum(tg.nov) ? 'אין תכנון מאושר לתשפ"ז' : tg && isNum(tg.plan) ? 'אין נוכחות נובמבר' : '');
    /* מגמות בירידה (מיטל, 24.12.26): 5 תלמידים ומעלה מתשפ"ה לתשפ"ז, אחרי חיבור מגמות שהוחלפו */
    var mgd = megamotData(secs.maarachot);
    if (mgd && mgd.tr && mgd.tr.some(function (x) { return megDiff(x) != null; })) {
      var dn = megDown(mgd);
      cell('talmidim', 'מגמות בירידה', dn.length ? '<span class="n">' + dn.length + '</span>' : tx('אין'), dn.length ? esc(dn[0][0]) + ' ' + sgn(megDiff(dn[0])) : 'מתשפ"ה לתשפ"ז', dn.length ? 'k-bad' : '');
    }
    /* נשירה (מיטל, 24.12.26): תשפ"ו שנה מלאה, תשפ"ז עד נובמבר, מול הרשת ומול בתי ספר דומים (אותו מגזר). מגיע מ-hatmada, ולכן רק למטה ולמפקחים */
    if (secs.hatmada) neshiraRows(secs.hatmada).reverse().forEach(function (r) {
      var d = r.data;
      cell('hatmada', 'נשירה ' + hy(r.year) + (d.upto === 'nov' ? ' · עד נובמבר' : ''), '<span class="n ' + neshiraCls(d) + '">' + pct1(d.rate) + '</span>',
        fmtN(d.left) + ' מתוך ' + fmtN(d.n) + ' לומדים' + '<span class="avgline">' + neshiraCmp(d).filter(function (c) { return c.t !== '—'; }).map(function (c) { return '<span style="white-space:nowrap">' + c.name + ' ' + c.t + '</span>'; }).join(' · ') + '</span>');
    });
    /* מדד חניכות: מועסקים מתוך הלומדים, בחודש האחרון שדווח */
    var c = X.chanichut, lm = c && c.data ? chanLast(c.data) : null;
    if (sc.noChanichut) cell('maarachot/chanichut', 'מדד חניכות', tx('לא בחניכות'), '');
    else if (!c || !c.on || !lm || !isNum(lm.n) || !lm.n) cell('maarachot/chanichut', 'מדד חניכות', tx(c && c.on ? 'אין עדיין נתון' : 'בקרוב'), '');
    else cell('maarachot/chanichut', 'מדד חניכות', '<span class="n">' + Math.round(100 * ((lm.out || 0) + (lm['in'] || 0)) / lm.n) + '%</span>', 'מועסקים ' + fmtN((lm.out || 0) + (lm['in'] || 0)) + ' מתוך ' + fmtN(lm.n) + ' לומדים · ' + heYm(chanLastMonth(c.data)));
    /* אחוז גמר, 3 השנים האחרונות בדוחות המשרד (מיטל, 15.12.26): כל הזכאים חלקי כל הלומדים בשלוש השנים */
    if (secs.rasmi) {
      var zb = rasmiBy(secs.rasmi).zakaut, zy = Object.keys(zb).filter(function (y) { var d = zb[y].data; return isNum(d.lomdim) && d.lomdim > 0 && isNum(d.zakaim); }).sort().slice(-3);
      var zl = 0, zz = 0; zy.forEach(function (y) { zl += zb[y].data.lomdim; zz += zb[y].data.zakaim; });
      /* השוואה לכלל בתי הספר (מיטל, 15.12.26): אותן שנים, כל הזכאים חלקי כל הלומדים בכל בתי הספר */
      var al = 0, az = 0; zy.forEach(function (y) { if (GMAR_ALL[y]) { al += GMAR_ALL[y][0]; az += GMAR_ALL[y][1]; } });
      var zp = zl ? Math.round(100 * zz / zl) : null, ap = al ? Math.round(100 * az / al) : null;
      cell('rasmi', 'אחוז גמר · 3 שנים', zp != null ? '<span class="n">' + zp + '%</span>' + cmpMark(zp, ap) : tx('—'),
        (ap != null && zp != null ? 'כלל בתי הספר ' + ap + '% · ' : '') + zy.map(function (y) { return hy(y) + ' ' + Math.round(100 * zb[y].data.zakaim / zb[y].data.lomdim) + '%'; }).join(' · '));
    }
    /* אקלים, ממוצע 3 השנים האחרונות (מיטל, 15.12.26): פדגוגי ורגשי-חברתי, מורים ותלמידים יחד. החץ = מול בתי ספר דומים */
    if (secs.aklim) {
      var ak = aklimAvg(secs.aklim);
      cell('aklim', 'אקלים פדגוגי', ak.ped != null ? '<span class="n">' + ak.ped + '%</span>' + cmpMark(ak.pedS, ak.pedC) : tx('אין נתון'), (ak.pedC != null ? 'מול דומים: ' + ak.pedS + '% לעומת ' + ak.pedC + '% · ' : '') + ak.yrs);
      cell('aklim', 'אקלים רגשי-חברתי', ak.emo != null ? '<span class="n">' + ak.emo + '%</span>' + cmpMark(ak.emoS, ak.emoC) : tx('אין נתון'), (ak.emoC != null ? 'מול דומים: ' + ak.emoS + '% לעומת ' + ak.emoC + '% · ' : '') + ak.yrs);
    }
    /* מנור (מיטל, 15.12.26): נוכחות מצטברת בהדרכות מספטמבר */
    var mn = X.menor, md = mn && mn.data, sy = schoolYearStart(), mN = 0, mY = 0, mFirst = '', mLast = '';
    if (md) Object.keys(md.months || {}).sort().forEach(function (k) {
      var r = md.months[k];
      if (k < sy || !r || !isNum(r.n) || !r.n || !isNum(r.yes)) return;
      mN += r.n; mY += r.yes; if (!mFirst) mFirst = k; mLast = k;
    });
    cell('maarachot/menor', 'נוכחות בהדרכות עד כה', mN ? '<span class="n">' + Math.round(100 * mY / mN) + '%</span>' : tx(mn && mn.on ? 'אין עדיין נתון' : 'בקרוב'),
      mN ? fmtN(mY) + ' מתוך ' + fmtN(mN) + ' · ' + heYm(mFirst).split(' ')[0] + (mLast !== mFirst ? '–' + heYm(mLast) : ' ' + heYm(mFirst).split(' ')[1]) : '');
    /* חוסרים: פתוחים, ולחיצה = סיכום החוסרים */
    if (secs.chosarim) {
      /* מיטל 15.12.26: ועדה מלווה לא נספרת כחוסר בקובייה */
      var op = (secs.chosarim.rows || []).filter(function (r) { var d = r.data || {}; return !d.closedAt && d.status !== 'סגור' && !/vaada/.test(String(r.sub || '')); }).length;
      cell('chosarim', 'חוסרים', op ? '<span class="n">' + op + '</span>' : tx('אין'), op ? 'לסיכום החוסרים' : 'במערכות המחוברות', op ? 'k-bad' : '');
    }
    /* בעלי תפקידים: בלי קובייה נפרדת, רק בתוך החוסרים כשיש (מיטל, 24.12.26). ר' cleanSchool */
    /* תהודה בית ספרית במקום המיפוי (מיטל, 24.12.26): ריק בינתיים, לאותו קהל כמו המיפוי (מטה ומפקחים) */
    if (secs.hatmada) out.push('<div class="kn"><span class="t">תהודה בית ספרית</span></div>');
    return '<div class="knums dash">' + out.join('') + '</div>';
  }
  var GMAR_ALL = { 5782: [2764, 1877], 5783: [2658, 1689], 5784: [2797, 1983], 5785: [2918, 2097], 5786: [2507, 1532] };   /* בלי שורות שלא היו בהן נבחנים (24.12.26) */
  var GMAR_SEC = {"חרדי":{"5782":[212,104],"5783":[253,105],"5784":[268,134],"5785":[333,175],"5786":[298,152]},"כללי":{"5782":[997,701],"5783":[1047,684],"5784":[1151,775],"5785":[1192,908],"5786":[965,644]},"ערבי":{"5782":[1555,1072],"5783":[1358,900],"5784":[1378,1074],"5785":[1393,1014],"5786":[1244,736]}};
  function gmarSim(sector, y) { var a = GMAR_SEC[sector] && GMAR_SEC[sector][y]; return a && a[0] ? Math.round(100 * a[1] / a[0]) : null; }
  function gmarCls(v, sim) { return !isNum(v) || !isNum(sim) ? '' : Math.round(v) >= sim ? 'mk-good' : 'mk-bad'; }
  function cmpMark(v, c) {
    if (!isNum(v) || !isNum(c)) return '';
    var up = v >= c;
    return '<svg class="cmp ' + (up ? 'up' : 'down') + '" viewBox="0 0 24 24" aria-label="' + (up ? 'מעל ההשוואה' : 'מתחת להשוואה') + '"><path d="' + (up ? 'M12 5l7 9h-14z' : 'M12 19l7-9h-14z') + '"/></svg>';
  }
  function schoolYearStart() { var t = new Date(), y = t.getMonth() >= 8 ? t.getFullYear() : t.getFullYear() - 1; return y + '-09'; }
  function aklimAvg(s) {
    var rows = ((s && s.rows) || []).filter(function (r) { return (r.sub === 'morim' || r.sub === 'talmidim') && r.data; });
    var ys = rows.map(function (r) { return String(r.year); }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort().slice(-3);
    var ped = [], emo = [], pS = [], pC = [], eS = [], eC = [];
    rows.forEach(function (r) {
      if (ys.indexOf(String(r.year)) < 0) return;
      var d = r.data.units ? r.data.units[Object.keys(r.data.units)[0]] : r.data;
      Object.keys((d && d.dims) || {}).forEach(function (k) {
        var v = d.dims[k] && d.dims[k].v;
        if (!isNum(v) || /תנאים פיזיים|פנימייה/.test(k)) return;
        var isP = /^פדגוגיה|חוויית הלמידה/.test(k), c = d.dims[k].cmp;
        (isP ? ped : emo).push(v);
        /* השוואה לדומים: רק ממדים שיש להם ציון השוואה, ובית הספר מול ההשוואה על אותם ממדים בדיוק */
        if (isNum(c)) { (isP ? pS : eS).push(v); (isP ? pC : eC).push(c); }
      });
    });
    var avg = function (a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; };
    return { ped: avg(ped), emo: avg(emo), pedS: avg(pS), pedC: avg(pC), emoS: avg(eS), emoC: avg(eC), yrs: ys.length ? hy(ys[0]) + (ys.length > 1 ? '–' + hy(ys[ys.length - 1]) : '') + ' · מורים ותלמידים' : '' };
  }
  function pct1(v) { return isNum(v) ? (Math.round(v * 1000) / 10).toFixed(1) + '%' : ''; }
  function neshiraRows(s) { return ((s && s.rows) || []).filter(function (r) { return r.sub === 'neshira' && r.data && isNum(r.data.rate); }).sort(function (a, b) { return a.year - b.year; }); }
  function neshiraCmp(d) {
    return [['רשת ' + esc(d.net), d.netAvg], ['דומים', d.simAvg]].map(function (x) {
      if (!isNum(x[1])) return { name: x[0], t: '—', c: '' };
      var a = Math.round(d.rate * 1000), b = Math.round(x[1] * 1000);
      return { name: x[0], t: pct1(x[1]), c: a < b ? 'mk-good' : a > b ? 'mk-bad' : '' };
    });
  }
  function neshiraCls(d) { var c = neshiraCmp(d); return (c[1].t !== '—' ? c[1] : c[0]).c; }
  function gapOf(s) { var r = ((s && s.rows) || []).filter(function (x) { return x.data; }).sort(function (a, b) { return b.year - a.year; })[0]; return r ? r.data : null; }
  function growthText(g) { return isNum(g) ? '<span class="n">' + gWords(g) + '</span>' : ''; }
  function splitRed(home) {
    var n = 0, o = 0;
    (home.schools || []).forEach(function (s) {
      if (s.red && s.red.fails.length < 2) { s.orange = s.red; delete s.red; }
      if (s.red) n++; else if (s.orange) o++;
    });
    if (home.summary) { home.summary.red = n; home.summary.orange = o; }
    return home;
  }
  var ONE_NOTE = '* לפי מחזור אחד בלבד';
  function redTags(red, semel, net) {
    if (!red) return '';
    var bad = red.fails.length > 1 ? 'red' : 'amber', t = [], gBad = red.fails.indexOf('growth') > -1, qBad = red.fails.indexOf('ratio') > -1;
    if (isNum(red.growth)) t.push('<span class="tag ' + (gBad ? bad : 'green') + '">צמיחה: ' + growthText(red.growth) + ' · יעד: ירידה של עד 15%</span>');
    if (isNum(red.ratio)) t.push('<span class="tag ' + (qBad ? bad : 'green') + '">התמדה <span class="n">' + fmtPct(red.ratio) + '</span>' + (red.one ? '*' : '') + ' · יעד: 50%</span>');
    /* מול הממוצע (מיטל, 17.12.26): ארצי, רשת, מגזר. בלי צבע על הממוצעים; הצבע בתגית של בית הספר (24.12.26) */
    if (semel) {
      var who = avgWho(semel, net), line = function (label, val, get, words) {
        if (!isNum(val)) return '';
        return '<span class="avgline"><b>' + label + ' מול הממוצע:</b> ' + [['ארצי', 'nat'], ['רשת', 'net:' + who[0]], ['מגזר', 'sec:' + who[1]]].map(function (k) {
          var x = avgCmp(val, get(k[1]), words); return x.t === '—' ? '' : '<span>' + k[0] + ' ' + x.t + '</span>';
        }).filter(Boolean).join(' · ') + '</span>';
      };
      t.push(line('צמיחה', red.growth, gAvg, true) + line('התמדה', red.ratio, function (k) { return pAvg(k, red.one ? 1 : null); }));
      if (red.one) t.push('<span class="avgline">' + ONE_NOTE + '</span>');
    }
    return t.join('');
  }
  function chanPastMonth(m) { return m < ymd(new Date()).slice(0, 7); }
  function cleanSchool(r) {
    var S2 = r.sections || {}, c = (msIndex(S2.maarachot).chanichut || {}).data, f = S2.chanichut, fr = f && f.rows && f.rows[0], fd = fr && fr.data;
    delete S2.mipui;
    Object.keys(r.sections || {}).forEach(function (k) { (r.sections[k].rows || []).forEach(function (x) { if (x.ed && x.data) x.data._ed = x.ed; }); });
    /* נוכחות כללית בחניכות מתחילת השנה (מיטל, 24.12.26): כל הנוכחויות חלקי כל הסימונים, רק בחודשים שהסתיימו ודווחו */
    if (c && c.months && f) {
      var at = { p: 0, t: 0, to: '' };
      Object.keys(c.months).sort().forEach(function (m) { var q = c.months[m]; if (q && !q.ext && chanPastMonth(m) && (q.state === 'done' || q.state === 'partial') && m >= schoolYearStart() && isNum(q.attP) && q.attT > 0) { at.p += q.attP; at.t += q.attT; at.to = m; } });
      if (at.t) f.att = at;
    }
    /* גמר (מיטל, 24.12.26): בלי נתון = קו ולא 0, כדי שלא ייכנס לממוצע. אין נתון = לא היו נבחנים. 0 זכאים כשהיו נבחנים הוא נתון אמיתי ונשאר */
    var zr = ((S2.rasmi && S2.rasmi.rows) || []).filter(function (x) { return x.sub === 'zakaut' && x.data; });
    zr.forEach(function (x) { if (!x.data.zakaim && !x.data.nivchanim) { x.data = Object.assign({}, x.data, { zakaim: null, pct: null, nivchanim: null }); } });
    if (r.menu) r.menu = r.menu.filter(function (m) { return m.id !== 'mipui'; });
    if (c && c.months) Object.keys(c.months).forEach(function (m) { if (!chanPastMonth(m)) delete c.months[m]; });
    /* מורים שטרם נכנסו למנור = חוסר (מיטל, 24.12.26). נגזר כאן מנתוני מנור, לא נשמר בגיליון החוסרים */
    var md = (msIndex(S2.maarachot).menor || {}).data, ch = S2.chosarim, left = md && isNum(md.teachers) ? md.teachers - (md.registered || 0) : 0;
    if (ch && left > 0 && (ch.state === 'ok' || ch.state === 'empty')) {
      ch.rows = (ch.rows || []).concat({ sub: 'tofes:menor', data: { status: 'פתוח', text: 'מנור: ' + (left === 1 ? 'מורה אחד.ת טרם נכנס.ה' : left + ' מורים טרם נכנסו') + ' (נכנסו ' + (md.registered || 0) + ' מתוך ' + md.teachers + ')' } });
      ch.state = 'ok';
    }
    /* מקצועות ליבה בלי אף מורה פעיל במנור (מיטל, 24.12.26). לבדיקה: ייתכן שהמורה לא נרשמ.ה או שהמקצוע לא נלמד השנה */
    if (ch && md && (md.noTeach || []).length && (ch.state === 'ok' || ch.state === 'empty')) {
      ch.rows = (ch.rows || []).concat({ sub: 'tofes:morim', data: { status: 'פתוח', text: 'מורים, לבדיקה: אין במנור מורה פעיל.ה ל' + md.noTeach.map(function (x) { return x[0] + (x[1] === 'leave' ? ' (המורה בחופשה)' : ''); }).join(', ל') } });
      ch.state = 'ok';
    }
    /* בעלי תפקידים = חוסר אחד, עם שמות התפקידים, או "טרם הוגשה" (מיטל, 24.12.26). אם השרת עוד לא פתח את החוסר, נגזר כאן */
    if (ch && (ch.state === 'ok' || ch.state === 'empty')) {
      var nx = msIndex(S2.maarachot).nispach || {}, np = nx.on ? nx.data : null, nm = np && np.sent ? nispMiss(r.school || {}, np) : [];
      var nt = np && !np.sent ? 'רשימת בעלי התפקידים טרם הוגשה' : nm.length ? 'בעלי תפקידים שחסרים: ' + nm.join(', ') : '', nOpen = false;
      (ch.rows || []).forEach(function (x) { if (x.sub === 'tofes:nispach' && x.data && !x.data.closedAt) { nOpen = true; if (!edHas(x.data, ['text'])) x.data.text = nt || String(x.data.text || '').replace('נספח בעלי התפקידים', 'בעלי תפקידים'); } });
      if (nt && !nOpen) { ch.rows = (ch.rows || []).concat({ sub: 'tofes:nispach', data: { status: 'פתוח', text: nt } }); ch.state = 'ok'; }
    }
    if (ch && (ch.state === 'ok' || ch.state === 'empty')) hishtalGaps((msIndex(S2.maarachot).hishtal || {}).data).forEach(function (g, i) {
      if (g) { ch.rows = (ch.rows || []).concat({ sub: 'tofes:hishtal-' + HISHTAL[i][0], data: { status: 'פתוח', text: g } }); ch.state = 'ok'; }
    });
    edLoose(ch, r.canEdit);
    var fm = fd && isNum(fd.month) ? String(fd.month).replace(/^(\d{4})(\d{2})$/, '$1-$2') : '';
    if (!fm || chanPastMonth(fm)) return r;
    var mo = (c && c.months) || {}, last = Object.keys(mo).sort().filter(function (m) { return mo[m] && !mo[m].ext && (mo[m].state === 'done' || mo[m].state === 'partial'); }).pop();
    if (!last) { f.rows = []; f.state = 'empty'; return r; }
    var x = mo[last], n = {};
    Object.keys(fd).forEach(function (k) { if (['month', 'learners', 'employedOut', 'employedIn', 'attPct'].indexOf(k) < 0) n[k] = fd[k]; });
    n.month = Number(last.replace('-', ''));
    var keep = function (k) { if (edHas(fd, [k])) { n[k] = fd[k]; return true; } return false; };
    if (!keep('learners') && isNum(x.n)) n.learners = x.n;
    if (!keep('employedOut') && isNum(x.out)) n.employedOut = x.out;
    if (!keep('employedIn') && isNum(x['in'])) n.employedIn = x['in'];
    if (!keep('attPct') && isNum(x.attT) && x.attT > 0 && isNum(x.attP)) n.attPct = Math.round(100 * x.attP / x.attT);
    fr.data = n;
    return r;
  }
  function chanLast(d) {
    var mo = (d && d.months) || {}, ms = Object.keys(mo).sort().filter(function (m) { return mo[m] && (mo[m].state === 'done' || mo[m].state === 'partial'); });
    return ms.length ? mo[ms[ms.length - 1]] : null;
  }
  function chanLastMonth(d) { var x = chanLast(d); return Object.keys(d.months).filter(function (m) { return d.months[m] === x; })[0]; }
  function ymd(t) { return t.getFullYear() + '-' + (t.getMonth() < 9 ? '0' : '') + (t.getMonth() + 1) + '-' + (t.getDate() < 10 ? '0' : '') + t.getDate(); }
  function stateBox(icon, title, text) { return '<div class="state">' + ic(icon) + '<div><b>' + esc(title) + '</b>' + (text ? '<div class="small">' + esc(text) + '</div>' : '') + '</div></div>'; }
  function megamotData(ms) { return (((ms && ms.rows) || []).filter(function (r) { return r.sub === 'megamot' && r.data; })[0] || {}).data || null; }
  function megDiff(x) { return isNum(x[1]) && isNum(x[3]) ? x[3] - x[1] : null; }
  function megDown(d) { return ((d && d.tr) || []).filter(function (x) { return megDiff(x) != null && megDiff(x) <= -5; }).sort(function (a, b) { return megDiff(a) - megDiff(b); }); }
  function sgn(n, u) { return '<span class="ltr">' + (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + (u || '') + '</span>'; }
  var RASMI_SRC = { chanichut: 'דוח חניכות R768 של המשרד', zakaut: 'סיכום מבחני גמר', grades: 'ניתוח ציונים' };
  var RS = { y: '' };
  function rasmiBy(s) {
    var by = { chanichut: {}, zakaut: {}, grades: {} };
    ((s && s.rows) || []).forEach(function (r) { if (r.data && by[r.sub]) by[r.sub][r.year] = r; });
    return by;
  }
  function rsCell(v, kind) {
    if (!isNum(v)) return '<td class="muted">—</td>';
    var t = kind === 'p' ? Math.round(v) + '%' : kind === 'd' ? v.toLocaleString('he-IL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : fmtN(Math.round(v));
    return '<td class="n">' + t + '</td>';
  }
  function rsYears(have, from, to) {
    var out = have.slice();
    for (var y = from; y <= to; y++) if (out.indexOf(String(y)) < 0) out.push(String(y));
    return out.sort();
  }
  function rsTable(cols, rows) {
    return '<div class="tscroll"><table class="mt fit"><thead><tr><th>שנה</th>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }
  function rsSrc(by, sub, extra) {
    var ys = Object.keys(by[sub]).sort(), g = [];
    ys.forEach(function (y) { var s = by[sub][y].src || RASMI_SRC[sub], last = g[g.length - 1]; if (last && last.s === s) last.ys.push(y); else g.push({ s: s, ys: [y] }); });
    var t = !g.length ? RASMI_SRC[sub] : g.length === 1 ? g[0].s : g.map(function (x) { return x.s + ' (' + hy(x.ys[0]) + (x.ys.length > 1 ? '–' + hy(x.ys[x.ys.length - 1]) : '') + ')'; }).join('; ');
    return esc(t) + (extra ? ' · ' + extra : '');
  }
  function rsLive(live) {
    var d = live && live.state === 'ok' && live.rows && live.rows[0] && live.rows[0].data;
    if (!d || !isNum(d.learners) || !d.learners) return null;
    var mo = isNum(d.month) ? String(d.month) : '', ym = mo.length === 6 ? mo.slice(0, 4) + '-' + mo.slice(4) : '';
    var y = ym ? Number(ym.slice(0, 4)) + (Number(ym.slice(5)) >= 9 ? 3761 : 3760) : 5787;
    var inn = isNum(d.employedIn) ? d.employedIn : null, out = isNum(d.employedOut) ? d.employedOut : null;
    var emp = inn == null && out == null ? null : (inn || 0) + (out || 0);
    return { y: y, ym: ym, learners: d.learners, emp: emp, pct: emp == null ? null : 100 * emp / d.learners, inn: inn, out: out };
  }
  function megTable(r) {
    var list = (r && r.data && Array.isArray(r.data.megamot)) ? r.data.megamot : [];
    if (!list.length) return '<p class="small muted">אין פירוט מגמות לשנה הזו.</p>';
    return '<div class="tscroll"><table class="mt fit"><thead><tr><th>מגמה</th><th>לומדים</th><th>מועסקים</th><th>% מועסקים</th></tr></thead><tbody>' +
      list.map(function (m) { return '<tr><th class="mg">' + esc(m[0]) + edn(r.data, ['megamot', list.indexOf(m)]) + '</th>' + rsCell(m[2]) + rsCell(m[3]) + rsCell(m[4], 'p') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function chanYears(by, lv) {
    var cys = Object.keys(by.chanichut).sort();
    var rows = rsYears(cys, 5783, 5786).map(function (y) {
      var d = by.chanichut[y] ? by.chanichut[y].data : {};
      return '<tr><th>' + hy(y) + edn(d) + '</th>' + rsCell(d.learners) + rsCell(d.emp) + rsCell(d.pct, 'p') + rsCell(d['in']) + rsCell(d.out) + '</tr>';
    });
    if (lv) rows.push('<tr class="live"><th>' + hy(lv.y) + ' <span class="tag green">חי</span></th>' + rsCell(lv.learners) + rsCell(lv.emp) + rsCell(lv.pct, 'p') + rsCell(lv.inn) + rsCell(lv.out) + '</tr>');
    return rsTable(['לומדים', 'מועסקים', '% מועסקים', 'בתוך ביה"ס', 'מחוץ לביה"ס'], rows) +
      '<p class="src rs-src">מקור: ' + (cys.length ? rsSrc(by, 'chanichut', 'ממוצע חודשי אוקטובר–יוני, חודש שלא דווח לא נספר') : '') +
      (lv ? (cys.length ? '. ' : '') + hy(lv.y) + ' (חי): מערכת החניכות' + (lv.ym ? ', ' + heYm(lv.ym) + ', החודש האחרון שדווח' : '') : '') + '.</p>';
  }
  function metricsSlide(s, semel, net) {
    var r = ((s && s.rows) || []).filter(function (x) { return x.sub === 'oz6r1' && x.data; })[0];
    if (!r || (!r.data.g && !r.data.p)) return '';
    var n0 = function (x) { return isNum(x) && x !== 0 ? fmtN(x) : ''; };
    var pc = function (x) { return isNum(x) ? Math.round(Math.abs(x) * 100) + '%' : ''; };
    var g = r.data.g, p = r.data.p, h = '';
    if (g) h += '<h3 class="sum-sub">מדד צמיחה / יציבות</h3><div class="tscroll"><table class="mt fit"><thead><tr><th></th><th>תשפ"ד</th><th>תשפ"ה</th><th>תשפ"ו</th><th>תשפ"ז</th><th>ממוצע 3 שנים שקדמו</th><th>יחס צמיחה / יציבות</th></tr></thead><tbody>' +
      '<tr><th>מספר לומדים</th><td class="n">' + n0(g[3]) + '</td><td class="n">' + n0(g[2]) + '</td><td class="n">' + n0(g[1]) + '</td><td class="n">' + n0(g[0]) + '</td><td class="n">' + n0(g[4]) + '</td><td class="n"><b>' + (g[4] ? pc(g[5]) : '') + '</b></td></tr></tbody></table></div>';
    var who = avgWho(semel, net);
    if (g && g[4] && isNum(g[5])) h += '<h3 class="sum-sub">צמיחה / יציבות מול הממוצע</h3><div class="tscroll"><table class="mt fit"><thead><tr><th></th><th>בית הספר</th>' + avgHeads(who) + '</tr></thead><tbody>' +
      '<tr><th>תשפ"ז מול ממוצע 3 השנים שקדמו</th>' + schoolTd(g[5], gAvg('nat'), gWords(g[5])) + avgTds(g[5], who, gAvg, true) + '</tr></tbody></table></div>';
    if (p) {
      var rows = [];
      if (p[0]) rows.push(['מחזור תשפ"ג (מסיימים תשפ"ה)', p[0], p[1], p[2], 0]);
      if (p[3]) rows.push(['מחזור תשפ"ד (מסיימים תשפ"ו)', p[3], p[4], p[5], 1]);
      if (rows.length) {
        h += '<h3 class="sum-sub">מדד התמדה</h3><div class="tscroll"><table class="mt fit"><thead><tr><th></th><th>מספר מתחילים</th><th>מספר מסיימים</th><th>שיעור התמדה</th>' + avgHeads(who) + '</tr></thead><tbody>' +
          rows.map(function (x) { return '<tr><th>' + esc(x[0]) + (rows.length === 1 ? '*' : '') + '</th><td class="n">' + fmtN(x[1]) + '</td><td class="n">' + fmtN(x[2]) + '</td>' + schoolTd(x[3], pAvg('nat', x[4]), pc(x[3])) + avgTds(x[3], who, function (k) { return pAvg(k, x[4]); }) + '</tr>'; }).join('') +
          (rows.length === 2 ? '<tr><th>יחס התמדה</th><td></td><td></td>' + schoolTd(p[6], pAvg('nat', null), pc(p[6])) + avgTds(p[6], who, function (k) { return pAvg(k, null); }) + '</tr>' : '') + '</tbody></table></div>' + (rows.length === 1 ? '<p class="small muted">' + ONE_NOTE + '</p>' : '');
      }
    }
    return h ? h + edn(r.data) + '<p class="src rs-src">מקור: ' + esc(r.src || 'מדדי צמיחה והתמדה') + ' · כמו בשקף של הוועדה המלווה.</p>' : '';
  }
  function renderRasmi(s, sc, live, interactive, gmarOnly) {
    var by = rasmiBy(s), lv = sc.noChanichut ? null : rsLive(live);
    var cys = Object.keys(by.chanichut).sort(), gys = Object.keys(by.zakaut).concat(Object.keys(by.grades)).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort();
    if (!gmarOnly && !cys.length && !gys.length && !lv) return sc.noChanichut ? stateBox('info', 'לא בחניכות', 'בית הספר לא משתתף בתוכנית החניכות. אין נתוני גמר במקור.') : stateBox('info', 'טרם מולא', 'אין לבית הספר נתונים בדוחות המשרד.');
    var hd = function (t) { return interactive ? '<h2 class="section-title">' + esc(t) + '</h2>' : '<h3 class="sum-sub">' + esc(t) + '</h3>'; };
    var h = gmarOnly ? '' : hd('חניכות לאורך השנים');
    if (gmarOnly) h += '';
    else if (sc.noChanichut) h +=stateBox('info', 'לא בחניכות', 'בית הספר לא משתתף בתוכנית החניכות.');
    else if (!cys.length && !lv) h += '<p class="small muted">אין נתוני חניכות בדוח המשרד.</p>';
    else {
      h += chanYears(by, lv);
      if (interactive && cys.length) {
        var withMeg = cys.filter(function (y) { var d = by.chanichut[y].data; return Array.isArray(d.megamot) && d.megamot.length; });
        if (withMeg.length) {
          if (withMeg.indexOf(RS.y) < 0) RS.y = withMeg[withMeg.length - 1];
          h += '<details class="grp rs-meg"><summary>פירוט לפי מגמה<span class="c">שנה אחת בכל פעם</span></summary><div class="in">' +
            '<div class="ctrl"><div class="seg" role="group" aria-label="שנה">' + withMeg.map(function (y) { return '<button type="button" data-rsy="' + esc(y) + '"' + (y === RS.y ? ' class="on"' : '') + '>' + hy(y) + '</button>'; }).join('') + '</div></div>' +
            '<div id="rsMeg">' + megTable(by.chanichut[RS.y]) + '</div></div></details>';
        }
      }
    }
    if (!gmarOnly) h += hd('גמר לאורך השנים');
    if (!gys.length && !gmarOnly) h += '<p class="small muted">אין נתוני גמר בדוחות המשרד.</p>';
    else {
      h += rsTable(['לומדים', 'נבחנים', 'זכאים', '% זכאות', '% זכאות בדומים', 'ממוצע ציונים', '% ציון 60 ומעלה'], rsYears(gys, 5782, 5786).map(function (y) {
        var z = by.zakaut[y] ? by.zakaut[y].data : {}, g = by.grades[y] ? by.grades[y].data : {};
        return '<tr><th>' + hy(y) + (edn(z) || edn(g)) + '</th>' + rsCell(z.lomdim) + rsCell(z.nivchanim) + rsCell(z.zakaim) + rsCell(z.pct, 'p').replace('class="n"', 'class="n ' + gmarCls(z.pct, gmarSim(sc.sector, y)) + '"') + rsCell(gmarSim(sc.sector, y), 'p') + rsCell(g.avg, 'd') + rsCell(g.p60, 'p') + '</tr>';
      }));
      h += '<p class="src rs-src">מקור: ' + rsSrc(by, 'zakaut', 'לומדים בפעולות מסיימות, נבחנים וזכאים לתעודת גמר; % זכאות = זכאים מתוך לומדים; דומים = כל הזכאים מתוך כל הלומדים בבתי הספר באותו מגזר') + '. ' + rsSrc(by, 'grades', 'ממוצע הציונים ואחוז הציונים 60 ומעלה') + '.</p>';
    }
    return h;
  }
  function edStarts(p, pre) { return !pre || pre.every(function (t, i) { return p[i] === t; }); }
  function edHas(d, pre) { return ((d && d._ed) || []).some(function (e) { return edStarts(e.path, pre); }); }
  function edBy(e) { return esc(e.name) + ' · <span class="n">' + fmtDate(e.at) + '</span>' + (e.note ? ' · ' + esc(e.note) : ''); }
  function edn(d, pre) {
    var l = ((d && d._ed) || []).filter(function (e) { return edStarts(e.path, pre); }).sort(function (a, b) { return a.at < b.at ? -1 : 1; }), e = l.pop();
    return e ? ' <span class="edn">' + (e.op === 'del' ? 'נמחק' : 'נערך') + ' · ' + edBy(e) + '</span>' : '';
  }
  function edLoose(ch, can) {
    if (!ch) return;
    (ch.loose || []).forEach(function (e) {
      var row = (ch.rows || []).filter(function (x) { return x.sub === e.sub; })[0];
      if (!row || !row.data) return;
      if (e.op === 'del') {
        ch.rows = ch.rows.filter(function (x) { return x !== row; });
        if (can && !(ch.removed || []).some(function (x) { return x.id === e.id; })) ch.removed = (ch.removed || []).concat({ id: e.id, name: e.name, at: e.at, note: e.note || '', was: row.data.text, year: '', sub: e.sub });
      } else {
        var o = { id: e.id, name: e.name, at: e.at, note: e.note, op: 'set', path: ['text'] };
        if (can) o.was = row.data.text;
        row.data.text = e.val; row.data._ed = row.ed = [o];
      }
    });
  }
  return { dashRow: dashRow, redTags: redTags, splitRed: splitRed, renderRasmi: renderRasmi, stateBox: stateBox, fmtDate: fmtDate, esc: esc, hy: hy, metricsSlide: metricsSlide, cleanSchool: cleanSchool, ic: ic };
})();
