// Crux Drills offline support (written by publish_site.py). Version: df2b0eab837c
const SHELL = "crux-shell-df2b0eab837c";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-dd99c0d3c9.json", "deck/c001-53e93c348f.json", "deck/c002-1b4abb0f3a.json", "deck/c003-2833dc3285.json", "deck/c004-806d9a19b7.json", "deck/c005-c41ec49cf5.json", "deck/c006-eec489f28d.json", "deck/c007-fa22f0d9bb.json", "deck/c008-7933325d43.json", "deck/c009-f506c14d85.json", "deck/c010-8c21846f43.json", "deck/c011-777e86b4cb.json", "deck/c012-8c66d700e3.json", "deck/c013-915dd5f962.json", "deck/c014-3b2e2a66f3.json", "deck/c015-3dfef25b82.json", "deck/c016-a1a01997e7.json", "deck/c017-7d8f8c8bdc.json", "deck/c018-f326300015.json", "deck/c019-709b5fbd15.json", "deck/c020-ef59574932.json", "deck/c021-34a5c0f180.json", "deck/c022-ad85c64219.json", "deck/c023-871249033b.json", "deck/c024-f3442bf8df.json", "deck/c025-a98048161b.json", "deck/c026-9c7dd25f69.json", "deck/c027-8fc3ef78b4.json", "deck/c028-88e60c46ed.json", "deck/c029-693fe5d4c8.json", "deck/c030-d2efe690f3.json", "deck/c031-954f206057.json", "deck/c032-755f2f95df.json", "deck/c033-675c0a3701.json", "deck/c034-babb7b57c9.json", "deck/c035-99a1024e24.json", "deck/c036-a5595985da.json", "deck/c037-ff863eee44.json", "deck/c038-08c30e7adb.json", "deck/c039-3a99bd21c2.json", "deck/c040-e56cbc920c.json", "deck/c041-9c9e7d99f9.json", "deck/c042-6702ac9765.json", "deck/c043-68480c88cc.json", "deck/c044-402b57c09e.json", "deck/c045-584241b864.json", "deck/c046-56e905a6c9.json", "deck/c047-f0d276de9b.json", "deck/c048-44bdf9d0ef.json", "deck/c049-6eeb0f5747.json", "deck/c050-bc801a4a58.json", "deck/c051-b740150bc8.json", "deck/c052-921f741458.json", "deck/c053-eb989802c3.json", "deck/c054-feb82fc895.json", "deck/c055-8143377569.json", "deck/c056-4d3da4f0ae.json", "deck/c057-fc438a783f.json", "deck/c058-e6c511361c.json", "deck/c059-d009844b8d.json", "deck/c060-b0ee459e77.json", "deck/c061-915309ccca.json", "deck/c062-c873a95d5a.json", "deck/c063-ea71c7ab57.json", "deck/c064-4539686f52.json", "deck/c065-e0be56cf20.json", "deck/c066-deb492eb79.json", "deck/c067-4cc6f335b1.json", "deck/p000-f98cfda5d8.json", "deck/p001-e77bdea211.json", "deck/p002-b1f0911b37.json", "deck/p003-5885ca3fd1.json", "deck/p004-99ac4ba37a.json", "deck/p005-797b064222.json", "deck/p006-4f313ef4c3.json", "deck/p007-0c3c021ca0.json", "deck/p008-31e6fb567c.json", "deck/p009-2d4e8f384f.json", "deck/p010-6494a0d6c9.json", "deck/p011-d24cf1bdb9.json", "deck/p012-ada57d8ed0.json", "deck/p013-cc47849f58.json", "deck/p014-1d355543e2.json", "deck/p015-56fbd4a2dc.json", "deck/p016-cd3192be5e.json", "deck/p017-b308ac6a7a.json", "deck/p018-9b74e587cc.json", "deck/p019-d00131f08a.json", "deck/p020-53ee7952a8.json", "deck/p021-1c90baca30.json", "deck/p022-3cfa9ab68d.json", "deck/p023-59b3e6e243.json", "deck/p024-f978761d18.json", "deck/p025-2a16003463.json", "deck/p026-d919ed1000.json", "deck/p027-4a9656adbe.json", "deck/p028-df6dfac13f.json", "deck/p029-6f6e82efcf.json", "deck/p030-581096ac90.json", "deck/p031-a3dc7be5b2.json", "deck/p032-d9de112b47.json", "deck/p033-7fdf1801b5.json", "deck/p034-19220f407d.json", "deck/p035-8f84631053.json", "deck/p036-c6bc45bf94.json", "deck/p037-5fd901738e.json", "deck/p038-c67d3a4851.json", "deck/p039-acf838ebcd.json", "deck/p040-01935ca7de.json"];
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
