// Crux Drills offline support (written by publish_site.py). Version: 5d746bca9bfc
const SHELL = "crux-shell-5d746bca9bfc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-77a13a95a8.json", "deck/c001-1e8d44953c.json", "deck/c002-9f543c7ff2.json", "deck/c003-292cb578e5.json", "deck/c004-66e15013a0.json", "deck/c005-dc8e46e5c5.json", "deck/c006-2005076239.json", "deck/c007-e05d631ec1.json", "deck/c008-392c2c7f87.json", "deck/c009-2e5e4b3167.json", "deck/c010-618cc017de.json", "deck/c011-4909d54955.json", "deck/c012-7518bd7150.json", "deck/c013-ad1754674d.json", "deck/c014-ec3fbdac52.json", "deck/c015-2fe8581130.json", "deck/c016-6874467a65.json", "deck/c017-47ea747879.json", "deck/c018-1a435a86af.json", "deck/c019-90dd8eabd4.json", "deck/c020-96df6f4560.json", "deck/c021-6fb0c99fea.json", "deck/c022-debee48ec2.json", "deck/c023-8a041d04b9.json", "deck/c024-57e4442c66.json", "deck/c025-619ccef5ed.json", "deck/c026-cfbb971df4.json", "deck/c027-8f6e3aadba.json", "deck/c028-575cd8f03e.json", "deck/c029-bf95904e33.json", "deck/c030-41be1911c9.json", "deck/c031-c0ee3ae35f.json", "deck/c032-52250d4e0f.json", "deck/c033-18cb4b4214.json", "deck/c034-a293db7c29.json", "deck/c035-3818fb92d3.json", "deck/c036-679c2dd8be.json", "deck/c037-84fcb5492f.json", "deck/c038-154579edc6.json", "deck/c039-f4d664ed9e.json", "deck/c040-3e6f66bed5.json", "deck/c041-984fcb8623.json", "deck/c042-eeb904da5c.json", "deck/c043-950f24dc47.json", "deck/c044-baa00ff9cb.json", "deck/c045-4ecd77c539.json", "deck/c046-eff0086551.json", "deck/c047-f96c699177.json", "deck/c048-468a8d0870.json", "deck/c049-80314d23f1.json", "deck/c050-a812d5e1ae.json", "deck/p000-e37ef5b7ab.json", "deck/p001-020cf0ab53.json", "deck/p002-601cc3033b.json", "deck/p003-cf190a0215.json", "deck/p004-65c4421372.json", "deck/p005-93f022602d.json", "deck/p006-c97d61c4ba.json", "deck/p007-d953c4adf7.json", "deck/p008-489d4f1ce1.json", "deck/p009-9c4f856d51.json", "deck/p010-b5f5c8fa28.json", "deck/p011-82238a2d4f.json", "deck/p012-91d4b9a0ae.json", "deck/p013-96ce795d7e.json", "deck/p014-bd1ecfa8a6.json", "deck/p015-924289ec90.json", "deck/p016-aca3498a6f.json", "deck/p017-e086eebfad.json", "deck/p018-6641fb5120.json", "deck/p019-c73f6c8c54.json", "deck/p020-a1ed80c8f9.json", "deck/p021-8202e3e22a.json", "deck/p022-82ac8034fd.json", "deck/p023-a4f248401a.json", "deck/p024-a68113296d.json", "deck/p025-f62be2330e.json"];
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
