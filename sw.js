// Crux Drills offline support (written by publish_site.py). Version: fb71f2658eff
const SHELL = "crux-shell-fb71f2658eff";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2ca8977cfc.json", "deck/c001-7df6b5a982.json", "deck/c002-13c78fac82.json", "deck/c003-0ce19a3437.json", "deck/c004-6861376f88.json", "deck/c005-0fa4f0c3aa.json", "deck/c006-61691f735b.json", "deck/c007-3328ac9096.json", "deck/c008-b3f0b50671.json", "deck/c009-6b314462bf.json", "deck/c010-20193fec3a.json", "deck/c011-96f5de9a4a.json", "deck/c012-c48817d934.json", "deck/c013-954879889e.json", "deck/c014-0b4790d85b.json", "deck/c015-36b2a47d42.json", "deck/c016-b76e53ffca.json", "deck/c017-b66157e337.json", "deck/c018-1e405a9a2c.json", "deck/c019-45d241e8aa.json", "deck/c020-0302b69b7d.json", "deck/c021-d55762b14c.json", "deck/c022-3134a05f16.json", "deck/c023-70495fb121.json", "deck/c024-bdab28e335.json", "deck/c025-ef9783304f.json", "deck/c026-f562ec0bd4.json", "deck/c027-4a091f6b12.json", "deck/c028-620f51944e.json", "deck/c029-5db62e2cc5.json", "deck/c030-0c299e1fae.json", "deck/c031-d7ca511603.json", "deck/c032-9bcd97b905.json", "deck/c033-c475a64d8e.json", "deck/c034-1f2a839d98.json", "deck/c035-e54384418b.json", "deck/c036-a334763549.json", "deck/c037-21019bc0bf.json", "deck/c038-41384815b4.json", "deck/c039-66b2b5e452.json", "deck/c040-adac2bce67.json", "deck/c041-72f21a36d9.json", "deck/c042-5c48b5207b.json", "deck/c043-f1fc69dccf.json", "deck/c044-eef521b7c9.json", "deck/c045-6e7223bde1.json", "deck/c046-bd2814da16.json", "deck/c047-7e0c97419a.json", "deck/c048-34c6692d44.json", "deck/c049-0955a655da.json", "deck/c050-7b560e9f8f.json", "deck/c051-b68f9aaa2f.json", "deck/c052-b20de8b542.json", "deck/p000-2353b347e5.json", "deck/p001-a4f6243eaf.json", "deck/p002-d726dde337.json", "deck/p003-63eafcbed9.json", "deck/p004-312062272a.json", "deck/p005-8c85cf984f.json", "deck/p006-8ec3010770.json", "deck/p007-1835ac169d.json", "deck/p008-583fe84433.json", "deck/p009-c165b4b5f1.json", "deck/p010-6013e0a98b.json", "deck/p011-851c9051ef.json", "deck/p012-412b523490.json", "deck/p013-c43919bb4b.json", "deck/p014-67bb3c9b32.json", "deck/p015-b383f5cc4d.json", "deck/p016-8e96ca8658.json", "deck/p017-4a36d1b4f2.json", "deck/p018-6550f183ac.json", "deck/p019-a82a8e2827.json", "deck/p020-7a0c695ada.json", "deck/p021-601e28a8e8.json", "deck/p022-50079fdf79.json", "deck/p023-0cb7e5f575.json", "deck/p024-4a42b9a8ee.json", "deck/p025-1d556c0250.json", "deck/p026-f9e30d9cda.json", "deck/p027-644ab327c2.json"];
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
