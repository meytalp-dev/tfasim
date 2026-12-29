// מיפוי צוות · עזרים משותפים לשאלון ולדשבורד
var MIPUI_API = 'https://script.google.com/macros/s/AKfycbw0-QV5XFBSOIhyxShk6z5ZcmhE_paMCZm2tKW6nlpXbFwalyOeQDL5ayQUbsWrmM91/exec';
var MIPUI_BASE = 'https://tfasim.pedagogiamh.co.il/shagririm/mipui/';

/* שני סבבי מיפוי (מיטל, 29.12.26): תחילת השנה, והמיפוי השני מ-25.1.27.
   השרת מחזיר לכל תשובה תאריך d.M בלי שנה, ולכן ההפרדה כאן ובלי שינוי בשרת. נכון לתשפ"ז בלבד.
   אותו תנאי נמצא גם ב-mifgash-07 (נקודת הפתיחה): משנים בשני המקומות. */
var MIPUI_R2 = { d: 25, m: 1, start: '2027-01-25', end: '2027-02-04', endHe: '4.2' };
function mRound(date) {
  var p = String(date || '').split('.'), d = +p[0], m = +p[1];
  return m <= 8 && (m > MIPUI_R2.m || d >= MIPUI_R2.d) ? 2 : 1;
}
function mToday() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); }
function mRoundNow() { return mToday() >= MIPUI_R2.start ? 2 : 1; }

function mEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function mStore(key, val) {
  try {
    if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
    if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val));
  } catch (e) { return null; }
}

// GET עם זמן קצוב. Apps Script לפעמים נתקע 20 שניות במופע חדש, אז מנסים שוב פעם אחת.
function mGet(params, timeoutMs) {
  var qs = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
  var url = MIPUI_API + '?' + qs;
  function once(ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (t) clearTimeout(t); return r.json(); });
  }
  return once(timeoutMs || 25000).catch(function () { return once(30000); });
}

// POST בגוף text/plain כדי שלא תהיה בקשת preflight. השרת מחזיר JSON.
function mPost(body) {
  return fetch(MIPUI_API, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  }).then(function (r) { return r.json(); });
}

function mRid() {
  var a = '';
  var chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  var buf = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(20)) : null;
  for (var i = 0; i < 20; i++) a += chars[(buf ? buf[i] : Math.floor(Math.random() * 256)) % chars.length];
  return a;
}
