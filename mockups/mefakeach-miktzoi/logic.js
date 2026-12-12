/* ============================================================
   הדף האישי של המפקח.ת המקצועי.ת — לוגיקה טהורה (נבדקת ב-node --test test/logic.test.js)
   ============================================================ */
var GRADES = ['ט', 'י', 'יא', 'יב'];
var GRADE_LABEL = { 'ט': 'ט׳', 'י': 'י׳', 'יא': 'י״א', 'יב': 'י״ב' };
var KIND_NAME = {
  program: 'תוכנית לימודים',
  course: 'המלצות לקורס עם תעודה נוספת',
  tour: 'המלצות לסיורים מקצועיים',
  idea: 'רעיונות לשדרוג המקצוע',
  deck: 'מצגת',
  wish: 'הייתי רוצה שיעלה לאתר'
};
var KIND_ORDER = ['program', 'course', 'tour', 'idea', 'deck', 'wish'];   /* השמות לפי רויטל 12.12.26 */
var SUBJECT_NAME = { en: 'אנגלית', math: 'מתמטיקה' };
var MAX_FILE = 20 * 1024 * 1024;
var CHUNK_RAW = 3 * 699050;          // 2,097,150 בתים — כפולה של 3, כדי שחתיכות base64 יתחברו כמחרוזת אחת
var FILE_EXT = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'odp', 'jpg', 'jpeg', 'png', 'zip', 'txt'];
var TITLE_MAX = 140, DESC_MAX = 3000, LINK_MAX = 600;
var TERM_MAX = 80, EXPLAIN_MAX = 300, TERMS_PER_CALL = 60;
/* 12.12.26 (רויטל): המפקח.ת הוא/היא המאשר.ת — מה שמעלים עולה לאתר מיד. true = רק אחרי אישור בדף הניהול */
var REQUIRE_APPROVAL = false;

var ST = { draft: 'טיוטה', pending: 'ממתין', live: 'באתר', rejected: 'לא פורסם', removed: 'הוסר', deleted: 'נמחק' };

function squash_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function clip_(s, n) { s = String(s == null ? '' : s).replace(/\r\n?/g, '\n').trim(); return s.length > n ? s.slice(0, n) : s; }

function supByKey(sups, k) {
  k = String(k || '');
  if (!k) return null;
  for (var i = 0; i < sups.length; i++) if (sups[i].k === k) return sups[i];
  return null;
}

/* "all" או רשימה מופרדת בפסיקים מתוך GRADES; מחזיר '' כשאין בחירה */
function normGrades(g) {
  var arr = Array.isArray(g) ? g : String(g || '').split(',');
  arr = arr.map(squash_).filter(String);
  if (arr.indexOf('all') > -1) return 'all';
  var out = GRADES.filter(function (x) { return arr.indexOf(x) > -1; });
  if (out.length === GRADES.length) return 'all';
  return out.join(',');
}
function gradesText(g) {
  if (!g) return '';
  if (g === 'all') return 'כל השכבות';
  return String(g).split(',').map(function (x) { return GRADE_LABEL[x] || x; }).join(', ');
}

function safeName(s) {
  var n = squash_(s).replace(/[\\\/:*?"<>|]/g, '_');
  return (n || 'file').slice(0, 120);
}
function extOf(name) { var p = String(name || '').split('.'); return p.length > 1 ? p.pop().toLowerCase() : ''; }
function fileOk(name, size) {
  if (FILE_EXT.indexOf(extOf(name)) < 0) return 'type';
  if (!(size > 0)) return 'empty';
  if (size > MAX_FILE) return 'size';
  return '';
}
function chunkCount(size) { return Math.max(1, Math.ceil(size / CHUNK_RAW)); }

function linkOk(s) {
  s = squash_(s);
  if (!s) return '';
  if (s.length > LINK_MAX || !/^https?:\/\/[^\s]+\.[^\s]+/i.test(s)) return null;
  return s;
}

/* מגמות שנבחרו — רק מתוך המגמות של המפקח.ת. "all" = כל המגמות שלו.ה */
function pickMegamot(arr, sup) {
  var mine = sup.megamot || [];
  var a = Array.isArray(arr) ? arr : String(arr || '').split(',');
  a = a.map(squash_).filter(String);
  if (a.indexOf('all') > -1) return mine.slice();
  return mine.filter(function (c) { return a.indexOf(c) > -1; });
}

/* פריט חדש. f = {kind, megamot, grades, title, desc, link, file:{name,size,type}?} */
function cleanItem(f, sup) {
  f = f || {};
  var errors = [];
  var kind = KIND_NAME[f.kind] ? f.kind : '';
  if (!kind) errors.push('kind');
  var megamot = pickMegamot(f.megamot, sup);
  if (!megamot.length) errors.push('megamot');
  var grades = normGrades(f.grades);
  if (!grades) errors.push('grades');
  var title = clip_(squash_(f.title), TITLE_MAX);
  if (title.length < 2) errors.push('title');
  var desc = clip_(f.desc, DESC_MAX);
  var link = linkOk(f.link);
  if (link === null) errors.push('link');
  var file = null;
  if (f.file && f.file.name) {
    var bad = fileOk(f.file.name, Number(f.file.size));
    if (bad) errors.push('file-' + bad);
    else file = { name: safeName(f.file.name), size: Number(f.file.size), type: squash_(f.file.type).slice(0, 120) || 'application/octet-stream' };
  }
  if (!file && !link && kind !== 'idea' && kind !== 'wish' && kind !== 'course' && kind !== 'tour') errors.push('need-file-or-link');
  if (!file && !link && !desc && (kind === 'idea' || kind === 'wish' || kind === 'course' || kind === 'tour')) errors.push('desc');
  return { ok: !errors.length, errors: errors,
           clean: { kind: kind, megamot: megamot.join(','), grades: grades, title: title, desc: desc, link: link || '', file: file } };
}

/* מושגים למילון. list = [{code, subject, term, explain, grade}] */
function cleanTerms(list, sup) {
  var out = [], errors = [];
  (Array.isArray(list) ? list : []).slice(0, TERMS_PER_CALL).forEach(function (t, i) {
    t = t || {};
    var code = squash_(t.code), subject = t.subject === 'en' || t.subject === 'math' ? t.subject : '';
    var term = clip_(squash_(t.term), TERM_MAX), explain = clip_(squash_(t.explain), EXPLAIN_MAX);
    var grade = normGrades(t.grade) || 'all';
    if (!term && !explain) return;                       // שורה ריקה — מדלגים בשקט
    if ((sup.megamot || []).indexOf(code) < 0) { errors.push(i + ':code'); return; }
    if (!subject) { errors.push(i + ':subject'); return; }
    if (!term) { errors.push(i + ':term'); return; }
    out.push({ code: code, subject: subject, term: term, explain: explain, grade: grade });
  });
  return { ok: !errors.length && out.length > 0, errors: out.length ? errors : errors.concat(['empty']), terms: out };
}

/* אותו מושג (בלי הבדל אותיות גדולות/רווחים) באותה מגמה ובאותו מקצוע — כפילות */
function termKey(t) { return [t.code, t.subject, squash_(t.term).toLowerCase()].join('|'); }

function finalStatus() { return REQUIRE_APPROVAL ? ST.pending : ST.live; }

function megNames_(codes, MEG) {
  return String(codes || '').split(',').filter(String).map(function (c) { return MEG[c] || c; });
}

/* מה המפקח.ת רואה בדף שלו.ה */
function myView(sup, items, terms, MEG, urlOf) {
  var mine = items.filter(function (r) { return r.supK === sup.k && r.status !== ST.deleted && r.status !== ST.draft; })
    .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; })
    .map(function (r) {
      return { id: r.id, kind: r.kind, kindName: KIND_NAME[r.kind] || r.kind, title: r.title, desc: r.desc,
               megamot: megNames_(r.megamot, MEG), grades: gradesText(r.grades), link: r.link,
               file: r.fileId ? { name: r.fileName, url: urlOf(r.fileId) } : null,
               status: r.status, note: r.note, createdAt: r.createdAt };
    });
  var myTerms = terms.filter(function (t) { return t.supK === sup.k && t.status !== ST.deleted; })
    .map(function (t) {
      return { id: t.id, code: t.code, megama: MEG[t.code] || t.code, subject: t.subject, term: t.term,
               explain: t.explain, grade: t.grade, status: t.status };
    });
  var cnt = {};
  (sup.megamot || []).forEach(function (c) { var n = MEG[c] || c; cnt[n] = (cnt[n] || 0) + 1; });
  return {
    name: sup.name,
    /* שתי מגמות עם אותו שם (סמלים שונים) — מוסיפים את הסמל כדי שיהיה אפשר להבדיל */
    megamot: (sup.megamot || []).map(function (c) { var n = MEG[c] || c; return { code: c, name: cnt[n] > 1 ? n + ' · סמל ' + c : n }; }),
    kinds: KIND_ORDER.map(function (k) { return { id: k, name: KIND_NAME[k] }; }),
    items: mine, terms: myTerms
  };
}

/* העמוד הציבורי באתר: רק מה שבאתר. בלי שם המפקח.ת ובלי מיילים */
function publicView(items, MEG, urlOf) {
  return items.filter(function (r) { return r.status === ST.live && r.kind !== 'wish'; })
    .sort(function (a, b) { return (a.approvedAt || a.createdAt) < (b.approvedAt || b.createdAt) ? 1 : -1; })
    .map(function (r) {
      return { id: r.id, kind: r.kind, kindName: KIND_NAME[r.kind], title: r.title, desc: r.desc,
               codes: String(r.megamot).split(',').filter(String), megamot: megNames_(r.megamot, MEG),
               grades: gradesText(r.grades), link: r.link,
               file: r.fileId ? { name: r.fileName, url: urlOf(r.fileId) } : null };
    });
}

/* המילון באתר: לפי מגמה, ובתוכה אנגלית ומתמטיקה. כפילויות בין מפקחים מתאחדות */
function milonView(terms, MEG) {
  var by = {}, seen = {};
  terms.filter(function (t) { return t.status === ST.live; }).forEach(function (t) {
    var key = termKey(t);
    if (seen[key]) return;
    seen[key] = 1;
    var m = by[t.code] || (by[t.code] = { code: t.code, name: MEG[t.code] || t.code, en: [], math: [] });
    m[t.subject].push({ term: t.term, explain: t.explain, grade: gradesText(t.grade) });
  });
  return Object.keys(by).map(function (c) {
    var m = by[c];
    m.en.sort(function (a, b) { return a.term.localeCompare(b.term); });
    m.math.sort(function (a, b) { return a.term.localeCompare(b.term, 'he'); });
    return m;
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
}

/* דף האישור של מיטל */
function adminView(items, terms, sups, MEG, urlOf) {
  var names = {}; sups.forEach(function (s) { names[s.k] = s.name; });
  return {
    items: items.filter(function (r) { return r.status !== ST.deleted && r.status !== ST.draft; })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; })
      .map(function (r) {
        return { id: r.id, sup: names[r.supK] || r.supName, kind: r.kind, kindName: KIND_NAME[r.kind], title: r.title,
                 desc: r.desc, megamot: megNames_(r.megamot, MEG), grades: gradesText(r.grades), link: r.link,
                 file: r.fileId ? { name: r.fileName, url: urlOf(r.fileId) } : null,
                 status: r.status, note: r.note, createdAt: r.createdAt };
      }),
    terms: terms.filter(function (t) { return t.status !== ST.deleted; }).map(function (t) {
      return { id: t.id, sup: names[t.supK] || t.supName, megama: MEG[t.code] || t.code, subject: t.subject,
               term: t.term, explain: t.explain, grade: gradesText(t.grade), status: t.status };
    }),
    sups: sups.map(function (s) {
      var it = items.filter(function (r) { return r.supK === s.k && r.status !== ST.deleted && r.status !== ST.draft; }).length;
      var tm = terms.filter(function (t) { return t.supK === s.k && t.status !== ST.deleted; }).length;
      return { name: s.name, k: s.k, email: s.email || '', alt: s.alt || '',
               megamot: (s.megamot || []).map(function (c) { return MEG[c] || c; }), items: it, terms: tm };
    })
  };
}

/* ---------- הסוכן (הצעות למילון) ---------- */
var ASK_HISTORY = 10, ASK_USER_MAX = 600, ASK_ASSIST_MAX = 3000;

function cleanAsk(b, sup, MEG) {
  b = b || {};
  var subject = b.subject === 'en' || b.subject === 'math' ? b.subject : '';
  var code = squash_(b.code);
  var errors = [];
  if (!subject) errors.push('subject');
  if ((sup.megamot || []).indexOf(code) < 0) errors.push('megama');
  var hist = (Array.isArray(b.history) ? b.history : []).filter(function (m) {
    return m && (m.role === 'user' || m.role === 'assistant') && squash_(m.text);
  }).map(function (m) {
    return { role: m.role, text: clip_(m.text, m.role === 'user' ? ASK_USER_MAX : ASK_ASSIST_MAX) };
  }).slice(-ASK_HISTORY);
  if (hist.length && hist[hist.length - 1].role !== 'user') errors.push('history');
  return { ok: !errors.length, errors: errors, subject: subject, code: code, megama: MEG[code] || '',
           grades: normGrades(b.grades) || 'all', history: hist };
}
function askMessages(a) {
  var ctx = 'מקצוע: ' + a.megama + ' (סמל ' + a.code + ')\nשכבות: ' + gradesText(a.grades) + '\nמקצוע: ' + SUBJECT_NAME[a.subject];
  var opening = ctx + '\n\nאני מפקח.ת מקצועי.ת של המקצוע. הצע מושגים שהייתי רוצה שתלמידי המקצוע יצאו איתם ב' +
    SUBJECT_NAME[a.subject] + ', מחוברים למקצוע.' +
    (a.grades !== 'all' ? ' רק לשכבות: ' + gradesText(a.grades) + '.' : '');
  var msgs = a.history.map(function (m) { return { role: m.role, content: m.text }; });
  if (!msgs.length || msgs[0].role === 'assistant') msgs.unshift({ role: 'user', content: opening });
  else msgs[0] = { role: 'user', content: ctx + '\n\n' + msgs[0].content };
  return msgs;
}
function usageCheck(state, day, cid, limitDay, limitUser) {
  var s = state && state.day === day ? state : { day: day, total: 0, per: {} };
  var mine = s.per[cid] || 0;
  if (s.total >= limitDay) return { allowed: false, why: 'day', state: s };
  if (mine >= limitUser) return { allowed: false, why: 'user', state: s };
  var per = {}; for (var k in s.per) per[k] = s.per[k];
  per[cid] = mine + 1;
  return { allowed: true, state: { day: day, total: s.total + 1, per: per } };
}

if (typeof module !== 'undefined') module.exports = {
  GRADES: GRADES, KIND_NAME: KIND_NAME, KIND_ORDER: KIND_ORDER, ST: ST, MAX_FILE: MAX_FILE, CHUNK_RAW: CHUNK_RAW,
  supByKey: supByKey, normGrades: normGrades, gradesText: gradesText, safeName: safeName, fileOk: fileOk,
  chunkCount: chunkCount, linkOk: linkOk, pickMegamot: pickMegamot, cleanItem: cleanItem, cleanTerms: cleanTerms,
  termKey: termKey, finalStatus: finalStatus, myView: myView, publicView: publicView, milonView: milonView,
  adminView: adminView, cleanAsk: cleanAsk, askMessages: askMessages, usageCheck: usageCheck
};
