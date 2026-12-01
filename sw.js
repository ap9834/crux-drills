// Crux Drills offline support (written by publish_site.py). Version: d1c7a9f39cb1
const SHELL = "crux-shell-d1c7a9f39cb1";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b24701a065.json", "deck/c001-ad45073d16.json", "deck/c002-f23a8ad84e.json", "deck/c003-a4b9a9c0da.json", "deck/c004-6288e64c1f.json", "deck/c005-0ae28ade60.json", "deck/c006-4d63c32d55.json", "deck/c007-1bef31e4be.json", "deck/c008-c33972c57e.json", "deck/c009-42896a6589.json", "deck/c010-d77a6d701e.json", "deck/c011-3fbf4cbe72.json", "deck/c012-56238188fe.json", "deck/c013-eac1b74217.json", "deck/c014-7def416c0d.json", "deck/c015-f1f96f76d4.json", "deck/c016-cbac9c83b3.json", "deck/c017-8ae5e2fe42.json", "deck/c018-d7d8ac92b8.json", "deck/c019-02b955cf74.json", "deck/c020-2c3cfc0c79.json", "deck/c021-7c3f24e9c9.json", "deck/c022-3c2fecacd6.json", "deck/c023-4ac83ae6ef.json", "deck/c024-a13f2276d5.json", "deck/c025-af5632741e.json", "deck/c026-4fb95d0653.json", "deck/c027-ae7355abea.json", "deck/c028-a397ccd019.json", "deck/c029-b713096f38.json", "deck/c030-92ac32b899.json", "deck/c031-f25c7dc796.json", "deck/c032-698d041394.json", "deck/c033-0696b4dcfa.json", "deck/c034-7ad48b8dc1.json", "deck/c035-8033888e20.json", "deck/c036-0240ae5e73.json", "deck/p000-7118445396.json", "deck/p001-211fcac162.json", "deck/p002-d4d274b7a3.json", "deck/p003-1991da8cc1.json", "deck/p004-bd51832001.json", "deck/p005-5dd344e1b6.json", "deck/p006-5104ecac9e.json", "deck/p007-4879a44c1d.json", "deck/p008-7fb0906d8d.json", "deck/p009-c3f1dc57ad.json", "deck/p010-dcf04ed139.json", "deck/p011-8cba549e9b.json", "deck/p012-bafd0c4d26.json", "deck/p013-abda6191b7.json"];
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
