// Kontroly dat před sestavením: úplnost odkazů, logika vztahů a ochrana soukromí.
import fs from 'node:fs';
const cti = n => JSON.parse(fs.readFileSync(`src/data/${n}.json`, 'utf8')); const ch = [];
const osoby = cti('osoby'), rod = cti('manzelstvi'), vaz = cti('rodic-dite'), zaz = cti('zaznamy'), pri = cti('pribehy'), uda = cti('udalosti');
const O = new Map(osoby.map(o => [o.id, o])), R = new Map(rod.map(r => [r.id, r])); const je = (x, kde) => { if (x && !O.has(x)) ch.push(`${kde}: neznámá osoba ${x}`); };
if (O.size !== osoby.length) ch.push('Opakovaný identifikátor osoby');
for (const r of rod) { je(r.otec, r.id); je(r.matka, r.id); if (r.otec && O.get(r.otec)?.pohlavi !== 'M') ch.push(`${r.id}: otec není muž`); if (r.matka && O.get(r.matka)?.pohlavi !== 'F') ch.push(`${r.id}: matka není žena`); }
const rodice = new Map(); for (const v of vaz) { je(v.dite, v.rodina); if (!R.has(v.rodina)) ch.push(`Neznámá rodina ${v.rodina}`); if (rodice.has(v.dite)) ch.push(`${v.dite} má dvoje rodiče`); const r = R.get(v.rodina); rodice.set(v.dite, [r.otec, r.matka].filter(Boolean)); }
for (const o of osoby) { const jdi = (x, c) => { for (const p of rodice.get(x) ?? []) { if (c.has(p)) { ch.push(`Kruh v předcích: ${o.id}`); return; } jdi(p, new Set([...c, p])); } }; jdi(o.id, new Set([o.id])); for (const n of o.nalezy) if (!zaz[n]) ch.push(`${o.id}: chybí záznam ${n}`); if (!o.predek && !rodice.has(o.id) && !rod.some(r => r.otec === o.id || r.matka === o.id)) ch.push(`${o.id} není s nikým spojen`); }
for (const [d, ps] of rodice) for (const p of ps) { const a = O.get(p).narozeni, b = O.get(d).narozeni; if (a?.rok && b?.rok && b.rok - a.rok < 14) ch.push(`${d}: rodič ${p} je příliš mladý`); }
for (const p of pri) p.osoby.forEach(x => je(x, p.id)); for (const s of uda.stehovani) s.osoby.forEach(x => je(x, s.titul));
// Soukromí: po roce 1910 jen osoby s doloženým úmrtím, po roce 1915 jen roky (výjimkou jsou děti zemřelé v dětství)
for (const o of osoby) { const n = o.narozeni?.rok ?? o.rokRazeni; if (n > 1910 && !o.umrti?.rok) ch.push(`${o.id}: může žít, nezveřejňovat`); if (n > 1915 && !o.omezeno && o.umrti?.rok - n > 15) ch.push(`${o.id}: uvádět jen roky`); if (o.generace < 3) ch.push(`${o.id}: příliš mladá generace`); }
const vse = fs.readdirSync('src/data').map(f => fs.readFileSync('src/data/' + f, 'utf8')).join(''); if (/[\w.]+@[\w-]+\.\w+/.test(vse)) ch.push('V datech je e-mail');
if (ch.length) { console.error(ch.join('\n')); process.exit(1); } console.log(`Data v pořádku: ${osoby.length} osob, ${rod.length} rodin, ${vaz.length} vazeb dětí na rodiče.`);
