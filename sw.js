// Crux Drills offline support (written by publish_site.py). Version: 6c431079d947
const SHELL = "crux-shell-6c431079d947";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-f5e28640d7.json", "deck/c001-7518e2e053.json", "deck/c002-d01d9e27bb.json", "deck/c003-38cfc25fba.json", "deck/c004-89a8e42cd3.json", "deck/c005-25cd0f1c92.json", "deck/c006-52192fa5fe.json", "deck/c007-ce61b76159.json", "deck/c008-a6d1a9e9c2.json", "deck/c009-fbddeb66ff.json", "deck/c010-063dede8c3.json", "deck/c011-4a8772b7f4.json", "deck/c012-14c787f358.json", "deck/c013-9580b582f3.json", "deck/c014-c98b2ac79e.json", "deck/c015-0176579e43.json", "deck/c016-a3e2c5e235.json", "deck/c017-51d5fdb802.json", "deck/c018-85cad7ad70.json", "deck/c019-4dbdae9b0b.json", "deck/c020-c277030f3f.json", "deck/c021-b20f862e30.json", "deck/c022-b18d4fcbaf.json", "deck/c023-8f06ddca99.json", "deck/c024-326892ed0a.json", "deck/c025-17b1ee244f.json", "deck/c026-a83f98fed7.json", "deck/c027-6dfc27ddc9.json", "deck/c028-c715e723d7.json", "deck/c029-53558b5e43.json", "deck/c030-548a6a362d.json", "deck/c031-1dd63985fd.json", "deck/c032-f477ed9a71.json", "deck/c033-86c6d46899.json", "deck/c034-12b27765f8.json", "deck/c035-1afe52160c.json", "deck/c036-f7ebb8e414.json", "deck/c037-45c8fa021f.json", "deck/c038-99cacee628.json", "deck/p000-831c86846d.json", "deck/p001-47badd17c4.json", "deck/p002-e3ad402d1d.json", "deck/p003-470e6de894.json", "deck/p004-cd0752c47d.json", "deck/p005-7564b10ffa.json", "deck/p006-5e7b0050cf.json", "deck/p007-7b12dfab3b.json", "deck/p008-411bc0d6ec.json", "deck/p009-1af94173d8.json", "deck/p010-0b996d469b.json", "deck/p011-1b2569273c.json", "deck/p012-5ba62191b9.json", "deck/p013-5027d89f64.json", "deck/p014-9d29d04046.json", "deck/p015-d231bb1d71.json"];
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
