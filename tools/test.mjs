// node tools/test.mjs [game] [--pictures folder]
// Plays each ready-made look, and some mixed hacks, beside the game as shipped, with the same
// presses of the joystick, and checks that:
//   - nothing crashes, and every frame has as many lines as the shipped game's frame
//   - each scene's picture changes when its colours do
//   - a hack survives being turned into a link and back
//   - a ROM that is not the one in the list is refused
import fs from 'node:fs';
const { rig, W } = await import('../build/rig.mjs');
const { png } = await import('./png.mjs');
const H = await import('../build/hack.mjs');

const id = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'last-spur';
const p = process.argv.indexOf('--pictures'), pictures = p > 0 ? process.argv[p + 1] : null;
const list = JSON.parse(fs.readFileSync(`site/games/${id}/hacks.json`, 'utf8'));
const rom = new Uint8Array(fs.readFileSync(`site/games/${id}/${list.file}`));
let failed = 0;
const fail = (m) => { failed++; console.log('FAIL', m); };

// The same presses every time: into the game, then wander, with SELECT for the map now and then.
const presses = [];
for (const [n, k] of list.scenes.at(-1).route) presses.push([n, k]);
let r = 7; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let i = 0; i < 60; i++) presses.push([20 + Math.floor(rnd() * 60), ['U', 'L', 'R', 'D', 'F', '', 'UL', 'UR', 'S', ''][Math.floor(rnd() * 10)]], [6, '']);

async function play(bytes) {
  const s = await rig(bytes, { scheme: list.scheme }), lines = [];
  for (const [n, k] of presses) { s.press(k); for (let i = 0; i < n && !s.crashed; i++) { s.step(); lines.push(s.last); } }
  return { lines, crashed: s.crashed };
}
async function scene(bytes, sc) {
  const s = await rig(bytes, { scheme: list.scheme });
  for (const [n, k] of sc.route) s.run(n, k);
  return s.img.slice();
}

const shipped = await play(rom);
if (shipped.crashed) fail('the game as shipped crashed on these presses');
const all = (set) => Object.fromEntries(list.colours.map((g) => [g.id, { tint: 'none', turn: 0, light: 0, ...set }]));
const hacks = Object.entries(H.LOOKS).map(([k, l]) => [k, { ...H.plain(list), colours: all(l.set) }]);
const mixed = H.plain(list);
mixed.colours[list.colours[0].id] = { tint: 'green', turn: 3, light: 1 };
for (const n of list.numbers) mixed.numbers[n.id] = n.max;
for (const l of list.locks) mixed.locks[l.id] = l.options.at(-1).id;
hacks.push(['mixed', mixed]);
for (const l of list.locks) for (const o of l.options) hacks.push([`${l.id}-${o.id}`, { ...H.plain(list), locks: { ...H.plain(list).locks, [l.id]: o.id } }]);
for (const n of list.numbers) hacks.push([`${n.id}-min`, { ...H.plain(list), numbers: { ...H.plain(list).numbers, [n.id]: n.min } }]);

const base = {};
for (const sc of list.scenes) base[sc.id] = await scene(rom, sc);
if (pictures) { fs.mkdirSync(pictures, { recursive: true }); for (const sc of list.scenes) png(`${pictures}/shipped-${sc.id}.png`, base[sc.id], W, base[sc.id].length / W); }

for (const [name, hack] of hacks) {
  const bytes = H.apply(rom, list, hack), got = await play(bytes);
  const bad = got.lines.findIndex((n, i) => n !== shipped.lines[i]);
  if (got.crashed) fail(`${name}: crashed`);
  else if (bad >= 0) fail(`${name}: frame ${bad} has ${got.lines[bad]} lines, the shipped game ${shipped.lines[bad]}`);
  const back = H.fromLink(list, H.toLink(list, hack));
  if (JSON.stringify(back) !== JSON.stringify(hack)) fail(`${name}: changed on the way through a link`);
  let changed = 0;
  for (const sc of list.scenes) {
    const img = await scene(bytes, sc);
    if (img.some((v, i) => v !== base[sc.id][i])) changed++;
    if (pictures) png(`${pictures}/${name}-${sc.id}.png`, img, W, img.length / W);
  }
  const colours = Object.values(hack.colours).some((c) => c.tint !== 'none' || c.turn || c.light);
  if (colours && name !== 'mixed' && changed !== list.scenes.length) fail(`${name}: only ${changed} of ${list.scenes.length} scenes look different`);
  console.log(`ok   ${name.padEnd(16)} ${got.lines.length} frames, ${changed} of ${list.scenes.length} scenes look different`);
}

const other = Uint8Array.from(rom); const first = list.colours[0].spans[0].offset; other[first] ^= 1;
try { H.apply(other, list, hacks[1][1]); fail('a different ROM was not refused'); } catch { console.log('ok   a different ROM is refused'); }
if (failed) { console.log(failed, 'failed'); process.exit(1); }
console.log('all passed');
