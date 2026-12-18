// The hack page: reads a game's list, shows a control for each thing that may change, draws
// each scene as it will look, and plays or saves the changed cartridge. It fetches only the
// game's own files from this site, and sends nothing anywhere.
import './player.js';
import { apply, plain, fromLink, toLink, LOOKS, TINT_NAMES } from './hack.js';

const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined) e.setAttribute(k, v); e.append(...kids.filter((k) => k != null)); return e; };
const id = new URLSearchParams(location.search).get('game') || 'last-spur';
if (!/^[a-z0-9-]+$/.test(id)) throw new Error('bad game name');

let list, rom, hack, shownDeep = '', playing = false, playedLink = null, bw = false;

// ---------- the scenes, drawn by a worker
const scenes = new Worker('scenes.js');
let asked = 0, busy = true, waiting = false;              // busy until the worker has the game
const deepKey = () => JSON.stringify([hack.numbers, hack.locks]);
function redraw() {
  if (busy) { waiting = true; return; }
  busy = true; waiting = false;
  const again = deepKey() !== shownDeep; shownDeep = deepKey();
  scenes.postMessage({ job: 'show', id: ++asked, hack, again });
}
scenes.onmessage = ({ data }) => {
  busy = false;
  if (data.error) { $('#scene-note').textContent = 'The pictures could not be drawn: ' + data.error; return; }
  $('#scene-note').textContent = 'Each picture is the cartridge as you have it now, a moment into that scene.';
  for (const p of data.done) {
    const c = document.getElementById('scene-' + p.id); if (!c) continue;
    c.height = p.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.px.buffer), 160, p.h), 0, 0);
  }
  $('#scenes').classList.remove('loading');
  if (waiting) redraw();
};

// ---------- the controls
function changed() {
  const link = toLink(list, hack);
  history.replaceState(null, '', link ? '#' + link : location.pathname + location.search);
  $('#describe').textContent = describe() || 'Nothing changed yet: this is the game as shipped.';
  $('#again').classList.toggle('due', playing && link !== playedLink);
  $('#again-note').hidden = !(playing && link !== playedLink);
  redraw();
}

function describe() {
  const out = [], base = plain(list);
  for (const g of list.colours) {
    const c = hack.colours[g.id], bits = [];
    if (c.tint !== 'none') bits.push(TINT_NAMES[c.tint].toLowerCase());
    if (c.turn) bits.push(`hues turned ${c.turn}`);
    if (c.light) bits.push(c.light > 0 ? `brighter by ${c.light}` : `darker by ${-c.light}`);
    if (bits.length) out.push(`${g.name}: ${bits.join(', ')}.`);
  }
  for (const n of list.numbers) if (hack.numbers[n.id] !== base.numbers[n.id]) out.push(`${n.name}: ${n.unit === '$' ? '$' + hack.numbers[n.id] : hack.numbers[n.id]}.`);
  for (const l of list.locks) if (hack.locks[l.id] !== base.locks[l.id]) out.push(`${l.name}: ${l.options.find((o) => o.id === hack.locks[l.id]).name.toLowerCase()}.`);
  return out.join(' ');
}

function slider(label, min, max, get, set, show = (v) => v) {
  const out = el('output'), input = el('input', { type: 'range', min, max, step: 1, 'aria-label': label });
  const sync = () => { input.value = get(); out.textContent = show(+input.value); };
  input.addEventListener('input', () => { set(+input.value); out.textContent = show(+input.value); changed(); });
  sync();
  return { row: el('label', { class: 'row' }, el('span', {}, label), input, out), sync };
}

const syncs = [];
function controls() {
  const looks = $('#looks'), colours = $('#colours'), numbers = $('#numbers'), locks = $('#locks');
  for (const [k, l] of Object.entries(LOOKS)) looks.append(el('button', { type: 'button', class: 'btn', 'data-look': k, onclick: () => {
    for (const g of list.colours) hack.colours[g.id] = { tint: 'none', turn: 0, light: 0, ...l.set };
    syncs.forEach((f) => f()); changed();
  } }, list.looks?.[k] ?? l.name));

  for (const g of list.colours) {
    const c = () => hack.colours[g.id];
    const tint = el('select', { 'aria-label': `${g.name}: tint` }, ...Object.entries(TINT_NAMES).map(([k, n]) => el('option', { value: k }, n)));
    tint.addEventListener('change', () => { c().tint = tint.value; changed(); });
    const turn = slider('Turn the hues', 0, 14, () => c().turn, (v) => { c().turn = v; });
    const light = slider('Brightness', -3, 3, () => c().light, (v) => { c().light = v; }, (v) => (v > 0 ? '+' : '') + v);
    const sync = () => { tint.value = c().tint; turn.sync(); light.sync(); };
    syncs.push(sync); sync();
    colours.append(el('fieldset', { class: 'group' }, el('legend', {}, g.name),
      el('label', { class: 'row' }, el('span', {}, 'Tint'), tint), turn.row, light.row,
      el('button', { type: 'button', class: 'link', onclick: () => { hack.colours[g.id] = { tint: 'none', turn: 0, light: 0 }; sync(); changed(); } }, 'Put back')));
  }

  for (const n of list.numbers) {
    const s = slider(n.name, n.min, n.max, () => hack.numbers[n.id], (v) => { hack.numbers[n.id] = v; }, (v) => (n.unit === '$' ? '$' : '') + v);
    syncs.push(s.sync);
    numbers.append(el('div', { class: 'group' }, s.row, el('p', { class: 'note' }, n.note, ` Shipped: ${n.unit === '$' ? '$' : ''}${n.was}.`)));
  }

  for (const l of list.locks) {
    const sel = el('select', { 'aria-label': l.name }, ...l.options.map((o) => el('option', { value: o.id }, o.name)));
    sel.addEventListener('change', () => { hack.locks[l.id] = sel.value; changed(); });
    const sync = () => { sel.value = hack.locks[l.id]; }; syncs.push(sync); sync();
    locks.append(el('div', { class: 'group' }, el('label', { class: 'row' }, el('span', {}, l.name), sel), el('p', { class: 'note' }, l.note)));
  }
}

// ---------- playing it
let player = null;
async function play() {
  const bytes = apply(rom, list, hack);
  if (!player) player = window.Player.mount({ canvas: $('#tv'), worker: 'emulator.js', keys: $('#screen') });
  else await player.stop();
  await player.start(bytes, { scheme: list.scheme });
  player.colour(bw);
  playing = true; playedLink = toLink(list, hack);
  $('#cover').hidden = true; $('#reset').disabled = $('#select').disabled = $('#bw').disabled = false; $('#again').disabled = false;
  $('#again').classList.remove('due'); $('#again-note').hidden = true;
  $('#screen').focus();
}
function hold(button, set) {
  let since = 0, down = false;
  const on = (e) => { e.preventDefault(); if (!down) { down = true; since = Date.now(); set(true); } };
  const off = () => { if (!down) return; down = false; setTimeout(() => set(false), Math.max(0, 100 - (Date.now() - since))); $('#screen').focus(); };
  button.addEventListener('pointerdown', on); button.addEventListener('pointerup', off); button.addEventListener('pointerleave', off);
  button.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(e); });
  button.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') off(); });
}

// ---------- keeping it
function save() {
  const bytes = apply(rom, list, hack), a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })), download: list.file.replace(/\.bin$/, '-hack.bin') });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function copy() {
  try { await navigator.clipboard.writeText(location.href); $('#copied').textContent = 'Link copied.'; }
  catch { $('#copied').textContent = 'Copy this link from the address bar.'; }
  setTimeout(() => { $('#copied').textContent = ''; }, 4000);
}
function suggest() {
  const body = `I made this with Hack Kit and think it would suit ${list.name}:\n\n${describe() || '(nothing changed)'}\n\nTry it: ${location.href}\n\nWhy I like it:\n`;
  window.open(`${list.repo}/issues/new?title=${encodeURIComponent('A hack to try: ' + (describe().split('.')[0] || list.name))}&body=${encodeURIComponent(body)}`, '_blank', 'noopener');
}

// ---------- start
async function sha256(bytes) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join(''); }
async function start() {
  try {
    list = await (await fetch(`games/${id}/hacks.json`)).json();
    rom = new Uint8Array(await (await fetch(`games/${id}/${list.file}`)).arrayBuffer());
    if (crypto.subtle && await sha256(rom) !== list.sha256) throw new Error('the ROM on this site is not the one the list was made for');
  } catch (e) { $('#status').textContent = 'The game could not be loaded: ' + e.message; $('#power').disabled = true; return; }
  document.title = `Hack ${list.name} · Hack Kit`;
  $('#game-name').textContent = list.name; $('#blurb').textContent = list.blurb;
  $('#game-site').href = list.site; $('#game-site').textContent = `${list.name}'s own page`;
  for (const sc of list.scenes) $('#scenes').append(el('figure', {}, el('canvas', { id: 'scene-' + sc.id, width: 160, height: 200 }), el('figcaption', {}, sc.name)));
  hack = fromLink(list, location.hash);
  controls(); changed();
  shownDeep = deepKey(); waiting = false;
  scenes.postMessage({ job: 'begin', id: ++asked, list, rom, hack });
  $('#power').addEventListener('click', () => { $('#power').disabled = true; $('#status').textContent = 'Starting the cartridge…'; play().catch((e) => { $('#power').disabled = false; $('#status').textContent = 'The emulator could not start: ' + e.message; }); });
  $('#again').addEventListener('click', () => play());
  hold($('#reset'), (d) => player?.reset(d)); hold($('#select'), (d) => player?.select(d));
  // the Colour/B&W switch, for a game that reads it; it stays where it is put
  if (list.switches?.includes('colour')) {
    $('#bw').hidden = false;
    $('#bw').addEventListener('click', () => { bw = !bw; player?.colour(bw); $('#bw').textContent = bw ? 'B&W' : 'COLOUR'; $('#bw').setAttribute('aria-pressed', bw); $('#screen').focus(); });
  }
  let sound = true; $('#sound').addEventListener('click', () => { sound = !sound; player?.sound(sound); $('#sound').textContent = sound ? 'Sound on' : 'Sound off'; });
  $('#save').addEventListener('click', save); $('#copy').addEventListener('click', copy); $('#suggest').addEventListener('click', suggest);
  $('#plain').addEventListener('click', () => { hack = plain(list); syncs.forEach((f) => f()); changed(); });
  $('#screen').addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault(); });
  $('#screen').addEventListener('click', () => $('#screen').focus());
  addEventListener('resize', () => player?.resize());
}
start();
