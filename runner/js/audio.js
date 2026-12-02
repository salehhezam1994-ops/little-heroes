/* المؤثرات الصوتية: كلها مركّبة بـ WebAudio في الجهاز. لا موسيقى ولا ملفات صوت.
   وقع أقدام، وتك التمر، ورُغاء الجمل، وطق الحجارة، والريح، والنداء بصدى. */
var LR = window.LR || (window.LR = {});

LR.audio = (function () {
  var ctx = null, master = null, sfx = null, noiseBuf = null;
  var windSrc = null, windGain = null, windFilter = null;
  var muted = false, lastWind = -1;

  function init() {
    // Safari قد يضع السياق في "interrupted" بعد مكالمة: نستأنف في كل حالة غير "running"
    if (ctx) { if (ctx.state !== "running") { try { ctx.resume(); } catch (e) {} } return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    comp.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(comp);
    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);

    var len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // الريح: ضجيج مستمر عبر مرشح، يتغير حجمه مع السرعة
    windSrc = ctx.createBufferSource(); windSrc.buffer = noiseBuf; windSrc.loop = true;
    windFilter = ctx.createBiquadFilter(); windFilter.type = "bandpass";
    windFilter.frequency.value = 500; windFilter.Q.value = 0.7;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
    windSrc.start();
  }

  function ok() { return ctx && !muted && ctx.state === "running"; }
  function now() { return ctx.currentTime; }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  function noise(t, dur, type, freq, q, peak, dest) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    var g = ctx.createGain();
    env(g, t, 0.005, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || sfx);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    return f;
  }

  function tone(t, type, f0, f1, dur, peak, dest) {
    var o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ctx.createGain();
    env(g, t, 0.006, peak, dur);
    o.connect(g); g.connect(dest || sfx);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  /* صوت شبيه بالحنجرة: مصدر سن منشار عبر مرشحين (formants) */
  function voice(t, dur, pitch0, pitch1, f1, f2, peak, dest) {
    var o = ctx.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(pitch0, t);
    o.frequency.linearRampToValueAtTime(pitch1, t + dur);
    var vib = ctx.createOscillator(); vib.frequency.value = 6;
    var vg = ctx.createGain(); vg.gain.value = pitch0 * 0.02;
    vib.connect(vg); vg.connect(o.frequency);
    var a = ctx.createBiquadFilter(); a.type = "bandpass"; a.frequency.value = f1; a.Q.value = 5;
    var b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f2; b.Q.value = 6;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.04);
    g.gain.setValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(dest || sfx);
    o.start(t); o.stop(t + dur + 0.05); vib.start(t); vib.stop(t + dur + 0.05);
  }

  var api = {
    init: init,
    get muted() { return muted; },
    setMuted: function (m) {
      muted = !!m;
      lastWind = -1;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.03);
    },
    suspend: function () { if (ctx && ctx.state === "running") ctx.suspend(); },
    resume: function () { if (ctx && ctx.state !== "running") { try { ctx.resume(); } catch (e) {} } },

    wind: function (level) {
      if (!ctx || !windGain) return;
      var v = muted ? 0 : Math.max(0, Math.min(1, level)) * 0.16;
      if (Math.abs(v - lastWind) < 0.004) return;   // لا نُغرق المحرك بأوامر كل إطار
      lastWind = v;
      windGain.gain.setTargetAtTime(v, ctx.currentTime, 0.25);
      windFilter.frequency.setTargetAtTime(350 + level * 900, ctx.currentTime, 0.3);
    },

    step: function (hard) {
      if (!ok()) return;
      var t = now();
      noise(t, 0.07, "lowpass", hard ? 1400 : 700, 1, hard ? 0.22 : 0.16);
      tone(t, "sine", hard ? 140 : 110, 60, 0.06, 0.12);
    },

    /* "تك" التمر: نقرة ضجيج خشبية يرتفع تردد مرشّحها مع السلسلة، بلا نغمات (لا سلّم موسيقي) */
    tick: function (chain) {
      if (!ok()) return;
      var t = now();
      var f = 2000 + 3000 * Math.min(1, Math.max(0, chain - 1) / 12);
      noise(t, 0.035, "bandpass", f, 4, 0.35);
      noise(t, 0.015, "highpass", 4000, 1, 0.08);
    },

    whoosh: function () {
      if (!ok()) return;
      var t = now();
      var f = noise(t, 0.22, "bandpass", 900, 1.5, 0.18);
      f.frequency.setValueAtTime(700, t);
      f.frequency.exponentialRampToValueAtTime(2600, t + 0.2);
    },

    camel: function () {
      if (!ok()) return;
      var t = now();
      // رُغاء مضحك: صوت منخفض متقطع يتذبذب
      var o = ctx.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(95, t);
      o.frequency.linearRampToValueAtTime(150, t + 0.25);
      o.frequency.linearRampToValueAtTime(80, t + 0.6);
      var lfo = ctx.createOscillator(); lfo.frequency.value = 23;
      var lg = ctx.createGain(); lg.gain.value = 0.5;
      var am = ctx.createGain(); am.gain.value = 0.5;
      lfo.connect(lg); lg.connect(am.gain);
      var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; f.Q.value = 6;
      var g = ctx.createGain(); env(g, t, 0.03, 0.5, 0.6);
      o.connect(am); am.connect(f); f.connect(g); g.connect(sfx);
      o.start(t); o.stop(t + 0.7); lfo.start(t); lfo.stop(t + 0.7);
      // ثم "ياااه!" فرحة قصيرة
      voice(t + 0.62, 0.35, 420, 560, 850, 1500, 0.16);
    },

    stones: function () {
      if (!ok()) return;
      var t = now();
      for (var i = 0; i < 3; i++) {
        var tt = t + i * 0.17;
        noise(tt, 0.05, "bandpass", 2200 + i * 200, 3, 0.4);
        tone(tt, "sine", 1700 - i * 120, 1500 - i * 120, 0.06, 0.15);
      }
    },

    oof: function () {
      if (!ok()) return;
      var t = now();
      voice(t, 0.38, 340, 190, 600, 1000, 0.25);
      noise(t + 0.05, 0.5, "lowpass", 500, 1, 0.25);
    },

    dash: function () {
      if (!ok()) return;
      var t = now();
      var f = noise(t, 0.35, "bandpass", 800, 2, 0.25);
      f.frequency.setValueAtTime(600, t);
      f.frequency.exponentialRampToValueAtTime(3000, t + 0.3);
      var w = noise(t + 0.3, 0.9, "bandpass", 1500, 0.8, 0.45);
      w.frequency.setValueAtTime(1800, t + 0.3);
      w.frequency.exponentialRampToValueAtTime(400, t + 1.2);
    },

    pickup: function () {
      if (!ok()) return;
      var t = now();
      tone(t, "sine", 900, 1800, 0.25, 0.18);
      tone(t + 0.08, "triangle", 1350, 2400, 0.25, 0.12);
    },

    shieldBreak: function () {
      if (!ok()) return;
      var t = now();
      tone(t, "square", 400, 150, 0.2, 0.08);
      noise(t, 0.2, "bandpass", 1800, 2, 0.3);
    },

    star: function (i) {
      if (!ok()) return;
      var t = now();
      tone(t, "sine", 1000 + i * 260, 1000 + i * 260, 0.35, 0.22);
      tone(t, "triangle", 2000 + i * 520, 2000 + i * 520, 0.2, 0.06);
    },

    thud: function () {
      if (!ok()) return;
      var t = now();
      tone(t, "sine", 120, 40, 0.5, 0.6);
      noise(t, 0.6, "lowpass", 400, 1, 0.5);
    },

    pop: function () {
      if (!ok()) return;
      var t = now();
      noise(t, 0.4, "lowpass", 900, 1, 0.6);
      tone(t, "sine", 220, 60, 0.3, 0.4);
    },

    hooves: function (dur) {
      if (!ok()) return;
      var t = now();
      for (var i = 0; i < dur * 7; i++) {
        var tt = t + i * 0.14 + (i % 3 === 0 ? 0.03 : 0);
        var vol = 0.05 + 0.12 * (i / (dur * 7));
        noise(tt, 0.05, "lowpass", 600, 2, vol);
      }
    },

    cheer: function () {
      if (!ok()) return;
      var t = now();
      for (var i = 0; i < 6; i++) {
        var p = 380 + Math.random() * 220;
        voice(t + Math.random() * 0.4, 0.6 + Math.random() * 0.4, p, p * 1.25, 800 + Math.random() * 300, 1600 + Math.random() * 400, 0.05);
      }
      noise(t, 1.2, "bandpass", 1500, 0.6, 0.08);
    },

    /* النداء: هبّة ريح صاعدة مع صدى جبلي، بلا محاولة نطق (الكلمة تظهر بالخط في الموجة).
       يُستبدل لاحقًا بتسجيل صوت طفل حقيقي. */
    call: function (n) {
      if (!ok()) return;
      var t = now();
      var delay = ctx.createDelay(1); delay.delayTime.value = 0.34;
      var fb = ctx.createGain(); fb.gain.value = 0.42;
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400;
      var bus = ctx.createGain(); bus.gain.value = 1;
      bus.connect(sfx); bus.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(sfx);
      var f = noise(t, 0.9, "bandpass", 600, 2.5, 0.4, bus);
      f.frequency.setValueAtTime(400 + n * 80, t);
      f.frequency.exponentialRampToValueAtTime(1600 + n * 200, t + 0.45);
      f.frequency.exponentialRampToValueAtTime(700, t + 0.9);
      noise(t + 0.05, 0.6, "lowpass", 300, 1, 0.15, bus);
      setTimeout(function () { try { bus.disconnect(); fb.disconnect(); } catch (e) {} }, 4000);
    }
  };
  return api;
})();
