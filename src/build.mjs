// Builds the scripts of site/ from src/: hack.js (the page), scenes.js (the worker that draws
// each scene) and emulator.js (6502.ts's worker for the player), and licences.txt for the
// packages they carry. Run `make`.
import { build } from 'esbuild';
import fs from 'node:fs';
const alias = { fs: './src/empty.js', path: './src/empty.js', crypto: './src/empty.js' };
const used = new Set();
for (const [from, to] of [['page.js', 'hack.js'], ['scenes.js', 'scenes.js'], ['worker.js', 'emulator.js']]) {
  const r = await build({ entryPoints: ['src/' + from], bundle: true, minify: true, format: 'iife', outfile: 'site/' + to, metafile: true, alias, legalComments: 'none', logLevel: 'warning' });
  for (const i of Object.keys(r.metafile.inputs)) { const m = i.match(/^.*node_modules\/((?:@[^/]+\/)?[^/]+)/); if (m) used.add(m[0]); }
}
const names = new Set();
const notices = [...used].map((d) => d.replace(/\/$/, '')).sort().filter((d) => !names.has(d) && names.add(d)).map((d) => {
  const p = JSON.parse(fs.readFileSync(d + '/package.json', 'utf8')), f = fs.readdirSync(d).find((n) => /^(licen[cs]e|copying)/i.test(n));
  const readme = f ? '' : (fs.readFileSync(d + '/README.md', 'utf8').match(/\n[^\n]*licen[cs]e[^\n]*\n[\s\S]*Permission is hereby[\s\S]*/i)?.[0] ?? '').trim();
  if (!f && !readme) throw new Error('No licence text for ' + p.name);
  return `${p.name} ${p.version} (${typeof p.license === 'string' ? p.license : p.license?.type})\n\n${f ? fs.readFileSync(d + '/' + f, 'utf8').trim() : readme}`;
});
fs.writeFileSync('site/licences.txt', `The scripts of Hack Kit carry these packages.\n\n${notices.join('\n\n----\n\n')}\n`);
console.log('Built site/hack.js, scenes.js, emulator.js; licences for', [...used].map((d) => d.split('node_modules/')[1]).join(', '));
