/* الواجهة: شاشة البداية واختيار الشخصية، والخريطة، ودفتر الآرام، والفوز، والإيقاف. */
var LR = window.LR || (window.LR = {});

LR.ui = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var store = LR.store, engine = LR.engine;
  var current = "start", winTimers = [], previewT = 0, cheerT = 0;
  var dpr = Math.min(2, window.devicePixelRatio || 1);

  var ICON = {
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4.5" height="16" rx="2" fill="currentColor"/><rect x="13.5" y="4" width="4.5" height="16" rx="2" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor"/></svg>',
    sndOn: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
    sndOff: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    vib: '<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="2" fill="currentColor"/><path d="M4 8v8M20 8v8M2 10v4M22 10v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    again: '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.05-4.95" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M19.5 3.5v4.5H15" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="2"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v14" stroke="currentColor" stroke-width="2"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="30" height="30"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>'
  };
  function starSvg(on) {
    return '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="' +
      (on ? "#FFD86B" : "rgba(255,244,224,0.3)") + '" stroke="' + (on ? "#c99a2e" : "rgba(255,244,224,0.5)") + '" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  }

  /* ---------- التنقل بين الشاشات ---------- */
  function show(name) {
    ["start", "map", "book", "win", "pause"].forEach(function (n) {
      $("scr-" + n).classList.toggle("hidden", n !== name);
    });
    current = name;
    $("hud").classList.toggle("hidden", name !== "play");
    if (name === "map") renderMap();
    if (name === "book") renderBook();
    if (name === "start") renderPicker();
  }

  function setMuteIcons() {
    var m = store.get().muted;
    $("btn-mute").innerHTML = m ? ICON.sndOff : ICON.sndOn;
    $("btn-snd").innerHTML = m ? ICON.sndOff : ICON.sndOn;
    $("btn-snd").classList.toggle("off", m);
    $("btn-vib").classList.toggle("off", !store.get().vibrate);
  }

  function toggleMute() {
    var m = !store.get().muted;
    store.set("muted", m);
    LR.audio.init();
    LR.audio.setMuted(m);
    setMuteIcons();
  }

  /* ---------- اختيار الشخصية ---------- */
  function miniCanvas(size) {
    var c = document.createElement("canvas");
    c.width = size * dpr; c.height = size * dpr;
    c.style.width = size + "px"; c.style.height = size + "px";
    return c;
  }
  function drawHeadIcon(c, ch) {
    var g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 56, 56);
    LR.render.drawRunner(g, 28, 30 + 1.27 * 54, 54, { ch: ch, facing: "front", pose: "stand" });
  }

  function renderPicker() {
    var ch = store.get().char;
    var gRow = $("pick-gender"), cRow = $("pick-color"), hRow = $("pick-hat");
    gRow.innerHTML = ""; cRow.innerHTML = ""; hRow.innerHTML = "";
    [["boy", "taqiya", "ولد"], ["girl", "hijab", "بنت"]].forEach(function (gd) {
      var b = document.createElement("button");
      b.className = "chip" + (ch.gender === gd[0] ? " on" : "");
      b.setAttribute("aria-label", gd[2]);
      var cv = miniCanvas(56);
      drawHeadIcon(cv, { gender: gd[0], color: ch.color, hat: gd[0] === ch.gender ? ch.hat : gd[1] });
      b.appendChild(cv);
      b.onclick = function () {
        var c2 = store.get().char;
        if (c2.gender !== gd[0]) { c2.gender = gd[0]; c2.hat = gd[1]; }
        pickChanged();
      };
      gRow.appendChild(b);
    });
    LR.COLORS.forEach(function (col, i) {
      var b = document.createElement("button");
      b.className = "chip swatch" + (ch.color === i ? " on" : "");
      b.style.background = col;
      b.setAttribute("aria-label", "لون " + (i + 1));
      b.onclick = function () { store.get().char.color = i; pickChanged(); };
      cRow.appendChild(b);
    });
    [["taqiya", "boy", "طاقية"], ["shemagh", "boy", "شماغ"], ["hijab", "girl", "غطاء رأس"]].forEach(function (h) {
      var b = document.createElement("button");
      b.className = "chip" + (ch.hat === h[0] ? " on" : "");
      b.setAttribute("aria-label", h[2]);
      var cv = miniCanvas(56);
      drawHeadIcon(cv, { gender: h[1], color: ch.color, hat: h[0] });
      b.appendChild(cv);
      b.onclick = function () {
        var c2 = store.get().char;
        c2.hat = h[0]; c2.gender = h[1];
        pickChanged();
      };
      hRow.appendChild(b);
    });
    $("badge-start").classList.toggle("hidden", !store.hasBadge("خير رجّالتنا"));
  }

  function pickChanged() {
    store.save();
    LR.audio.init();
    LR.audio.tick(4);
    cheerT = 0.7;
    renderPicker();
  }

  function drawPreview(dt) {
    previewT += dt;
    if (cheerT > 0) cheerT -= dt;
    var cv = $("preview");
    var size = cv.clientWidth || 240;
    if (cv.width !== Math.round(size * dpr)) { cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr); }
    var g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);
    var u = size * 0.46;
    var hop = cheerT > 0 ? Math.abs(Math.sin(cheerT * 9)) * size * 0.06 : Math.sin(previewT * 2.5) * size * 0.008;
    g.fillStyle = "rgba(40,20,30,0.25)";
    g.beginPath(); g.ellipse(size / 2, size * 0.95, u * 0.45, u * 0.1, 0, 0, Math.PI * 2); g.fill();
    LR.render.drawRunner(g, size / 2, size * 0.95 - hop, u, {
      facing: "front", pose: cheerT > 0 ? "cheer" : "stand", t: previewT, badge: store.hasBadge("خير رجّالتنا")
    });
  }

  /* ---------- الخريطة ---------- */
  var STATIONS = [[72, 84], [30, 66], [66, 48], [32, 30], [66, 13]];
  function renderMap() {
    $("bank-dates").textContent = LR.render.arNum(store.get().dates);
    var m = $("map");
    m.innerHTML = "";
    var d = "M50 98";
    STATIONS.forEach(function (p, i) {
      var prev = i === 0 ? [50, 98] : STATIONS[i - 1];
      d += " Q" + (prev[0] < 50 ? 85 : 15) + " " + ((prev[1] + p[1]) / 2) + " " + p[0] + " " + p[1];
    });
    m.innerHTML = '<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + d +
      '" stroke="rgba(255,244,224,0.7)" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="place" style="left:50%;top:97%">المدينة</div>';
    var nextIdx = -1;
    LR.LEVELS.forEach(function (L, i) {
      if (store.isUnlocked(L.id) && store.starCount(L.id) === 0 && nextIdx < 0) nextIdx = i;
    });
    var all = LR.LEVELS.concat(LR.FUTURE_STATIONS);
    all.forEach(function (L, i) {
      var playable = i < LR.LEVELS.length && store.isUnlocked(L.id);
      var b = document.createElement("button");
      b.className = "station" + (playable ? "" : " locked") + (i === nextIdx ? " next" : "");
      b.style.left = STATIONS[i][0] + "%"; b.style.top = STATIONS[i][1] + "%";
      var st = "";
      if (i < LR.LEVELS.length) {
        var s = store.starsOf(L.id);
        st = '<div class="stars">' + starSvg(s[0]) + starSvg(s[1]) + starSvg(s[2]) + "</div>";
      }
      b.innerHTML = '<div class="disc">' + (playable ? LR.render.arNum(L.id) : (i < LR.LEVELS.length ? ICON.lock : "؟")) + "</div>" +
        '<div class="name">' + (playable || i >= LR.LEVELS.length ? L.name : "") + "</div>" + st;
      if (playable) b.onclick = function () { LR.audio.init(); startLevel(i, false); };
      else b.disabled = true;
      m.appendChild(b);
    });
  }

  /* النص مصوغ بالمعنى، فيُنبَّه عليه */
  function cardText(L) { return L.card.text + " (بتصرف)"; }

  /* ---------- دفتر الآرام ---------- */
  function renderBook() {
    var bk = $("book");
    bk.innerHTML = "";
    LR.LEVELS.forEach(function (L) {
      var d = document.createElement("div");
      if (store.hasCard(L.id)) {
        d.className = "card";
        d.innerHTML = '<div class="txt"></div><div class="src"></div>';
        d.querySelector(".txt").textContent = cardText(L);
        d.querySelector(".src").textContent = L.card.src;
      } else {
        d.className = "card locked"; d.textContent = "؟";
      }
      bk.appendChild(d);
    });
    LR.FUTURE_STATIONS.forEach(function () {
      var d = document.createElement("div");
      d.className = "card locked"; d.textContent = "؟";
      bk.appendChild(d);
    });
  }

  /* ---------- اللعب ---------- */
  function startLevel(i, skipIntro) {
    clearWin();
    // حتى لا يبقى التركيز على زر مخفي فيبتلع مفتاح المسافة
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    engine.startLevel(i, { skipIntro: skipIntro });
    show("play");
  }

  function clearWin() {
    winTimers.forEach(clearTimeout); winTimers = [];
  }

  function showWin(res) {
    var L = LR.LEVELS[res.levelIdx];
    store.mergeStars(L.id, res.stars);
    store.addDates(res.dates);
    store.unlockCard(L.id);
    // شارة "خير رجّالتنا" لمن ردّ الإبل كلها (النجمة الثانية)، لا لمجرد الإنهاء
    var earnedBadge = !!(L.badge && res.stars[1]);
    var newBadge = false;
    if (earnedBadge) newBadge = store.addBadge(L.badge);
    show("win");
    var box = $("win-stars");
    box.innerHTML = starSvg(res.stars[0]) + starSvg(res.stars[1]) + starSvg(res.stars[2]);
    $("win-card").classList.remove("show");
    $("win-text").textContent = cardText(L);
    $("win-src").textContent = L.card.src;
    $("win-badge").classList.toggle("hidden", !earnedBadge);
    $("btn-next").innerHTML = (res.levelIdx < LR.LEVELS.length - 1 ? "التالي " : "الخريطة ") + ICON.next;
    var svgs = box.querySelectorAll("svg");
    for (var i = 0; i < 3; i++) {
      (function (k) {
        winTimers.push(setTimeout(function () {
          svgs[k].classList.add("show");
          if (res.stars[k]) { LR.audio.star(k); engine.vib(15); }
        }, 500 + k * 500));
      })(i);
    }
    winTimers.push(setTimeout(function () { $("win-card").classList.add("show"); }, 2100));
    void newBadge;
  }

  function showPause() {
    var G = engine.G;
    if (!G || !engine.isPlaying()) return;
    engine.pause();
    LR.audio.wind(0);
    show("pause");
  }
  function hidePause() {
    engine.resume();
    show("play");
  }
  function togglePause() {
    if (current === "pause") hidePause();
    else if (current === "play") showPause();
  }

  function init() {
    $("btn-pause").innerHTML = ICON.pause;
    $("btn-map-back").innerHTML = ICON.back;
    $("btn-book").innerHTML = ICON.book;
    $("btn-book-back").innerHTML = ICON.back;
    $("btn-again").innerHTML = ICON.again + " مرة أخرى";
    $("btn-resume").innerHTML = ICON.play + " أكمل";
    $("btn-restart").innerHTML = ICON.again + " من البداية";
    $("btn-tomap").innerHTML = ICON.map + " الخريطة";
    $("btn-vib").innerHTML = ICON.vib;
    // آيفون لا يدعم الاهتزاز من الويب: نُخفي الزر بدل أن يبدو معطلًا
    if (!("vibrate" in navigator)) $("btn-vib").classList.add("hidden");
    setMuteIcons();
    LR.audio.setMuted(store.get().muted);

    $("btn-play").onclick = function () { LR.audio.init(); LR.audio.tick(6); show("map"); };
    $("btn-map-back").onclick = function () { show("start"); };
    $("btn-book").onclick = function () { show("book"); };
    $("btn-book-back").onclick = function () { show("map"); };
    $("btn-pause").onclick = function (e) { e.currentTarget.blur(); showPause(); };
    $("btn-mute").onclick = function (e) { e.currentTarget.blur(); toggleMute(); };
    $("btn-snd").onclick = toggleMute;
    $("btn-vib").onclick = function () { store.set("vibrate", !store.get().vibrate); setMuteIcons(); engine.vib(40); };
    $("btn-resume").onclick = hidePause;
    $("btn-restart").onclick = function () { startLevel(engine.G.levelIdx, true); };
    $("btn-tomap").onclick = function () { engine.startMenu(); show("map"); };
    $("btn-again").onclick = function () { startLevel(engine.G.levelIdx, true); };
    $("btn-next").onclick = function () {
      var i = engine.G.levelIdx;
      if (i < LR.LEVELS.length - 1) startLevel(i + 1, false);
      else { clearWin(); engine.startMenu(); show("map"); }
    };
    engine.hooks.onWin = function (res) { winTimers.push(setTimeout(function () { showWin(res); }, 300)); };
    show("start");
  }

  return {
    init: init, show: show, showPause: showPause, togglePause: togglePause, startLevel: startLevel,
    get current() { return current; },
    tick: function (dt) { if (current === "start") drawPreview(dt); }
  };
})();
