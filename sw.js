// Crux Drills offline support (written by publish_site.py). Version: 8deaa51193cf
const SHELL = "crux-shell-8deaa51193cf";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-d910ddfa96.json", "deck/c001-139be68277.json", "deck/c002-74864493fd.json", "deck/c003-1aaf0b1ea8.json", "deck/c004-4ff5424cfc.json", "deck/c005-8469ed6581.json", "deck/c006-624023f12a.json", "deck/c007-899ed8940d.json", "deck/c008-02542d0aa8.json", "deck/c009-e08e9c8b1f.json", "deck/c010-6f503f17f2.json", "deck/c011-044b362253.json", "deck/c012-ee07e9df3e.json", "deck/c013-ecf5062c95.json", "deck/c014-3bffad0e90.json", "deck/c015-c7ae2d5e3e.json", "deck/c016-26db92a236.json", "deck/c017-0cb5964ead.json", "deck/c018-b1f0b91a01.json", "deck/c019-bebde7c215.json", "deck/c020-f4d0bad63d.json", "deck/c021-59062fe122.json", "deck/c022-a9cb432c84.json", "deck/c023-39852e08ce.json", "deck/c024-343bdba60b.json", "deck/c025-d796208b49.json", "deck/c026-0343afe849.json", "deck/c027-f8ff6457c6.json", "deck/c028-fd0fcf36c4.json", "deck/c029-46aef7ade9.json", "deck/c030-fdcb16e550.json", "deck/c031-c2f10d3926.json", "deck/c032-3d16b3a906.json", "deck/c033-0d2f5bc655.json", "deck/c034-1175d924a8.json", "deck/c035-459672d685.json", "deck/c036-6c8c31b9cf.json", "deck/c037-81bc0f2d74.json", "deck/c038-a221c9659f.json", "deck/c039-aad5feb3ad.json", "deck/c040-225105d968.json", "deck/c041-572262b94a.json", "deck/c042-c59a41ec77.json", "deck/c043-50d49cf3be.json", "deck/c044-f0935b4d02.json", "deck/c045-e352dbf0e5.json", "deck/c046-9a8a404109.json", "deck/c047-85e4fdb22e.json", "deck/c048-3ce8fd87cf.json", "deck/c049-0970122d16.json", "deck/c050-9866ea5ed4.json", "deck/c051-99bcf058d2.json", "deck/c052-c81552b49a.json", "deck/c053-264d5524a9.json", "deck/p000-674a1fc7d8.json", "deck/p001-97e6ee8967.json", "deck/p002-ecf1641f71.json", "deck/p003-d161143c93.json", "deck/p004-9b26320134.json", "deck/p005-48f36208b6.json", "deck/p006-d63da7832d.json", "deck/p007-6bc5acbd93.json", "deck/p008-1e87ff9460.json", "deck/p009-296d1b65ed.json", "deck/p010-e12ea41430.json", "deck/p011-2b321393e1.json", "deck/p012-0339108041.json", "deck/p013-37518ddba3.json", "deck/p014-c31ed33994.json", "deck/p015-7b5fcc8f17.json", "deck/p016-b3763c8d5f.json", "deck/p017-774a47c070.json", "deck/p018-fe012939ed.json", "deck/p019-e47ba64808.json", "deck/p020-c36dc512ea.json", "deck/p021-ce3553e655.json", "deck/p022-df31902a3b.json", "deck/p023-406d2f92db.json", "deck/p024-94c561ec26.json", "deck/p025-30eae47439.json", "deck/p026-81a3e88dad.json", "deck/p027-20546e8e41.json", "deck/p028-d1d559978e.json"];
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
