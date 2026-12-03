// Crux Drills offline support (written by publish_site.py). Version: 0d59484cc6f1
const SHELL = "crux-shell-0d59484cc6f1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-0716bcbd02.json", "deck/c001-eb9abc66f8.json", "deck/c002-3bdfee3bc0.json", "deck/c003-51970a4538.json", "deck/c004-7edfb22d21.json", "deck/c005-dfc5de2fb9.json", "deck/c006-c9a14b6173.json", "deck/c007-21286067ef.json", "deck/c008-ce0d44a373.json", "deck/c009-059786255f.json", "deck/c010-c986418fe4.json", "deck/c011-58db1bbd77.json", "deck/c012-2fc765318b.json", "deck/c013-644d7cdc9d.json", "deck/c014-81bb08dbd0.json", "deck/c015-148450c846.json", "deck/c016-ddbe8a7a68.json", "deck/c017-286fdbac7b.json", "deck/c018-627185db4c.json", "deck/c019-f15cb37117.json", "deck/c020-c5be00a4c9.json", "deck/c021-9a65caf23e.json", "deck/c022-494c3f5713.json", "deck/c023-a82525c6be.json", "deck/c024-74db37c5d7.json", "deck/c025-49c9f59dbd.json", "deck/c026-9b0911d336.json", "deck/c027-d02b2875b8.json", "deck/c028-c4be9bc238.json", "deck/c029-5779fd57be.json", "deck/c030-7f08fb99d2.json", "deck/c031-58849bacae.json", "deck/c032-208a30dc35.json", "deck/c033-5eff2b29e8.json", "deck/c034-af4216d67d.json", "deck/c035-279408a8eb.json", "deck/c036-0c6c8351c7.json", "deck/c037-fe18c6b4ed.json", "deck/c038-c54ed9a1d8.json", "deck/c039-e48539810b.json", "deck/c040-0cf1456d45.json", "deck/c041-ccbb5a139f.json", "deck/c042-be4ac474f8.json", "deck/c043-be708cca4d.json", "deck/c044-d28c4123b9.json", "deck/c045-4a49a672b4.json", "deck/c046-f9ea209a16.json", "deck/c047-2e945bc49b.json", "deck/c048-4613344348.json", "deck/c049-979e25416b.json", "deck/c050-499e42440b.json", "deck/c051-dd6c1a71e6.json", "deck/p000-cc35913072.json", "deck/p001-8019ff7a57.json", "deck/p002-cf8e3082e0.json", "deck/p003-1d8e040438.json", "deck/p004-ce0b7c945d.json", "deck/p005-d0a9351d2e.json", "deck/p006-f829f32a57.json", "deck/p007-26b00d6eaa.json", "deck/p008-96025a1949.json", "deck/p009-9dedb3b73b.json", "deck/p010-2e9f1cbbbf.json", "deck/p011-d353c84179.json", "deck/p012-b0e561e3a5.json", "deck/p013-84c1cf41aa.json", "deck/p014-663f6fdfac.json", "deck/p015-2172ef46cb.json", "deck/p016-e6f101c7a5.json", "deck/p017-2aea82e527.json", "deck/p018-225af22587.json", "deck/p019-80b3f6adef.json", "deck/p020-4568132776.json", "deck/p021-cdae5fc5c4.json", "deck/p022-65f972155c.json", "deck/p023-410844d667.json", "deck/p024-c6d7783b7b.json", "deck/p025-d601fdef60.json", "deck/p026-91143e5a09.json"];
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
