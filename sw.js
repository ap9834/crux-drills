// Crux Drills offline support (written by publish_site.py). Version: d08508ee084d
const SHELL = "crux-shell-d08508ee084d";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-4c12c8a811.json", "deck/c001-1117418263.json", "deck/c002-223fa744ff.json", "deck/c003-265fbccf62.json", "deck/c004-df87e24fb2.json", "deck/c005-464e73e728.json", "deck/c006-b6799b1129.json", "deck/c007-d5fa5f0331.json", "deck/c008-2984aba6f4.json", "deck/c009-53a3f03ea2.json", "deck/c010-9d8b28e525.json", "deck/c011-8310c146d2.json", "deck/c012-d42143e81d.json", "deck/c013-7b54e55b29.json", "deck/c014-7f46022367.json", "deck/c015-0e62bb8f04.json", "deck/c016-ff018e3aed.json", "deck/c017-c6c878cb5d.json", "deck/c018-21078097a7.json", "deck/c019-0b136b6325.json", "deck/c020-1aba238df4.json", "deck/c021-28d04b87d3.json", "deck/c022-8454d4690f.json", "deck/c023-21ca22b897.json", "deck/c024-28ba00ca65.json", "deck/c025-b30c381a36.json", "deck/c026-de303e4d8e.json", "deck/c027-a919254554.json", "deck/c028-4050237b91.json", "deck/c029-ddead228d9.json", "deck/c030-63e6b47e25.json", "deck/c031-d402c8309f.json", "deck/c032-2f1ee00740.json", "deck/c033-bfd85372bb.json", "deck/c034-2004138088.json", "deck/c035-89ac6357d1.json", "deck/c036-b0add3fc2e.json", "deck/c037-7c51bc6a9a.json", "deck/c038-8036bc9ad5.json", "deck/c039-aa37a24122.json", "deck/c040-89f688d4c9.json", "deck/c041-acf17aba26.json", "deck/c042-99de2abf18.json", "deck/c043-f0cea7da58.json", "deck/c044-df9e6fa008.json", "deck/c045-720d39b584.json", "deck/c046-46e07696c5.json", "deck/c047-5e0899bdd4.json", "deck/p000-42020992af.json", "deck/p001-49a83ecbf4.json", "deck/p002-8cfe0d74a5.json", "deck/p003-196ac495ec.json", "deck/p004-e1c3a45112.json", "deck/p005-b8d634b1ee.json", "deck/p006-ecfcd0a399.json", "deck/p007-7ac2dcc6f0.json", "deck/p008-cf8e3601e6.json", "deck/p009-45d80e5ae9.json", "deck/p010-a599af26b8.json", "deck/p011-55c13ed7b7.json", "deck/p012-57b351c745.json", "deck/p013-49c9c13600.json", "deck/p014-ad1f229105.json", "deck/p015-e7dd1715a2.json", "deck/p016-540401ae55.json", "deck/p017-6885f8a3e9.json", "deck/p018-2220f56f96.json", "deck/p019-3dba74f24d.json", "deck/p020-a1346726a9.json", "deck/p021-83b753ae24.json", "deck/p022-829e5841ea.json"];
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
