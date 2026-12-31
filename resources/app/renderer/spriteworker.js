// Runs apart from the window (a worker): it builds and draws sprites, so a slider never waits for a picture. Asked by drawer.js.
'use strict';
var window = self, document = { addEventListener() { } }, Builder = { tx: (a) => a[0] }, MAKER = { hash: () => 1, recipes: [] }, SPR = {};      // the kits only need these to load
importScripts('makertags.js', 'shapes.js', 'spritekit.js', 'spritekit2.js', 'spritekit3.js', 'spritekit4.js', 'spritehair.js', 'spritekit5.js', 'spritekit6.js', 'spriteparts.js', 'spritetattoo.js', 'spritekit7.js', 'spritekit8.js', 'spritekit9.js', 'spritekit10.js', 'spritekit11.js', 'spritekit12.js', 'spritepose.js', 'spriteface.js', 'spriteclone.js', 'spriteshots.js', 'spritekit15.js', 'spritekit13.js', 'spritekit14.js', 'spritekit16.js');
const last = new Map();      // the last drawings built here: the same creature from another side is not built again
onmessage = (ev) => {
  const j = ev.data; if (j.ping) return postMessage({ ready: true }); if (j.pics) { for (const [src, im] of j.pics) SH.pics.set(src, im); if (!j.n) return; }
  try {
    let doc = j.doc;
    if (!doc) { const kit = KIT.get(j.kit), ds = KIT.docsOf(kit), key = JSON.stringify([j.kit, j.i, j.set, j.res]); doc = last.get(key); if (!doc) { doc = KIT.build(kit, ds.length > 1 ? kit.variant(j.res, j.i) : j.res, Object.assign({ views: ds[j.i].views }, j.set)); if (j.look) doc.look = j.look; if (last.size > 5) last.delete(last.keys().next().value); last.set(key, doc); } }
    const im = SH.render(doc, j.view, j.px, Object.assign({ base: Math.min(256, doc.size || 128) }, j.o)); postMessage({ n: j.n, w: im.w, h: im.h, data: im.data }, [im.data.buffer]);
  } catch (e) { postMessage({ n: j.n, error: e.message }); }
};
