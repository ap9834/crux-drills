// Crux Drills offline support (written by publish_site.py). Version: d435c92ed127
const SHELL = "crux-shell-d435c92ed127";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-b73effb544.json", "deck/c001-327ea72ef8.json", "deck/c002-4fafd2c396.json", "deck/c003-40489ade87.json", "deck/c004-d168836608.json", "deck/c005-c2973f5666.json", "deck/c006-f7c3b8a3a7.json", "deck/c007-cafbf75015.json", "deck/c008-4eb73823dd.json", "deck/c009-e09a52f207.json", "deck/c010-4c361929b9.json", "deck/c011-d9246e16fc.json", "deck/c012-d77a87d77a.json", "deck/c013-3049d6f844.json", "deck/c014-c33744a583.json", "deck/c015-a155443386.json", "deck/c016-b1f6f3ab0d.json", "deck/c017-490bba6547.json", "deck/c018-1fad453e0f.json", "deck/c019-0125ccf940.json", "deck/c020-5c30ad0505.json", "deck/c021-c2b6e00f05.json", "deck/c022-baafa9fd26.json", "deck/c023-e132b11186.json", "deck/c024-9d3d60c3a5.json", "deck/c025-4a2a99527c.json", "deck/c026-6960913dec.json", "deck/c027-0fa5b49e7e.json", "deck/c028-28df611051.json", "deck/c029-61ab4d1911.json", "deck/c030-3dcd2846b9.json", "deck/c031-9b4aaaf9f5.json", "deck/c032-3b76b7f8f7.json", "deck/c033-0ac66bb582.json", "deck/c034-41c1101fda.json", "deck/c035-a9d4325ed1.json", "deck/c036-7eee89c2e4.json", "deck/c037-696c0845a0.json", "deck/c038-de145aeb11.json", "deck/c039-8874925370.json", "deck/p000-04efdd70aa.json", "deck/p001-adab26b7e2.json", "deck/p002-db7e71e55f.json", "deck/p003-c1e29d1b43.json", "deck/p004-ca1464fdd5.json", "deck/p005-ad9baea6ad.json", "deck/p006-afc2797437.json", "deck/p007-504f38513b.json", "deck/p008-94a1fb6bae.json", "deck/p009-1a4fc39f19.json", "deck/p010-a2b379cf4c.json", "deck/p011-6b0d5d3c45.json", "deck/p012-b5e3b26998.json", "deck/p013-b149948b8e.json", "deck/p014-147792da0f.json", "deck/p015-8a7ff253bd.json"];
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
