/* عامل الخدمة: يخزّن ملفات اللعبة لتعمل بلا إنترنت (الذاكرة أولًا).
   يبحث في كاشه الخاص فقط، فلا تختلط ملفاته بكاش "أبطال صغار" ولا بأي مشروع آخر على النطاق نفسه.
   عند تعديل أي ملف: غيّر اسم الكاش (little-runner-v3 ...) حتى تصل النسخة الجديدة. */
var CACHE = "little-runner-v2";

var FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/store.js",
  "js/levels.js",
  "js/audio.js",
  "js/input.js",
  "js/render.js",
  "js/engine.js",
  "js/ui.js",
  "js/main.js",
  "assets/icon.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // كل الملفات موجودة؛ فإن فشل أحدها يفشل التثبيت بدل أن يُثبَّت التطبيق ناقصًا
      return cache.addAll(FILES.map(function (u) { return new Request(u, { cache: "reload" }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf("little-runner-") === 0 && k !== CACHE) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;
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
