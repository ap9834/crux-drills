// Crux Drills offline support (written by publish_site.py). Version: 9dd2c1627d05
const SHELL = "crux-shell-9dd2c1627d05";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-ef16dc0a9a.json", "deck/c001-5a20b48b2e.json", "deck/c002-a543b824d7.json", "deck/c003-1f4ec3ce44.json", "deck/c004-0b8e724c50.json", "deck/c005-deea821192.json", "deck/c006-a131cd10f4.json", "deck/c007-f100881838.json", "deck/c008-71c2efb66f.json", "deck/c009-c75cab3d9a.json", "deck/c010-a05f41d094.json", "deck/c011-f1bdfebfd7.json", "deck/c012-611316775b.json", "deck/c013-3e321d3fa2.json", "deck/c014-1dae339184.json", "deck/c015-184caf6592.json", "deck/c016-86df609e46.json", "deck/c017-6a893a3b73.json", "deck/c018-2e7240610f.json", "deck/c019-29612644f1.json", "deck/c020-c538b22ee2.json", "deck/c021-a62afb9d8a.json", "deck/c022-be131c7c09.json", "deck/c023-43ac950144.json", "deck/c024-8bfb1ad4c3.json", "deck/c025-6e28580d90.json", "deck/c026-ba4aa05edd.json", "deck/c027-4c5be4e4fe.json", "deck/c028-5fc8db4516.json", "deck/c029-8e318effae.json", "deck/c030-556c3565d2.json", "deck/c031-405a5c754e.json", "deck/c032-16b6bed637.json", "deck/c033-dd6f4e3efb.json", "deck/c034-55fae6c034.json", "deck/c035-611adc667c.json", "deck/c036-fde82ce1f1.json", "deck/c037-111c393dbd.json", "deck/c038-965e20e3e8.json", "deck/c039-3d8b587068.json", "deck/c040-e6e6f97cea.json", "deck/c041-d358a0f482.json", "deck/c042-c0d81b3031.json", "deck/c043-faded29963.json", "deck/c044-81b8535cd5.json", "deck/c045-cfa10ff417.json", "deck/c046-2e2adba333.json", "deck/c047-8dd3ed3994.json", "deck/c048-1263146b03.json", "deck/c049-7b601b5843.json", "deck/c050-b4ced42869.json", "deck/p000-e37ef5b7ab.json", "deck/p001-4ad16e17ac.json", "deck/p002-4e0810f7bf.json", "deck/p003-eb15ebfd74.json", "deck/p004-65c4421372.json", "deck/p005-afc30746b1.json", "deck/p006-9aed60fdbf.json", "deck/p007-2e77fe6c0e.json", "deck/p008-489d4f1ce1.json", "deck/p009-62c0b8d3c7.json", "deck/p010-b449dd83e6.json", "deck/p011-39bed770bc.json", "deck/p012-b6aaa74b5a.json", "deck/p013-245bdb1e19.json", "deck/p014-6e1b0c6bda.json", "deck/p015-69e9c694b1.json", "deck/p016-4b61ab88d8.json", "deck/p017-11c7f04c47.json", "deck/p018-7e15dbb7ff.json", "deck/p019-d691b4ccca.json", "deck/p020-a0bad3ce2b.json", "deck/p021-fbb47a0050.json", "deck/p022-2812adf1a5.json", "deck/p023-2a2b940c92.json", "deck/p024-90d000fa41.json", "deck/p025-2175fa0eb2.json"];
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
