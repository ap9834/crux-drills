// Crux Drills offline support (written by publish_site.py). Version: 3ae13d77d11b
const SHELL = "crux-shell-3ae13d77d11b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2f50b948a1.json", "deck/c001-f8d8b82cb2.json", "deck/c002-e168500213.json", "deck/c003-1597134a08.json", "deck/c004-1cae38eba4.json", "deck/c005-4e2a482564.json", "deck/c006-707b9d05a2.json", "deck/c007-9675316110.json", "deck/c008-8361b0c460.json", "deck/c009-c710f48164.json", "deck/c010-993958f2e6.json", "deck/c011-7a640cf487.json", "deck/c012-c9d915411f.json", "deck/c013-3aa1f48fb3.json", "deck/c014-a27cb0c55d.json", "deck/c015-a32ff39eb7.json", "deck/c016-44090c01da.json", "deck/c017-747aa0b187.json", "deck/c018-590d2b0df5.json", "deck/c019-099d9964ef.json", "deck/c020-899ce848a3.json", "deck/c021-047c7dbdff.json", "deck/c022-72ecab7e30.json", "deck/c023-66aaca8d38.json", "deck/c024-a4e7acb654.json", "deck/c025-421cb6c538.json", "deck/c026-6f0e1b52f9.json", "deck/c027-5bbcdebbcb.json", "deck/c028-9387b96c8a.json", "deck/c029-5f73596f17.json", "deck/c030-2be1c425d3.json", "deck/c031-a0786c8945.json", "deck/c032-ef05e704f9.json", "deck/c033-6a6b3af185.json", "deck/c034-6cf4572dae.json", "deck/c035-6b3eca642b.json", "deck/c036-bc2db8ca71.json", "deck/c037-eab868a035.json", "deck/c038-9906ab3cb8.json", "deck/c039-03750befe0.json", "deck/c040-57921e10dd.json", "deck/c041-bd374d3bd4.json", "deck/c042-38a520ff99.json", "deck/c043-7ee5e853eb.json", "deck/c044-fb94779fcf.json", "deck/c045-cb2aaf4c85.json", "deck/c046-6edda38c92.json", "deck/p000-3f858d3998.json", "deck/p001-6165b24415.json", "deck/p002-5664706dcd.json", "deck/p003-063dbc173b.json", "deck/p004-325dc78c58.json", "deck/p005-fe871c5926.json", "deck/p006-df3572d934.json", "deck/p007-6ca18c7641.json", "deck/p008-657058218e.json", "deck/p009-944877b760.json", "deck/p010-b0f8839822.json", "deck/p011-3728c8a8f6.json", "deck/p012-6179581632.json", "deck/p013-a24bc353b6.json", "deck/p014-047adbcd4a.json", "deck/p015-4c31b23fab.json", "deck/p016-8dc31600b9.json", "deck/p017-eacc81ae9e.json", "deck/p018-9b0e46752a.json", "deck/p019-3a4abc1954.json", "deck/p020-42a67ad0a8.json", "deck/p021-0921dd1e67.json"];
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
