/* نصوص الواجهة. لإضافة لغة: انسخ كائن UI.ar إلى UI.en مثلًا وترجم القيم،
   وأضف data/stories.en.js، ثم غيّر LANG. */
var UI = {};

UI.ar = {
  appName: "أبطال صغار",
  dir: "rtl",
  speechLang: "ar",
  home: "الرئيسية",
  back: "رجوع",
  mute: "كتم الصوت",
  unmute: "تشغيل الصوت",
  greeting: "السلام عليكم يا بطل! أنا الهدهد، صديقك. هيا نتعرّف على أبطال صغار من تاريخنا!",
  chooseGame: "اختر لعبة",
  chooseStory: "اختر قصة",
  stories: "القصص",
  gameAdventure: "مغامرة القصة",
  gameOrder: "رتّب الأحداث",
  gameWho: "من هو البطل؟",
  myStars: "نجومي",
  install: "ثبّت اللعبة",
  value: "القيمة",
  start: "ابدأ",
  next: "التالي",
  finish: "النهاية",
  sceneOf: "المشهد {n} من {total}",
  starsOf: "{n} من {total}",
  readToMe: "اقرأ لي",
  stopReading: "أوقف القراءة",
  tryAgain: "حاول مرة أخرى",
  correctCheer: ["أحسنت!", "رائع!", "ممتاز يا بطل!", "ما شاء الله!"],
  wrongCheer: ["لا بأس، فكّر مرة أخرى", "قريب! جرّب مرة ثانية", "حاول مرة أخرى، أنت تستطيع"],
  storyEnd: "انتهت القصة!",
  lesson: "الدرس",
  source: "المصدر",
  grade: "درجة الحديث",
  openSource: "افتح المصدر",
  starsEarned: "النجوم التي ربحتها",
  playAgain: "العب مرة أخرى",
  orderIntro: "انقر على الأحداث بالترتيب: ماذا حدث أولًا؟ ثم ماذا بعده؟",
  orderYourList: "ترتيبك",
  orderEmpty: "انقر حدثًا من الأسفل ليظهر هنا",
  undo: "تراجع",
  check: "تحقّق",
  orderRight: "أحسنت! الترتيب صحيح",
  orderWrong: "بعض الأحداث في غير مكانها. الأحداث الصحيحة بقيت، رتّب الباقي!",
  whoIntro: "اقرأ الدليل، ثم اختر البطل",
  clue: "الدليل {n}",
  whoRight: "أحسنت! إنه {hero}",
  whoWrong: "ليس هذا البطل. إليك دليلًا أوضح!",
  whoReveal: "البطل هو {hero}. ستعرفه في المرة القادمة!",
  nextRound: "بطل آخر",
  noStories: "لا توجد قصص بعد.",
  starsTotal: "مجموع نجومك",
  starsHint: "اجمع النجوم بلعب كل لعبة في كل قصة",
  resetProgress: "ابدأ من جديد",
  resetConfirm: "هل تريد مسح كل النجوم والبدء من جديد؟",
  installTitle: "ثبّت اللعبة على جهازك",
  installIntro: "بعد التثبيت تظهر اللعبة على شاشة الجهاز مثل أي تطبيق، وتعمل بلا إنترنت.",
  installAndroidTitle: "على أندرويد (متصفح كروم)",
  installAndroidSteps: ["افتح قائمة المتصفح (النقاط الثلاث في الأعلى)", "اختر \"تثبيت التطبيق\" أو \"إضافة إلى الشاشة الرئيسية\"", "وافق، وستجد الأيقونة على شاشتك"],
  installButton: "ثبّت الآن",
  installIosTitle: "على آيفون وآيباد (متصفح سفاري)",
  installIosSteps: ["انقر زر المشاركة (مربع وفيه سهم للأعلى) أسفل الشاشة", "اختر \"إضافة إلى الشاشة الرئيسية\"", "انقر \"إضافة\""],
  installDone: "اللعبة مثبّتة على جهازك. أحسنت!",
  installFileNote: "التثبيت يعمل فقط عند فتح اللعبة من رابط الموقع على الإنترنت، لا من ملف على الجهاز.",
  parentsNote: "للآباء: لا إعلانات ولا حسابات ولا اتصال بالإنترنت، إلا رابط «افتح المصدر» في آخر القصة إن فتحتموه. التقدم يُحفظ على هذا الجهاز فقط."
};

var LANG = "ar";

/* t("key") أو t("key", {n: 1}) */
function t(key, vars) {
  var dict = UI[LANG] || UI.ar;
  var s = dict[key];
  if (s === undefined) s = UI.ar[key];
  if (s === undefined) return key;
  if (typeof s === "string" && vars) {
    s = s.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] !== undefined ? String(vars[k]) : m;
    });
  }
  return s;
}

function getStories() {
  var all = window.STORIES || {};
  var list = all[LANG] || all.ar || [];
  return Array.isArray(list) ? list : [];
}
