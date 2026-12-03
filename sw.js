// Crux Drills offline support (written by publish_site.py). Version: 438ce9ec5a64
const SHELL = "crux-shell-438ce9ec5a64";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5ba22da0b6.json", "deck/c001-22f64d0100.json", "deck/c002-2ed2b4f1c4.json", "deck/c003-c05960eb3c.json", "deck/c004-2a5afade4c.json", "deck/c005-2145b1321f.json", "deck/c006-f78e827bf9.json", "deck/c007-5900eb4b3f.json", "deck/c008-93d21cfd82.json", "deck/c009-7ab3f14629.json", "deck/c010-6b2b894805.json", "deck/c011-9dd3e696f5.json", "deck/c012-05eed07e9d.json", "deck/c013-324a910424.json", "deck/c014-1db1a0acae.json", "deck/c015-57a5586874.json", "deck/c016-7346c8886f.json", "deck/c017-9fdf86163b.json", "deck/c018-acfe65babb.json", "deck/c019-ac3c46ed44.json", "deck/c020-6a48caa42e.json", "deck/c021-40f54487c5.json", "deck/c022-ab6fa13f4a.json", "deck/c023-7cf2abfd00.json", "deck/c024-d397879ba5.json", "deck/c025-fcdc30ef91.json", "deck/c026-52dc7d14d1.json", "deck/c027-7e815637c8.json", "deck/c028-62d31332e0.json", "deck/c029-eb53aff144.json", "deck/c030-19a83600a3.json", "deck/c031-7f113246e5.json", "deck/c032-ff116f8acf.json", "deck/c033-da88e53a81.json", "deck/c034-0647d8643c.json", "deck/c035-30be45b7b3.json", "deck/c036-f49e35a44c.json", "deck/c037-c47a1ad1d1.json", "deck/c038-b2dae47530.json", "deck/c039-c3adf31c37.json", "deck/c040-09eff6fe12.json", "deck/c041-ed7349a307.json", "deck/c042-c4e49899ac.json", "deck/c043-023f31533d.json", "deck/c044-47631762a8.json", "deck/c045-1092939176.json", "deck/c046-dfa109deae.json", "deck/c047-a42ad3b8c8.json", "deck/c048-585fa5611c.json", "deck/c049-e9f3df8940.json", "deck/c050-529e52daed.json", "deck/p000-1f2713d3ec.json", "deck/p001-96e055c608.json", "deck/p002-259b6f3295.json", "deck/p003-5808559846.json", "deck/p004-6e5a4985ed.json", "deck/p005-98d1ff7132.json", "deck/p006-11ccb4be88.json", "deck/p007-3ddbd19559.json", "deck/p008-1e7ce7b025.json", "deck/p009-9970758569.json", "deck/p010-abf80b6228.json", "deck/p011-88959f88d0.json", "deck/p012-6e18fa8224.json", "deck/p013-d95f6195ee.json", "deck/p014-bc7adc6a1e.json", "deck/p015-d580d62165.json", "deck/p016-cb47a44afd.json", "deck/p017-15c84eb75a.json", "deck/p018-4d74740fa8.json", "deck/p019-aca261ab62.json", "deck/p020-2f13a776e9.json", "deck/p021-9866880bab.json", "deck/p022-8fc2bcf9af.json", "deck/p023-cd6287ebd4.json", "deck/p024-57c129f6e2.json", "deck/p025-889d4c4786.json", "deck/p026-3b92fbf298.json"];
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
