// Crux Drills offline support (written by publish_site.py). Version: f913d9da2cfd
const SHELL = "crux-shell-f913d9da2cfd";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-85db627eaa.json", "deck/c001-f517559dc1.json", "deck/c002-5d4c900028.json", "deck/c003-7732f61a1b.json", "deck/c004-61a48869b5.json", "deck/c005-4762670a34.json", "deck/c006-35003a4ec1.json", "deck/c007-b32870179a.json", "deck/c008-73663191de.json", "deck/c009-581f80975f.json", "deck/c010-368c14ec6f.json", "deck/c011-d3b96e44b4.json", "deck/c012-16e0579dbc.json", "deck/c013-3460a26a07.json", "deck/c014-cbd4765676.json", "deck/c015-b25642ca7c.json", "deck/c016-5588259d3f.json", "deck/c017-724e8192a7.json", "deck/c018-d2720f624f.json", "deck/c019-fac87a7e2f.json", "deck/c020-c5bb23ef3b.json", "deck/c021-f484bda42a.json", "deck/c022-f58e3e01f3.json", "deck/c023-04e15b9404.json", "deck/c024-b9eaadfa54.json", "deck/c025-3214540689.json", "deck/c026-de49acc8f0.json", "deck/c027-5bf69ed329.json", "deck/c028-f386dcfd20.json", "deck/c029-ed8d9cb10a.json", "deck/c030-b77973862d.json", "deck/c031-1d225c4a6b.json", "deck/c032-3b2db3fc23.json", "deck/c033-d821533601.json", "deck/c034-4bd30a089f.json", "deck/c035-581b08cd28.json", "deck/c036-c9c1114624.json", "deck/c037-29ae5d472d.json", "deck/c038-2626dc5dad.json", "deck/c039-b981fb64c7.json", "deck/c040-6d0b42825f.json", "deck/c041-fa3a1076c0.json", "deck/c042-7bdccae6a5.json", "deck/c043-3d5e4d5c95.json", "deck/c044-9d6da1cf5e.json", "deck/c045-445dea3ffd.json", "deck/c046-c0d79f2d00.json", "deck/c047-c68397768a.json", "deck/c048-c998135529.json", "deck/c049-70f4ed0742.json", "deck/c050-1a47a764fd.json", "deck/c051-d73ab8b6e5.json", "deck/c052-f6d23719a9.json", "deck/c053-e368b60b48.json", "deck/c054-8262518dc8.json", "deck/c055-d3d3b13ad4.json", "deck/c056-ff062d4e18.json", "deck/c057-cd6e1e76d2.json", "deck/c058-def5efb633.json", "deck/c059-bf49028459.json", "deck/c060-f5d430b3f7.json", "deck/c061-04bd7046f3.json", "deck/c062-bd5fc664dd.json", "deck/c063-88d9f1c97a.json", "deck/c064-e52f6de6c2.json", "deck/c065-3c3e9943e5.json", "deck/c066-975f550e5b.json", "deck/c067-8ac3c16eca.json", "deck/p000-7f9ed4e771.json", "deck/p001-47ad679bde.json", "deck/p002-f835cda0cd.json", "deck/p003-42747532cb.json", "deck/p004-44c3977dbd.json", "deck/p005-46a306450a.json", "deck/p006-f7d631f66b.json", "deck/p007-f3261d2508.json", "deck/p008-0c592df1ac.json", "deck/p009-fa9d53eb55.json", "deck/p010-fd79ecb7a8.json", "deck/p011-e2e4d8b810.json", "deck/p012-9d49ddec4d.json", "deck/p013-02561b4416.json", "deck/p014-5371aa368c.json", "deck/p015-db9e15716e.json", "deck/p016-0d8464f07b.json", "deck/p017-871bfd3498.json", "deck/p018-c4d6a90317.json", "deck/p019-0f9a484ad8.json", "deck/p020-cdb0f299c0.json", "deck/p021-2c3e72662d.json", "deck/p022-3c2d687b65.json", "deck/p023-6dac30a715.json", "deck/p024-16c68b4ec6.json", "deck/p025-6507012a95.json", "deck/p026-fc9fa15ed0.json", "deck/p027-107a8426a1.json", "deck/p028-f0a64b330c.json", "deck/p029-bd6e9a63a7.json", "deck/p030-3f44039aa3.json", "deck/p031-2c6b8ca212.json", "deck/p032-926210c064.json", "deck/p033-df0df21ed6.json", "deck/p034-efb15cc1cb.json", "deck/p035-1b35bbab4d.json", "deck/p036-318f3490a9.json", "deck/p037-5fd901738e.json", "deck/p038-c67d3a4851.json", "deck/p039-aab7319ba5.json", "deck/p040-af289bef93.json"];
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
