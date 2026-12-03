// Crux Drills offline support (written by publish_site.py). Version: 7d7cb81241f1
const SHELL = "crux-shell-7d7cb81241f1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-c95a33e10d.json", "deck/c001-a6e80a2c42.json", "deck/c002-dff30b89b5.json", "deck/c003-beec14731f.json", "deck/c004-f54440cee6.json", "deck/c005-5bc61d3da0.json", "deck/c006-9013e09d60.json", "deck/c007-a28a146581.json", "deck/c008-73d3851c47.json", "deck/c009-e049241995.json", "deck/c010-0ebd83c79b.json", "deck/c011-b0a92429f2.json", "deck/c012-b59c754ec1.json", "deck/c013-49d88a5e68.json", "deck/c014-33579877fd.json", "deck/c015-cdee7c0663.json", "deck/c016-236691d877.json", "deck/c017-806a44688d.json", "deck/c018-69cfecde64.json", "deck/c019-c17b60ca22.json", "deck/c020-1db3daa4fc.json", "deck/c021-524db4063b.json", "deck/c022-d5bfc53103.json", "deck/c023-3bb6385b31.json", "deck/c024-9253d4fa3e.json", "deck/c025-13947b2e64.json", "deck/c026-fcfd28583c.json", "deck/c027-54b5d65370.json", "deck/c028-43fba1c4d4.json", "deck/c029-7cb5882c74.json", "deck/c030-12fb218ddd.json", "deck/c031-fea47d063b.json", "deck/c032-ea58ffa70f.json", "deck/c033-57f521d02c.json", "deck/c034-c3268d4eed.json", "deck/c035-14c9cbf21c.json", "deck/c036-63a6d5445a.json", "deck/c037-7bdea28b4e.json", "deck/c038-aa47fe5339.json", "deck/c039-a9ca21626d.json", "deck/c040-5edbb23377.json", "deck/c041-a69d110dd0.json", "deck/c042-05455a5ec6.json", "deck/c043-c3a7acf82f.json", "deck/c044-1f670c1363.json", "deck/c045-4b2313a9c0.json", "deck/c046-018172d39a.json", "deck/c047-7b66b6d1a6.json", "deck/p000-3a71aebbba.json", "deck/p001-a963b597ec.json", "deck/p002-f7cf6ac021.json", "deck/p003-4f3ae334d1.json", "deck/p004-1da726e48e.json", "deck/p005-2053adb0f4.json", "deck/p006-647ce73d58.json", "deck/p007-3add894c91.json", "deck/p008-e5cc278079.json", "deck/p009-405f7d5b5d.json", "deck/p010-dd22da6b58.json", "deck/p011-beffeda9db.json", "deck/p012-b43badf92d.json", "deck/p013-85371fe5ad.json", "deck/p014-f4f4def32a.json", "deck/p015-a662910f57.json", "deck/p016-a8a5deb371.json", "deck/p017-71d40a18a8.json", "deck/p018-19fdc5dca5.json", "deck/p019-db7bf68ec9.json", "deck/p020-607a447a48.json", "deck/p021-0c8005581c.json", "deck/p022-77fd79e64b.json", "deck/p023-ff02c49b95.json"];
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
