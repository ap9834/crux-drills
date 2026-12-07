// Crux Drills offline support (written by publish_site.py). Version: 88addf41b1e8
const SHELL = "crux-shell-88addf41b1e8";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-290ccaf41e.json", "deck/c001-486c146d76.json", "deck/c002-b72f74eade.json", "deck/c003-b739f925f3.json", "deck/c004-3226235058.json", "deck/c005-e289c7d969.json", "deck/c006-6c8ba43c58.json", "deck/c007-ceaedb91af.json", "deck/c008-dfface6e3d.json", "deck/c009-f0e65932e3.json", "deck/c010-1c661248bf.json", "deck/c011-30735e0ff3.json", "deck/c012-837fefb243.json", "deck/c013-20bdaa5bfa.json", "deck/c014-4b7cee4460.json", "deck/c015-0a5ea8b04f.json", "deck/c016-cca91c4706.json", "deck/c017-110e243834.json", "deck/c018-509e57024d.json", "deck/c019-61bbaf5cf5.json", "deck/c020-fbce4d12ca.json", "deck/c021-d502e831ed.json", "deck/c022-706427532d.json", "deck/c023-565be1d6f9.json", "deck/c024-e689081b2f.json", "deck/c025-8f6737ad2e.json", "deck/c026-dae5da588c.json", "deck/c027-d27c41cc49.json", "deck/c028-70154e5937.json", "deck/c029-5d96499a22.json", "deck/c030-5408847417.json", "deck/c031-45738ac0f8.json", "deck/c032-a287498e7d.json", "deck/c033-4c195efdd4.json", "deck/c034-133434cc3a.json", "deck/c035-b99a2cbdd2.json", "deck/c036-8ed4306335.json", "deck/c037-7070c01dea.json", "deck/c038-d63382aa7a.json", "deck/c039-e5146ecd0e.json", "deck/c040-b9ecbbaf5c.json", "deck/c041-b8e05ef405.json", "deck/c042-83d141552e.json", "deck/c043-af21aa635f.json", "deck/c044-a3c141f1b4.json", "deck/c045-d883fb7360.json", "deck/c046-8380f2f24a.json", "deck/c047-c6d6a026ea.json", "deck/c048-e48cef9788.json", "deck/c049-c6ed793371.json", "deck/c050-80ca9254c6.json", "deck/c051-c7139edac7.json", "deck/c052-64a9940359.json", "deck/c053-188fa0e8cd.json", "deck/c054-1f30e47236.json", "deck/c055-429d626358.json", "deck/c056-56e004c98a.json", "deck/c057-bb5fc0cbe0.json", "deck/c058-97c2026486.json", "deck/c059-3a825c45a6.json", "deck/c060-549a7eebd2.json", "deck/c061-7f03f9faa5.json", "deck/c062-a69763a41e.json", "deck/c063-5d2862aa20.json", "deck/c064-2dd570630e.json", "deck/p000-b19d741c7b.json", "deck/p001-90cf2cd6fa.json", "deck/p002-d2a3ae9a9c.json", "deck/p003-6cd61dd8d5.json", "deck/p004-8442898e89.json", "deck/p005-67d951de6e.json", "deck/p006-baa1e08881.json", "deck/p007-5fff01fb16.json", "deck/p008-32d7012dd3.json", "deck/p009-d50cd10d41.json", "deck/p010-476dd099fc.json", "deck/p011-929a9e1062.json", "deck/p012-b4372a2670.json", "deck/p013-df0eac013e.json", "deck/p014-368daa7711.json", "deck/p015-dc976a5249.json", "deck/p016-1698862d90.json", "deck/p017-cff58ba781.json", "deck/p018-9a870a1b82.json", "deck/p019-55b129c850.json", "deck/p020-515c3341f9.json", "deck/p021-894472d691.json", "deck/p022-cd9bc1664f.json", "deck/p023-d1133ec8bb.json", "deck/p024-deb2d0e826.json", "deck/p025-8a2c055817.json", "deck/p026-1317859d21.json", "deck/p027-48144e0b12.json", "deck/p028-ccadd111cf.json", "deck/p029-d582aa80e5.json", "deck/p030-5dbf621a1d.json", "deck/p031-0b8cd9f370.json", "deck/p032-661c8634c6.json", "deck/p033-dff7aa0ced.json", "deck/p034-1485bb43f0.json", "deck/p035-84d5516c85.json", "deck/p036-1e089621c0.json", "deck/p037-00e68f4094.json", "deck/p038-0132b6267a.json"];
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
