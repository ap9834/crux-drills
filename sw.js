// Crux Drills offline support (written by publish_site.py). Version: 3ed7958bba62
const SHELL = "crux-shell-3ed7958bba62";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-6b4fbc0c21.json", "deck/c001-2734c26892.json", "deck/c002-228feddaa0.json", "deck/c003-0517cb7567.json", "deck/c004-065cca0c1d.json", "deck/c005-6d710d0887.json", "deck/c006-71d3095fb2.json", "deck/c007-c8f2643392.json", "deck/c008-7e98b34858.json", "deck/c009-ae3874b731.json", "deck/c010-c730097ddc.json", "deck/c011-c75058f138.json", "deck/c012-5c2afe3dbf.json", "deck/c013-80edf05336.json", "deck/c014-b43ef6ad07.json", "deck/c015-019499a43a.json", "deck/c016-e39950b21c.json", "deck/c017-f2b6dd8626.json", "deck/c018-71d98e6d4f.json", "deck/c019-9de786ecd2.json", "deck/c020-a48efa150b.json", "deck/c021-e102619ebf.json", "deck/c022-45dec23ed0.json", "deck/c023-806ae9be52.json", "deck/c024-3ed71de5d9.json", "deck/c025-787f4575ef.json", "deck/c026-864e0947d6.json", "deck/c027-4c171428d8.json", "deck/c028-a1ec67f9db.json", "deck/c029-51c5d5c123.json", "deck/c030-bb9993ee90.json", "deck/c031-f513736dbc.json", "deck/c032-404ddfc156.json", "deck/c033-8af958a07a.json", "deck/c034-0a35b91658.json", "deck/c035-031af33959.json", "deck/c036-6458eabd7e.json", "deck/c037-072559a070.json", "deck/c038-e00785add5.json", "deck/c039-3ce2ef2f09.json", "deck/c040-90f43263a8.json", "deck/c041-0c340461d6.json", "deck/p000-63f4ac67aa.json", "deck/p001-dd2e44c60e.json", "deck/p002-3a1b24c1b6.json", "deck/p003-17f2936aed.json", "deck/p004-bba7b207ba.json", "deck/p005-3e667ea4ae.json", "deck/p006-0e2c09f6a7.json", "deck/p007-3f4480bcbb.json", "deck/p008-ca247b0cc0.json", "deck/p009-6043a17083.json", "deck/p010-341a1392be.json", "deck/p011-9806d396ff.json", "deck/p012-3ce2806e0b.json", "deck/p013-35530581b8.json", "deck/p014-63ecf5a7ae.json", "deck/p015-edc8c09fb5.json", "deck/p016-977055ad19.json", "deck/p017-10a85a9ff6.json"];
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
