// Crux Drills offline support (written by publish_site.py). Version: 6569e7b87e4c
const SHELL = "crux-shell-6569e7b87e4c";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b3687d9c23.json", "deck/c001-56f2792077.json", "deck/c002-1539bd2e80.json", "deck/c003-e015676bb6.json", "deck/c004-d492df2a1e.json", "deck/c005-40f3831708.json", "deck/c006-7168029c94.json", "deck/c007-703431e5de.json", "deck/c008-d47d516418.json", "deck/c009-89f2fb6ef7.json", "deck/c010-6c05158c5c.json", "deck/c011-5632c2cbbd.json", "deck/c012-16cfffb683.json", "deck/c013-a87ac785ec.json", "deck/c014-f39ac8535e.json", "deck/c015-753acc03d7.json", "deck/c016-06a0f2e48a.json", "deck/c017-cad261c62b.json", "deck/c018-6c188b345b.json", "deck/c019-06dda37d49.json", "deck/c020-85148e7a13.json", "deck/c021-18e6d4021d.json", "deck/c022-935d782493.json", "deck/c023-50d5b1946e.json", "deck/c024-94f108d83a.json", "deck/c025-365d07a7d4.json", "deck/c026-f15abc3e8e.json", "deck/c027-40be10e031.json", "deck/c028-76859e00ad.json", "deck/c029-ed6622b15b.json", "deck/c030-e6e9d3ca6a.json", "deck/c031-7f264e3a4c.json", "deck/c032-e13d2bb329.json", "deck/c033-618488de5a.json", "deck/c034-498b42c646.json", "deck/c035-881d6dbe28.json", "deck/c036-e81bf38b42.json", "deck/c037-769bba688b.json", "deck/c038-dccd1aedc5.json", "deck/c039-84a500af10.json", "deck/c040-c265b4817f.json", "deck/c041-e1845e32e1.json", "deck/c042-ac6dce8709.json", "deck/c043-d97e6d575d.json", "deck/c044-6a4377200a.json", "deck/c045-78e4155496.json", "deck/c046-2e5f83f11e.json", "deck/c047-265f8b62de.json", "deck/c048-994cca41eb.json", "deck/c049-cb5a0d76e0.json", "deck/c050-ecf25c4294.json", "deck/c051-bbc1d1ba77.json", "deck/c052-cb07e14aa2.json", "deck/c053-2fa3a52690.json", "deck/c054-aec395984a.json", "deck/c055-d14d682caf.json", "deck/c056-bf5cb7d59a.json", "deck/c057-d1843ca1dd.json", "deck/p000-c0642057bf.json", "deck/p001-60a9e71344.json", "deck/p002-94ae97e1f2.json", "deck/p003-da40e79253.json", "deck/p004-04963d1e45.json", "deck/p005-50c112fd7f.json", "deck/p006-28ed2bce67.json", "deck/p007-0354e01d21.json", "deck/p008-c107f4f628.json", "deck/p009-c79520fe3b.json", "deck/p010-c660c3fb8e.json", "deck/p011-b3a40519ca.json", "deck/p012-fef1848321.json", "deck/p013-3fdec7aa81.json", "deck/p014-53eda6b27a.json", "deck/p015-b3bbf6183b.json", "deck/p016-b03da26087.json", "deck/p017-22766a81c1.json", "deck/p018-82661a0511.json", "deck/p019-26eb35a63f.json", "deck/p020-4e7df9c1dc.json", "deck/p021-6f78b5613e.json", "deck/p022-245458963f.json", "deck/p023-3ef1889c44.json", "deck/p024-9918b1197e.json", "deck/p025-dd1c47ded1.json", "deck/p026-47bf4d89c4.json", "deck/p027-818db8776d.json", "deck/p028-a4fb52de55.json", "deck/p029-d6baa2360f.json", "deck/p030-13beb18037.json", "deck/p031-3b431102af.json"];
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
