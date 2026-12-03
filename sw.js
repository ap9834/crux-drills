// Crux Drills offline support (written by publish_site.py). Version: cd7deceddb67
const SHELL = "crux-shell-cd7deceddb67";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c0a5ffaded.json", "deck/c001-55b99fa9b1.json", "deck/c002-08d0daf505.json", "deck/c003-1aeb06aefd.json", "deck/c004-f724397afb.json", "deck/c005-76c9264ba7.json", "deck/c006-02e7dd2d44.json", "deck/c007-912503b1a1.json", "deck/c008-046ec9b09f.json", "deck/c009-096873f1a0.json", "deck/c010-00a7a35cf5.json", "deck/c011-22eacf3223.json", "deck/c012-c21a071e1a.json", "deck/c013-98e138682a.json", "deck/c014-512715a256.json", "deck/c015-7811b2efb6.json", "deck/c016-031cc6302b.json", "deck/c017-039ef9357d.json", "deck/c018-41105792c8.json", "deck/c019-aa2e05046a.json", "deck/c020-fd92fc8ccf.json", "deck/c021-b9e812f796.json", "deck/c022-311f99def9.json", "deck/c023-0a6f764709.json", "deck/c024-4be7e356f2.json", "deck/c025-65815c12aa.json", "deck/c026-5ce256beb2.json", "deck/c027-c0b09fb94c.json", "deck/c028-aa9485dd78.json", "deck/c029-b16fc5f5aa.json", "deck/c030-d4c827bbc7.json", "deck/c031-74e8c6d81a.json", "deck/c032-7a333c7f38.json", "deck/c033-e4df6dd3fa.json", "deck/c034-20c6910c46.json", "deck/c035-a2447c6820.json", "deck/c036-c666d9a326.json", "deck/c037-62a41d58af.json", "deck/c038-107469966c.json", "deck/c039-12868eeb51.json", "deck/c040-4cb486baba.json", "deck/c041-ab6771af52.json", "deck/c042-67c29738ad.json", "deck/c043-9d44ac4ff7.json", "deck/c044-375a0c530e.json", "deck/c045-004bb5b02b.json", "deck/c046-43261659ff.json", "deck/c047-9bce2e6eb7.json", "deck/p000-4c1549415b.json", "deck/p001-6ba975e8dc.json", "deck/p002-12b5cbffa3.json", "deck/p003-25b98c45ee.json", "deck/p004-30179f58c4.json", "deck/p005-70efa3caba.json", "deck/p006-61165c1d88.json", "deck/p007-56aa3efff4.json", "deck/p008-657058218e.json", "deck/p009-cb3942f939.json", "deck/p010-f333784c6e.json", "deck/p011-cadbab4896.json", "deck/p012-f852c31bfb.json", "deck/p013-c8931ab5db.json", "deck/p014-e9f84b5627.json", "deck/p015-dba3e3e20c.json", "deck/p016-10b1013114.json", "deck/p017-8943b8bf56.json", "deck/p018-9c4eb22009.json", "deck/p019-26f80b3a12.json", "deck/p020-dc93215721.json", "deck/p021-75d73f68eb.json", "deck/p022-5556691c36.json"];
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
