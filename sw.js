// Crux Drills offline support (written by publish_site.py). Version: dad3c418db28
const SHELL = "crux-shell-dad3c418db28";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-72e019aea3.json", "deck/c001-1d62c853da.json", "deck/c002-aefa82e526.json", "deck/c003-e53dda9392.json", "deck/c004-d474dfa620.json", "deck/c005-a863be47f6.json", "deck/c006-80c67c3718.json", "deck/c007-454957d956.json", "deck/c008-a63ccc5fbb.json", "deck/c009-e1dd5c7bab.json", "deck/c010-9c9f0b205c.json", "deck/c011-3557e18974.json", "deck/c012-5497b32219.json", "deck/c013-1163d726ee.json", "deck/c014-77a6f488af.json", "deck/c015-025eedb059.json", "deck/c016-790bd596ba.json", "deck/c017-3bbdf7285c.json", "deck/c018-2095797ce7.json", "deck/c019-a1f6610452.json", "deck/c020-9e5852703a.json", "deck/c021-f1cd6713e3.json", "deck/c022-c2149535f2.json", "deck/c023-dae8583f0d.json", "deck/c024-972abc69ac.json", "deck/c025-01b445ccba.json", "deck/c026-9a374c0bbd.json", "deck/c027-60cf79e1ed.json", "deck/c028-16ee12d321.json", "deck/c029-589de541e6.json", "deck/c030-41e3928735.json", "deck/c031-ec977d8c2b.json", "deck/c032-987f0dcc3b.json", "deck/c033-7891c7da73.json", "deck/c034-1585eab544.json", "deck/c035-4bcdaa88bb.json", "deck/c036-f6f2f1e198.json", "deck/c037-87c5756c0c.json", "deck/c038-fd5c1c1a4e.json", "deck/c039-93e5ee17b9.json", "deck/c040-f3b05c433f.json", "deck/c041-90d0fd5826.json", "deck/c042-dc1e3ae277.json", "deck/c043-464d8d2526.json", "deck/p000-f52d3eb5eb.json", "deck/p001-b676b0bec0.json", "deck/p002-eccbe5006d.json", "deck/p003-1f4a066831.json", "deck/p004-a6dc852b0d.json", "deck/p005-a3ecd1c38f.json", "deck/p006-10eedefe84.json", "deck/p007-49e8733c0c.json", "deck/p008-11eede9e7b.json", "deck/p009-445cc5151e.json", "deck/p010-b3ea8bb6d3.json", "deck/p011-ab270bd390.json", "deck/p012-449bc46909.json", "deck/p013-58c6367b36.json", "deck/p014-d83e4f37c7.json", "deck/p015-6ef4f74d37.json", "deck/p016-481b1dbc1a.json", "deck/p017-ebd9d8ca9a.json", "deck/p018-d86e538700.json", "deck/p019-5305324f9f.json"];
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
