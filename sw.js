// Crux Drills offline support (written by publish_site.py). Version: debe45c9b336
const SHELL = "crux-shell-debe45c9b336";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-41252988ee.json", "deck/c001-4db068f420.json", "deck/c002-f46db0bfa3.json", "deck/c003-b261e8d663.json", "deck/c004-40a390675d.json", "deck/c005-885176cae4.json", "deck/c006-2aac6a4e9b.json", "deck/c007-b6f62762f3.json", "deck/c008-df1e58e87f.json", "deck/c009-94193d8069.json", "deck/c010-96181154c7.json", "deck/c011-4cfad6df77.json", "deck/c012-5143d777ca.json", "deck/c013-bfd23481ca.json", "deck/c014-a863148e3a.json", "deck/c015-51e4f906af.json", "deck/c016-472d968734.json", "deck/c017-c0e92ed613.json", "deck/c018-68528e8c05.json", "deck/c019-1339934efa.json", "deck/c020-21a07e082d.json", "deck/c021-343b2a87ee.json", "deck/c022-0fe37e1c86.json", "deck/c023-dfb75b0608.json", "deck/c024-af15265784.json", "deck/c025-a617098057.json", "deck/c026-7f252b9fb6.json", "deck/c027-3cbee08527.json", "deck/c028-8355cd0b65.json", "deck/c029-7f50744975.json", "deck/c030-3f850ad703.json", "deck/c031-1ec7ce92ac.json", "deck/c032-bfba1bb140.json", "deck/c033-6ef63eddeb.json", "deck/c034-660e34e3b3.json", "deck/c035-17323a4eca.json", "deck/c036-13997b42fe.json", "deck/c037-01fd7c0109.json", "deck/c038-769edafb27.json", "deck/c039-b95abb21b9.json", "deck/c040-c8d013adae.json", "deck/c041-63077edb80.json", "deck/c042-bdce524c52.json", "deck/c043-5b807975c7.json", "deck/c044-3bbc7deea3.json", "deck/c045-7ad5cbcf56.json", "deck/c046-27d691ae98.json", "deck/c047-a5e70fa5b6.json", "deck/c048-acfcf6bcae.json", "deck/c049-678277d0eb.json", "deck/c050-982114bfb3.json", "deck/c051-37bd7e2542.json", "deck/c052-a701de816a.json", "deck/c053-fdb468a74f.json", "deck/c054-3b7f2217b3.json", "deck/c055-8e2afbd584.json", "deck/c056-88679ba2d7.json", "deck/c057-b46719cd7e.json", "deck/c058-d671ec7c88.json", "deck/p000-3a0c59555e.json", "deck/p001-05e4519da5.json", "deck/p002-241f7e3345.json", "deck/p003-c0492001aa.json", "deck/p004-9f1ecdad70.json", "deck/p005-c0b0baf9f6.json", "deck/p006-9bd126857d.json", "deck/p007-934b72a222.json", "deck/p008-3fca684a82.json", "deck/p009-19ec94c6da.json", "deck/p010-21ad768e95.json", "deck/p011-147d0c39fc.json", "deck/p012-44bcc5198b.json", "deck/p013-9463fe99bd.json", "deck/p014-2f169a08d3.json", "deck/p015-dc13615246.json", "deck/p016-cb8c341c1d.json", "deck/p017-ba19ee6b6e.json", "deck/p018-a7f7a64133.json", "deck/p019-a51e911e79.json", "deck/p020-e220d9621a.json", "deck/p021-08377b78d6.json", "deck/p022-6e41e5d674.json", "deck/p023-0d6bcf90d4.json", "deck/p024-82679fbfce.json", "deck/p025-fc22aef104.json", "deck/p026-6cbcb59415.json", "deck/p027-d5e44d40f3.json", "deck/p028-e79670fdfe.json", "deck/p029-670bf84e92.json", "deck/p030-336ac77f17.json", "deck/p031-bb300fbc0e.json", "deck/p032-ba3bb35c0e.json", "deck/p033-97c35cf5f9.json"];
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
