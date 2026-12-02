// Crux Drills offline support (written by publish_site.py). Version: 944db685bf0e
const SHELL = "crux-shell-944db685bf0e";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-5091bca44a.json", "deck/c001-6d6267eecb.json", "deck/c002-ca47993e68.json", "deck/c003-cf823e5041.json", "deck/c004-9615fb7452.json", "deck/c005-6987064174.json", "deck/c006-6974da0a42.json", "deck/c007-9eebaea0f6.json", "deck/c008-a879638d61.json", "deck/c009-c2b078d2af.json", "deck/c010-3929b3769e.json", "deck/c011-0d31b75da3.json", "deck/c012-6beafe19c8.json", "deck/c013-71f5792309.json", "deck/c014-2f12b19490.json", "deck/c015-6a4333a527.json", "deck/c016-b5d676cfe9.json", "deck/c017-45fc22f90e.json", "deck/c018-b19f48f668.json", "deck/c019-83e763e1f3.json", "deck/c020-a7d72fb18a.json", "deck/c021-110184b38a.json", "deck/c022-b10bc33e8b.json", "deck/c023-bc61ae6f69.json", "deck/c024-3552fcab8b.json", "deck/c025-c1d0f01a28.json", "deck/c026-662b4c312c.json", "deck/c027-b5ebf6da1e.json", "deck/c028-a6e4407cda.json", "deck/c029-70ad3434ca.json", "deck/c030-a3b60338c0.json", "deck/c031-d57b39f95c.json", "deck/c032-b007552237.json", "deck/c033-76a7a93761.json", "deck/c034-1178ea0c59.json", "deck/c035-e20c066f2e.json", "deck/c036-93d455fcee.json", "deck/c037-5590bc6b04.json", "deck/c038-0c17354fea.json", "deck/c039-3b89578077.json", "deck/c040-af54a4c5b1.json", "deck/c041-8ca62babfd.json", "deck/p000-63f4ac67aa.json", "deck/p001-5443b71bf0.json", "deck/p002-ff7a03240d.json", "deck/p003-6cd49b7d84.json", "deck/p004-2be1901edc.json", "deck/p005-b565f40092.json", "deck/p006-86dc0f27b4.json", "deck/p007-88f296837f.json", "deck/p008-b5819c4dbf.json", "deck/p009-ea3141b9fe.json", "deck/p010-b92715131d.json", "deck/p011-9806d396ff.json", "deck/p012-3bd570a6aa.json", "deck/p013-5bee93e747.json", "deck/p014-b6826d51d2.json", "deck/p015-70271147a8.json", "deck/p016-246087697d.json", "deck/p017-78e2a680c8.json"];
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
