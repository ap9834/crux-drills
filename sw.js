// Crux Drills offline support (written by publish_site.py). Version: 6cb6216babed
const SHELL = "crux-shell-6cb6216babed";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4160705d57.json", "deck/c001-48baf6bbee.json", "deck/c002-7d9fa95d8f.json", "deck/c003-2831bd912b.json", "deck/c004-d0563a17d8.json", "deck/c005-fb0f711757.json", "deck/c006-2958395ec1.json", "deck/c007-7c8c42168c.json", "deck/c008-b99ac320ee.json", "deck/c009-cf20790ba7.json", "deck/c010-c8eef5f592.json", "deck/c011-39fc25dc89.json", "deck/c012-58a2a236fa.json", "deck/c013-dab5ac4e35.json", "deck/c014-259a0186b7.json", "deck/c015-364658bd98.json", "deck/c016-45c30215b3.json", "deck/c017-d58b00c868.json", "deck/c018-76cc7c63cd.json", "deck/c019-984e073a98.json", "deck/c020-2a4c57fb42.json", "deck/c021-1a8d848bd4.json", "deck/c022-6c455db36f.json", "deck/c023-778b985f98.json", "deck/c024-0ea6e03ed2.json", "deck/c025-4d5eab00dd.json", "deck/c026-400a88b111.json", "deck/c027-e485691d90.json", "deck/c028-aa4c1043ef.json", "deck/c029-3f05046c28.json", "deck/c030-ed85ebaacd.json", "deck/c031-50b5805f76.json", "deck/c032-f04b580bb3.json", "deck/c033-7e6bb78890.json", "deck/c034-8850a982f8.json", "deck/c035-32fa136747.json", "deck/c036-1c21bef693.json", "deck/c037-bf4e6aa92e.json", "deck/c038-1b800a8980.json", "deck/c039-f862ae6896.json", "deck/c040-081ad4189f.json", "deck/c041-56b7ad6a36.json", "deck/c042-a7a4356324.json", "deck/c043-e43bd26f70.json", "deck/c044-3ac32e6392.json", "deck/c045-ea600bf18d.json", "deck/c046-78c32ac6bb.json", "deck/c047-c781754298.json", "deck/c048-7091038317.json", "deck/c049-58863cdabf.json", "deck/p000-14f14414d4.json", "deck/p001-a0d55d0a74.json", "deck/p002-e64bbd4861.json", "deck/p003-d40cc8fada.json", "deck/p004-b08c95b325.json", "deck/p005-8914d24a4a.json", "deck/p006-e1ed759eec.json", "deck/p007-689e27fe30.json", "deck/p008-ffc8a863eb.json", "deck/p009-96f7b216d8.json", "deck/p010-5c818a423f.json", "deck/p011-cdd4ffc678.json", "deck/p012-e5ead1230c.json", "deck/p013-5fe016f401.json", "deck/p014-c6fe494f4e.json", "deck/p015-7b5cb2ebdd.json", "deck/p016-b6721928bf.json", "deck/p017-d5bb0343c3.json", "deck/p018-a88ae50f48.json", "deck/p019-c17708db4e.json", "deck/p020-e084e5e847.json", "deck/p021-03cba43014.json", "deck/p022-3824bbb913.json", "deck/p023-4485a32fdc.json", "deck/p024-cb6d07b915.json"];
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
