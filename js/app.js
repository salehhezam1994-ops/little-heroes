/* التطبيق: التنقل بين الشاشات (عبر # في الرابط حتى يعمل زر الرجوع في الجوال)،
   والشاشة الرئيسية، ونجومي، وثبّت اللعبة، وتسجيل عامل الخدمة. */

var App = (function () {
  var view = document.getElementById("app");
  var deferredPrompt = null; // حدث التثبيت في أندرويد

  function findStory(id) {
    var list = getStories();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function go(hash) {
    if (window.location.hash === hash) render();
    else window.location.hash = hash;
  }

  function storyTotal(story) {
    return Store.getBest(story.id, "adventure") + Store.getBest(story.id, "order") + Store.getBest(story.id, "who");
  }
  function storyMax(story) {
    return maxStars(story, "adventure") + maxStars(story, "order") + maxStars(story, "who");
  }

  /* بطاقة قصة. target: إلى أين تذهب عند النقر */
  function storyCard(story, target) {
    var b = el("button", { type: "button", class: "card story-card fade-in" }, [
      el("div", { class: "story-card-icon" }, [icon(story.icon || "star", "lg")]),
      heroFrame(story.hero),
      el("h3", { class: "story-card-title", text: story.title }),
      el("span", { class: "chip value-chip", text: t("value") + ": " + (story.value || "") }),
      el("span", { class: "story-card-stars" }, [icon("star", "sm"), " " + t("starsOf", { n: storyTotal(story), total: storyMax(story) })])
    ]);
    b.addEventListener("click", function () { Sound.click(); go(target); });
    return b;
  }

  function gameButton(label, iconName, target, primary) {
    return el("button", {
      type: "button",
      class: "btn game-btn" + (primary ? " btn-primary" : ""),
      onclick: function () { Sound.click(); go(target); }
    }, [icon(iconName, "lg"), el("span", { text: label })]);
  }

  /* ---------- الشاشات ---------- */
  function screenHome() {
    var narrator = hoopoeSays(t("greeting"), "normal");
    narrator.querySelector(".hoopoe").classList.add("hop");
    narrator.querySelector(".bubble").appendChild(readButton(function () { return t("greeting"); }));
    view.appendChild(narrator);

    view.appendChild(el("h2", { class: "section-title", text: t("chooseGame") }));
    view.appendChild(el("div", { class: "game-grid" }, [
      gameButton(t("gameAdventure"), "book", "#/pick/story", true),
      gameButton(t("gameOrder"), "scroll", "#/pick/order", false),
      gameButton(t("gameWho"), "question", "#/who", false)
    ]));

    var stories = getStories();
    view.appendChild(el("h2", { class: "section-title", text: t("stories") }));
    if (!stories.length) view.appendChild(el("p", { text: t("noStories") }));
    var grid = el("div", { class: "story-grid" });
    stories.forEach(function (s) { grid.appendChild(storyCard(s, "#/story/" + s.id)); });
    view.appendChild(grid);

    view.appendChild(el("div", { class: "home-links" }, [
      el("button", { type: "button", class: "btn chip", onclick: function () { Sound.click(); go("#/stars"); } },
        [icon("star", "sm"), el("span", { text: t("myStars") + " (" + Store.total() + ")" })]),
      el("button", { type: "button", class: "btn chip", onclick: function () { Sound.click(); go("#/install"); } },
        [icon("house", "sm"), el("span", { text: t("install") })])
    ]));
    view.appendChild(el("p", { class: "parents-note", text: t("parentsNote") }));
  }

  function screenPick(game) {
    view.appendChild(el("h2", { class: "screen-title", text: game === "order" ? t("gameOrder") : t("gameAdventure") }));
    view.appendChild(hoopoeSays(t("chooseStory"), "normal"));
    var grid = el("div", { class: "story-grid" });
    getStories().forEach(function (s) { grid.appendChild(storyCard(s, "#/" + game + "/" + s.id)); });
    view.appendChild(grid);
  }

  function screenStars() {
    view.appendChild(el("h2", { class: "screen-title", text: t("myStars") }));
    var total = Store.total();
    view.appendChild(hoopoeSays(t("starsTotal") + ": " + total + " ⭐. " + t("starsHint"), total > 0 ? "happy" : "normal"));
    var list = el("div", { class: "stars-list" });
    getStories().forEach(function (s) {
      list.appendChild(el("section", { class: "card stars-card fade-in" }, [
        heroFrame(s.hero, true),
        el("h3", { class: "story-card-title", text: s.title }),
        starsLine(t("gameAdventure"), Store.getBest(s.id, "adventure"), maxStars(s, "adventure")),
        starsLine(t("gameOrder"), Store.getBest(s.id, "order"), 3),
        starsLine(t("gameWho"), Store.getBest(s.id, "who"), 3)
      ]));
    });
    view.appendChild(list);
    view.appendChild(el("div", { class: "actions" }, [
      el("button", {
        type: "button", class: "btn btn-small",
        onclick: function () {
          if (window.confirm(t("resetConfirm"))) { Store.reset(); render(); }
        }
      }, [t("resetProgress")])
    ]));
  }

  function starsLine(label, got, max) {
    return el("div", { class: "stars-line" }, [el("span", { class: "stars-label", text: label }), starsRow(got, max, false)]);
  }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }

  function screenInstall() {
    view.appendChild(el("h2", { class: "screen-title", text: t("installTitle") }));
    if (isStandalone()) {
      view.appendChild(hoopoeSays(t("installDone"), "happy"));
      return;
    }
    view.appendChild(hoopoeSays(t("installIntro"), "normal"));
    if (window.location.protocol === "file:") {
      view.appendChild(el("p", { class: "card note", text: t("installFileNote") }));
    }

    var android = el("section", { class: "card install-card fade-in" }, [
      el("h3", { text: t("installAndroidTitle") })
    ]);
    if (deferredPrompt) {
      android.appendChild(button(t("installButton"), function () {
        var p = deferredPrompt;
        deferredPrompt = null;
        p.prompt();
        if (p.userChoice) p.userChoice.then(function () { render(); }, function () { render(); });
      }, "btn-primary", "star"));
    }
    android.appendChild(stepsList(t("installAndroidSteps")));
    view.appendChild(android);

    view.appendChild(el("section", { class: "card install-card fade-in" }, [
      el("h3", { text: t("installIosTitle") }),
      stepsList(t("installIosSteps"))
    ]));
  }

  function stepsList(steps) {
    var ol = el("ol", { class: "steps" });
    steps.forEach(function (s) { ol.appendChild(el("li", { text: s })); });
    return ol;
  }

  function screenNotFound() { go("#/"); }

  /* ---------- الموجّه ---------- */
  function render() {
    Speech.stop();
    while (view.firstChild) view.removeChild(view.firstChild);
    var hash = window.location.hash || "#/";
    var parts = hash.replace(/^#\/?/, "").split("/");
    var page = parts[0] || "";
    var arg = parts[1] ? decodeURIComponent(parts[1]) : "";
    var story;

    document.getElementById("btn-home").hidden = (page === "");

    if (page === "") screenHome();
    else if (page === "pick") screenPick(arg === "order" ? "order" : "story");
    else if (page === "story" && (story = findStory(arg))) Games.adventure(view, story);
    else if (page === "order" && (story = findStory(arg))) Games.order(view, story);
    else if (page === "who") Games.who(view);
    else if (page === "stars") screenStars();
    else if (page === "install") screenInstall();
    else { screenNotFound(); return; }

    window.scrollTo(0, 0);
    try { view.focus({ preventScroll: true }); } catch (e) { /* تجاهل */ }
  }

  /* ---------- الشريط العلوي ---------- */
  function setupTopbar() {
    var home = document.getElementById("btn-home");
    home.setAttribute("aria-label", t("home"));
    home.appendChild(icon("home", "md"));
    home.addEventListener("click", function () { Sound.click(); go("#/"); });

    var mute = document.getElementById("btn-mute");
    function syncMute() {
      var m = Store.isMuted();
      while (mute.firstChild) mute.removeChild(mute.firstChild);
      mute.appendChild(icon(m ? "soundOff" : "soundOn", "md"));
      mute.setAttribute("aria-pressed", m ? "true" : "false");
      mute.setAttribute("aria-label", m ? t("unmute") : t("mute"));
      mute.title = m ? t("unmute") : t("mute");
    }
    mute.addEventListener("click", function () {
      Store.setMuted(!Store.isMuted());
      syncMute();
      Sound.click();
    });
    syncMute();
    document.getElementById("app-title").textContent = t("appName");
    document.title = t("appName");
  }

  function start() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = t("dir");
    setupTopbar();
    window.addEventListener("hashchange", render);
    // أول لمسة توقظ الصوت في متصفحات الجوال
    document.addEventListener("pointerdown", function once() {
      Sound.unlock();
      document.removeEventListener("pointerdown", once);
    });
    render();
  }

  /* التثبيت على أندرويد */
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if ((window.location.hash || "").indexOf("#/install") === 0) render();
  });
  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
  });

  /* عامل الخدمة للعمل بلا إنترنت: فقط على http/https */
  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* تجاهل */ });
    });
  }

  /* نبدأ بعد محاولة تحميل الأيقونات (بحد أقصى ثانية ونصف) */
  var started = false;
  function startOnce() { if (!started) { started = true; start(); } }
  Icons.load().then(startOnce, startOnce);
  setTimeout(startOnce, 1500);

  return { go: go, render: function () { render(); } };
})();
