// Crux Drills offline support (written by publish_site.py). Version: 24d4d4d75a00
const SHELL = "crux-shell-24d4d4d75a00";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-bbed861a82.json", "deck/c001-0c56f2be68.json", "deck/c002-b702e8324c.json", "deck/c003-0bc1ee1d6d.json", "deck/c004-2a6627919d.json", "deck/c005-5a7d1580ee.json", "deck/c006-069ece44ff.json", "deck/c007-5c0016bd53.json", "deck/c008-97b379a73e.json", "deck/c009-e0648f5e7c.json", "deck/c010-fb57184f4e.json", "deck/c011-0565e07e82.json", "deck/c012-aea8b32c27.json", "deck/c013-d5753b678a.json", "deck/c014-fc6fcd8b74.json", "deck/c015-d9dce09a65.json", "deck/c016-410af8e664.json", "deck/c017-a830724e10.json", "deck/c018-ebfe38ae93.json", "deck/c019-6508572b5c.json", "deck/c020-a3b6e356b3.json", "deck/c021-2d6933996c.json", "deck/c022-8838dbfa92.json", "deck/c023-4514e886ce.json", "deck/c024-00c0dfc97d.json", "deck/c025-6526c1d3c0.json", "deck/c026-764722b97d.json", "deck/c027-c96c2a7d7e.json", "deck/c028-7acd1f44db.json", "deck/c029-8766f3a046.json", "deck/c030-d60c1d2bd3.json", "deck/c031-f82b605c5a.json", "deck/c032-a1d01f9e3b.json", "deck/c033-bc2780654b.json", "deck/c034-0749add59e.json", "deck/c035-59f0650640.json", "deck/c036-1fd3a1bb83.json", "deck/c037-fa0d5927dc.json", "deck/c038-d5f4338aa4.json", "deck/c039-69a5eca00f.json", "deck/c040-2372796157.json", "deck/c041-c261df7d5c.json", "deck/c042-fd3a76e595.json", "deck/c043-59a73e3c05.json", "deck/c044-893f88dffb.json", "deck/c045-a488f3a0d0.json", "deck/p000-7d8168f67d.json", "deck/p001-2f6a98e56c.json", "deck/p002-fcabb6e995.json", "deck/p003-bbc6ec5f72.json", "deck/p004-e266882553.json", "deck/p005-f6fb531018.json", "deck/p006-12fb1a6341.json", "deck/p007-d763997fec.json", "deck/p008-e63a4a9fd8.json", "deck/p009-f7c02f0ddb.json", "deck/p010-f2d124ac97.json", "deck/p011-04e5e0da3c.json", "deck/p012-7d8e3e63fa.json", "deck/p013-2ebc49f314.json", "deck/p014-81cc5921c4.json", "deck/p015-aa9d0dfbf9.json", "deck/p016-e6c36cf0e9.json", "deck/p017-7bd519eac0.json", "deck/p018-41c6540e8d.json", "deck/p019-ebaab08ecf.json", "deck/p020-0033f191e2.json", "deck/p021-c0aecd3089.json"];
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
