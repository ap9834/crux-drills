// Crux Drills offline support (written by publish_site.py). Version: c4976fbda10b
const SHELL = "crux-shell-c4976fbda10b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-18ebeb01be.json", "deck/c001-f55ef55bb5.json", "deck/c002-0f84c1747b.json", "deck/c003-8a472b7ea9.json", "deck/c004-f3e58ebc5d.json", "deck/c005-952c56b8a7.json", "deck/c006-178d5efa2e.json", "deck/c007-316d082c7c.json", "deck/c008-9c6c0ed9be.json", "deck/c009-8920dca7b2.json", "deck/c010-937b9130dd.json", "deck/c011-d0fea76239.json", "deck/c012-5571f0ab97.json", "deck/c013-b16e3b0c15.json", "deck/c014-b5b3462bd5.json", "deck/c015-b49380c211.json", "deck/c016-76b54802da.json", "deck/c017-c4d3defdb0.json", "deck/c018-4e042db772.json", "deck/c019-c6f93b07a2.json", "deck/c020-2936215d51.json", "deck/c021-922bb79039.json", "deck/c022-c10c12359e.json", "deck/c023-9731bc46c0.json", "deck/c024-9489bd8cc2.json", "deck/c025-c0b328ed85.json", "deck/c026-9b324ef6ff.json", "deck/c027-adc039c639.json", "deck/c028-4dcf0f02d2.json", "deck/c029-a4651269d8.json", "deck/c030-a3061a51cb.json", "deck/c031-3023130b86.json", "deck/c032-216c62846b.json", "deck/c033-5aa7d1eece.json", "deck/c034-fb2a4b94ad.json", "deck/c035-e1817cf646.json", "deck/c036-c8ec2ec932.json", "deck/c037-dcf951e2ea.json", "deck/c038-57f55c3122.json", "deck/c039-53c2663b3c.json", "deck/c040-76a0130dd1.json", "deck/c041-dc4c2dc2b4.json", "deck/c042-954023e270.json", "deck/c043-d60a372c98.json", "deck/c044-46029095a2.json", "deck/c045-840c37dce5.json", "deck/p000-7d8168f67d.json", "deck/p001-f20cfdb572.json", "deck/p002-ecce25b9fd.json", "deck/p003-7d113b9342.json", "deck/p004-309f3f204e.json", "deck/p005-260817bf7e.json", "deck/p006-a246cb633e.json", "deck/p007-c94fb64384.json", "deck/p008-3d4b0df79d.json", "deck/p009-6bd4180d7b.json", "deck/p010-6b647d2a13.json", "deck/p011-79c1eeb24c.json", "deck/p012-b4d416151a.json", "deck/p013-f71ee4438c.json", "deck/p014-81cc5921c4.json", "deck/p015-34dee14eec.json", "deck/p016-95c8481ffd.json", "deck/p017-490d4edb36.json", "deck/p018-018b2ce15d.json", "deck/p019-821cf58dfb.json", "deck/p020-d3d0a120f7.json", "deck/p021-840be2a97b.json"];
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
