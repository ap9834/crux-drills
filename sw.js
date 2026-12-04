// Crux Drills offline support (written by publish_site.py). Version: 02824b8f4b41
const SHELL = "crux-shell-02824b8f4b41";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-03b0ee0462.json", "deck/c001-3a46efb748.json", "deck/c002-83b0ca763f.json", "deck/c003-8e3b87c15e.json", "deck/c004-ea06918275.json", "deck/c005-2470627c4f.json", "deck/c006-6a87c64b47.json", "deck/c007-4ff755fa2f.json", "deck/c008-42c25dcc9f.json", "deck/c009-32b63395ee.json", "deck/c010-5a6cae2893.json", "deck/c011-ad6de4a6b4.json", "deck/c012-d9b1c2436a.json", "deck/c013-dfa5531880.json", "deck/c014-4d739e6fcb.json", "deck/c015-a60e885fac.json", "deck/c016-e2f40bf286.json", "deck/c017-cae03627bf.json", "deck/c018-c98b6045c0.json", "deck/c019-25173c2b55.json", "deck/c020-5af22b6ecc.json", "deck/c021-68f93c7925.json", "deck/c022-01d9c55681.json", "deck/c023-6c753a7d8f.json", "deck/c024-be000a3776.json", "deck/c025-92b01bcaa5.json", "deck/c026-b877fa1c03.json", "deck/c027-5ea58215fb.json", "deck/c028-795134c274.json", "deck/c029-747ecad418.json", "deck/c030-38ec60a544.json", "deck/c031-4b6bf4d13d.json", "deck/c032-e9e04a6d5f.json", "deck/c033-54c9eab40d.json", "deck/c034-756a896222.json", "deck/c035-4b69ea231d.json", "deck/c036-216996634d.json", "deck/c037-eaeef631ac.json", "deck/c038-f6547e6b1b.json", "deck/c039-df1f83c3e9.json", "deck/c040-b845ea2bb7.json", "deck/c041-dab3869345.json", "deck/c042-e675a53ba8.json", "deck/c043-29e70bd8ca.json", "deck/c044-0237c7a0e2.json", "deck/c045-b9b0d43fd8.json", "deck/c046-b38198d957.json", "deck/c047-4d60bba8f4.json", "deck/c048-328e586ded.json", "deck/c049-5df0ee7ad7.json", "deck/c050-5e029ece3c.json", "deck/c051-fce68be60d.json", "deck/p000-10ad7892e2.json", "deck/p001-fa422545d2.json", "deck/p002-6983d1ec48.json", "deck/p003-a6c14e77cf.json", "deck/p004-7da93ff0a7.json", "deck/p005-8e9f12337d.json", "deck/p006-20f56e9c8f.json", "deck/p007-bafb0fb85c.json", "deck/p008-c5e9e9df77.json", "deck/p009-4b2feeecb3.json", "deck/p010-204571a36b.json", "deck/p011-16412eb4a0.json", "deck/p012-3b3ebf7343.json", "deck/p013-3e85a134da.json", "deck/p014-fe16ef533f.json", "deck/p015-06a931d654.json", "deck/p016-fec400bce4.json", "deck/p017-3fc7b615a6.json", "deck/p018-ecc03c50bd.json", "deck/p019-c63a216d12.json", "deck/p020-5e3fd863e2.json", "deck/p021-00db5765f8.json", "deck/p022-fb18d6c122.json", "deck/p023-e904270f4f.json", "deck/p024-a662badd16.json", "deck/p025-39f21197b8.json", "deck/p026-210d783a27.json", "deck/p027-47800ba86c.json"];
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
