// Crux Drills offline support (written by publish_site.py). Version: 70958b34093b
const SHELL = "crux-shell-70958b34093b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-93ca3c9323.json", "deck/c001-6a7a2bda18.json", "deck/c002-c426397179.json", "deck/c003-e1a59425e1.json", "deck/c004-5ceb19e66c.json", "deck/c005-9e5e9a0f22.json", "deck/c006-99135ebf60.json", "deck/c007-fbca307ad1.json", "deck/c008-ca1a40e87d.json", "deck/c009-ca1cda9261.json", "deck/c010-ef5b525393.json", "deck/c011-a181e8382a.json", "deck/c012-85df4cb161.json", "deck/c013-c95ccb07b3.json", "deck/c014-013ecd65d4.json", "deck/c015-b3020ddef4.json", "deck/c016-cf08f1c8f8.json", "deck/c017-7ea4e6ff4f.json", "deck/c018-cef32208aa.json", "deck/c019-9d22314aa9.json", "deck/c020-06f647d03b.json", "deck/c021-ee0079fc8d.json", "deck/c022-425630a7e7.json", "deck/c023-39518e7206.json", "deck/c024-13826ef8d8.json", "deck/c025-86a833d309.json", "deck/c026-938b8db512.json", "deck/c027-baf413accd.json", "deck/c028-70a6291eda.json", "deck/c029-dbbda3a429.json", "deck/c030-c365ffccd2.json", "deck/c031-a51e818ea1.json", "deck/c032-abc50d722c.json", "deck/c033-668e42fbbc.json", "deck/c034-908042e0cf.json", "deck/c035-f0a230d1e0.json", "deck/c036-07cfaef3cb.json", "deck/c037-876c2bb959.json", "deck/c038-f3d63d4d05.json", "deck/c039-8f9b530385.json", "deck/c040-b32b58e39d.json", "deck/c041-94968c19cd.json", "deck/c042-b51ce46fd6.json", "deck/c043-d519fa11d9.json", "deck/c044-4b89454ca7.json", "deck/c045-ca97cf64db.json", "deck/c046-ca189b6587.json", "deck/c047-571ef502ff.json", "deck/c048-547f65cd36.json", "deck/c049-2d090546bf.json", "deck/c050-cfef0d6509.json", "deck/c051-a6c71448f2.json", "deck/c052-cf19f9512c.json", "deck/c053-e665b82d8c.json", "deck/c054-4bf522777d.json", "deck/c055-60e1ab3e3b.json", "deck/c056-662b3bd253.json", "deck/c057-7a77380633.json", "deck/c058-5515fe3f30.json", "deck/p000-951cebea7d.json", "deck/p001-7022124f51.json", "deck/p002-2f1917987b.json", "deck/p003-7dd1417f67.json", "deck/p004-170caa5305.json", "deck/p005-ad7009fbcf.json", "deck/p006-ea2d98fa7b.json", "deck/p007-0d566caf8e.json", "deck/p008-d7125f63a0.json", "deck/p009-986ded9214.json", "deck/p010-207a75946b.json", "deck/p011-61122c7436.json", "deck/p012-dfcf586d69.json", "deck/p013-bbf74509b9.json", "deck/p014-cfbe66eac1.json", "deck/p015-34163cdae7.json", "deck/p016-edaf0b7da6.json", "deck/p017-52a9926f1c.json", "deck/p018-1f6fdb6ba1.json", "deck/p019-916fa4f97d.json", "deck/p020-a7c9d6962e.json", "deck/p021-f69a1deada.json", "deck/p022-7bd4f417be.json", "deck/p023-859a38ba55.json", "deck/p024-edd2f72a16.json", "deck/p025-a38511619c.json", "deck/p026-f28c77fc1f.json", "deck/p027-bbc92e3936.json", "deck/p028-092b1635cb.json", "deck/p029-7a3bf64aa8.json", "deck/p030-fd71909e55.json", "deck/p031-f0e26d743c.json", "deck/p032-bb241bbcd3.json"];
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
