// Crux Drills offline support (written by publish_site.py). Version: 877f94507b0a
const SHELL = "crux-shell-877f94507b0a";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-3c87dd35d5.json", "deck/c001-b435955573.json", "deck/c002-da5589501b.json", "deck/c003-91a637c9aa.json", "deck/c004-698fec4ed4.json", "deck/c005-efe90c0766.json", "deck/c006-e6a3797ea8.json", "deck/c007-aed5744db7.json", "deck/c008-024fe52dad.json", "deck/c009-79728d7f35.json", "deck/c010-b70318f11e.json", "deck/c011-6fc42beab7.json", "deck/c012-616b30d5d3.json", "deck/c013-b11c6f5ad5.json", "deck/c014-a71a90f556.json", "deck/c015-99dd16be56.json", "deck/c016-1e195c61e8.json", "deck/c017-1abccd0d5d.json", "deck/c018-914da4b718.json", "deck/c019-0aff7d736c.json", "deck/c020-4f84efa6d1.json", "deck/c021-c5a2687388.json", "deck/c022-29b456ca33.json", "deck/c023-4a68ac9dfc.json", "deck/c024-3617ecc084.json", "deck/c025-dab4e379f1.json", "deck/c026-d6989f765a.json", "deck/c027-0b9edcc896.json", "deck/c028-1c5741ac8d.json", "deck/c029-08be4cea55.json", "deck/c030-34eb10296a.json", "deck/c031-8fb7918afd.json", "deck/c032-6fbee05e5e.json", "deck/c033-bd08e30af3.json", "deck/c034-6b8c1ce631.json", "deck/c035-d0c5495bde.json", "deck/c036-f4ca4874ea.json", "deck/c037-7bd863bffd.json", "deck/c038-05fe6bd75b.json", "deck/c039-582334986d.json", "deck/p000-2e2ca7b0d0.json", "deck/p001-6e4c05fc54.json", "deck/p002-ea775a26ff.json", "deck/p003-7654218de6.json", "deck/p004-320ce9aacb.json", "deck/p005-5b58d78210.json", "deck/p006-5bf1c02e1d.json", "deck/p007-e33b22818b.json", "deck/p008-2ca3eca058.json", "deck/p009-227cb36e22.json", "deck/p010-b5289b77bf.json", "deck/p011-ad80e80a47.json", "deck/p012-30f741a3f0.json", "deck/p013-6e8c2af3b1.json", "deck/p014-7b067827e3.json", "deck/p015-a9ed1cd21d.json", "deck/p016-a8e75e9bd0.json"];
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
