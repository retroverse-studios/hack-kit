// The console's switch chip remembers which way each of its lines has been set, and a
// program can read that back. 6502.ts leaves it out. The cartridges made here keep the
// menu's choices there, because no game clears it, so both of the page's emulators are
// taught it.
import * as PiaM from '6502.ts/lib/machine/stella/Pia';
let Pia = PiaM; while (typeof Pia !== 'function' && 'default' in Pia) Pia = Pia.default;

let done = false;
export function teach() {
  if (done) return; done = true;
  const p = Pia.prototype, read = p._readIo, reset = p.reset;
  p.reset = function () { this._ddr = 0; this._out = 0; reset.call(this); };
  p._readIo = function (a) {
    const r = a & 3; if (r === 3) return this._ddr;
    const v = read.call(this, a); return r === 2 ? v & ~0x34 | 0x34 & (~this._ddr | this._out) : v;
  };
  p._writeIo = function (a, v) { const r = a & 3; if (r === 3) this._ddr = v; else if (r === 2) this._out = v; };
}
