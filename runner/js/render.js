/* الرسم: كل شيء مرسوم بالكود على Canvas 2D (لا صور).
   العمق الزائف: كل جسم له مسافة أمام العدّاء (rel) وموضع جانبي (xm بالمتر)،
   ويُحسب حجمه بـ scale = C / (rel + C)، ويُرسم من الأبعد إلى الأقرب. */
var LR = window.LR || (window.LR = {});

LR.FONT_CAL = '"Aref Ruqaa","DecoType Thuluth II","Diwani Letter","Arabic Typesetting","Traditional Arabic","Amiri","Noto Naskh Arabic","Geeza Pro",serif';
LR.FONT_UI = '"Segoe UI","Noto Sans Arabic","Geeza Pro",Tahoma,Arial,sans-serif';
LR.COLORS = ["#2f9e8f", "#e8634a", "#4a7fd4", "#e0a43a"];
LR.view = { W: 360, H: 640, dpr: 1, cx: 180, hy: 230, py: 530, pxm: 45, C: 4, camX: 0, zoom: 1 };

LR.render = (function () {
  var V = LR.view;
  var bgCache = {};
  var cityCache = null;
  var SKIN = "#c68b5f", HAIR = "#3a2a22", PANTS = "#4b3a30", SHOE = "#2e2420";
  var TAU = Math.PI * 2;

  /* ---------- أدوات ---------- */
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); c.fill(); }
  function mix(hex, hex2, t) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(hex2.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    var g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    var bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  function resize(W, H, dpr) {
    V.W = W; V.H = H; V.dpr = dpr; V.cx = W / 2;
    V.hy = Math.round(H * 0.36);
    V.py = H * 0.83;
    V.pxm = Math.min(W * 0.25, H * 0.15) / 2;
    bgCache = {}; cityCache = null;
  }

  function proj(rel, xm, hm) {
    var z = rel + V.C;
    if (z < 0.35) return null;
    var s = V.C / z * V.zoom;
    return {
      x: V.cx + (xm - V.camX) * V.pxm * s,
      y: V.hy + (V.py - V.hy) * s - (hm || 0) * V.pxm * s,
      s: s, u: V.pxm * s
    };
  }

  /* ---------- الخلفية المرسومة مسبقًا ---------- */
  function buildBg(theme) {
    var T = LR.THEMES[theme];
    var w = Math.ceil(V.W * 1.4), h = V.hy + 6;
    var cv = document.createElement("canvas");
    cv.width = Math.ceil(w * V.dpr); cv.height = Math.ceil(h * V.dpr);
    var g = cv.getContext("2d");
    g.scale(V.dpr, V.dpr);
    var gr = g.createLinearGradient(0, 0, 0, h);
    for (var i = 0; i < T.sky.length; i++) gr.addColorStop(i / (T.sky.length - 1), T.sky[i]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);

    // نجوم خافتة في أعلى السماء
    if (theme !== "harra") {
      g.fillStyle = "rgba(255,244,224,0.7)";
      for (i = 0; i < 40; i++) {
        var sy = hash(i * 3.1) * h * 0.4;
        g.globalAlpha = 0.6 * (1 - sy / (h * 0.4));
        circle(g, hash(i * 7.7) * w, sy, 0.6 + hash(i) * 1.1);
      }
      g.globalAlpha = 1;
    }
    // الشمس
    var sx = w * 0.6, syy = h * T.sunY, sr = V.W * 0.16;
    var halo = g.createRadialGradient(sx, syy, sr * 0.3, sx, syy, sr * 3);
    halo.addColorStop(0, "rgba(255,244,224,0.55)");
    halo.addColorStop(1, "rgba(255,244,224,0)");
    g.fillStyle = halo; g.fillRect(0, 0, w, h);
    g.fillStyle = T.sun; circle(g, sx, syy, sr);
    // سحب مستديرة
    g.fillStyle = "rgba(255,240,225,0.22)";
    for (i = 0; i < 5; i++) {
        var cx = hash(i + 20) * w, cy = h * (0.15 + hash(i + 40) * 0.35), cw = V.W * (0.12 + hash(i + 60) * 0.12);
        rr(g, cx, cy, cw * 2, cw * 0.45, cw * 0.22); g.fill();
        circle(g, cx + cw * 0.7, cy, cw * 0.38);
        circle(g, cx + cw * 1.2, cy + cw * 0.05, cw * 0.3);
    }
    // طبقات الجبال المستديرة
    function layer(col, base, amp, f, seed, sharp) {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, h);
      for (var x = 0; x <= w + 8; x += 8) {
        var n = 0.5 + 0.3 * Math.sin(x * f + seed) + 0.2 * Math.sin(x * f * 2.3 + seed * 1.7);
        if (sharp) n = Math.pow(n, 1.6);
        g.lineTo(x, base - amp * n);
      }
      g.lineTo(w, h); g.closePath(); g.fill();
    }
    var hgt = theme === "mountain" ? 1.6 : (theme === "harra" ? 0.9 : 0.6);
    layer(T.far, h, h * 0.38 * hgt, 0.009, 1.3, theme === "mountain");
    layer(T.mid, h, h * 0.24 * hgt, 0.014, 4.1, theme === "mountain");
    // ضباب الأفق
    var hz = g.createLinearGradient(0, h - h * 0.25, 0, h);
    hz.addColorStop(0, "rgba(255,230,200,0)");
    hz.addColorStop(1, "rgba(255,230,200,0.35)");
    g.fillStyle = hz; g.fillRect(0, h - h * 0.25, w, h * 0.25);
    layer(T.near, h, h * 0.09 * (theme === "mountain" ? 1.5 : 1), 0.02, 2.2, false);
    // ظلال نخيل بعيدة في الفجر
    if (theme === "dawn") {
      g.strokeStyle = T.near; g.fillStyle = T.near; g.lineCap = "round";
      for (i = 0; i < 9; i++) {
        var px = hash(i + 90) * w, ph = h * (0.07 + hash(i + 91) * 0.06);
        g.lineWidth = 2;
        line(g, px, h - 2, px + 2, h - ph);
        for (var k = 0; k < 5; k++) {
          var a = Math.PI + k * Math.PI / 4;
          ell(g, px + 2 + Math.cos(a) * 6, h - ph + Math.sin(a) * 3, 7, 2.2, a);
        }
      }
    }
    return { cv: cv, w: w, h: h };
  }
  function getBg(theme) {
    if (!bgCache[theme]) bgCache[theme] = buildBg(theme);
    return bgCache[theme];
  }

  /* ---------- الشخصية (جسم كبسولي ورأس كبير) ---------- */
  function drawRunner(c, x, y, u, o) {
    var ch = o.ch || LR.store.get().char;
    var col = LR.COLORS[ch.color] || LR.COLORS[0];
    var girl = ch.gender === "girl";
    var hat = ch.hat || (girl ? "hijab" : "taqiya");
    var ph = o.phase || 0, pose = o.pose || "run", front = o.facing === "front";
    var t = o.t || 0;
    c.save();
    c.translate(x, y);
    if (o.rot) { c.translate(0, -0.7 * u); c.rotate(o.rot); c.translate(0, 0.7 * u); }
    c.scale(o.sx || 1, o.sy || 1);
    if (pose === "slide") c.scale(1.12, 0.6);
    c.lineCap = "round"; c.lineJoin = "round";
    var hipY = -0.42 * u, shY = -0.9 * u, hdY = -1.27 * u, hr = 0.34 * u;

    // الساقان
    var l1 = 0, l2 = 0, lx = 0.11 * u;
    if (pose === "run") { l1 = Math.max(0, Math.sin(ph)) * 0.2 * u; l2 = Math.max(0, Math.sin(ph + Math.PI)) * 0.2 * u; }
    else if (pose === "jump") { l1 = 0.18 * u; l2 = 0.12 * u; }
    c.strokeStyle = PANTS; c.lineWidth = 0.15 * u;
    line(c, -lx, hipY, -lx * 1.15, -l1 - 0.03 * u);
    line(c, lx, hipY, lx * 1.15, -l2 - 0.03 * u);
    c.fillStyle = SHOE;
    ell(c, -lx * 1.15, -l1 - 0.02 * u, 0.1 * u, 0.06 * u);
    ell(c, lx * 1.15, -l2 - 0.02 * u, 0.1 * u, 0.06 * u);
    if (o.sandals) {
      c.fillStyle = "rgba(255,216,107,0.8)";
      ell(c, -lx * 1.15, -l1, 0.14 * u, 0.05 * u);
      ell(c, lx * 1.15, -l2, 0.14 * u, 0.05 * u);
    }

    // الوشاح يرفرف (خلف الجسم)
    if (!front) {
      c.strokeStyle = "#fff4e0"; c.lineWidth = 0.08 * u;
      c.beginPath(); c.moveTo(0, shY + 0.02 * u);
      for (var i = 1; i <= 6; i++) {
        c.lineTo(-i * 0.09 * u, shY + i * 0.06 * u + Math.sin(t * 14 - i * 0.9) * 0.03 * u * i);
      }
      c.stroke();
    }

    // الجسم
    c.fillStyle = col;
    if (girl) {
      c.beginPath();
      c.moveTo(-0.2 * u, shY - 0.06 * u);
      c.quadraticCurveTo(0, shY - 0.14 * u, 0.2 * u, shY - 0.06 * u);
      c.lineTo(0.34 * u, hipY + 0.12 * u);
      c.quadraticCurveTo(0, hipY + 0.2 * u, -0.34 * u, hipY + 0.12 * u);
      c.closePath(); c.fill();
    } else {
      rr(c, -0.25 * u, shY - 0.08 * u, 0.5 * u, (hipY - shY) + 0.24 * u, 0.2 * u); c.fill();
    }
    c.fillStyle = "rgba(255,244,224,0.75)";
    c.fillRect(-0.24 * u, hipY - 0.12 * u, 0.48 * u, 0.06 * u);
    if (o.badge && front) {
      c.fillStyle = "#ffd86b"; circle(c, 0.1 * u, shY + 0.14 * u, 0.07 * u);
      c.fillStyle = "#e86f68"; circle(c, 0.1 * u, shY + 0.14 * u, 0.035 * u);
    }

    // الذراعان
    var a1 = Math.sin(ph) * 0.16 * u, a2 = -a1;
    var hx1 = -0.36 * u, hy1 = shY + 0.36 * u + a1, hx2 = 0.36 * u, hy2 = shY + 0.36 * u + a2;
    if (pose === "cheer") { hx1 = -0.44 * u; hy1 = shY - 0.38 * u + Math.sin(t * 12) * 0.05 * u; hx2 = 0.44 * u; hy2 = shY - 0.38 * u + Math.cos(t * 12) * 0.05 * u; }
    else if (pose === "call") { hx1 = -0.26 * u; hy1 = hdY + 0.12 * u; hx2 = 0.26 * u; hy2 = hdY + 0.12 * u; }
    else if (pose === "jump") { hx1 = -0.42 * u; hy1 = shY - 0.1 * u; hx2 = 0.42 * u; hy2 = shY - 0.1 * u; }
    else if (pose === "tumble") { hx1 = -0.45 * u; hy1 = shY; hx2 = 0.45 * u; hy2 = shY - 0.2 * u; }
    c.strokeStyle = col; c.lineWidth = 0.13 * u;
    line(c, -0.22 * u, shY + 0.04 * u, hx1, hy1);
    line(c, 0.22 * u, shY + 0.04 * u, hx2, hy2);
    c.fillStyle = SKIN;
    circle(c, hx1, hy1, 0.065 * u); circle(c, hx2, hy2, 0.065 * u);

    // الرأس
    drawHead(c, hdY, hr, u, hat, col, front, o.surprised);
    c.restore();
  }

  function headwearShape(c, hdY, hr, u) {
    c.beginPath();
    c.arc(0, hdY, hr * 1.1, Math.PI, TAU);
    c.lineTo(hr * 1.12, hdY + 0.55 * u);
    c.quadraticCurveTo(0, hdY + 0.72 * u, -hr * 1.12, hdY + 0.55 * u);
    c.closePath();
  }

  function drawHead(c, hdY, hr, u, hat, col, front, surprised) {
    if (hat === "shemagh") {
      headwearShape(c, hdY, hr, u);
      c.fillStyle = "#fbf6ea"; c.fill();
      c.save(); c.clip();
      c.strokeStyle = "#c8323a"; c.lineWidth = Math.max(1, 0.03 * u);
      for (var k = -8; k <= 8; k++) {
        var o = k * 0.1 * u;
        line(c, o - 0.6 * u, hdY - 0.5 * u, o + 0.6 * u, hdY + 0.8 * u);
        line(c, o + 0.6 * u, hdY - 0.5 * u, o - 0.6 * u, hdY + 0.8 * u);
      }
      c.restore();
    } else if (hat === "hijab") {
      headwearShape(c, hdY, hr, u);
      c.fillStyle = mix(col, "#ffffff", 0.45); c.fill();
      c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 0.03 * u;
      line(c, -hr * 0.5, hdY + 0.35 * u, -hr * 0.7, hdY + 0.6 * u);
    }
    if (front) {
      c.fillStyle = SKIN;
      var fr = (hat === "shemagh" || hat === "hijab") ? hr * 0.84 : hr;
      circle(c, 0, hdY + (fr < hr ? 0.03 * u : 0), fr);
      if (hat === "taqiya") {
        c.fillStyle = HAIR;
        c.beginPath(); c.arc(0, hdY, hr, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
      }
      // عينان نقطيتان
      var ey = hdY + 0.04 * u;
      c.fillStyle = "#2a1d18";
      if (surprised) {
        circle(c, -0.12 * u, ey, 0.065 * u); circle(c, 0.12 * u, ey, 0.065 * u);
      } else {
        circle(c, -0.12 * u, ey, 0.048 * u); circle(c, 0.12 * u, ey, 0.048 * u);
      }
      c.fillStyle = "#fff";
      circle(c, -0.105 * u, ey - 0.018 * u, 0.017 * u); circle(c, 0.135 * u, ey - 0.018 * u, 0.017 * u);
      c.fillStyle = "rgba(232,111,104,0.4)";
      circle(c, -0.2 * u, hdY + 0.14 * u, 0.05 * u); circle(c, 0.2 * u, hdY + 0.14 * u, 0.05 * u);
      if (surprised) {
        c.fillStyle = "#5a2a22"; ell(c, 0, hdY + 0.17 * u, 0.05 * u, 0.07 * u);
      } else {
        c.strokeStyle = "#5a2a22"; c.lineWidth = Math.max(1, 0.03 * u);
        c.beginPath(); c.arc(0, hdY + 0.1 * u, 0.08 * u, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
      }
    } else if (hat !== "shemagh" && hat !== "hijab") {
      c.fillStyle = SKIN;
      circle(c, -hr * 0.98, hdY + 0.04 * u, 0.07 * u); circle(c, hr * 0.98, hdY + 0.04 * u, 0.07 * u);
      c.fillStyle = HAIR; circle(c, 0, hdY, hr);
    }
    if (hat === "taqiya") {
      c.fillStyle = "#fbf6ea";
      c.beginPath(); c.arc(0, hdY - 0.04 * u, hr * 1.03, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); c.fill();
      c.fillStyle = "#e0d3b8";
      for (var d = -2; d <= 2; d++) circle(c, d * 0.1 * u, hdY - 0.1 * u, 0.02 * u);
    } else if (hat === "shemagh") {
      c.strokeStyle = "#1b1b1b"; c.lineWidth = 0.055 * u;
      c.beginPath(); c.ellipse(0, hdY - 0.14 * u, hr * 1.02, hr * 0.26, 0, 0, TAU); c.stroke();
    }
  }

  /* ---------- الجمل: مستدير ممتلئ لطيف ---------- */
  function drawCamel(c, x, y, u, o) {
    o = o || {};
    var k = u * 0.9, ph = o.phase || 0, dir = o.dir || 1;
    c.save();
    c.translate(x, y - (o.hop || 0) * k);
    c.scale(dir * (o.flip == null ? 1 : o.flip), 1);
    if (o.alpha != null) c.globalAlpha *= o.alpha;
    var dark = o.dark, body = dark || "#dba468", legC = dark || "#b8834f", hump = dark || "#cf955a";
    c.lineCap = "round";
    var legs = [[-0.44, 0], [0.3, Math.PI * 0.5], [-0.3, Math.PI], [0.46, Math.PI * 1.5]];
    var run = o.still ? 0 : 1;
    function leg(i) {
      var L = legs[i], bx = L[0] * k, a = ph + L[1];
      var fx = bx + Math.sin(a) * 0.17 * k * run, fy = -Math.max(0, Math.cos(a)) * 0.12 * k * run;
      c.beginPath(); c.moveTo(bx, -0.82 * k); c.quadraticCurveTo(bx + 0.06 * k, -0.4 * k, fx, fy); c.stroke();
    }
    c.lineWidth = 0.13 * k;
    c.strokeStyle = dark || "#a87443"; leg(1); leg(2);
    // الذيل
    c.strokeStyle = legC; c.lineWidth = 0.06 * k;
    c.beginPath(); c.moveTo(-0.7 * k, -1.05 * k); c.quadraticCurveTo(-0.9 * k, -0.95 * k + Math.sin(ph * 2) * 0.05 * k, -0.82 * k, -0.75 * k); c.stroke();
    // الجسم والسنام
    c.fillStyle = body; ell(c, 0, -1.02 * k, 0.74 * k, 0.4 * k);
    c.fillStyle = hump; ell(c, -0.08 * k, -1.36 * k, 0.38 * k, 0.33 * k);
    if (!dark) {
      c.fillStyle = "rgba(255,240,210,0.35)"; ell(c, -0.15 * k, -1.5 * k, 0.16 * k, 0.09 * k, -0.3);
    }
    // غطاء القطيع (بلون شخصيتك)
    if (o.blanket && !dark) {
      c.fillStyle = o.blanket;
      rr(c, -0.42 * k, -1.24 * k, 0.72 * k, 0.32 * k, 0.1 * k); c.fill();
      c.fillStyle = "#fff4e0";
      for (var i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(-0.34 * k + i * 0.17 * k, -0.95 * k);
        c.lineTo(-0.26 * k + i * 0.17 * k, -1.08 * k);
        c.lineTo(-0.18 * k + i * 0.17 * k, -0.95 * k);
        c.fill();
      }
    }
    c.lineWidth = 0.13 * k; c.strokeStyle = legC; leg(0); leg(3);
    // الرقبة المرنة والرأس
    var bob = Math.sin(ph * 2) * 0.05 * k;
    c.strokeStyle = body; c.lineWidth = 0.27 * k;
    c.beginPath(); c.moveTo(0.5 * k, -1.1 * k); c.quadraticCurveTo(0.98 * k, -1.15 * k, 0.92 * k, -1.68 * k + bob); c.stroke();
    c.fillStyle = body; ell(c, 1.05 * k, -1.78 * k + bob, 0.3 * k, 0.2 * k, 0.15);
    c.fillStyle = dark || "#c48b52"; ell(c, 1.29 * k, -1.71 * k + bob, 0.11 * k, 0.1 * k);
    c.fillStyle = body; ell(c, 0.88 * k, -1.95 * k + bob, 0.06 * k, 0.1 * k, -0.4);
    if (!dark) {
      c.fillStyle = "#2a1d18"; circle(c, 1.08 * k, -1.84 * k + bob, 0.058 * k);
      c.fillStyle = "#fff"; circle(c, 1.095 * k, -1.86 * k + bob, 0.02 * k);
      c.strokeStyle = "#7a4a2a"; c.lineWidth = Math.max(1, 0.025 * k);
      c.beginPath(); c.arc(1.2 * k, -1.7 * k + bob, 0.06 * k, 0.1 * Math.PI, 0.8 * Math.PI); c.stroke();
    }
    c.restore();
    if (o.look > 0) {
      c.save();
      c.globalAlpha = Math.min(1, o.look * 2);
      c.fillStyle = "#fff"; circle(c, x + dir * 1.0 * k, y - 2.45 * k, 0.24 * k);
      c.fillStyle = "#3a2a22";
      c.font = "bold " + Math.round(0.36 * k) + "px " + LR.FONT_UI;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("؟", x + dir * 1.0 * k, y - 2.43 * k);
      c.restore();
    }
  }

  /* ---------- العوائق والمجموعات ---------- */
  function shadow(c, x, y, rx, ry, a) {
    c.fillStyle = "rgba(40,20,30," + (a || 0.22) + ")";
    ell(c, x, y, rx, ry);
  }

  function drawObj(c, o, pr, G) {
    var u = pr.u, x = pr.x, y = pr.y, t = G.time, th = G.theme;
    switch (o.type) {
      case "rock": {
        var rc = th === "harra" ? ["#1F1B24", "#3a3440", "#F28C38"] : th === "mountain" ? ["#4b3870", "#6a4f94", "#FFC9A9"] : ["#9a6a52", "#b88466", "#FFF4E0"];
        shadow(c, x, y, 0.75 * u, 0.12 * u);
        c.fillStyle = rc[0];
        c.beginPath();
        c.moveTo(-0.68 * u + x, y);
        c.bezierCurveTo(-0.7 * u + x, -0.5 * u + y, -0.2 * u + x, -0.72 * u + y, 0.1 * u + x, -0.66 * u + y);
        c.bezierCurveTo(0.5 * u + x, -0.6 * u + y, 0.72 * u + x, -0.3 * u + y, 0.68 * u + x, y);
        c.closePath(); c.fill();
        c.fillStyle = rc[1]; ell(c, x - 0.15 * u, y - 0.45 * u, 0.28 * u, 0.12 * u, -0.2);
        c.fillStyle = rc[2]; c.globalAlpha = 0.5; ell(c, x - 0.25 * u, y - 0.52 * u, 0.1 * u, 0.04 * u, -0.2); c.globalAlpha = 1;
        break;
      }
      case "log": {
        shadow(c, x, y, 0.9 * u, 0.12 * u);
        c.fillStyle = "#8a5a3a"; rr(c, x - 0.85 * u, y - 0.48 * u, 1.7 * u, 0.48 * u, 0.24 * u); c.fill();
        c.strokeStyle = "#6e4429"; c.lineWidth = Math.max(1, 0.05 * u);
        for (var i = -3; i <= 3; i++) {
          c.beginPath(); c.moveTo(x + i * 0.22 * u - 0.07 * u, y - 0.42 * u); c.lineTo(x + i * 0.22 * u + 0.03 * u, y - 0.24 * u); c.lineTo(x + i * 0.22 * u - 0.07 * u, y - 0.06 * u); c.stroke();
        }
        c.fillStyle = "#d9a873"; ell(c, x + 0.78 * u, y - 0.24 * u, 0.13 * u, 0.22 * u);
        c.fillStyle = "#b88456"; ell(c, x + 0.78 * u, y - 0.24 * u, 0.06 * u, 0.1 * u);
        break;
      }
      case "branch": {
        shadow(c, x, y, 0.9 * u, 0.1 * u, 0.15);
        c.strokeStyle = "#6b4a32"; c.lineCap = "round"; c.lineWidth = 0.1 * u;
        line(c, x - 0.85 * u, y, x - 0.8 * u, y - 1.3 * u);
        line(c, x + 0.85 * u, y, x + 0.8 * u, y - 1.3 * u);
        c.lineWidth = 0.13 * u;
        c.beginPath(); c.moveTo(x - 0.95 * u, y - 1.15 * u); c.quadraticCurveTo(x, y - 1.32 * u, x + 0.95 * u, y - 1.12 * u); c.stroke();
        c.lineWidth = 0.03 * u;
        for (i = -4; i <= 4; i++) line(c, x + i * 0.2 * u, y - 1.2 * u, x + i * 0.2 * u + 0.05 * u, y - 1.02 * u);
        c.fillStyle = th === "harra" ? "#7d8b3c" : "#6c8b3c";
        for (i = -3; i <= 3; i++) ell(c, x + i * 0.26 * u, y - 1.3 * u + (i % 2) * 0.05 * u, 0.13 * u, 0.08 * u, i * 0.3);
        break;
      }
      case "date": {
        var bob = Math.sin(t * 4 + o.pos) * 0.06 * u;
        var gy = proj(pr.rel, pr.xm, 0);
        if (gy) shadow(c, x, gy.y, 0.14 * u, 0.04 * u, 0.15);
        c.fillStyle = "#7a2e1e"; ell(c, x, y + bob, 0.15 * u, 0.21 * u, 0.3);
        c.fillStyle = "#a5492e"; ell(c, x - 0.04 * u, y - 0.04 * u + bob, 0.07 * u, 0.13 * u, 0.3);
        c.fillStyle = "#fff4e0"; circle(c, x - 0.05 * u, y - 0.1 * u + bob, 0.03 * u);
        if (((t * 2 + o.pos) % 3) < 0.25) {
          c.fillStyle = "#fff"; star4(c, x + 0.12 * u, y - 0.18 * u + bob, 0.12 * u);
        }
        break;
      }
      case "bundle": {
        var p = 0.6 + 0.4 * Math.sin(t * 5);
        c.fillStyle = "rgba(255,216,107," + (0.25 + 0.2 * p) + ")"; ell(c, x, y, 0.75 * u, 0.2 * u);
        var drop = o.drop > 0 ? o.drop * 3 * u : 0;
        c.fillStyle = "#c9503a"; ell(c, x, y - 0.32 * u - drop, 0.4 * u, 0.32 * u);
        c.fillStyle = "#f6c28b"; c.fillRect(x - 0.38 * u, y - 0.36 * u - drop, 0.76 * u, 0.07 * u);
        c.fillStyle = "#a63e2c"; ell(c, x, y - 0.66 * u - drop, 0.12 * u, 0.1 * u);
        c.fillStyle = "#c9503a"; ell(c, x - 0.1 * u, y - 0.76 * u - drop, 0.08 * u, 0.06 * u, -0.6); ell(c, x + 0.1 * u, y - 0.76 * u - drop, 0.08 * u, 0.06 * u, 0.6);
        break;
      }
      case "cairn": drawCairn(c, x, y, u, o, t); break;
      case "sandals": {
        var b2 = Math.sin(t * 3) * 0.1 * u;
        glow(c, x, y - 0.7 * u + b2, 0.6 * u, "255,216,107");
        c.fillStyle = "#c98a4a";
        ell(c, x - 0.16 * u, y - 0.7 * u + b2, 0.1 * u, 0.26 * u, -0.2);
        ell(c, x + 0.16 * u, y - 0.7 * u + b2, 0.1 * u, 0.26 * u, 0.2);
        c.strokeStyle = "#7a4a2a"; c.lineWidth = 0.05 * u;
        line(c, x - 0.24 * u, y - 0.75 * u + b2, x - 0.08 * u, y - 0.75 * u + b2);
        line(c, x + 0.08 * u, y - 0.75 * u + b2, x + 0.24 * u, y - 0.75 * u + b2);
        c.strokeStyle = "#fff"; c.lineWidth = 0.05 * u;
        var fl = Math.sin(t * 16) * 0.1 * u;
        c.beginPath(); c.moveTo(x - 0.28 * u, y - 0.8 * u + b2); c.quadraticCurveTo(x - 0.55 * u, y - 1.0 * u + b2 + fl, x - 0.6 * u, y - 0.7 * u + b2); c.stroke();
        c.beginPath(); c.moveTo(x + 0.28 * u, y - 0.8 * u + b2); c.quadraticCurveTo(x + 0.55 * u, y - 1.0 * u + b2 + fl, x + 0.6 * u, y - 0.7 * u + b2); c.stroke();
        break;
      }
      case "shield": {
        var b3 = Math.sin(t * 3) * 0.1 * u;
        glow(c, x, y - 0.75 * u + b3, 0.65 * u, "255,244,224");
        drawShieldIcon(c, x, y - 0.75 * u + b3, 0.38 * u);
        break;
      }
      case "boulder": {
        // المفتاح المضيء في المسار
        var pp = 0.5 + 0.5 * Math.sin(t * 6);
        if (!o.fired) {
          c.fillStyle = "rgba(255,201,169," + (0.35 + 0.35 * pp) + ")"; ell(c, x, y, 0.8 * u, 0.22 * u);
          c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 0.06 * u;
          c.beginPath(); c.ellipse(x, y, (0.5 + 0.3 * pp) * u, (0.14 + 0.08 * pp) * u, 0, 0, TAU); c.stroke();
        }
        break;
      }
      case "ledge": {
        // نتوء صخري على جانب الطريق، وعليه الصخرة المعلقة
        c.fillStyle = "#3B2C5E";
        rr(c, x - 0.9 * u, y - 2.6 * u, 1.8 * u, 2.6 * u, 0.5 * u); c.fill();
        c.fillStyle = "#5a3f78"; rr(c, x - 0.7 * u, y - 2.6 * u, 0.6 * u, 2.4 * u, 0.3 * u); c.fill();
        if (!o.fired) {
          var wob = Math.sin(t * 9) * 0.04;
          c.save(); c.translate(x, y - 3.3 * u); c.rotate(wob);
          c.fillStyle = "#6a4f94"; circle(c, 0, 0, 0.75 * u);
          c.fillStyle = "#8a6cb4"; circle(c, -0.22 * u, -0.22 * u, 0.28 * u);
          c.restore();
        }
        break;
      }
      case "roll": {
        c.save(); c.translate(x, y - 0.75 * u); c.rotate(o.rot || 0);
        c.fillStyle = "#6a4f94"; circle(c, 0, 0, 0.75 * u);
        c.fillStyle = "#8a6cb4"; circle(c, -0.22 * u, -0.22 * u, 0.28 * u);
        c.strokeStyle = "#4b3870"; c.lineWidth = 0.08 * u; line(c, -0.5 * u, 0.1 * u, 0.4 * u, 0.3 * u);
        c.restore();
        break;
      }
    }
  }

  function glow(c, x, y, r, rgb) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + rgb + ",0.6)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function star4(c, x, y, r) {
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  }

  function drawShieldIcon(c, x, y, r) {
    c.fillStyle = "#7a4a2a"; circle(c, x, y, r);
    c.fillStyle = "#a8683a"; circle(c, x, y, r * 0.82);
    c.strokeStyle = "#e0b070"; c.lineWidth = Math.max(1, r * 0.08);
    c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.stroke();
    c.fillStyle = "#ffd86b"; circle(c, x, y, r * 0.22);
  }

  function drawCairn(c, x, y, u, o, t) {
    var n = o.stones || 0;
    var cols = ["#9c8f82", "#b5a898", "#cfc3b3"];
    shadow(c, x, y, 0.6 * u, 0.12 * u);
    if (o.glow) {
      c.fillStyle = "rgba(255,216,107," + (0.25 + 0.15 * Math.sin(t * 5)) + ")"; ell(c, x, y, 0.9 * u, 0.25 * u);
    }
    var sizes = [[0.55, 0.28], [0.42, 0.22], [0.28, 0.18]];
    var yy = y;
    for (var i = 0; i < 3 && i < n; i++) {
      var s = sizes[i];
      var land = Math.min(1, o.anim ? o.anim[i] : 1);
      var off = (1 - land) * 1.6 * u;
      c.fillStyle = cols[i]; ell(c, x + (i === 1 ? 0.05 * u : 0), yy - s[1] * u - off, s[0] * u, s[1] * u);
      c.fillStyle = "rgba(255,255,255,0.25)"; ell(c, x - s[0] * 0.3 * u, yy - s[1] * 1.4 * u - off, s[0] * 0.35 * u, s[1] * 0.3 * u);
      yy -= s[1] * 1.8 * u;
    }
  }

  /* ---------- زينة الجوانب ---------- */
  function drawDecor(c, kind, pr, seed) {
    var x = pr.x, y = pr.y, u = pr.u;
    if (kind === "palm") {
      var h = (3.6 + seed * 2.4) * u, lean = (seed - 0.5) * 0.8 * u;
      shadow(c, x, y, 0.8 * u, 0.15 * u, 0.15);
      c.strokeStyle = "#7a5a40"; c.lineCap = "round"; c.lineWidth = 0.28 * u;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.2, y - h * 0.5, x + lean, y - h); c.stroke();
      c.fillStyle = "#2f6a48";
      for (var i = 0; i < 7; i++) {
        var a = Math.PI + (i / 6) * Math.PI;
        ell(c, x + lean + Math.cos(a) * 0.9 * u, y - h + Math.sin(a) * 0.45 * u + 0.25 * u, 1.0 * u, 0.22 * u, a + (i < 3 ? -0.4 : 0.4));
      }
      c.fillStyle = "#3E7C59";
      for (i = 0; i < 4; i++) {
        var b = Math.PI * 1.15 + i * 0.25 * Math.PI;
        ell(c, x + lean + Math.cos(b) * 0.6 * u, y - h + Math.sin(b) * 0.3 * u, 0.7 * u, 0.16 * u, b);
      }
      c.fillStyle = "#8a3a22"; circle(c, x + lean - 0.1 * u, y - h + 0.18 * u, 0.12 * u); circle(c, x + lean + 0.12 * u, y - h + 0.2 * u, 0.12 * u);
    } else if (kind === "lava") {
      shadow(c, x, y, 1.2 * u, 0.15 * u, 0.25);
      c.fillStyle = "#1F1B24";
      ell(c, x, y - 0.5 * u, (1.0 + seed) * u, (0.55 + seed * 0.5) * u);
      ell(c, x + 0.8 * u, y - 0.3 * u, 0.6 * u, 0.35 * u);
      c.fillStyle = "rgba(242,140,56,0.35)"; ell(c, x - 0.3 * u, y - (0.9 + seed * 0.4) * u, 0.4 * u, 0.08 * u);
      if (seed > 0.7) {
        c.strokeStyle = "#4a3a30"; c.lineWidth = 0.1 * u; c.lineCap = "round";
        line(c, x + 1.2 * u, y, x + 1.3 * u, y - 1.8 * u);
        c.fillStyle = "#6a7a3a"; ell(c, x + 1.3 * u, y - 1.9 * u, 0.9 * u, 0.25 * u);
      }
    } else if (kind === "cliff") {
      var hh = (5 + seed * 5) * u, ww = (1.6 + seed * 1.4) * u;
      c.fillStyle = seed > 0.5 ? "#3B2C5E" : "#4b3870";
      rr(c, x - ww / 2, y - hh, ww, hh + 2, ww * 0.45); c.fill();
      c.fillStyle = "rgba(229,139,136,0.25)";
      rr(c, x - ww / 2 + ww * 0.12, y - hh + ww * 0.15, ww * 0.25, hh * 0.8, ww * 0.12); c.fill();
    }
  }

  /* ---------- سحابة الغبار (المغيرون): غبار ولمحات إبل فقط، بلا أشخاص ---------- */
  function drawDust(c, G, pr, alpha) {
    var u = pr.u, t = G.time, col = LR.THEMES[G.theme].dustCol;
    c.save();
    c.globalAlpha = alpha;
    var n = 9, i;
    c.fillStyle = col;
    for (i = 0; i < n; i++) {
      var px = pr.x + (i - 4) * 1.6 * u + Math.sin(t * 2 + i) * 0.4 * u;
      var py = pr.y - (1.6 + (i % 3) * 0.9 + Math.sin(t * 3 + i * 1.7) * 0.3) * u;
      circle(c, px, py, (1.8 + (i % 3) * 0.6) * u);
    }
    for (i = 0; i < 3; i++) {
      drawCamel(c, pr.x + (i - 1) * 2.6 * u, pr.y - 0.2 * u - Math.abs(Math.sin(t * 8 + i)) * 0.3 * u, u * 1.2,
        { phase: t * 12 + i, dir: 1, dark: "rgba(90,55,35,0.55)" });
    }
    c.globalAlpha = alpha * 0.55;
    c.fillStyle = mix(col.length === 7 ? col : "#b98a62", "#ffffff", 0.25);
    for (i = 0; i < 7; i++) {
      circle(c, pr.x + (i - 3) * 1.9 * u + Math.cos(t * 2.5 + i) * 0.5 * u, pr.y - (0.6 + (i % 2) * 0.8) * u, (1.4 + (i % 2) * 0.5) * u);
    }
    c.restore();
  }

  /* ---------- آثار الأقدام المتوهجة (أثر سلمة) ---------- */
  function drawFootprints(c, G) {
    var T = LR.THEMES[G.theme];
    var step = 1.4, start = Math.ceil((G.dist + 2.5) / step) * step;
    var p = G.player, xl = p.x, prev = Math.round(p.lane);
    c.fillStyle = T.foot;
    for (var i = 0; i < 18; i++) {
      var pos = start + i * step, rel = pos - G.dist;
      if (rel > 26) break;
      var best = LR.engine.guide(pos, prev);
      xl += Math.max(-0.55, Math.min(0.55, best - xl));
      prev = best;
      var ob = LR.engine.obstacleAt(Math.round(xl), pos);
      if (ob === "rock" || ob === "log") continue;
      var side = (Math.round(pos / step) % 2) ? 1 : -1;
      var xm = (xl - 1) * 2 + side * 0.17;
      var pr = proj(rel, xm, 0);
      if (!pr) continue;
      var a = (1 - rel / 26) * (0.55 + 0.3 * Math.sin(G.time * 4 - i * 0.7));
      c.globalAlpha = a * 0.35;
      ell(c, pr.x, pr.y, 0.26 * pr.u, 0.1 * pr.u);
      c.globalAlpha = a;
      if (ob === "branch") ell(c, pr.x, pr.y, 0.09 * pr.u, 0.16 * pr.u);
      else ell(c, pr.x, pr.y, 0.1 * pr.u, 0.05 * pr.u);
    }
    c.globalAlpha = 1;
  }

  /* ---------- الأرض والطريق ---------- */
  function drawGround(c, G) {
    var T = LR.THEMES[G.theme], W = V.W, H = V.H;
    var gg = c.createLinearGradient(0, V.hy, 0, H);
    gg.addColorStop(0, T.ground[0]); gg.addColorStop(1, T.ground[1]);
    c.fillStyle = gg; c.fillRect(0, V.hy, W, H - V.hy);
    var BAND = 4, k0 = Math.floor((G.dist - 3) / BAND), k;
    // أشرطة الأرض للإحساس بالسرعة
    c.fillStyle = T.stripe;
    for (k = k0; k < k0 + 30; k++) {
      if (k % 2) continue;
      var r0 = k * BAND - G.dist, r1 = r0 + BAND;
      var a = proj(Math.max(r0, -3), 0, 0), b = proj(r1, 0, 0);
      if (!a || !b) continue;
      c.fillRect(0, b.y, W, a.y - b.y);
    }
    // الطريق
    var RW = 3.2, far = proj(140, 0, 0), n1 = proj(-3, -RW, 0), n2 = proj(-3, RW, 0), f1 = proj(140, -RW, 0), f2 = proj(140, RW, 0);
    var rg = c.createLinearGradient(0, far.y, 0, H);
    rg.addColorStop(0, T.road[0]); rg.addColorStop(1, T.road[1]);
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(f1.x, f1.y); c.lineTo(f2.x, f2.y); c.lineTo(n2.x, n2.y); c.lineTo(n1.x, n1.y); c.closePath(); c.fill();
    c.fillStyle = T.stripe;
    for (k = k0; k < k0 + 30; k++) {
      if (k % 2) continue;
      r0 = Math.max(k * BAND - G.dist, -3); r1 = k * BAND - G.dist + BAND;
      var p1 = proj(r0, -RW, 0), p2 = proj(r0, RW, 0), p3 = proj(r1, RW, 0), p4 = proj(r1, -RW, 0);
      if (!p1 || !p3) continue;
      c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y); c.lineTo(p4.x, p4.y); c.closePath(); c.fill();
    }
    // حافتا الطريق
    c.strokeStyle = T.edge; c.lineWidth = 3;
    c.beginPath(); c.moveTo(f1.x, f1.y); c.lineTo(n1.x, n1.y); c.moveTo(f2.x, f2.y); c.lineTo(n2.x, n2.y); c.stroke();
    // آثار المسارات الخفيفة
    c.fillStyle = "rgba(255,255,255,0.18)";
    for (k = k0; k < k0 + 24; k++) {
      if (k % 2) continue;
      for (var s = -1; s <= 1; s += 2) {
        var q1 = proj(Math.max(k * BAND - G.dist, -3), s * 1 - 0.05, 0), q2 = proj(k * BAND - G.dist + BAND * 0.6, s * 1 - 0.05, 0);
        var q3 = proj(Math.max(k * BAND - G.dist, -3), s * 1 + 0.05, 0), q4 = proj(k * BAND - G.dist + BAND * 0.6, s * 1 + 0.05, 0);
        if (!q1 || !q2) continue;
        c.beginPath(); c.moveTo(q1.x, q1.y); c.lineTo(q3.x, q3.y); c.lineTo(q4.x, q4.y); c.lineTo(q2.x, q2.y); c.closePath(); c.fill();
      }
    }
  }

  /* ---------- المشهد الكامل ---------- */
  function drawWorld(c, G) {
    var W = V.W, H = V.H, p = G.player;
    var bg = getBg(G.theme);
    c.drawImage(bg.cv, -V.W * 0.2 - V.camX * V.pxm * 0.06, 0, bg.w, bg.h);
    drawGround(c, G);
    if (G.mode !== "menu") drawFootprints(c, G);

    var list = [], i, o, pr;
    // زينة الجوانب
    var T = LR.THEMES[G.theme], D = T.decor === "cliff" ? 5 : 7;
    var k0 = Math.floor((G.dist - 4) / D);
    for (var k = k0; k < k0 + Math.ceil(95 / D); k++) {
      var sd = hash(k * 1.37);
      var pos = k * D + hash(k * 2.11) * D * 0.6, rel = pos - G.dist;
      if (rel < -3.2 || rel > 92) continue;
      var sides = T.decor === "cliff" ? [-1, 1] : [hash(k * 3.3) < 0.5 ? -1 : 1];
      for (var si = 0; si < sides.length; si++) {
        var xm = sides[si] * (T.decor === "cliff" ? 6 + sd * 3 : 5 + sd * 6);
        list.push({ rel: rel, kind: "decor", xm: xm, seed: hash(k + si * 7) });
      }
    }
    for (i = 0; i < G.objs.length; i++) {
      o = G.objs[i];
      if (o.gone) continue;
      var r = o.pos - G.dist;
      if (r < -3.2 || r > 95) continue;
      list.push({ rel: r, kind: "obj", o: o });
    }
    for (i = 0; i < G.cairnObjs.length; i++) {
      o = G.cairnObjs[i]; r = o.pos - G.dist;
      if (r < -3.2 || r > 95) continue;
      list.push({ rel: r, kind: "obj", o: o });
    }
    for (i = 0; i < G.herd.length; i++) list.push({ rel: G.herd[i].rel, kind: "herd", h: G.herd[i] });
    if (G.dustAlpha > 0.01) list.push({ rel: G.dustVis, kind: "dust" });
    if (G.mode !== "intro") list.push({ rel: 0.001, kind: "player" });
    if (G.horse > 0) list.push({ rel: 85, kind: "horse" });

    list.sort(function (a, b) { return b.rel - a.rel; });

    for (i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.kind === "decor") {
        pr = proj(it.rel, it.xm, 0); if (pr) drawDecor(c, T.decor, pr, it.seed);
      } else if (it.kind === "obj") {
        o = it.o;
        var oxm = o.xm != null ? o.xm : ((o.x != null ? o.x : o.lane) - 1) * 2;
        pr = proj(it.rel, oxm, o.h || 0);
        if (!pr) continue;
        pr.rel = it.rel; pr.xm = oxm;
        if (o.type === "camel") {
          var gpr = proj(it.rel, oxm, 0);
          shadow(c, gpr.x, gpr.y, 0.8 * gpr.u, 0.14 * gpr.u);
          drawCamel(c, pr.x, pr.y, pr.u, { phase: o.state === "run" ? G.time * 13 + o.id : 0, still: o.state !== "run", dir: o.lane === 0 ? -1 : 1, hop: o.state !== "run" ? Math.abs(Math.sin(G.time * 2 + o.id)) * 0.05 : 0 });
        } else drawObj(c, o, pr, G);
      } else if (it.kind === "herd") {
        var hc = it.h;
        pr = proj(hc.rel, hc.xm, 0);
        if (!pr) continue;
        shadow(c, pr.x, pr.y, 0.8 * pr.u, 0.14 * pr.u);
        drawCamel(c, pr.x, pr.y, pr.u, { phase: hc.phase, dir: hc.dir, hop: hc.hop, flip: hc.flip, look: hc.look, blanket: LR.COLORS[LR.store.get().char.color] });
      } else if (it.kind === "dust") {
        pr = proj(G.dustVis, Math.sin(G.time * 0.7) * 1.5, 0);
        if (pr) drawDust(c, G, pr, G.dustAlpha);
      } else if (it.kind === "horse") {
        // غبار خيل قادم في الأفق (بلا فرسان مرسومين)
        pr = proj(75, -26 + G.horse * 8, 0);
        if (pr) {
          c.save(); c.globalAlpha = Math.min(1, G.horse * 1.5) * 0.85; c.fillStyle = "#f6d29a";
          for (var hi = 0; hi < 7; hi++) circle(c, pr.x + hi * 3 * pr.u + Math.sin(G.time * 5 + hi) * 0.6 * pr.u, pr.y - (2 + (hi % 2) * 1.5) * pr.u, (2.6 + (hi % 3) * 0.9) * pr.u);
          c.fillStyle = "#fff4e0";
          for (hi = 0; hi < 4; hi++) circle(c, pr.x + (hi * 4 + 2) * pr.u, pr.y - 3.2 * pr.u, 1.6 * pr.u);
          c.restore();
        }
      } else if (it.kind === "player") {
        drawPlayer(c, G);
      }
    }
  }

  function drawPlayer(c, G) {
    var p = G.player, xm = (p.x - 1) * 2;
    var g = proj(0, xm, 0), pr = proj(0, xm, p.y);
    if (!g) return;
    var sh = Math.max(0.3, 1 - p.y * 0.3);
    shadow(c, g.x, g.y, 0.45 * g.u * sh, 0.12 * g.u * sh, 0.25);
    if (p.inv > 0 && p.tumble <= 0 && Math.floor(G.time * 14) % 2 === 0) c.globalAlpha = 0.45;
    var pose = "run", facing = "back";
    if (p.tumble > 0) { pose = "tumble"; facing = "front"; }
    else if (G.mode === "won" || G.mode === "end" || G.mode === "climax" && G.climaxT > 1.2) { pose = "cheer"; facing = "front"; }
    else if (G.mode === "menu") pose = "run";
    else if (p.slide > 0) pose = "slide";
    else if (p.y > 0.05) pose = "jump";
    var rot = 0;
    if (p.tumble > 0) {
      var tt = 1.5 - p.tumble;
      rot = tt < 0.7 ? (tt / 0.7) * TAU * 2 : Math.sin(tt * 18) * 0.12 * (p.tumble / 0.8);
    }
    drawRunner(c, pr.x, pr.y, pr.u * 1.15, {
      phase: p.phase, pose: pose, facing: facing, sx: p.sx, sy: p.sy, rot: rot,
      t: G.time, surprised: p.tumble > 0, sandals: p.sandals > 0, badge: LR.store.hasBadge("خير رجّالتنا")
    });
    c.globalAlpha = 1;
    if (p.shield) {
      var a = 0.5 + 0.2 * Math.sin(G.time * 6);
      c.strokeStyle = "rgba(255,244,224," + a + ")"; c.lineWidth = 3;
      c.beginPath(); c.ellipse(pr.x, pr.y - 0.8 * pr.u, 0.75 * pr.u, 1.0 * pr.u, 0, 0, TAU); c.stroke();
      drawShieldIcon(c, pr.x + 0.55 * pr.u, pr.y - 0.75 * pr.u, 0.18 * pr.u);
    }
    if (p.tumble > 0 && p.tumble < 0.8) {
      c.fillStyle = "#ffd86b";
      for (var i = 0; i < 3; i++) {
        var an = G.time * 6 + i * TAU / 3;
        star4(c, pr.x + Math.cos(an) * 0.45 * pr.u, pr.y - 1.75 * pr.u + Math.sin(an) * 0.12 * pr.u, 0.1 * pr.u);
      }
    }
  }

  /* ---------- الجزيئات والخطوط والنصوص الطائرة ---------- */
  function drawParticles(c, G) {
    for (var i = 0; i < G.parts.length; i++) {
      var q = G.parts[i], a = Math.max(0, q.life / q.max);
      c.globalAlpha = q.kind === "spark" ? Math.min(1, a * 1.5) : a * 0.8;
      c.fillStyle = q.col;
      if (q.kind === "spark") star4(c, q.x, q.y, q.size * (0.6 + a * 0.6));
      else if (q.kind === "leaf") ell(c, q.x, q.y, q.size, q.size * 0.4, q.rot || 0);
      else circle(c, q.x, q.y, q.size * (q.grow ? (1.6 - a * 0.6) : 1));
    }
    c.globalAlpha = 1;
  }

  function drawSpeedLines(c, G) {
    if (G.dash <= 0 && G.speedLines <= 0) return;
    var a = Math.min(1, Math.max(G.dash, G.speedLines) * 2);
    c.strokeStyle = "rgba(255,255,255," + (0.55 * a) + ")"; c.lineCap = "round";
    var cx = V.cx, cy = V.hy + 10, maxR = Math.hypot(V.W, V.H);
    for (var i = 0; i < 26; i++) {
      var ang = hash(i * 9.1) * TAU;
      var ph = (G.time * 2.4 + hash(i * 4.3)) % 1;
      var r1 = maxR * (0.18 + ph * 0.7), r2 = r1 + maxR * 0.12;
      c.lineWidth = 1 + hash(i) * 3;
      line(c, cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.9, cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2 * 0.9);
    }
  }

  /* توهج خفيف بلا shadowBlur (أثقل عملية على الجوال): حدود عريضة شفافة تحت النص */
  function glowText(c, text, x, y, size) {
    var a = c.globalAlpha;
    c.lineJoin = "round";
    c.strokeStyle = "rgba(255,216,107,0.18)"; c.lineWidth = size * 0.36; c.strokeText(text, x, y);
    c.strokeStyle = "rgba(255,216,107,0.3)"; c.lineWidth = size * 0.18; c.strokeText(text, x, y);
    c.globalAlpha = a;
  }

  function drawSkyTexts(c, G) {
    for (var i = 0; i < G.sky.length; i++) {
      var s = G.sky[i], p = s.t / s.dur;
      var size = Math.round(Math.min(V.W * 0.13, 60));
      c.save();
      c.font = size + "px " + LR.FONT_CAL;
      c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "middle";
      var tw = c.measureText(s.text).width;
      var x = V.W + tw / 2 - p * (V.W + tw), y = V.hy * (s.y || 0.42) + Math.sin(p * Math.PI * 2) * 6;
      c.globalAlpha = Math.min(1, p * 6, (1 - p) * 6);
      glowText(c, s.text, x, y, size);
      var gr = c.createLinearGradient(0, y - size / 2, 0, y + size / 2);
      gr.addColorStop(0, "#fffbe8"); gr.addColorStop(1, "#ffd86b");
      c.fillStyle = gr;
      c.fillText(s.text, x, y);
      c.restore();
    }
  }

  function drawPops(c, G) {
    for (var i = 0; i < G.pops.length; i++) {
      var q = G.pops[i], p = q.t / q.dur;
      var sc = p < 0.15 ? 0.4 + p / 0.15 * 0.9 : (p < 0.3 ? 1.3 - (p - 0.15) / 0.15 * 0.3 : 1);
      c.save();
      c.translate(q.x, q.y - p * 40);
      c.scale(sc, sc);
      c.globalAlpha = Math.min(1, (1 - p) * 4);
      var size = q.big ? 54 : 30;
      c.font = "bold " + size + "px " + LR.FONT_UI;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.lineWidth = 6; c.strokeStyle = "rgba(60,30,40,0.55)"; c.lineJoin = "round";
      c.strokeText(q.text, 0, 0);
      c.fillStyle = q.col || "#ffd86b";
      c.fillText(q.text, 0, 0);
      if (q.icon === "camel") drawCamel(c, -size * 1.35, size * 0.55, size * 0.4, { phase: G.time * 10, dir: 1, blanket: LR.COLORS[LR.store.get().char.color] });
      c.restore();
    }
  }

  /* ---------- لوحة المعلومات ---------- */
  function drawDateIcon(c, x, y, r) {
    c.fillStyle = "#7a2e1e"; ell(c, x, y, r * 0.7, r, 0.3);
    c.fillStyle = "#a5492e"; ell(c, x - r * 0.2, y - r * 0.2, r * 0.3, r * 0.6, 0.3);
    c.fillStyle = "#fff4e0"; circle(c, x - r * 0.25, y - r * 0.45, r * 0.14);
  }

  function hudText(c, txt, x, y, size, align, col) {
    c.font = "bold " + size + "px " + LR.FONT_UI;
    c.textAlign = align; c.textBaseline = "middle"; c.direction = "ltr";
    c.lineJoin = "round"; c.lineWidth = Math.max(3, size * 0.18); c.strokeStyle = "rgba(40,20,40,0.55)";
    c.strokeText(txt, x, y);
    c.fillStyle = col || "#fff";
    c.fillText(txt, x, y);
  }

  function drawHUD(c, G) {
    var W = V.W, H = V.H, L = G.level, i;
    var sTop = V.safeTop || 0, sBot = V.safeBottom || 0;
    var top = 40 + sTop;
    // التمر (أعلى اليمين)
    var dp = 1 + G.pulse.dates * 0.35;
    c.save(); c.translate(W - 34, top); c.scale(dp, dp);
    drawDateIcon(c, 0, 0, 14);
    c.restore();
    hudText(c, arNum(G.dates), W - 56, top + 1, 26, "right");
    // القطيع (الوسط)
    var hp = 1 + G.pulse.herd * 0.4;
    c.save(); c.translate(W / 2 - 4, top + 14); c.scale(hp, hp);
    drawCamel(c, -22, 0, 15, { phase: G.time * 10, dir: 1, blanket: LR.COLORS[LR.store.get().char.color] });
    c.restore();
    var counted = 0;
    for (i = 0; i < G.herd.length; i++) if (!G.herd[i].bonus) counted++;
    hudText(c, arNum(counted), W / 2 + 8, top + 1, 28, "left");
    // إبل ألقاها المغيرون: مكافأة فوق العدد، بلون ذهبي
    if (G.herd.length > counted) hudText(c, "+" + arNum(G.herd.length - counted), W / 2 + 34, top - 2, 18, "left", "#ffd86b");
    // نقاط صغيرة بعدد إبل المستوى: الممتلئة ما رددته
    var pipR = L.camels > 8 ? 3.2 : 4, gapP = pipR * 2.6, px0 = W / 2 - (L.camels - 1) * gapP / 2;
    for (i = 0; i < L.camels; i++) {
      c.fillStyle = i < counted ? "#ffd86b" : "rgba(255,244,224,0.35)";
      circle(c, px0 + i * gapP, top + 30, pipR);
    }

    // عداد المسافة إلى الغبار
    var x0 = 34, x1 = W - 40, my = 92 + sTop, mw = x1 - x0;
    c.fillStyle = "rgba(30,15,30,0.45)"; rr(c, x0, my - 8, mw, 16, 8); c.fill();
    c.strokeStyle = "rgba(255,244,224,0.55)"; c.lineWidth = 2; c.stroke();
    var gx = x0 + Math.max(0, Math.min(1, G.gapVis)) * mw;
    var dangerT = Math.max(0, (G.gapVis - 0.6) / 0.4);
    c.fillStyle = mix("#ffd86b", "#e8634a", dangerT);
    rr(c, x0, my - 5, Math.max(10, gx - x0), 10, 5); c.fill();
    // التل في النهاية
    c.fillStyle = "#4a3550"; c.strokeStyle = "#fff4e0"; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x1 - 16, my + 10); c.quadraticCurveTo(x1, my - 22, x1 + 18, my + 10); c.closePath(); c.fill(); c.stroke();
    // الغبار
    var wob = Math.sin(G.time * 8) * 1.5;
    c.fillStyle = LR.THEMES[G.theme].dustCol;
    circle(c, gx - 6, my + wob, 9); circle(c, gx + 5, my - 3 - wob, 10); circle(c, gx + 2, my + 5, 8);
    // أنت
    c.fillStyle = LR.COLORS[LR.store.get().char.color];
    circle(c, x0, my, 13);
    c.fillStyle = "#fff4e0"; circle(c, x0, my - 3, 6);
    c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.arc(x0, my, 13, 0, TAU); c.stroke();

    // عداد النفَس (أسفل)
    var bw = W * 0.52, bx = (W - bw) / 2, by = H - 36 - sBot;
    var full = G.breath >= 1;
    var pulse = full ? 0.5 + 0.5 * Math.sin(G.time * 8) : 0;
    c.fillStyle = "rgba(30,15,30,0.35)"; rr(c, bx - 3, by - 11, bw + 6, 22, 11); c.fill();
    var bg2 = c.createLinearGradient(bx, 0, bx + bw, 0);
    bg2.addColorStop(0, "#ffd86b"); bg2.addColorStop(1, "#fff4c0");
    c.fillStyle = bg2;
    if (G.dash > 0) { c.fillStyle = "#fff"; rr(c, bx, by - 8, bw * (G.dash / 3), 16, 8); c.fill(); }
    else if (G.breath > 0) { rr(c, bx, by - 8, Math.max(16, bw * G.breath), 16, 8); c.fill(); }
    if (full) {
      c.strokeStyle = "rgba(255,255,255," + (0.5 + pulse * 0.5) + ")"; c.lineWidth = 3;
      rr(c, bx - 5 - pulse * 3, by - 13 - pulse * 3, bw + 10 + pulse * 6, 26 + pulse * 6, 13); c.stroke();
      drawHand(c, bx + bw + 30, by + 4, 22, G.time, true);
    }
    // رمز الريح
    c.strokeStyle = "#fff"; c.lineWidth = 3; c.lineCap = "round";
    for (i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(bx - 34, by - 7 + i * 7); c.lineTo(bx - 16 - (i % 2) * 6, by - 7 + i * 7); c.stroke();
    }
    // القطع الخاصة
    var p = G.player;
    if (p.sandals > 0) {
      c.fillStyle = "rgba(30,15,30,0.35)"; circle(c, 34, by - 52, 22);
      c.strokeStyle = "#ffd86b"; c.lineWidth = 4;
      c.beginPath(); c.arc(34, by - 52, 22, -Math.PI / 2, -Math.PI / 2 + TAU * (p.sandals / 8)); c.stroke();
      c.fillStyle = "#c98a4a"; ell(c, 29, by - 52, 5, 12, -0.2); ell(c, 39, by - 52, 5, 12, 0.2);
    }
    if (p.shield) drawShieldIcon(c, W - 34, by - 52, 18);
  }

  function drawHand(c, x, y, s, t, double) {
    var tap = double ? ((t * 2.2) % 1) : ((t * 1.4) % 1);
    var press = double ? (tap < 0.15 || (tap > 0.3 && tap < 0.45)) : tap < 0.2;
    var dy = press ? s * 0.15 : 0;
    // تموجات النقر
    if (press) {
      c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x - s * 0.18, y - s * 0.9, s * 0.45, 0, TAU); c.stroke();
    }
    c.save(); c.translate(x, y + dy); c.rotate(-0.25);
    c.fillStyle = "#fff4e0"; c.strokeStyle = "#5a3a40"; c.lineWidth = Math.max(2, s * 0.08);
    rr(c, -s * 0.32, -s * 0.2, s * 0.64, s * 0.62, s * 0.22); c.fill(); c.stroke();
    rr(c, -s * 0.3, -s * 0.95, s * 0.22, s * 0.9, s * 0.11); c.fill(); c.stroke();
    c.restore();
  }

  /* ---------- الافتتاحية: التل والمدينة النائمة ---------- */
  function getCity() {
    if (cityCache) return cityCache;
    var W = V.W, list = [];
    var n = 15;
    for (var i = 0; i < n; i++) {
      var f = i / (n - 1);
      var x = W * (0.1 + f * 0.8) + (hash(i + 3) - 0.5) * W * 0.04;
      var row = i % 2;
      list.push({
        x: x, y: V.hy + V.H * (0.09 + row * 0.045 + hash(i + 7) * 0.02),
        w: W * (0.06 + hash(i + 11) * 0.04), h: W * (0.045 + hash(i + 13) * 0.04),
        order: hash(i + 17)
      });
    }
    // ترتيب الإضاءة من الأقرب إلى المنادي ثم إلى الأبعد
    var sorted = list.slice().sort(function (a, b) { return Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2); });
    for (i = 0; i < sorted.length; i++) sorted[i].rank = i;
    list.sort(function (a, b) { return a.y - b.y; });
    cityCache = list;
    return list;
  }

  function drawIntro(c, G) {
    var I = G.intro, W = V.W, H = V.H, T = LR.THEMES.dawn, i;
    var bg = getBg("dawn");
    c.drawImage(bg.cv, -W * 0.2, 0, bg.w, bg.h);
    var gg = c.createLinearGradient(0, V.hy, 0, H);
    gg.addColorStop(0, "#c9946a"); gg.addColorStop(1, "#8a5f4a");
    c.fillStyle = gg; c.fillRect(0, V.hy, W, H - V.hy);
    // المدينة
    var city = getCity(), lit = I.lit;
    for (i = 0; i < city.length; i++) {
      var hs = city[i];
      var on = hs.rank < lit;
      var fade = Math.max(0, Math.min(1, lit - hs.rank));
      if (on) {
        var gl = c.createRadialGradient(hs.x, hs.y - hs.h * 0.4, 0, hs.x, hs.y - hs.h * 0.4, hs.w * 1.4);
        gl.addColorStop(0, "rgba(255,216,107," + (0.45 * fade) + ")"); gl.addColorStop(1, "rgba(255,216,107,0)");
        c.fillStyle = gl; c.fillRect(hs.x - hs.w * 1.5, hs.y - hs.h * 2, hs.w * 3, hs.h * 3);
      }
      c.fillStyle = "#e3c29a"; rr(c, hs.x - hs.w / 2, hs.y - hs.h, hs.w, hs.h, hs.w * 0.12); c.fill();
      c.fillStyle = "#c9a27a"; c.fillRect(hs.x + hs.w * 0.2, hs.y - hs.h, hs.w * 0.3, hs.h);
      c.fillStyle = on ? mix("#4a3a4a", "#ffd86b", fade) : "#4a3a4a";
      rr(c, hs.x - hs.w * 0.25, hs.y - hs.h * 0.65, hs.w * 0.22, hs.h * 0.35, hs.w * 0.08); c.fill();
    }
    // نخيل حول المدينة
    for (i = 0; i < 6; i++) {
      drawDecor(c, "palm", { x: W * (0.05 + i * 0.18), y: V.hy + H * (0.13 + (i % 2) * 0.03), u: W * 0.018 }, hash(i + 50));
    }
    // سحابة الغبار تبتعد مع الإبل
    if (I.leaveT > 0) {
      var lx = W * 0.78 + I.leaveT * W * 0.05, ly = V.hy + H * 0.05;
      drawDust(c, G, { x: lx, y: ly, u: W * 0.012 * Math.max(0.3, 1 - I.leaveT * 0.12) }, 1);
    }
    // التل
    c.fillStyle = "#a8714a"; ell(c, W * 0.5, H * 1.05, W * 0.85, H * 0.3);
    c.fillStyle = "#bf8659"; ell(c, W * 0.45, H * 1.07, W * 0.7, H * 0.27);
    c.fillStyle = "#3E7C59";
    for (i = 0; i < 7; i++) ell(c, W * (0.12 + i * 0.13), H * (0.82 + hash(i) * 0.08), W * 0.03, W * 0.012, 0);
    // الشخصية على التل (من الخلف، وجهها نحو المدينة)
    var u = V.pxm * 1.5;
    var jy = I.jump > 0 ? Math.sin(Math.min(1, I.jump) * Math.PI) * u * 0.9 : 0;
    var sq = I.jump > 0 && I.jump < 0.15 ? 0.85 : 1;
    drawRunner(c, W * 0.5, H * 0.79 - jy, u, {
      pose: I.calling > 0 ? "call" : (I.jump > 0 ? "jump" : "stand"), facing: "back",
      t: G.time, sx: 2 - sq, sy: sq
    });
    // موجات النداء "يا صباحاه"
    for (i = 0; i < I.waves.length; i++) {
      var wv = I.waves[i], pp = Math.min(1, wv.t / 1.4);
      var e = 1 - Math.pow(1 - pp, 2);
      var sx = W * 0.5, sy = H * 0.66, tx = W * 0.5, ty = V.hy + H * 0.1;
      var wx = sx + (tx - sx) * e, wy = sy + (ty - sy) * e;
      var scl = 1 - e * 0.55;
      c.save();
      c.globalAlpha = 1 - pp * 0.6;
      c.strokeStyle = "rgba(255,244,200,0.8)"; c.lineWidth = 3 * scl;
      for (var r = 0; r < 3; r++) {
        c.beginPath(); c.arc(wx, wy + 10 * scl, (40 + r * 22 + pp * 40) * scl, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      }
      c.font = Math.round(46 * scl) + "px " + LR.FONT_CAL;
      c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl";
      glowText(c, "يا صباحاه", wx, wy, 46 * scl);
      c.fillStyle = "#fffbe8";
      c.fillText("يا صباحاه", wx, wy);
      c.restore();
    }
    // اليد المرشدة: انقر
    if (I.taps < 3 && I.waitHand > 0.6) drawHand(c, W * 0.5 + 60, H * 0.6, 40, G.time, false);
    // عدّاد النقرات (ثلاث دوائر)
    for (i = 0; i < 3; i++) {
      c.fillStyle = i < I.taps ? "#ffd86b" : "rgba(255,255,255,0.35)";
      circle(c, W / 2 + (i - 1) * 26, H - 40 - (V.safeBottom || 0), 8);
    }
  }

  /* الأحمال الملقاة في الذروة: بُرد وأكياس سرج وقِرَب ماء (لا سلاح).
     بعد هبوطها تُنقر فيوضع على كل حمل أرام من ثلاث حجارة */
  function drawFlyers(c, G) {
    var pulse = 0.5 + 0.5 * Math.sin(G.time * 6);
    for (var i = 0; i < G.flyers.length; i++) {
      var f = G.flyers[i];
      if (f.landed && !f.marked) {
        c.fillStyle = "rgba(255,216,107," + (0.18 + 0.2 * pulse) + ")";
        ell(c, f.x, f.y + 8, 30 + pulse * 4, 10 + pulse * 2);
      }
      c.save(); c.translate(f.x, f.y); c.rotate(f.rot);
      if (f.kind === "cloak") {
        c.fillStyle = f.col; rr(c, -18, -11, 36, 22, 7); c.fill();
        c.fillStyle = "rgba(255,244,224,0.8)"; c.fillRect(-18, -3, 36, 4);
      } else if (f.kind === "bag") {
        // كيس سرج: مستطيل مدور بني وحزام فاتح
        c.fillStyle = "#8a5a3a"; rr(c, -17, -13, 34, 26, 9); c.fill();
        c.fillStyle = "#e0b070"; c.fillRect(-3, -13, 6, 26);
        c.fillStyle = f.col; rr(c, -17, -13, 34, 8, 4); c.fill();
      } else {
        // قربة ماء: بيضاوي بعنق صغير
        c.fillStyle = "#a8703f"; ell(c, 0, 2, 17, 12);
        c.fillStyle = "#8a5a32"; rr(c, 12, -10, 8, 10, 3); c.fill();
        c.fillStyle = "rgba(255,244,224,0.35)"; ell(c, -6, -3, 7, 3);
      }
      c.restore();
      if (f.marked) {
        var k = Math.min(1, f.markT / 0.5);
        drawCairn(c, f.x, f.y - 8, 26, { stones: Math.min(3, 1 + Math.floor(f.markT / 0.17)), anim: [Math.min(1, f.markT / 0.15), Math.min(1, (f.markT - 0.17) / 0.15), Math.min(1, (f.markT - 0.34) / 0.15)], glow: k < 1 }, G.time);
      }
    }
    // عداد التعليم ويد ترشد إلى أول حمل لم يُعلَّم
    var landed = G.flyers.filter(function (q) { return q.landed; }).length;
    if (G.mode === "climax" && landed > 0) {
      var cy = 130 + (V.safeTop || 0);
      c.save(); c.translate(V.W / 2 - 46, cy);
      drawCairn(c, 0, 10, 22, { stones: 3, anim: [1, 1, 1] }, G.time);
      c.restore();
      hudText(c, arNum(G.marked) + "/" + arNum(G.flyers.length), V.W / 2 - 20, cy, 26, "left");
      for (i = 0; i < G.flyers.length; i++) {
        var q = G.flyers[i];
        if (q.landed && !q.marked) { drawHand(c, q.x + 18, q.y + 30, 30, G.time, false); break; }
      }
    }
  }

  /* الإطار الكامل */
  function frame(c, G) {
    var W = V.W, H = V.H;
    c.save();
    if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    if (G.mode === "intro") drawIntro(c, G);
    else {
      drawWorld(c, G);
      if (G.flyers.length) drawFlyers(c, G);
    }
    drawParticles(c, G);
    c.restore();
    drawSpeedLines(c, G);
    drawSkyTexts(c, G);
    drawPops(c, G);
    if (G.mode === "run" || G.mode === "fail" || G.mode === "end" || G.mode === "climax") drawHUD(c, G);
    if (G.failText > 0) {
      c.save();
      c.globalAlpha = Math.min(1, G.failText * 2);
      c.font = Math.round(Math.min(W * 0.12, 54)) + "px " + LR.FONT_CAL;
      c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl";
      c.lineWidth = 8; c.lineJoin = "round"; c.strokeStyle = "rgba(60,30,40,0.6)";
      c.strokeText("كادوا يفلتون!", W / 2, H * 0.3);
      c.fillStyle = "#fff4e0"; c.fillText("كادوا يفلتون!", W / 2, H * 0.3);
      c.restore();
    }
    if (G.fade > 0) {
      c.fillStyle = "rgba(255,244,224," + G.fade + ")";
      c.fillRect(0, 0, W, H);
    }
  }

  return {
    frame: frame,
    resize: resize, proj: proj, rr: rr, arNum: arNum,
    drawWorld: drawWorld, drawRunner: drawRunner, drawCamel: drawCamel,
    drawParticles: drawParticles, drawSpeedLines: drawSpeedLines, drawSkyTexts: drawSkyTexts,
    drawPops: drawPops, drawHUD: drawHUD, drawIntro: drawIntro, drawHand: drawHand,
    drawDateIcon: drawDateIcon, drawShieldIcon: drawShieldIcon, star4: star4, mix: mix
  };
})();
