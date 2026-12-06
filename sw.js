// Crux Drills offline support (written by publish_site.py). Version: 620e083d1084
const SHELL = "crux-shell-620e083d1084";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-733d65b1f1.json", "deck/c001-a83dbcf434.json", "deck/c002-70d2f3cfa8.json", "deck/c003-6e9762971f.json", "deck/c004-0ff93c2ce2.json", "deck/c005-42b8e49e0f.json", "deck/c006-54a7ab07f6.json", "deck/c007-e072c7f7a3.json", "deck/c008-a9fc1ee0a2.json", "deck/c009-5c2451642e.json", "deck/c010-755253ebcc.json", "deck/c011-af48bbc7ee.json", "deck/c012-fe0480ffb0.json", "deck/c013-c9d6109b52.json", "deck/c014-23e923a894.json", "deck/c015-e3621a5074.json", "deck/c016-a62fb6c463.json", "deck/c017-7f034ee781.json", "deck/c018-0fdf507bbe.json", "deck/c019-05eeaca943.json", "deck/c020-7517d5ba72.json", "deck/c021-a920e2f8c6.json", "deck/c022-053be0a4b2.json", "deck/c023-2c689c443b.json", "deck/c024-4b72b109c4.json", "deck/c025-601ce04902.json", "deck/c026-9de6898591.json", "deck/c027-049eb0909f.json", "deck/c028-6ab10ea32a.json", "deck/c029-b7331b49c8.json", "deck/c030-73a07ff483.json", "deck/c031-ca1e244bc8.json", "deck/c032-3a2f2793e0.json", "deck/c033-d51b7d8724.json", "deck/c034-58879b02ca.json", "deck/c035-1dbacab715.json", "deck/c036-1c0ff6ceee.json", "deck/c037-f5f4c8d99e.json", "deck/c038-4524a6edcb.json", "deck/c039-e7fdc474df.json", "deck/c040-5913d067cf.json", "deck/c041-0b8aac0180.json", "deck/c042-baf877166d.json", "deck/c043-248ff8a53d.json", "deck/c044-0d45d7e13d.json", "deck/c045-5c8864f910.json", "deck/c046-f6b7a18880.json", "deck/c047-b101fa88d2.json", "deck/c048-b8851ef9ef.json", "deck/c049-38154593e5.json", "deck/c050-93ce4f0a0a.json", "deck/c051-2925b9d3b4.json", "deck/c052-c8a84ddea6.json", "deck/c053-ea13c88f17.json", "deck/c054-e041f1da4c.json", "deck/c055-cd5cf937ef.json", "deck/c056-346d98b290.json", "deck/c057-68c761184a.json", "deck/c058-bde80d3511.json", "deck/c059-a7190dc171.json", "deck/c060-49e199682b.json", "deck/c061-d1f41661c6.json", "deck/c062-aab30cfbad.json", "deck/c063-c5fcc7b396.json", "deck/c064-01618707ae.json", "deck/p000-4da28a7ba0.json", "deck/p001-5b48994895.json", "deck/p002-4b57365f65.json", "deck/p003-c3263b6e0b.json", "deck/p004-076957eb71.json", "deck/p005-8bbbb75c92.json", "deck/p006-43ad1b06fc.json", "deck/p007-0df43410ec.json", "deck/p008-a16a2f8964.json", "deck/p009-c0cdad625a.json", "deck/p010-8b06457fe4.json", "deck/p011-4daf955223.json", "deck/p012-eff4074119.json", "deck/p013-89a247ba0f.json", "deck/p014-5299a422e5.json", "deck/p015-de4ab5060c.json", "deck/p016-83de2a1ab3.json", "deck/p017-6c55deb198.json", "deck/p018-25bc1e0a91.json", "deck/p019-45e235c805.json", "deck/p020-5ecf48576a.json", "deck/p021-c70c3049e1.json", "deck/p022-18677c54c3.json", "deck/p023-926909e410.json", "deck/p024-fa6b1b5557.json", "deck/p025-afacce0846.json", "deck/p026-c613beb4ca.json", "deck/p027-718dbc1b22.json", "deck/p028-f6aac2166b.json", "deck/p029-1f2dd13241.json", "deck/p030-3aa43f8c6e.json", "deck/p031-582ada5624.json", "deck/p032-5fd0907f69.json", "deck/p033-9aecaeb36a.json", "deck/p034-86b68f2dfc.json", "deck/p035-fd0940ed17.json", "deck/p036-485028ba62.json", "deck/p037-69d7aa0230.json"];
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
