// Crux Drills offline support (written by publish_site.py). Version: e73fec57f0bc
const SHELL = "crux-shell-e73fec57f0bc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-bbd5e5a37a.json", "deck/c001-141cf0b519.json", "deck/c002-b814f10f85.json", "deck/c003-24d600a302.json", "deck/c004-d1d9b52556.json", "deck/c005-0484d8bcad.json", "deck/c006-d81b1c5229.json", "deck/c007-55d494a805.json", "deck/c008-a47653e06a.json", "deck/c009-a2ae115a03.json", "deck/c010-db03a76a7e.json", "deck/c011-218676e071.json", "deck/c012-4ec5b4ea28.json", "deck/c013-0e19d4f7ba.json", "deck/c014-bda7b958a1.json", "deck/c015-a2bfd68b18.json", "deck/c016-2fae9e4527.json", "deck/c017-c6908a71fb.json", "deck/c018-1ec9e6708a.json", "deck/c019-5ddb63e4d3.json", "deck/c020-e9a1d65a04.json", "deck/c021-abdb647016.json", "deck/c022-22415cee44.json", "deck/c023-7ce9a5890d.json", "deck/c024-686eeadd2d.json", "deck/c025-f7b232f83e.json", "deck/c026-79a860a572.json", "deck/c027-8cd732e3e7.json", "deck/c028-d41b48a00b.json", "deck/c029-246cb08f1d.json", "deck/c030-87f1670509.json", "deck/c031-f2f6608534.json", "deck/c032-c9737b0190.json", "deck/c033-15df87b45a.json", "deck/c034-557941feb6.json", "deck/c035-424e98393a.json", "deck/c036-464de25f1e.json", "deck/c037-525daa5382.json", "deck/c038-25a906326b.json", "deck/c039-03f122e9c2.json", "deck/c040-ab31d18327.json", "deck/c041-39ece2b78f.json", "deck/c042-a8cf07d759.json", "deck/c043-baad6efb3d.json", "deck/c044-74c8a1b85b.json", "deck/c045-aa03682698.json", "deck/c046-74b6d0e2f1.json", "deck/c047-cb98eabc3a.json", "deck/c048-384e34f3ea.json", "deck/p000-72bc548562.json", "deck/p001-cbb86d6afa.json", "deck/p002-976904f4d9.json", "deck/p003-e3d38a4b9c.json", "deck/p004-b2611c8ec3.json", "deck/p005-87d2115078.json", "deck/p006-647ce73d58.json", "deck/p007-47c132af24.json", "deck/p008-72e47d244f.json", "deck/p009-2ccf9c33b7.json", "deck/p010-1135906639.json", "deck/p011-c640ee72e9.json", "deck/p012-c88f9ac173.json", "deck/p013-ab01758470.json", "deck/p014-7b567098c0.json", "deck/p015-37d8db5933.json", "deck/p016-4778cea448.json", "deck/p017-9cc21f0a6b.json", "deck/p018-ba13dc804d.json", "deck/p019-635c6d1665.json", "deck/p020-01d053b1c6.json", "deck/p021-a4f30d5de2.json", "deck/p022-a228844379.json", "deck/p023-9ff47196cd.json"];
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
