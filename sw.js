// Crux Drills offline support (written by publish_site.py). Version: dce9b2a3b720
const SHELL = "crux-shell-dce9b2a3b720";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4edcfcd7a8.json", "deck/c001-bf4b20cf7a.json", "deck/c002-6fbee12de8.json", "deck/c003-dad192ca9d.json", "deck/c004-95e92074fb.json", "deck/c005-d04f367623.json", "deck/c006-a6fe67441b.json", "deck/c007-bfa264fb5b.json", "deck/c008-67d3eab429.json", "deck/c009-29373ffde3.json", "deck/c010-e8371978d4.json", "deck/c011-02073bab76.json", "deck/c012-ecfce1ae8a.json", "deck/c013-f1476fdf2d.json", "deck/c014-235b61e84e.json", "deck/c015-8037f72e7f.json", "deck/c016-929b1f3160.json", "deck/c017-def7ccdd83.json", "deck/c018-0e28480177.json", "deck/c019-a4477d1d05.json", "deck/c020-16b4dc0cda.json", "deck/c021-7dc0a486da.json", "deck/c022-3b117e9c49.json", "deck/c023-dfbac5cd4a.json", "deck/c024-b706ad3001.json", "deck/c025-371feba297.json", "deck/c026-1e0520bfa8.json", "deck/c027-7df6d93d90.json", "deck/c028-e4711f0c2b.json", "deck/c029-13b8aa7f40.json", "deck/c030-82bbfa67df.json", "deck/c031-ed1c8d620c.json", "deck/c032-2e278a8a23.json", "deck/c033-9d4b2f03d1.json", "deck/c034-1ae28ddc56.json", "deck/c035-928a8973c5.json", "deck/c036-52eb7a588c.json", "deck/c037-bbe715febd.json", "deck/c038-ae82681562.json", "deck/c039-7d27f22ed6.json", "deck/c040-44130b094b.json", "deck/c041-bc71e000ef.json", "deck/c042-341e665307.json", "deck/c043-79e0f7d83a.json", "deck/c044-cddf5548de.json", "deck/c045-403c33eabe.json", "deck/c046-95254f49a9.json", "deck/c047-0d21d2f65e.json", "deck/c048-c8e597c912.json", "deck/c049-640b84d9f9.json", "deck/c050-2f1cfa2654.json", "deck/c051-3310ee3686.json", "deck/c052-ba79e688d4.json", "deck/c053-df1da8d54c.json", "deck/c054-714e445dfe.json", "deck/c055-220bdc4832.json", "deck/c056-97e20a00a7.json", "deck/c057-08089c70c3.json", "deck/c058-ad8aec223b.json", "deck/p000-6fd324a5a5.json", "deck/p001-7022124f51.json", "deck/p002-c2cb0e21dc.json", "deck/p003-7dd1417f67.json", "deck/p004-e022ea7203.json", "deck/p005-bd657935e3.json", "deck/p006-fa9be0ba34.json", "deck/p007-27b6f717dd.json", "deck/p008-c54bc750c9.json", "deck/p009-bc5cbc754d.json", "deck/p010-a641274468.json", "deck/p011-a6b652e887.json", "deck/p012-77495f47da.json", "deck/p013-252673f49e.json", "deck/p014-5c68e373e1.json", "deck/p015-d0e5454a98.json", "deck/p016-b550f28a71.json", "deck/p017-fb20e2ecad.json", "deck/p018-d6112cd7b0.json", "deck/p019-be0ab9db7c.json", "deck/p020-ff4834588e.json", "deck/p021-bb0ed6da9f.json", "deck/p022-54aa3a47ea.json", "deck/p023-d4174d90dd.json", "deck/p024-4638e86e08.json", "deck/p025-5f6a2e2b85.json", "deck/p026-ad0131c00c.json", "deck/p027-8944c5a5d5.json", "deck/p028-02753808d7.json", "deck/p029-2fa12ba22f.json", "deck/p030-8436e02ba1.json", "deck/p031-8d94373acb.json", "deck/p032-fcf858dd91.json"];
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
