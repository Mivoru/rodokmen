// Vyrobí stromy ke stažení (PDF, PNG, SVG) ze stejného rozložení, jaké používá web.
import fs from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { O, R, barva, leta, linie, osoby, generaceCisla, obdobiGenerace } = await vite.ssrLoadModule('/src/lib/data.ts');
const { rozloz, xg, KARTA, VYSKA, SIRKA } = await vite.ssrLoadModule('/src/lib/layout.ts');
const pismo = (r, s, w) => ['latin-ext', 'latin'].map(c => `@font-face{font-family:'${r}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${s}/files/${s}-${c}-${w}-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${c === 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0100-02BA,U+1E00-1E9F'}}`).join('');
const styl = pismo('Alegreya', 'alegreya', 700) + pismo('Alegreya Sans', 'alegreya-sans', 400) + pismo('Alegreya Sans', 'alegreya-sans', 700) + "text{fill:#23261f}.j{font:700 15px Alegreya,serif}.r{font:400 13px 'Alegreya Sans',sans-serif}.c{font:700 16px 'Alegreya Sans',sans-serif;text-anchor:middle}";
const mix = (b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(b.slice(i, i + 2), 16) * p + 255 * (1 - p)).toString(16).padStart(2, '0')).join('');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function kresli(rozbalene) {
  const L = rozloz(rozbalene, new Set()), poz = new Map(L.uzly.map(u => [u.klic, u])), s = []; const y0 = L.mez.y0 - 150, x0 = -40, w = xg(Math.max(...L.uzly.map(u => u.g))) + KARTA + 80, h = L.mez.y1 - y0 + 30;
  generaceCisla.filter(g => g > 2).forEach((g, i) => { const p = obdobiGenerace(g), x = xg(g) + KARTA / 2; s.push(`<rect x="${xg(g) - (SIRKA - KARTA) / 2}" y="${y0}" width="${SIRKA}" height="${h}" fill="${i % 2 ? '#ebe8d8' : '#f4f1e6'}"/><text x="${x}" y="${y0 + 100}" style="font:700 24px Alegreya;text-anchor:middle">${g}. generace</text>${p ? `<text x="${x}" y="${y0 + 124}" style="font:400 16px 'Alegreya Sans';text-anchor:middle">nar. ${p[0]}–${p[1]}</text>` : ''}`); });
  s.push(`<text x="-10" y="${y0 + 60}" style="font:700 44px Alegreya">Rodokmen</text>`); linie.forEach((l, i) => s.push(`<rect x="${270 + i * 190}" y="${y0 + 36}" width="22" height="22" rx="4" fill="${l.barva}"/><text x="${300 + i * 190}" y="${y0 + 55}" style="font:700 22px Alegreya">${l.nazev}</text>`));
  const yk = L.korenY.reduce((a, b) => a + b) / 4;
  L.korenY.forEach((y, j) => s.push(`<path d="M${xg(3)} ${y}H${KARTA + 40}V${yk + (j > 1 ? 26 : -26)}H${KARTA}" fill="none" stroke="${linie[j].barva}" stroke-width="4"/>`));
  s.push(`<rect y="${yk - 44}" width="${KARTA}" height="88" rx="12" fill="#26342a"/><text x="${KARTA / 2}" y="${yk + 7}" style="font:700 20px Alegreya;text-anchor:middle;fill:#fff">Dnešní rodina</text>`);
  for (const v of L.spoje) {
    const p = v.rodice.map(k => poz.get(k)), d = v.deti.map(k => [poz.get(k.klic), k.stav]), xp = xg(v.g), xd = xg(v.g - 1) + KARTA, x = xp - v.posun * (v.hlavni ? .5 : 1), ys = [...p, ...d.map(z => z[0])].map(u => u.y);
    s.push(`<path d="M${x} ${Math.min(...ys)}V${Math.max(...ys)}${p.map(u => `M${xp} ${u.y}H${x}`).join('')}${d.filter(z => z[1] === 'D').map(z => `M${x} ${z[0].y}H${xd}`).join('')}" fill="none" stroke="${barva(O.get(p[0].id))}" stroke-width="${v.hlavni ? 3 : 1.5}"/>`);
    for (const [u, st] of d) if (st !== 'D') s.push(`<path d="M${x} ${u.y}H${xd}" stroke="${barva(O.get(p[0].id))}" stroke-width="${v.hlavni ? 3 : 1.5}" stroke-dasharray="6 5"/>`);
  }
  for (const u of L.uzly) {
    const o = O.get(u.id), b = barva(o), z = o.pohlavi === 'F', X = xg(u.g), jm = (u.kopie ? '↗ ' : '') + o.jmeno;
    s.push(`<g transform="translate(${X} ${u.y})"><rect y="${-VYSKA / 2}" width="${KARTA}" height="${VYSKA}" rx="${z ? VYSKA / 2 : 5}" fill="${u.kopie ? '#fff' : mix(b, u.predek ? .2 : .07)}" stroke="${b}" stroke-width="${u.predek ? 2 : 1.5}"${o.jistota === 'dolozeno' ? '' : ' stroke-dasharray="7 4"'}/><rect x="5" y="-15" width="27" height="30" rx="${z ? 13.5 : 4}" fill="${u.predek ? b : 'none'}" stroke="${b}" stroke-width="1.5"/><text x="18.500" y="5.500" class="c"${u.predek ? ' style="fill:#fff"' : ''}>${o.generace}</text><text x="39" y="-3" class="j"${jm.length > 22 ? ` textLength="152" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(jm)}</text><text x="39" y="13" class="r">${esc(leta(o))}</text></g>`);
  }
  const ch = L.uzly.filter((u, i) => L.uzly.some((q, j) => j > i && q.g === u.g && Math.abs(q.y - u.y) < VYSKA)); if (ch.length) throw new Error('Překryté karty: ' + ch.map(u => u.id));
  return { w, h, n: new Set(L.uzly.map(u => u.id)).size, ids: new Set(L.uzly.map(u => u.id)), svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w}" height="${h}"><title>Rodokmen</title><style>${styl}</style><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#f4f1e6"/>${s.join('')}</svg>` };
}
fs.mkdirSync('public/strom', { recursive: true });
const predci = osoby.filter(o => o.predek).map(o => o.cislo), verze = [['predci', kresli(new Set())], ['vsichni', kresli(new Set(predci))]];
await vite.close(); 
// Rodiče a sourozenci přiženěných partnerů ve stromu místo nemají, mají jen vlastní stránku. Chybějící předek je ale chyba.
const vStromu = verze[1][1].ids, chybi = osoby.filter(o => !vStromu.has(o.id));
if (chybi.some(o => o.predek) || chybi.length > osoby.length / 20) throw new Error(`Ve stromu je ${vStromu.size} osob z ${osoby.length}`);
if (chybi.length) console.log(`mimo strom ${chybi.length} osob z rodin přiženěných partnerů: ${chybi.map(o => o.jmeno).join(', ')}`);
const br = await chromium.launch({ channel: 'chrome' });
await Promise.all(verze.map(async ([n, v]) => {
  fs.writeFileSync(`public/strom/rodokmen-${n}.svg`, v.svg); const p = await br.newPage({ viewport: { width: Math.ceil(v.w), height: 1000 } });
  await p.setContent(`<!doctype html><style>@page{size:${v.w}px ${v.h}px;margin:0}body{margin:0}svg{display:block}</style>${v.svg}`); await p.evaluate(() => document.fonts.ready);
  const k = Math.min(1, 19000 / v.h); // stránka PDF smí mít nejvýš 14 400 bodů (19 200 px), vyšší strom se zmenší, text zůstane vektorový
  await p.pdf({ path: `public/strom/rodokmen-${n}.pdf`, width: Math.ceil(v.w * k) + 'px', height: Math.ceil(v.h * k) + 1 + 'px', scale: k, printBackground: true });
  // Snímek stránky se nad 16 384 px opakuje, proto obrázek kreslí plátno.
  const png = await p.evaluate(async ({ svg, w, h }) => {
    const i = new Image(); i.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await i.decode();
    const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); c.getContext('2d').drawImage(i, 0, 0);
    const f = new FileReader(); f.readAsDataURL(await new Promise(r => c.toBlob(r, 'image/png'))); await new Promise(r => { f.onload = r; }); return f.result.split(',')[1];
  }, { svg: v.svg, w: v.w, h: v.h });
  fs.writeFileSync(`public/strom/rodokmen-${n}.png`, Buffer.from(png, 'base64')); console.log(n, v.n, 'osob', Math.round(v.w), '×', Math.round(v.h));
}));
await br.close();
