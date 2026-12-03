// Crux Drills offline support (written by publish_site.py). Version: 8bde52355c52
const SHELL = "crux-shell-8bde52355c52";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-a3dd4174fd.json", "deck/c001-5eab1cafbe.json", "deck/c002-68934685d2.json", "deck/c003-13c5d6b8b4.json", "deck/c004-8e50699b7d.json", "deck/c005-f953964704.json", "deck/c006-e3ce42920a.json", "deck/c007-d98f200f54.json", "deck/c008-8c8e576257.json", "deck/c009-bbce11a4b8.json", "deck/c010-6aaff6d3b5.json", "deck/c011-73e8fcd65a.json", "deck/c012-70e7770b2c.json", "deck/c013-750e37bedd.json", "deck/c014-b84dbf7aa2.json", "deck/c015-e8e8fabccb.json", "deck/c016-81e0baa6c0.json", "deck/c017-e824ee7737.json", "deck/c018-3b1e2f48aa.json", "deck/c019-9ad55b133f.json", "deck/c020-86ec035991.json", "deck/c021-67f2ed1e18.json", "deck/c022-87d606be6e.json", "deck/c023-acd4099f29.json", "deck/c024-9c1dbe1a9b.json", "deck/c025-614dbac1ae.json", "deck/c026-b38a0ceaad.json", "deck/c027-8e0af3a2c0.json", "deck/c028-4c63710c22.json", "deck/c029-0a432ac5a3.json", "deck/c030-9bc8f8bf85.json", "deck/c031-cc9eceda53.json", "deck/c032-da20af3506.json", "deck/c033-36b00384a8.json", "deck/c034-eed32af214.json", "deck/c035-04e14a09d7.json", "deck/c036-14bbfa2d19.json", "deck/c037-5b51878fcb.json", "deck/c038-735ecee3ba.json", "deck/c039-fbd393a00a.json", "deck/c040-d59623f3e9.json", "deck/c041-13aa7a9570.json", "deck/c042-fa7aebb65d.json", "deck/c043-360bbdbffe.json", "deck/c044-fb61c5c1b4.json", "deck/c045-36b208951a.json", "deck/c046-9bbb9a0967.json", "deck/c047-98bdf89457.json", "deck/p000-9233223fb6.json", "deck/p001-d7f6ee159b.json", "deck/p002-df5ef7bec5.json", "deck/p003-25b98c45ee.json", "deck/p004-205dbaa7d5.json", "deck/p005-36ca616310.json", "deck/p006-fde5e1c190.json", "deck/p007-115c5e201a.json", "deck/p008-0f0c7a4dfb.json", "deck/p009-6a042413eb.json", "deck/p010-e91f58497e.json", "deck/p011-99d77ff234.json", "deck/p012-bc25846848.json", "deck/p013-014c845e9d.json", "deck/p014-a29281c491.json", "deck/p015-cc4a6ea352.json", "deck/p016-ae5a81fdef.json", "deck/p017-b164d5b68c.json", "deck/p018-290f66c7c2.json", "deck/p019-8fe058f84e.json", "deck/p020-6bdb771a3c.json", "deck/p021-a727fa4086.json", "deck/p022-cfae8fcf92.json"];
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
