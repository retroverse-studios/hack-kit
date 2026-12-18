// node tools/pictures.mjs [game]
// Draws the pictures the landing page shows: one scene of the game in each ready-made look,
// side by side, and the game as shipped for its card. Made by the same code the page uses.
import fs from 'node:fs';
const { rig, W } = await import('../build/rig.mjs');
const { png } = await import('./png.mjs');
const H = await import('../build/hack.mjs');

const id = process.argv[2] ?? 'last-spur';
const list = JSON.parse(fs.readFileSync(`site/games/${id}/hacks.json`, 'utf8'));
const rom = new Uint8Array(fs.readFileSync(`site/games/${id}/${list.file}`));
// the game's list may say which scene, and which lines of it, to show; Last Spur shows the ride
// above its instruments
const pic = { scene: 'ride', top: 0, lines: 150, ...list.picture };
const sc = list.scenes.find((s) => s.id === pic.scene) ?? list.scenes.at(-1);
const all = (set) => Object.fromEntries(list.colours.map((g) => [g.id, { tint: 'none', turn: 0, light: 0, ...set }]));
const looks = ['shipped', 'sepia', 'moon', 'strange', 'grey'];
const shots = [];
for (const k of looks) {
  const s = await rig(H.apply(rom, list, { ...H.plain(list), colours: all(H.LOOKS[k].set) }), { scheme: list.scheme });
  for (const [n, keys] of sc.route) s.run(n, keys);
  shots.push({ px: s.img.slice(), h: s.H });
}
const h = pic.lines, gap = 4, strip = new Uint32Array((W + gap) * looks.length * h).fill(0xff131118);
shots.forEach((s, k) => { for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) strip[y * (W + gap) * looks.length + k * (W + gap) + x] = s.px[(y + pic.top) * W + x] ?? 0xff000000; });
fs.mkdirSync('site/assets', { recursive: true });
png(`site/assets/${id}-looks.png`, strip, (W + gap) * looks.length, h, { sx: 2, sy: 2 });
png(`site/assets/${id}.png`, shots[0].px, W, shots[0].h, { sx: 2, sy: 1 });
console.log(`site/assets/${id}-looks.png and ${id}.png`);
