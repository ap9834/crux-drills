// Crux Drills offline support (written by publish_site.py). Version: 20f771d0b906
const SHELL = "crux-shell-20f771d0b906";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-23ccfd38b2.json", "deck/c001-dc6612b21b.json", "deck/c002-525c29458e.json", "deck/c003-531ca79315.json", "deck/c004-5057ef4f7d.json", "deck/c005-0f432f1616.json", "deck/c006-9dff8a06a2.json", "deck/c007-6078192758.json", "deck/c008-5815e38303.json", "deck/c009-d1849694e0.json", "deck/c010-e6a556657f.json", "deck/c011-95f28ea27a.json", "deck/c012-8324be67ab.json", "deck/c013-a6c3f9b339.json", "deck/c014-9d01b7e785.json", "deck/c015-58cca0e796.json", "deck/c016-3132684455.json", "deck/c017-530e5d99c6.json", "deck/c018-0fe5cbcdb1.json", "deck/c019-68c2932ac9.json", "deck/c020-e5a8eb379d.json", "deck/c021-ba18f4c217.json", "deck/c022-46f6d87750.json", "deck/c023-4fab5ef7a3.json", "deck/c024-a34295310e.json", "deck/c025-52c2e0fa09.json", "deck/c026-4accbf9271.json", "deck/c027-bc5dd6d498.json", "deck/c028-ac70e5f1da.json", "deck/c029-03c6e4d09a.json", "deck/c030-e8f3390527.json", "deck/c031-1f7238a289.json", "deck/c032-c1c618d87a.json", "deck/c033-6dd6defbcd.json", "deck/c034-7c1e95a61a.json", "deck/c035-2cd7225937.json", "deck/c036-0780c500ac.json", "deck/c037-2cac486559.json", "deck/c038-d783bd4c54.json", "deck/c039-0c3aabbae6.json", "deck/c040-51d6b619ae.json", "deck/c041-2ad6fd65ce.json", "deck/c042-81e91dc390.json", "deck/c043-57d312e1db.json", "deck/c044-5647b6ff95.json", "deck/c045-4a72741f35.json", "deck/c046-0f196c8f2e.json", "deck/c047-a9959e4db7.json", "deck/p000-7b844abb20.json", "deck/p001-667ffbb8eb.json", "deck/p002-73746a3c7b.json", "deck/p003-be0a7ccd58.json", "deck/p004-1da726e48e.json", "deck/p005-2053adb0f4.json", "deck/p006-830ec07df4.json", "deck/p007-3add894c91.json", "deck/p008-e5cc278079.json", "deck/p009-405f7d5b5d.json", "deck/p010-4dce2691a4.json", "deck/p011-beffeda9db.json", "deck/p012-b43badf92d.json", "deck/p013-e7d7c846a0.json", "deck/p014-f4f4def32a.json", "deck/p015-1c8f1ccc33.json", "deck/p016-f34473329e.json", "deck/p017-4917f5a636.json", "deck/p018-1db082a9c8.json", "deck/p019-c7aa1a8c47.json", "deck/p020-cd6f6f74a7.json", "deck/p021-c63224342a.json", "deck/p022-015e2efd7e.json", "deck/p023-f9e61a9cdd.json"];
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
