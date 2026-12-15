/* כפתור "צלמי ושתפי" בדף המלווה: פותח את דף ההעלאה של סרטון הסיכום (tzalmu.html).
   קובץ נפרד כדי שהשינוי ב-melave.html יהיה שורה אחת. המפתח = משתתפות בלבד (תמונות, למשימות). */
(function () {
  'use strict';
  var K = 'uekuj4J2mF19Nv';
  var css = '.tz-fab{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:1400;display:inline-flex;align-items:center;gap:8px;' +
    'padding:11px 16px 11px 18px;border-radius:99px;background:#2F6FB5;color:#fff;font:700 15px/1 Heebo,sans-serif;text-decoration:none;' +
    'box-shadow:0 0 0 3px #fff,0 10px 22px -10px rgba(0,0,0,.45)}' +
    '.tz-fab svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '.tz-fab:active{transform:scale(.97)}' +
    'body{padding-bottom:64px}';
  function add() {
    if (document.querySelector('.tz-fab')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var a = document.createElement('a');
    a.className = 'tz-fab'; a.href = 'tzalmu.html?k=' + K;
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>צלמי ושתפי';
    document.body.appendChild(a);
  }
  // רק אחרי שהמשתתפת מילאה פרטים (בית הספר נכנס לשם הקובץ)
  function has() { try { return !!JSON.parse(localStorage.getItem('sherut-profile') || 'null'); } catch (e) { return false; } }
  function tick() { if (has()) add(); else setTimeout(tick, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
})();
