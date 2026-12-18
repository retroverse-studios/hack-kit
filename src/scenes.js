// The page's second worker: a console with no window for each scene of the game (the title,
// the ride, a town), driven there once with the scene's presses. When the hack changes, the
// new bytes are put into each console and a few frames are drawn, so the pictures follow the
// sliders. Changes that only show when a scene begins (the time of day, say) replay the last
// part of the way in.
import { rig } from './rig.js';
import { changes } from './hack.js';

let list = null, scenes = [];

async function begin(rom) {
  scenes = [];
  for (const sc of list.scenes) {
    const s = await rig(rom, { scheme: list.scheme }), route = sc.route;
    const last = route.reduce((k, [, keys], i) => keys ? i : k, 0);   // the last press: the scene begins after it
    for (const [n, k] of route.slice(0, last)) s.run(n, k);
    const tail = s.save();
    for (const [n, k] of route.slice(last)) s.run(n, k);
    scenes.push({ sc, s, tail, rest: route.slice(last), end: s.save() });
  }
}

function show(hack, again) {
  const bytes = changes(list, hack), out = [];
  for (const x of scenes) {
    if (again) { x.tail(); for (const [at, b] of bytes) x.s.poke(at, b); for (const [n, k] of x.rest) x.s.run(n, k); x.end = x.s.save(); }
    else { x.end(); for (const [at, b] of bytes) x.s.poke(at, b); x.s.run(3); }
    out.push({ id: x.sc.id, px: x.s.img.slice(), h: x.s.H });
  }
  return out;
}

self.onmessage = async ({ data }) => {
  try {
    if (data.job === 'begin') { list = data.list; await begin(data.rom); postMessage({ id: data.id, done: show(data.hack, true) }); }
    else if (data.job === 'show') postMessage({ id: data.id, done: show(data.hack, data.again) });
  } catch (e) { postMessage({ id: data.id, error: e.message }); }
};
