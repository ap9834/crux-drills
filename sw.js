// Crux Drills offline support (written by publish_site.py). Version: 68883105ad30
const SHELL = "crux-shell-68883105ad30";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-fc9db4a320.json", "deck/c001-0d6d56b032.json", "deck/c002-0e7272d8e7.json", "deck/c003-b4a0732110.json", "deck/c004-91d8fe838e.json", "deck/c005-18b8c62b12.json", "deck/c006-376cc9671d.json", "deck/c007-d93e57f34b.json", "deck/c008-b86fb476f3.json", "deck/c009-ecf033fc1e.json", "deck/c010-71416e3c85.json", "deck/c011-832ae37631.json", "deck/c012-444ccea01a.json", "deck/c013-515b31c547.json", "deck/c014-788236574d.json", "deck/c015-5ceb35625a.json", "deck/c016-1cbda23bc8.json", "deck/c017-f7e42d4430.json", "deck/c018-03f76203c7.json", "deck/c019-25316e9220.json", "deck/c020-bf3f2f070c.json", "deck/c021-bca8c4964b.json", "deck/c022-ce784c1898.json", "deck/c023-95992f9a88.json", "deck/c024-5e74eb2add.json", "deck/c025-b09dac8aba.json", "deck/c026-9fd23ce8d5.json", "deck/c027-cc6f1bd7a0.json", "deck/c028-cf0c40e6f7.json", "deck/c029-4752782536.json", "deck/c030-519f6f4577.json", "deck/c031-70cc166dd0.json", "deck/c032-8dbd13385e.json", "deck/c033-94f317be42.json", "deck/c034-e8dc99ab10.json", "deck/c035-596d002e90.json", "deck/c036-2630d2a165.json", "deck/c037-0061567896.json", "deck/c038-07a91046be.json", "deck/c039-6779536ed1.json", "deck/c040-fc04b78656.json", "deck/c041-9bad42ce3c.json", "deck/c042-3a7cf09bab.json", "deck/c043-1cb4faa514.json", "deck/c044-a86576b0cc.json", "deck/c045-453fb2b99a.json", "deck/c046-dab2f62b95.json", "deck/c047-db7bacbf6e.json", "deck/p000-bc313f491b.json", "deck/p001-4c3b81807b.json", "deck/p002-976904f4d9.json", "deck/p003-be0a7ccd58.json", "deck/p004-0ed5a82a18.json", "deck/p005-45386764f5.json", "deck/p006-efe3f79323.json", "deck/p007-7af506062f.json", "deck/p008-e3842b248b.json", "deck/p009-f6b1cbf9ef.json", "deck/p010-f28949802a.json", "deck/p011-6ba93a1c50.json", "deck/p012-b264d96dfb.json", "deck/p013-e54cbc925d.json", "deck/p014-d4b5992b67.json", "deck/p015-5c761c07a6.json", "deck/p016-f34473329e.json", "deck/p017-194f9e25f6.json", "deck/p018-4bfc947b5e.json", "deck/p019-fa34d11ce5.json", "deck/p020-5e5bc4a3ca.json", "deck/p021-b6c3f6f453.json", "deck/p022-fcf5cc6a0d.json", "deck/p023-d5efc2b421.json"];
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
