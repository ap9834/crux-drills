// Crux Drills offline support (written by publish_site.py). Version: 36ec92c21cc5
const SHELL = "crux-shell-36ec92c21cc5";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ceea5510d5.json", "deck/c001-c4313f20e8.json", "deck/c002-5c26ddab46.json", "deck/c003-3e0559890a.json", "deck/c004-65ab0baa55.json", "deck/c005-53b0824451.json", "deck/c006-0ac89bc49c.json", "deck/c007-9a5f1c6613.json", "deck/c008-af07ae5745.json", "deck/c009-f8adc2c557.json", "deck/c010-a39baeff8d.json", "deck/c011-7e92e9c3fa.json", "deck/c012-dc86aec954.json", "deck/c013-e1dff9d791.json", "deck/c014-25c64346ca.json", "deck/c015-d140458eec.json", "deck/c016-93b7d55ffb.json", "deck/c017-125af0a3df.json", "deck/c018-1b5a775847.json", "deck/c019-711c716242.json", "deck/c020-2f3f017e75.json", "deck/c021-abfa5032d1.json", "deck/c022-c442ab79cf.json", "deck/c023-a07a9254f1.json", "deck/c024-f07a80a0eb.json", "deck/c025-fd6c623bc6.json", "deck/c026-5fc2cd7198.json", "deck/c027-2f53af9ba0.json", "deck/c028-be22314017.json", "deck/c029-1e1ed805c8.json", "deck/c030-3ef2edcca2.json", "deck/c031-ce3582325a.json", "deck/c032-8c01aad424.json", "deck/c033-135457276f.json", "deck/c034-01d0b8c3f8.json", "deck/c035-5f97c7db38.json", "deck/c036-356ad74d10.json", "deck/c037-4c38e3ca94.json", "deck/c038-66fbc5b392.json", "deck/c039-84e829539a.json", "deck/c040-a6416bb46b.json", "deck/c041-1dc29baa1c.json", "deck/c042-514cd57c7b.json", "deck/c043-35a03c39ff.json", "deck/c044-e88fb7f171.json", "deck/c045-93140fc541.json", "deck/c046-5cdae663d7.json", "deck/c047-2713280afe.json", "deck/c048-c724e857cc.json", "deck/c049-8528014c71.json", "deck/c050-b67c797c70.json", "deck/c051-63f9798ede.json", "deck/c052-b4eb891bcc.json", "deck/c053-13354a78ac.json", "deck/c054-061d55f482.json", "deck/c055-2beefdcc03.json", "deck/c056-c34e1a9651.json", "deck/c057-9805498008.json", "deck/c058-7c5b141f86.json", "deck/c059-cabc56b971.json", "deck/c060-bdabcbd7ef.json", "deck/p000-2e13f279b0.json", "deck/p001-f0a6670b3a.json", "deck/p002-37a33a4b54.json", "deck/p003-37b96d68a1.json", "deck/p004-1cac822954.json", "deck/p005-03b4cca151.json", "deck/p006-b9ec70814b.json", "deck/p007-818317712e.json", "deck/p008-8de9e95ef8.json", "deck/p009-b614d1e21b.json", "deck/p010-ee82c6fa33.json", "deck/p011-c5e59815e3.json", "deck/p012-84e0b41d20.json", "deck/p013-3969696a0a.json", "deck/p014-51c007a58f.json", "deck/p015-50a9edead4.json", "deck/p016-6d99b17c61.json", "deck/p017-f3df2753be.json", "deck/p018-fda9a863c6.json", "deck/p019-d350fda618.json", "deck/p020-04b3394653.json", "deck/p021-33dda80204.json", "deck/p022-58c613c5d3.json", "deck/p023-50bd09a1a7.json", "deck/p024-7e1d6a1999.json", "deck/p025-36175ac66d.json", "deck/p026-814c391dfd.json", "deck/p027-42092a8ce9.json", "deck/p028-490cf0830a.json", "deck/p029-8a6d49d240.json", "deck/p030-6a9a6a9bd8.json", "deck/p031-6721a20cec.json", "deck/p032-6916fb793b.json", "deck/p033-5e328274eb.json", "deck/p034-eb7238825f.json", "deck/p035-1090e0a5df.json"];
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
