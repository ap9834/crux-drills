// Crux Drills offline support (written by publish_site.py). Version: b97a65a33825
const SHELL = "crux-shell-b97a65a33825";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4a425732eb.json", "deck/c001-f1a7271f0b.json", "deck/c002-e6120009f5.json", "deck/c003-6750537694.json", "deck/c004-a02acef099.json", "deck/c005-88f84d7a5e.json", "deck/c006-1c72fb79ce.json", "deck/c007-acdf7b2a70.json", "deck/c008-9cb2230059.json", "deck/c009-4098ed5bb7.json", "deck/c010-0cad05d2d5.json", "deck/c011-f2b2409994.json", "deck/c012-f5e3dce2d6.json", "deck/c013-266e1e9ab7.json", "deck/c014-db8ea59220.json", "deck/c015-34bce05c47.json", "deck/c016-4ee698a2cc.json", "deck/c017-43a54ee02e.json", "deck/c018-782a669277.json", "deck/c019-8c958c4c83.json", "deck/c020-5d7ce12f16.json", "deck/c021-7244844621.json", "deck/c022-151bfbd213.json", "deck/c023-8334f32c8b.json", "deck/c024-87e7edceff.json", "deck/c025-92ab86f6ba.json", "deck/c026-0d642dd169.json", "deck/c027-3b00125a77.json", "deck/c028-8b3ee3b57d.json", "deck/c029-17d05b88c9.json", "deck/c030-42f528a8e4.json", "deck/c031-3a22237f06.json", "deck/c032-d2f5af14e6.json", "deck/c033-1fddc88187.json", "deck/c034-dc2fce4015.json", "deck/c035-86c3cfa04c.json", "deck/c036-cf1525795a.json", "deck/c037-ebe8429756.json", "deck/c038-7d1821c19a.json", "deck/c039-ea2a2744b8.json", "deck/c040-cc7a35b4f1.json", "deck/c041-fab907ab57.json", "deck/c042-9a3cf05e0b.json", "deck/c043-fe239c3a5f.json", "deck/c044-381305d381.json", "deck/c045-7d684e2f64.json", "deck/c046-7d6a2a0a5e.json", "deck/c047-eba60a41b8.json", "deck/c048-c25c8cfb3b.json", "deck/p000-72bc548562.json", "deck/p001-c1fed70e7c.json", "deck/p002-dd89be05e1.json", "deck/p003-4adfd37d49.json", "deck/p004-9c1244c86f.json", "deck/p005-4a6a9e237f.json", "deck/p006-51df2d134e.json", "deck/p007-ba63218782.json", "deck/p008-a465047e0e.json", "deck/p009-a69c620b14.json", "deck/p010-53afc324ae.json", "deck/p011-18e604bbbc.json", "deck/p012-1098bd3fd1.json", "deck/p013-9b3e7e829c.json", "deck/p014-fa0bd6b2c1.json", "deck/p015-71aa130c5f.json", "deck/p016-7e28178621.json", "deck/p017-8ca73aa1d6.json", "deck/p018-1e54044ef9.json", "deck/p019-da601f0dc6.json", "deck/p020-8e6adb6fa0.json", "deck/p021-00c68929f0.json", "deck/p022-46588dc2ab.json", "deck/p023-0d6a222f50.json"];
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
