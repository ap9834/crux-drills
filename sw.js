// Crux Drills offline support (written by publish_site.py). Version: 18e9d3b2ef4e
const SHELL = "crux-shell-18e9d3b2ef4e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-75e5e05e20.json", "deck/c001-7c4eb2b026.json", "deck/c002-351a79e9e9.json", "deck/c003-a1a4f67d69.json", "deck/c004-1982f049f1.json", "deck/c005-4de7aa4296.json", "deck/c006-914d5ff4c2.json", "deck/c007-2b12bf86bf.json", "deck/c008-9f0dce07ce.json", "deck/c009-495a7b74e0.json", "deck/c010-85056ac36f.json", "deck/c011-3f8082362e.json", "deck/c012-54132ab0fb.json", "deck/c013-431eafa2a4.json", "deck/c014-175cb148dd.json", "deck/c015-65b6ccfb0b.json", "deck/c016-51ac63a112.json", "deck/c017-c5fec9fa6b.json", "deck/c018-3c87480e3a.json", "deck/c019-fa5993b086.json", "deck/c020-d5cf11f67d.json", "deck/c021-b4108bf4e7.json", "deck/c022-14e4591eaa.json", "deck/c023-ca1d2818c3.json", "deck/c024-f21026faf3.json", "deck/c025-0b42e49209.json", "deck/c026-62cca2e733.json", "deck/c027-2223d5cee0.json", "deck/c028-e421bfca82.json", "deck/c029-bf7fa7cc1d.json", "deck/c030-8ad5a2b39f.json", "deck/c031-204df4cf70.json", "deck/c032-bc737a50e4.json", "deck/c033-d09f3d95b2.json", "deck/c034-5fc57a5adb.json", "deck/c035-0865b6035f.json", "deck/c036-db6febae6d.json", "deck/c037-a1693a4fb1.json", "deck/c038-8e04c8bf33.json", "deck/c039-78a401ad0c.json", "deck/c040-38d299e280.json", "deck/c041-fbe1475dd2.json", "deck/c042-f56ecc1bb5.json", "deck/c043-8ee91ef9a0.json", "deck/c044-9b4ec05e90.json", "deck/c045-24d6b4210a.json", "deck/c046-1dc7e55b87.json", "deck/c047-03122222b1.json", "deck/p000-ef69971175.json", "deck/p001-2295bc5689.json", "deck/p002-a87c38f477.json", "deck/p003-91b7f758b2.json", "deck/p004-913fc8e2fe.json", "deck/p005-5c06494211.json", "deck/p006-4ad83887bc.json", "deck/p007-c3f20737cf.json", "deck/p008-cf8e3601e6.json", "deck/p009-019ed8a05f.json", "deck/p010-4dce2691a4.json", "deck/p011-76204de657.json", "deck/p012-20cb0b9939.json", "deck/p013-29a4a15306.json", "deck/p014-d4b5992b67.json", "deck/p015-fbfb3fdfe2.json", "deck/p016-700526be02.json", "deck/p017-b5d05fbe24.json", "deck/p018-691f5feb6f.json", "deck/p019-cc0af47b12.json", "deck/p020-eda62cf09a.json", "deck/p021-2fa9c39475.json", "deck/p022-ad7920422e.json", "deck/p023-cb3b092323.json"];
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
