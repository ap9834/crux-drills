// Crux Drills offline support (written by publish_site.py). Version: 107e21e63092
const SHELL = "crux-shell-107e21e63092";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ba9e4b4b9f.json", "deck/c001-e821d3585c.json", "deck/c002-ed9126bb7b.json", "deck/c003-fdc36e97b2.json", "deck/c004-cb5d47b5fd.json", "deck/c005-cac4ebf64a.json", "deck/c006-9cb612998c.json", "deck/c007-2f9610d09b.json", "deck/c008-fca19f64df.json", "deck/c009-70bdbf8f05.json", "deck/c010-03b8973823.json", "deck/c011-6dc0babe8d.json", "deck/c012-1733f690e7.json", "deck/c013-f0a35b38c8.json", "deck/c014-5ee9ab5bfe.json", "deck/c015-686542ef73.json", "deck/c016-73252d31a1.json", "deck/c017-9caf1456bf.json", "deck/c018-5a9a4fc5cf.json", "deck/c019-b883fa6779.json", "deck/c020-115ad14101.json", "deck/c021-9233d148ef.json", "deck/c022-d2baa5c734.json", "deck/c023-fa3a1621ec.json", "deck/c024-a5eff17373.json", "deck/c025-17065a6455.json", "deck/c026-49748bc33e.json", "deck/c027-274b798588.json", "deck/c028-822d219d63.json", "deck/c029-b1146d86d1.json", "deck/c030-2c2d1d3635.json", "deck/c031-9a8729695d.json", "deck/c032-13843174d2.json", "deck/c033-c4b2704c8e.json", "deck/c034-012dacec19.json", "deck/c035-e298ba18c3.json", "deck/c036-9ceeb543ad.json", "deck/c037-4815ec9b8c.json", "deck/c038-f2079d8366.json", "deck/c039-dd8fb75e96.json", "deck/c040-34fdf4d4dd.json", "deck/c041-b6876abbcf.json", "deck/c042-a110fd6209.json", "deck/c043-58ad5744b4.json", "deck/c044-310d71af62.json", "deck/c045-94d74d31d8.json", "deck/p000-7d8168f67d.json", "deck/p001-32faad1653.json", "deck/p002-d09a5cacaa.json", "deck/p003-628ecb5fe2.json", "deck/p004-309f3f204e.json", "deck/p005-634915aa49.json", "deck/p006-7b3b365bdf.json", "deck/p007-920b7d6bab.json", "deck/p008-6e438a1a76.json", "deck/p009-b17a4bea11.json", "deck/p010-2b4086f30f.json", "deck/p011-9fd840cc65.json", "deck/p012-8f148eeade.json", "deck/p013-1fb08d3f75.json", "deck/p014-6512841759.json", "deck/p015-696b3c54f4.json", "deck/p016-823c07b204.json", "deck/p017-2a37c63795.json", "deck/p018-24036bbaae.json", "deck/p019-907a90b616.json", "deck/p020-bc41de906a.json"];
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
