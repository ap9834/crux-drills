// Crux Drills offline support (written by publish_site.py). Version: 70f2b5b079bc
const SHELL = "crux-shell-70f2b5b079bc";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-dcc5d6a988.json", "deck/c001-8a41adf95c.json", "deck/c002-9ae9198aac.json", "deck/c003-ae064f29f3.json", "deck/c004-0cc8e6116b.json", "deck/c005-f58de32b24.json", "deck/c006-64e19a2c30.json", "deck/c007-270541d2de.json", "deck/c008-b877d09e43.json", "deck/c009-da4eba0df7.json", "deck/c010-f4dd12415f.json", "deck/c011-d689f92842.json", "deck/c012-79125f3fe6.json", "deck/c013-b9a94f53e9.json", "deck/c014-1d6e07e7cb.json", "deck/c015-c4e5a26363.json", "deck/c016-8f1de5e987.json", "deck/c017-e627dbc9f9.json", "deck/c018-ef9b055f4b.json", "deck/c019-0c6b128781.json", "deck/c020-e711f2b5ed.json", "deck/c021-b7950ba30e.json", "deck/c022-4e61f80c56.json", "deck/c023-3b1c11dea5.json", "deck/c024-f4ccb2ea5f.json", "deck/c025-715341d2c2.json", "deck/c026-ed3b238f6b.json", "deck/c027-ae16af3333.json", "deck/c028-4c6eb8d834.json", "deck/c029-5002bccb0c.json", "deck/c030-edd8db9a95.json", "deck/c031-716ba9376e.json", "deck/c032-b7d4081ef8.json", "deck/c033-1af7565fcf.json", "deck/c034-7116218498.json", "deck/c035-58662102e9.json", "deck/c036-317bc36cd2.json", "deck/c037-9f08c2c05f.json", "deck/c038-1f2101df48.json", "deck/c039-454677501d.json", "deck/c040-e96e98c47e.json", "deck/c041-495a071f5c.json", "deck/c042-3cf07838ae.json", "deck/c043-f98a49623e.json", "deck/c044-777e6948e8.json", "deck/c045-3fba984087.json", "deck/c046-606dea20f3.json", "deck/c047-2ef8758e23.json", "deck/c048-cc2123bb6d.json", "deck/c049-0a71aec8fa.json", "deck/c050-3b0a31a99d.json", "deck/c051-d23573b548.json", "deck/c052-9db5f29bad.json", "deck/c053-1bc9d8e2e7.json", "deck/c054-c09993c238.json", "deck/p000-347c67e56d.json", "deck/p001-fa1a427186.json", "deck/p002-958c47404e.json", "deck/p003-2426b2e7b8.json", "deck/p004-b549e01ba5.json", "deck/p005-f0799a7e9a.json", "deck/p006-7d88c313d3.json", "deck/p007-9811768ae2.json", "deck/p008-8a90629cb0.json", "deck/p009-088e499439.json", "deck/p010-65b2fbb04e.json", "deck/p011-51e7dfc687.json", "deck/p012-70c73c1dc3.json", "deck/p013-0326fc0fe9.json", "deck/p014-8be9e450ac.json", "deck/p015-a533c786e3.json", "deck/p016-2588fffff8.json", "deck/p017-a8ae976b10.json", "deck/p018-08b368331e.json", "deck/p019-e0bd2c5383.json", "deck/p020-69d446bb56.json", "deck/p021-9337968b05.json", "deck/p022-586f5879ce.json", "deck/p023-2ac2ab2f06.json", "deck/p024-7cd01b06d3.json", "deck/p025-b655bda77a.json", "deck/p026-45ddcd154a.json", "deck/p027-77760fc4f6.json", "deck/p028-5cb940b840.json", "deck/p029-326be10b62.json"];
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
