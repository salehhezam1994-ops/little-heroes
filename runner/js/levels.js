/* بيانات المستويات. يمكن ضبطها هنا دون لمس بقية الكود.

   كل حدث في "events":
     at    : الثانية التي يصل فيها العدّاء إلى مكان الحدث (بالسرعة الأساسية).
     type  : rock (صخرة، تُقفز) | log (جذع نخل، يُقفز) | branch (غصن سَمُر، يُنزلق تحته)
             dates (تمر) | camel (جمل شارد) | bundle (صُرّة تصير أرامًا ونقطة حفظ)
             sandals (النعال الخفيفة) | shield (الدرقة) | boulder (صخرة معلقة، المستوى 3)
     lane  : 0 يسار، 1 وسط، 2 يمين.
     n     : عدد التمرات (للتمر). arc: true تجعل التمر قوسًا فوق عائق.
     spd   : سرعة الجمل نسبةً إلى سرعة العدّاء (0.4 بطيء سهل، 0.9 سريع جدًا).
     to, after : الجمل يغيّر مساره إلى "to" بعد "after" ثانية من بدء جريه.
     side  : للصخرة المعلقة: "left" أو "right" (ومفتاحها في المسار الخارجي من الجهة نفسها).

   dust: start نقطة البداية (0 قريب، 1 يختفي الغبار)، close ما يقترب في الثانية حين تجري بلا تعثر،
         stumble ما يبتعد مع كل تعثر، dash ما يقترب في الثانية أثناء ركضة الأكوع، boulder أثر الصخرة،
         clear ما يقترب مع كل عائق تعبره نظيفًا في مسارك، catch عتبة "لحقتهم" (فيُلقون صُرّة أو جملًا ويبتعدون)،
         drops أقصى عدد إلقاءات في المستوى. */
var LR = window.LR || (window.LR = {});

LR.THEMES = {
  dawn: {
    sky: ["#2B2D5C", "#7a4f78", "#E86F68", "#F6C28B"],
    sun: "#FFF4E0", sunY: 0.92,
    far: "#8a5a7a", mid: "#b5716f", near: "#3E7C59",
    ground: ["#e9b980", "#f3cf9c"], road: ["#f6d7a6", "#fde6bf"], stripe: "rgba(160,100,50,0.10)",
    edge: "rgba(120,70,40,0.25)", decor: "palm", foot: "#FFF4E0", dustCol: "#b98a62"
  },
  harra: {
    sky: ["#3A3440", "#C9503A", "#F28C38", "#FFD29D"],
    sun: "#FFD29D", sunY: 0.8,
    far: "#5a3a3c", mid: "#3A3440", near: "#1F1B24",
    ground: ["#3A3440", "#4a3f4a"], road: ["#7a5c5a", "#8e6b63"], stripe: "rgba(20,10,20,0.16)",
    edge: "rgba(255,210,157,0.25)", decor: "lava", foot: "#FFD29D", dustCol: "#a47a5a"
  },
  mountain: {
    sky: ["#2A1E3D", "#3B2C5E", "#7A4B8C", "#E58B88"],
    sun: "#FFC9A9", sunY: 0.95,
    far: "#7A4B8C", mid: "#5a3f78", near: "#3B2C5E",
    ground: ["#a8728a", "#c98f8f"], road: ["#e0a38f", "#FFC9A9"], stripe: "rgba(59,44,94,0.13)",
    edge: "rgba(42,30,61,0.3)", decor: "cliff", foot: "#FFF0E0", dustCol: "#b08068"
  }
};

LR.LEVELS = [
  {
    id: 1,
    name: "يا صباحاه!",
    theme: "dawn",
    intro: true,
    duration: 45,
    speed: 8, maxSpeed: 9,
    breathPerDate: 0.12,
    camelRunAt: 30,           // يبدأ الجمل الجري حين يقترب العدّاء إلى هذه المسافة (متر)
    camelsReturn: true,       // الجمل الذي يفوت الطفل يعود فيجري أمامه مرة أخرى (رفقًا بالصغار)
    dust: { start: 0.35, close: 0.010, clear: 0.02, stumble: 0.12, dash: 0.06, boulder: 0, catch: 0.12, drops: 2 },
    camels: 5,
    stars: [
      { kind: "reach" },
      { kind: "camels", n: 5 },
      { kind: "dates", n: 30 }
    ],
    card: {
      text: "صعد سلمة بن الأكوع تلًّا، ونادى نحو المدينة ثلاثًا: يا صباحاه!",
      src: "صحيح مسلم ١٨٠٧"
    },
    events: [
      { at: 2, type: "dates", lane: 1, n: 5 },
      { at: 4, type: "camel", lane: 1, spd: 0.35 },
      { at: 8, type: "dates", lane: 0, n: 5 },
      { at: 10.5, type: "log", lane: 1 },
      { at: 10.5, type: "dates", lane: 1, n: 4, arc: true },
      { at: 13, type: "camel", lane: 0, spd: 0.35 },
      { at: 15, type: "dates", lane: 2, n: 6 },
      { at: 18, type: "rock", lane: 0 },
      { at: 19.5, type: "dates", lane: 1, n: 5 },
      { at: 21, type: "camel", lane: 2, spd: 0.35 },
      { at: 24.5, type: "log", lane: 2 },
      { at: 24.5, type: "dates", lane: 2, n: 4, arc: true },
      { at: 27, type: "dates", lane: 0, n: 5 },
      { at: 28, type: "camel", lane: 1, spd: 0.4 },
      { at: 30, type: "rock", lane: 0 },
      { at: 32, type: "dates", lane: 1, n: 6 },
      { at: 33, type: "camel", lane: 0, spd: 0.4 },
      { at: 35, type: "log", lane: 2 },
      { at: 37.5, type: "dates", lane: 2, n: 6 },
      { at: 40, type: "rock", lane: 1 },
      { at: 41.5, type: "dates", lane: 0, n: 5 }
    ]
  },
  {
    id: 2,
    name: "الحرّة السوداء",
    theme: "harra",
    duration: 60,
    speed: 9.5, maxSpeed: 11,
    breathPerDate: 0.1,
    camelRunAt: 30,
    dust: { start: 0.40, close: 0.005, clear: 0.025, stumble: 0.21, dash: 0.07, boulder: 0, catch: 0.12, drops: 3 },
    camels: 8,
    stars: [
      { kind: "reach" },
      { kind: "camels", n: 8 },
      { kind: "cairns", n: 4 }
    ],
    card: {
      text: "ثم جرى سلمة وراءهم على قدميه وحده، وجعل كلما ألقوا شيئًا يضع عليه حجارة علامة.",
      src: "صحيح مسلم ١٨٠٧"
    },
    events: [
      { at: 2, type: "dates", lane: 1, n: 5 },
      { at: 4, type: "camel", lane: 1, spd: 0.4 },
      { at: 7, type: "branch", lane: 1 },
      { at: 6.6, type: "dates", lane: 1, n: 3 },
      { at: 9.5, type: "bundle", lane: 0 },
      { at: 11, type: "camel", lane: 2, spd: 0.4, to: 1, after: 2 },
      { at: 13, type: "rock", lane: 2 },
      { at: 14.5, type: "dates", lane: 0, n: 6 },
      { at: 17, type: "rock", lane: 0 },
      { at: 17, type: "branch", lane: 1 },
      { at: 18, type: "dates", lane: 2, n: 5 },
      { at: 20, type: "sandals", lane: 1 },
      { at: 21.5, type: "camel", lane: 0, spd: 0.45 },
      { at: 23, type: "log", lane: 1 },
      { at: 23, type: "dates", lane: 1, n: 4, arc: true },
      { at: 25, type: "bundle", lane: 2 },
      { at: 27, type: "dates", lane: 1, n: 6 },
      { at: 28.5, type: "camel", lane: 1, spd: 0.45, to: 2, after: 2.5 },
      { at: 31, type: "branch", lane: 0 },
      { at: 31, type: "rock", lane: 2 },
      { at: 32.5, type: "camel", lane: 1, spd: 0.45 },
      { at: 33.5, type: "dates", lane: 0, n: 5 },
      { at: 35.5, type: "camel", lane: 2, spd: 0.45 },
      { at: 37, type: "bundle", lane: 1 },
      { at: 39, type: "rock", lane: 1 },
      { at: 39, type: "dates", lane: 1, n: 4, arc: true },
      { at: 41, type: "branch", lane: 2 },
      { at: 42, type: "dates", lane: 0, n: 5 },
      { at: 43.5, type: "camel", lane: 0, spd: 0.45, to: 1, after: 2 },
      { at: 46, type: "bundle", lane: 0 },
      { at: 48, type: "log", lane: 0 },
      { at: 48, type: "branch", lane: 1 },
      { at: 49, type: "dates", lane: 2, n: 6 },
      { at: 50.5, type: "camel", lane: 1, spd: 0.5 },
      { at: 53.5, type: "bundle", lane: 2 },
      { at: 55.5, type: "dates", lane: 1, n: 5 },
      { at: 57.5, type: "rock", lane: 0 }
    ]
  },
  {
    id: 3,
    name: "مضيق الجبل",
    theme: "mountain",
    duration: 75,
    speed: 10.5, maxSpeed: 12.5,
    breathPerDate: 0.11,
    camelRunAt: 30,
    climax: true,
    dust: { start: 0.45, close: 0.003, clear: 0.03, stumble: 0.24, dash: 0.08, boulder: 0.10, catch: 0.10, drops: 4 },
    camels: 12,
    stars: [
      { kind: "reach" },
      { kind: "camels", n: 12 },
      { kind: "stumbles", n: 2 }
    ],
    card: {
      text: "استنقذ سلمة الإبل كلها وحده، فقال النبي ﷺ: خير رجّالتنا سلمة.",
      src: "صحيح مسلم ١٨٠٧"
    },
    badge: "خير رجّالتنا",
    events: [
      { at: 2, type: "dates", lane: 1, n: 5 },
      { at: 3.5, type: "camel", lane: 1, spd: 0.45 },
      { at: 6, type: "rock", lane: 0 },
      { at: 6, type: "log", lane: 2 },
      { at: 7.5, type: "camel", lane: 0, spd: 0.45 },
      { at: 8.5, type: "dates", lane: 2, n: 5 },
      { at: 10.5, type: "shield", lane: 1 },
      { at: 12, type: "branch", lane: 1 },
      { at: 12, type: "rock", lane: 2 },
      { at: 13.5, type: "boulder", lane: 0, side: "left" },
      { at: 15, type: "camel", lane: 2, spd: 0.45, to: 1, after: 2 },
      { at: 16.5, type: "dates", lane: 1, n: 6 },
      { at: 18.5, type: "log", lane: 0 },
      { at: 18.5, type: "branch", lane: 2 },
      { at: 20, type: "camel", lane: 1, spd: 0.5 },
      { at: 22, type: "bundle", lane: 2 },
      { at: 24, type: "rock", lane: 1 },
      { at: 24, type: "dates", lane: 1, n: 4, arc: true },
      { at: 25.5, type: "dates", lane: 0, n: 5 },
      { at: 26, type: "camel", lane: 0, spd: 0.5, to: 1, after: 2.5 },
      { at: 28.5, type: "branch", lane: 0 },
      { at: 28.5, type: "branch", lane: 1 },
      { at: 30, type: "boulder", lane: 2, side: "right" },
      { at: 31.5, type: "camel", lane: 2, spd: 0.5 },
      { at: 32.5, type: "dates", lane: 2, n: 5 },
      { at: 34.5, type: "log", lane: 1 },
      { at: 34.5, type: "rock", lane: 0 },
      { at: 36, type: "camel", lane: 1, spd: 0.5 },
      { at: 37.5, type: "dates", lane: 1, n: 5 },
      { at: 39.5, type: "bundle", lane: 0 },
      { at: 41.5, type: "branch", lane: 2 },
      { at: 41.5, type: "rock", lane: 1 },
      { at: 42.5, type: "camel", lane: 0, spd: 0.5, to: 2, after: 2 },
      { at: 44, type: "dates", lane: 0, n: 6 },
      { at: 46.5, type: "rock", lane: 2 },
      { at: 46.5, type: "log", lane: 0 },
      { at: 47.5, type: "camel", lane: 1, spd: 0.55 },
      { at: 49.5, type: "boulder", lane: 0, side: "left" },
      { at: 50.5, type: "dates", lane: 1, n: 5 },
      { at: 52, type: "camel", lane: 2, spd: 0.55, to: 1, after: 2 },
      { at: 54.5, type: "branch", lane: 1 },
      { at: 55.5, type: "rock", lane: 0 },
      { at: 56.5, type: "camel", lane: 1, spd: 0.55 },
      { at: 58, type: "dates", lane: 2, n: 6 },
      { at: 59.5, type: "bundle", lane: 1 },
      { at: 61, type: "camel", lane: 1, spd: 0.88 },
      { at: 63, type: "rock", lane: 2 },
      { at: 63, type: "branch", lane: 0 },
      { at: 65, type: "dates", lane: 1, n: 6 },
      { at: 67.5, type: "log", lane: 2 },
      { at: 69, type: "dates", lane: 0, n: 5 },
      { at: 71, type: "rock", lane: 1 }
    ]
  }
];

/* محطتان مقفلتان في الخريطة للمرحلة التالية (للفضول فقط) */
LR.FUTURE_STATIONS = [
  { id: 4, name: "ماء ذي قرد" },
  { id: 5, name: "السباق إلى المدينة" }
];
