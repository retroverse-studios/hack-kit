// node tools/list.mjs <game>
// Makes site/games/<game>/hacks.json, the list the page reads, from games/<game>/game.json and
// the assembler's listing of the game, and copies the game's ROM beside it.
//
// The listing says where each table and line went in the ROM file. Every place found is checked
// against the ROM itself: the bytes there must be the ones the source says. The list keeps
// those bytes as "was", and the page checks them again before it changes anything.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const id = process.argv[2];
if (!id) { console.error('Say which game: node tools/list.mjs last-spur'); process.exit(2); }
const game = JSON.parse(fs.readFileSync(`games/${id}/game.json`, 'utf8'));
const rom = fs.readFileSync(game.rom), hex = (b) => Buffer.from(b).toString('hex');

// One entry for each line of the listing that has an address: { at, src }, where at is the
// place in the ROM file (dasm lists file places when a bank is moved with RORG) and src the
// source text with its spacing made plain.
const lines = [];
for (const l of fs.readFileSync(game.listing, 'utf8').split('\n')) {
  const m = l.match(/^\s*\d+\s+([0-9a-f]{4,5})\t\t\s*((?:[0-9a-f]{2}(?=[ *\t]|$)[ *]?)*)\s*(.*)$/i);
  if (m) lines.push({ at: parseInt(m[1], 16), src: m[3].replace(/;.*/, '').replace(/\s+/g, ' ').trim() });
}
const value = (t) => { t = t.trim(); const v = t.startsWith('$') ? parseInt(t.slice(1), 16) : /^\d+$/.test(t) ? +t : NaN; if (!(v >= 0 && v < 256)) throw new Error(`cannot read "${t}" as a byte`); return v; };
const isLabel = (src, name) => { const [a, b] = src.split(' '); return a === name && (b === undefined || b.startsWith('.byte')); };

// A table: the label, and the .byte lines after it.
function table(name) {
  const found = lines.flatMap((l, i) => isLabel(l.src, name) ? [i] : []);
  if (found.length !== 1) throw new Error(`${name}: found ${found.length} times in the listing, not once`);
  let i = found[0], at = lines[i].at, values = [];
  const first = lines[i].src.slice(name.length).trim();
  if (first) values.push(...first.replace(/^\.byte(\.b)?\s*/, '').split(',').map(value)); else i++;
  if (!first) for (; i < lines.length; i++) {
    const s = lines[i].src; if (s === '') continue;
    if (!/^\.byte(\.b)? /.test(s)) break;
    if (lines[i].at !== at + values.length) throw new Error(`${name}: its bytes are not in one run`);
    values.push(...s.replace(/^\.byte(\.b)?\s*/, '').split(',').map(value));
  }
  if (!values.length) throw new Error(`${name}: no bytes after the label`);
  const was = rom.subarray(at, at + values.length);
  if (hex(was) !== hex(values)) throw new Error(`${name}: the ROM holds ${hex(was)} where the source says ${hex(values)}. Is the listing from this ROM?`);
  return { label: name, offset: at, was: hex(was) };
}

// One byte of a line: the first line after the label that reads as given.
function inLine({ label, line, byte }) {
  const start = lines.findIndex((l) => isLabel(l.src, label));
  if (start < 0) throw new Error(`${label}: not in the listing`);
  const want = line.replace(/\s+/g, ' ').trim(), i = lines.findIndex((l, k) => k > start && l.src === want);
  if (i < 0 || i - start > 200) throw new Error(`"${line}" is not near ${label}`);
  const at = lines[i].at + byte, imm = want.match(/#(\$?\w+)$/);
  if (imm && rom[at] !== value(imm[1])) throw new Error(`"${line}": the ROM holds ${rom[at]} there`);
  return { offset: at, was: rom[at] };
}

const out = {
  id, name: game.name, blurb: game.blurb, site: game.site, repo: game.repo, file: game.file, scheme: game.scheme,
  size: rom.length, sha256: crypto.createHash('sha256').update(rom).digest('hex'),
  colours: game.colours.map(({ tables, ...g }) => ({ ...g, spans: tables.map(table) })),
  numbers: game.numbers.map(({ label, line, byte, ...n }) => ({ ...n, ...inLine({ label, line, byte }) })),
  locks: game.locks.map(({ tables, ...g }) => ({ ...g, spans: tables.map(table) })),
  scenes: game.scenes,
};
// The same byte must not be in two places of the list.
const seen = new Map();
for (const s of [...out.colours, ...out.locks].flatMap((g) => g.spans.map((x) => [g.id, x])).concat(out.numbers.map((n) => [n.id, { offset: n.offset, was: hex([n.was]) }]))) {
  for (let k = 0; k < s[1].was.length / 2; k++) { const o = s[1].offset + k; if (seen.has(o)) throw new Error(`byte ${o} is in both ${seen.get(o)} and ${s[0]}`); seen.set(o, s[0]); }
}
const dir = `site/games/${id}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/hacks.json`, JSON.stringify(out, null, 1) + '\n');
fs.copyFileSync(game.rom, `${dir}/${game.file}`);
console.log(`${dir}/hacks.json: ${seen.size} bytes that may change, in ${out.colours.length} colour groups, ${out.numbers.length} numbers and ${out.locks.length} locks`);
