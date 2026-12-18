// The emulator for the page: 6502.ts's Stellerator (MIT, Christian Speckner and
// contributors). It runs the bytes it is given; it fetches nothing.
import * as stelleratorModule from '6502.ts/lib/web/embedded/stellerator/Stellerator';

function unwrap(m) {
  let v = m;
  while (v && typeof v !== 'function' && 'Stellerator' in v) v = v.Stellerator;
  while (v && typeof v !== 'function' && 'default' in v) v = v.default;
  return v;
}
const Stellerator = unwrap(stelleratorModule);
const VOLUME = 0.5;
const TYPES = { '3E': 'bankswitch_3E', F8: 'bankswitch_8k_F8', F6: 'bankswitch_16k_F6', F4: 'bankswitch_32k_F4', '4K': 'vanilla_4k', '2K': 'vanilla_2k' };

window.Player = {
  mount({ canvas, worker, keys }) {
    const s = new Stellerator(canvas, worker, {
      keyboardTarget: keys, fullscreenViaKeyboard: false, pauseViaKeyboard: false, resetViaKeyboard: false,
      enableGamepad: true, paddleViaMouse: true, enableTouch: true, pauseViaTouch: false, fullscreenViaTouch: false,
      tvEmulation: 'composite', scalingMode: 'qis', phosphorLevel: 0.3, scanlineLevel: 0.15, volume: VOLUME,
    });
    return {
      async start(rom, { pal, scheme }) {
        const state = await s.run(rom, pal ? 'pal' : 'ntsc', { cartridgeType: TYPES[scheme] });
        if (state === 'error') throw s.lastError() || new Error('it gave no reason');
        s.resize();
      },
      reset(d) { s.getControlPanel().reset().toggle(d); },
      select(d) { s.getControlPanel().select().toggle(d); },
      colour(bw) { s.getControlPanel().color().toggle(bw); },
      sound(on) { s.setVolume(on ? VOLUME : 0); },
      resize() { s.resize(); },
      stop() { return s.stop(); },
    };
  },
};
