/* المحرك: حالة اللعبة، والفيزياء، والاصطدام، والأحداث، والافتتاحية، والذروة.
   لا يوجد هجوم: العدّاء يقفز وينزلق ويغيّر المسار ويجري فقط. */
var LR = window.LR || (window.LR = {});

LR.engine = (function () {
  var GRAV = 24, JUMP_V = 8.2, SANDAL_V = 10.2;
  var SLIDE_T = 0.7, TUMBLE_T = 1.5, DASH_T = 3, DASH_MUL = 1.7;
  var AHEAD = 80, MAX_PARTS = 150;

  var G = null;
  var hooks = { onWin: null };

  function vib(ms) {
    if (LR.store.get().vibrate && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
  }

  function blank() {
    return {
      mode: "menu", modeT: 0, time: 0, t: 0, theme: "dawn", level: LR.LEVELS[0], levelIdx: 0,
      specs: [], specIdx: 0, done: {}, objs: [], cairnObjs: [], herd: [], lostPending: 0,
      dist: 0, speed: 0, baseSpeed: 6, cur: 0, len: 9999,
      player: newPlayer(),
      dates: 0, chain: 0, chainT: 0, breath: 0, dash: 0, speedLines: 0,
      gap: 0.35, gapVis: 0.35, dustVis: 40, dustAlpha: 1, cleanT: 0,
      stumbles: 0, cairns: 0, checkpoint: 0,
      parts: [], pops: [], sky: [], shake: 0, fade: 0, failText: 0,
      pulse: { dates: 0, herd: 0 }, horse: 0, climaxT: 0, flyers: [],
      intro: null, paused: false, result: null, missed: []
    };
  }

  function newPlayer() {
    return { lane: 1, x: 1, y: 0, vy: 0, slide: 0, tumble: 0, inv: 0, shield: false, sandals: 0, sx: 1, sy: 1, phase: 0, fastFall: false, queueSlide: false };
  }

  /* ---------- بناء المستوى من البيانات ---------- */
  function buildSpecs(L) {
    var specs = [], id = 0;
    L.events.forEach(function (e) {
      var pos = e.at * L.speed;
      if (e.type === "dates") {
        var n = e.n || 5;
        for (var i = 0; i < n; i++) {
          var off = e.arc ? (i - (n - 1) / 2) * 1.5 : i * 1.5;
          var h = e.arc ? 0.4 + 0.9 * Math.max(0, 1 - Math.pow(off / 2.8, 2)) : 0.4;
          specs.push({ id: id++, type: "date", lane: e.lane, pos: pos + off, h: h });
        }
      } else if (e.type === "boulder") {
        specs.push({ id: id++, type: "boulder", lane: e.lane, pos: pos, side: e.side || (e.lane === 0 ? "left" : "right") });
      } else {
        specs.push({ id: id++, type: e.type, lane: e.lane, pos: pos, spd: e.spd || 0.4, to: e.to, after: e.after });
      }
    });
    specs.sort(function (a, b) { return a.pos - b.pos; });
    return specs;
  }

  function startLevel(idx, opts) {
    opts = opts || {};
    var L = LR.LEVELS[idx];
    var keepTime = G ? G.time : 0;
    G = blank();
    G.time = keepTime;
    G.level = L; G.levelIdx = idx; G.theme = L.theme;
    G.specs = buildSpecs(L);
    G.len = L.duration * L.speed;
    G.baseSpeed = L.speed;
    G.gap = G.gapVis = L.dust.start;
    G.dustVis = dustRelFor(G.gap);
    if (L.intro && !opts.skipIntro) {
      G.mode = "intro";
      G.intro = { taps: 0, waves: [], lit: 0, litTarget: 0, calling: 0, leaveT: 0, jump: 0, waitHand: 0, done: false };
    } else {
      G.mode = "run";
    }
    G.modeT = 0;
    LR.view.zoom = 1;
    return G;
  }

  function startMenu() {
    var t = G ? G.time : 0;
    G = blank();
    G.time = t;
    G.mode = "menu";
    for (var i = 0; i < 4; i++) G.herd.push(herdSlot(i));
    G.dustAlpha = 0;
    G.cur = 6;
    LR.view.zoom = 1;
    LR.audio.wind(0);
  }

  function dustRelFor(gap) { return 24 + gap * 56; }

  /* ---------- الجزيئات والمؤثرات ---------- */
  function part(x, y, o) {
    if (G.parts.length >= MAX_PARTS) G.parts.shift();
    G.parts.push({
      x: x, y: y, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: o.life || 0.6, max: o.life || 0.6,
      size: o.size || 4, col: o.col || "#fff", kind: o.kind || "dot", grow: o.grow, rot: o.rot || 0, vr: o.vr || 0
    });
  }
  function burst(x, y, n, col, kind, spd, size, life, g) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random() * 0.8);
      part(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, g: g || 300, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), col: col, kind: kind });
    }
  }
  function sand(x, y, n, col) {
    for (var i = 0; i < n; i++) {
      part(x + (Math.random() - 0.5) * 20, y, { vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, g: 260, life: 0.5 + Math.random() * 0.3, size: 3 + Math.random() * 4, col: col || "rgba(230,200,150,0.9)", grow: true });
    }
  }
  function pop(text, opts) {
    if (G.pops.length > 6) G.pops.shift();
    var V = LR.view;
    G.pops.push({ text: text, x: opts.x != null ? opts.x : V.W / 2, y: opts.y != null ? opts.y : V.H * 0.27, t: 0, dur: opts.dur || 1.3, big: opts.big, icon: opts.icon, col: opts.col });
  }
  function skyText(text) {
    if (G.sky.length >= 2) return;
    G.sky.push({ text: text, t: 0, dur: 3.2, y: 0.6 });
  }
  function playerScreen() {
    var p = G.player;
    return LR.render.proj(0, (p.x - 1) * 2, p.y) || { x: LR.view.cx, y: LR.view.py, u: LR.view.pxm };
  }

  /* ---------- الأفعال ---------- */
  function canAct() { return G && G.mode === "run" && !G.paused; }

  function act(name, x, y) {
    if (!G || G.paused) return;
    if (G.mode === "intro") { if (name === "tap" || name === "up") introTap(); return; }
    if (G.mode === "climax") { if (name === "tap" || name === "up") markFlyer(x, y); return; }
    if (!canAct()) return;
    var p = G.player;
    if (p.tumble > 0) {
      // أثناء الدحرجة يُسمح بتغيير المسار فقط
      if (name !== "left" && name !== "right") return;
    }
    if (name === "left") { if (p.lane > 0) { p.lane--; p.sx = 0.85; p.sy = 1.1; } }
    else if (name === "right") { if (p.lane < 2) { p.lane++; p.sx = 0.85; p.sy = 1.1; } }
    else if (name === "up" || name === "tap") jump();
    else if (name === "down") slide();
    else if (name === "dash") dash();
  }

  function jump() {
    var p = G.player;
    if (p.y > 0.02 || p.tumble > 0) return;
    p.slide = 0;
    p.vy = p.sandals > 0 ? SANDAL_V : JUMP_V;
    p.y = 0.001;
    p.sx = 0.75; p.sy = 1.3;
    p.fastFall = false;
    var s = playerScreen();
    sand(s.x, LR.view.py, 6);
    LR.audio.step(true);
  }

  function slide() {
    var p = G.player;
    if (p.y > 0.02) { p.fastFall = true; p.vy = Math.min(p.vy, -6); p.queueSlide = true; return; }
    p.slide = SLIDE_T;
    p.sx = 1.25; p.sy = 0.8;
    var s = playerScreen();
    sand(s.x, LR.view.py, 8);
    LR.audio.step(false);
  }

  function dash() {
    if (G.breath < 1 || G.dash > 0) return;
    G.breath = 0;
    G.dash = DASH_T;
    G.shake = Math.max(G.shake, 5);
    LR.audio.dash();
    vib(15);
    skyText("أنا ابنُ الأكوع");
  }

  /* ---------- الافتتاحية ---------- */
  function introTap() {
    var I = G.intro;
    if (I.taps >= 3) return;
    I.taps++;
    I.calling = 0.9;
    I.waitHand = 0;
    I.waves.push({ t: 0 });
    LR.audio.call(I.taps);
    vib(15);
  }

  function updateIntro(dt) {
    var I = G.intro, n = 15;
    I.waitHand += dt;
    if (I.calling > 0) I.calling -= dt;
    for (var i = I.waves.length - 1; i >= 0; i--) {
      var w = I.waves[i];
      w.t += dt;
      if (w.t >= 1.4 && !w.arrived) { w.arrived = true; I.litTarget = Math.min(n, I.litTarget + n / 3); }
      if (w.t > 1.9) I.waves.splice(i, 1);
    }
    if (I.lit < I.litTarget) I.lit = Math.min(I.litTarget, I.lit + dt * 9);
    if (I.taps >= 3 && I.waves.length === 0 && I.lit >= n - 0.01) {
      I.leaveT += dt;
      if (I.leaveT > 2.0 && I.jump === 0) { I.jump = 0.001; LR.audio.step(true); }
      if (I.jump > 0) I.jump += dt * 1.6;
      if (I.leaveT > 2.6) G.fade = Math.min(1, (I.leaveT - 2.6) / 0.5);
      if (I.leaveT > 3.15) {
        G.mode = "run"; G.modeT = 0; G.intro = null; G.fadeOut = true;
      }
    }
  }

  /* ---------- القطيع ---------- */
  function herdSlot(i) {
    var side = i % 2 === 0 ? -1 : 1, row = Math.floor(i / 2);
    return {
      slot: i, side: side, row: row, xm: side * (3.6 + (row % 2) * 0.8), rel: 1.0 + row * 2.1,
      phase: Math.random() * 6, dir: side < 0 ? 1 : -1, hop: 0, flip: 1, look: 0, join: 0, fromX: 0, fromRel: 0
    };
  }

  function updateHerd(dt) {
    var V = LR.view;
    for (var i = 0; i < G.herd.length; i++) {
      var h = G.herd[i];
      var row = Math.floor(i / 2), side = i % 2 === 0 ? -1 : 1;
      var tx = side * (3.6 + (row % 2) * 0.8), trel = 1.0 + row * 2.1;
      if (G.mode === "won" || (G.mode === "climax" && G.climaxT > 1.5)) {
        var n = G.herd.length, ang = G.time * 0.9 + i * Math.PI * 2 / Math.max(1, n);
        var r = 3.0 + (i % 2) * 1.3;
        tx = (G.player.x - 1) * 2 + Math.cos(ang) * r;
        trel = 3.4 + Math.sin(ang) * r * 0.75;
        h.dir = -Math.sin(ang) > 0 ? 1 : -1;
        h.hop = Math.abs(Math.sin(G.time * 6 + i)) * 0.25;
      } else if (G.mode === "end") {
        h.hop = Math.abs(Math.sin(G.time * 7 + i)) * 0.3;
      } else {
        h.dir = side < 0 ? 1 : -1;
        h.hop = h.join > 0 ? Math.sin((1 - h.join) * Math.PI) * 0.9 : 0;
      }
      if (h.join > 0) {
        h.join = Math.max(0, h.join - dt / 0.8);
        var e = 1 - h.join;
        h.xm = h.fromX + (tx - h.fromX) * e;
        h.rel = h.fromRel + (trel - h.fromRel) * e;
        h.flip = Math.cos(e * Math.PI * 2);
      } else {
        var k = Math.min(1, dt * 4);
        h.xm += (tx - h.xm) * k;
        h.rel += (trel - h.rel) * k + Math.sin(G.time * 3 + i) * 0.003;
        h.flip = 1;
      }
      h.phase += dt * (G.mode === "menu" ? 9 : Math.max(4, G.cur * 1.1));
      if (h.look > 0) h.look -= dt;
    }
    void V;
  }

  function joinCamel(o) {
    o.gone = true;
    if (o.id >= 0) G.done[o.id] = true;
    var h = herdSlot(G.herd.length);
    h.join = 1; h.fromX = (o.x - 1) * 2; h.fromRel = o.pos - G.dist;
    h.xm = h.fromX; h.rel = h.fromRel;
    h.bonus = !!o.bonus;      // جمل ألقاه المغيرون: مكافأة لا تُحسب في شرط النجمة
    G.herd.push(h);
    G.pulse.herd = 1;
    var V = LR.view;
    pop("+" + LR.render.arNum(1), { big: true, icon: "camel", x: V.W / 2 + 30, y: V.H * 0.24, col: h.bonus ? "#fff4c0" : null });
    var s = LR.render.proj(Math.max(0.5, o.pos - G.dist), (o.x - 1) * 2, 1.2);
    if (s) burst(s.x, s.y, 22, "#ffd86b", "spark", 260, 7, 0.9, 200);
    LR.audio.camel();
    vib(15);
    G.shake = Math.max(G.shake, 3);
    G.hitstop = 0.06;
    if (o.lost) G.lostPending = Math.max(0, G.lostPending - 1);
  }

  function loseCamel() {
    if (G.herd.length === 0) return;
    if (G.len - G.dist < 45) return;     // قرب النهاية لا نُضيّع جملًا (رفقًا بالطفل)
    var h = G.herd.pop();
    var lane = Math.floor(Math.random() * 3);
    var o = {
      id: -1, type: "camel", lane: lane, x: h.side < 0 ? -0.8 : 2.8, pos: G.dist + Math.max(2, h.rel),
      spd: 0.5, state: "run", runT: 0, boost: 1.3, lost: true, bonus: h.bonus
    };
    G.objs.push(o);
    G.lostPending++;
    if (G.herd.length) G.herd[G.herd.length - 1].look = 1.6;
  }

  /* ---------- التعثر والقطع ---------- */
  function stumble() {
    var p = G.player, L = G.level;
    p.tumble = TUMBLE_T; p.inv = TUMBLE_T + 1.0; p.slide = 0;
    G.stumbles++;
    G.gap = Math.min(1, G.gap + L.dust.stumble);
    G.breath *= 0.5; G.cleanT = 0; G.chain = 0;
    G.shake = 9;
    G.hitstop = 0.06;
    vib(40);
    LR.audio.oof();
    var s = playerScreen();
    sand(s.x, LR.view.py, 18, "rgba(220,190,140,0.9)");
    loseCamel();
  }

  function smash(o) {
    o.gone = true;
    var s = LR.render.proj(Math.max(0.3, o.pos - G.dist), (o.lane - 1) * 2, 0.4);
    if (s) {
      burst(s.x, s.y, 14, o.type === "log" ? "#8a5a3a" : (o.type === "branch" ? "#6c8b3c" : "#7a6a6a"), "dot", 300, 6, 0.6, 500);
    }
    G.shake = Math.max(G.shake, 4);
    LR.audio.pop();
  }

  /* عبور نظيف لعائق في مسارك: يقرّبك من الغبار، شرارة عند القدمين و"ووش" قصير */
  function clearPass() {
    var L = G.level;
    G.gap = Math.max(0.08, G.gap - (L.dust.clear || 0));
    var s = playerScreen();
    burst(s.x, LR.view.py - 4, 6, "#fff4c0", "spark", 140, 4, 0.4, 60);
    LR.audio.whoosh();
  }

  function hitObstacle(o) {
    var p = G.player;
    if (G.dash > 0) { smash(o); clearPass(); return; }
    if (p.inv > 0) return;
    if (p.shield) {
      p.shield = false; smash(o); LR.audio.shieldBreak(); vib(15);
      var s = playerScreen();
      burst(s.x, s.y - s.u, 16, "#fff4e0", "spark", 240, 6, 0.7, 100);
      p.inv = 0.6;
      return;
    }
    stumble();
  }

  function buildCairn(o) {
    o.gone = true; G.done[o.id] = true;
    G.cairns++;
    var side = o.lane === 0 ? -1 : (o.lane === 2 ? 1 : (G.cairns % 2 ? 1 : -1));
    var cpos = o.pos + 7;
    var c = { type: "cairn", pos: cpos, xm: side * 3.4, stones: 0, anim: [0, 0, 0], glow: true, buildT: 0 };
    G.cairnObjs.forEach(function (k) { k.glow = false; });
    G.cairnObjs.push(c);
    G.checkpoint = cpos - 8;
    LR.audio.stones();
    vib(15);
    var s = LR.render.proj(Math.max(0.5, o.pos - G.dist), (o.lane - 1) * 2, 0.4);
    if (s) burst(s.x, s.y, 16, "#ffd86b", "spark", 220, 6, 0.8, 150);
  }

  /* لحقتَ بالغبار: يُلقي المغيرون صُرّة أو جملًا ليخففوا، ثم يبتعدون */
  function dustDrop() {
    var L = G.level;
    G.dropsUsed = (G.dropsUsed || 0) + 1;
    var lane = Math.floor(Math.random() * 3);
    var pos = G.dist + G.dustVis - 4;
    if (G.dropsUsed % 2 === 1) {
      G.objs.push({ id: -2, type: "bundle", lane: lane, x: lane, pos: pos, h: 0, drop: 1, state: "idle" });
    } else {
      G.objs.push({ id: -1, type: "camel", lane: lane, x: lane, pos: pos, spd: 0.45, state: "run", runT: 0, bonus: true });
    }
    G.gap = L.dust.start;
    G.shake = Math.max(G.shake, 7);
    var s = LR.render.proj(G.dustVis, 0, 2);
    if (s) burst(s.x, s.y, 26, LR.THEMES[G.theme].dustCol, "dot", 260, 9, 1.0, 80);
    LR.audio.thud();
    vib(25);
  }

  function herdCounted() {
    var n = 0;
    for (var i = 0; i < G.herd.length; i++) if (!G.herd[i].bonus) n++;
    return n;
  }

  function fireBoulder(o) {
    o.fired = true; G.done[o.id] = true;
    var side = o.side === "left" ? -1 : 1;
    for (var i = 0; i < G.objs.length; i++) {
      if (G.objs[i].type === "ledge" && G.objs[i].parent === o.id) G.objs[i].fired = true;
    }
    G.objs.push({ id: -1, type: "roll", pos: o.pos + 4, xm: side * 5.2, h: 3.3, vh: 0, rot: 0, side: side });
    LR.audio.thud();
    G.shake = Math.max(G.shake, 5);
    vib(15);
  }

  /* ---------- الإخفاق والعودة إلى آخر أرام ---------- */
  function fail() {
    G.mode = "fail"; G.modeT = 0;
    G.failText = 1;
    G.dash = 0;
  }

  function respawn() {
    var L = G.level;
    G.dist = G.checkpoint;
    G.gap = L.dust.start; G.gapVis = G.gap;
    G.dustVis = dustRelFor(G.gap) + 30; G.dustAlpha = 0;
    G.player = newPlayer();
    G.player.inv = 1.5;
    G.cur = 0;
    // كل جمل ظاهر لم يُلحق بعد يعود أمامك (فلا يضيع جمل بسبب الإخفاق)
    var camels = G.objs.filter(function (o) { return o.type === "camel" && !o.gone; });
    G.objs = [];
    G.specIdx = 0;
    while (G.specIdx < G.specs.length && G.specs[G.specIdx].pos < G.dist) G.specIdx++;
    G.safeUntil = G.dist + 10;   // لا عوائق ملاصقة لنقطة العودة
    G.lostPending = 0;
    for (var i = 0; i < camels.length; i++) {
      var cm = camels[i];
      if (cm.id >= 0) G.done[cm.id] = true;
      G.objs.push({ id: cm.id, type: "camel", lane: i % 3, x: i % 3, pos: G.dist + 24 + i * 9, spd: 0.45, state: "idle", runT: 0, lost: true });
      G.lostPending++;
    }
    G.cairnObjs.forEach(function (k) { k.glow = false; });
    var last = G.cairnObjs[G.cairnObjs.length - 1];
    if (last) last.glow = true;
    G.mode = "run"; G.modeT = 0;
    G.fade = 1; G.fadeOut = true;
  }

  /* ---------- النهاية ---------- */
  function computeStars() {
    var L = G.level, res = [];
    for (var i = 0; i < 3; i++) {
      var s = L.stars[i], ok = false;
      if (s.kind === "reach") ok = true;
      else if (s.kind === "camels") ok = herdCounted() >= s.n;
      else if (s.kind === "dates") ok = G.dates >= s.n;
      else if (s.kind === "cairns") ok = G.cairns >= s.n;
      else if (s.kind === "stumbles") ok = G.stumbles <= s.n;
      res.push(ok);
    }
    return res;
  }

  function finish() {
    G.mode = "won"; G.modeT = 0;
    var stars = computeStars();
    G.result = {
      levelIdx: G.levelIdx, stars: stars, herd: herdCounted(), bonus: G.herd.length - herdCounted(), dates: G.dates,
      cairns: G.cairns, stumbles: G.stumbles, drops: G.dropsUsed || 0, marked: G.marked || 0
    };
    LR.audio.cheer();
    if (hooks.onWin) hooks.onWin(G.result);
  }

  function startClimax() {
    G.mode = "climax"; G.modeT = 0; G.climaxT = 0; G.exploded = false;
    G.dash = 0;
  }

  function updateClimax(dt) {
    var V = LR.view;
    G.climaxT += dt;
    var t = G.climaxT;
    // الغبار يقترب ثم ينفجر ويتفرق
    if (t < 1.0) {
      G.dustVis += (10 - G.dustVis) * Math.min(1, dt * 3);
    } else if (!G.exploded) {
      G.exploded = true;
      var s = LR.render.proj(G.dustVis, 0, 2.5);
      if (s) {
        burst(s.x, s.y, 40, LR.THEMES[G.theme].dustCol, "dot", 420, 12, 1.2, 120);
        // أحمال ملقاة (بُرد وأكياس سرج وقِرَب ماء) تتفرق على الشاشة كلها، بلا سلاح
        var cols = ["#c9503a", "#4a7fd4", "#e0a43a", "#2f9e8f", "#fff4e0"];
        var kinds = ["cloak", "bag", "skin"];
        G.flyers = []; G.marked = 0;
        var N = 16, GR = 900;
        for (var i = 0; i < N; i++) {
          var col4 = i % 4, row4 = Math.floor(i / 4);
          var tx = V.W * (0.14 + col4 * 0.24) + (Math.random() - 0.5) * V.W * 0.08;
          var ty = V.hy + (V.H - V.hy) * (0.2 + row4 * 0.13) + (Math.random() - 0.5) * 16;
          var vy0 = -380 - Math.random() * 200;
          var tt = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * GR * Math.max(0, ty - s.y))) / GR;
          G.flyers.push({
            x: s.x, y: s.y, vx: (tx - s.x) / tt, vy: vy0, g: GR,
            rot: 0, vr: (Math.random() - 0.5) * 10, kind: kinds[i % 3], col: cols[i % cols.length],
            ground: ty, marked: false, markT: 0
          });
        }
      }
      G.shake = 10;
      LR.audio.pop();
      LR.audio.hooves(4);
      vib(40);
      skyText("أنا ابنُ الأكوع");
    } else {
      // السحابة تهرب خالية نحو الأفق، ويظهر غبار الخيل قادمًا
      G.dustGone = true;
    }
    var landed = 0;
    for (var j = 0; j < G.flyers.length; j++) {
      var f = G.flyers[j];
      if (f.marked) f.markT += dt;
      if (f.landed) { landed++; continue; }
      f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      if (f.vy > 0 && f.y >= f.ground) {
        f.y = f.ground; f.landed = true; f.vr = 0;
        f.rot = (Math.random() - 0.5) * 0.5;
      }
    }
    if (landed && !G.landT) G.landT = t;
    if (t > 2.2 && !G.climaxGrunt) { G.climaxGrunt = true; LR.audio.camel(); }
    // تنتهي الذروة حين يُعلَّم كل شيء، أو بعد 8 ثوانٍ من هبوط الأحمال (بلا عقوبة)
    var allMarked = G.flyers.length > 0 && G.marked >= G.flyers.length;
    if (!G.result && ((allMarked && t > (G.allMarkedT || (G.allMarkedT = t)) + 1.2) || (G.landT && t > G.landT + 8))) finish();
  }

  /* نقرة على حمل ملقى: تضع عليه أرامًا من ثلاث حجارة (أمانة على ما للناس) */
  function markFlyer(x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < G.flyers.length; i++) {
      var f = G.flyers[i];
      if (!f.landed || f.marked) continue;
      var d = x == null ? i : Math.hypot(f.x - x, f.y - y);
      if (d < bd) { bd = d; best = f; }
    }
    if (!best || (x != null && bd > 60)) return;
    best.marked = true; best.markT = 0;
    G.marked++;
    LR.audio.stones();
    vib(15);
    burst(best.x, best.y - 20, 12, "#ffd86b", "spark", 200, 6, 0.7, 150);
    G.pulse.dates = 1;
  }

  /* ---------- التحديث الرئيسي ---------- */
  function update(dt) {
    if (!G) return;
    G.time += dt;
    if (G.paused) return;
    G.modeT += dt;
    var V = LR.view, p = G.player, L = G.level, i, o;

    // مؤثرات عامة
    for (i = G.parts.length - 1; i >= 0; i--) {
      var q = G.parts[i];
      q.life -= dt;
      if (q.life <= 0) { G.parts.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
    }
    for (i = G.pops.length - 1; i >= 0; i--) { G.pops[i].t += dt; if (G.pops[i].t >= G.pops[i].dur) G.pops.splice(i, 1); }
    for (i = G.sky.length - 1; i >= 0; i--) { G.sky[i].t += dt; if (G.sky[i].t >= G.sky[i].dur) G.sky.splice(i, 1); }
    G.shake = Math.max(0, G.shake - dt * 22);
    G.pulse.dates = Math.max(0, G.pulse.dates - dt * 4);
    G.pulse.herd = Math.max(0, G.pulse.herd - dt * 2.5);
    if (G.fadeOut) { G.fade = Math.max(0, G.fade - dt * 2); if (G.fade <= 0) G.fadeOut = false; }
    if (G.failText > 0 && G.mode !== "fail") G.failText = Math.max(0, G.failText - dt * 1.5);
    // تجميد لحظي قصير عند لحاق جمل وعند التعثر (إحساس الضربة)
    if (G.hitstop > 0) { G.hitstop -= dt; return; }

    if (G.mode === "intro") { updateIntro(dt); return; }

    if (G.mode === "menu") {
      G.dist += 6 * dt; G.cur = 6;
      p.phase += dt * 9;
      V.camX += (0 - V.camX) * Math.min(1, dt * 3);
      updateHerd(dt);
      return;
    }

    if (G.mode === "fail") {
      G.dustVis += dt * 60;
      G.dustAlpha = Math.max(0, 1 - G.modeT / 1.0);
      G.cur *= Math.pow(0.2, dt);
      G.dist += G.cur * dt;
      p.phase += dt * 6;
      if (G.modeT > 1.1) G.fade = Math.min(1, (G.modeT - 1.1) / 0.4);
      if (G.modeT > 1.6) respawn();
      updateHerd(dt);
      return;
    }

    // السرعة: تزيد 2% كل 10 ثوانٍ مع سقف لكل مستوى
    var running = G.mode === "run";
    if (running) G.t += dt;
    G.baseSpeed = Math.min(L.maxSpeed, L.speed * (1 + 0.02 * Math.floor(G.t / 10)));
    var target = G.baseSpeed;
    if (p.tumble > 0) target *= 0.5;
    if (G.dash > 0) target *= DASH_MUL;
    if (G.mode === "end" || G.mode === "climax" || G.mode === "won") target = 0;
    G.cur += (target - G.cur) * Math.min(1, dt * (G.mode === "run" ? 3 : 2.5));
    G.dist += G.cur * dt;

    // الكاميرا
    V.camX += ((p.x - 1) * 2 * 0.55 - V.camX) * Math.min(1, dt * 6);
    var zt = G.dash > 0 ? 0.86 : (G.mode === "won" ? 0.55 : (G.mode === "climax" && G.climaxT > 1.5 ? 0.75 : 1));
    V.zoom += (zt - V.zoom) * Math.min(1, dt * 4);

    // اللاعب
    p.x += (p.lane - p.x) * Math.min(1, dt * 16);
    if (p.y > 0 || p.vy > 0) {
      p.vy -= GRAV * (p.fastFall ? 2.2 : 1) * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0; p.vy = 0; p.fastFall = false;
        p.sx = 1.3; p.sy = 0.72;
        var s = playerScreen();
        sand(s.x, V.py, 6);
        LR.audio.step(true);
        if (p.queueSlide) { p.queueSlide = false; slide(); }
      }
    }
    if (p.slide > 0) {
      p.slide -= dt;
      if (Math.random() < 0.5) { var ss = playerScreen(); sand(ss.x, V.py, 1); }
    }
    if (p.tumble > 0) p.tumble = Math.max(0, p.tumble - dt);
    if (p.inv > 0) p.inv = Math.max(0, p.inv - dt);
    if (p.sandals > 0) p.sandals = Math.max(0, p.sandals - dt);
    p.sx += (1 - p.sx) * Math.min(1, dt * 10);
    p.sy += (1 - p.sy) * Math.min(1, dt * 10);
    var oldPh = p.phase;
    p.phase += dt * Math.max(3, G.cur * 1.25);
    if (running && p.y <= 0 && Math.floor(oldPh / Math.PI) !== Math.floor(p.phase / Math.PI)) {
      LR.audio.step(L.theme !== "dawn");
      if (G.dash > 0 && G.parts.length < 120) { var sd = playerScreen(); sand(sd.x, V.py, 2); }
    }

    // ركضة الأكوع
    if (G.dash > 0) {
      G.dash = Math.max(0, G.dash - dt);
      G.speedLines = 0.3;
    } else G.speedLines = Math.max(0, G.speedLines - dt);
    G.chainT -= dt; if (G.chainT <= 0) G.chain = 0;

    // الغبار
    if (running) {
      G.cleanT += dt;
      if (G.dash > 0) G.gap -= L.dust.dash * dt;
      else if (G.cleanT > 2) G.gap -= L.dust.close * dt;
      G.gap = Math.max(0.08, Math.min(1, G.gap));
      if (G.gap >= 1) { fail(); return; }
      if (G.gap <= L.dust.catch && (G.dropsUsed || 0) < L.dust.drops && G.len - G.dist > 35) dustDrop();
    }
    G.gapVis += (G.gap - G.gapVis) * Math.min(1, dt * 3);
    if (G.dustGone) {
      // بعد الذروة: السحابة هربت خالية ولا تعود
      G.dustVis += dt * 30;
      G.dustAlpha = Math.max(0, G.dustAlpha - dt * 0.5);
      G.horse = Math.min(1, G.horse + dt * 0.25);
    } else if (G.mode !== "climax") {
      G.dustVis += (dustRelFor(G.gap) - G.dustVis) * Math.min(1, dt * 2);
      G.dustAlpha = Math.min(1, G.dustAlpha + dt * 1.5);
    }
    if (LR.audio) LR.audio.wind(running ? (G.cur / 13) + (G.dash > 0 ? 0.5 : 0) : 0.1);

    // ظهور الأجسام من البيانات
    while (G.specIdx < G.specs.length && G.specs[G.specIdx].pos - G.dist < AHEAD) {
      var sp = G.specs[G.specIdx++];
      if (G.done[sp.id]) continue;
      if (G.safeUntil && sp.pos < G.safeUntil && (sp.type === "rock" || sp.type === "log" || sp.type === "branch")) continue;
      o = { id: sp.id, type: sp.type, lane: sp.lane, x: sp.lane, pos: sp.pos, h: sp.h || 0, spd: sp.spd, to: sp.to, after: sp.after, side: sp.side, state: "idle", runT: 0 };
      if (sp.type === "bundle") o.drop = 1;
      G.objs.push(o);
      if (sp.type === "boulder") {
        G.objs.push({ id: -1, type: "ledge", parent: sp.id, pos: sp.pos + 4, xm: (sp.side === "left" ? -1 : 1) * 5.2 });
      }
    }

    // الأجسام
    var pl = Math.round(p.x);
    for (i = 0; i < G.objs.length; i++) {
      o = G.objs[i];
      if (o.gone) continue;
      var rel = o.pos - G.dist;
      if (o.type === "camel") {
        if (o.state === "idle" && rel <= L.camelRunAt) { o.state = "run"; o.runT = 0; }
        if (o.state === "run") {
          o.runT += dt;
          var cs = o.spd * G.baseSpeed;
          if (o.boost > 0) { o.boost -= dt; cs = G.cur * 1.6 + 3; }
          if (G.mode !== "run") cs = 0;
          o.pos += cs * dt;
          if (o.to != null && o.runT > (o.after || 2) && o.lane !== o.to) o.lane = o.to;
          if (o.pos - G.dist > 70) o.pos = G.dist + 70;
        }
        // في المستويات الرفيقة: الجمل الذي فاتك يركض أمامك مرة أخرى في مسار آخر
        if (L.camelsReturn && !o.returned && o.pos - G.dist < -1.5 && G.len - G.dist > 40) {
          o.returned = true; o.state = "run"; o.boost = 1.4;
          o.lane = (pl + 1 + Math.floor(Math.random() * 2)) % 3;
          o.to = null;
        }
        o.x += (o.lane - o.x) * Math.min(1, dt * (o.lost ? 3 : 2.5));
        rel = o.pos - G.dist;
        if (running && Math.round(o.x) === pl && Math.abs(o.x - p.x) < 0.6 && rel < 1.6 && rel > -1.2) joinCamel(o);
      } else if (o.type === "date") {
        if (running && o.lane === pl && Math.abs(rel) < 0.8 && Math.abs(p.y + (p.slide > 0 ? 0 : 0.3) - o.h) < 0.85) {
          o.gone = true; G.done[o.id] = true;
          G.dates++; G.chain++; G.chainT = 1.5;
          if (G.dash <= 0) G.breath = Math.min(1, G.breath + L.breathPerDate);
          if (G.breath >= 1 && !G.breathFullNotified) { G.breathFullNotified = true; LR.audio.pickup(); }
          if (G.breath < 1) G.breathFullNotified = false;
          G.pulse.dates = 1;
          LR.audio.tick(G.chain);
          var dsp = LR.render.proj(Math.max(0.2, rel), (o.lane - 1) * 2, o.h);
          if (dsp) burst(dsp.x, dsp.y, 6, "#ffd86b", "spark", 160, 5, 0.5, 100);
        }
      } else if (o.type === "rock" || o.type === "log") {
        if (!o.checked && rel < 0.25) {
          o.checked = true;
          if (running && o.lane === pl && rel > -1.5) {
            if (p.y < (o.type === "rock" ? 0.42 : 0.36)) hitObstacle(o); else clearPass();
          }
        }
      } else if (o.type === "branch") {
        if (!o.checked && rel < 0.25) {
          o.checked = true;
          if (running && o.lane === pl && rel > -1.5) {
            if (!(p.slide > 0)) hitObstacle(o); else clearPass();
          }
        }
      } else if (o.type === "bundle") {
        if (o.drop > 0) o.drop = Math.max(0, o.drop - dt * 1.2);
        if (running && o.lane === pl && Math.abs(rel) < 1.0) buildCairn(o);
      } else if (o.type === "sandals" || o.type === "shield") {
        if (running && o.lane === pl && Math.abs(rel) < 1.0 && p.y < 1.6) {
          o.gone = true; G.done[o.id] = true;
          if (o.type === "sandals") p.sandals = 8; else p.shield = true;
          LR.audio.pickup(); vib(15);
          var ps = playerScreen();
          burst(ps.x, ps.y - ps.u, 18, "#fff4c0", "spark", 240, 6, 0.8, 100);
        }
      } else if (o.type === "boulder") {
        if (running && !o.fired && o.lane === pl && Math.abs(rel) < 1.0) fireBoulder(o);
      } else if (o.type === "roll") {
        // الصخرة تسقط من النتوء ثم تتدحرج نحو الطريق أمام الغبار لتسده
        o.vh -= 18 * dt; o.h = Math.max(0, o.h + o.vh * dt);
        if (o.h <= 0 && o.vh < -3) { o.vh = -o.vh * 0.35; G.shake = Math.max(G.shake, 3); }
        o.xm += (0 - o.xm) * Math.min(1, dt * 1.4);
        o.pos += (G.cur + 16) * dt;
        o.rot += dt * 8;
        if (o.pos - G.dist >= G.dustVis - 2) {
          o.gone = true;
          G.gap = Math.max(0.08, G.gap - L.dust.boulder);
          var bs = LR.render.proj(G.dustVis, 0, 1);
          if (bs) burst(bs.x, bs.y, 24, LR.THEMES[G.theme].dustCol, "dot", 200, 8, 1.0, 60);
          LR.audio.thud();
          G.shake = Math.max(G.shake, 6);
        }
      }
    }
    // تنظيف ما خلفنا
    for (i = G.objs.length - 1; i >= 0; i--) {
      o = G.objs[i];
      if (o.gone && o.type !== "boulder") { G.objs.splice(i, 1); continue; }
      if (o.pos - G.dist < -6) {
        if (o.type === "camel" && LR.debug) G.missed.push({ id: o.id, lane: o.lane, x: +o.x.toFixed(2), pl: p.lane, st: o.state, t: +G.t.toFixed(1) });
        G.objs.splice(i, 1);
      }
    }
    // بناء حجارة الأرام: طق طق طق
    for (i = 0; i < G.cairnObjs.length; i++) {
      var c = G.cairnObjs[i];
      if (c.stones < 3 || c.anim[2] < 1) {
        c.buildT += dt;
        c.stones = Math.min(3, 1 + Math.floor(c.buildT / 0.17));
        for (var k = 0; k < 3; k++) c.anim[k] = Math.min(1, Math.max(0, (c.buildT - k * 0.17) / 0.15));
      }
    }

    updateHerd(dt);

    // النهاية
    if (running && G.dist >= G.len) {
      if (L.climax) startClimax();
      else { G.mode = "end"; G.modeT = 0; LR.audio.camel(); }
    }
    if (G.mode === "end" && G.modeT > 2.2 && !G.result) finish();
    if (G.mode === "climax") updateClimax(dt);
  }

  /* ---------- مساعدات للرسم: الخط الأفضل لآثار الأقدام ---------- */
  function guide(pos, prev) {
    var best = prev, bestS = -1e9;
    for (var L = 0; L < 3; L++) {
      var s = (L === prev ? 1.5 : 0) - Math.abs(L - prev) * 0.6;
      for (var i = 0; i < G.objs.length; i++) {
        var o = G.objs[i];
        if (o.gone || o.fired) continue;
        var ol = o.type === "camel" ? Math.round(o.x) : o.lane;
        if (ol !== L) continue;
        var d = o.pos - pos;
        switch (o.type) {
          case "camel": if (d > -5 && d < 24) s += 7 * (1 - Math.max(0, d) / 24); break;
          case "bundle": if (d > -2 && d < 18) s += 6 * (1 - Math.max(0, d) / 18); break;
          case "sandals": case "shield": case "boulder": if (d > -1 && d < 16) s += 4 * (1 - Math.max(0, d) / 16); break;
          case "date": if (d > -0.5 && d < 8) s += 0.7; break;
          case "rock": case "log": case "branch": if (d > -1 && d < 6) s -= 4 * (1 - Math.max(0, d) / 6); break;
        }
      }
      if (s > bestS) { bestS = s; best = L; }
    }
    return best;
  }

  function obstacleAt(lane, pos) {
    for (var i = 0; i < G.objs.length; i++) {
      var o = G.objs[i];
      if (o.gone) continue;
      if ((o.type === "rock" || o.type === "log" || o.type === "branch") && o.lane === lane && Math.abs(o.pos - pos) < 0.8) return o.type;
    }
    return null;
  }

  return {
    get G() { return G; },
    hooks: hooks,
    startLevel: startLevel,
    startMenu: startMenu,
    update: update,
    act: act,
    guide: guide,
    obstacleAt: obstacleAt,
    pause: function () { if (G) G.paused = true; },
    resume: function () { if (G) G.paused = false; },
    isPlaying: function () { return G && (G.mode === "run" || G.mode === "intro" || G.mode === "fail" || G.mode === "end" || G.mode === "climax"); },
    vib: vib
  };
})();
