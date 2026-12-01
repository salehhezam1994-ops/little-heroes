/* أدوات مشتركة للواجهة: إنشاء العناصر، والأيقونات، والهدهد، والقراءة الصوتية. */

/* el("div", {class: "x", onclick: fn, "aria-label": "..."}, [child, "نص"]) */
function el(tag, attrs, children) {
  var node = document.createElement(tag);
  if (attrs) {
    for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
  }
  appendKids(node, children);
  return node;
}

function appendKids(node, children) {
  if (children === null || children === undefined) return;
  if (!Array.isArray(children)) children = [children];
  for (var i = 0; i < children.length; i++) {
    var c = children[i];
    if (c === null || c === undefined || c === false) continue;
    if (typeof c === "string" || typeof c === "number") node.appendChild(document.createTextNode(String(c)));
    else node.appendChild(c);
  }
}

function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/* ---------- الأيقونات ----------
   ١) assets/icons.js (من المصمم) يُدرج الرسوم في الصفحة مباشرة، فتعمل حتى على file://.
   ٢) إن لم يوجد، وعلى http/https: نقرأ assets/icons.svg ونضعه داخل الصفحة.
   ثم نستخدم <use href="#i-NAME">. وإن فشل الاثنان (أو غابت أيقونة) نعرض إيموجي بديلًا. */
var ICON_EMOJI = {
  palm: "🌴", mosque: "🕌", book: "📖", horse: "🐎", doll: "🧸", lantern: "🏮",
  star: "⭐", crescent: "🌙", house: "🏠", group: "👥", camel: "🐪", sun: "☀️",
  heart: "💚", question: "❓", tent: "⛺", scroll: "📜", hoopoe: "🐦",
  home: "🏠", soundOn: "🔊", soundOff: "🔇", speak: "🗣️", back: "↩️"
};

var Icons = { ready: false };

Icons.load = function () {
  if (document.getElementById("i-palm")) { Icons.ready = true; return Promise.resolve(true); }
  var proto = window.location.protocol;
  if ((proto !== "http:" && proto !== "https:") || !window.fetch) return Promise.resolve(false);
  return window.fetch("assets/icons.svg").then(function (r) {
    if (!r.ok) throw new Error("no sprite");
    return r.text();
  }).then(function (txt) {
    if (txt.indexOf("<svg") === -1) return false;
    var holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    holder.innerHTML = txt;
    document.body.insertBefore(holder, document.body.firstChild);
    Icons.ready = true;
    return true;
  }).catch(function () { return false; });
};

/* لون كل أيقونة (كلاسات المصمم في theme.css). أيقونات الشريط العلوي غير مذكورة فتبقى بلون النص. */
var ICON_TONE = {
  palm: "ic-palm",
  star: "ic-gold", lantern: "ic-gold", sun: "ic-gold",
  heart: "ic-rose",
  mosque: "ic-turquoise", book: "ic-turquoise",
  crescent: "ic-night",
  camel: "ic-hoopoe", horse: "ic-hoopoe"
};

/* يعيد عنصر أيقونة. size اختياري: "sm" | "md" | "lg" | "xl" */
function icon(name, size) {
  var cls = "icon" + (size ? " icon-" + size : "") + (ICON_TONE[name] ? " " + ICON_TONE[name] : "");
  if (Icons.ready && document.getElementById("i-" + name)) {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#i-" + name);
    use.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#i-" + name);
    svg.appendChild(use);
    return svg;
  }
  return el("span", { class: cls + " icon-emoji", "aria-hidden": "true", text: ICON_EMOJI[name] || "⭐" });
}

/* الهدهد الراوي: mood = "normal" | "happy". صورة SVG تعمل حتى على file://،
   وإن لم يوجد الملف يظهر إيموجي طائر. */
function hoopoe(mood, extraClass) {
  var src = mood === "happy" ? "assets/hoopoe-happy.svg" : "assets/hoopoe.svg";
  var wrap = el("div", { class: "hoopoe " + (mood === "happy" ? "hoopoe-happy " : "") + (extraClass || "") });
  var img = el("img", { src: src, alt: "", width: "120", height: "120", draggable: "false" });
  img.addEventListener("error", function () {
    if (mood === "happy" && img.getAttribute("src") !== "assets/hoopoe.svg") {
      img.setAttribute("src", "assets/hoopoe.svg");
      return;
    }
    wrap.replaceChild(el("span", { class: "hoopoe-emoji", "aria-hidden": "true", text: "🐦" }), img);
  });
  wrap.appendChild(img);
  return wrap;
}

/* فقاعة كلام الهدهد. still = true: بلا حركة ظهور */
function hoopoeSays(text, mood, still) {
  return el("div", { class: "narrator" + (still ? "" : " fade-in") }, [
    hoopoe(mood),
    el("div", { class: "bubble card" }, [el("p", { text: text })])
  ]);
}

/* اسم البطل داخل الإطار الزخرفي */
function heroFrame(name, small) {
  return el("div", { class: "hero-frame" + (small ? " hero-frame-sm" : "") }, [
    el("span", { class: "hero-name", text: name })
  ]);
}

/* صف نجوم: earned من max */
function starsRow(earned, max, animate) {
  var row = el("div", { class: "stars-row", role: "img", "aria-label": t("starsOf", { n: earned, total: max }) + " ⭐" });
  for (var i = 0; i < max; i++) {
    var s = el("span", { class: "star-slot" + (i < earned ? " on" : "") + (animate && i < earned ? " pop" : "") }, [icon("star", "sm")]);
    if (animate && i < earned) s.style.animationDelay = (i * 0.15) + "s";
    row.appendChild(s);
  }
  return row;
}

/* نجمة تطير عند الإجابة الصحيحة */
function burstStar() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var s = el("div", { class: "star-burst", "aria-hidden": "true" }, [icon("star", "xl")]);
  document.body.appendChild(s);
  setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1300);
}

function button(label, onClick, cls, iconName) {
  return el("button", {
    type: "button",
    class: "btn " + (cls || ""),
    onclick: function (e) { Sound.click(); onClick(e); }
  }, [iconName ? icon(iconName, "sm") : null, el("span", { text: label })]);
}

/* ---------- القراءة الصوتية (اقرأ لي) ----------
   تظهر فقط إن وُجد صوت عربي في الجهاز. */
var Speech = (function () {
  var voice = null;
  var listeners = [];
  var synth = window.speechSynthesis || null;

  function findVoice() {
    if (!synth || !synth.getVoices) return;
    var lang = t("speechLang");
    var vs = synth.getVoices() || [];
    voice = null;
    for (var i = 0; i < vs.length; i++) {
      if ((vs[i].lang || "").toLowerCase().indexOf(lang) === 0) { voice = vs[i]; break; }
    }
    for (var j = 0; j < listeners.length; j++) listeners[j]();
  }

  if (synth) {
    findVoice();
    if (synth.addEventListener) synth.addEventListener("voiceschanged", findVoice);
    else synth.onvoiceschanged = findVoice;
  }

  /* نص النطق فقط (المعروض لا يتغير): ﷺ تُنطق كاملة، وعلامتا « » تُحذفان */
  function forSpeech(text) {
    return String(text || "")
      .replace(/\s*ﷺ/g, " صلى الله عليه وسلم")
      .replace(/[«»]/g, "");
  }

  return {
    available: function () { return !!(synth && voice); },
    forSpeech: forSpeech,
    speak: function (text, onEnd) {
      if (!synth || !voice) return;
      synth.cancel();
      var u = new SpeechSynthesisUtterance(forSpeech(text));
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.9;
      if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
      synth.speak(u);
    },
    stop: function () { if (synth) synth.cancel(); },
    speaking: function () { return !!(synth && synth.speaking); },
    onChange: function (fn) { listeners.push(fn); }
  };
})();

/* زر "اقرأ لي": getText دالة تعيد النص المراد قراءته */
function readButton(getText) {
  var label = el("span", { text: t("readToMe") });
  var b = el("button", { type: "button", class: "btn btn-read chip" }, [icon("speak", "sm"), label]);
  function reset() { label.textContent = t("readToMe"); b.classList.remove("is-reading"); }
  b.addEventListener("click", function () {
    if (b.classList.contains("is-reading")) { Speech.stop(); reset(); return; }
    b.classList.add("is-reading");
    label.textContent = t("stopReading");
    Speech.speak(getText(), reset);
  });
  b.hidden = !Speech.available();
  return b;
}

/* عند تحميل الأصوات متأخرًا نُظهر أو نُخفي كل أزرار "اقرأ لي" الموجودة */
Speech.onChange(function () {
  var list = document.querySelectorAll(".btn-read");
  for (var i = 0; i < list.length; i++) list[i].hidden = !Speech.available();
});
