// GAME=dot-and-dash node tools/test-page.mjs [shots folder]   (with `make serve` running; GAME is last-spur if not given)
// Opens the hack page in a Chrome with no window and tries it as a visitor would: the pictures
// are drawn, a look changes them and the link, the cartridge plays, and the saved file is
// the one the tests check. Also checks that the page asks for nothing outside this site.
import fs from 'node:fs';
import { chrome } from './chrome.mjs';
const H = await import('../build/hack.mjs');
const site = process.env.SITE || 'http://localhost:8610', shots = process.argv[2], game = process.env.GAME || 'last-spur';
const list = JSON.parse(fs.readFileSync(`site/games/${game}/hacks.json`, 'utf8')), rom = fs.readFileSync(`site/games/${game}/${list.file}`);
const lock = list.locks[0], option = lock.options.at(-1);
console.log(`${game}:`);
let failed = 0; const fail = (m) => { failed++; console.log('FAIL', m); }, ok = (m) => console.log('ok  ', m);
const c = await chrome(`${site}/hack.html?game=${game}`, { width: 1280, height: 1500 });
const sum = `(() => { let t = 0; for (const c of document.querySelectorAll('#scenes canvas')) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 97) t = (t * 31 + d[i]) >>> 0; } return t; })()`;
if (await c.until(`document.querySelector('#scenes:not(.loading)')`, 60000)) ok('the scenes are drawn'); else fail('the scenes were not drawn');
const before = await c.js(sum);
if (shots) { fs.mkdirSync(shots, { recursive: true }); await c.shot(`${shots}/page-shipped.png`, true); }
await c.js(`document.querySelector('#looks button[data-look=sepia]').click()`);
await c.wait(1500);
const after = await c.js(sum), hash = await c.js('location.hash'), words = await c.js(`document.querySelector('#describe').textContent`);
if (after !== before) ok('a look changes the pictures'); else fail('the pictures did not change');
if (hash.includes(`${list.colours[0].id}=sepia`)) ok('the link holds the hack: ' + hash.slice(0, 60) + '…'); else fail('the link did not change: ' + hash);
if (/sepia/.test(words)) ok('the hack is described: ' + words.slice(0, 60) + '…'); else fail('no description');
await c.js(`(() => { const s = document.querySelector('#locks select'); s.value = '${option.id}'; s.dispatchEvent(new Event('change')); })()`);
await c.wait(2500);
// a lock that holds a colour table still shows in the pictures; one that changes the rules does not
if (option.at != null) { if (await c.js(sum) !== after) ok(`${lock.name.toLowerCase()} changes the pictures`); else fail(`${lock.name.toLowerCase()} did not change the pictures`); }
if (list.switches?.includes('colour')) { if (await c.js(`!document.querySelector('#bw').hidden`)) ok('the Colour/B&W switch is there'); else fail('no Colour/B&W switch'); }
if (shots) await c.shot(`${shots}/page-hacked.png`, true);
await c.js(`document.querySelector('#power').click()`);
if (await c.until(`document.querySelector('#cover').hidden`, 30000)) ok('the cartridge plays'); else fail('the cartridge did not start: ' + await c.js(`document.querySelector('#status').textContent`));
await c.wait(3000);
if (shots) await c.shot(`${shots}/page-playing.png`);
await c.js(`document.querySelector('#save').click()`); await c.wait(1500);
const file = fs.readdirSync(c.saved).find((f) => f.endsWith('.bin'));
if (!file) fail('nothing was saved');
else {
  const want = H.apply(new Uint8Array(rom), list, H.fromLink(list, await c.js('location.hash')));
  if (Buffer.compare(Buffer.from(want), fs.readFileSync(`${c.saved}/${file}`)) === 0) ok(`the saved ${file} is the hack`); else fail('the saved file is not the hack');
}
// reload with the link: the same hack comes back
const link = await c.js('location.hash'); await c.send('Page.navigate', { url: `${site}/hack.html?game=${game}${link}` }); await c.wait(500);
await c.until(`document.querySelector('#scenes:not(.loading)')`, 60000);
if ((await c.js(`document.querySelector('#describe').textContent`)) === `${words} ${lock.name}: ${option.name.toLowerCase()}.`) ok('the link brings the hack back'); else fail('the link did not bring the hack back: ' + await c.js(`document.querySelector('#describe').textContent`));
const away = c.asked.filter((u) => !u.startsWith(site) && !u.startsWith('blob:') && !u.startsWith('data:'));
if (away.length) fail('asked outside the site: ' + away.join(' ')); else ok(`asked for nothing outside the site (${c.asked.length} requests)`);
if (c.errors.length) fail('errors: ' + c.errors.join(' | ')); else ok('no errors');
await c.close();
if (failed) { console.log(failed, 'failed'); process.exit(1); } else console.log('all passed');
