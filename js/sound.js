/* مؤثرات صوتية قصيرة تُولَّد بـ WebAudio. لا موسيقى ولا ملفات صوتية. */
var Sound = (function () {
  var ctx = null;

  function getCtx() {
    if (Store.isMuted()) return null;
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }

  /* نغمة واحدة ناعمة: تردد، وبداية (ثوانٍ من الآن)، ومدة، وارتفاع، ونوع الموجة */
  function tone(c, freq, start, dur, vol, type) {
    var t0 = c.currentTime + start;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function play(fn) {
    var c = getCtx();
    if (!c) return;
    try { fn(c); } catch (e) { /* تجاهل */ }
  }

  return {
    click: function () {
      play(function (c) { tone(c, 660, 0, 0.08, 0.08, "sine"); });
    },
    success: function () {
      play(function (c) {
        tone(c, 523.25, 0.00, 0.18, 0.14, "triangle"); // دو
        tone(c, 659.25, 0.10, 0.18, 0.14, "triangle"); // مي
        tone(c, 783.99, 0.20, 0.30, 0.14, "triangle"); // صول
      });
    },
    star: function () {
      play(function (c) {
        tone(c, 1046.5, 0.00, 0.12, 0.08, "sine");
        tone(c, 1318.5, 0.07, 0.20, 0.08, "sine");
      });
    },
    /* نغمة لطيفة جدًا للمحاولة الخاطئة، ليست صوت عقاب */
    oops: function () {
      play(function (c) {
        tone(c, 392, 0.00, 0.14, 0.07, "sine");
        tone(c, 349.23, 0.12, 0.20, 0.07, "sine");
      });
    },
    /* لإيقاظ الصوت عند أول لمسة (متطلب في متصفحات الجوال) */
    unlock: function () { getCtx(); }
  };
})();
