// Crux Drills offline support (written by publish_site.py). Version: 2ff00b6108f3
const SHELL = "crux-shell-2ff00b6108f3";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-75fdfc2592.json", "deck/c001-f78eef9133.json", "deck/c002-4e41882dd2.json", "deck/c003-6126ff66a8.json", "deck/c004-1ca972865b.json", "deck/c005-53445f8fb9.json", "deck/c006-29357b983d.json", "deck/c007-7ed7baa984.json", "deck/c008-314dd4cca4.json", "deck/c009-841986d674.json", "deck/c010-5b3927d111.json", "deck/c011-d26c2eea63.json", "deck/c012-93799e43ef.json", "deck/c013-327fc98f59.json", "deck/c014-2f1a27b7fb.json", "deck/c015-46eb79e401.json", "deck/c016-1770ddc82e.json", "deck/c017-0aabefe1bf.json", "deck/c018-f9f134e947.json", "deck/c019-bca581cbe9.json", "deck/c020-623890c413.json", "deck/c021-cadb2c069d.json", "deck/c022-364e56d014.json", "deck/c023-25e20d178d.json", "deck/c024-eb4f8ef8d2.json", "deck/c025-3444dfe198.json", "deck/c026-17ed9fc1c1.json", "deck/c027-6802e354fa.json", "deck/c028-9e84f79c9d.json", "deck/c029-0755fd30f8.json", "deck/c030-f54bf4091e.json", "deck/c031-dab69eed8b.json", "deck/c032-e98e834ddb.json", "deck/c033-632c795f7d.json", "deck/c034-efb82c50ae.json", "deck/c035-8485aaf0d3.json", "deck/c036-df4fa3b935.json", "deck/c037-2c567c7af0.json", "deck/c038-10dde22271.json", "deck/c039-7f38b698b2.json", "deck/c040-c0b8415140.json", "deck/c041-69af0174e5.json", "deck/c042-d8e3c5e744.json", "deck/c043-7bea439941.json", "deck/c044-7dbe6dec6b.json", "deck/c045-9e02ceaf1f.json", "deck/c046-54d707e1e8.json", "deck/c047-dfae597e71.json", "deck/c048-c36bb55d8e.json", "deck/c049-6c8021014a.json", "deck/c050-97e3f8d94d.json", "deck/c051-4ec8e6aea5.json", "deck/c052-fac7b1795d.json", "deck/p000-dd015416e8.json", "deck/p001-68fb4cf808.json", "deck/p002-8d2b18d559.json", "deck/p003-f3f852fcd5.json", "deck/p004-2413263541.json", "deck/p005-454452ff55.json", "deck/p006-2be180ccb3.json", "deck/p007-10a5349aef.json", "deck/p008-e9a14dfc1f.json", "deck/p009-19f4191246.json", "deck/p010-4b85f57059.json", "deck/p011-8cf4051556.json", "deck/p012-7c1a6c1eca.json", "deck/p013-a005607e10.json", "deck/p014-a2ad17421a.json", "deck/p015-bb189d19dc.json", "deck/p016-6271bd86a6.json", "deck/p017-a7581aad0f.json", "deck/p018-2ddb23bad5.json", "deck/p019-5d75948101.json", "deck/p020-ac38cd42f8.json", "deck/p021-f05a34d3fb.json", "deck/p022-5fcc8efed7.json", "deck/p023-e4ba1c1be9.json", "deck/p024-f677517d92.json", "deck/p025-e3e37d02c9.json", "deck/p026-9d5aa8fdc0.json", "deck/p027-a07fe7b8e7.json"];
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
