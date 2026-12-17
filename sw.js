/* Gia Phả Dòng Họ — Service Worker: chạy offline + tự cập nhật theo website */
const VERSION = "1.1.0";   // tăng số này mỗi lần phát hành để làm mới toàn bộ bộ nhớ đệm
const CACHE = "giapha-" + VERSION;

const CORE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];
const OPTIONAL = [
  "./Background.png",
  "./Khung.png",
  "./rong.png",
  "./Vien2.png",
  "./Th%E1%BA%BB.png",
  "./The%CC%89.png",
  "./The.png"
];
const NAV_TIMEOUT_MS = 4000;

/* khóa bộ nhớ đệm: bỏ phần ?query (ứng dụng nạp ảnh dạng ./Vien2.png?t=...) */
function keyFor(input) {
  const u = new URL(typeof input === "string" ? input : input.url, self.location.href);
  return new Request(u.origin + u.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const add = async (u) => {
      try {
        const res = await fetch(new Request(u, { cache: "reload" }));
        if (res && res.ok) await cache.put(keyFor(u), res);
      } catch (e) { /* thiếu file tùy chọn hoặc đang offline: bỏ qua */ }
    };
    await Promise.all(CORE.map(add));
    await Promise.all(OPTIONAL.map(add));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("giapha-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

/* Trang chính: ưu tiên mạng (luôn lấy bản mới nhất của website), mất mạng thì dùng bản đã lưu */
async function networkFirstPage() {
  const cache = await caches.open(CACHE);
  const key = keyFor("./index.html");
  try {
    const res = await Promise.race([
      fetch(new Request("./index.html", { cache: "no-cache" })),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NAV_TIMEOUT_MS))
    ]);
    if (res && res.ok) { await cache.put(key, res.clone()); return res; }
    throw new Error("bad status");
  } catch (e) {
    const cached = (await cache.match(key)) || (await caches.match(key));
    return cached || new Response("Ứng dụng đang offline và chưa có bản lưu sẵn. Hãy mở lại khi có mạng.", {
      status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

/* Ảnh và tài nguyên: dùng bản lưu ngay, đồng thời cập nhật ngầm */
async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE);
  const key = keyFor(event.request);
  const cached = await cache.match(key);
  const network = fetch(event.request).then((res) => {
    if (res && res.ok) cache.put(key, res.clone());
    return res;
  }).catch(() => null);
  if (cached) { event.waitUntil(network); return cached; }
  const res = await network;
  return res || Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js") || url.pathname.includes("/.well-known/") || url.pathname.endsWith("/giapha-data.json")) return;   // dữ liệu gia phả luôn lấy từ mạng
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/")) {
    event.respondWith(networkFirstPage());
    return;
  }
  event.respondWith(staleWhileRevalidate(event));
});

async function sha1(buf) {
  const h = await crypto.subtle.digest("SHA-1", buf);
  return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, "0")).join("");
}

/* Kiểm tra website có file mới không (nút "Cập nhật" trong ứng dụng) */
async function checkUpdate() {
  const cache = await caches.open(CACHE);
  const updated = [];
  let reached = false;
  for (const u of CORE.concat(OPTIONAL)) {
    if (u === "./") continue;
    try {
      const res = await fetch(new Request(u, { cache: "no-store" }));
      reached = true;
      if (!res.ok) continue;
      const key = keyFor(u);
      const newBuf = await res.clone().arrayBuffer();
      const old = await cache.match(key);
      let same = false;
      if (old) {
        const oldBuf = await old.arrayBuffer();
        same = oldBuf.byteLength === newBuf.byteLength && (await sha1(oldBuf)) === (await sha1(newBuf));
      }
      if (!same) { await cache.put(key, res); updated.push(u.replace("./", "")); }
    } catch (e) { /* offline hoặc thiếu file tùy chọn */ }
  }
  return { version: VERSION, updated, offline: !reached };
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  const port = event.ports && event.ports[0];
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  else if (data.type === "GET_VERSION" && port) port.postMessage({ version: VERSION });
  else if (data.type === "CHECK_UPDATE" && port) event.waitUntil(checkUpdate().then(r => port.postMessage(r)));
});
