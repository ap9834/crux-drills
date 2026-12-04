// Crux Drills offline support (written by publish_site.py). Version: 0e7857c3399d
const SHELL = "crux-shell-0e7857c3399d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7fec825ba8.json", "deck/c001-f6126ddd56.json", "deck/c002-f7c0937423.json", "deck/c003-de0a07b053.json", "deck/c004-a2db5f56dc.json", "deck/c005-d4c631827e.json", "deck/c006-72ad14c2a0.json", "deck/c007-dcb24b6e7c.json", "deck/c008-c56d307e4f.json", "deck/c009-3259b6ec08.json", "deck/c010-3467ef60a7.json", "deck/c011-7e60165c52.json", "deck/c012-4e2c79238f.json", "deck/c013-34004ce20f.json", "deck/c014-dee981d5e6.json", "deck/c015-c9b16302bb.json", "deck/c016-e1274aad07.json", "deck/c017-7c0989c9e8.json", "deck/c018-16398a94ee.json", "deck/c019-6e6bf56b9d.json", "deck/c020-e3b87944e6.json", "deck/c021-000f78a53f.json", "deck/c022-885f6c5ff7.json", "deck/c023-7d827dd044.json", "deck/c024-3120a304b6.json", "deck/c025-a01d1c577c.json", "deck/c026-39e24469c4.json", "deck/c027-885531b45a.json", "deck/c028-f6790c744c.json", "deck/c029-c2339ac003.json", "deck/c030-33df596876.json", "deck/c031-33d15cf48c.json", "deck/c032-b846eb3587.json", "deck/c033-c9031f2613.json", "deck/c034-3efaa63d86.json", "deck/c035-930161791f.json", "deck/c036-b522fd2110.json", "deck/c037-d82999521d.json", "deck/c038-01e3491d7d.json", "deck/c039-132da33960.json", "deck/c040-17c2c5e982.json", "deck/c041-c893d2b1b1.json", "deck/c042-2742de0a89.json", "deck/c043-e9e4129a97.json", "deck/c044-1983d0ed74.json", "deck/c045-e9dc6db4e8.json", "deck/c046-de178e52b6.json", "deck/c047-a05a9d56df.json", "deck/c048-9a1bad40c9.json", "deck/c049-e1215f0168.json", "deck/c050-d5c92968f2.json", "deck/c051-9ebcd75392.json", "deck/c052-1f92f640b5.json", "deck/c053-9a7c6f3af6.json", "deck/p000-910506e2ea.json", "deck/p001-794c9c6955.json", "deck/p002-ab8fab6bf3.json", "deck/p003-874ebc53b8.json", "deck/p004-abe1d1803a.json", "deck/p005-b702b667d5.json", "deck/p006-59273081c1.json", "deck/p007-0bd517329e.json", "deck/p008-43d8f2b1a7.json", "deck/p009-2082d90054.json", "deck/p010-e12ea41430.json", "deck/p011-7b1bbbc7fc.json", "deck/p012-b4c4663c64.json", "deck/p013-edca16b57c.json", "deck/p014-1d77f969f8.json", "deck/p015-b621c0130f.json", "deck/p016-4700e38d10.json", "deck/p017-aa27e2c060.json", "deck/p018-9805c496af.json", "deck/p019-902f3c382b.json", "deck/p020-f9f623c9d1.json", "deck/p021-6d1b41f660.json", "deck/p022-23b18e9c20.json", "deck/p023-4abea3f7f2.json", "deck/p024-f123ff8643.json", "deck/p025-01f31001d8.json", "deck/p026-31adbecbf7.json", "deck/p027-c1a6cd6fe9.json", "deck/p028-f6e56b83fb.json"];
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
