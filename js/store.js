/* حفظ التقدم في localStorage على هذا الجهاز فقط. كل الوصول داخل try/catch
   لأن بعض المتصفحات (أو التصفح الخاص) تمنع التخزين. */
var Store = (function () {
  var KEY = "little-heroes-v1";
  var mem = null; // نسخة في الذاكرة إن فشل التخزين

  function empty() {
    return { muted: false, best: {} }; // best[storyId][game] = أفضل عدد نجوم
  }

  function load() {
    if (mem) return mem;
    var data = null;
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) data = JSON.parse(raw);
    } catch (e) { data = null; }
    if (!data || typeof data !== "object") data = empty();
    if (!data.best || typeof data.best !== "object") data.best = {};
    data.muted = !!data.muted;
    mem = data;
    return mem;
  }

  var GAMES = ["adventure", "order", "who"];

  /* رقم صحيح موجب، وإلا 0 */
  function num(v) {
    return (typeof v === "number" && isFinite(v) && v > 0) ? Math.floor(v) : 0;
  }

  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(load())); } catch (e) { /* تجاهل */ }
  }

  return {
    isMuted: function () { return load().muted; },
    setMuted: function (v) { load().muted = !!v; save(); },
    getBest: function (storyId, game) {
      var b = load().best[storyId];
      return (b && typeof b === "object") ? num(b[game]) : 0;
    },
    /* يحفظ النتيجة إن كانت أفضل من السابقة، ويعيد true إن كانت جديدة أفضل */
    setBest: function (storyId, game, stars) {
      var d = load();
      if (!d.best[storyId] || typeof d.best[storyId] !== "object") d.best[storyId] = {};
      var old = num(d.best[storyId][game]);
      if (stars > old) { d.best[storyId][game] = stars; save(); return true; }
      return false;
    },
    /* مجموع النجوم للقصص الموجودة فقط، وللأرقام الصحيحة فقط
       (يتجاهل القصص المحذوفة أو التجريبية والقيم الفاسدة) */
    total: function () {
      var d = load(), sum = 0, has = Object.prototype.hasOwnProperty;
      var list = (typeof getStories === "function") ? getStories() : [];
      var known = {};
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].id) known[list[i].id] = true;
      for (var id in d.best) {
        if (!has.call(d.best, id) || !has.call(known, id)) continue;
        var b = d.best[id];
        if (!b || typeof b !== "object") continue;
        for (var j = 0; j < GAMES.length; j++) sum += num(b[GAMES[j]]);
      }
      return sum;
    },
    reset: function () {
      var muted = load().muted;
      mem = empty(); mem.muted = muted; save();
    }
  };
})();
