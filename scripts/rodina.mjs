// Zkouška dnešní rodiny: před odemčením a po zamčení nesmí být vidět, po odemčení musí být ve stromu, mezi lidmi i ve statistikách.
// Použití: RODINA_HESLO=… node scripts/rodina.mjs ADRESA ŠÍŘKA VÝŠKA. Jména bere až z odemčené stránky.
import { chromium } from 'playwright-core';
import os from 'node:os';
import fs from 'node:fs';
const verejna = new Set(JSON.parse(fs.readFileSync('src/data/osoby.json', 'utf8')).map(o => o.jmeno));
const [, , base, vw, vh] = process.argv, mob = +vw < 800, S = os.tmpdir() + '/rodokmen-rodina-', err = [];
const b = await chromium.launch({ channel: 'chrome' }), p = await (await b.newContext({ viewport: { width: +vw, height: +vh }, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' })).newPage();
p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
p.setDefaultTimeout(6000);
const jdi = async h => { await p.evaluate(x => { location.hash = x; }, '#/' + h); await p.waitForTimeout(350); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) err.push(`${h}: přetéká ${o}px`); };
const snimek = n => p.screenshot({ path: `${S}${vw}-${n}.png` }); const text = () => p.evaluate(() => document.querySelector('#root').innerText);
const cisla = async () => { await jdi(''); const c = await p.$$eval('.cisla b', l => l.map(x => +x.textContent)); await jdi('hledat'); return [...c, parseInt(await p.locator('main p[role=status]').innerText())]; };
await p.goto(base + '#/'); await p.evaluate(() => document.fonts.ready); const pred = await cisla();
await jdi('rodina'); await p.fill('#heslo', 'spatne'); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.querySelector('#heslo-stav').textContent.length > 5);
await p.fill('#heslo', process.env.RODINA_HESLO); await p.keyboard.press('Enter'); await p.waitForSelector('.rodina-graf'); await p.screenshot({ path: `${S}${vw}-rodina.png`, fullPage: true });
const zive = await p.$$eval('.r-uzel a', l => l.map(a => ({ id: a.getAttribute('href').split('/').pop(), jm: a.querySelector('.r-jm').textContent }))).then(l => l.filter(x => !/^a1[2-5]$/.test(x.id)));
const po = await cisla(); console.log(vw, 'před', pred.join(' '), '| po', po.join(' '), '| dnešních', zive.length);
if (po[5] - pred[5] !== zive.length || po[0] + po[1] - pred[0] - pred[1] !== zive.length) err.push('nesouhlasí počty');
await jdi(''); await snimek('domu');
const kryje = await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.hero h1')); const h = r.getBoundingClientRect(); return [...document.querySelectorAll('.ukazka .telo, .ukazka .prsten')].some(e => { const q = e.getBoundingClientRect(); return q.left < h.right && q.right > h.left && q.top < h.bottom && q.bottom > h.top; }); }); if (kryje) err.push('nadpis zakrývá ukázku stromu'); await jdi('generace'); await snimek('generace'); await jdi('o-rodokmenu');
for (const z of zive) { await jdi('osoba/' + z.id); if (!(await text()).includes(z.jm)) err.push('profil ' + z.id); if (/neznáme|undefined|NaN|nejspíš|Doloženo/.test(await p.locator('main').innerText())) err.push('nevhodný text v profilu ' + z.id); }
await snimek('profil'); await jdi('osoba/a12'); await snimek('a12');
const karty = async kde => { const r = await p.$$eval('.uzel', l => l.map(g => { const m = /translate\((\S+) (\S+)\)/.exec(g.getAttribute('transform')); return [+m[1], +m[2]]; })); const n = r.filter((a, i) => r.some((c, j) => j > i && a[0] === c[0] && Math.abs(a[1] - c[1]) < 42)).length; if (n) err.push(`${kde}: ${n} překrytých karet`); return +(await p.locator('.strom svg').first().getAttribute('data-osob')); };
await jdi('strom'); await snimek('strom'); const zakl = await karty('strom'); const vidno = await p.$$eval('.uzel', l => l.map(x => x.textContent).join('|')); if (!mob) for (const z of zive) if (!vidno.includes(z.jm)) err.push('ve stromu chybí ' + z.id);
for (const z of zive) { await jdi('strom?osoba=' + z.id); await p.waitForTimeout(300); if (!(await p.locator('.panel h2').innerText()).includes(z.jm) || !(await p.locator('.uzel.vybrany').count())) err.push('strom neukázal ' + z.id); }
await snimek('strom-osoba'); if (!mob) { await p.getByRole('button', { name: 'Předci', exact: true }).click(); await p.waitForTimeout(300); await snimek('predci'); await jdi('strom'); }
if (await p.locator('.panel .zavri').count()) await p.locator('.panel .zavri').click(); await p.getByRole('button', { name: 'Všichni příbuzní' }).click(); await p.getByRole('button', { name: 'Celý strom' }).click(); await p.waitForTimeout(700); console.log(vw, 've stromu', zakl, 'a rozbalených', await karty('všichni')); await snimek('vse');
await jdi('rodina'); await p.getByRole('button', { name: 'Zamknout' }).first().click(); const zpet = await cisla(); if (zpet.join() !== pred.join()) err.push('po zamčení jiné počty ' + zpet);
for (const h of ['', 'strom', 'generace', 'hledat', 'osoba/a12', 'osoba/' + zive[0].id, 'rodina']) { await jdi(h); const t = await p.content(); for (const z of zive) if (!verejna.has(z.jm) && t.includes(z.jm)) err.push(`únik na ${h}: ${z.id}`); }
console.log(vw, err.length ? err.join('\n') : 'dnešní rodina v pořádku'); await b.close(); process.exit(err.length ? 1 : 0);
