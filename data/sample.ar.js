/* بيانات تجريبية للاختبار فقط.
   تُستخدم فقط إذا لم يكن ملف data/stories.ar.js موجودًا أو لم يعرّف window.STORIES.ar.
   هذه ليست قصصًا حقيقية؛ القصص الحقيقية يكتبها الكاتب في stories.ar.js */
window.STORIES = window.STORIES || {};
if (!window.STORIES.ar || !window.STORIES.ar.length) {
  window.STORIES.ar = [
    {
      id: "sample-palm",
      hero: "بطل تجريبي",
      heroGender: "boy",
      title: "قصة تجريبية: النخلة",
      value: "التجربة والاختبار",
      icon: "palm",
      source: { text: "مصدر تجريبي", grade: "تجريبي", url: "https://example.com/" },
      scenes: [
        { icon: "palm", text: "هذا مشهد تجريبي أول. في البستان نخلة طويلة خضراء." },
        { icon: "group", text: "اجتمع الأصدقاء حول المعلّم يستمعون إليه بأدب." },
        { icon: "question", text: "سأل المعلّم سؤالًا صعبًا.",
          choice: { question: "ماذا يفعل البطل المؤدب؟",
            options: [
              { text: "ينتظر دوره ويستمع", correct: true, feedback: "أحسنت! الأدب جميل." },
              { text: "يصرخ بالإجابة", correct: false, feedback: "لا بأس، فكّر مرة أخرى: ماذا يفعل المؤدب؟" }
            ] } },
        { icon: "book", text: "تعلّم البطل درسًا جديدًا وفرح به كثيرًا." },
        { icon: "star", text: "وفي النهاية شكر الجميع وعادوا إلى بيوتهم سعداء." }
      ],
      lesson: "الأدب مع الكبار يجعلك محبوبًا.",
      events: ["ذهب الأصدقاء إلى البستان", "اجتمعوا حول المعلّم", "سأل المعلّم سؤالًا", "انتظر البطل دوره", "عادوا سعداء"],
      clues: ["بطل يحب الأدب", "كان قرب نخلة", "اسمه: بطل تجريبي"]
    },
    {
      id: "sample-horse",
      hero: "بطلة تجريبية",
      heroGender: "girl",
      title: "قصة تجريبية: الفرس",
      value: "سرعة البديهة",
      icon: "horse",
      source: { text: "مصدر تجريبي ثانٍ", grade: "تجريبي", url: "https://example.com/" },
      scenes: [
        { icon: "house", text: "في بيت صغير جميل كانت البطلة تلعب بألعابها." },
        { icon: "doll", text: "كان عندها فرس من القماش له جناحان." },
        { icon: "question", text: "سألها ضيف: فرس بجناحين؟",
          choice: { question: "بماذا أجابت البطلة الذكية؟",
            options: [
              { text: "سكتت ولم تقل شيئًا", correct: false, feedback: "حاول مرة أخرى، البطلة كانت ذكية وسريعة الجواب." },
              { text: "أجابت بجواب ذكي سريع", correct: true, feedback: "رائع! هذه سرعة البديهة." },
              { text: "بكت", correct: false, feedback: "لا، لم تبكِ. جرّب مرة أخرى!" }
            ] } },
        { icon: "heart", text: "ضحك الجميع وفرحوا بذكائها." },
        { icon: "sun", text: "وصار الجميع يتذكرون هذه القصة الجميلة." }
      ],
      lesson: "فكّر بسرعة وتكلّم بلطف.",
      events: ["كانت البطلة تلعب", "رأى الضيف الفرس", "سألها عن الجناحين", "أجابت جوابًا ذكيًا", "ضحك الجميع"],
      clues: ["بطلة صغيرة ذكية", "كانت تلعب بألعابها", "عندها فرس له جناحان"]
    }
  ];
}
