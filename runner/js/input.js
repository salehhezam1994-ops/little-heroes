/* التحكم: سحب في أي مكان (عتبة 30 بكسل)، ونقرة = قفز، ونقرتان = ركضة الأكوع،
   ولوحة المفاتيح: الأسهم وWASD وSpace وShift وEsc/P.
   يمين ويسار المسارات فيزيائيان (لا ينقلبان مع اتجاه العربية). */
var LR = window.LR || (window.LR = {});

LR.input = (function () {
  var THRESH = 30, TAP_MS = 320, DOUBLE_MS = 330;
  var handler = {};          // { left, right, up, down, tap, dash, pause }
  var start = null;          // { id, x, y, t, fired }
  var lastTap = 0;

  function emit(name, x, y) {
    if (typeof handler[name] === "function") handler[name](x, y);
  }

  function onDown(e) {
    if (start && e.pointerId !== start.id) return;   // نتجاهل الإصبع الثاني
    start = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), fired: false };
    if (e.target.setPointerCapture) { try { e.target.setPointerCapture(e.pointerId); } catch (er) {} }
    e.preventDefault();
  }

  function onMove(e) {
    if (!start || e.pointerId !== start.id || start.fired) return;
    var dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.abs(dx) < THRESH && Math.abs(dy) < THRESH) return;
    start.fired = true;
    if (Math.abs(dx) > Math.abs(dy)) emit(dx > 0 ? "right" : "left");
    else emit(dy > 0 ? "down" : "up");
    e.preventDefault();
  }

  function onUp(e) {
    if (!start || e.pointerId !== start.id) return;
    var s = start; start = null;
    if (s.fired) return;
    var dx = e.clientX - s.x, dy = e.clientY - s.y;
    // سحب سريع لم يتجاوز العتبة أثناء الحركة (أحيانًا يأتي كله في حدث الرفع)
    if (Math.abs(dx) >= THRESH || Math.abs(dy) >= THRESH) {
      if (Math.abs(dx) > Math.abs(dy)) emit(dx > 0 ? "right" : "left");
      else emit(dy > 0 ? "down" : "up");
      return;
    }
    var t = performance.now();
    if (t - s.t > TAP_MS * 2) return;     // ضغط طويل بلا حركة: لا شيء
    // إحداثيات النقرة نسبةً إلى اللوحة (تُستعمل في الذروة لتعليم الأحمال)
    var r = e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget.getBoundingClientRect() : { left: 0, top: 0 };
    emit("tap", e.clientX - r.left, e.clientY - r.top);
    if (t - lastTap < DOUBLE_MS) { emit("dash"); lastTap = 0; }
    else lastTap = t;
  }

  function onCancel(e) {
    if (start && e.pointerId === start.id) start = null;
  }

  var KEYS = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", Space: "tap",
    ArrowDown: "down", KeyS: "down",
    ShiftLeft: "dash", ShiftRight: "dash",
    Escape: "pause", KeyP: "pause"
  };

  function onKey(e) {
    var a = KEYS[e.code];
    if (!a) return;
    // لا نسرق مفاتيح الأزرار حين يكون التركيز على زر في الواجهة
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if ((a === "tap") && tag === "BUTTON") return;
    if (e.repeat) return;
    e.preventDefault();
    emit(a);
  }

  function attach(el) {
    el.addEventListener("pointerdown", onDown, { passive: false });
    el.addEventListener("pointermove", onMove, { passive: false });
    el.addEventListener("pointerup", onUp, { passive: false });
    el.addEventListener("pointercancel", onCancel);
    el.addEventListener("lostpointercapture", onCancel);
    window.addEventListener("keydown", onKey);
    // منع التمرير والتكبير والقائمة
    document.addEventListener("touchmove", function (e) {
      // نسمح بالتمرير داخل دفتر الآرام فقط
      if (e.target && e.target.closest && e.target.closest(".scrollable")) return;
      e.preventDefault();
    }, { passive: false });
    document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
    document.addEventListener("dblclick", function (e) { e.preventDefault(); });
    document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  return {
    attach: attach,
    setHandler: function (h) { handler = h || {}; }
  };
})();
