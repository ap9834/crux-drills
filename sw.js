// Crux Drills offline support (written by publish_site.py). Version: bc6101097a74
const SHELL = "crux-shell-bc6101097a74";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ae3cc631f6.json", "deck/c001-bd807a31dc.json", "deck/c002-c42c4df5a9.json", "deck/c003-5bc6303b23.json", "deck/c004-29dce0f469.json", "deck/c005-b5fea26bfe.json", "deck/c006-29e53ffad9.json", "deck/c007-a558478e0a.json", "deck/c008-c852335486.json", "deck/c009-33a036cc7f.json", "deck/c010-f9103a1226.json", "deck/c011-624beaee4d.json", "deck/c012-1e98f6a788.json", "deck/c013-b41fb7f92a.json", "deck/c014-d099ff7070.json", "deck/c015-4e67973040.json", "deck/c016-197c67a4dc.json", "deck/c017-778baf8b4a.json", "deck/c018-acbc87c99b.json", "deck/c019-3a76048e57.json", "deck/c020-df464a8452.json", "deck/c021-d0622a279e.json", "deck/c022-1b84a44cce.json", "deck/c023-280d57b6f9.json", "deck/c024-77a488c7e3.json", "deck/c025-7a4458876c.json", "deck/c026-ff17080728.json", "deck/c027-ad3f28076a.json", "deck/c028-5d654829ca.json", "deck/c029-36ce90c338.json", "deck/c030-8297b7e13f.json", "deck/c031-ebcaef3126.json", "deck/c032-cc1faffbc0.json", "deck/c033-1e6bbe8771.json", "deck/c034-6d78975c50.json", "deck/c035-6b2554b7cd.json", "deck/c036-21dd87dcf2.json", "deck/c037-dbc5f0598f.json", "deck/c038-f53b9054f7.json", "deck/c039-8a817f3ba3.json", "deck/c040-85f5cefec3.json", "deck/c041-f8d157db95.json", "deck/c042-f2300ff16b.json", "deck/c043-fb2badea7e.json", "deck/c044-8e080394e8.json", "deck/c045-930ff79a82.json", "deck/c046-0515c3b7a9.json", "deck/c047-7ab60c292a.json", "deck/c048-961ead47a1.json", "deck/c049-7f5d975f3d.json", "deck/c050-33305fbf90.json", "deck/c051-c24616a511.json", "deck/c052-a066ff9948.json", "deck/c053-7744cc8238.json", "deck/c054-15b8518939.json", "deck/c055-7979cc3edf.json", "deck/c056-bd5d5b4fb2.json", "deck/c057-93eb09736e.json", "deck/c058-b4d60ec5da.json", "deck/c059-5886b6967d.json", "deck/c060-7c9792719f.json", "deck/c061-02d247a2b2.json", "deck/c062-e864432c4c.json", "deck/p000-e49b0aaee2.json", "deck/p001-751aede105.json", "deck/p002-fd6ca0213b.json", "deck/p003-9ede4a1fd8.json", "deck/p004-f7d23ff437.json", "deck/p005-cdde6968b2.json", "deck/p006-4d7acf832d.json", "deck/p007-d8663edc79.json", "deck/p008-16b1c58ff0.json", "deck/p009-64a3d4fd4e.json", "deck/p010-77a3ad1767.json", "deck/p011-79c9c7a220.json", "deck/p012-781683e957.json", "deck/p013-a9286226ae.json", "deck/p014-b0f2824655.json", "deck/p015-c1895cf727.json", "deck/p016-3c26de81f4.json", "deck/p017-f481624894.json", "deck/p018-ce731a4f0f.json", "deck/p019-a9fc74a436.json", "deck/p020-02d3f473d5.json", "deck/p021-0e9a425940.json", "deck/p022-cd14a17ad5.json", "deck/p023-54c67d2b18.json", "deck/p024-3e6e49c7fb.json", "deck/p025-edb10a2424.json", "deck/p026-ff4db32069.json", "deck/p027-3a28558333.json", "deck/p028-ab08db01be.json", "deck/p029-9d96741244.json", "deck/p030-d1d446daf1.json", "deck/p031-02d8770b0f.json", "deck/p032-e935c38be4.json", "deck/p033-0b06a1b3dd.json", "deck/p034-1d104d02f2.json", "deck/p035-b1296c5a44.json", "deck/p036-79ec12a340.json"];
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
