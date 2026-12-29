/**
 * שגרירי חדשנות טכנולוגית — גרסה 2: המעטפת ועמוד המפגש.
 * האפיון: רויטל\אפיון-מערכת-למידה-שגרירים-v2.md, סעיף 8 (הכרעות 1, 12, 13).
 * המראה:  רויטל\מוקאפ-מערכת-שגרירים-v3.html, תצוגת "מה שרכז רואה".
 *
 * מחליף את home.js כבקר של index.html. מה שעבר משם כמו שהוא:
 *   · renderAttend — בלוק הנוכחות #sh-attend, שורה בשורה. SH_attend לא השתנה.
 *   · כלל הברזל: מצב המפגש (past/now/locked), קישור הזום והשדות החדשים
 *     מגיעים מוכנים מהשרת. כאן לא מחשבים נעילה ולא ממציאים התקדמות.
 *
 * מאיפה מגיעים הנתונים:
 *   SH_auth.ensure()                   → { sid, track, name, school }
 *   ?mode=content&what=list|next       → עשרת המפגשים, כולל slides, slidesEmbed,
 *                                        bridge, hasPage (ממפגש שנפתח ואילך)
 *   ?mode=page&what=step               → השלב החי של המסלול (פולינג 20 שניות,
 *                                        רק כשהמפגש שעל המסך מתקיים היום)
 *   POST pageGet                       → מצב הדף המלווה, לצ'יפ שבפריט הראשון
 *
 * ניווט: #s=4 מפגש · #s=4&p=1 הדף המלווה של המפגש · #v=studio|port|tools|att|enrich.
 * הכתובת נשמרת, ולכן רענון או קישור חוזרים לאותו מקום.
 *
 * פרטיות: אין כאן שם, בית ספר, מייל או מפתח. שמות של אחרים לא מגיעים לדף הזה.
 */
(function (w, d) {
  "use strict";

  var STEP_POLL_MS = 20000;
  /* מפגש שהדף המלווה שלו הוא הלשונית "הדף המלווה" של המצגת החיה (3.10.26, החלטת מיטל:
     דף מלווה אחד במקום אחד). נבנה ב-build_comp01.py (תיקיית _build של מפגשי השגרירים).
     שדות הדף המלווה שבגיליון למפגש הזה הועברו לארכיון ולא מוצגים. */
  var EXT_PAGE = { 1: "mifgash-01/" };
  /* 17.10.26: מפגש 2 — רק במסלול הכלים. 18.10.26: גם במסלול ההובלה (אותו קובץ, לשונית הובלה, ?t=h) */
  EXT_PAGE[2] = "mifgash-02/";
  /* 1.11.26: מפגש 3 א-סינכרוני: דף אחד לשני המסלולים, פרק בתיק ההטמעה. אין מצגת */
  EXT_PAGE[3] = "mifgash-03/";
  /* 25.11.26: יחידה 5 א-סינכרונית (מהתיק לביצוע: הדרכה לצוות), דף אחד לשני המסלולים, פרק 5 בתיק */
  EXT_PAGE[5] = "mifgash-05/";
  /* 28.12.26: יחידה 7 א-סינכרונית (תיק ההטמעה: יעדים לצוות, לתלמידים ולניהול), דף אחד לשני המסלולים */
  EXT_PAGE[7] = "mifgash-07/";
  var NO_DECK = { 3: true, 5: true, 7: true };
  /* 16.11.26: מפגש 4: מצגת (index.html) ודף מלווה (melave.html) נפרדים. התשובות נשמרות במכשיר של הרכז/ת, לא בשרת */
  EXT_PAGE[4] = "mifgash-04/";
  var LOCAL_PAGE = { 4: true };
  /* 12.12.26: מפגש 6 בכלים (14.12, שימוש בטוח ומושכל): מצגת (index.html) ודף מלווה (melave.html).
     רק במסלול הכלים. מפגש 6 בהובלה (23.12) הוא מפגש אחר, ולכן שם אין EXT_PAGE */
  /* 23.12.26: גם בהובלה, אותו קובץ עם #t=h (האמנה כמדיניות, מעגל שיח) */
  EXT_PAGE[6] = "mifgash-06/";
  /* משאבי המפגש שמובנים במערכת (3.10.26: "הכול במקום אחד"). נוספים לחומרים שבגיליון.
     [כותרת, שורת הסבר, כתובת]. אותה רשימה ב-admin.js (שם הקישורים במצב בדיקה). */
  function sessionRes(num) {
    var tr = str(S.me.track) === "הובלה" ? "h" : "k";
    var tk = w.SH_auth && w.SH_auth.token ? w.SH_auth.token() : "";
    if (num === 1) return [
      ["השאלון שלי כרכז/ת", "ממלאים בעצמכם במפגש. אותו שאלון שיוצא לצוות", "mipui/q.html?s=rk-" + tr],
      ["מיפוי הצוות שלי", "הקישור לשאלון של הצוות, ההודעה לשליחה והדשבורד של בית הספר", "mipui/" + (tk ? "?k=" + encodeURIComponent(tk) : "")]
    ];
    /* 17.10.26: כלי מפגש 2, מסלול הכלים בלבד */
    if (num === 2 && tr === "k") return [
      ["הדשבורד של בית הספר", "מיפוי הצוות: הורדת התשובות בלי שמות, והכנה לניתוח AI", "mipui/" + (tk ? "?k=" + encodeURIComponent(tk) : "")],
      ["קובץ הדוגמה", "תשובות בדויות של בית ספר לדוגמה, בלי שמות. למי שבלי מספיק תשובות", "mipui/dugma-bli-shmot.csv"],
      ["Gemini", "שואלים את הנתונים: מעלים את הקובץ ומדביקים פרומפט", "https://gemini.google.com/app"],
      ["NotebookLM (היום: Gemini Notebook)", "מה המורים כתבו: נושאים, פרסונות ורעיונות, עם מקור לכל משפט", "https://notebooklm.google.com/"],
      ["מצגת הדרכה על NotebookLM", "מדריך מלא לכלי, ללמוד בקצב שלך אחרי המפגש", "https://lerani.co.il/training/notebooklm/presentation.html"],
      /* 18.10.26: הטופס הוא שלב 16 בדף המלווה. extPageUrl כבר מוסיף #k=, ולכן p16 נכנס אחרי & */
      ["טופס משימת השטח · עד 2.11", "בודקים עם מורים, בוחרים שותף/ה, ומריצים יחד את הפרומפט", extPageUrl(2) + (extPageUrl(2).indexOf("#") > -1 ? "&p16" : "#p16")]
    ];
    /* 28.10.26: מפגש 2 בהובלה נבנה מחדש: הצורך והפעולות. דף מלווה חדש (h.html) שנשמר בתיק ההטמעה */
    if (num === 2 && tr === "h") return [
      ["הדשבורד של בית הספר", "הנתונים של הצוות, וקובץ הנתונים בלי שמות", "mipui/?v=data" + (tk ? "&k=" + encodeURIComponent(tk) : "")],
      ["רעיונות לפי מקצוע", "176 רעיונות לעבודה עם AI עם התלמידים, לפי מגמה ומקצוע, עם פרומפט מוכן לכל רעיון", "mifgash-02/kits/raayonot.html"],
      ["NotebookLM", "נוטבוק חדש, מקורות ופרומפט מהדף המלווה, שלב 10", "https://notebooklm.google.com/"],
      ["מצגת הדרכה על NotebookLM", "מדריך מלא לכלי, ללמוד בקצב שלך אחרי המפגש", "https://lerani.co.il/training/notebooklm/presentation.html"],
      ["תיק ההטמעה הבית ספרי", "כל מה שכתבתם בדפים המלווים, פרק לכל מפגש", "#v=tik"]
    ];
    /* 1.11.26: מפגש 3, אותם משאבים בשני המסלולים */
    if (num === 3) return [
      ["הדשבורד של בית הספר", "הנתונים של הצוות, ו\"הכנה לניתוח AI\" להעתקה לנוטבוק", "mipui/?v=data" + (tk ? "&k=" + encodeURIComponent(tk) : "")],
      ["השאלון לצוות", "אין עדיין תשובות מהצוות? הקישור לשאלון וההודעה לשליחה", "mipui/" + (tk ? "?k=" + encodeURIComponent(tk) : "")],
      ["רעיונות לפי מקצוע", "176 רעיונות לעבודה עם AI עם התלמידים, לפי מגמה ומקצוע, עם פרומפט מוכן לכל רעיון", "mifgash-02/kits/raayonot.html"],
      ["NotebookLM", "הנוטבוק של משימת ההגשה", "https://notebooklm.google.com/"],
      ["מצגת הדרכה על NotebookLM", "מדריך מלא לכלי, ללמוד בקצב שלך", "https://lerani.co.il/training/notebooklm/presentation.html"],
      ["תיק ההטמעה הבית ספרי", "כל מה שכתבתם בדפים המלווים, פרק לכל מפגש", "#v=tik"]
    ];
    /* 25.11.26: יחידה 5, אותם משאבים בשני המסלולים: ההסברים והמצגות של מפגש 4 והכלים */
    if (num === 5) return [
      ["הדף המלווה של מפגש 4", "צעד אחר צעד, עם צילומים: Canvas, Vids ו-AI Studio", "mifgash-04/melave.html#t=" + tr],
      ["מצגת מפגש 4", "כלי AI בחשבון משרד החינוך", "mifgash-04/index.html#t=" + tr],
      ["המצגת לחדר המורים", "כלי AI לצוות, להציג בהדרכה", "mifgash-04/cheder-morim.html#t=" + tr],
      ["Gemini (Canvas)", "תכנון ההדרכה, ופעילות אינטראקטיבית", "https://gemini.google.com/app"],
      ["Google Vids", "הסרטון של ההדרכה", "https://vids.google.com/"],
      ["Google AI Studio", "אתר או כלי לצוות", "https://aistudio.google.com/"],
      ["תיק ההטמעה הבית ספרי", "כל מה שכתבתם בדפים המלווים, פרק לכל מפגש", "#v=tik"]
    ];
    /* 12.12.26: מפגש 6, מסלול הכלים בלבד: הנחיות משרד החינוך, הכלים המאושרים וסקילים ב-Gemini */
    if (num === 6) return [
      ["Gemini", "התאמה אישית ← סקילים: כאן בונים את שומר-האמנה", "https://gemini.google.com/app"],
      ["הנחיות משרד החינוך לשימוש ב-AI", "המסמך המלא (PDF). הקובץ שמצרפים לסקיל", "https://meyda.education.gov.il/files/Pop/0files/lemida-metukshevet/AI/Guidelines.pdf"],
      ["תקציר ההנחיות", "שלושה עמודים, בנקודות", "https://meyda.education.gov.il/files/Pop/0files/lemida-metukshevet/AI/AI-Usage-Guidelines.pdf"],
      ["הכלים המאושרים", "רשימת הכלים של משרד החינוך, ולאיזו כיתה כל כלי", "https://pop.education.gov.il/sherutey-tiksuv-bachinuch/international-digital-ai-tools/ai-tools/"],
      ["NotebookLM", "שואלים את ההנחיות, עם מקור לכל תשובה", "https://notebooklm.google.com/"],
      ["תיק ההטמעה הבית ספרי", "כל מה שכתבתם בדפים המלווים, פרק לכל מפגש", "#v=tik"]
    ];
    /* 28.12.26: יחידה 7, שני המסלולים */
    if (num === 7) return [
      ["הדשבורד של בית הספר", "התשובות של הצוות מתחילת השנה", "mipui/?v=data&r=1" + (tk ? "&k=" + encodeURIComponent(tk) : "")],
      ["תיק ההטמעה הבית ספרי", "כל מה שכתבתם בדפים המלווים, פרק לכל מפגש", "#v=tik"]
    ];
    return [];
  }
  function extPageUrl(num, view) {
    var u = EXT_PAGE[num];
    if (Number(num) === 4) return "mifgash-04/" + (view === "deck" ? "index.html" : "melave.html") + "#t=" + (str(S.me.track) === "הובלה" ? "h" : "k");
    /* 12.12.26: מפגש 6 בכלים: הדף המלווה מקבל מפתח, שם ובית ספר אחרי # (לתיק ההטמעה) */
    if (Number(num) === 6 && u) {
      var t6 = str(S.me.track) === "הובלה" ? "h" : "k";
      if (view === "deck") return "mifgash-06/index.html" + (t6 === "h" ? "#t=h" : "");
      var tk6 = w.SH_auth && w.SH_auth.token ? w.SH_auth.token() : "";
      return "mifgash-06/melave.html#k=" + encodeURIComponent(tk6) + "&n=" + encodeURIComponent(str(S.me.name)) + "&sc=" + encodeURIComponent(str(S.me.school)) + "&t=" + t6;
    }
    /* 1.11.26: מפגש 3, שני המסלולים: מפתח, שם, בית ספר ומסלול אחרי # */
    if (num === 3 || num === 5 || num === 7) {
      var tk3 = w.SH_auth && w.SH_auth.token ? w.SH_auth.token() : "";
      return EXT_PAGE[num] + "#k=" + encodeURIComponent(tk3) + "&n=" + encodeURIComponent(str(S.me.name)) + "&sc=" + encodeURIComponent(str(S.me.school)) +
        "&t=" + (str(S.me.track) === "הובלה" ? "h" : "k");
    }
    /* 28.10.26: מפגש 2 בהובלה = דף מלווה חדש. המפתח, השם ובית הספר אחרי # (לא נשלחים לשרת של האתר) */
    if (num === 2 && str(S.me.track) === "הובלה") {
      var tk2 = w.SH_auth && w.SH_auth.token ? w.SH_auth.token() : "";
      return "mifgash-02/h.html#k=" + encodeURIComponent(tk2) + "&n=" + encodeURIComponent(str(S.me.name)) + "&sc=" + encodeURIComponent(str(S.me.school));
    }
    /* 17.10.26: המפתח האישי עובר אחרי # (לא נשלח לשרת), כדי שהדשבורד ייפתח בתוך הדף המלווה בלי כניסה נוספת */
    var tk = w.SH_auth && w.SH_auth.token ? w.SH_auth.token() : "";
    return u ? u + "?v=" + (view || "comp") + "&t=" + (str(S.me.track) === "הובלה" ? "h" : "k") + (tk ? "#k=" + encodeURIComponent(tk) : "") : "";
  }

  /* חמש הפעימות של תבנית המפגש (סעיף 3 באפיון). במפגש 1 הראשונה היא "פתיחה". */
  var BEATS = [
    { t: "מה קרה מאז", m: 10 },
    { t: "ידע", m: 30 },
    { t: "סטודיו", m: 60 },
    { t: "זרקור", m: 15 },
    { t: "לקחת הביתה", m: 10 }
  ];

  /* חמשת המסכים שנפתחים לפי לוח הזמנים שבסעיף 7. הטקסט אומר מתי, ולא מעמיד פנים. */
  var OTHER = {
    /* 28.10.26 (מיטל): הסטודיו ותיק העבודות ירדו. נשאר תיק ההטמעה הבית ספרי, שנבנה מהדפים המלווים */
    tik: { icon: "folio", title: "תיק ההטמעה הבית ספרי", custom: true },
    studio: { icon: "studio", title: "הסטודיו שלי",
      text: "כל מה שעבדת עליו, מפגש אחרי מפגש: הדפים המלווים, ההגשות וההערכות של מיטל. בינתיים הדפים המלווים שלך מחכים כאן למטה.",
      when: "המסך המלא נפתח לקראת מפגש 2" },
    port: { icon: "folio", title: "תיק העבודות שלי",
      text: "שבעת חלקי המטלה המסכמת, ורק מה שאושר. הוא נבנה לבד מתוך מה שעושים במפגשים, ולא נכתב בסוף.",
      when: "נפתח עם היחידה הראשונה" },
    tools: { icon: "tools", title: "מאגר הכלים",
      text: "תחנות הכלים של ההשתלמות, כל כלי עם מדריך מוקלט וגרסה שעובדת גם בלי Wi-Fi. המאגר יציג קודם את מה שמתאים לתשתית שמילאת במפת הפתיחה.",
      when: "נפתח עם היחידה הראשונה" },
    att: { icon: "clock", title: "הנוכחות שלי",
      text: "בכל מפגש בזום מקלידים את הקוד שמיטל מציגה, בעמוד המפגש. אחרי המפגש מיטל מצליבה מול דוח הזום ומאשרת, ורק אז הנוכחות נספרת. כאן יופיע הפירוט שלך, מפגש אחרי מפגש.",
      when: "נפתח אחרי מפגש 4" },
    /* 10.10.26: חדשות וחידושים. news.js מצייר; כאן רק הכניסה לניווט */
    news: { icon: "spark", title: "חדשות וחידושים", custom: true },
    enrich: { icon: "star", title: "הצעות להעשרה",
      text: "השתלמויות, קורסים וקהילות שמתאימים למה שמעניין אותך, עם הסבר למה כל אחד הוצע.",
      when: "נפתח בהמשך השנה" }
  };

  /* ------------------------------------------------------------------ */
  /* עזרים                                                              */
  /* ------------------------------------------------------------------ */

  function el(id) { return d.getElementById(id); }

  /* כל טקסט מהשרת עובר כאן לפני שהוא נכנס ל-innerHTML */
  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function str(v) { return String(v === undefined || v === null ? "" : v).trim(); }

  function ico(name, cls) {
    return '<svg class="sh-ico' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }

  /* dd/MM/yyyy. אותה לוגיקה כמו dmyNum_ בשרת: new Date("5/10/2026") הוא 5 במאי. */
  function dmy(s) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(str(s));
    return m ? { d: +m[1], m: +m[2], y: +m[3] } : null;
  }

  function shortDate(s) {
    var a = dmy(s);
    return a ? a.d + "." + a.m : str(s);
  }

  function dayName(s) {
    var a = dmy(s);
    if (!a) return "";
    var names = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
    return names[new Date(Date.UTC(a.y, a.m - 1, a.d)).getUTCDay()];
  }

  /* ------------------------------------------------------------------ */
  /* מצב הדף בזמן ריצה. לא נשמר בשום מקום.                              */
  /* ------------------------------------------------------------------ */

  var S = {
    me: null, meta: null, today: "", sessions: [], next: null, prog: null,
    sel: 0,                /* המפגש שעל המסך */
    view: "session",       /* session | page | studio | port | tools | att | enrich */
    live: { session: 0, step: 0 },
    stepTimer: null,
    slidesOpen: false,
    pageInfo: {}           /* num → { state, filled, total } לצ'יפ של הפריט הראשון */
  };

  function sessionByNum(num) {
    for (var i = 0; i < S.sessions.length; i++) if (S.sessions[i].num === Number(num)) return S.sessions[i];
    return null;
  }

  /* התחנה הפתוחה: המפגש שהשרת סימן now, ואם אין — הבא בתור שהשרת חישב */
  function currentNum() {
    for (var i = 0; i < S.sessions.length; i++) if (S.sessions[i].now && !S.sessions[i].isUnit) return S.sessions[i].num;
    for (var j = 0; j < S.sessions.length; j++) if (S.sessions[j].now) return S.sessions[j].num;
    if (S.next) return S.next.num;
    return S.sessions.length ? S.sessions[S.sessions.length - 1].num : 0;
  }

  /* יום מפגש סינכרוני: השרת סימן now על מפגש שאינו יחידה. */
  function liveSession() {
    for (var i = 0; i < S.sessions.length; i++) {
      if (S.sessions[i].now && !S.sessions[i].isUnit) return S.sessions[i];
    }
    return null;
  }

  function attState(num) {
    if (!S.prog || !S.prog.sessions) return "";
    for (var i = 0; i < S.prog.sessions.length; i++) {
      if (Number(S.prog.sessions[i].num) === Number(num)) return str(S.prog.sessions[i].state);
    }
    return "";
  }

  /* ------------------------------------------------------------------ */
  /* מסך מצב: טעינה ושגיאה                                              */
  /* ------------------------------------------------------------------ */

  function boot(title, text, opts) {
    opts = opts || {};
    var b = el("sh-boot");
    b.hidden = false;
    el("v2-wrap").hidden = true;
    b.className = "sh-pane sh-state" + (opts.bad ? " bad" : "");
    el("sh-boot-mark").innerHTML = '<svg class="sh-ico" style="width:44px;height:44px"><use href="#i-' + (opts.bad ? "alert" : "clock") + '"/></svg>';
    el("sh-boot-title").textContent = title;
    el("sh-boot-text").innerHTML = text;
    var r = el("sh-boot-retry");
    r.hidden = !opts.retry;
    r.innerHTML = ico("back") + " נסו שוב";
    r.onclick = opts.retry || null;
  }

  function hideBoot() { el("sh-boot").hidden = true; el("v2-wrap").hidden = false; }

  /* auth.js מציג כבר מסך שגיאה מלא על מפתח שגוי או חסר. לא מציירים שני מעליו. */
  function authScreenUp() {
    var box = d.querySelector(".shauth");
    return !!(box && !box.hidden);
  }

  /* ------------------------------------------------------------------ */
  /* תפריט הצד                                                          */
  /* ------------------------------------------------------------------ */

  var SVGNS = "http://www.w3.org/2000/svg";

  /* טבעת עשרת המקטעים מלוגו הקהילה: מקטע לכל מפגש */
  function drawRing() {
    var host = el("v2-ring");
    host.innerHTML = "";
    var r = 38, C = 2 * Math.PI * r, gap = 4, seg = C / 10 - gap;
    for (var i = 0; i < 10; i++) {
      var s = S.sessions[i];
      var c = d.createElementNS(SVGNS, "circle");
      c.setAttribute("cx", "50"); c.setAttribute("cy", "50"); c.setAttribute("r", String(r));
      c.setAttribute("stroke-dasharray", seg + " " + (C - seg));
      c.setAttribute("stroke-dashoffset", String(-(i * (seg + gap))));
      c.setAttribute("transform", "rotate(-90 50 50)");
      var st = s ? attState(s.num) : "";
      var col = "rgba(255,255,255,.16)";
      if (st === "present" || st === "unitDone") col = "#2F9F6A";
      else if (s && s.num === S.sel) col = "#F08A2E";
      c.setAttribute("stroke", col);
      host.appendChild(c);
    }
  }

  function renderSide() {
    el("v2-me-name").textContent = str(S.me.name);
    el("v2-me-sub").textContent = str(S.me.school) + (str(S.me.track) ? " · מסלול " + str(S.me.track) : "");
    el("sh-track").textContent = "שגרירי חדשנות · מסלול " + str(S.me.track);

    /* מספר הנוכחות מגיע מהשרת בלבד. עד שיש — מציגים איפה הקבוצה, לא ממציאים. */
    var n = el("v2-me-n");
    if (S.prog && S.prog.attended !== undefined) {
      n.textContent = Number(S.prog.attended) + " מתוך " + (Number(S.prog.sessionsTotal) || 10) + " · הדרך לגמול";
    } else {
      var cur = currentNum();
      n.textContent = cur ? "מפגש " + cur + " מתוך " + (S.sessions.length || 10) : "";
    }

    var h = "";
    for (var i = 0; i < S.sessions.length; i++) {
      var s = S.sessions[i], st = attState(s.num);
      var cls = "v2-st" + (st === "present" || st === "unitDone" ? " done" : s.now ? " now" : s.isUnit ? " unit" : "");
      var mark = (st === "present" || st === "unitDone") ? ico("check", "xs") : esc(s.num);
      var sub = s.isUnit
        ? "יחידה עצמית · עד " + esc(shortDate(s.dueBy || s.date))
        : esc(shortDate(s.date)) + (s.now ? " · היום" : "");
      h += '<li><button type="button" data-s="' + esc(s.num) + '"' +
        (!OTHER[S.view] && s.num === S.sel ? ' aria-current="true"' : "") + ">" +
        '<span class="' + cls + '" translate="no">' + mark + "</span>" +
        "<span>" + esc(s.topic) + '<small translate="no">' + sub + "</small></span></button></li>";
    }
    el("v2-mlist").innerHTML = h;

    var btns = el("v2-nav").querySelectorAll("button[data-nav]");
    for (var b = 0; b < btns.length; b++) {
      var k = btns[b].getAttribute("data-nav");
      if (k !== "meet" && k === S.view) btns[b].setAttribute("aria-current", "true");
      else btns[b].removeAttribute("aria-current");
    }
    drawRing();
  }

  function drawer(open) {
    d.body.classList.toggle("v2-nav-open", !!open);
    el("v2-burger").setAttribute("aria-expanded", open ? "true" : "false");
  }

  function wireSide() {
    el("v2-burger").addEventListener("click", function (ev) {
      ev.stopPropagation();
      drawer(!d.body.classList.contains("v2-nav-open"));
    });
    /* לחיצה מחוץ למגירה סוגרת אותה. הרקע הכהה הוא body::after, ולכן היעד הוא body. */
    d.addEventListener("click", function (ev) {
      if (!d.body.classList.contains("v2-nav-open")) return;
      if (ev.target.closest && (ev.target.closest("#v2-side") || ev.target.closest("#v2-burger"))) return;
      drawer(false);
    });
    d.addEventListener("keydown", function (ev) { if (ev.key === "Escape") drawer(false); });

    el("v2-nav").addEventListener("click", function (ev) {
      if (!ev.target.closest) return;
      var sb = ev.target.closest("button[data-s]");
      if (sb) { drawer(false); nav("#s=" + sb.getAttribute("data-s")); return; }
      var nb = ev.target.closest("button[data-nav]");
      if (!nb) return;
      var k = nb.getAttribute("data-nav");
      if (k === "meet") {
        var li = el("v2-nav-meet");
        var open = !li.classList.contains("open");
        li.classList.toggle("open", open);
        nb.setAttribute("aria-expanded", open ? "true" : "false");
        return;
      }
      drawer(false);
      nav("#v=" + k);
    });
  }

  /* ------------------------------------------------------------------ */
  /* ניווט לפי הכתובת                                                   */
  /* ------------------------------------------------------------------ */

  function nav(hash) {
    if (w.location.hash === hash) route();
    else w.location.hash = hash;
  }

  function hashParams() {
    var out = {}, raw = String(w.location.hash || "").replace(/^#/, "");
    raw.split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      if (i > 0) out[kv.substring(0, i)] = decodeURIComponent(kv.substring(i + 1));
    });
    return out;
  }

  function show(view) {
    S.view = view;
    el("v2-session").hidden = view !== "session";
    el("v2-page").hidden = view !== "page";
    el("v2-other").hidden = view === "session" || view === "page";
    if (view !== "page" && w.SH_page && w.SH_page.close) w.SH_page.close();
  }

  function route() {
    var p = hashParams();
    if (p.v && OTHER[p.v]) {
      show(p.v);
      renderOther(p.v);
      stopStepPoll();
    } else {
      var num = Number(p.s) || currentNum();
      if (!sessionByNum(num)) num = currentNum();
      S.sel = num;
      if (p.p && sessionByNum(num) && sessionByNum(num).hasPage && !EXT_PAGE[num]) {
        show("page");
        openPage(num);
      } else {
        show("session");
        renderSession(num);
      }
      stepPollFor(num);
    }
    renderSide();
    try { w.scrollTo(0, 0); } catch (e) { /* לא קריטי */ }
  }

  /* ------------------------------------------------------------------ */
  /* פס הפעימות והשלב החי                                               */
  /* ------------------------------------------------------------------ */

  function beatsHtml(num, step) {
    var h = "";
    for (var i = 0; i < BEATS.length; i++) {
      var name = (i === 0 && Number(num) === 1) ? "פתיחה" : BEATS[i].t;
      var cls = step && i + 1 < step ? " done" : step && i + 1 === step ? " now" : "";
      h += '<div class="v2-beat' + cls + '"' + (cls === " now" ? ' aria-current="step"' : "") + ">" +
        '<span class="t" translate="no">' + (i + 1) + " · " + BEATS[i].m + " דק׳</span><b>" + esc(name) + "</b></div>";
    }
    return h;
  }

  /* הפס מופיע רק כשהשרת אומר שהמפגש מתקיים היום */
  function renderBeats() {
    var host = el("v2-beats");
    var s = sessionByNum(S.sel);
    if (!s || !s.now || s.isUnit || S.view !== "session") { host.hidden = true; return; }
    var step = (S.live.session === s.num) ? S.live.step : 0;
    host.hidden = false;
    host.innerHTML = beatsHtml(s.num, step);
  }

  function setLive(session, step) {
    var changed = S.live.session !== Number(session) || S.live.step !== Number(step);
    S.live = { session: Number(session) || 0, step: Number(step) || 0 };
    if (!changed) return;
    renderBeats();
    /* "החיבור להמשך" נפתח בפעימה החמישית, ולכן מציירים מחדש את מה שמתחת */
    if (S.view === "session") renderBelow(sessionByNum(S.sel));
    if (w.SH_page && w.SH_page.onStep) w.SH_page.onStep(S.live.step);
  }

  function stopStepPoll() {
    if (S.stepTimer) { w.clearInterval(S.stepTimer); S.stepTimer = null; }
  }

  function pollStep() {
    if (d.hidden) return;
    w.SH_auth.get("page", "&what=step").then(function (r) {
      if (r && r.ok) setLive(r.session, r.step);
    }).catch(function () { /* פולינג שקט. הניסיון הבא בעוד 20 שניות */ });
  }

  function stepPollFor(num) {
    stopStepPoll();
    var s = sessionByNum(num);
    if (!s || !s.now || s.isUnit) return;
    pollStep();
    S.stepTimer = w.setInterval(pollStep, STEP_POLL_MS);
  }

  /* ------------------------------------------------------------------ */
  /* עמוד המפגש                                                         */
  /* ------------------------------------------------------------------ */

  function renderHead(s) {
    var tag;
    if (s.now) tag = '<span class="v2-tag">' + (s.isUnit ? "החלון פתוח עכשיו" : "מתקיים היום") + "</span>";
    else if (s.locked) tag = '<span class="v2-tag quiet">' + ico("lock", "xs") + (s.isUnit ? " היחידה נפתחת ב-" : " המפגש ב-") + '<span translate="no">' + esc(shortDate(s.isUnit ? (s.opens || s.date) : s.date)) + "</span></span>";
    else tag = '<span class="v2-tag quiet">' + (s.isUnit ? "היחידה נסגרה" : "המפגש התקיים") + "</span>";

    var lead = str(s.why) || str(s.syllabusText);
    var meta = "";
    if (!s.isUnit) {
      meta += "<span>יום <b>" + esc(dayName(s.date)) + "</b></span>" +
        '<span><b translate="no">' + esc(s.date) + "</b></span>" +
        (str(s.hours) ? '<span><b dir="ltr" translate="no">' + esc(s.hours) + "</b></span>" : "") +
        "<span>זום</span>";
    } else {
      meta += "<span>יחידה עצמית</span>" +
        (str(s.opens) ? '<span>נפתחת <b translate="no">' + esc(s.opens) + "</b></span>" : "") +
        (str(s.dueBy) ? '<span>להגשה עד <b translate="no">' + esc(s.dueBy) + "</b></span>" : "");
    }
    if (str(s.deliverable)) meta += "<span>התוצר: <b>" + esc(s.deliverable) + "</b></span>";

    el("v2-mhead").innerHTML = tag +
      "<h2>" + (s.isUnit ? "יחידה " : "מפגש ") + '<span translate="no">' + esc(s.num) + "</span> · " + esc(s.topic) + "</h2>" +
      (lead ? "<p>" + esc(lead) + "</p>" : "") +
      '<div class="v2-mmeta">' + meta + "</div>" +
      (str(s.zoom) ? '<div class="v2-row" style="margin-top:14px"><a class="v2-btn dark" href="' + esc(s.zoom) + '" target="_blank" rel="noopener">' + ico("video") + "כניסה לזום</a></div>" : "");
  }

  function pageChip(s) {
    var info = S.pageInfo[s.num];
    if (!info) return "";
    if (info.state === "הוערך") return '<span class="v2-chip done">הוערך</span>';
    if (info.state === "הוחזר") return '<span class="v2-chip due">חזר אליך עם הערה</span>';
    if (info.state === "הוגש") return '<span class="v2-chip done">הוגש</span>';
    if (info.filled > 0) return '<span class="v2-chip draft" translate="no">טיוטה · ' + info.filled + " מתוך " + info.total + "</span>";
    return '<span class="v2-chip soon">עוד לא התחלת</span>';
  }

  function quietItem(icon, title, text) {
    return '<div class="v2-bigitem quiet"><span class="ic">' + ico(icon) + '</span><span class="tx"><b>' +
      esc(title) + "</b><span>" + text + "</span></span></div>";
  }

  function renderItems(s) {
    /* 1 · הדף המלווה */
    var pg = el("v2-item-page");
    if (EXT_PAGE[s.num]) {
      pg.innerHTML = s.locked
        ? quietItem("studio", "הדף המלווה", "עמוד העבודה של המפגש. נפתח כאן ביום המפגש.")
        : '<a class="v2-bigitem primary" href="' + esc(extPageUrl(s.num)) + '" target="_blank" rel="noopener">' +
          '<span class="ic">' + ico("studio") + '</span><span class="tx"><b>הדף המלווה</b><span>' +
          (NO_DECK[s.num] ? "עובדים בקצב אישי, והכול נשמר בתיק ההטמעה" : LOCAL_PAGE[s.num] ? "ההוראות, הבקשות והצילומים של המפגש, שלב אחרי שלב" :"כאן עונים במהלך המפגש, והתשובות עולות לשקפים") + "</span></span>" +
          '<span class="end"><span class="v2-btn primary">פתיחה</span></span></a>';
    } else if (s.hasPage) {
      pg.innerHTML = '<button type="button" class="v2-bigitem primary" id="v2-open-page">' +
        '<span class="ic">' + ico("studio") + '</span><span class="tx"><b>הדף המלווה</b><span>' +
        (str(s.deliverable) ? esc(s.deliverable) + " · " : "") + "כאן עובדים במהלך המפגש, ומיטל רואה</span></span>" +
        '<span class="end"><span id="v2-page-chip">' + pageChip(s) + '</span><span class="v2-btn primary">פתיחה</span></span></button>';
      el("v2-open-page").addEventListener("click", function () { nav("#s=" + s.num + "&p=1"); });
    } else {
      pg.innerHTML = quietItem("studio", "הדף המלווה",
        s.locked ? "עמוד העבודה של המפגש. נפתח כאן ביום המפגש." : "למפגש הזה אין דף מלווה.");
    }

    /* 2 · מצגת המפגש. רק Google Slides נפתח בתוך העמוד; השרת מחליט (slidesEmbed). */
    var sl = el("v2-item-slides"), fr = el("v2-slides");
    fr.hidden = true; fr.innerHTML = ""; S.slidesOpen = false;
    if (EXT_PAGE[s.num] && NO_DECK[s.num]) {
      sl.innerHTML = quietItem("slides", "מצגת המפגש", "יחידה בקצב אישי, בלי מצגת.");
    } else if (EXT_PAGE[s.num] && !s.locked) {
      sl.innerHTML = '<a class="v2-bigitem" href="' + esc(extPageUrl(s.num, "deck")) + '" target="_blank" rel="noopener">' +
        '<span class="ic">' + ico("slides") + '</span><span class="tx"><b>מצגת המפגש</b><span>נפתחת בלשונית נפרדת</span></span>' +
        '<span class="end"><span class="v2-btn">פתיחה</span></span></a>';
    } else if (str(s.slidesEmbed)) {
      sl.innerHTML = '<button type="button" class="v2-bigitem" id="v2-open-slides" aria-expanded="false" aria-controls="v2-slides">' +
        '<span class="ic">' + ico("slides") + '</span><span class="tx"><b>מצגת המפגש</b><span>נפתחת כאן, בתוך העמוד</span></span>' +
        '<span class="end"><span class="v2-btn" id="v2-slides-lbl">פתיחה</span></span></button>';
      el("v2-open-slides").addEventListener("click", function () {
        S.slidesOpen = !S.slidesOpen;
        this.setAttribute("aria-expanded", S.slidesOpen ? "true" : "false");
        el("v2-slides-lbl").textContent = S.slidesOpen ? "סגירה" : "פתיחה";
        fr.hidden = !S.slidesOpen;
        /* ה-iframe נבנה רק בלחיצה: 33 טלפונים בזום לא צריכים לטעון מצגת שלא ביקשו */
        fr.innerHTML = S.slidesOpen
          ? '<div class="fr"><iframe src="' + esc(s.slidesEmbed) + '" title="מצגת המפגש" allowfullscreen loading="lazy"></iframe></div>' +
            '<div class="bar"><span>מצגת המפגש</span><a href="' + esc(s.slides) + '" target="_blank" rel="noopener">פתיחה בלשונית נפרדת</a></div>'
          : "";
      });
    } else if (str(s.slides)) {
      sl.innerHTML = '<a class="v2-bigitem" href="' + esc(s.slides) + '" target="_blank" rel="noopener">' +
        '<span class="ic">' + ico("slides") + '</span><span class="tx"><b>מצגת המפגש</b><span>נפתחת בלשונית נפרדת</span></span>' +
        '<span class="end"><span class="v2-btn">פתיחה</span></span></a>';
    } else {
      sl.innerHTML = quietItem("slides", "מצגת המפגש",
        s.locked ? "תעלה לכאן ביום המפגש." : s.isUnit ? "ביחידה עצמית אין מצגת. הצעדים מופיעים למטה." : "המצגת עוד לא הועלתה.");
    }

    /* 3 · רישום נוכחות. ביום המפגש: הבלוק עצמו. אחרת: שורה שקטה שמסבירה. */
    var live = liveSession();
    var att = el("v2-item-att");
    if (live && live.num === s.num) {
      att.innerHTML = "";
      renderAttend();
    } else {
      var host = el("sh-attend");
      host.hidden = true; host.innerHTML = "";
      var st = attState(s.num), text;
      if (s.isUnit) text = "ביחידה עצמית הנוכחות היא התוצר: היא נספרת אחרי שהגשת בחלון הזמן ומיטל אישרה.";
      else if (st === "present") text = "נכחת במפגש הזה.";
      else if (s.locked) text = "ביום המפגש יופיע כאן כפתור \"אני כאן\". לוחצים עליו כשנכנסים לזום.";
      else text = "הרישום למפגש הזה נסגר. מיטל מאשרת נוכחות אחרי הצלבה מול דוח הזום.";
      att.innerHTML = quietItem("check", "רישום נוכחות", text);
    }
  }

  /* -------------------------------------------------------------------
     בלוק הנוכחות. הועתק מ-home.js כמו שהוא (22.9.26) — רק מקור המפגש
     הוא liveSession() של הקובץ הזה. #sh-attend, #sh-attend-code,
     #sh-attend-go ו-SH_attend.open לא השתנו, ובדיקת הדפדפן
     tests/browser/checkin-code-passthrough.js רצה מול המבנה הזה.
     ------------------------------------------------------------------- */
  function renderAttend() {
    var host = el("sh-attend");
    var s = liveSession();
    if (!s) { host.hidden = true; host.innerHTML = ""; return; }

    var ready = !!(w.SH_attend && typeof w.SH_attend.open === "function");

    host.hidden = false;
    host.innerHTML =
      '<div class="sh-live-h"><span class="sh-rec" aria-hidden="true"></span>המפגש מתקיים היום</div>' +
      '<h2 id="sh-attend-h">מפגש ' + esc(s.num) + " · רישום נוכחות</h2>" +
      "<p>כשנכנסים למפגש בזום, לוחצים כאן. הרישום פתוח מרבע שעה לפני המפגש ועד סופו.</p>" +
      '<div class="sh-live-row">' +
        '<button type="button" class="sh-live-btn sh-here-btn" id="sh-attend-go"' + (ready ? "" : " disabled") +
          ' aria-describedby="sh-attend-msg">' + ico("check") + " אני כאן</button>" +
      "</div>" +
      '<p class="sh-live-msg" id="sh-attend-msg" role="status" aria-live="polite">' +
        (ready ? "" : "רישום הנוכחות ייפתח כאן") +
      "</p>";

    if (!ready || typeof w.SH_attend.here !== "function") return;

    /* 19.10.26 ("כמו במנור"): בלי קוד. לחיצה אחת, והשרת מזהה לפי הקישור האישי. */
    var btn = el("sh-attend-go"), msg = el("sh-attend-msg");
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      btn.disabled = true;
      msg.textContent = "נרשם/ת…";
      w.SH_attend.here(s.num).then(function (r) {
        btn.disabled = false;
        if (r && r.ok === true) {
          msg.textContent = "נרשמת למפגש " + esc(s.num) + ". הנוכחות תאושר אחרי המפגש.";
          return;
        }
        msg.textContent = w.SH_attend.errText(r && r.error);
      });
    });
  }

  /* חומרים מגיעים כתא אחד בגיליון. שורה שהיא כתובת הופכת לקישור. */
  function matsHtml(raw) {
    var lines = str(raw).split(/[\r\n]+|\s*·\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return "";
    return '<ul class="v2-mats">' + lines.map(function (line) {
      var m = /(https?:\/\/[^\s]+)/.exec(line);
      if (m) {
        var label = line.replace(m[1], "").replace(/[\s|–—-]+$/, "").trim() || "פתיחת החומר";
        return '<li><a href="' + esc(m[1]) + '" target="_blank" rel="noopener">' + ico("link", "s") + esc(label) + "</a></li>";
      }
      return "<li><span>" + ico("file", "s") + esc(line) + "</span></li>";
    }).join("") + "</ul>";
  }

  function renderBelow(s) {
    if (!s) return;
    var h = "";

    /* משאבי המפגש: מיד מתחת למצגת ולדף המלווה (3.10.26) */
    var res = sessionRes(Number(s.num));
    /* 10.10.26: חדשות ששויכו למפגש הזה */
    if (w.SH_news) res = res.concat(w.SH_news.sessionLinks(str(S.me.track), Number(s.num)));
    h += '<div class="v2-card"><p class="v2-eyebrow">משאבי המפגש</p>';
    if (res.length) h += '<ul class="v2-mats">' + res.map(function (r) {
      return '<li><a href="' + esc(r[2]) + '"' + (r[2].charAt(0) === "#" ? "" : ' target="_blank" rel="noopener"') + ">" + ico("link", "s") +
        '<span><b style="display:block">' + esc(r[0]) + '</b><small style="color:var(--muted)">' + esc(r[1]) + "</small></span></a></li>";
    }).join("") + "</ul>";
    if (str(s.materials)) h += matsHtml(s.materials);
    else if (!res.length) h += '<p class="v2-note" style="margin:0">' + (s.locked ? "החומרים נפתחים ביום המפגש." : "מיטל עוד לא העלתה חומרים למפגש הזה.") + "</p>";
    h += "</div>";

    /* "החיבור להמשך": הפעימה החמישית, ואחרי המפגש הוא נשאר כתזכורת */
    var step = (S.live.session === s.num) ? S.live.step : 0;
    if (str(s.bridge) && (s.past || step === 5)) {
      h += '<div class="v2-card v2-bridge"><p class="v2-eyebrow">החיבור להמשך</p><p style="margin:0;font-size:15px;line-height:1.65">' + esc(s.bridge) + "</p></div>";
    }

    if (!s.isUnit && str(s.before) && !s.past) {
      h += '<div class="v2-card"><p class="v2-eyebrow">לפני המפגש · עד 15 דקות</p><p style="margin:0;line-height:1.65">' + esc(s.before) + "</p></div>";
    }

    if (s.isUnit && str(s.steps)) {
      var steps = str(s.steps).split(/[\r\n]+|\s*·\s*/).map(function (x) { return x.replace(/^\d+\s*[.)·-]?\s*/, "").trim(); }).filter(Boolean);
      h += '<div class="v2-card"><p class="v2-eyebrow">צעדי היחידה</p><ol style="margin:0;padding-inline-start:20px;line-height:1.8">' +
        steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>";
    }


    if (str(s.summary)) {
      h += '<div class="v2-card"><p class="v2-eyebrow">סיכום המפגש</p><p style="margin:0;line-height:1.7">' +
        esc(s.summary).replace(/\r?\n/g, "<br>") + "</p></div>";
    }

    var parts = (s.buildsParts && s.buildsParts.length) ? s.buildsParts : (s.buildsPart ? [s.buildsPart] : []);
    if (parts.length) {
      h += '<p class="v2-note" style="margin-top:16px">מה שעושים במפגש הזה נכנס לתיק העבודות שלך: <b style="color:var(--ink)">' +
        parts.map(esc).join(" · ") + "</b></p>";
    }
    el("v2-below").innerHTML = h;
  }

  function renderSession(num) {
    var s = sessionByNum(num);
    if (!s) {
      el("v2-mhead").innerHTML = "<h2>המפגשים עוד לא נטענו</h2><p>מיטל מזינה את תוכן המפגשים. ברגע שהם יפורסמו, עשרת המפגשים יופיעו בתפריט.</p>";
      el("v2-big").hidden = true;
      el("v2-below").innerHTML = "";
      return;
    }
    el("v2-big").hidden = false;
    renderBeats();
    renderHead(s);
    renderItems(s);
    renderBelow(s);
    loadPageInfo(s);
  }

  /* מצב הדף המלווה לצ'יפ שבפריט הראשון. קריאה אחת למפגש, ורק כשיש דף. */
  function loadPageInfo(s) {
    if (!s.hasPage || EXT_PAGE[s.num] || !w.SH_auth) return;
    w.SH_auth.api("pageGet", { n: s.num }).then(function (r) {
      if (!r || !r.ok) return;
      S.pageInfo[s.num] = { state: str(r.state), filled: Number(r.filled) || 0, total: Number(r.total) || 0 };
      if (r.step) setLive(s.num, r.step);
      var chip = el("v2-page-chip");
      if (chip && S.sel === s.num) chip.innerHTML = pageChip(s);
    }).catch(function () { /* הצ'יפ הוא תוספת. בלי רשת הפריט עדיין נפתח */ });
  }

  /* ------------------------------------------------------------------ */
  /* הדף המלווה ושאר המסכים                                             */
  /* ------------------------------------------------------------------ */

  function openPage(num) {
    var s = sessionByNum(num), host = el("v2-page");
    if (!w.SH_page || !s) {
      host.innerHTML = '<div class="v2-card"><h2>הדף המלווה לא נטען</h2><p class="v2-note">כדאי לרענן את הדף.</p></div>';
      return;
    }
    w.SH_page.open(host, s, {
      track: str(S.me.track),
      beats: function () { return (s.now && !s.isUnit) ? beatsHtml(s.num, S.live.session === s.num ? S.live.step : 0) : ""; },
      onBack: function () { nav("#s=" + s.num); },
      onStep: function (step) { setLive(s.num, step); },
      onInfo: function (info) { S.pageInfo[s.num] = info; }
    });
  }

  function renderOther(key) {
    var o = OTHER[key];
    if (o.custom) {
      if (key === "news" && w.SH_news) w.SH_news.renderPublic(el("v2-other"), { track: str(S.me.track) });
      if (key === "tik") renderTik();
      return;
    }
    var h = '<div class="v2-card v2-soon"><div class="ic">' + ico(o.icon) + "</div><h2>" + esc(o.title) + "</h2><p>" + esc(o.text) +
      '</p><span class="v2-chip soon when">' + esc(o.when) + "</span></div>";

    /* הסטודיו כבר שימושי היום: הדפים המלווים של המפגשים שנפתחו */
    if (key === "studio") {
      var pages = S.sessions.filter(function (s) { return s.hasPage || (EXT_PAGE[s.num] && !s.locked); });
      if (pages.length) {
        h += '<div class="v2-card"><p class="v2-eyebrow">הדפים המלווים שלי</p><ul class="v2-mats">' +
          pages.map(function (s) {
            return '<li><a href="' + (EXT_PAGE[s.num] ? esc(extPageUrl(s.num)) + '" target="_blank" rel="noopener' : "#s=" + esc(s.num) + "&p=1") + '">' + ico("studio", "s") + "מפגש " + esc(s.num) + " · " + esc(s.deliverable || s.topic) + "</a></li>";
          }).join("") + "</ul></div>";
      }
    }
    el("v2-other").innerHTML = h;
  }

  /* 28.10.26: תיק ההטמעה הבית ספרי. פרק לכל מפגש, מתוך מה שנכתב בדף המלווה (שרת המפגשים, לפי המפתח האישי) */
  var TIK_API = "https://script.google.com/macros/s/AKfycbzU6x3p0jRew7eCqj0MK_fi3wecmlTuNXBd5KwokCEsooDZEz84IM699hlz9-LzkAQB/exec?api=tik&k=";
  var TIK_CH = {
    2: { t: "הצורך והפעולות", groups: [
      ["מה ראיתי בנתונים", [["surprise", "מה הפתיע אותי"], ["good", "ממה התרשמתי לטובה"], ["challenge", "איפה האתגר"]]],
      ["הצורך", [["guess", "ההשערה שלי"], ["gemini", "מה Gemini מצא"], ["needt", "הצורך שלנו"]]],
      ["הפעולות לצוות", [["act1", "פעולה 1", "when1"], ["act2", "פעולה 2", "when2"], ["act3", "פעולה 3", "when3"], ["measure", "איך נדע שזה עובד"]]],
      ["חומר ההדרכה", [["nb", "הקישור לנוטבוק", "", "link"], ["product", "התוצר"], ["nbwhen", "מתי מגיע למורים"]]],
      ["משימת השטח", [["field", "מה עשיתי, ועם מי"], ["fieldsaid", "מה המורים אמרו"]]]] },
    /* 1.11.26: מפגש 3 א-סינכרוני, שני המסלולים */
    3: { t: "NotebookLM והצורך שלנו", groups: [
      ["משימה 1: המקצוע", [["ex1sub", "מקצוע"], ["ex1nb", "הנוטבוק למקצוע", "", "link"]]],
      ["מה ראיתי בנתונים", [["surprise", "מה הפתיע אותי"], ["good", "ממה התרשמתי לטובה"], ["challenge", "איפה האתגר"]]],
      ["הצורך", [["guess", "ההשערה שלי"], ["gemini", "מה Gemini מצא"], ["needt", "הצורך שלנו"]]],
      ["הפתרון", [["suggest", "מה הנוטבוק הציע"], ["adopt", "הפתרון שאני מאמץ/ת, ולמה"], ["nb", "הקישור לנוטבוק", "", "link"]]],
      ["הפעולות לצוות", [["act1", "פעולה 1", "when1", "", "who1"], ["act2", "פעולה 2", "when2", "", "who2"], ["act3", "פעולה 3", "when3", "", "who3"]]],
      ["כללי הבסיס", [["rules", "מה הוספנו"]]],
      ["הגשה", [["submitted", "הוגש ב-"]]]] },
    /* 25.11.26: יחידה 5, שני המסלולים */
    5: { t: "מהתיק לביצוע: הדרכה לצוות", groups: [
      ["הצורך", [["needt", "הצורך שלנו"]]],
      ["פעולה 1", [["act1", "הפעולה", "nwhen1", "", "who1"], ["done1", "מה עשיתי"], ["next1", "מה אעשה"]]],
      ["פעולה 2", [["act2", "הפעולה", "nwhen2", "", "who2"], ["done2", "מה עשיתי"], ["next2", "מה אעשה"]]],
      ["פעולה 3", [["act3", "הפעולה", "nwhen3", "", "who3"], ["done3", "מה עשיתי"], ["next3", "מה אעשה"]]],
      ["ההדרכה לצוות", [["trtopic", "על מה"], ["traud", "למי"], ["plan_url", "התוכנית ב-Canvas", "", "link"], ["vid_url", "הסרטון ב-Vids", "", "link"],
        ["vid_where", "איפה הסרטון בהדרכה"], ["act_tool", "הכלי של הפעילות"], ["act_url", "הפעילות", "", "link"], ["act_what", "מה המורים עושים בה"]]],
      ["מתי מעבירים", [["trdate", "התאריך"], ["trwhere", "באיזו מסגרת, ולמי"]]],
      ["הגשה", [["submitted", "הוגש ב-"]]]] },
    /* 28.12.26: מפגש 6, שני המסלולים: האמנה */
    6: { t: "האמנה: שימוש בטוח ומושכל", groups: [
      ["האמנה שלנו", [["clauses", "הסעיפים"], ["p_owner", "מי אחראי/ת"], ["p_approve", "מי מאשר/ת"], ["p_newtool", "כלי חדש"]]]] },
    /* 28.12.26: יחידה 7, שני המסלולים: שלושה יעדים מדידים */
    7: { t: "תוכנית העבודה להטמעת AI", groups: [
      ["מה קרה מאז", [["state1", "פעולה 1"], ["state2", "פעולה 2"], ["state3", "פעולה 3"], ["trheld", "ההדרכה התקיימה"], ["trn", "כמה מורים השתתפו"], ["trt", "כמה ניסו משהו אחריה"], ["trdate2", "התאריך החדש להדרכה"]]],
      ["יעד לצוות", [["s_m", "מה מודדים"], ["s_now", "היום"], ["s_goal", "עד מפגש 10"], ["s_end", "עד סוף השנה"], ["s_act", "הפעולה", "s_when", "", "s_who"]]],
      ["יעד לתלמידים", [["t_m", "מה מודדים"], ["t_now", "היום"], ["t_goal", "עד מפגש 10"], ["t_end", "עד סוף השנה"], ["t_act", "הפעולה", "t_when", "", "t_who"]]],
      ["יעד לניהול", [["m_m", "מה מודדים"], ["m_other", "פירוט"], ["m_now", "היום"], ["m_goal", "עד מפגש 10"], ["m_end", "עד סוף השנה"], ["m_act", "הפעולה", "m_when", "", "m_who"], ["m_agree", "מה סוכם עם ההנהלה"]]],
      ["הבעיה והמהלך", [["p_prob", "הבעיה"], ["p_why", "הסיבה"], ["v_move", "המהלך"], ["v_fit", "למה זה יפתור את הבעיה"], ["v_learn", "מה התלמידים ילמדו"]]],
      ["שלב א', עד מפגש 10", [["st1_do", "מה עושים"], ["st1_cls", "מקצועות וכיתות"], ["st1_who", "מי אחראי/ת"], ["st1_ev", "תוצר תלמידים"]]],
      ["שלב ב', עד אמצע אפריל", [["st2_do", "מה עושים"], ["st2_cls", "מקצועות וכיתות"], ["st2_who", "מי אחראי/ת"], ["st2_ev", "תוצר תלמידים"]]],
      ["שלב ג', עד סוף השנה", [["st3_do", "מה עושים"], ["st3_cls", "מקצועות וכיתות"], ["st3_who", "מי אחראי/ת"], ["st3_ev", "תוצר תלמידים"]]],
      ["ליווי", [["h_sup", "מי יושב עם המורים"], ["h_risk", "מה עלול להיתקע"], ["h_then", "ומה עושים אז"]]],
      ["החומרים", [["folder", "איפה הם נשמרים", "", "link"]]],
      ["הגשה", [["submitted", "הוגש ב-"]]]] }
  };
  /* פרק 2 קיים רק בהובלה: הכלים עבדו במפגש 2 בדף אחר, בלי תיק */
  var TIK_TRACK = { 2: "h" };
  /* 3.11.26: הרפלקציה לקראת המפגש הבא. ארבע שאלות, מתחת לפרק של היחידה שהוגשה. kind:'reflect' בשרת המפגשים */
  var REF_Q = [["done", "מה בוצע מתוך שלוש הפעולות שכתבתי"], ["success", "הצלחה אחת"], ["challenge", "אתגר אחד"], ["next", "איך ממשיכים, כדי שזה לא יישאר חד-פעמי"]];
  function renderRef(n, rf) {
    return '<div class="ref-box" id="ref-' + n + '"><div class="v2-tip"><b>רפלקציה לקראת המפגש הבא</b>' +
      (rf && str(rf.at) ? ' · נשמר <span translate="no">' + esc(rf.at) + "</span>" : "") +
      "<br>ארבע שאלות קצרות על מה שקרה מאז ההגשה. מיטל רואה את התשובות לפני המפגש, ואפשר לעדכן כל פעם.</div>" +
      REF_Q.map(function (q) {
        return '<label class="ref-f"><span>' + esc(q[1]) + '</span><textarea rows="2" maxlength="2000" data-q="' + q[0] + '">' + esc(rf ? str(rf[q[0]]) : "") + "</textarea></label>";
      }).join("") +
      '<p class="ref-row"><button type="button" class="v2-btn primary" data-ref="' + n + '">שמירת הרפלקציה</button><span class="ref-msg" id="ref-msg-' + n + '"></span></p></div>';
  }
  function saveRef(n, btn, tk) {
    var box = el("ref-" + n), msg = el("ref-msg-" + n), val = {};
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll("textarea[data-q]"), function (t) { val[t.getAttribute("data-q")] = str(t.value); });
    if (!Object.keys(val).some(function (k) { return val[k]; })) { if (msg) msg.textContent = "כדאי לכתוב לפחות תשובה אחת."; return; }
    btn.disabled = true; if (msg) msg.textContent = "שומרים…";
    var body = { kind: "reflect", track: str(S.me.track) === "הובלה" ? "h" : "k", s: Number(n), k: tk, name: str(S.me.name), school: str(S.me.school), value: val };
    fetch(TIK_API.split("?")[0], { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        btn.disabled = false;
        if (msg) msg.textContent = r && r.ok ? "נשמר. אפשר לחזור ולעדכן." : "לא נשמר (" + ((r && r.error) || "שגיאה") + "). לנסות שוב.";
      })
      .catch(function () { btn.disabled = false; if (msg) msg.textContent = "אין חיבור לשרת. לנסות שוב בעוד רגע."; });
  }
  function renderTik() {
    var box = el("v2-other"), tk = w.SH_auth && w.SH_auth.token ? w.SH_auth.token() : "";
    var hov = str(S.me.track) === "הובלה";
    box.innerHTML = '<div class="v2-card"><p class="v2-eyebrow">' + esc(str(S.me.school)) + '</p><h2>תיק ההטמעה הבית ספרי</h2>' +
      '<p>כל מפגש מוסיף פרק לתוכנית ההטמעה של בית הספר. מה שכותבים בדף המלווה נשמר כאן לבד.</p></div><div id="tik-ch"><div class="v2-card"><p>טוענים…</p></div></div>';
    var ch1 = '<div class="v2-card"><p class="v2-eyebrow">פרק 1 · מפגש 1</p><h3>המיפוי</h3><p>שאלון לצוות, והנתונים של בית הספר בדשבורד.</p>' +
      '<p><a href="mipui/?v=data' + (tk ? "&k=" + encodeURIComponent(tk) : "") + '" target="_blank" rel="noopener">פתיחת הדשבורד</a></p></div>';
    fetch(TIK_API + encodeURIComponent(tk)).then(function (r) { return r.json(); }).then(function (d) {
      var h = ch1;
      Object.keys(TIK_CH).forEach(function (n) {
        if (TIK_TRACK[n] && TIK_TRACK[n] !== (hov ? "h" : "k")) return;
        var c = TIK_CH[n], v = (d && d.s && d.s[n]) || {}, body = "";
        c.groups.forEach(function (g) {
          var rows = g[1].map(function (f) {
            /* 25.11.26: תאריך משדה date (2026-12-08) מוצג 8.12.2026 */
            var iso = function (x) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x); return m ? +m[3] + "." + +m[2] + "." + m[1] : x; };
            var val = iso(str(v[f[0]])); if (f[2] && str(v[f[2]])) val += (val ? " · " : "") + "מתי: " + iso(str(v[f[2]]));
            if (f[4] && str(v[f[4]])) val += (val ? " · " : "") + "עם מי: " + str(v[f[4]]);
            if (!val) return "";
            var shown = f[3] === "link" && /^https?:\/\//.test(val) ? '<a href="' + esc(val) + '" target="_blank" rel="noopener">' + esc(val) + "</a>" : esc(val).replace(/\n/g, "<br>");
            return "<li><b>" + esc(f[1]) + ":</b> " + shown + "</li>";
          }).join("");
          if (rows) body += "<h4>" + esc(g[0]) + '</h4><ul class="v2-mats">' + rows + "</ul>";
        });
        /* 2.11.26: התגובה של מיטל על ההגשה (נכתבת ממסך "הגשות" במבט שלה, נשמרת בלשונית "תגובות") */
        var rp = d && d.r && d.r[n];
        /* 3.11.26: רפלקציה לקראת המפגש הבא, אחרי שהוגש: ארבע שאלות, נשמרות בשרת המפגשים ומיטל רואה במסך ההגשות */
        var rf = d && d.ref && d.ref[n];
        h += '<div class="v2-card"><p class="v2-eyebrow">פרק ' + n + " · מפגש " + n + "</p><h3>" + esc(c.t) + "</h3>" +
          (body || "<p>עוד לא נכתב כאן. ממלאים בדף המלווה של המפגש.</p>") +
          (rp && str(rp.text) ? '<div class="v2-tip" style="margin-top:12px"><b>התגובה של מיטל</b>' + (str(rp.at) ? ' · <span translate="no">' + esc(rp.at) + "</span>" : "") +
            "<br>" + esc(rp.text).replace(/\n/g, "<br>") + "</div>" : "") +
          '<p><a href="' + esc(extPageUrl(Number(n))) + '" target="_blank" rel="noopener">עריכה בדף המלווה</a></p>' +
          (str(v.submitted) ? renderRef(n, rf) : "") + "</div>";
      });
      el("tik-ch").innerHTML = h;
      el("tik-ch").onclick = function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest("button[data-ref]") : null;
        if (b && !b.disabled) saveRef(b.getAttribute("data-ref"), b, tk);
      };
    }).catch(function () { el("tik-ch").innerHTML = ch1 + '<div class="v2-card"><p>התיק לא נטען כרגע. נסו לרענן בעוד רגע.</p></div>'; });
  }

  /* ------------------------------------------------------------------ */
  /* הפעלה                                                              */
  /* ------------------------------------------------------------------ */

  function content(what, extra) {
    return w.SH_auth.get("content", "&what=" + encodeURIComponent(what) + (extra || ""));
  }

  /* נקודת הקצה של משימה 12 ("הנוכחות שלי", 16.11). עד שתיכתב חוזר noaction,
     ואז אין נתוני התקדמות — ולא ממציאים. */
  function progress() {
    return w.SH_auth.api("myProgress").then(function (r) {
      return (r && r.ok) ? r : null;
    }).catch(function () { return null; });
  }

  function loadAll() {
    boot("רגע, טוענים את הסביבה", "מביאים את המפגשים שלך.");

    return Promise.all([
      content("list", "&track=" + encodeURIComponent(S.me.track)),
      content("next", "&track=" + encodeURIComponent(S.me.track)),
      progress(),
      /* חדשות וחידושים: כישלון כאן לא עוצר את הסביבה, רק משאיר את הטאב ריק */
      w.SH_news ? w.SH_news.load(function () { return w.SH_auth.get("news"); }) : null
    ]).then(function (res) {
      var list = res[0], nx = res[1];
      if (!list || list.ok !== true) {
        var e = list && list.error;
        boot("לא הצלחנו לטעון את המפגשים",
          e === "badtrack"
            ? "המסלול הרשום אצלנו לא זוהה. כדאי לכתוב למיטל כדי שתשלים את זה."
            : "השרת ענה, אבל בלי תוכן המפגשים. אפשר לנסות שוב.",
          { bad: true, retry: e === "badtrack" ? null : function () { loadAll(); } });
        return;
      }
      S.meta = list.meta || null;
      S.today = str(list.today);
      S.sessions = list.sessions || [];
      S.next = (nx && nx.ok) ? nx.next : null;
      S.prog = res[2];
      hideBoot();
      route();
    }).catch(function () {
      boot("אין חיבור לשרת",
        "ניסינו שלוש פעמים ולא קיבלנו תשובה. אפשר לנסות שוב, ואם זה חוזר — " +
        'לכתוב ל<a href="mailto:mlypeleg@gmail.com">מיטל</a>.',
        { bad: true, retry: function () { loadAll(); } });
    });
  }

  /* ------------------------------------------------------------------ */
  /* מי נכנס: רכז/ת (?t=) · מיטל (key=adm-) · אלנט (key=view-)          */
  /* ------------------------------------------------------------------ */

  var TEAM_KEY = "shag.teamkey";
  var ADMIN_VIEWS = /(?:^|&)v=(home|kit|desk|ans|att|subs|people|set)(?:&|$)/;

  function keyFrom(text) {
    var t = String(text || "").trim();
    var m = t.match(/[?&#](?:key|k)=((?:adm|view)-[0-9a-z-]{8,64})/i) || t.match(/^((?:adm|view)-[0-9a-z-]{8,64})$/i);
    return m ? m[1] : "";
  }

  /* המפתח מהכתובת נשמר בדפדפן ונמחק מסרגל הכתובת מיד — שלא יופיע בהיסטוריה,
     בצילום מסך או בשיתוף מסך בזום. ה-# של המסך נשאר, בלי המפתח. */
  function adminEntry() {
    var fromUrl = keyFrom(w.location.search) || keyFrom(w.location.hash);
    if (fromUrl) {
      try { w.localStorage.setItem(TEAM_KEY, fromUrl); } catch (e) { /* חלון פרטי */ }
      var h = String(w.location.hash || "").replace(/^#/, "").split("&")
        .filter(function (kv) { return !/^(key|k)=/i.test(kv); }).join("&");
      try { w.history.replaceState(null, "", w.location.pathname + (h ? "#" + h : "")); } catch (e2) { /* דפדפן ישן */ }
      return { key: fromUrl };
    }
    /* מפתח אישי בכתובת = רכז/ת, גם אם בדפדפן הזה שמור מפתח של מיטל
       (כך "לפתוח כרכז/ת" עובד מאותו מחשב). */
    if (w.SH_auth && w.SH_auth.token && w.SH_auth.token()) return null;
    var stored = "";
    try { stored = keyFrom(w.localStorage.getItem(TEAM_KEY) || ""); } catch (e3) { stored = ""; }
    if (stored) return { key: stored };
    /* הפניה מ-team.html בלי מפתח: שער ההדבקה של מיטל, לא הודעת "קישור אישי" */
    if (ADMIN_VIEWS.test(String(w.location.hash || "").replace(/^#/, ""))) return { key: "" };
    return null;
  }

  function start() {
    wireSide();

    var adm = adminEntry();
    if (adm && w.SH_admin) {
      el("sh-boot").hidden = true;
      w.SH_admin.start(adm.key);
      return;
    }

    w.addEventListener("hashchange", route);
    d.addEventListener("visibilitychange", function () { if (!d.hidden && S.stepTimer) pollStep(); });
    boot("רגע, טוענים את הסביבה", "אם זה לוקח יותר מכמה שניות — כדאי לרענן את הדף.");

    if (!w.SH_auth) {
      boot("חסר קובץ הכניסה", "assets/auth.js לא נטען, ולכן אין כניסה לסביבה.", { bad: true });
      return;
    }

    w.SH_auth.ensure().then(function (me) {
      S.me = me || {};
      loadAll();
    }, function () {
      if (authScreenUp()) { el("sh-boot").hidden = true; return; }
      boot("צריך את הקישור האישי",
        "הכניסה לאדווה, סביבת הלמידה של שגרירי החדשנות, היא דרך הקישור האישי שנשלח אליך בהודעה " +
        "(בקבוצת הוואטסאפ של הקהילה, ושוב במייל). הוא נראה כך: " +
        '<span dir="ltr" translate="no">/shagririm/?t=…</span>',
        { bad: true });
    });
  }

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start);
  else start();

  /* נחשף לבדיקות ולקבצים הבאים. SH_home נשאר כשם נרדף: attend.js קורא
     ל-SH_home.refresh() אחרי רישום מוצלח. */
  w.SH_shell = {
    go: nav,
    refresh: loadAll,
    setStep: setLive,
    beatsHtml: beatsHtml,
    drawer: drawer,
    esc: esc,
    matsHtml: matsHtml,
    state: function () { return { track: S.me && S.me.track, view: S.view, session: S.sel, step: S.live.step, sessions: S.sessions.length }; }
  };
  w.SH_home = { refresh: loadAll, go: nav, openSession: function (n) { nav("#s=" + n); }, state: w.SH_shell.state };
})(window, document);
