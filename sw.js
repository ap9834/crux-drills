// Crux Drills offline support (written by publish_site.py). Version: 4dc1f97ed95b
const SHELL = "crux-shell-4dc1f97ed95b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-2d570a00ef.json", "deck/c001-25ddfbfb8e.json", "deck/c002-b99b6899e7.json", "deck/c003-17b651dea0.json", "deck/c004-3c4fde252c.json", "deck/c005-e43c812d71.json", "deck/c006-310f0bc865.json", "deck/c007-5422e3bdbd.json", "deck/c008-57b5f27db4.json", "deck/c009-82adb35bb1.json", "deck/c010-40a80fbcb7.json", "deck/c011-4a7cbf8137.json", "deck/c012-304300a5b0.json", "deck/c013-52782d2194.json", "deck/c014-7bc8ade49e.json", "deck/c015-08194683a1.json", "deck/c016-7605fd221b.json", "deck/c017-657d90f579.json", "deck/c018-ebec3d4970.json", "deck/c019-d6a223f884.json", "deck/c020-2cb1eaf7e6.json", "deck/c021-8a0c11edaa.json", "deck/c022-9954b20fbb.json", "deck/c023-df6262c02d.json", "deck/c024-ec997e7ce4.json", "deck/c025-95a83fc201.json", "deck/c026-5064ac14fa.json", "deck/c027-ed3671dffd.json", "deck/c028-87f5ddc6d6.json", "deck/c029-8e511b34c7.json", "deck/c030-9249329095.json", "deck/c031-f1df8bf127.json", "deck/c032-1fc16351cf.json", "deck/c033-dabc5b8a9e.json", "deck/c034-8a9c93bfc6.json", "deck/c035-b674b0b466.json", "deck/c036-896e34e287.json", "deck/c037-24c0be4827.json", "deck/c038-0d1728c302.json", "deck/c039-df1b4c11cc.json", "deck/c040-1695b4194d.json", "deck/c041-4a9e32c795.json", "deck/c042-ad89aa1d38.json", "deck/c043-6de256335b.json", "deck/c044-4c3454b7e0.json", "deck/p000-401a8b5ee6.json", "deck/p001-f633a7c582.json", "deck/p002-9412edc0b1.json", "deck/p003-45b9dce6f1.json", "deck/p004-cd1153a313.json", "deck/p005-deb04dd767.json", "deck/p006-bf3fdae05a.json", "deck/p007-dbe9779d43.json", "deck/p008-3e1cda20d7.json", "deck/p009-a7f14be666.json", "deck/p010-7f53902920.json", "deck/p011-5110ff6893.json", "deck/p012-ad991b5362.json", "deck/p013-c14c523680.json", "deck/p014-416021e5e4.json", "deck/p015-e4a823974d.json", "deck/p016-876931243f.json", "deck/p017-a5344a51d0.json", "deck/p018-4aa6a06bfd.json", "deck/p019-214237d294.json", "deck/p020-78f1eee27a.json"];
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
