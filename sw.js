// Crux Drills offline support (written by publish_site.py). Version: 13341ea7ed81
const SHELL = "crux-shell-13341ea7ed81";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-39b0224cfc.json", "deck/c001-d1735d17bd.json", "deck/c002-dee9f7716e.json", "deck/c003-8f37b6d17c.json", "deck/c004-5ecd08b7da.json", "deck/c005-4724693a63.json", "deck/c006-14003c55df.json", "deck/c007-d72bb92405.json", "deck/c008-99f99ccfd6.json", "deck/c009-9e1718eda6.json", "deck/c010-bcb1793a4d.json", "deck/c011-253035ddb3.json", "deck/c012-cb14d1ad1e.json", "deck/c013-99bcaa604f.json", "deck/c014-b2bf52ce9d.json", "deck/c015-50e770337d.json", "deck/c016-e2b51d8d51.json", "deck/c017-a43732ff55.json", "deck/c018-35238ccdd3.json", "deck/c019-367b1e4d6f.json", "deck/c020-74fc8b1790.json", "deck/c021-2fcda0c9f0.json", "deck/c022-f354ee88b6.json", "deck/c023-236ab3898d.json", "deck/c024-eb37eed21e.json", "deck/c025-f635c04baf.json", "deck/c026-642a2c6929.json", "deck/c027-82c3ddf3e1.json", "deck/c028-736a3148c5.json", "deck/c029-132548d583.json", "deck/c030-f752de2b7e.json", "deck/c031-80e8238f52.json", "deck/c032-2c703e51ee.json", "deck/c033-f31b8d113e.json", "deck/c034-27fda68bb7.json", "deck/c035-638428d6af.json", "deck/c036-746fffb324.json", "deck/c037-47a569c8e2.json", "deck/c038-36da66d10f.json", "deck/c039-b80223e80c.json", "deck/p000-6b7c81493c.json", "deck/p001-60e6d90ae3.json", "deck/p002-ea775a26ff.json", "deck/p003-fdd940f976.json", "deck/p004-59f19b36d9.json", "deck/p005-6e649eac94.json", "deck/p006-583c9ffc4c.json", "deck/p007-b4512a4cd1.json", "deck/p008-ea1ca48593.json", "deck/p009-227cb36e22.json", "deck/p010-9b742c2ac9.json", "deck/p011-ab238a6817.json", "deck/p012-595002695d.json", "deck/p013-6e8c2af3b1.json", "deck/p014-bb48c6e92c.json", "deck/p015-50f31e9473.json", "deck/p016-09302d8529.json"];
const ENGINE_FILES = ["engine/stockfish-19-lite-single.js", "engine/stockfish-19-lite-single.wasm"];
const scope = () => new URL(self.registration.scope);
const abs = f => new URL(f, scope()).href;

async function fill(cacheName, files, fresh) {
  const cache = await caches.open(cacheName);
  for (const f of files) {
    const url = abs(f);
    if (!fresh && await cache.match(url)) continue;     // already on the device
    const res = await fetch(new Request(url, { cache: fresh ? "no-cache" : "default" }));
    if (!res.ok) throw new Error(url + " " + res.status);
    await cache.put(url, res);
  }
}
self.addEventListener("install", ev => {
  ev.waitUntil((async () => {
    await fill(SHELL, SHELL_FILES, true);
    await fill(DECK, CHUNKS, false);
    // Stockfish too, so analysis works offline; not fatal if it can't be fetched now.
    try { await fill(ENGINE_CACHE, ENGINE_FILES, false); } catch (e) { /* fetched on first use instead */ }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", ev => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if ((k.startsWith("crux-shell-") && k !== SHELL) || k.startsWith("crux-drills-")
          || (k.startsWith("crux-engine-") && k !== ENGINE_CACHE)) await caches.delete(k);
    }
    const deck = await caches.open(DECK), keep = new Set(CHUNKS.map(abs));
    for (const req of await deck.keys()) if (!keep.has(req.url)) await deck.delete(req);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", ev => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const root = scope().pathname;
  if (!url.pathname.startsWith(root)) return;
  let rel = url.pathname.slice(root.length);
  const cacheName = rel.startsWith("engine/") ? ENGINE_CACHE : (rel.startsWith("deck/c") || rel.startsWith("deck/p")) ? DECK
                  : (rel === "" || req.mode === "navigate") ? SHELL : SHELL_FILES.includes(rel) ? SHELL : null;
  if (!cacheName) return;
  if (cacheName === SHELL && (rel === "" || req.mode === "navigate")) rel = "index.html";
  ev.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = cacheName === SHELL ? abs(rel) : url.origin + url.pathname;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && cacheName !== SHELL) cache.put(key, res.clone());
    return res;
  })());
});
