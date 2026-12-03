// Crux Drills offline support (written by publish_site.py). Version: aec5a5dcb511
const SHELL = "crux-shell-aec5a5dcb511";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a461f48ac3.json", "deck/c001-79a99da3d4.json", "deck/c002-c6ae96d0f8.json", "deck/c003-18fc290d8c.json", "deck/c004-cc6499f412.json", "deck/c005-2e44f764de.json", "deck/c006-974f612cf0.json", "deck/c007-e343f51ebb.json", "deck/c008-fad8bc0ff1.json", "deck/c009-f95fd3f5b0.json", "deck/c010-cd6c15163c.json", "deck/c011-91dcb8dd02.json", "deck/c012-1a714c707a.json", "deck/c013-de7166340a.json", "deck/c014-67aead838a.json", "deck/c015-a25f44ad3f.json", "deck/c016-cd3de6409c.json", "deck/c017-c39dd0352f.json", "deck/c018-4c71bf5c64.json", "deck/c019-b59a567028.json", "deck/c020-c63601099a.json", "deck/c021-286d0ac189.json", "deck/c022-b2a2854de2.json", "deck/c023-d53b5899f1.json", "deck/c024-004d0591ac.json", "deck/c025-6dd078e5ed.json", "deck/c026-4c454e833f.json", "deck/c027-4e9f0445e0.json", "deck/c028-644e0e1169.json", "deck/c029-5a78aa6b56.json", "deck/c030-6c91dc303f.json", "deck/c031-e12bfcc1ef.json", "deck/c032-e4d7d46d4d.json", "deck/c033-ba7f4c4659.json", "deck/c034-75f5dceea7.json", "deck/c035-5a5d02e1e9.json", "deck/c036-d41664e2a5.json", "deck/c037-ec12921e4f.json", "deck/c038-c924a1a490.json", "deck/c039-6f7b59487e.json", "deck/c040-ececa2830b.json", "deck/c041-7e11faa41a.json", "deck/c042-f70b5b5b83.json", "deck/c043-7c12edbc38.json", "deck/c044-7eefaea66a.json", "deck/c045-0860adcca9.json", "deck/c046-186df2951a.json", "deck/c047-65bbeabc54.json", "deck/c048-801c1783a6.json", "deck/p000-5aa136a81b.json", "deck/p001-ef0bf99f05.json", "deck/p002-9f8902ed32.json", "deck/p003-cb188c26db.json", "deck/p004-332b8f0f82.json", "deck/p005-0e8c4260d2.json", "deck/p006-1f64f75808.json", "deck/p007-24cc9cc5ce.json", "deck/p008-75457f11f5.json", "deck/p009-8f980247b6.json", "deck/p010-a07ee60839.json", "deck/p011-7bb5646cbf.json", "deck/p012-6483443d6e.json", "deck/p013-d816b70ad4.json", "deck/p014-bfc158cad4.json", "deck/p015-cec43708e4.json", "deck/p016-db4f253be4.json", "deck/p017-08a5d0f6bc.json", "deck/p018-4a543774df.json", "deck/p019-45a5346a36.json", "deck/p020-71c7627d13.json", "deck/p021-844d22962b.json", "deck/p022-00fec3d5bc.json", "deck/p023-25d71c4919.json", "deck/p024-78305d8194.json"];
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
