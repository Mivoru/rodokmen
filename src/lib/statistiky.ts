// Výpočty pro záložku Statistiky. Čisté funkce nad daty z data.ts, bez vlastního stavu.
import mistaJson from '../data/mista.json';
import { O, osoby, rodiny, rodice, deti, predci, rodinyOsoby, jePredek, bezDiakritiky, type Osoba, type Rodina, type Udaj } from './data';

export const SOURADNICE = mistaJson as unknown as Record<string, [number, number]>;
const NAZVY = Object.keys(SOURADNICE).sort((a, b) => b.length - a.length);
const VZORY = NAZVY.map(n => [n, new RegExp(`(^|[^\\p{L}])${n}(?![\\p{L}])`, 'u')] as const);

/** Obec události. U údajů „před“, „po“ a „mezi“ místo patří k jinému zápisu, proto se nebere. */
export function obec(u: Udaj): string | null {
  if (!u || u.typ === 'před' || u.typ === 'po' || u.typ === 'mezi') return null;
  const m = u.misto?.replace(/ \d+$/, '');
  if (m && SOURADNICE[m]) return m;
  return VZORY.find(([, r]) => r.test(u.text))?.[0] ?? null;
}

const presny = (u: Udaj) => (u?.rok && u.typ === 'přesně' ? u : null);
/** Celé roky mezi dvěma přesnými údaji. Bez celého data se počítá rozdíl letopočtů. */
function let_(a: NonNullable<Udaj>, b: NonNullable<Udaj>) {
  if (a.datum && b.datum) return +b.datum.slice(0, 4) - +a.datum.slice(0, 4) - (b.datum.slice(5) < a.datum.slice(5) ? 1 : 0);
  return b.rok! - a.rok!;
}
export function vekDoziti(o: Osoba) {
  const a = presny(o.narozeni), b = presny(o.umrti); if (o.zijici || !a || !b) return null;
  const v = let_(a, b); return v >= 0 && v <= 110 ? v : null;
}

export type Filtr = { rozsah: 'vse' | 'predci' | 'pokrevni'; strana: '' | 'o' | 'm'; prijmeni: string; vychozi: string; od: number; do: number };
// pohyblivé e: Čapek a Čapková, Němec a Němcová
export const klicPrijmeni = (p: string) => bezDiakritiky(p).replace(/ova$/, '').replace(/[ay]$/, '').replace(/e([kc])$/, '$1');
export function seznamPrijmeni(zdroj = osoby) {
  const m = new Map<string, { n: number; tvary: Map<string, number> }>();
  // u lidí bez známého příjmení je posledním slovem křestní jméno; ženská křestní jména se proto vynechávají
  const krestni = new Set(osoby.filter(o => o.pohlavi === 'F').map(o => o.jmeno.split(/[ ,]/)[0]));
  for (const o of zdroj) {
    if (krestni.has(o.prijmeni) || !/^\p{Lu}\p{Ll}{2,}/u.test(o.prijmeni)) continue;
    const k = klicPrijmeni(o.prijmeni); const x = m.get(k) ?? { n: 0, tvary: new Map() }; m.set(k, x); x.n++;
    // jako popisek má přednost mužský tvar
    x.tvary.set(o.prijmeni, (x.tvary.get(o.prijmeni) ?? 0) + (o.pohlavi === 'M' ? 1000 : 1));
  }
  return [...m].map(([k, x]) => ({ k, n: x.n, nazev: [...x.tvary].sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.n - a.n || a.nazev.localeCompare(b.nazev, 'cs'));
}

function dolu(od: Iterable<string>) {
  const s = new Set(od); const q = [...s];
  while (q.length) for (const d of deti(q.pop()!)) if (!s.has(d)) { s.add(d); q.push(d); }
  return s;
}
/** Přímí předci výchozí osoby (včetně ní), případně jen otcovská nebo mateřská polovina. Bez výchozí osoby celý kmen. */
export function kmen(f: Pick<Filtr, 'vychozi' | 'strana'>) {
  if (f.vychozi) {
    if (!f.strana) return new Set([f.vychozi, ...predci(f.vychozi)]);
    const r = rodice(f.vychozi).find(x => O.get(x)!.pohlavi === (f.strana === 'o' ? 'M' : 'F'));
    return new Set(r ? [r, ...predci(r)] : []);
  }
  // čísla 12 a 13 jsou otcovská polovina kmene, 14 a 15 mateřská
  return new Set(osoby.filter(o => jePredek(o) && (!f.strana || (o.generace >= 3 && (o.cislo! >> (o.generace - 3) < 14) === (f.strana === 'o')))).map(o => o.id));
}

export function vyber(f: Filtr) {
  let ids: Set<string>;
  if (f.rozsah === 'predci') ids = kmen(f);
  else if (f.rozsah === 'pokrevni') ids = dolu(kmen(f));
  else if (!f.strana) ids = new Set(osoby.map(o => o.id));
  else if (!f.vychozi) ids = new Set(osoby.filter(o => (o.linie === 'macela' || o.linie === 'pribyl') === (f.strana === 'o')).map(o => o.id));
  else { ids = dolu(kmen(f)); for (const id of [...ids]) for (const r of rodinyOsoby(id)) for (const p of [r.otec, r.matka]) if (p) ids.add(p); }
  // Jan Matys starší stojí v rodokmenu na dvou místech, počítá se jednou
  if (ids.has('a6732') && ids.has('a13672')) ids.delete('a6732');
  const klic = f.prijmeni;
  const lide = osoby.filter(o => ids.has(o.id) && (!klic || klicPrijmeni(o.prijmeni) === klic) && o.rokRazeni >= f.od && o.rokRazeni <= f.do);
  const set = new Set(lide.map(o => o.id));
  const rod = rodiny.filter(r => (r.otec && set.has(r.otec)) || (r.matka && set.has(r.matka)));
  return { lide, rod };
}

export const prumer = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
function cetnosti(a: string[], kolik = 10) {
  const m = new Map<string, number>(); for (const x of a) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'cs')).slice(0, kolik);
}

export type TypUdalosti = 'narozeni' | 'svatba' | 'umrti';
export type Bod = { typ: TypUdalosti; obec: string | null; rok: number | null; osoby: string[] };
/** Události vybraných lidí pro mapu, omezené na zvolené období podle roku události. */
export function udalostiVyberu(lide: Osoba[], rod: Rodina[], od: number, doR: number) {
  const l: Bod[] = [];
  const pridej = (typ: TypUdalosti, u: Udaj, kdo: string[]) => { if (u && (!u.rok || (u.rok >= od && u.rok <= doR))) l.push({ typ, obec: obec(u), rok: u.rok, osoby: kdo }); };
  for (const o of lide) { pridej('narozeni', o.narozeni, [o.id]); pridej('umrti', o.umrti, [o.id]); }
  for (const r of rod) pridej('svatba', r.svatba, [r.otec, r.matka].filter((x): x is string => !!x));
  return l;
}

function vzdalenost([a, b]: [number, number], [c, d]: [number, number]) {
  const r = Math.PI / 180; const h = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export type Vek = { vek: number; id: string };
export function spocti(f: Filtr) {
  const { lide, rod } = vyber(f);

  const doziti = lide.flatMap(o => { const v = vekDoziti(o); return v === null ? [] : [{ vek: v, id: o.id, rok: o.narozeni!.rok! }]; });
  const nejstarsi = doziti.reduce<(typeof doziti)[number] | null>((m, x) => (!m || x.vek > m.vek ? x : m), null);
  const sDetmi = rod.filter(r => r.deti.length);
  const nejvetsi = sDetmi.reduce<Rodina | null>((m, r) => (!m || r.deti.length > m.deti.length ? r : m), null);
  const maxDeti = nejvetsi?.deti.length ?? 0;
  const rozlozeniDeti = Array.from({ length: maxDeti }, (_, i) => sDetmi.filter(r => r.deti.length === i + 1).length);

  const rodicVek = { M: { prvni: [] as Vek[], posledni: [] as Vek[] }, F: { prvni: [] as Vek[], posledni: [] as Vek[] } };
  const rozestupy: number[] = [];
  for (const r of sDetmi) {
    const k = r.deti.map(d => O.get(d.id)!).filter(o => presny(o.narozeni)).map(o => o.narozeni!).sort((a, b) => (a.datum ?? `${a.rok}`).localeCompare(b.datum ?? `${b.rok}`));
    if (!k.length) continue;
    for (const id of [r.otec, r.matka]) {
      const o = id ? O.get(id)! : null; const a = o && presny(o.narozeni); if (!o || !a) continue;
      const s = rodicVek[o.pohlavi === 'F' ? 'F' : 'M'];
      for (const [kam, ditko] of [[s.prvni, k[0]], [s.posledni, k[k.length - 1]]] as const) { const v = let_(a, ditko); if (v >= 14 && v <= 75) kam.push({ vek: v, id: o.id }); }
    }
    // rozestup jen tam, kde známe přesné narození všech dětí, jinak by mezera vyšla větší
    if (k.length === r.deti.length) for (let i = 1; i < k.length; i++) {
      const a = k[i - 1], b = k[i];
      rozestupy.push(a.datum && b.datum ? (Date.parse(b.datum) - Date.parse(a.datum)) / 31557600000 : b.rok! - a.rok!);
    }
  }

  // Dětská úmrtnost: jen děti, u kterých víme, zda se daného věku dožily
  const detiVse = [...new Set(sDetmi.flatMap(r => r.deti.map(d => d.id)))].map(i => O.get(i)!).filter(o => presny(o.narozeni) && !o.zijici);
  const osud = (o: Osoba, k: number): boolean | null => {
    const v = vekDoziti(o); if (v !== null) return v < k;
    const u = o.umrti; if (u?.rok && (u.typ === 'po' || u.typ === 'mezi') && u.rok - o.narozeni!.rok! > k) return false;
    return k <= 15 && rodinyOsoby(o.id).length ? false : null;
  };
  const umrtnost = (l: Osoba[]) => [1, 5, 15].map(k => { const x = l.map(o => osud(o, k)).filter(v => v !== null); return { k, n: x.length, zemrelo: x.filter(Boolean).length }; });
  const stoleti = [...new Set(detiVse.map(o => Math.floor(o.narozeni!.rok! / 100)))].sort();
  const umrtnostStoleti = stoleti.map(s => ({ s: s * 100, v: umrtnost(detiVse.filter(o => Math.floor(o.narozeni!.rok! / 100) === s)) }));

  const set = new Set(lide.map(o => o.id));
  const svatbaVek = { M: [] as number[], F: [] as number[] };
  for (const o of lide) {
    const s = rodinyOsoby(o.id).find(r => r.svatba)?.svatba ?? null; const a = presny(o.narozeni), b = presny(s); if (!a || !b) continue;
    const v = let_(a, b); if (v >= 14 && v <= 80) svatbaVek[o.pohlavi === 'F' ? 'F' : 'M'].push(v);
  }
  const rozdil = rod.flatMap(r => { if (!r.svatba || !r.otec || !r.matka) return []; const a = presny(O.get(r.otec)!.narozeni), b = presny(O.get(r.matka)!.narozeni); return a && b ? [b.rok! - a.rok!] : []; });

  const padesatileti = [...new Set(doziti.map(x => Math.floor(x.rok / 50) * 50))].sort((a, b) => a - b).map(od => {
    const v = doziti.filter(x => x.rok >= od && x.rok < od + 50).map(x => x.vek), d = v.filter(x => x >= 15);
    return { od, n: v.length, vse: prumer(v)!, n15: d.length, od15: prumer(d) };
  });

  const jmena = (p: string) => cetnosti(lide.filter(o => o.pohlavi === p).map(o => o.jmeno.split(/[ ,]/)[0]).filter(x => /^\p{Lu}\p{Ll}+$/u.test(x)));
  const prij = seznamPrijmeni(lide).slice(0, 10).map(x => [x.nazev, x.n] as [string, number]);

  const ev = udalostiVyberu(lide, rod, f.od, f.do);
  const mesice = (['narozeni', 'svatba', 'umrti'] as const).map(typ => {
    const m = Array<number>(12).fill(0);
    const zdroj = typ === 'svatba' ? rod.map(r => r.svatba) : lide.map(o => o[typ]);
    for (const u of zdroj) if (u?.datum && u.typ === 'přesně' && u.rok! >= f.od && u.rok! <= f.do) m[+u.datum.slice(5, 7) - 1]++;
    return { typ, m, n: m.reduce((a, b) => a + b, 0) };
  });
  const km = lide.flatMap(o => { const a = obec(o.narozeni), b = obec(o.umrti); return a && b ? [vzdalenost(SOURADNICE[a], SOURADNICE[b])] : []; });
  const obce = cetnosti(ev.flatMap(e => (e.obec ? [e.obec] : [])));

  // Úplnost: místa v kmeni po generacích od výchozí osoby (bez ní od generace praprarodičů kmene)
  const uplnost: { g: number; moznych: number; nalezeno: number }[] = [];
  if (f.vychozi) {
    let uroven = f.strana ? rodice(f.vychozi).filter(x => O.get(x)!.pohlavi === (f.strana === 'o' ? 'M' : 'F')) : rodice(f.vychozi);
    for (let d = 1; uroven.length && d < 30; d++) {
      uplnost.push({ g: d, moznych: 2 ** d / (f.strana ? 2 : 1), nalezeno: uroven.filter(x => set.has(x) || (x === 'a6732' && set.has('a13672'))).length });
      uroven = uroven.flatMap(rodice);
    }
  } else {
    const k = kmen(f);
    for (const g of [...new Set(osoby.filter(o => k.has(o.id) && o.generace >= 3).map(o => o.generace))].sort((a, b) => a - b))
      uplnost.push({ g, moznych: 2 ** g / (f.strana ? 4 : 1), nalezeno: osoby.filter(o => o.generace === g && k.has(o.id) && (set.has(o.id) || (o.id === 'a6732' && set.has('a13672')))).length });
  }

  const podlePohlavi = (['M', 'F'] as const).map(p => {
    const l = lide.filter(o => o.pohlavi === p), veky = l.map(vekDoziti).filter((v): v is number => v !== null), d = veky.filter(v => v >= 15);
    const cesty = l.flatMap(o => { const a = obec(o.narozeni), b = obec(o.umrti); return a && b ? [vzdalenost(SOURADNICE[a], SOURADNICE[b])] : []; });
    return { n: l.length, veky, dospeli: d, umrtnost: umrtnost(detiVse.filter(o => o.pohlavi === p)), svatba: svatbaVek[p], prvni: rodicVek[p].prvni.map(x => x.vek), posledni: rodicVek[p].posledni.map(x => x.vek), cesty };
  });

  return {
    lide, rod, ev, podlePohlavi,
    generaci: new Set(lide.map(o => o.generace)).size,
    doziti: doziti.map(x => x.vek), nejstarsi,
    sDetmi: sDetmi.length, prumerDeti: prumer(sDetmi.map(r => r.deti.length)), rozlozeniDeti, nejvetsi,
    rodicVek, rozestupy, umrtnost: umrtnost(detiVse), umrtnostStoleti, svatbaVek, rozdil,
    padesatileti, muzi: jmena('M'), zeny: jmena('F'), prij, mesice, km, obce, uplnost,
  };
}
