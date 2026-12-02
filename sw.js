// Crux Drills offline support (written by publish_site.py). Version: b555b28a96d9
const SHELL = "crux-shell-b555b28a96d9";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5f200a4542.json", "deck/c001-d9e820acb9.json", "deck/c002-55f8b521f0.json", "deck/c003-1d9de94d15.json", "deck/c004-5f00967fc4.json", "deck/c005-757d5ba159.json", "deck/c006-2b657b4cff.json", "deck/c007-e86306ddf6.json", "deck/c008-eba7644e95.json", "deck/c009-68ee623601.json", "deck/c010-2a0b275419.json", "deck/c011-8ca3836aff.json", "deck/c012-d3685e5023.json", "deck/c013-cc2462bc27.json", "deck/c014-7bfe9a9833.json", "deck/c015-b0777bd1e9.json", "deck/c016-ac60548493.json", "deck/c017-ed19543227.json", "deck/c018-1970774bd2.json", "deck/c019-6fefcc364a.json", "deck/c020-9b27e11a19.json", "deck/c021-dc411d2135.json", "deck/c022-d7c1100272.json", "deck/c023-c2557c7d33.json", "deck/c024-34d4dc00fd.json", "deck/c025-044d111230.json", "deck/c026-e1ac180b24.json", "deck/c027-9d098be5bd.json", "deck/c028-6cc88c2289.json", "deck/c029-ae330e4018.json", "deck/c030-ada707d321.json", "deck/c031-a695524953.json", "deck/c032-cfe68d7209.json", "deck/c033-37c0a2c665.json", "deck/c034-a23cf8ed2b.json", "deck/c035-91c396a2aa.json", "deck/c036-d12c14a08e.json", "deck/c037-427f319985.json", "deck/c038-c09946cdbc.json", "deck/c039-f5f81ec16e.json", "deck/c040-24bf1a32ef.json", "deck/c041-9d85b56d98.json", "deck/c042-a03df5dd31.json", "deck/c043-3a02e2a54c.json", "deck/c044-083127bee4.json", "deck/c045-7845d943b1.json", "deck/p000-161924fb60.json", "deck/p001-688d88934f.json", "deck/p002-77e80da45e.json", "deck/p003-38504be454.json", "deck/p004-2b66aa230d.json", "deck/p005-634915aa49.json", "deck/p006-1d46f87b6b.json", "deck/p007-120bff7cc3.json", "deck/p008-70467fb3db.json", "deck/p009-e5368c211b.json", "deck/p010-7b08f5a43e.json", "deck/p011-602e31b8aa.json", "deck/p012-9578d8c81b.json", "deck/p013-f0375ee606.json", "deck/p014-c3be73e3b5.json", "deck/p015-4569d3bb15.json", "deck/p016-823c07b204.json", "deck/p017-7766106c8b.json", "deck/p018-c543179eac.json", "deck/p019-b3cd73d62d.json", "deck/p020-4614e19a35.json"];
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
