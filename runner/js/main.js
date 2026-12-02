/* نقطة البدء: تهيئة اللوحة، والحلقة الرئيسية (60 إطارًا مع dt مقيد)، والإيقاف عند إخفاء الصفحة. */
(function () {
  var LR = window.LR;
  LR.errors = [];
  function logErr(s) { if (LR.errors.length < 20) LR.errors.push(s); }
  window.addEventListener("error", function (e) { logErr(String(e.message) + " @" + (e.filename || "").split("/").pop() + ":" + e.lineno); });

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var safeProbe = document.getElementById("safe-probe");

  function fit() {
    var r = canvas.getBoundingClientRect();
    var w = Math.max(200, r.width), h = Math.max(300, r.height);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LR.render.resize(w, h, dpr);
    // المنطقة الآمنة (نتوء آيفون وشريط الإيماءة) تُقرأ من عنصر CSS مخفي
    if (safeProbe) {
      var cs = getComputedStyle(safeProbe);
      LR.view.safeTop = parseFloat(cs.paddingTop) || 0;
      LR.view.safeBottom = parseFloat(cs.paddingBottom) || 0;
    }
    needDraw = true;
  }
  var needDraw = true;
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", function () { setTimeout(fit, 200); });
  fit();

  LR.engine.startMenu();
  LR.ui.init();

  LR.input.attach(canvas);
  LR.input.setHandler({
    left: function () { LR.engine.act("left"); },
    right: function () { LR.engine.act("right"); },
    up: function () { LR.engine.act("up"); },
    down: function () { LR.engine.act("down"); },
    tap: function (x, y) { LR.audio.init(); LR.engine.act("tap", x, y); },
    dash: function () { LR.engine.act("dash"); },
    pause: function () { LR.ui.togglePause(); }
  });

  var last = performance.now();
  LR.frames = 0;
  function loop(now) {
    LR.frames++;
    var dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 1 / 30) dt = 1 / 30;       // dt مقيد حتى لا تقفز الأجسام بعد تأخير
    try {
      var cur = LR.ui.current, G = LR.engine.G;
      // لا نرسم العالم خلف الخريطة والدفتر (خلفيتاهما معتمتان)، ونرسم إطارًا واحدًا فقط أثناء الإيقاف
      var hiddenWorld = cur === "map" || cur === "book";
      var paused = G && G.paused;
      if (!hiddenWorld) LR.engine.update(dt);
      if (!hiddenWorld && (!paused || needDraw)) { LR.render.frame(ctx, G); needDraw = false; }
      if (hiddenWorld || paused) needDraw = needDraw || !paused;
      LR.ui.tick(dt);
    } catch (err) {
      if (window.console) console.error(err);
      logErr(String(err && err.stack || err));
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  LR.redraw = function () { needDraw = true; };

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (LR.ui.current === "play") LR.ui.showPause();
      LR.audio.suspend();
    } else {
      last = performance.now();
      LR.audio.resume();
    }
  });

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  // للاختبار الآلي فقط: ?bot=1 يحمّل لاعبًا آليًا (لا يُرفع bot.js إلى النشر)
  if (/[?&]bot=1/.test(location.search)) {
    LR.debug = true;
    var s = document.createElement("script");
    s.src = "js/bot.js";
    document.body.appendChild(s);
  }
})();
