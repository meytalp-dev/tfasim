/* המסע לפעילות המושלמת — הסדנה של מיטל בכנס בני ובנות השירות 16.12.26.
   נטען בדף המלווה (melave.html), בשלב kartis. משתמש ב-MACH (machollel.js) בתחנה 1 ולכרטיס בתחנה 5.
   BRICHA.mount(el, {me, pid, post, toast})
   המצב נשמר ב-localStorage ('sherut-bricha'), כי בטלפון יוצאים ל-Gemini ול-Canva וחוזרים.
   קוד מנחה (MASTER) מאשר כל תחנה — רק למיטל.
   המעטפת החזותית (תמונה זזה, ניצוצות, הטיה, כנפיים בתלת-ממד, אותיות) מבוססת על gpt-shell-source.html.
   תמונות: bricha-img/. אם 5-yetzia.jpg חסרה — מוצגת תמונת הכניסה. */
(function () {
  'use strict';
  var KEY = 'sherut-bricha', MKEY = 'machollel-v1';
  var MASTER = '1612';
  /* להשלים אחרי שמיטל יוצרת את התבנית ב-Canva */
  var CANVA_TEMPLATE = window.BRICHA_CANVA || '';
  var CANVA_CODE = window.BRICHA_CODE || 'כלנית';
  var GEMINI = 'https://gemini.google.com/app';
  var IMG = 'bricha-img/', SCENES = ['0-knisa', '1-peilut', '2-tavnit', '3-hazmana', '4-barcode', '5-yetzia', '5-yetzia'];
  var TEAMS = [['כלנית', '#FF4D6D'], ['רקפת', '#FF5FD2'], ['נרקיס', '#FFC83D'], ['חרצית', '#38E07B'], ['סביון', '#38B6FF']];
  var NEON = ['#FF4D6D', '#FF5FD2', '#FFC83D', '#38E07B', '#38B6FF'];
  var TRAVEL = 2000, UNLOCK = 800;

  var CSS =
    'body.br-on{background:#070b24}' +
    'body.br-on main{max-width:560px;padding:0 14px 20px}' +
    'body.br-on footer{color:#7f8cc0;position:relative}body.br-on footer .credit{color:#5d6898}body.br-on .help{color:#9fb0e8}' +
    /* הבמה: תמונה קבועה מאחורי התוכן, התקרבות איטית, הטיה וניצוצות */
    '.br-stage{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:#070b24}' +
    '.br-sky{position:absolute;left:0;right:0;top:0;height:62vh;overflow:hidden;background:#070b24}' +
    '.br-stage.intro .br-sky{height:84vh}' +
    '.br-tilt{position:absolute;inset:-3%;transition:transform .38s ease-out;transform:translate(var(--x,0),var(--y,0))}' +
    '.br-sky img{width:100%;height:100%;object-fit:cover;object-position:50% 35%;animation:brZoom 22s ease-in-out infinite alternate;display:block}' +
    '@keyframes brZoom{to{transform:scale(1.105)}}' +
    '.br-sky::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(3,4,27,.55),transparent 24%,transparent 46%,rgba(7,11,36,.75) 74%,#070b24 99%)}' +
    '.br-stage canvas{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:screen}' +
    '.br-stage.flying .br-sky{animation:brFly ' + TRAVEL + 'ms both}' +
    '@keyframes brFly{0%,14%{transform:scale(.78);filter:brightness(.4)}72%{filter:brightness(1.24)}to{transform:scale(1)}}' +
    /* התוכן */
    '.br{position:relative;color:#EAF0FF;font-size:17px;text-align:start}' +
    '.br-space{height:30vh}.br-space.intro{height:44vh}' +
    '.br-snd{position:absolute;top:12px;left:0;width:44px;height:44px;border-radius:50%;border:1px solid rgba(200,218,255,.26);background:rgba(18,25,55,.74);' +
      '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#EAF0FF;display:grid;place-items:center;cursor:pointer;padding:0;z-index:2}' +
    '.br-snd svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}' +
    '.br h1.br-title{position:relative;isolation:isolate;padding:0;font-family:"Frank Ruhl Libre",serif;font-weight:900;font-size:2.7rem;line-height:1.12;text-align:center;margin:0 0 6px;color:#ffce69;' +
      'filter:drop-shadow(0 3px 1px #c27b22) drop-shadow(0 6px 14px #070b24)}' +
    '.br h1.br-title.md{font-size:2.15rem}' +
    '.br-title span{background:linear-gradient(170deg,#fff4c4 18%,#ffce69 59%,#c27b22 104%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
    '.br-title::after{content:attr(aria-label);position:absolute;inset:0;color:transparent;' +
      'background:linear-gradient(115deg,transparent 43%,#fffaff,transparent 57%) 120% 0/350% 100%;-webkit-background-clip:text;background-clip:text;animation:brShine 5.5s infinite}' +
    '@keyframes brShine{0%,35%{background-position:120% 0}65%,100%{background-position:-20% 0}}' +
    '.br-crest{display:flex;align-items:center;justify-content:center;gap:15px;color:#ffce69;filter:drop-shadow(0 0 9px #ffaf3855);margin-bottom:12px}' +
    '.br-crest::before,.br-crest::after{content:"";height:1px;width:clamp(55px,18vw,120px);background:linear-gradient(90deg,#ffce69,transparent)}' +
    '.br-crest::after{transform:scaleX(-1)}' +
    '.br-badge{width:46px;height:46px;border:1px solid #ffce69;border-radius:9px;transform:rotate(45deg);display:grid;place-items:center;background:rgba(18,25,55,.74);box-shadow:inset 0 0 15px #ffaf3855}' +
    '.br-badge svg{transform:rotate(-45deg);width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}' +
    '.br-kick{text-align:center;color:#fff4c4;font-weight:500;font-size:.95rem;margin:0 0 2px;text-shadow:0 2px 7px #070b24}' +
    '.br-story{font-size:1.2rem;line-height:1.5;text-align:center;margin:8px 0 10px;text-shadow:0 2px 7px #070b24}' +
    '.br p{margin:0 0 10px}' +
    '.br .mute{color:#c3cbe2}' +
    '.br b{color:#FFE3A0}' +
    '.br .btn{border-radius:16px;padding:15px 22px;font-weight:700;font-size:1.08rem;color:#261507;min-height:52px;' +
      'background:linear-gradient(170deg,#fff4c4,#ffce69 56%,#c27b22 125%);border:1px solid #fff4c4;box-shadow:inset 0 -3px #c27b22,0 4px 26px #ffaf3855}' +
    '.br .btn:active{transform:scale(.96)}' +
    '.br .btn.ghost{background:rgba(18,25,55,.74);color:#EAF0FF;border:1px solid rgba(200,218,255,.3);box-shadow:none}' +
    '.br .btn.go{width:100%;min-height:60px;font-size:1.4rem;border-radius:19px}' +
    '.br .row{display:flex;gap:12px;flex-wrap:wrap;margin-top:16px}.br .row .btn{flex:1 1 160px}' +
    '.br .l{display:block;font-weight:700;margin:16px 0 8px;color:#EAF0FF}' +
    '.br .inp{width:100%;padding:13px 14px;border-radius:12px;border:1.5px solid rgba(170,185,255,.35);background:#fff;color:#1b1f3a;font-size:1rem}' +
    '.br .err{color:#FF9DB0;font-size:.9rem;min-height:1.2em;margin-top:6px}' +
    /* מפת המסע: חמש תחנות על שביל זוהר */
    '.br-map{position:relative;display:flex;justify-content:space-between;align-items:center;margin:0 6px 14px;direction:rtl}' +
    '.br-map::before{content:"";position:absolute;inset-inline:18px;top:50%;height:2px;background:rgba(195,203,226,.22)}' +
    '.br-map .lit{position:absolute;inset-inline-start:18px;top:50%;height:2px;background:linear-gradient(270deg,#ffce69,#fff4c4);box-shadow:0 0 10px #ffce69;transform:translateY(-.5px)}' +
    '.br-node{position:relative;width:44px;height:44px;border-radius:50%;border:2px solid var(--c);display:grid;place-items:center;color:var(--c);' +
      'background:#0b1036;opacity:.42;font-weight:800}' +
    '.br-node svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '.br-node.here{opacity:1;color:#fff;box-shadow:0 0 14px var(--c),inset 0 0 12px var(--c);animation:brPulse 1.6s infinite alternate}' +
    '.br-node.past{opacity:1;background:var(--c);color:#070b24;box-shadow:0 0 16px var(--c)}' +
    '@keyframes brPulse{to{box-shadow:0 0 26px var(--c),inset 0 0 18px var(--c);transform:scale(1.1)}}' +
    /* כרטיסים */
    '.br-goal{border:1px solid rgba(255,206,105,.55);background:rgba(255,200,90,.08);border-radius:14px;padding:11px 14px;margin:6px 0 14px;font-size:.98rem;display:flex;gap:10px;align-items:center}' +
    '.br-goal svg{width:28px;height:28px;flex:none;fill:none;stroke:#ffce69;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px #ffaf38)}' +
    '.br-glass{background:rgba(18,25,55,.74);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(200,218,255,.26);border-radius:18px;padding:18px 16px;margin:12px 0;box-shadow:inset 0 1px 1px rgba(200,218,255,.26)}' +
    '.br-step h3{display:flex;align-items:center;gap:10px;margin:6px 0 10px;font-size:1.2rem;line-height:1.3}' +
    '.br-step .n{display:inline-flex;flex:none;width:34px;height:34px;border-radius:50%;align-items:center;justify-content:center;font-weight:900;color:#261507;background:linear-gradient(170deg,#fff4c4,#c27b22)}' +
    '.br-step ol{margin:0;padding-inline-start:22px}.br-step li{margin:7px 0}' +
    '.br-where{display:inline-block;font-size:.78rem;font-weight:800;border-radius:99px;padding:3px 11px;color:#070b24}' +
    '.br-where.g{background:#7FB2FF}.br-where.c{background:#5EF0E0}.br-where.h{background:#ffce69}' +
    '.br-mini{display:flex;gap:5px;justify-content:center;margin:0 0 4px}.br-mini i{width:26px;height:5px;border-radius:9px;background:rgba(170,185,255,.25)}.br-mini i.on{background:#ffce69;box-shadow:0 0 8px #ffce69}' +
    /* אישור התחנה */
    '.br-lock{background:rgba(18,25,55,.82);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid #ffce69;border-radius:18px;padding:18px 16px;margin:14px 0;box-shadow:inset 0 0 20px #ffaf3855}' +
    '.br-lock h3{margin:0 0 6px;display:flex;gap:8px;align-items:center;justify-content:center;font-size:1.15rem;color:#ffce69}' +
    '.br-lock h3 svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '.br-lock.wrong{animation:brShake .51s}' +
    '@keyframes brShake{15%,55%{transform:translateX(8px);border-color:#ff384f;box-shadow:0 0 24px #ff384f}35%,75%{transform:translateX(-7px)}}' +
    '.br-lock.opened{animation:brGlow ' + UNLOCK + 'ms forwards}' +
    '@keyframes brGlow{60%,100%{border-color:#fff4c4;box-shadow:0 0 30px #ffaf38,inset 0 0 36px #ffaf3888}}' +
    '.br-hint{background:none;border:0;color:#7FE3FF;font-weight:700;padding:12px 0 0;cursor:pointer;text-decoration:underline;font:inherit}' +
    '.br-hintbox{background:rgba(127,227,255,.1);border:1px solid rgba(127,227,255,.35);border-radius:12px;padding:11px 13px;font-size:.95rem;margin-top:8px}' +
    '.br-copy{white-space:pre-wrap;background:rgba(255,255,255,.06);border:1px solid rgba(170,185,255,.3);border-radius:12px;padding:11px 13px;font-size:.9rem;margin:8px 0;direction:rtl}' +
    '.br-light{background:#FFFCF5;color:#2b2722;border-radius:18px;padding:16px 14px;margin-top:12px}' +
    '.br-light b{color:inherit}.br-light .mute{color:#7a6f60}.br-light .inp{border-color:#E3D9C6}' +
    '.br-light .btn{box-shadow:inset 0 -3px #c27b22}' +
    '.br-light .btn.ghost{color:#2b2722;border-color:#E3D9C6;background:#fff;box-shadow:none}' +
    '.br-light .err{color:#B3261E}' +
    '.br-teams{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}' +
    '.br-team{border:2px solid var(--c);border-radius:14px;padding:12px 2px;color:var(--c);background:rgba(7,11,36,.5);cursor:pointer;font:inherit;font-weight:800;font-size:.92rem}' +
    '.br-team[aria-pressed="true"]{background:var(--c);color:#070b24;box-shadow:0 0 16px var(--c)}' +
    '.br-check{display:flex;gap:10px;align-items:flex-start;margin:12px 0 0;cursor:pointer;font-weight:700;color:#EAF0FF}.br-check input{width:24px;height:24px;flex:none;accent-color:#38E07B}' +
    '.br-have{list-style:none;padding:0;margin:10px 0}.br-have li{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid rgba(170,185,255,.18)}' +
    '.br-have svg{width:22px;height:22px;flex:none;fill:none;stroke:#38E07B;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}' +
    '.br-have a{color:#7FE3FF;font-weight:700}' +
    '.br-big{font-family:"Frank Ruhl Libre",serif;font-size:4rem;font-weight:900;text-align:center;line-height:1;color:#7FE3FF;text-shadow:0 0 24px rgba(127,227,255,.6)}' +
    '.br-in{animation:brRise .5s ease both}' +
    /* כניסה: האלמנטים עולים אחד אחרי השני, והאותיות מתגלות */
    '.br-enter .br-panel>*{animation:brRise .62s backwards;animation-delay:calc(var(--o,0)*110ms)}' +
    '.br-enter .br-title span{animation:brReveal .62s backwards;animation-delay:calc(var(--o,0)*110ms + var(--i)*45ms)}' +
    '@keyframes brRise{from{opacity:0;transform:translateY(16px)}}' +
    '@keyframes brReveal{from{opacity:0;filter:blur(5px)}}' +
    /* מעבר בין תחנות: התמונה מתפצלת לשתי כנפיים בתלת-ממד, והחלק שנאסף מופיע במרכז */
    '.br-veil{position:fixed;inset:0;z-index:3000;perspective:115vw;direction:ltr;pointer-events:auto}' +
    '.br-leaf{position:absolute;top:0;bottom:0;left:0;width:50%;overflow:hidden;background:#070b24;transform-origin:left;animation:brSwing ' + TRAVEL + 'ms both;--turn:-94deg}' +
    '.br-leaf.r{left:50%;transform-origin:right;--turn:94deg}' +
    '.br-lp{position:absolute;top:0;bottom:0;left:0;width:200%}' +
    '.br-leaf.r .br-lp{left:-100%}' +
    '.br-leaf::after{content:"";position:absolute;top:0;bottom:0;right:0;width:3px;background:#fff4c4;box-shadow:0 0 14px 5px #ffce69,0 0 45px 10px #ffaf3855;animation:brSeam ' + TRAVEL + 'ms both}' +
    '.br-leaf.r::after{left:0;right:auto}' +
    '@keyframes brSeam{from{opacity:0}14%,100%{opacity:1}}' +
    '@keyframes brSwing{0%,14%{transform:rotateY(0)}82%,100%{transform:rotateY(var(--turn)) scale(1.24)}}' +
    '.br-notice{position:absolute;left:0;right:0;top:34%;display:flex;flex-direction:column;align-items:center;gap:14px;direction:rtl;text-align:center;padding:0 18px;animation:brAnnounce ' + TRAVEL + 'ms both}' +
    '.br-notice .orb{width:108px;height:108px;border-radius:50%;display:grid;place-items:center;color:#fff4c4;' +
      'background:radial-gradient(circle,#ffce6966,#ffaf3822 55%,transparent 72%);box-shadow:0 0 60px #ffaf38aa;border:1.5px solid #ffce69}' +
    '.br-notice .orb svg{width:54px;height:54px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 10px #ffce69)}' +
    '.br-notice .t{font:900 clamp(2.1rem,9vw,3.4rem)/1.1 "Frank Ruhl Libre",serif;background:linear-gradient(170deg,#fff4c4 18%,#ffce69 59%,#c27b22 104%);' +
      '-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 1px #c27b22) drop-shadow(0 6px 14px #070b24)}' +
    '.br-notice .s{color:#fff4c4;font-weight:700;font-size:1.1rem;text-shadow:0 2px 8px #070b24}' +
    '@keyframes brAnnounce{0%,20%,100%{opacity:0;transform:scale(.87)}38%,80%{opacity:1;transform:scale(1)}}' +
    /* סוף המסע: חמשת החלקים מתחברים לכרטיס */
    '.br-trophy{position:relative;margin:14px 0;padding:20px 14px 16px;border-radius:20px;border:1.5px solid #ffce69;text-align:center;' +
      'background:radial-gradient(ellipse at 50% 0,#ffce6933,transparent 70%),rgba(18,25,55,.82);animation:brCard 1s 1.6s both}' +
    '@keyframes brCard{from{box-shadow:none}to{box-shadow:0 0 40px #ffaf3877,inset 0 0 30px #ffaf3844}}' +
    '.br-pieces{display:flex;justify-content:center;gap:10px;margin-bottom:12px}' +
    '.br-pc{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:var(--c);color:#070b24;box-shadow:0 0 16px var(--c);' +
      'animation:brJoin 1.1s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--k)*160ms + .3s)}' +
    '.br-pc svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '@keyframes brJoin{from{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(-40deg) scale(.4)}}' +
    '.br-trophy .k{color:#fff4c4;font-size:.9rem;margin:0}' +
    '.br-trophy .nm{font:900 1.6rem/1.2 "Frank Ruhl Libre",serif;color:#ffce69;margin:4px 0 0}' +
    '@media (prefers-reduced-motion:reduce){.br *,.br-stage *,.br-veil *{animation:none!important;transition:none!important}}';

  /* אייקונים בקו */
  var ICO = {
    lock: '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4" y="11" width="16" height="11" rx="3"/><path d="M12 15v3"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m6 12.5 4 4L18 8"/></svg>',
    compass: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h12l-2 4 2 4H5"/></svg>',
    on: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>',
    off: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d="m16 9 6 6m0-6-6 6"/></svg>'
  };
  /* החלק שנאסף בכל תחנה */
  var PIECE = [
    '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M10 9v12"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M14.5 4.5l5 5L10 19H5v-5z"/><path d="M12.5 6.5l5 5"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18v2M18 14h2"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>'
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function norm(s) { return String(s || '').replace(/[\s"'׳״.!,\-]/g, '').toLowerCase(); }
  function copyText(txt, toast) {
    var done = function () { toast && toast('הועתק'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, fb); else fb();
    function fb() { var t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  }
  var isGemLink = function (u) { return /^https:\/\/(gemini\.google\.com\/(share|gem)\/|g\.co\/gemini\/share\/)\S+$/i.test(u); };
  var isCanvaLink = function (u) { return /^https:\/\/(www\.)?(canva\.com\/design\/|canva\.link\/)\S+$/i.test(u); };
  var reduced = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function imgPrompt(ev) {
    return 'צור איור צבעוני ושמח ל' + (ev || 'אירוע') + ' בבית ספר תיכון, בסגנון איור שטוח ונקי, עם רקע בהיר.\n' +
      'בלי טקסט ובלי אותיות בתמונה. תמונה מרובעת.';
  }
  var M = [
    { t: 'מעבדת הרעיונות', p: 'הרעיון', goal: 'פעילות מוכנה לאירוע שלך, שנבנתה ב-Gemini, עם כל החומרים.' },
    { t: 'סטודיו התבניות', p: 'התבנית', goal: 'עותק משלך של תבנית ההזמנה ב-Canva.' },
    { t: 'האטלייה', p: 'העיצוב', goal: 'הזמנה לאירוע שלך, עם איור שאף אחד עוד לא ראה.' },
    { t: 'חדר הפורטל', p: 'הקוד שמחבר', goal: 'ברקוד על ההזמנה, שמוביל ישר לפעילות.' },
    { t: 'הבמה', p: 'הפעילות במאגר', goal: 'ההזמנה בטלפון, והפעילות במאגר של בני ובנות השירות.' }
  ];

  function mount(el, o) {
    o = o || {};
    if (!document.getElementById('br-css')) { var st = document.createElement('style'); st.id = 'br-css'; st.textContent = CSS; document.head.appendChild(st); }
    var S = load(KEY, { m: 0, st: 0 });
    if (S.snd == null) S.snd = true;
    function save() { store(KEY, S); }
    function $(id) { return el.querySelector('#' + id); }
    function top() { window.scrollTo(0, 0); }
    function progress(m) {
      if (!o.post) return;
      o.post({ a: 'bricha', pid: o.pid || '', name: (o.me || {}).name || '', school: (o.me || {}).school || '', team: S.team || '', m: m }).catch(function () {});
    }

    /* ---- הבמה: תמונה, ניצוצות והטיה. יושבת ליד el, ונמחקת יחד איתו כשהדף המלווה עובר שלב ---- */
    var stage = document.createElement('div');
    stage.className = 'br-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<div class="br-sky"><div class="br-tilt"><img alt=""></div></div><canvas></canvas>';
    el.parentNode.insertBefore(stage, el);
    var shown = -1;
    function sky(n) {
      var img = stage.querySelector('.br-sky img');
      stage.classList.toggle('intro', n === 0);
      if (shown === n) return;
      shown = n;
      img.onerror = function () { img.onerror = null; img.src = IMG + SCENES[0] + '.jpg'; };
      img.src = IMG + SCENES[n] + '.jpg';
      if (n < 6) new Image().src = IMG + SCENES[n + 1] + '.jpg';
    }

    function tilt(x, y) {
      if (reduced.matches || !stage.isConnected) return;
      var c = function (a) { return Math.max(-1, Math.min(1, a)); };
      stage.style.setProperty('--x', c(x) * 1.6 + '%');
      stage.style.setProperty('--y', c(y) * 1.6 + '%');
    }
    var origin = null;
    function onMove(e) { if (e.pointerType === 'mouse') tilt(1 - 2 * e.clientX / innerWidth, 1 - 2 * e.clientY / innerHeight); }
    function onTurn(e) {
      if (e.gamma == null || e.beta == null) return;
      origin = origin || [e.gamma, e.beta];
      tilt((origin[0] - e.gamma) / 22, (origin[1] - e.beta) / 24);
    }
    addEventListener('pointermove', onMove);
    function sensors() {
      if (reduced.matches || !window.DeviceOrientationEvent) return;
      var D = window.DeviceOrientationEvent;
      if (D.requestPermission) D.requestPermission().then(function (r) { if (r === 'granted') addEventListener('deviceorientation', onTurn); }).catch(function () {});
      else addEventListener('deviceorientation', onTurn);
    }
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) el.addEventListener('click', sensors, { once: true });
    else sensors();

    /* ניצוצות: קצב מוגבל, נעצרים כשהלשונית מוסתרת או כשהבמה הוסרה */
    var canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d'), parts = [], last = 0;
    function resize() {
      canvas.width = innerWidth; canvas.height = innerHeight; origin = null;
      var pal = ['#ffce69', '#fff4c4', '#38B6FF', '#FF5FD2', '#fff4c4'];
      parts = [];
      for (var i = 0, n = Math.min(96, Math.ceil(innerWidth / 8)); i < n; i++) parts.push({ x: Math.random(), y: Math.random(), ph: Math.random(), sz: .6 + Math.random() * 1.4, c: pal[i % 5] });
    }
    function sparkle(t) {
      if (!stage.isConnected) { removeEventListener('pointermove', onMove); removeEventListener('deviceorientation', onTurn); removeEventListener('resize', resize); return; }
      requestAnimationFrame(sparkle);
      if (document.hidden || reduced.matches || t - last < 33) return;
      last = t;
      var w = canvas.width, h = canvas.height * (stage.classList.contains('intro') ? .77 : .55);
      ctx.clearRect(0, 0, w, canvas.height);
      parts.forEach(function (p) {
        var ph = (p.ph + t / 5900 * p.sz * .5) % 1;
        var x = w * p.x + Math.sin(ph * 6.28) * 13, y = h * (p.y * .8 + .2 - ph * .2);
        ctx.globalAlpha = Math.pow(Math.sin(ph * Math.PI), 2);
        ctx.fillStyle = ctx.shadowColor = p.c; ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.arc(x, y, p.sz, 0, 2 * Math.PI); ctx.fill();
        if (p.sz > 1.75) { ctx.fillRect(x - .45, y - 5, 1, 10); ctx.fillRect(x - 4, y - .45, 8, 1); }
      });
    }
    addEventListener('resize', resize);
    resize(); requestAnimationFrame(sparkle);

    /* צליל: שלושה צלילים עולים עם התקפה רכה (WebAudio, בלי קבצים) */
    var audio = null;
    function prepareAudio() {
      if (!S.snd) return;
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume().catch(function () {}); } catch (e) {}
    }
    function chime() {
      if (!audio || !S.snd) return;
      var s = .89;
      [293.66, 440, 587.33, 880].forEach(function (hz, i) {
        var n = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * s * .12;
        n.frequency.setValueAtTime(hz, t);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + s * .025); g.gain.exponentialRampToValueAtTime(.0001, t + s * .72);
        n.connect(g); g.connect(audio.destination); n.start(t); n.stop(t + s * .75);
      });
    }

    /* ---- מבנה המסך ---- */
    function scene(n, inner) {
      sky(Math.min(n, 6));
      return '<div class="br">' +
        '<button class="br-snd" type="button" id="snd" aria-label="צליל" aria-pressed="' + !!S.snd + '">' + (S.snd ? ICO.on : ICO.off) + '</button>' +
        '<div class="br-space' + (n === 0 ? ' intro' : '') + '"></div><div class="br-panel">' + inner + '</div></div>';
    }
    function title(t, cls) { return '<h1 class="br-title' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</h1>'; }
    function map(cur) {
      var lit = Math.max(0, Math.min(4, cur - 1));
      return '<div class="br-map" role="img" aria-label="' + (cur > 5 ? 'כל התחנות הושלמו' : 'תחנה ' + cur + ' מתוך 5') + '">' +
        '<span class="lit" style="width:calc((100% - 36px) * ' + (lit / 4) + ')"></span>' +
        [1, 2, 3, 4, 5].map(function (i) {
          var cls = i < cur ? 'past' : i === cur ? 'here' : '';
          return '<div class="br-node ' + cls + '" style="--c:' + NEON[i - 1] + '">' + (i < cur ? PIECE[i - 1] : i) + '</div>';
        }).join('') + '</div>';
    }
    function head(i) {
      var m = M[i - 1];
      return map(i) + '<p class="br-kick">תחנה ' + i + ' מתוך 5</p>' + title(m.t, 'md') +
        '<div class="br-goal">' + PIECE[i - 1] + '<span><b>החלק שתאספי כאן: ' + esc(m.p) + '.</b> ' + esc(m.goal) + '</span></div>';
    }
    function mini(i, n) { var h = '<div class="br-mini" aria-label="צעד ' + (i + 1) + ' מתוך ' + n + '">'; for (var k = 0; k < n; k++) h += '<i' + (k <= i ? ' class="on"' : '') + '></i>'; return h + '</div>'; }
    function stepBox(i, n, w, h, body) {
      return mini(i, n) + '<div class="br-glass br-step br-in"><span class="br-where ' + w + '">' + ({ g: 'ב-Gemini', c: 'ב-Canva', h: 'כאן בדף' }[w]) + '</span>' +
        '<h3><span class="n">' + (i + 1) + '</span>' + h + '</h3>' + body + '</div>';
    }
    /* צעדים: מוצג צעד אחד בכל פעם. S.st = הצעד הנוכחי בתחנה */
    function steps(list) {
      var i = Math.min(S.st || 0, list.length - 1), s = list[i];
      var h = stepBox(i, list.length, s.w, s.h, s.b) +
        '<div class="row">' + (i ? '<button class="btn ghost" type="button" id="sp">הצעד הקודם</button>' : '') +
        (i < list.length - 1 ? '<button class="btn" type="button" id="sn">עשיתי, לצעד הבא</button>' : '') + '</div>';
      return { html: h, last: i === list.length - 1, bind: function () {
        if ($('sp')) $('sp').onclick = function () { S.st = i - 1; save(); draw(); top(); };
        if ($('sn')) $('sn').onclick = function () { if (s.guard && !s.guard()) return; S.st = i + 1; save(); draw(); top(); };
        if (s.bind) s.bind();
      } };
    }
    function lock(n, text, hint, inputHtml) {
      return '<div class="br-lock br-in" id="lkb"><h3>' + ICO.lock + '<span id="lkt">אישור תחנה ' + n + '</span></h3><p>' + text + '</p>' + inputHtml +
        '<div class="err" id="le" role="alert"></div><button class="btn" type="button" id="lk" style="width:100%;margin-top:10px">אישור התחנה</button>' +
        '<button class="br-hint" type="button" id="lh">נתקעתי</button><div class="br-hintbox" id="lhb" hidden>' + hint + '<br><br>עדיין תקועה? הרימי יד, ומיטל מגיעה.</div></div>';
    }
    function bindLock(check) {
      $('lh').onclick = function () { $('lhb').hidden = !$('lhb').hidden; };
      $('lk').onclick = function () {
        var v = ($('li') || {}).value || '';
        if (norm(v) === MASTER) return pass();
        var er = check(v.trim()); $('le').textContent = er || '';
        if (!er) return pass();
        var b = $('lkb'); b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      };
    }

    /* מעבר: אישור זהוב, התמונה מתפצלת לכנפיים, החלק שנאסף מופיע, והתחנה הבאה מתקרבת */
    var busy = false;
    function travel(from, to) {
      if (busy) return; busy = true;
      prepareAudio();
      var b = $('lkb');
      if (b) { b.classList.remove('wrong'); b.classList.add('opened'); var tt = $('lkt'); if (tt) tt.textContent = 'התחנה אושרה'; }
      setTimeout(function () {
        if (!reduced.matches) {
          var cur = stage.querySelector('.br-sky'), img = cur.querySelector('img');
          var zoom = getComputedStyle(img).transform, h = getComputedStyle(cur).height;
          var veil = document.createElement('div'); veil.className = 'br-veil'; veil.setAttribute('aria-hidden', 'true');
          ['l', 'r'].forEach(function (side) {
            var leaf = document.createElement('div'); leaf.className = 'br-leaf ' + side;
            var lp = document.createElement('div'); lp.className = 'br-lp';
            var copy = cur.cloneNode(true); copy.style.height = h;
            var ci = copy.querySelector('img'); ci.style.animation = 'none'; ci.style.transform = zoom;
            lp.appendChild(copy); leaf.appendChild(lp); veil.appendChild(leaf);
          });
          if (from > 0) veil.insertAdjacentHTML('beforeend', '<div class="br-notice"><div class="orb">' + PIECE[from - 1] + '</div>' +
            '<div class="t">' + (from < 5 ? 'אספת את ' + esc(M[from - 1].p) + '!' : 'הגעת ליעד!') + '</div>' +
            '<div class="s">' + (from < 5 ? 'ממשיכות לתחנה ' + to + ': ' + esc(M[to - 1].t) : 'הפעילות המושלמת שלך מוכנה') + '</div></div>');
          document.body.appendChild(veil);
          setTimeout(function () { veil.remove(); }, TRAVEL);
        }
        el.style.visibility = 'hidden'; top();
        sky(Math.min(to, 6));
        stage.classList.remove('flying'); void stage.offsetWidth; stage.classList.add('flying');
        if (from > 0) chime();
        setTimeout(function () {
          stage.classList.remove('flying'); el.style.visibility = ''; busy = false; draw(); top();
        }, reduced.matches ? 250 : TRAVEL);
      }, from > 0 && b ? (reduced.matches ? 250 : UNLOCK) : 0);
    }
    function pass() {
      var m = S.m; S.m = m + 1; S.st = 0; S['t' + m] = Date.now(); save(); progress(m);
      travel(m, m + 1);
    }

    /* ---- נקודת היציאה ---- */
    function vIntro() {
      el.innerHTML = scene(0,
        '<p class="br-kick">כנס בני ובנות השירות · הסדנה של מיטל</p>' +
        '<div class="br-crest"><div class="br-badge">' + ICO.compass + '</div></div>' +
        title('המסע לפעילות המושלמת') +
        '<p class="br-story">יש לך אירוע בבית הספר, והוא צריך פעילות שכולם יזכרו.</p>' +
        '<p style="text-align:center">5 תחנות בדרך, ובכל תחנה אוספים חלק אחד. בסוף המסע יש לך <b>פעילות מוכנה</b>, <b>הזמנה מעוצבת</b> וכרטיס במאגר, לאירוע אמיתי שלך.</p>' +
        '<div class="br-glass">' +
        '<label class="l" for="ev" style="margin-top:0">איזה אירוע את מכינה?</label><input class="inp" id="ev" maxlength="50" placeholder="למשל: ט״ו בשבט, פורים, יום המשפחה" value="' + esc(S.ev || '') + '">' +
        '<div class="l">באיזו שלישייה את?</div><div class="br-teams" id="tm">' + TEAMS.map(function (t) {
          return '<button type="button" class="br-team" style="--c:' + t[1] + '" aria-pressed="' + (S.team === t[0]) + '">' + t[0] + '</button>';
        }).join('') + '</div>' +
        '<p class="mute" style="font-size:.9rem;margin:12px 0 0">בשלישייה חושבות ומתייעצות ביחד. כל אחת בונה בטלפון שלה.</p></div>' +
        '<div class="br-goal">' + ICO.flag + '<span><b>לפני שיוצאות:</b> Gemini ו-Canva מותקנים בטלפון ומחוברים לחשבון Google שלך.</span></div>' +
        '<div class="err" id="ie" role="alert"></div><button class="btn go" type="button" id="go">יוצאות לדרך</button>');
      $('tm').onclick = function (e) { var b = e.target.closest('.br-team'); if (!b) return; S.team = b.textContent; this.querySelectorAll('.br-team').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); save(); };
      $('go').onclick = function () {
        S.ev = $('ev').value.trim();
        var er = !S.ev ? 'כתבי איזה אירוע את מכינה.' : !S.team ? 'בחרי שלישייה.' : ''; $('ie').textContent = er; if (er) return;
        /* מחולל נקי, עם הנושא והאירוע כבר בפנים: מתחילים מהשאלה השנייה */
        store(MKEY, { step: 1, qi: 1, a: { topic: 'חג ומועד', topicFree: S.ev } });
        S.m = 1; S.st = 0; S.t0 = Date.now(); save(); progress(0); travel(0, 1);
      };
    }

    /* ---- תחנה 1: הרעיון (המחולל) ---- */
    function machOpts() {
      return { post: o.post, school: (o.me || {}).school, authors: (o.me || {}).name, toast: o.toast,
        nextLabel: 'קיבלתי פעילות מ-Gemini', onNext: function () { S.st = 2; save(); draw(); top(); } };
    }
    function v1() {
      var mk = load(MKEY, {});
      if ((S.st || 0) === 0 && mk.step !== 2) {
        el.innerHTML = scene(1, head(1) + stepBox(0, 3, 'h', 'עוני על השאלות', '<p>הנושא והאירוע כבר מולאו. עני על השאלות על הכיתה, אחת אחרי השנייה, ובסוף לחצי <b>צרו לי פרומפט</b>.</p>') +
          '<div class="br-light" id="mc"></div>');
        window.MACH.mount($('mc'), machOpts());
        var obs = new MutationObserver(function () { if (load(MKEY, {}).step === 2) { obs.disconnect(); S.st = 1; save(); draw(); top(); } });
        obs.observe($('mc'), { childList: true });
        return;
      }
      if ((S.st || 0) <= 1) {
        el.innerHTML = scene(1, head(1) + stepBox(1, 3, 'g', 'בונות את הפעילות ב-Gemini',
          '<ol><li>לחצי <b>העתיקו את הפרומפט</b>, ואז <b>פתחו את Gemini</b>.</li><li>ב-Gemini לחצי על <b>כלים</b> ובחרי <b>Canvas</b>.</li><li>הדביקי ושלחי. חכי עד ש-Gemini מסיים.</li><li>רוצה שינוי? כתבי לו, למשל "תקצר את החוקים".</li></ol>' +
          '<p class="mute" style="margin-top:8px">אחר כך חוזרים לכאן. הדף זוכר איפה עצרת.</p>') +
          '<div class="br-light" id="mc"></div>');
        window.MACH.mount($('mc'), machOpts());
        return;
      }
      el.innerHTML = scene(1, head(1) + mini(2, 3) +
        lock(1, 'בסוף התשובה של Gemini יש שתי שורות: <b>שם הפעילות</b> ו<b>תקציר למאגר</b>. העתיקי אותן והדביקי כאן.',
          'לא מוצאת את השורות? כתבי ל-Gemini: "כתוב שוב רק את שם הפעילות ואת התקציר למאגר". אחר כך לחיצה ארוכה על התשובה, העתקה, והדבקה כאן.',
          '<textarea class="inp" id="li" placeholder="שם הפעילות: ...&#10;תקציר למאגר: ..." style="min-height:96px"></textarea>') +
        '<button class="btn ghost" type="button" id="bk" style="width:100%">חזרה לפרומפט</button>');
      $('bk').onclick = function () { S.st = 1; save(); draw(); top(); };
      bindLock(function (v) {
        var p = window.MACH.parseTail(v);
        if (!p.title || p.summary.length < 10) return 'לא מצאתי את שתי השורות. ודאי שהעתקת גם את "שם הפעילות" וגם את "תקציר למאגר".';
        var mk2 = load(MKEY, {}); mk2.c = mk2.c || {}; mk2.c.title = p.title; mk2.c.summary = p.summary; store(MKEY, mk2);
        S.title = p.title; save(); return '';
      });
    }

    /* ---- תחנה 2: התבנית ---- */
    function v2() {
      var tpl = CANVA_TEMPLATE ? '<a class="btn" style="width:100%;margin-top:6px" href="' + esc(CANVA_TEMPLATE) + '" target="_blank" rel="noopener">פתיחת התבנית ב-Canva</a>' : '<p class="err">הקישור לתבנית עוד לא הוגדר.</p>';
      var st = steps([
        { w: 'c', h: 'פותחות את התבנית', b: '<p>לחצי על הכפתור. Canva ייפתח עם תבנית ההזמנה.</p>' + tpl + '<p class="mute" style="margin-top:12px">Canva מבקש להתחבר? לחצי <b>המשך עם Google</b>.</p>' },
        { w: 'c', h: 'יוצרות עותק משלך', b: '<p>לחצי על <b>שימוש בתבנית</b>.</p><p>נפתח עותק שהוא רק שלך, ואפשר לשנות בו הכול.</p>' },
        { w: 'c', h: 'מחפשות את מילת הקוד', b: '<p>מאחורי התמונה בהזמנה מסתתרת מילת קוד.</p><p>לחצי פעם אחת על התמונה, ואז גררי אותה הצידה. המילה תתגלה.</p><p class="mute">ככה בדיוק מעצבים: מזיזים, מגדילים, מחליפים.</p>' }
      ]);
      el.innerHTML = scene(2, head(2) + st.html + (st.last ? lock(2, 'מה מילת הקוד שהסתתרה מאחורי התמונה?',
        'לחצי פעם אחת על התמונה וחכי שתופיע סביבה מסגרת. רק אז גררי באצבע אחת. אם הכול זז ביחד, לחצי על מקום ריק ונסי שוב.',
        '<input class="inp" id="li" maxlength="30" autocomplete="off">') : ''));
      st.bind();
      if (st.last) bindLock(function (v) { return norm(v) === norm(CANVA_CODE) ? '' : 'זו לא המילה. גררי את התמונה עוד קצת.'; });
    }

    /* ---- תחנה 3: העיצוב ---- */
    function v3() {
      var ip = imgPrompt(S.ev);
      var st = steps([
        { w: 'c', h: 'כותבות את האירוע', b: '<p>לחצי פעמיים על הכותרת בהזמנה וכתבי: <b>' + esc(S.ev || 'שם האירוע') + '</b>.</p><p>באותה דרך: תאריך, שעה ומקום. עוד לא ידוע? כתבי "בקרוב".</p>' },
        { w: 'g', h: 'מבקשות איור מ-Gemini', b: '<p>העתיקי את הבקשה, פתחי <b>צ׳אט חדש</b> ב-Gemini והדביקי.</p><div class="br-copy">' + esc(ip) + '</div>' +
            '<div class="row" style="margin-top:8px"><button class="btn" type="button" id="cpi">העתקת הבקשה</button><a class="btn ghost" href="' + GEMINI + '" target="_blank" rel="noopener">פתחו את Gemini</a></div>' +
            '<p style="margin-top:12px">לא אהבת? כתבי לו מה לשנות, למשל "יותר צבעוני".</p>',
          bind: function () { $('cpi').onclick = function () { copyText(ip, o.toast); }; } },
        { w: 'g', h: 'שומרות את האיור בטלפון', b: '<p>לחצי על האיור ב-Gemini, ואז על <b>הורדה</b>.</p><p class="mute">באייפון: לחיצה ארוכה על התמונה, ואז <b>שמירה בתמונות</b>.</p>' },
        { w: 'c', h: 'מחליפות את התמונה בהזמנה', b: '<p>חזרי ל-Canva ולחצי על <b>העלאות</b> בתפריט.</p><p>העלי את האיור מהגלריה, וגררי אותו אל התמונה שבהזמנה. התמונה תתחלף.</p>' },
        { w: 'c', h: 'מסדרות ובודקות', b: '<p>אפשר לשנות צבעים וגופן. <b>כל מה שמסומן בכתר קטן הוא בתשלום</b>, ולכן בוחרות רק מה שאין עליו כתר.</p><p>מוכן? לחצי על <b>שיתוף</b>, ואז על <b>העתקת קישור</b>.</p>' }
      ]);
      el.innerHTML = scene(3, head(3) + st.html + (st.last ? lock(3, 'הדביקי כאן את הקישור להזמנה שלך ב-Canva.',
        'ב-Canva: לחצי על <b>שיתוף</b> למעלה, ואז על <b>העתקת קישור</b>. הקישור מתחיל ב-<span dir="ltr">https://www.canva.com</span>.',
        '<input class="inp" id="li" dir="ltr" inputmode="url" placeholder="https://www.canva.com/design/..." value="' + esc(S.canva || '') + '">') : ''));
      st.bind();
      if (st.last) bindLock(function (v) { if (!isCanvaLink(v)) return 'זה לא נראה כמו קישור של Canva. העתיקי שוב מ"שיתוף".'; S.canva = v; save(); return ''; });
    }

    /* ---- תחנה 4: הקוד שמחבר ---- */
    function v4() {
      var st = steps([
        { w: 'g', h: 'מעתיקות קישור לפעילות', b: '<p>חזרי ב-Gemini לצ׳אט של הפעילות. ב-Canvas לחצי על <b>שיתוף</b>, צרי <b>קישור ציבורי</b> והעתיקי אותו.</p>' +
            '<label class="l" for="gl">הדביקי כאן את הקישור</label><input class="inp" id="gl" dir="ltr" inputmode="url" placeholder="https://gemini.google.com/share/..." value="' + esc(S.gem || '') + '"><div class="err" id="ge"></div>',
          bind: function () { $('gl').oninput = function () { S.gem = this.value.trim(); save(); $('ge').textContent = ''; }; },
          guard: function () { if (isGemLink(S.gem || '')) return true; $('ge').textContent = 'הקישור צריך להתחיל ב-https://gemini.google.com/share'; return false; } },
        { w: 'c', h: 'מוסיפות ברקוד להזמנה', b: '<p>ב-Canva לחצי על <b>אפליקציות</b>, חפשי <b>QR</b> ובחרי באפליקציית הברקוד.</p><p>הדביקי את הקישור לפעילות ולחצי <b>יצירת קוד</b>. גררי את הברקוד לפינה של ההזמנה.</p>' +
            '<button class="btn ghost" type="button" id="cpg" style="width:100%;margin-top:6px">העתקת הקישור לפעילות שוב</button>',
          bind: function () { $('cpg').onclick = function () { copyText(S.gem || '', o.toast); }; } },
        { w: 'h', h: 'בודקות שזה עובד', b: '<p>בקשי מחברה בשלישייה לסרוק את הברקוד מהמסך שלך, במצלמה של הטלפון שלה.</p><p>נפתחה לה הפעילות? מצוין.</p>' }
      ]);
      el.innerHTML = scene(4, head(4) + st.html + (st.last ? lock(4, 'סמני שחברה סרקה, ולחצי על אישור.',
        'הברקוד לא נפתח? ודאי שיצרת ב-Gemini <b>קישור ציבורי</b>, ולא העתקת את הכתובת מהדפדפן. הקישור מתחיל ב-<span dir="ltr">https://gemini.google.com/share</span>.',
        '<label class="br-check"><input type="checkbox" id="sc"' + (S.scanned ? ' checked' : '') + '><span>חברה סרקה, והפעילות נפתחה לה</span></label>') : ''));
      st.bind();
      if (st.last) { $('sc').onchange = function () { S.scanned = this.checked; save(); }; bindLock(function () { return S.scanned ? '' : 'סמני קודם שחברה סרקה את הברקוד.'; }); }
    }

    /* ---- תחנה 5: הבמה ---- */
    function v5() {
      if ((S.st || 0) === 0) {
        el.innerHTML = scene(5, head(5) + stepBox(0, 2, 'c', 'שומרות את ההזמנה בטלפון',
          '<p>לחצי על <b>שיתוף</b>, ואז <b>הורדה</b>.</p><p>בחרי <b>PNG</b> לשליחה בוואטסאפ, או <b>PDF</b> להדפסה בבית הספר.</p>') +
          '<button class="btn" style="width:100%;margin-top:6px" type="button" id="sn">ההזמנה בטלפון, לצעד הבא</button>');
        $('sn').onclick = function () { S.st = 1; save(); draw(); top(); };
        return;
      }
      var mk = load(MKEY, {}); mk.step = 3; mk.c = mk.c || {}; if (!mk.c.link && S.gem) mk.c.link = S.gem; store(MKEY, mk);
      el.innerHTML = scene(5, head(5) + stepBox(1, 2, 'h', 'החלק האחרון: הכרטיס למאגר', '<p>השם, התקציר והקישור כבר מולאו. בדקי ולחצי <b>שליחה למאגר</b>.</p>') +
        '<div class="br-light" id="mc"></div>');
      window.MACH.mount($('mc'), { post: o.post, school: (o.me || {}).school, authors: (o.me || {}).name, toast: o.toast,
        onSent: function () { S.m = 5; pass(); } });
    }

    /* ---- הגעת ליעד ---- */
    function vOut() {
      var min = S.t0 && S.t5 ? Math.max(1, Math.round((S.t5 - S.t0) / 60000)) : 0;
      var ck = ICO.check;
      var from = [['-120px', '-160px'], ['90px', '-200px'], ['-60px', '140px'], ['130px', '110px'], ['0', '-240px']];
      el.innerHTML = scene(6, map(6) + title('הגעת ליעד!') + '<p class="br-kick">' + esc(S.ev || '') + '</p>' +
        '<div class="br-trophy"><div class="br-pieces">' + PIECE.map(function (p, k) {
          return '<span class="br-pc" style="--c:' + NEON[k] + ';--k:' + k + ';--dx:' + from[k][0] + ';--dy:' + from[k][1] + '">' + p + '</span>';
        }).join('') + '</div><p class="k">הפעילות המושלמת שלך</p><p class="nm">' + esc(S.title || S.ev || '') + '</p></div>' +
        (min ? '<div class="br-big">' + min + '</div><p style="text-align:center">' + (min === 1 ? 'דקה' : 'דקות') + ', מרעיון ועד פעילות והזמנה מוכנות. בלי לשלם שקל.</p>' : '') +
        '<div class="br-glass"><h3 style="margin:0 0 4px;color:#FFE3A0">מה אספת בדרך</h3><ul class="br-have">' +
        (S.title ? '<li>' + ck + '<span>הפעילות "' + esc(S.title) + '"' + (S.gem ? ' · <a href="' + esc(S.gem) + '" target="_blank" rel="noopener">פתיחה</a>' : '') + '</span></li>' : '') +
        (S.canva ? '<li>' + ck + '<span>ההזמנה ב-Canva · <a href="' + esc(S.canva) + '" target="_blank" rel="noopener">פתיחה</a></span></li>' : '') +
        '<li>' + ck + '<span>כרטיס במאגר, שיעלה לאתר אחרי אישור</span></li></ul></div>' +
        '<p style="text-align:center">בפעם הבאה עושים את אותו הדבר לבד: המחולל נמצא באתר, בכל שעה.</p>' +
        '<div class="row"><a class="btn" href="https://pedagogiamh.co.il/sherut/machollel.html" target="_blank" rel="noopener">המחולל באתר</a><button class="btn ghost" type="button" id="again">מסע חדש לאירוע אחר</button></div>');
      $('again').onclick = function () { if (!confirm('לצאת למסע חדש? מה שבנית נשמר ב-Gemini וב-Canva.')) return; S = { m: 0, st: 0, team: S.team, snd: S.snd }; save(); travel(0, 0); };
    }

    /* אחרי כל ציור: אותיות לכותרת, סדר כניסה, וכפתור הצליל */
    var lastM = -1;
    function decorate() {
      var first = lastM !== S.m; lastM = S.m;
      var br = el.querySelector('.br'); if (!br) return;
      if (first && !reduced.matches) br.classList.add('br-enter');
      var panel = br.querySelector('.br-panel');
      if (panel) [].forEach.call(panel.children, function (c, i) { c.style.setProperty('--o', Math.min(i, 8)); });
      [].forEach.call(br.querySelectorAll('.br-title'), function (h) {
        var t = h.textContent; h.setAttribute('aria-label', t);
        h.innerHTML = Array.from(t).map(function (ch, i) { return '<span aria-hidden="true" style="--i:' + i + '">' + esc(ch) + '</span>'; }).join('');
      });
      var snd = $('snd');
      if (snd) snd.onclick = function () {
        S.snd = !S.snd; save(); this.setAttribute('aria-pressed', S.snd); this.innerHTML = S.snd ? ICO.on : ICO.off;
        if (S.snd) prepareAudio(); else if (audio) audio.suspend().catch(function () {});
      };
    }
    function draw() { ([vIntro, v1, v2, v3, v4, v5, vOut][S.m] || vIntro)(); decorate(); }
    draw();
  }
  window.BRICHA = { mount: mount };
})();
