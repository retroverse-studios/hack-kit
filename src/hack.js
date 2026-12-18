// What a hack is, and how it changes a ROM. Used by the page, its worker and the tests.
//
// A hack is a set of choices:
//   colours: { group: { tint, turn, light } }   for each colour group in the game's list
//   numbers: { id: value }
//   locks:   { id: option }
// Only the bytes the list names are ever changed, and only if they still hold what the list
// says they held.

// The 2600 keeps a colour in one byte: the high four bits pick the hue (0 is grey), and
// bits 1 to 3 the brightness.
export const TINTS = { none: null, grey: 0, sepia: 2, moon: 8, green: 12 };
export const TINT_NAMES = { none: 'As it was', grey: 'Grey', sepia: 'Sepia', moon: 'Moonlight blue', green: 'Old green screen' };

export function colour(c, { tint = 'none', turn = 0, light = 0 } = {}) {
  if (c === 0) return 0;                                // black stays black: it is often "nothing here"
  let hue = c >> 4, lum = c & 0x0e;
  if (TINTS[tint] != null) hue = TINTS[tint];
  if (hue && turn) hue = (hue - 1 + turn) % 15 + 1;     // round the fifteen hues, leaving greys grey
  lum = Math.max(0, Math.min(14, lum + 2 * light));
  return hue << 4 | lum;
}

export const fromHex = (h) => Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16));

export function plain(list) {
  return {
    colours: Object.fromEntries(list.colours.map((g) => [g.id, { tint: 'none', turn: 0, light: 0 }])),
    numbers: Object.fromEntries(list.numbers.map((n) => [n.id, n.was])),
    locks: Object.fromEntries(list.locks.map((l) => [l.id, l.options[0].id])),
  };
}

// Ready-made looks: each sets every colour group the same way.
export const LOOKS = {
  shipped: { name: 'As shipped', set: {} },
  sepia: { name: 'Sepia frontier', set: { tint: 'sepia' } },
  moon: { name: 'Moonlit', set: { tint: 'moon', light: -1 } },
  grey: { name: 'Old television', set: { tint: 'grey' } },
  strange: { name: 'Strange planet', set: { turn: 7 } },
  bright: { name: 'Bleached by the sun', set: { light: 2 } },
};

// The bytes to write: a list of [offset, Uint8Array]. Each one comes with the bytes it replaces.
export function changes(list, hack) {
  const out = [];
  for (const g of list.colours) {
    const c = hack.colours?.[g.id]; if (!c) continue;
    for (const s of g.spans) { const was = fromHex(s.was); out.push([s.offset, was.map((b) => colour(b, c)), was]); }
  }
  for (const n of list.numbers) {
    const v = hack.numbers?.[n.id]; if (v == null) continue;
    if (!(Number.isInteger(v) && v >= n.min && v <= n.max)) throw new Error(`${n.name} must be from ${n.min} to ${n.max}`);
    for (const at of [n.offset, ...(n.more ?? [])]) out.push([at, Uint8Array.of(v), Uint8Array.of(n.was)]);
  }
  for (const l of list.locks) {
    const o = l.options.find((x) => x.id === hack.locks?.[l.id]); if (!o) continue;
    // an option either holds the whole table at one of its own entries (at), or fills it with one value (fill)
    for (const s of l.spans) { const was = fromHex(s.was); out.push([s.offset, o.fill != null ? was.map(() => o.fill) : o.at != null ? was.map(() => was[o.at]) : was, was]); }
  }
  return out;
}

// A new ROM with the hack in it. Refuses if any byte it would change is not what the list
// expects, so a list made for another version of the game cannot change the wrong thing.
export function apply(rom, list, hack) {
  if (rom.length !== list.size) throw new Error(`This list is for a ${list.size}-byte file, not ${rom.length}`);
  const out = Uint8Array.from(rom);
  for (const [at, bytes, was] of changes(list, hack)) {
    for (let i = 0; i < was.length; i++) if (rom[at + i] !== was[i]) throw new Error(`The ROM is not the version this list was made for (byte ${at + i})`);
    out.set(bytes, at);
  }
  return out;
}

// A hack as the part of a link after #, and back. Only what differs from the game as shipped.
export function toLink(list, hack) {
  const base = plain(list), parts = [];
  for (const g of list.colours) { const c = hack.colours[g.id]; if (c.tint !== 'none' || c.turn || c.light) parts.push(`${g.id}=${c.tint},${c.turn},${c.light}`); }
  for (const n of list.numbers) if (hack.numbers[n.id] !== base.numbers[n.id]) parts.push(`${n.id}=${hack.numbers[n.id]}`);
  for (const l of list.locks) if (hack.locks[l.id] !== base.locks[l.id]) parts.push(`${l.id}=${hack.locks[l.id]}`);
  return parts.join('&');
}

export function fromLink(list, text) {
  const hack = plain(list);
  for (const part of text.replace(/^#/, '').split('&')) {
    const [k, v = ''] = part.split('=').map(decodeURIComponent);
    if (hack.colours[k]) {
      const [tint, turn, light] = v.split(',');
      hack.colours[k] = { tint: tint in TINTS ? tint : 'none', turn: Math.max(0, Math.min(14, parseInt(turn) || 0)), light: Math.max(-3, Math.min(3, parseInt(light) || 0)) };
    } else if (k in hack.numbers) {
      const n = list.numbers.find((x) => x.id === k), x = parseInt(v);
      if (Number.isInteger(x) && x >= n.min && x <= n.max) hack.numbers[k] = x;
    } else if (k in hack.locks) {
      if (list.locks.find((x) => x.id === k).options.some((o) => o.id === v)) hack.locks[k] = v;
    }
  }
  return hack;
}
