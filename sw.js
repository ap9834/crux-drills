// Crux Drills offline support (written by publish_site.py). Version: 752cf779e284
const SHELL = "crux-shell-752cf779e284";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-7f09dee7a3.json", "deck/c001-06f71170da.json", "deck/c002-fe3d71b820.json", "deck/c003-82fbe14001.json", "deck/c004-8e4953bbc5.json", "deck/c005-f8fa762d0b.json", "deck/c006-af3857f14a.json", "deck/c007-4183282a3b.json", "deck/c008-4aefbe9f4d.json", "deck/c009-89d3051dee.json", "deck/c010-179c3f5472.json", "deck/c011-09eb0baca0.json", "deck/c012-4a2bb4dd8f.json", "deck/c013-9004f2af51.json", "deck/c014-35847dd965.json", "deck/c015-a8d2751529.json", "deck/c016-79d69b9103.json", "deck/c017-d51b2e92fe.json", "deck/c018-b10c486419.json", "deck/c019-bb87ad48a2.json", "deck/c020-758d563397.json", "deck/c021-6588e3df08.json", "deck/c022-a5f268addb.json", "deck/c023-59fa34326a.json", "deck/c024-c9baeedd63.json", "deck/c025-aed5e73b5c.json", "deck/c026-7bf6ff23a9.json", "deck/c027-542a695aeb.json", "deck/c028-065b606b08.json", "deck/c029-52b011804b.json", "deck/c030-ed60b8b97f.json", "deck/c031-3d6ddb459c.json", "deck/c032-738a090007.json", "deck/c033-d25f204674.json", "deck/c034-0a6e4637c9.json", "deck/c035-ff2517334f.json", "deck/c036-f26359b2d8.json", "deck/c037-4cb1184d42.json", "deck/c038-70ff488449.json", "deck/c039-4ccccc9971.json", "deck/c040-70787eef4d.json", "deck/c041-03914eb52d.json", "deck/c042-ee8d51adc8.json", "deck/c043-5d8306fdb3.json", "deck/c044-8b76292e46.json", "deck/c045-d97040842b.json", "deck/c046-67e2c8fed0.json", "deck/c047-d8119c93c8.json", "deck/c048-979049b1ef.json", "deck/c049-3f1ce08a14.json", "deck/c050-2b4ba639d7.json", "deck/c051-a55505126a.json", "deck/c052-dbdd6e531b.json", "deck/c053-ad85c8b43d.json", "deck/c054-34a8662f5e.json", "deck/c055-a915ceb289.json", "deck/c056-a94b6cd4c6.json", "deck/c057-c9e504f356.json", "deck/c058-953ec45c7d.json", "deck/c059-2bb364e2b3.json", "deck/p000-7e58e98639.json", "deck/p001-e49eec19a2.json", "deck/p002-e3edc7d720.json", "deck/p003-41d3a455ab.json", "deck/p004-0987ab4d80.json", "deck/p005-c0b0baf9f6.json", "deck/p006-196edf5f4c.json", "deck/p007-c5d7f2fd71.json", "deck/p008-3fca684a82.json", "deck/p009-251094ef3d.json", "deck/p010-21ad768e95.json", "deck/p011-ea89405d5c.json", "deck/p012-7c4c4b2f7e.json", "deck/p013-6f1032f051.json", "deck/p014-61f0a5a98d.json", "deck/p015-7715863883.json", "deck/p016-8942b15584.json", "deck/p017-4567b221c3.json", "deck/p018-a155b68975.json", "deck/p019-1adc06a60a.json", "deck/p020-13567d8596.json", "deck/p021-3c5692bb96.json", "deck/p022-4d53416951.json", "deck/p023-b9b0ea0b58.json", "deck/p024-90b60252ce.json", "deck/p025-db2b820a22.json", "deck/p026-e526d611a5.json", "deck/p027-ec8d346e66.json", "deck/p028-9c38c973d6.json", "deck/p029-b96f1d3645.json", "deck/p030-4c05cd5570.json", "deck/p031-ac44da0feb.json", "deck/p032-9bb01e2514.json", "deck/p033-fd082d19b0.json"];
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
