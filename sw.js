// Crux Drills offline support (written by publish_site.py). Version: a85500ca7aea
const SHELL = "crux-shell-a85500ca7aea";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-da07de5aa0.json", "deck/c001-819896411c.json", "deck/c002-36d9af5e44.json", "deck/c003-4803569452.json", "deck/c004-f31dd806e0.json", "deck/c005-5b941c5805.json", "deck/c006-6eaf5bcc0d.json", "deck/c007-3635543a9c.json", "deck/c008-4005973b7d.json", "deck/c009-29585e7359.json", "deck/c010-cc4929db55.json", "deck/c011-fe00e4b62d.json", "deck/c012-81a1fec11c.json", "deck/c013-6a74cf6073.json", "deck/c014-5edb2312c2.json", "deck/c015-e0c8a518ef.json", "deck/c016-5b19245e02.json", "deck/c017-dab817e093.json", "deck/c018-857ac271a9.json", "deck/c019-891597468f.json", "deck/c020-e47a56faf4.json", "deck/c021-19c5f59e7d.json", "deck/c022-d4715158ac.json", "deck/c023-3b34c62e1e.json", "deck/c024-710607699b.json", "deck/c025-750dd4a095.json", "deck/c026-e631f5a399.json", "deck/c027-4496465c16.json", "deck/c028-c4eb845237.json", "deck/c029-34aa397079.json", "deck/c030-d6789c1aa5.json", "deck/c031-f464a2b31a.json", "deck/c032-6b54d6582b.json", "deck/c033-4712603fa4.json", "deck/c034-2c5fab1e76.json", "deck/c035-e50bc0f2e0.json", "deck/c036-0d919ee997.json", "deck/c037-01f3ebed87.json", "deck/c038-16ddc9bfcd.json", "deck/c039-400145baff.json", "deck/c040-b39365e221.json", "deck/c041-6a5c2086c3.json", "deck/c042-58cf4c6846.json", "deck/c043-150d319bcd.json", "deck/c044-654aa327e2.json", "deck/c045-0589e058c5.json", "deck/c046-c9b6c851c5.json", "deck/c047-6ea9b86fcc.json", "deck/c048-81584d0d06.json", "deck/c049-d7f8562e44.json", "deck/c050-3e7b7767e7.json", "deck/c051-9f5ef7c96c.json", "deck/c052-2009733147.json", "deck/c053-b06163695e.json", "deck/c054-91d22135ca.json", "deck/c055-69a0ff2ae6.json", "deck/c056-6f46b1bbe6.json", "deck/c057-2548a52646.json", "deck/p000-e9bac28c4f.json", "deck/p001-515c467667.json", "deck/p002-a0a9e72eee.json", "deck/p003-ae7b0b5ede.json", "deck/p004-04963d1e45.json", "deck/p005-66c994fd3a.json", "deck/p006-db0b412423.json", "deck/p007-0354e01d21.json", "deck/p008-8ddeb081d1.json", "deck/p009-558318c773.json", "deck/p010-479241bd74.json", "deck/p011-b3a40519ca.json", "deck/p012-9684e4447c.json", "deck/p013-02d7862ea4.json", "deck/p014-bc5ff182b7.json", "deck/p015-6dc93a96cd.json", "deck/p016-5dd8a8de8d.json", "deck/p017-92fa2cc5eb.json", "deck/p018-09457663c8.json", "deck/p019-93a1212df3.json", "deck/p020-4e7df9c1dc.json", "deck/p021-243af0eda4.json", "deck/p022-33d0f647c1.json", "deck/p023-062a81c5c7.json", "deck/p024-8d0ad348c4.json", "deck/p025-19f6356429.json", "deck/p026-106e435303.json", "deck/p027-fad4dcd2cc.json", "deck/p028-229fc9dc24.json", "deck/p029-1d57a7837b.json", "deck/p030-1a1b7053aa.json", "deck/p031-43721cac04.json", "deck/p032-72635e0e11.json"];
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
