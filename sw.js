// Crux Drills offline support (written by publish_site.py). Version: 5b3b44f1492b
const SHELL = "crux-shell-5b3b44f1492b";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-29d02929a7.json", "deck/c001-f9f1728457.json", "deck/c002-33915be948.json", "deck/c003-e917b1793e.json", "deck/c004-699e3e279c.json", "deck/c005-af486f165d.json", "deck/c006-70f1b33d4c.json", "deck/c007-c025c83335.json", "deck/c008-4ea4d0b300.json", "deck/c009-10481aa819.json", "deck/c010-b9af3274ce.json", "deck/c011-72b0112fa7.json", "deck/c012-3fcbafdcbe.json", "deck/c013-01bc9ed759.json", "deck/c014-991cbd0bb1.json", "deck/c015-fac500c13c.json", "deck/c016-19f835dd0c.json", "deck/c017-260164bbc6.json", "deck/c018-79ea423b32.json", "deck/c019-9bbba5a264.json", "deck/c020-7aa9d49aea.json", "deck/c021-0e641017da.json", "deck/c022-1224536ab7.json", "deck/c023-eca73071cd.json", "deck/c024-447c3cc1fe.json", "deck/c025-ea6d0ff4e9.json", "deck/c026-e75ae82b2c.json", "deck/c027-822e0f860a.json", "deck/c028-986f22e06b.json", "deck/c029-1cf8dd8d9d.json", "deck/c030-ef017547ff.json", "deck/c031-5d9e78699f.json", "deck/c032-52b02356f3.json", "deck/c033-f1f688f2ba.json", "deck/c034-82f9688afa.json", "deck/c035-c8ed7417ba.json", "deck/c036-d8a1b54397.json", "deck/c037-32552ea180.json", "deck/c038-f5271eff77.json", "deck/c039-38855e0452.json", "deck/c040-e3ee6486e8.json", "deck/c041-8ab53913e1.json", "deck/c042-3705c77478.json", "deck/c043-1e816cdc77.json", "deck/c044-00142d90e1.json", "deck/c045-8511a28d72.json", "deck/p000-92ead27741.json", "deck/p001-8a72fd033a.json", "deck/p002-03fa9df3df.json", "deck/p003-5c2c0a65e1.json", "deck/p004-5f7a1fa590.json", "deck/p005-b08808ed38.json", "deck/p006-cbc0efe049.json", "deck/p007-e5eb07f0ca.json", "deck/p008-1b3ef20587.json", "deck/p009-29748c8d9d.json", "deck/p010-3e3023e480.json", "deck/p011-7da7a4c943.json", "deck/p012-2a8f1b7605.json", "deck/p013-e973faa020.json", "deck/p014-ef17e9912b.json", "deck/p015-0bdf7e01d4.json", "deck/p016-84daa3ebda.json", "deck/p017-eacc81ae9e.json", "deck/p018-cd23d8aa59.json", "deck/p019-5824c715a2.json", "deck/p020-aba8bc0a5c.json", "deck/p021-74b3000a3a.json"];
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
