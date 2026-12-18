// A console with no window, made of 6502.ts's parts (MIT). It runs in the page, in a worker,
// to draw the pictures of each scene, and in Node for the tests. Adapted from Title Cart.
import * as BoardM from '6502.ts/lib/machine/stella/Board';
import * as ConfigM from '6502.ts/lib/machine/stella/Config';
import * as FactoryM from '6502.ts/lib/machine/stella/cartridge/CartridgeFactory';
import * as InfoM from '6502.ts/lib/machine/stella/cartridge/CartridgeInfo';
import { teach } from './teach.js';

const un = (m) => { while (m && typeof m !== 'function' && 'default' in m) m = m.default; return m; };
const Board = un(BoardM), Config = un(ConfigM), Factory = un(FactoryM), Type = un(InfoM).CartridgeType;
teach();
export const W = 160;
const TYPES = { '3E': 'bankswitch_3E', F8: 'bankswitch_8k_F8', F6: 'bankswitch_16k_F6', F4: 'bankswitch_32k_F4', '4K': 'vanilla_4k', '2K': 'vanilla_2k' };

export async function rig(rom, { scheme = '3E', pal = false } = {}) {
  const cart = await new Factory().createCartridge(Uint8Array.from(rom), Type[TYPES[scheme]]);
  const config = Config.create({ tvMode: pal ? 1 : 0, randomSeed: 1, enableAudio: false, emulatePaddles: false });
  const board = new Board(config, cart), bus = board.getBus(), cpu = board.getCpu(), tia = board.getVideoOutput(), pia = board._pia;
  const s = { board, cart, frame: 0, line: 0, last: 0, began: 0, sync: false, crashed: false, H: tia.getHeight() };
  const surface = { px: new Uint32Array(W * s.H), getWidth: () => W, getHeight: () => s.H, getBuffer() { return this.px; }, getByteOrder: () => 0, fill(v) { this.px.fill(v); return this; } };
  tia.setSurfaceFactory(() => surface); s.img = surface.px;
  // A frame begins where the program switches VSYNC on; `last` is how many lines the one before had.
  const write = bus.write.bind(bus);
  bus.write = (a, v) => {
    if (!(a & 0x1080) && (a & 0x3f) === 0) { const on = !!(v & 2); if (on && !s.sync) { s.last = s.line - s.began; s.began = s.line; s.frame++; s.newFrame = true; } s.sync = on; }
    write(a, v);
  };
  board.trap.addHandler(() => { s.crashed = true; });
  cpu.setInvalidInstructionCallback(() => { s.crashed = true; });
  pia.ram.fill(0); board.boot(); pia.ram.fill(0);
  const j = [board.getJoystick0(), board.getJoystick1()].map((k) => ({ U: k.getUp(), D: k.getDown(), L: k.getLeft(), R: k.getRight(), F: k.getFire() }));
  const cp = board.getControlPanel();
  // keys is a string of U D L R F for the left joystick, with S for SELECT, T for RESET and
  // B for the Colour/B&W switch set to B&W
  s.press = (keys = '') => {
    for (const k of 'UDLRF') j[0][k].toggle(keys.includes(k));
    cp.getSelectSwitch().toggle(keys.includes('S')); cp.getResetButton().toggle(keys.includes('T'));
    cp.getColorSwitch().toggle(keys.includes('B'));
  };
  while (board._subClock) board._cycle();
  s.tickLine = () => {
    for (let i = 0; i < 76 && !s.crashed; i++) { tia.cycle(); tia.cycle(); tia.cycle(); pia.cycle(); cpu.cycle(); board._cpuCycles++; if (cpu.executionState === 1) cart.notifyCpuCycleComplete(); }
    s.line++;
  };
  // to the end of the frame, or 400 lines if the program has stopped making them
  s.step = () => { s.newFrame = false; let g = 0; while (!s.newFrame && g++ < 400 && !s.crashed) s.tickLine(); return s.newFrame; };
  s.run = (n, keys) => { if (keys !== undefined) s.press(keys); for (let i = 0; i < n && !s.crashed; i++) s.step(); };
  // change bytes of the cartridge while it runs: 3E keeps a copy of each 2K bank, F8 its two 4K banks
  s.poke = (offset, bytes) => {
    if (cart._banks) for (let i = 0; i < bytes.length; i++) { const o = offset + i; cart._banks[o >> 11][o & 0x7ff] = bytes[i]; }
    else if (cart._bank0 && cart._bank1 && !cart._bank2) for (let i = 0; i < bytes.length; i++) { const o = offset + i; cart[o >> 12 ? '_bank1' : '_bank0'][o & 0xfff] = bytes[i]; }
    else throw new Error('poke knows only 3E and F8 cartridges so far');
  };
  // everything as it is now, to come back to later
  s.save = () => {
    const seen = new Set(), keep = [], simple = { line: s.line, frame: s.frame, sync: s.sync, began: s.began, last: s.last };
    const walk = (o) => {
      if (o === null || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
      if (ArrayBuffer.isView(o)) { keep.push([o, o.slice()]); return; }
      const own = Object.keys(o).filter((k) => typeof o[k] !== 'function' && Object.getOwnPropertyDescriptor(o, k).writable); keep.push([o, own.map((k) => [k, o[k]])]); for (const k of own) walk(o[k]);
    };
    walk(tia); walk(pia); walk(cpu); walk(cart); walk(board);
    return () => { for (const [o, v] of keep) if (ArrayBuffer.isView(o)) o.set(v); else for (const [k, x] of v) o[k] = x; Object.assign(s, simple); s.crashed = false; };
  };
  return s;
}
