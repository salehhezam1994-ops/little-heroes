/* الحفظ المحلي: النجوم، والتمر، والشخصية، والدفتر، والإعدادات.
   كل شيء في مفتاح واحد في localStorage، ولا يُرسل أي شيء إلى أي مكان. */
var LR = window.LR || (window.LR = {});

LR.store = (function () {
  var KEY = "little-runner-v1";
  var DEFAULTS = {
    char: { gender: "boy", color: 0, hat: "taqiya" },
    stars: {},        // { "1": [true,false,true], ... }
    dates: 0,         // مجموع التمر المحفوظ
    cards: [],        // أرقام بطاقات القصة المفتوحة في دفتر الآرام
    badges: [],       // شارات الإنجاز
    muted: false,
    vibrate: true
  };
  var data = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    data = clone(DEFAULTS);
    if (raw && typeof raw === "object") {
      for (var k in DEFAULTS) {
        if (raw[k] !== undefined && raw[k] !== null) data[k] = raw[k];
      }
      if (typeof data.char !== "object") data.char = clone(DEFAULTS.char);
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* وضع خاص أو مساحة ممتلئة */ }
  }

  load();

  return {
    get: function () { return data; },
    save: save,
    starsOf: function (id) {
      var s = data.stars[String(id)];
      return Array.isArray(s) ? s : [false, false, false];
    },
    starCount: function (id) {
      return this.starsOf(id).filter(Boolean).length;
    },
    /* نحتفظ بأفضل ما حققه الطفل في كل نجمة على حدة */
    mergeStars: function (id, arr) {
      var old = this.starsOf(id);
      var merged = [old[0] || arr[0], old[1] || arr[1], old[2] || arr[2]];
      data.stars[String(id)] = merged;
      save();
      return merged;
    },
    isUnlocked: function (id) {
      if (id <= 1) return true;
      return this.starCount(id - 1) > 0;
    },
    addDates: function (n) { data.dates += n; save(); },
    unlockCard: function (id) {
      if (data.cards.indexOf(id) < 0) { data.cards.push(id); save(); return true; }
      return false;
    },
    hasCard: function (id) { return data.cards.indexOf(id) >= 0; },
    addBadge: function (b) {
      if (data.badges.indexOf(b) < 0) { data.badges.push(b); save(); return true; }
      return false;
    },
    hasBadge: function (b) { return data.badges.indexOf(b) >= 0; },
    set: function (k, v) { data[k] = v; save(); }
  };
})();
