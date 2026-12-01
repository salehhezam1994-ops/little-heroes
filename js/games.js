/* الألعاب الثلاث. كل لعبة دالة تستقبل الحاوية (view) والقصة، وترسم نفسها فيها. */

var Games = {};

function storyChoicesCount(story) {
  var n = 0, sc = story.scenes || [];
  for (var i = 0; i < sc.length; i++) if (sc[i].choice) n++;
  return n;
}

/* أقصى نجوم كل لعبة لقصة واحدة */
function maxStars(story, game) {
  if (game === "adventure") return storyChoicesCount(story) + 1; // نجمة لكل اختيار من أول محاولة + نجمة الإكمال
  return 3;
}

function safeUrl(u) {
  return (typeof u === "string" && /^https?:\/\//i.test(u)) ? u : null;
}

function clear(view) { while (view.firstChild) view.removeChild(view.firstChild); }

/* تفريغ الشاشة والصعود إلى أعلاها: عند كل انتقال إلى مشهد أو نتيجة جديدة */
function freshScreen(view) {
  clear(view);
  window.scrollTo(0, 0);
}

/* منطقة رد الهدهد: تُنشأ مرة واحدة ويتغير ما بداخلها فقط (عند رد جديد)، فيقرؤه قارئ الشاشة. */
function narratorBox(text, mood) {
  var box = el("div", { class: "narrator-live", "aria-live": "polite" });
  function set(txt, md, still) {
    clear(box);
    box.appendChild(hoopoeSays(txt, md || "normal", still));
  }
  set(text, mood);
  return { node: box, set: set };
}

function storyHeader(story) {
  return el("div", { class: "story-head" }, [
    heroFrame(story.hero, true),
    el("h2", { class: "story-title", text: story.title })
  ]);
}

/* ================= ١) مغامرة القصة ================= */
Games.adventure = function (view, story) {
  var scenes = story.scenes || [];
  var idx = 0;
  var earned = 0;

  function renderScene() {
    freshScreen(view);
    Speech.stop();
    var scene = scenes[idx];
    var answered = !scene.choice;
    var firstTry = true;

    view.appendChild(storyHeader(story));
    view.appendChild(el("p", { class: "progress-text", text: t("sceneOf", { n: idx + 1, total: scenes.length }) }));

    var progress = el("div", { class: "progress-bar", "aria-hidden": "true" }, [el("span")]);
    progress.firstChild.style.width = Math.round(((idx + 1) / scenes.length) * 100) + "%";
    view.appendChild(progress);

    var card = el("section", { class: "card scene-card fade-in" }, [
      el("div", { class: "scene-icon" }, [icon(scene.icon || "star", "xl")]),
      el("p", { class: "scene-text", text: scene.text }),
      readButton(function () { return scene.text + (scene.choice ? " " + scene.choice.question : ""); })
    ]);
    view.appendChild(card);

    var feedback = el("div", { class: "feedback", "aria-live": "polite" });
    var nextBtn = button(idx === scenes.length - 1 ? t("finish") : t("next"), function () {
      if (idx < scenes.length - 1) { idx++; renderScene(); } else { renderEnd(); }
    }, "btn-primary btn-next", null);

    if (scene.choice) {
      nextBtn.hidden = true;
      var q = el("section", { class: "choice fade-in" }, [
        el("h3", { class: "choice-q", text: scene.choice.question })
      ]);
      var opts = el("div", { class: "options" });
      var options = scene.choice.options || [];
      options.forEach(function (opt) {
        var b = el("button", { type: "button", class: "btn option-btn" }, [el("span", { text: opt.text })]);
        b.addEventListener("click", function () {
          if (answered) return;
          clear(feedback);
          if (opt.correct) {
            answered = true;
            b.classList.add("is-correct");
            var all = opts.querySelectorAll("button");
            for (var i = 0; i < all.length; i++) all[i].disabled = true;
            if (firstTry) earned++;
            Sound.success();
            burstStar();
            feedback.appendChild(hoopoeSays(opt.feedback || pick(t("correctCheer")), "happy"));
            nextBtn.hidden = false;
            nextBtn.focus();
          } else {
            firstTry = false;
            b.classList.add("is-wrong");
            b.disabled = true;
            Sound.oops();
            feedback.appendChild(hoopoeSays((opt.feedback || pick(t("wrongCheer"))), "normal"));
          }
        });
        opts.appendChild(b);
      });
      q.appendChild(opts);
      view.appendChild(q);
    }
    view.appendChild(feedback);
    view.appendChild(el("div", { class: "actions" }, [nextBtn]));
  }

  function renderEnd() {
    freshScreen(view);
    Speech.stop();
    var max = maxStars(story, "adventure");
    var stars = Math.min(max, earned + 1);
    Store.setBest(story.id, "adventure", stars);
    Sound.success();

    view.appendChild(storyHeader(story));
    view.appendChild(hoopoeSays(t("storyEnd") + " " + pick(t("correctCheer")), "happy"));

    view.appendChild(el("section", { class: "card end-card fade-in" }, [
      el("h3", { text: t("starsEarned") }),
      starsRow(stars, max, true)
    ]));

    view.appendChild(el("section", { class: "card lesson-card fade-in" }, [
      el("h3", {}, [icon("heart", "sm"), " ", t("lesson")]),
      el("p", { class: "lesson-text", text: story.lesson || "" }),
      readButton(function () { return story.lesson || ""; })
    ]));

    var src = story.source || {};
    var url = safeUrl(src.url);
    view.appendChild(el("section", { class: "card source-card fade-in" }, [
      el("h3", {}, [icon("scroll", "sm"), " ", t("source")]),
      el("p", { class: "source-text", text: src.text || "" }),
      src.grade ? el("p", { class: "chip", text: t("grade") + ": " + src.grade }) : null,
      url ? el("a", { class: "btn source-link", href: url, target: "_blank", rel: "noopener noreferrer" }, [t("openSource"), " ↗"]) : null
    ]));

    view.appendChild(el("div", { class: "actions" }, [
      button(t("gameOrder"), function () { App.go("#/order/" + story.id); }, "btn-primary", "scroll"),
      button(t("playAgain"), function () { idx = 0; earned = 0; renderScene(); }, "", "star"),
      button(t("home"), function () { App.go("#/"); }, "", "house")
    ]));
  }

  if (!scenes.length) { view.appendChild(el("p", { text: t("noStories") })); return; }
  renderScene();
};

/* ================= ٢) رتّب الأحداث ================= */
Games.order = function (view, story) {
  var events = (story.events || []).slice();
  var n = events.length;
  var pool, placed, locked, attempts;

  function init() {
    var idxs = [];
    for (var i = 0; i < n; i++) idxs.push(i);
    pool = shuffle(idxs);
    // لا نبدأ والترتيب صحيح مصادفةً
    var guard = 0;
    while (n > 1 && isSorted(pool) && guard++ < 10) pool = shuffle(idxs);
    placed = [];
    locked = 0;   // عدد الأحداث الأولى المؤكدة صحتها
    attempts = 0;
  }

  function isSorted(a) {
    for (var i = 0; i < a.length; i++) if (a[i] !== i) return false;
    return true;
  }

  /* الرأس والهدهد يُرسمان مرة واحدة، ومع كل نقرة يُعاد رسم الجزء المتغير (body) فقط */
  var narr = null, body = null;

  function ensureSkeleton() {
    if (body && body.parentNode === view) return;
    freshScreen(view);
    view.appendChild(storyHeader(story));
    narr = narratorBox(t("orderIntro"), "normal");
    view.appendChild(narr.node);
    body = el("div", { class: "order-body" });
    view.appendChild(body);
  }

  /* message اختياري: إن لم يُعطَ يبقى كلام الهدهد الأخير كما هو */
  function render(message, mood) {
    ensureSkeleton();
    Speech.stop();
    if (message) narr.set(message, mood);
    clear(body);

    // ترتيب الطفل
    var list = el("ol", { class: "order-list card", "aria-label": t("orderYourList") });
    if (!placed.length) list.appendChild(el("li", { class: "order-empty", text: t("orderEmpty") }));
    placed.forEach(function (ev, i) {
      list.appendChild(el("li", { class: "order-item" + (i < locked ? " is-locked" : "") }, [
        el("span", { class: "order-num", text: String(i + 1) }),
        el("span", { class: "order-text", text: events[ev] }),
        i < locked ? el("span", { class: "order-ok", "aria-hidden": "true", text: "✓" }) : null
      ]));
    });
    body.appendChild(el("h3", { class: "section-title", text: t("orderYourList") }));
    body.appendChild(list);

    // البطاقات المتبقية
    if (pool.length) {
      var grid = el("div", { class: "order-pool" });
      pool.forEach(function (ev) {
        var b = el("button", { type: "button", class: "btn card order-card" }, [el("span", { text: events[ev] })]);
        b.addEventListener("click", function () {
          Sound.click();
          pool.splice(pool.indexOf(ev), 1);
          placed.push(ev);
          render();
        });
        grid.appendChild(b);
      });
      body.appendChild(grid);
    }

    var undo = button(t("undo"), function () {
      if (placed.length > locked) { pool.push(placed.pop()); render(); }
    }, "btn-undo", "back");
    undo.disabled = placed.length <= locked;

    var check = button(t("check"), doCheck, "btn-primary", "star");
    check.disabled = pool.length > 0;

    body.appendChild(el("div", { class: "actions" }, [check, undo]));
  }

  function doCheck() {
    attempts++;
    var firstBad = -1;
    for (var i = 0; i < placed.length; i++) if (placed[i] !== i) { firstBad = i; break; }
    if (firstBad === -1) {
      var stars = Math.max(1, 4 - attempts);
      Store.setBest(story.id, "order", stars);
      Sound.success();
      burstStar();
      renderWin(stars);
    } else {
      Sound.oops();
      locked = firstBad;
      var back = placed.splice(firstBad);
      pool = shuffle(pool.concat(back));
      render(t("orderWrong"), "normal");
    }
  }

  function renderWin(stars) {
    freshScreen(view);
    Speech.stop();
    view.appendChild(storyHeader(story));
    view.appendChild(hoopoeSays(t("orderRight"), "happy"));
    var list = el("ol", { class: "order-list card" });
    events.forEach(function (txt, i) {
      list.appendChild(el("li", { class: "order-item is-locked" }, [
        el("span", { class: "order-num", text: String(i + 1) }),
        el("span", { class: "order-text", text: txt })
      ]));
    });
    view.appendChild(el("section", { class: "card end-card fade-in" }, [
      el("h3", { text: t("starsEarned") }),
      starsRow(stars, 3, true)
    ]));
    view.appendChild(list);
    view.appendChild(el("div", { class: "actions" }, [
      button(t("gameWho"), function () { App.go("#/who"); }, "btn-primary", "question"),
      button(t("playAgain"), function () { init(); render(); }, "", "star"),
      button(t("home"), function () { App.go("#/"); }, "", "house")
    ]));
  }

  if (n < 2) { view.appendChild(el("p", { text: t("noStories") })); return; }
  init();
  render();
};

/* ================= ٣) من هو البطل؟ ================= */
Games.who = function (view) {
  var stories = getStories().filter(function (s) { return s.clues && s.clues.length; });
  var lastId = null;

  function newRound() {
    var candidates = stories.length > 1 ? stories.filter(function (s) { return s.id !== lastId; }) : stories;
    var story = pick(candidates);
    lastId = story.id;

    // الخيارات: البطل الصحيح + حتى ٣ أبطال آخرين (بأسماء مختلفة)
    var others = [], seen = {};
    seen[story.hero] = true;
    shuffle(getStories()).forEach(function (s) {
      if (!seen[s.hero] && others.length < 3) { seen[s.hero] = true; others.push(s.hero); }
    });
    var options = shuffle([story.hero].concat(others));
    var shown = 1;   // عدد الدلائل الظاهرة
    var done = false;

    /* العنوان والهدهد يُرسمان مرة واحدة في الجولة، ومع كل إجابة يُعاد رسم الجزء المتغير فقط */
    var narr = null, body = null;
    var animatedClues = 0; // الدلائل التي ظهرت بحركة من قبل، فلا تتكرر حركتها

    function ensureSkeleton() {
      if (body && body.parentNode === view) return;
      freshScreen(view);
      view.appendChild(el("h2", { class: "screen-title", text: t("gameWho") }));
      narr = narratorBox(t("whoIntro"), "normal");
      view.appendChild(narr.node);
      body = el("div", { class: "who-body" });
      view.appendChild(body);
    }

    function render(msg, mood) {
      ensureSkeleton();
      Speech.stop();
      if (msg) narr.set(msg, mood);
      clear(body);

      var clues = el("div", { class: "clues" });
      for (var i = 0; i < shown && i < story.clues.length; i++) {
        var isNew = i >= animatedClues;
        clues.appendChild(el("div", { class: "card clue-card" + (isNew ? " fade-in" : "") }, [
          el("span", { class: "chip", text: t("clue", { n: i + 1 }) }),
          icon("question", "sm"),
          el("p", { class: "clue-text", text: story.clues[i] })
        ]));
      }
      animatedClues = Math.max(animatedClues, Math.min(shown, story.clues.length));
      body.appendChild(clues);
      var visibleClues = story.clues.slice(0, shown).join(". ");
      body.appendChild(readButton(function () { return visibleClues; }));

      var grid = el("div", { class: "hero-options" });
      options.forEach(function (name) {
        var wasWrong = tried[name];
        var b = el("button", {
          type: "button",
          class: "hero-option" + (wasWrong ? " is-wrong" : ""),
          "aria-label": name
        }, [heroFrame(name)]);
        if (wasWrong || done) b.disabled = true;
        b.addEventListener("click", function () { answer(name); });
        grid.appendChild(b);
      });
      body.appendChild(grid);
    }

    var tried = {};

    function answer(name) {
      if (done) return;
      if (name === story.hero) {
        done = true;
        var stars = Math.max(1, 4 - shown); // دليل واحد = ٣ نجوم، دليلان = ٢، ثلاثة أو أكثر = ١
        Store.setBest(story.id, "who", stars);
        Sound.success();
        burstStar();
        renderWin(stars);
      } else {
        tried[name] = true;
        Sound.oops();
        if (shown < story.clues.length) shown++;
        render(t("whoWrong"), "normal");
      }
    }

    function renderWin(stars) {
      freshScreen(view);
      Speech.stop();
      view.appendChild(el("h2", { class: "screen-title", text: t("gameWho") }));
      view.appendChild(hoopoeSays(t("whoRight", { hero: story.hero }), "happy"));
      view.appendChild(el("section", { class: "card end-card fade-in" }, [
        heroFrame(story.hero),
        el("p", { class: "story-title", text: story.title }),
        el("h3", { text: t("starsEarned") }),
        starsRow(stars, 3, true)
      ]));
      view.appendChild(el("div", { class: "actions" }, [
        button(t("nextRound"), newRound, "btn-primary", "question"),
        button(t("gameAdventure"), function () { App.go("#/story/" + story.id); }, "", "book"),
        button(t("home"), function () { App.go("#/"); }, "", "house")
      ]));
    }

    render();
  }

  if (!stories.length) { view.appendChild(el("p", { text: t("noStories") })); return; }
  newRound();
};
