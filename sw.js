// Crux Drills offline support (written by publish_site.py). Version: a996090ccb26
const SHELL = "crux-shell-a996090ccb26";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5cce2970d5.json", "deck/c001-1b79337878.json", "deck/c002-e5fc6721f1.json", "deck/c003-24d5fc1cc5.json", "deck/c004-9a52632f15.json", "deck/c005-7f9e2751d8.json", "deck/c006-17bd6aed24.json", "deck/c007-e9ebb9334f.json", "deck/c008-be1bbe0fd6.json", "deck/c009-647fe604dd.json", "deck/c010-e93292eb40.json", "deck/c011-defe1c60a5.json", "deck/c012-459db2aa2c.json", "deck/c013-ddb3fe6833.json", "deck/c014-a9e438bd96.json", "deck/c015-23814382a2.json", "deck/c016-d69ac8932e.json", "deck/c017-2618ef2442.json", "deck/c018-75cde3039c.json", "deck/c019-4b9db658bd.json", "deck/c020-b1656e8c5b.json", "deck/c021-54c540ec67.json", "deck/c022-d0e440cebb.json", "deck/c023-44ad2cb8e9.json", "deck/c024-646e2c63a6.json", "deck/c025-debea44f60.json", "deck/c026-a200f9b09f.json", "deck/c027-24406df7a9.json", "deck/c028-ba0d601ef9.json", "deck/c029-3c5b49db4d.json", "deck/c030-a049c16a89.json", "deck/c031-0b784c30b2.json", "deck/c032-afd1274010.json", "deck/c033-41d37fe87a.json", "deck/c034-738722d6e9.json", "deck/c035-5bdc18c81a.json", "deck/c036-a0b143a3cd.json", "deck/c037-2d96b43095.json", "deck/c038-6cbccdcd0c.json", "deck/c039-21a683ba28.json", "deck/c040-f0dc8d5c2b.json", "deck/c041-0709da8afa.json", "deck/c042-d9bda8d2f7.json", "deck/c043-efc36ec788.json", "deck/c044-85a2ef5d0e.json", "deck/c045-ded69f1070.json", "deck/c046-2706996f04.json", "deck/c047-46129aa745.json", "deck/c048-5271bf5cf6.json", "deck/c049-eddff90dc8.json", "deck/c050-244bede3e8.json", "deck/c051-577b821712.json", "deck/c052-0bf225f23a.json", "deck/c053-d587b4b05f.json", "deck/c054-a4d9eceab0.json", "deck/c055-e8e3a14841.json", "deck/c056-2b24db120a.json", "deck/c057-5c696df886.json", "deck/c058-c48548104d.json", "deck/c059-fe067082fc.json", "deck/c060-1a01c4a00d.json", "deck/c061-030648a495.json", "deck/c062-6c194fe2be.json", "deck/c063-bfb3adcbbb.json", "deck/c064-535bf2a4b0.json", "deck/c065-ee2cbb29c6.json", "deck/c066-dd4f654d51.json", "deck/p000-5c12bf4f3e.json", "deck/p001-aec35c89ae.json", "deck/p002-bd590af0b9.json", "deck/p003-5ce65e688c.json", "deck/p004-60f61925fe.json", "deck/p005-a58c417350.json", "deck/p006-74715b6546.json", "deck/p007-1d2b81b5a5.json", "deck/p008-f334975596.json", "deck/p009-4ddd6aa18d.json", "deck/p010-0b2f38bfd8.json", "deck/p011-b5544d001a.json", "deck/p012-255fc043b4.json", "deck/p013-464aca8de7.json", "deck/p014-3b46c3ddeb.json", "deck/p015-9b9a8e5db6.json", "deck/p016-aecb7c18e3.json", "deck/p017-4236614d53.json", "deck/p018-b3bb87e59b.json", "deck/p019-4863fddb80.json", "deck/p020-fb0d747618.json", "deck/p021-32015ed396.json", "deck/p022-21c57c441f.json", "deck/p023-a0baa07ed4.json", "deck/p024-23de768092.json", "deck/p025-5c6b5366fd.json", "deck/p026-49ca66cb91.json", "deck/p027-6984cbb084.json", "deck/p028-9c821f7119.json", "deck/p029-aa19ea253e.json", "deck/p030-d7f7aecdd3.json", "deck/p031-4df88beb7a.json", "deck/p032-1390a88a4d.json", "deck/p033-9509ceac21.json", "deck/p034-d4c40be6a1.json", "deck/p035-4273b43489.json", "deck/p036-cf115c4dc8.json", "deck/p037-a77dd1a8e1.json", "deck/p038-437fb2eacd.json", "deck/p039-6d12bedaf1.json"];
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
