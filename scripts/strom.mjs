// Vykreslí velký strom se jmény všech osob: SVG, PNG, WebP náhled a PDF.
// Data čte z src/data, takže po doplnění osob stačí spustit znovu: npm run strom
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const cti = n => JSON.parse(fs.readFileSync(`src/data/${n}.json`, 'utf8'));
const osoby = cti('osoby'), O = new Map(osoby.map(o => [o.id, o])), { vetve, linie } = cti('vetve');
const rod = cti('manzelstvi').map(r => ({ ...r, deti: [] })), R = new Map(rod.map(r => [r.id, r]));
for (const v of cti('rodic-dite')) R.get(v.rodina).deti.push(v.dite);
const puvod = new Map(rod.flatMap(r => r.deti.map(d => [d, r]))), rodiny = id => rod.filter(r => r.otec === id || r.matka === id);
const barva = o => vetve.find(v => v.cislo === o.vetev)?.barva ?? linie.find(l => l.id === o.linie).barva;

const W = 16000, H = 10667, CX = 8000, CY = 8640, R0 = 1180, KROK = 610, HP = 48, HR = 23.6, SL = 262;
const r = g => R0 + (g - 3) * KROK; const hotovo = new Set();
/** Příbuzný jako uzel: jméno, první manžel ve stejném řádku, potomci dál od kmene. */
function pribuzny(id) {
  if (hotovo.has(id)) return null; hotovo.add(id); const u = { id, manzel: null, deti: [] };
  for (const f of rodiny(id)) {
    const p = f.otec === id ? f.matka : f.otec; let m = null;
    if (p && !O.get(p).predek && !puvod.has(p) && !hotovo.has(p)) { hotovo.add(p); m = p; }
    const d = f.deti.map(pribuzny).filter(Boolean);
    if (m && !u.manzel && !u.deti.length) { u.manzel = m; u.deti.push(...d); } else if (m) u.deti.push({ id: m, manzelNavic: true, manzel: null, deti: d }); else u.deti.push(...d);
  }
  return u;
}
const radky = u => (u.deti.length ? u.deti.reduce((n, d) => n + radky(d), 0) : 1);
function blok(n) {
  const id = 'a' + n; if (!O.has(id)) return null; hotovo.add(id); const g = 31 - Math.clz32(n), f = puvod.get(id); const b = { n, id, g, rel: [], F: null, M: null };
  if (f) {
    const vlastni = [f.otec, f.matka].filter(Boolean).every(p => O.get(p).cislo >> 1 === n);
    if (vlastni) {
      for (const d of f.deti) if (d !== id && !O.get(d).predek) { const u = pribuzny(d); if (u) b.rel.push(u); }
      for (const p of [f.otec, f.matka]) if (p) for (const x of rodiny(p)) if (x !== f) { const q = x.otec === p ? x.matka : x.otec; const d = x.deti.filter(z => !O.get(z).predek).map(pribuzny).filter(Boolean); if (q && !O.get(q).predek && !puvod.has(q) && !hotovo.has(q)) { hotovo.add(q); b.rel.push({ id: q, manzel: null, deti: d, nevlastni: true }); } else b.rel.push(...d); }
      b.F = blok(2 * n); b.M = blok(2 * n + 1);
    }
  }
  b.wr = b.rel.reduce((s, u) => s + radky(u), 0) * HR / r(g + 1) + (b.rel.length ? 30 / r(g + 1) : 0);
  b.vn = (b.F?.w ?? 0) + (b.M?.w ?? 0) + b.wr; b.w = Math.max(HP / r(g), b.vn); return b;
}
const koreny = [12, 13, 14, 15].map(blok); const celkem = koreny.reduce((s, b) => s + b.w, 0);
const ROZ = 200 * Math.PI / 180; console.log('potřebný úhel', (celkem * 180 / Math.PI).toFixed(1), '° z', 200); const mer = ROZ / celkem; if (mer < 1) throw new Error('Strom se do vějíře nevejde, zvětšete R0 nebo KROK.');
const P = (ra, a) => [CX + ra * Math.cos(a), CY - ra * Math.sin(a)]; const c1 = x => x.toFixed(1), xy = p => p.map(c1).join(' ');
const kmeny = [], vetvicky = [], listy = [], stitky = [], pozice = {};
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
let sem = 7; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
/** Zužující se větev mezi dvěma body v polárních souřadnicích. */
function vetev(r1, a1, r2, a2, w1, w2, b) {
  const d = r2 - r1, L = [], Q = []; const N = 14; const p0 = P(r1, a1), p1 = P(r1 + d * .55, a1), p2 = P(r2 - d * .5, a2), p3 = P(r2, a2);
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; const x = [0, 1].map(k => u ** 3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t ** 3 * p3[k]); const v = [0, 1].map(k => 3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k])); const l = Math.hypot(...v) || 1; const w = (w1 + (w2 - w1) * t) / 2; L.push([x[0] - v[1] / l * w, x[1] + v[0] / l * w]); Q.unshift([x[0] + v[1] / l * w, x[1] - v[0] / l * w]); }
  kmeny.push(`<path d="M${L.map(xy).join('L')}L${Q.map(xy).join('L')}Z" fill="${b}"/>`);
}
function stitek(id, ra, a, predek, cizi) {
  const o = O.get(id), vlevo = Math.cos(a) < 0; const [x, y] = P(ra, a); const deg = -a * 180 / Math.PI + (vlevo ? 180 : 0); const jm = o.jmeno; const fs = predek ? 28 : 18; const odhad = jm.length * fs * .5 + (predek ? 46 : 24), h = predek ? 42 : 22.5;
  const s = vlevo ? -1 : 1; const b = barva(o); pozice[id] = { ra, a, L: odhad };
  const X = s * odhad; const t = predek ? 14 : 8;
  const tvar = `M0 0C${s * t} ${-h * .62} ${X - s * t * 1.6} ${-h * .62} ${X} 0C${X - s * t * 1.6} ${h * .62} ${s * t} ${h * .62} 0 0Z`;
  stitky.push(`<g transform="translate(${c1(x)} ${c1(y)})rotate(${deg.toFixed(2)})"><path d="${tvar}" fill="${predek ? '#fffdf5' : mix(b, '#fffdf5', .9)}" stroke="${b}" stroke-width="${predek ? 3 : 1.3}"/><text x="${c1(X / 2)}" y="${predek ? 9 : 5.8}" class="${predek ? 'p' : 'r'}${cizi ? ' m' : ''}">${jm}</text></g>`);
  return odhad;
}
function kresliRel(u, ra, a0, krok, b) {
  const n = radky(u) * krok; let L; const a = u.deti.length ? a0 : a0 + krok / 2; const ah = u.deti.length ? a0 + (radky(u.deti[0]) * krok) / 2 : a; const am = u.deti.length ? hlava(u, a0, krok) : ah;
  L = stitek(u.id, ra, am, false, u.manzelNavic || u.nevlastni); let e = ra + L;
  if (u.manzel) { e += 8; vetvicky.push(`<path d="M${xy(P(e - 8, am))}L${xy(P(e, am))}" stroke="${b}" stroke-width="2.500"/>`); e += stitek(u.manzel, e, am, false, true); }
  let c = a0; const rd = Math.max(ra + (u.manzel ? 2 : 1) * SL, e + 26);
  for (const d of u.deti) { const x = kresliRel(d, rd, c, krok, b); vetvicky.push(`<path d="M${xy(P(e, am))}C${xy(P((e + rd) / 2, am))} ${xy(P((e + rd) / 2, x))} ${xy(P(rd, x))}" stroke="${b}" stroke-width="2"/>`); c += radky(d) * krok; }
  return am;
}
function hlava(u, a0, krok) { return u.deti.length ? hlava(u.deti[0], a0, krok) : a0 + krok / 2; }
const uhel = b => b.a;
function rozdel(b, od, k) {
  let p = od + (b.w - b.vn) * k / 2;
  if (b.F) { rozdel(b.F, p, k); p += b.F.w * k; }
  b.relOd = p; b.relSir = b.wr * k; p += b.relSir; if (b.M) rozdel(b.M, p, k);
  const x = [b.F, b.M].filter(Boolean).map(uhel); b.a = x.length === 2 ? (x[0] + x[1]) / 2 : x.length ? (x[0] + b.relOd + b.relSir / 2) / 2 : od + b.w * k / 2;
}
const velikost = b => 1 + (b.F ? velikost(b.F) : 0) + (b.M ? velikost(b.M) : 0) + b.rel.length * .3; const sirka = b => 7 + 7.200 * Math.sqrt(velikost(b)) * 1.7;
const HNEDA = '#5a4632'; const A = x => Math.PI + (ROZ - Math.PI) / 2 - x; // zleva doprava
function kresli(b, r1, a1, w1) {
  const o = O.get(b.id), bv = barva(o), dr = mix(HNEDA, bv, Math.min(.8, .08 + (b.g - 3) * .13)), a = A(b.a), w = sirka(b), rg = r(b.g);
  vetev(r1, a1, rg + 4, a, w1, w, dr); const L = stitek(b.id, rg, a, true), konec = rg + L;
  const dal = b.F || b.M || b.rel.length; if (dal) vetev(rg, a, konec + 6, a, w, w * .96, dr);
  if (b.rel.length) {
    const n = b.rel.reduce((s, u) => s + radky(u), 0), r2 = r(b.g + 1), krok = -Math.min(b.relSir / b.wr * HR / r2, 60 / r2); let c = A(b.relOd + b.relSir / 2) - krok * n / 2;
    for (const u of b.rel) { const x = kresliRel(u, r2, c, krok, bv); const d = r2 - konec; vetvicky.push(`<path d="M${xy(P(konec - 10, a))}C${xy(P(konec + d * .5, a))} ${xy(P(r2 - d * .45, x))} ${xy(P(r2, x))}" stroke="${mix(HNEDA, bv, .7)}" stroke-width="${n > 14 ? 3 : 4}"/>`); c += radky(u) * krok; }
  }
  const vF = b.F ? sirka(b.F) : 0, vM = b.M ? sirka(b.M) : 0; for (const [d, v] of [[b.F, vF], [b.M, vM]]) if (d) kresli(d, konec, a, Math.min(w * .96, v * 1.25));
}
let od = 0; for (const b of koreny) { rozdel(b, od, mer); od += b.w * mer; }
// široké horní větve vycházejí z koruny kmene
koreny.forEach((b, i) => kresli(b, -40, A(b.a) * .55 + (Math.PI / 2) * .45, [190, 400, 210, 200][i]));
// koruna: listí v barvě větve, hustší uprostřed a k okraji řidší
{
  const body = []; const sber = b => { body.push([b.a, b.g + 1.1, b]); for (const d of [b.F, b.M]) if (d) sber(d); }; koreny.forEach(sber);
  for (let i = 0; i < 5200; i++) {
    const [a0, g0, b] = body[Math.floor(rnd() * body.length)]; const ra = r(Math.max(3.6, g0 + (rnd() + rnd() - 1) * 2.2)), a = A(a0) + (rnd() + rnd() - 1) * 620 / ra; if (Math.abs(a - Math.PI / 2) > 1.83) continue;
    const [x, y] = P(ra, a); if (y > CY + 640 || x < 130 || x > W - 130 || y < 130) continue;
    listy.push(`<use href="#l" transform="translate(${x | 0} ${y | 0})rotate(${rnd() * 360 | 0})scale(${(1.3 + rnd() * 2).toFixed(1)})" fill="${mix(barva(O.get(b.id)), rnd() > .5 ? '#f4f1e6' : '#5a7a3a', .1 + rnd() * .25)}"/>`);
  }
}
const chybi = osoby.filter(o => !pozice[o.id]); if (chybi.length) throw new Error('Ve stromu chybí: ' + chybi.map(o => o.id + ' ' + o.jmeno).join(', '));

const kmen = `M${CX - 170} ${CY - 60}C${CX - 150} ${CY + 350} ${CX - 190} ${CY + 640} ${CX - 330} ${CY + 860}C${CX - 520} ${CY + 1010} ${CX - 900} ${CY + 1030} ${CX - 1330} ${CY + 1150}C${CX - 900} ${CY + 1110} ${CX - 620} ${CY + 1130} ${CX - 420} ${CY + 1080}C${CX - 470} ${CY + 1180} ${CX - 600} ${CY + 1230} ${CX - 700} ${CY + 1330}C${CX - 470} ${CY + 1250} ${CX - 290} ${CY + 1180} ${CX - 170} ${CY + 1090}C${CX - 130} ${CY + 1190} ${CX - 90} ${CY + 1260} ${CX - 60} ${CY + 1380}C${CX} ${CY + 1250} ${CX + 60} ${CY + 1180} ${CX + 130} ${CY + 1090}C${CX + 260} ${CY + 1190} ${CX + 460} ${CY + 1230} ${CX + 720} ${CY + 1310}C${CX + 600} ${CY + 1210} ${CX + 480} ${CY + 1160} ${CX + 410} ${CY + 1075}C${CX + 660} ${CY + 1120} ${CX + 960} ${CY + 1090} ${CX + 1360} ${CY + 1130}C${CX + 900} ${CY + 1010} ${CX + 540} ${CY + 1000} ${CX + 340} ${CY + 850}C${CX + 200} ${CY + 640} ${CX + 160} ${CY + 350} ${CX + 175} ${CY - 60}Z`;
const kura = Array.from({ length: 26 }, (_, i) => { const x = -150 + i * 12, z = x * 1.05, d = 1 + Math.abs(x) / 260; return `M${CX + z} ${CY + 20 + rnd() * 160}C${CX + z * .8 + rnd() * 20} ${CY + 330} ${CX + z * 1.1} ${CY + 560} ${CX + z * 1.6 * d} ${CY + 800 + rnd() * 160}`; }).join('');
const font = (rodina, soubor, w, st = 'normal') => ['latin-ext', 'latin'].map(s => `@font-face{font-family:'${rodina}';font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${soubor}/files/${soubor}-${s}-${w}-${st}.woff2`).toString('base64')}) format('woff2');unicode-range:${s === 'latin' ? 'U+0000-00FF,U+0131,U+2000-206F' : 'U+0100-02BA,U+1E00-1E9F'}}`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>Rodokmen</title><style>${font('Alegreya', 'alegreya', 700)}${font('Alegreya', 'alegreya', 400)}${font('Alegreya', 'alegreya', 400, 'italic')}${font('Grenze Gotisch', 'grenze-gotisch', 500)}text{font-family:Alegreya,Georgia,serif;fill:#23261f;text-anchor:middle}.p{font-size:28px;font-weight:700}.r{font-size:18px}.m{font-style:italic}</style>
<defs><linearGradient id="z" x2="0" y2="1"><stop stop-color="#e3e9d9"/><stop offset=".78" stop-color="#f4f1e6"/><stop offset="1" stop-color="#ddd9c3"/></linearGradient><linearGradient id="k"><stop stop-color="#3f3022"/><stop offset=".45" stop-color="#735a40"/><stop offset="1" stop-color="#43331f"/></linearGradient><path id="l" d="M0 0C14-22 44-24 62 0C44 24 14 22 0 0Z"/></defs>
<g class="ram"><rect width="${W}" height="${H}" fill="url(#z)"/><rect x="60" y="60" width="${W - 120}" height="${H - 120}" fill="none" stroke="#5a4632" stroke-width="10"/><rect x="88" y="88" width="${W - 176}" height="${H - 176}" fill="none" stroke="#5a4632" stroke-width="3"/></g>
<path class="ram" d="M89 ${CY + 1420}Q${CX - 3200} ${CY + 1180} ${CX} ${CY + 1310}T${W - 89} ${CY + 1420}V${H - 89}H89Z" fill="#8d9a66" fill-opacity=".45"/>
<g opacity=".38">${listy.join('')}</g><g>${kmeny.join('')}</g><g transform="translate(${CX} ${CY})scale(1.36)translate(${-CX} ${-CY})"><path d="${kmen}" fill="url(#k)"/><path d="${kura}" fill="none" stroke="#2b2016" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/></g><g fill="none" stroke-linecap="round">${vetvicky.join('')}</g><g id="jmena">${stitky.join('')}</g>
<g class="ram"><text x="2500" y="${CY + 1230}" style="font:500 820px 'Grenze Gotisch'">Rodokmen</text>${linie.map((l, i) => `<g transform="translate(${W - 4300 + (i % 2) * 2000} ${CY + 960 + (i >> 1) * 280})"><use href="#l" transform="translate(0 -50)scale(2.500)" fill="${l.barva}"/><text x="200" style="font-size:160px;font-weight:700;text-anchor:start">${l.nazev}</text></g>`).join('')}</g></svg>`;
fs.mkdirSync('public/strom', { recursive: true }); fs.writeFileSync('public/strom/rodokmen.svg', svg);

const br = await chromium.launch({ channel: 'chrome' }); const pg = await br.newPage({ viewport: { width: 6000, height: 4000 }, deviceScaleFactor: 1 });
const html = s => `<!doctype html><style>@page{size:1189mm 792.67mm;margin:0}html,body{margin:0}svg{display:block;width:${s};height:auto}</style>${svg}`;
await pg.setContent(html('100vw')); await pg.evaluate(() => document.fonts.ready);
// kontrola: šířka jména se vejde do listu, listy se nepřekrývají a nic nevyčnívá
const test = await pg.evaluate(([W, H]) => { const m = document.querySelector('svg').getScreenCTM().inverse(); return [...document.querySelectorAll('#jmena>g')].map(g => { const t = g.querySelector('text'), p = g.querySelector('path'), a = p.getBBox(), b = t.getBBox(), c = m.multiply(g.getScreenCTM()); return { j: t.textContent, presah: b.width - a.width, r: [[a.x, a.y], [a.x + a.width, a.y], [a.x + a.width, a.y + a.height], [a.x, a.y + a.height]].map(([x, y]) => [c.a * x + c.c * y + c.e, c.b * x + c.d * y + c.f]) }; }); }, [W, H]);
const sat = (a, b) => { for (const q of [a, b]) for (let i = 0; i < 2; i++) { const n = [q[i + 1][1] - q[i][1], q[i][0] - q[i + 1][0]]; const l = Math.hypot(...n); const pr = z => z.map(p => (p[0] * n[0] + p[1] * n[1]) / l); const x = pr(a), y = pr(b); if (Math.min(Math.max(...x), Math.max(...y)) - Math.max(Math.min(...x), Math.min(...y)) < 1) return false; } return true; };
let kol = []; for (let i = 0; i < test.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(test[i].r[0][0] - test[j].r[0][0], test[i].r[0][1] - test[j].r[0][1]) < 900 && sat(test[i].r, test[j].r)) kol.push(test[i].j + ' × ' + test[j].j);
const ven = test.filter(t => t.r.some(([x, y]) => x < 95 || y < 95 || x > W - 95 || y > H - 95)).map(t => t.j), siroke = test.filter(t => t.presah > -6).map(t => t.j + ' ' + t.presah.toFixed(0));
console.log({ jmen: test.length, osob: osoby.length, prekryvy: kol.length, ukazka: kol.slice(0, 12), ven, siroke, svgKB: Math.round(svg.length / 1024) });
if (!process.argv.includes('--rychle')) await pg.pdf({ path: 'public/strom/rodokmen.pdf', width: '1189mm', height: '792.67mm', printBackground: true, pageRanges: '1' });
await pg.screenshot({ path: 'public/strom/rodokmen.png', clip: { x: 0, y: 0, width: 6000, height: 4000 } });
const mala = await br.newPage({ viewport: { width: 2000, height: 1334 } }); await mala.setContent(html('100vw')); await mala.evaluate(() => document.fonts.ready);
const jpg = await mala.screenshot({ type: 'png' }); const wb = await mala.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .84).split(',')[1]; }, jpg.toString('base64')); fs.writeFileSync('public/strom/rodokmen-nahled.webp', Buffer.from(wb, 'base64'));
// úvodní stránka: jen samotný strom na průhledném pozadí
const uvod = await mala.evaluate(() => { document.querySelectorAll('.ram').forEach(e => e.remove()); document.body.style.background = 'transparent'; }).then(() => mala.screenshot({ type: 'png', omitBackground: true, clip: { x: 60, y: 20, width: 1880, height: 1300 } }));
const wu = await mala.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .84).split(',')[1]; }, uvod.toString('base64')); fs.writeFileSync('public/strom/strom-uvod.webp', Buffer.from(wu, 'base64'));
await br.close(); if (test.length !== osoby.length || kol.length || ven.length) process.exitCode = 1;
