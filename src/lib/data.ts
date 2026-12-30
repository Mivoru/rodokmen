import osobyJson from '../data/osoby.json';
import manzelstviJson from '../data/manzelstvi.json';
import rodicDiteJson from '../data/rodic-dite.json';
import zaznamyJson from '../data/zaznamy.json';
import pribehyJson from '../data/pribehy.json';
import udalostiJson from '../data/udalosti.json';
import vetveJson from '../data/vetve.json';

export type Udaj = { text: string; rok: number | null; typ: string; datum?: string; misto?: string } | null;
export type Jistota = 'dolozeno' | 'pravdepodobne' | 'hypoteza';
export type Osoba = {
  id: string; jmeno: string; prijmeni: string; pohlavi: string; predek: boolean; cislo?: number; generace: number;
  linie: string; vetev: number | null; narozeni: Udaj; umrti: Udaj; popis: string; stav: string; prameny: string;
  nalezy: string[]; povolani: string[]; mista: string[]; rokRazeni: number; rokOdhad?: boolean; pres: string[];
  jistota: Jistota; provdana?: string; omezeno?: boolean; prizeny?: boolean; totozny?: string; zijici?: boolean; pozn?: string;
};
export type Rodina = {
  id: string; otec: string | null; matka: string | null; svatba: Udaj; stav: string; nalezy: string[];
  soukrome?: boolean; bezSvatby?: boolean; pozn?: string; deti: { id: string; stav: string }[];
};
export type Zaznam = { nadpis: string; stav: string; text: string; zdroj: string; predek: number };
export type Pribeh = { id: string; titul: string; obdobi: string; tema: string; osoby: string[]; jistota: Jistota; text: string[]; nevime: string };

export const osoby = osobyJson as unknown as Osoba[];
export const O = new Map(osoby.map(o => [o.id, o]));
export const rodiny: Rodina[] = (manzelstviJson as unknown as Omit<Rodina, 'deti'>[]).map(r => ({ ...r, deti: [] }));
export const R = new Map(rodiny.map(r => [r.id, r]));
for (const v of rodicDiteJson) R.get(v.rodina)!.deti.push({ id: v.dite, stav: v.stav });
export const zaznamy = zaznamyJson as unknown as Record<string, Zaznam>;
export const pribehy = pribehyJson as unknown as Pribeh[];
export const udalosti = udalostiJson as {
  dejiny: { rok: number; do?: number; titul: string }[];
  stehovani: { rok: number; titul: string; osoby: string[]; poznamka: string }[];
};
export const linie = vetveJson.linie;
export const vetve = vetveJson.vetve;

const puvod = new Map<string, Rodina>();
const manz = new Map<string, Rodina[]>();
function zapoj(r: Rodina) {
  for (const d of r.deti) puvod.set(d.id, r);
  for (const p of [r.otec, r.matka]) if (p) manz.set(p, [...(manz.get(p) ?? []).filter(x => x !== r), r]);
}
rodiny.forEach(zapoj);
for (const l of manz.values()) l.sort((a, b) => rokRodiny(a) - rokRodiny(b));

function rokRodiny(r: Rodina) {
  return r.svatba?.rok ?? Math.min(9999, ...r.deti.map(d => O.get(d.id)!.rokRazeni));
}
export const rodinaPuvodu = (id: string) => puvod.get(id);
export const rodinyOsoby = (id: string) => manz.get(id) ?? [];
export const partner = (r: Rodina, id: string) => (r.otec === id ? r.matka : r.otec);
export const rodice = (id: string) => {
  const r = puvod.get(id);
  return r ? [r.otec, r.matka].filter((x): x is string => !!x) : [];
};
export const deti = (id: string) => rodinyOsoby(id).flatMap(r => r.deti.map(d => d.id));
export function sourozenci(id: string) {
  const r = puvod.get(id);
  if (!r) return { vlastni: [] as string[], polorodi: [] as string[] };
  const vlastni = r.deti.map(d => d.id).filter(x => x !== id);
  const polorodi = [r.otec, r.matka].flatMap(p => (p ? deti(p) : [])).filter(x => x !== id && !vlastni.includes(x));
  return { vlastni, polorodi: [...new Set(polorodi)] };
}
function rozsir(id: string, krok: (x: string) => string[]) {
  const s = new Set<string>(); const q = [id];
  while (q.length) for (const n of krok(q.pop()!)) if (!s.has(n)) { s.add(n); q.push(n); }
  return s;
}
export const predci = (id: string) => rozsir(id, rodice);
export const potomci = (id: string) => rozsir(id, deti);

/** Vzdálenosti ke všem předkům včetně sebe. */
function nahoru(id: string) {
  const m = new Map<string, { d: number; z: string | null }>([[id, { d: 0, z: null }]]); const q = [id];
  while (q.length) { const x = q.shift()!; for (const r of rodice(x)) if (!m.has(r)) { m.set(r, { d: m.get(x)!.d + 1, z: x }); q.push(r); } }
  return m;
}
export type Cesta = { spolecni: string[]; a: string[]; b: string[]; pres?: string };
export function cesta(a: string, b: string): Cesta | null {
  const A = nahoru(a), B = nahoru(b); let best = Infinity; let spol: string[] = [];
  for (const [k, v] of A) {
    const w = B.get(k); if (!w) continue; const d = v.d + w.d;
    if (d < best) { best = d; spol = [k]; } else if (d === best) spol.push(k);
  }
  const vede = (m: typeof A, k: string) => { const l = [k]; let x = m.get(k)!.z; while (x) { l.push(x); x = m.get(x)!.z; } return l; };
  if (spol.length) return { spolecni: spol, a: vede(A, spol[0]), b: vede(B, spol[0]) };
  // společní potomci: dva předkové, jejichž linie se setkají až v mladší generaci
  const pa = potomci(a); pa.add(a); const pb = potomci(b); pb.add(b);
  for (const r of rodiny) if (r.otec && r.matka) {
    const [x, y] = pa.has(r.otec) && pb.has(r.matka) ? [r.otec, r.matka] : pa.has(r.matka) && pb.has(r.otec) ? [r.matka, r.otec] : [null, null];
    if (!x || !y) continue;
    const dolu = (od: string, k: string) => { const m = nahoru(k); if (!m.has(od)) return [k]; const l = [od]; let z = m.get(od)!.z; while (z) { l.push(z); z = m.get(z)!.z; } return l; };
    return { spolecni: [], a: dolu(a, x), b: dolu(b, y), pres: r.id };
  }
  return null;
}

export const barva = (o: Osoba) => vetve.find(v => v.cislo === o.vetev)?.barva ?? linie.find(l => l.id === o.linie)!.barva;
export const barvaLinie = (id: string) => linie.find(l => l.id === id)!.barva;
export const nazevVetve = (o: Osoba) => {
  const l = linie.find(x => x.id === o.linie)!; const v = vetve.find(x => x.cislo === o.vetev);
  return v ? `větev ${v.nazev}` : `rod ${l.nazev}`;
};
const PRED: Record<string, string> = { přesně: '', asi: 'asi ', před: 'před ', po: 'po ', mezi: 'asi ' };
export const kratce = (u: Udaj) => (u?.rok ? PRED[u.typ] + u.rok : u ? u.text : '?');
export function leta(o: Osoba) {
  if (o.zijici) return o.pozn ?? 'dnešní rodina';
  if (!o.narozeni && !o.umrti) return o.rokRazeni ? `žil${o.pohlavi === 'F' ? 'a' : ''} kolem ${Math.round((o.rokRazeni + 30) / 10) * 10}` : '';
  return `${o.narozeni ? '* ' + kratce(o.narozeni) : ''}${o.narozeni && o.umrti ? '  ' : ''}${o.umrti ? '† ' + kratce(o.umrti) : ''}`;
}
export const JISTOTA: Record<Jistota, { nazev: string; popis: string }> = {
  dolozeno: { nazev: 'Doloženo', popis: 'Osobu i její vazbu na rodinu potvrzuje zápis v matrice nebo jiném prameni.' },
  pravdepodobne: { nazev: 'Pravděpodobné', popis: 'Jména, místo a věk souhlasí, ale přímý důkaz ještě chybí.' },
  hypoteza: { nazev: 'Hypotéza', popis: 'Osoba je pravděpodobná a linie k ní navíc vede přes další neověřený článek.' },
};
export const cz = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n >= 2 && n <= 4 ? b : c}`;
export const bezDiakritiky = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function hledej(q: string, max = 30, zdroj = osoby) {
  const w = bezDiakritiky(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
  return zdroj.map(o => {
    const j = bezDiakritiky(o.jmeno); const t = bezDiakritiky(`${o.jmeno} ${o.provdana ?? ''} ${o.narozeni?.text ?? ''} ${o.umrti?.text ?? ''} ${o.popis} ${o.mista.join(' ')}`);
    if (!w.every(x => t.includes(x))) return null;
    return { o, s: w.reduce((n, x) => n + (j.split(' ').some(y => y.startsWith(x)) ? 4 : j.includes(x) ? 2 : 0), 0) + (o.predek ? 1 : 0) };
  }).filter(x => !!x).sort((a, b) => b!.s - a!.s || b!.o.rokRazeni - a!.o.rokRazeni).slice(0, max).map(x => x!.o);
}
export const generaceCisla = [...new Set(osoby.map(o => o.generace))].sort((a, b) => a - b);
export const nazevGenerace = (g: number) => (g ? `${g}. generace` : 'Nejmladší generace');
/** Rodokmen vychází od manželů (6 a 7). Jejich děti a vnoučata jsou si rovni, čísla 1 až 3 slouží jen k číslování. */
export const jePredek = (o: Osoba) => o.predek && o.cislo! > 3;
export function obdobiGenerace(g: number) {
  const l = osoby.filter(o => o.generace === g && o.predek && !o.zijici).map(o => o.rokRazeni).sort((a, b) => a - b);
  return l.length ? ([l[0], l[l.length - 1]] as const) : null;
}

export type Udalost = { rok: number; datum: string; typ: 'narozeni' | 'svatba' | 'umrti' | 'stehovani' | 'dejiny'; titul: string; pozn?: string; osoby: string[]; linie?: string; asi?: boolean; do?: number };
const nepresne = (u: Udaj) => !!u && u.typ !== 'přesně';
export const vsechnyUdalosti: Udalost[] = [
  // Jan Matys starší stojí v rodokmenu na dvou místech, na ose stačí jednou
  ...osoby.filter(o => o.id !== 'a6732').flatMap(o => {
    const l: Udalost[] = [];
    if (o.narozeni?.rok) l.push({ rok: o.narozeni.rok, datum: o.narozeni.datum ?? `${o.narozeni.rok}`, typ: 'narozeni', titul: o.jmeno, pozn: o.narozeni.text, osoby: [o.id], linie: o.linie, asi: nepresne(o.narozeni) });
    if (o.umrti?.rok && !['po', 'před', 'mezi'].includes(o.umrti.typ)) l.push({ rok: o.umrti.rok, datum: o.umrti.datum ?? `${o.umrti.rok}`, typ: 'umrti', titul: o.jmeno, pozn: o.umrti.text, osoby: [o.id], linie: o.linie, asi: nepresne(o.umrti) });
    return l;
  }),
  ...rodiny.filter(r => r.svatba?.rok && !['před', 'po', 'mezi'].includes(r.svatba.typ)).map(r => ({
    rok: r.svatba!.rok!, datum: r.svatba!.datum ?? `${r.svatba!.rok}`, typ: 'svatba' as const, osoby: [r.otec, r.matka].filter((x): x is string => !!x),
    titul: [r.otec, r.matka].filter(Boolean).map(x => O.get(x!)!.jmeno).join(' a '), pozn: r.svatba!.text, linie: O.get((r.otec ?? r.matka)!)!.linie, asi: nepresne(r.svatba),
  })),
  ...udalosti.stehovani.map(s => ({ rok: s.rok, datum: `${s.rok}`, typ: 'stehovani' as const, titul: s.titul, pozn: s.poznamka, osoby: s.osoby, linie: O.get(s.osoby[0])!.linie, asi: true })),
  ...udalosti.dejiny.map(d => ({ rok: d.rok, do: d.do, datum: `${d.rok}`, typ: 'dejiny' as const, titul: d.titul, osoby: [] })),
].sort((a, b) => a.datum.localeCompare(b.datum));

// Dnešní rodina. Po zadání hesla se přidá k veřejným datům jen v paměti otevřené stránky, po zamčení zase zmizí.
export type Clen = { id: string; verejna?: string; jmeno?: string; pohlavi?: string; linie?: string; s: number; r: number; pozn?: string; popis?: string; prizeny?: boolean };
export type DnesniRodina = { osoby: Clen[]; rodiny: { rodice: string[]; deti: string[]; bezSvatby?: boolean; pozn?: string }[]; linie: typeof linie; vetve: typeof vetve };
let dnesni: DnesniRodina | null = null; let verze = 0; let vrat: (() => void)[] = []; const posluchaci = new Set<() => void>();
export const dnesniRodina = () => dnesni;
export const verzeDat = () => verze;
export const sledujData = (f: () => void) => { posluchaci.add(f); return () => { posluchaci.delete(f); }; };
const zmena = () => { verze++; posluchaci.forEach(f => f()); };
export const idClena = (c: Clen) => c.verejna ?? (/^\d+$/.test(c.id) ? 'a' + c.id : c.id);
function pridej<T>(pole: T[], nove: T[]) { const n = pole.length; pole.push(...nove); vrat.push(() => { pole.length = n; }); }
export function odemkniRodinu(d: DnesniRodina) {
  if (dnesni) return; dnesni = d; const id = new Map(d.osoby.map(c => [c.id, idClena(c)]));
  pridej(linie, d.linie); pridej(vetve, d.vetve);
  const lide = d.osoby.filter(c => !c.verejna).map((c): Osoba => {
    const cislo = /^\d+$/.test(c.id) ? +c.id : undefined;
    return { id: idClena(c), jmeno: c.jmeno!, prijmeni: c.jmeno!.split(' ').pop()!, pohlavi: c.pohlavi!, predek: !!cislo, cislo, generace: c.s, linie: c.linie!, vetev: d.vetve.find(v => v.linie === c.linie)?.cislo ?? null,
      narozeni: null, umrti: null, popis: c.popis ?? '', stav: 'D', prameny: '', nalezy: [], povolani: [], mista: [], rokRazeni: 2060 - 30 * c.s, pres: [], jistota: 'dolozeno', zijici: true, pozn: c.pozn, prizeny: c.prizeny }; // rokRazeni slouží jen k řazení
  });
  pridej(osoby, lide); for (const o of lide) { O.set(o.id, o); vrat.push(() => { O.delete(o.id); puvod.delete(o.id); manz.delete(o.id); }); }
  for (const x of d.rodiny) {
    const p = x.rodice.map(k => id.get(k)!), deti = x.deti.map(k => ({ id: id.get(k)!, stav: 'D' })); const kdo = (z: string) => p.find(k => O.get(k)!.pohlavi === z) ?? null;
    const otec = kdo('M'), matka = kdo('F'); const je = rodiny.find(r => p.length && r.otec === otec && r.matka === matka);
    if (je) { const byly = je.deti, skryte = je.soukrome; je.deti = [...byly, ...deti]; je.soukrome = false; vrat.push(() => { je.deti = byly; je.soukrome = skryte; }); zapoj(je); }
    else { const r: Rodina = { id: `${otec ?? 'x'}-${matka ?? 'x'}-${deti[0]?.id ?? ''}`, otec, matka, svatba: null, stav: 'D', nalezy: [], deti, bezSvatby: x.bezSvatby, pozn: x.pozn }; pridej(rodiny, [r]); R.set(r.id, r); vrat.push(() => { R.delete(r.id); }); zapoj(r); }
  }
  const g = [...new Set(lide.map(o => o.generace))].filter(x => !generaceCisla.includes(x)).sort((a, b) => a - b);
  generaceCisla.unshift(...g); vrat.push(() => { generaceCisla.splice(0, g.length); });
  zmena();
}
export function zamkniRodinu() { if (!dnesni) return; vrat.reverse().forEach(f => f()); vrat = []; dnesni = null; zmena(); }
