/* عامل الخدمة: يخزّن ملفات اللعبة لتعمل بلا إنترنت.
   مهم: عند تعديل أي ملف أو إضافة قصة، زِد رقم الإصدار VERSION بواحد
   حتى تصل النسخة الجديدة إلى أجهزة الأطفال. */
var VERSION = "v3";
var CACHE = "little-heroes-" + VERSION;

var FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "css/theme.css",
  "js/i18n.js",
  "js/store.js",
  "js/sound.js",
  "js/ui.js",
  "js/games.js",
  "js/app.js",
  "data/stories.ar.js",
  "data/sample.ar.js",
  "assets/icons.js",
  "assets/icons.svg",
  "assets/pattern.svg",
  "assets/hoopoe.svg",
  "assets/hoopoe-happy.svg",
  "assets/frame.svg",
  "assets/app-icon.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // نخزّن كل ملف وحده، فإن غاب ملف (مثل قصص لم تُكتب بعد) لا يفشل الباقي
      return Promise.all(FILES.map(function (url) {
        return cache.add(new Request(url, { cache: "reload" })).catch(function () { /* تجاهل */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf("little-heroes-") === 0 && k !== CACHE) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* الذاكرة أولًا، ثم الشبكة. نبحث في كاشنا الخاص فقط،
   ونترك كل ما تحت runner/ (لعبة العدّاء الصغير) لعامل خدمتها وللشبكة. */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var runnerPath = new URL("runner/", self.registration.scope).pathname;
  if (url.pathname.indexOf(runnerPath) === 0) return;

  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
          return res;
        }).catch(function () {
          if (req.mode === "navigate") return cache.match("index.html");
          return new Response("", { status: 504 });
        });
      });
    })
  );
});
