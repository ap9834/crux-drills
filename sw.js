// Crux Drills offline support (written by publish_site.py). Version: 0330a7539369
const SHELL = "crux-shell-0330a7539369";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-9e474c07a9.json", "deck/c001-9872921677.json", "deck/c002-4682fdc053.json", "deck/c003-025692be75.json", "deck/c004-29afc1d7e9.json", "deck/c005-16b78efb7c.json", "deck/c006-7ab8490ae5.json", "deck/c007-5c5eb11a23.json", "deck/c008-7b13ad70b9.json", "deck/c009-84cc0eaa55.json", "deck/c010-8619257a17.json", "deck/c011-e6db79f621.json", "deck/c012-e6f31a5812.json", "deck/c013-fc0560e6a2.json", "deck/c014-3e33b2dfa8.json", "deck/c015-9137fd0ec2.json", "deck/c016-39c3b29636.json", "deck/c017-64092ee8bb.json", "deck/c018-f32b3392a2.json", "deck/c019-ebbc67e886.json", "deck/c020-7a4f4732bc.json", "deck/c021-5cf021d435.json", "deck/c022-6ac184b1b5.json", "deck/c023-294fe8e4ae.json", "deck/c024-d0b9bde8d1.json", "deck/c025-0cf3bb899c.json", "deck/c026-8ccb52b89d.json", "deck/c027-0fab22d49b.json", "deck/c028-3f5c03d6b5.json", "deck/c029-fdd228495f.json", "deck/c030-7b06a27bf4.json", "deck/c031-8bf15aaf2d.json", "deck/c032-6bfc8ed30a.json", "deck/c033-bd0402e15e.json", "deck/c034-b74c5e1d14.json", "deck/c035-2f1245e652.json", "deck/p000-692aecf3e6.json", "deck/p001-5be544eb82.json", "deck/p002-47f35b25ec.json", "deck/p003-0cf0b242c3.json", "deck/p004-5c76b59b5d.json", "deck/p005-b4c7a4c5b6.json", "deck/p006-d733592d80.json", "deck/p007-da163305a8.json", "deck/p008-dc892aa9da.json", "deck/p009-fb04ebc9a3.json", "deck/p010-28dd9674b3.json", "deck/p011-3c3e84f450.json", "deck/p012-86b849a1fd.json"];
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
