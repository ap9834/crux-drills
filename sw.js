// Crux Drills offline support (written by publish_site.py). Version: 9b3b4f37f209
const SHELL = "crux-shell-9b3b4f37f209";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a2d83dce52.json", "deck/c001-ecf9c9237b.json", "deck/c002-5a372cbe4e.json", "deck/c003-4051b3e7bc.json", "deck/c004-614e452075.json", "deck/c005-044dad01d9.json", "deck/c006-b2135a3d5a.json", "deck/c007-3339d34ed9.json", "deck/c008-915bc70da8.json", "deck/c009-5bb3f0b0b1.json", "deck/c010-5a793824ac.json", "deck/c011-27e2db8ed9.json", "deck/c012-3490264073.json", "deck/c013-0870a9c167.json", "deck/c014-cb7a762061.json", "deck/c015-7a6a59c661.json", "deck/c016-bd24a30cf2.json", "deck/c017-04a109566d.json", "deck/c018-ffc599d9a1.json", "deck/c019-3499235b77.json", "deck/c020-0f5500588f.json", "deck/c021-2f7e83e8fe.json", "deck/c022-13233dd470.json", "deck/c023-f31da6c22f.json", "deck/c024-58923a1aef.json", "deck/c025-df268257f9.json", "deck/c026-4eafec387d.json", "deck/c027-29e8ec794a.json", "deck/c028-6e3cfd7b59.json", "deck/c029-6cd2d5b8ed.json", "deck/c030-b38cb31f31.json", "deck/c031-99efc64875.json", "deck/c032-9f7736d7d2.json", "deck/c033-13dd47d1d8.json", "deck/c034-0590fba4d3.json", "deck/c035-d8d49d35d8.json", "deck/c036-92ae70ccf5.json", "deck/c037-4557db1be6.json", "deck/c038-93aec11a1a.json", "deck/c039-33ad334228.json", "deck/c040-88b9abae83.json", "deck/c041-0598e70f2d.json", "deck/c042-5d10bcf3c8.json", "deck/c043-09918d403c.json", "deck/c044-cf6a7f0969.json", "deck/c045-ddb762fba6.json", "deck/c046-c09a48d15f.json", "deck/c047-2e65752a53.json", "deck/c048-cdac26782f.json", "deck/c049-a8bd323987.json", "deck/c050-b0ddc676fa.json", "deck/p000-49f51bfca0.json", "deck/p001-4c2ec91003.json", "deck/p002-6d1577f538.json", "deck/p003-ae1a259993.json", "deck/p004-9fbca584df.json", "deck/p005-e41d102d36.json", "deck/p006-a164cc74b5.json", "deck/p007-bb646444fa.json", "deck/p008-1e7ce7b025.json", "deck/p009-1d2edc6839.json", "deck/p010-92ab970b47.json", "deck/p011-86d9e126a5.json", "deck/p012-52218dd9e8.json", "deck/p013-4462dec3c4.json", "deck/p014-165cd3d30d.json", "deck/p015-e83bfb2168.json", "deck/p016-cb47a44afd.json", "deck/p017-15c84eb75a.json", "deck/p018-53d4216b23.json", "deck/p019-0edf349eb1.json", "deck/p020-1410c70774.json", "deck/p021-e54723e51f.json", "deck/p022-f6fdd0be6a.json", "deck/p023-21d057b6d2.json", "deck/p024-67cbba4b5a.json", "deck/p025-43a6b4c6c9.json"];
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
