// Crux Drills offline support (written by publish_site.py). Version: 9d9a94eb4e13
const SHELL = "crux-shell-9d9a94eb4e13";            // this version's page and index
const DECK = "crux-deck";                           // puzzle chunks: never change, shared by versions
const ENGINE_CACHE = "crux-engine-19.0.1";      // Stockfish
const SHELL_FILES = ["index.html", "deck/index.json", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CHUNKS = ["deck/c000-237645f6e6.json", "deck/c001-eb45c870de.json", "deck/c002-12f5fa7959.json", "deck/c003-2b990436e9.json", "deck/c004-ebd5be2cc3.json", "deck/c005-f43cd7e27e.json", "deck/c006-19f1fc8a44.json", "deck/c007-51487dd39f.json", "deck/c008-e14511e3c1.json", "deck/c009-515ea693f2.json", "deck/c010-01ffc8aa3a.json", "deck/c011-d79faf557f.json", "deck/c012-9487180f2f.json", "deck/c013-832dd5adb5.json", "deck/c014-fbb72095d2.json", "deck/c015-f132b04add.json", "deck/c016-9ebbe218ba.json", "deck/c017-8a282a66ec.json", "deck/c018-ad107d9848.json", "deck/c019-0236a57459.json", "deck/c020-f8c32565e5.json", "deck/c021-e080d37de4.json", "deck/c022-5ba8780059.json", "deck/c023-d49cf7024b.json", "deck/c024-cd15bb7d13.json", "deck/c025-15461da3f8.json", "deck/c026-63291ca8e6.json", "deck/c027-095286e9cb.json", "deck/c028-be06b05aa3.json", "deck/c029-3bbe1f304a.json", "deck/c030-4f947d1fa8.json", "deck/c031-7e3950b072.json", "deck/c032-e641112255.json", "deck/c033-072d30f043.json", "deck/c034-a5ef617902.json", "deck/c035-70ddab7307.json", "deck/c036-b310626e7c.json", "deck/c037-650a93c019.json", "deck/c038-0bd39abde6.json", "deck/c039-1e8437979f.json", "deck/c040-e63459b43c.json", "deck/c041-8fed43b86e.json", "deck/c042-1e365b669e.json", "deck/c043-99a0cf6091.json", "deck/c044-34ab5b2791.json", "deck/c045-9a7ba59ec4.json", "deck/c046-6529f220bf.json", "deck/c047-5a124ca8fd.json", "deck/c048-05829e0d04.json", "deck/c049-3a9c1113bc.json", "deck/c050-a2cb48dad3.json", "deck/c051-7dfc520ac5.json", "deck/c052-7a6a67c52c.json", "deck/c053-7ff2f46746.json", "deck/c054-0025157c8a.json", "deck/c055-833c6661ef.json", "deck/c056-e9c817453b.json", "deck/c057-3b67ecc773.json", "deck/c058-a6697677a0.json", "deck/c059-fe445c4f66.json", "deck/c060-1d846390a4.json", "deck/c061-6e8a47551c.json", "deck/c062-96ebbfcea4.json", "deck/c063-b845115636.json", "deck/c064-6ca840fa52.json", "deck/c065-f1684d953f.json", "deck/c066-9915bbafab.json", "deck/p000-f98cfda5d8.json", "deck/p001-a9c40bbbcc.json", "deck/p002-b1f0911b37.json", "deck/p003-4bcc581656.json", "deck/p004-dfc508fb80.json", "deck/p005-38524885f0.json", "deck/p006-cb9b09ef38.json", "deck/p007-7b9ed054f5.json", "deck/p008-31e6fb567c.json", "deck/p009-a4caa0029a.json", "deck/p010-6494a0d6c9.json", "deck/p011-e0d1bffc7b.json", "deck/p012-d377a134fb.json", "deck/p013-0c3b1facc8.json", "deck/p014-bfe5a8cc1f.json", "deck/p015-329761ce22.json", "deck/p016-1fd071adee.json", "deck/p017-880d7aa586.json", "deck/p018-cd73b9794b.json", "deck/p019-9ba06f2bba.json", "deck/p020-0bb9fca97c.json", "deck/p021-283ab8ea67.json", "deck/p022-3990906d1b.json", "deck/p023-87ae78f39d.json", "deck/p024-afeb93890c.json", "deck/p025-6c183ea411.json", "deck/p026-60a16f393e.json", "deck/p027-c4cbb7fea9.json", "deck/p028-f7463197b0.json", "deck/p029-6b39a564a5.json", "deck/p030-e40cf2837f.json", "deck/p031-447ce54e67.json", "deck/p032-d9de112b47.json", "deck/p033-451cb9bbc4.json", "deck/p034-2efc1e9ac3.json", "deck/p035-51eaf704c9.json", "deck/p036-d030278f31.json", "deck/p037-64d019f23f.json", "deck/p038-c67d3a4851.json", "deck/p039-66628e7316.json", "deck/p040-e9519d4302.json"];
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
