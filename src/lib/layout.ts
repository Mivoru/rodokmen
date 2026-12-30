import { O, R, rodinaPuvodu, rodinyOsoby, partner, potomci, type Rodina } from './data';

/** Sloupec = generace (vlevo dnešek, vpravo minulost), řádek = místo ve svislém směru. */
export const SIRKA = 262, KARTA = 200, RADEK = 50, VYSKA = 42;
export const xg = (g: number) => (g - 2) * SIRKA;

export type Uzel = { klic: string; id: string; g: number; y: number; kopie: boolean; skupina?: number; pocet?: number; sbaleno?: boolean; bezRodicu?: boolean; predek: boolean };
export type Spoj = { klic: string; rodina: string; g: number; rodice: string[]; deti: { klic: string; stav: string }[]; hlavni: boolean; posun: number };
type Blok = { uzly: Uzel[]; spoje: Spoj[]; min: Map<number, number>; max: Map<number, number> };

const prazdny = (): Blok => ({ uzly: [], spoje: [], min: new Map(), max: new Map() });
function posun(b: Blok, d: number) {
  if (!d) return b;
  for (const u of b.uzly) u.y += d;
  for (const m of [b.min, b.max]) for (const [k, v] of m) m.set(k, v + d);
  return b;
}
function spoj(a: Blok, b: Blok) {
  a.uzly.push(...b.uzly); a.spoje.push(...b.spoje);
  for (const [k, v] of b.min) a.min.set(k, Math.min(a.min.get(k) ?? Infinity, v));
  for (const [k, v] of b.max) a.max.set(k, Math.max(a.max.get(k) ?? -Infinity, v));
  return a;
}
/** Nejmenší posun bloku b, aby ležel celý pod blokem a ve všech společných sloupcích. */
function pod(a: Blok, b: Blok, mezera = RADEK) {
  let d = -Infinity;
  for (const [k, v] of b.min) if (a.max.has(k)) d = Math.max(d, a.max.get(k)! + mezera - v);
  return d;
}

/** Kolik lidí se skrývá pod rozbalením sourozenců předka číslo n. */
export function pocetPribuznych(n: number) {
  const s = new Set<string>(); const r = rodinaPuvodu('a' + n); if (!r) return 0;
  const rody = [r, ...jineRodiny(r)];
  for (const f of rody) {
    if (f !== r) for (const p of [f.otec, f.matka]) if (p && !O.get(p)!.predek) s.add(p);
    for (const d of f.deti) if (!O.get(d.id)!.predek) {
      for (const x of [d.id, ...potomci(d.id)]) { s.add(x); for (const m of rodinyOsoby(x)) { const p = partner(m, x); if (p) s.add(p); } }
    }
  }
  return s.size;
}
function jineRodiny(r: Rodina) {
  return [r.otec, r.matka].flatMap(p => (p ? rodinyOsoby(p) : [])).filter(x => x !== r && !x.soukrome);
}
/** Čísla skupin, které je třeba rozbalit, aby byla osoba vidět. */
export function skupinaOsoby(id: string): number | null {
  const videno = new Set<string>(); let x: string | undefined = id;
  while (x && !videno.has(x)) {
    videno.add(x); const o = O.get(x)!; if (o.predek) return x === id ? null : o.cislo!;
    const r: Rodina | undefined = rodinaPuvodu(x) ?? rodinyOsoby(x)[0]; if (!r) return null;
    if (!r.otec && !r.matka) return r.deti.map(d => O.get(d.id)!).find(d => d.predek)?.cislo ?? null;
    const p = [r.otec, r.matka].find(y => y && O.get(y)!.predek);
    if (p) return O.get(p)!.cislo === 836 || O.get(p)!.cislo === 837 ? 418 : O.get(p)!.cislo! >> 1;
    x = rodinaPuvodu(x) ? (r.otec && rodinaPuvodu(r.otec) ? r.otec : r.matka ?? r.otec ?? undefined) : partner(r, x) ?? undefined;
  }
  return null;
}

/** odParu: strom začne manžely 6 a 7, bez jejich dětí a vnoučat (ukázka na úvodní stránce). */
export function rozloz(rozbalene: Set<number>, sbalene: Set<number>, odParu = false) {
  const videt = new Map<string, number>(); const doma = new Set<string>(); const rodinyVidet = new Set<string>();
  const uzel = (id: string, g: number, kopie = false): { b: Blok; klic: string } => {
    const n = videt.get(id) ?? 0; videt.set(id, n + 1); const klic = n ? `${id}~${n}` : id;
    const b = prazdny(); b.uzly.push({ klic, id, g, y: 0, kopie, predek: !kopie && !!O.get(id)!.predek }); b.min.set(g, 0); b.max.set(g, 0);
    if (!kopie) doma.add(id);
    return { b, klic };
  };
  /** Osoba, její manželé a potomci. */
  const dolu = (id: string, g: number): { b: Blok; klic: string } => {
    const o = O.get(id)!; const domov = !o.predek && !doma.has(id);
    const { b, klic } = uzel(id, g, !domov); if (!domov) return { b, klic };
    rodinyOsoby(id).forEach((r, i) => { const znovu = rodinyVidet.has(r.id); rodinyVidet.add(r.id); pridejRodinu(b, klic, id, r, g, i, 0, znovu); });
    return { b, klic };
  };
  const pridejRodinu = (b: Blok, klic: string, id: string, r: Rodina, g: number, i: number, odsazeni = 0, znovu = false) => {
    const sub = prazdny(); const p = partner(r, id); const kl = [klic];
    if (p) { const jinde = O.get(p)!.predek || !!rodinaPuvodu(p) || doma.has(p); const s = uzel(p, g, jinde); spoj(sub, s.b); kl.push(s.klic); }
    const kids: Spoj['deti'] = []; const dolni = prazdny();
    if (!znovu) for (const d of r.deti) { const c = dolu(d.id, g - 1); const t = pod(dolni, c.b); spoj(dolni, posun(c.b, t === -Infinity ? 0 : t)); kids.push({ klic: c.klic, stav: d.stav }); }
    spoj(sub, dolni);
    const t = pod(b, sub); spoj(b, posun(sub, t === -Infinity ? (p || i ? RADEK : 0) : t)); // děti bez uvedeného druhého rodiče stojí rovnou vedle
    b.spoje.push({ klic: r.id + '/' + klic, rodina: r.id, g, rodice: kl, deti: kids, hlavni: false, posun: 14 + 9 * (i % 4) + odsazeni });
  };
  /** Předek číslo n se vším, co je nad ním. */
  const bloky = new Map<number, Uzel[]>();
  const nahoru = (n: number): { b: Blok; klic: string } => {
    const id = 'a' + n, g = 31 - Math.clz32(n); const ja = uzel(id, g); const r: Rodina | undefined = rodinaPuvodu(id); const S = ja.b; const U = S.uzly[0];
    if (!r) return { b: S, klic: ja.klic };
    const cizi = [r.otec, r.matka].some(p => p && O.get(p)!.cislo! >> 1 !== n);
    U.skupina = n; U.pocet = cizi ? 0 : pocetPribuznych(n); U.sbaleno = sbalene.has(n);
    if (sbalene.has(n)) return { b: S, klic: ja.klic };
    bloky.set(n, S.uzly); U.bezRodicu = !r.otec && !r.matka;
    const rod = (p: string | null) => (p ? (cizi ? uzel(p, g + 1, true) : nahoru(O.get(p)!.cislo!)) : null);
    const F = rod(r.otec), M = rod(r.matka);
    const kids: Spoj['deti'] = [{ klic: ja.klic, stav: r.deti.find(d => d.id === id)!.stav }];
    if (!cizi && rozbalene.has(n)) {
      rodinyVidet.add(r.id);
      for (const d of r.deti) if (d.id !== id) { const c = dolu(d.id, g); spoj(S, posun(c.b, pod(S, c.b))); kids.push({ klic: c.klic, stav: d.stav }); }
      jineRodiny(r).forEach((f, i) => {
        if (rodinyVidet.has(f.id)) return; rodinyVidet.add(f.id);
        const p = [f.otec, f.matka].find(x => x && (x === r.otec || x === r.matka))!;
        pridejRodinu(S, p === r.otec ? F!.klic : M!.klic, p, f, g + 1, i, 12);
      });
    }
    if (!F && !M) { if (kids.length > 1) S.spoje.push({ klic: r.id + '/' + ja.klic, rodina: r.id, g: g + 1, rodice: [], deti: kids, hlavni: true, posun: 44 }); return { b: S, klic: ja.klic }; }
    let B: Blok; const y = (b: Blok, k: string) => b.uzly.find(u => u.klic === k)!.y;
    if (F) {
      B = F.b; const lo = pod(B, S); posun(S, lo === -Infinity ? y(B, F.klic) + (M ? RADEK / 2 : 0) : lo);
      if (M) {
        const t = Math.max(pod(B, M.b), pod(S, M.b), y(S, ja.klic) + RADEK / 2 - y(M.b, M.klic)); posun(M.b, t);
        // vystředit potomka mezi rodiče, pokud je místo
        const cil = (y(B, F.klic) + y(M.b, M.klic)) / 2 - y(S, ja.klic); const vol = -Infinity === pod(S, M.b) ? Infinity : -pod(S, M.b);
        posun(S, Math.max(0, Math.min(cil, vol)));
        spoj(B, S); spoj(B, M.b);
      } else spoj(B, S);
    } else { B = S; const t = Math.max(pod(S, M!.b), y(S, ja.klic) - y(M!.b, M!.klic)); posun(M!.b, t); spoj(B, M!.b); }
    B.spoje.push({ klic: r.id + '/' + ja.klic, rodina: r.id, g: g + 1, rodice: [F?.klic, M?.klic].filter((x): x is string => !!x), deti: kids, hlavni: true, posun: 44 });
    return { b: B, klic: ja.klic };
  };
  const vse = prazdny(); const korenY: number[] = [];
  // Po odemčení dnešní rodiny začíná strom osobou číslo 1, jinak čtyřmi prarodiči rodičů.
  /** stred a prvni: kde strom začíná (řádek a sloupec), korenY je prázdné, když je dnešní rodina odemčená */
  const vysledek = (stred: number, prvni: number) => ({ uzly: vse.uzly, spoje: vse.spoje, korenY, stred, prvni, mez: { y0: Math.min(...vse.uzly.map(u => u.y)) - RADEK, y1: Math.max(...vse.uzly.map(u => u.y)) + RADEK } });
  if (O.has('a1') && !odParu) { const { b, klic } = nahoru(1); spoj(vse, b); const y = (k: string) => vse.uzly.find(u => u.klic === k);
    // Nejmladší tři sloupce drží pohromadě v mezeře mezi předky Václava a Hany, jinak by je široké větve roztáhly od sebe.
    const u3 = y('a3'), u6 = y('a6'), u7 = y('a7'), nad = y('a13'), podH = y('a14');
    const bok = new Set([6, 7].flatMap(n => (bloky.get(n) ?? []).filter(u => u.g <= 2 && u !== u6 && u !== u7)));
    if (u3 && u6 && u7 && nad && podH) { const c = (nad.y + podH.y) / 2, d = c - u3.y; for (const u of vse.uzly) if (u.g < 2 && !bok.has(u)) u.y += d; u6.y = c - RADEK / 2; u7.y = c + RADEK / 2;
      // sourozenci Václava a Hany s rodinami patří pod nejbližší rodinu
      if (bok.size) { const dno = Math.max(...vse.uzly.filter(u => u.g <= 2 && !bok.has(u)).map(u => u.y)), vrch = Math.min(...[...bok].map(u => u.y)); for (const u of bok) u.y += dno + RADEK - vrch; } }
    return vysledek(u6 && u7 ? (u6.y + u7.y) / 2 : y(klic)!.y, 0); }
  for (const n of [12, 13, 14, 15]) {
    const { b, klic }: { b: Blok; klic: string } = nahoru(n); const t = pod(vse, b, RADEK * (n === 14 ? 2.4 : 1.4)); posun(b, t === -Infinity ? 0 : t);
    korenY.push(b.uzly.find(u => u.klic === klic)!.y); spoj(vse, b);
  }
  if (odParu && O.has('a6') && O.has('a7')) {
    const c = (korenY[1] + korenY[2]) / 2; korenY.length = 0;
    for (const [id, y] of [['a6', c - RADEK / 2], ['a7', c + RADEK / 2]] as const) {
      const { b, klic } = uzel(id, 2); spoj(vse, posun(b, y)); const r = rodinaPuvodu(id)!;
      vse.spoje.push({ klic: r.id + '/' + klic, rodina: r.id, g: 3, rodice: [r.otec!, r.matka!], deti: [{ klic, stav: 'D' }], hlavni: true, posun: 44 });
    }
    const r = rodinyOsoby('a6')[0]; vse.spoje.push({ klic: r.id, rodina: r.id, g: 2, rodice: ['a6', 'a7'], deti: [], hlavni: false, posun: 14 });
    return vysledek(c, 2);
  }
  return vysledek(korenY.reduce((a, b) => a + b) / 4, 2);
}
export const rodinaZaznam = (id: string) => R.get(id)!;
