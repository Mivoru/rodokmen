import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { O, leta, linie, nazevGenerace, osoby } from '../lib/data';
import { profil } from '../lib/cesty';
import { median, prumer, seznamPrijmeni, spocti, type Filtr, type Vek } from '../lib/statistiky';
import Heatmapa from './Heatmapa';
import { VyberOsoby } from './ui';

const c = (x: number | null, d = 1) => (x === null ? '–' : x.toLocaleString('cs', { maximumFractionDigits: d }));
const N = ({ n }: { n: number }) => <span className="st-n">n = {n.toLocaleString('cs')}</span>;
const Jm = ({ id }: { id: string }) => <a href={profil(id)}>{O.get(id)!.jmeno}</a>;
const Cislo = ({ t, v, n, pod }: { t: string; v: ReactNode; n?: number; pod?: ReactNode }) => (
  <div className="st-karta"><h3>{t}</h3><b>{v}</b>{pod && <p>{pod}</p>}{n !== undefined && <N n={n} />}</div>
);
const Blok = ({ t, n, pozn, siroky, children }: { t: string; n?: number; pozn?: string; siroky?: boolean; children: ReactNode }) => (
  <figure className={'st-blok' + (siroky ? ' siroky' : '')}><figcaption><h3>{t}</h3>{n !== undefined && <N n={n} />}</figcaption>{children}{pozn && <p className="st-pozn">{pozn}</p>}</figure>
);
const Nic = () => <p className="tiche">Pro tento výběr nejsou data.</p>;

/** Sloupcový graf s hodnotou v popisku po najetí nebo zaměření klávesnicí. */
function Sloupce({ data }: { data: { x: string; y: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.y));
  if (!data.some(d => d.y)) return <Nic />;
  return (
    <div className="st-sloupce">{data.map(d => <div key={d.x} tabIndex={0} aria-label={`${d.x}: ${d.y}`}><span><i style={{ height: `${(d.y / max) * 100}%` }}><em>{d.y}</em></i></span><small>{d.x}</small></div>)}</div>
  );
}
/** Vodorovné pruhy s popiskem a hodnotou. */
const Pruhy = ({ data }: { data: { t: string; v: number; max: number; h: string }[] }) => data.length ? (
  <ul className="st-pruhy">{data.map(d => <li key={d.t}><span>{d.t}</span><span className="drazka"><i style={{ width: `${d.max ? (d.v / d.max) * 100 : 0}%` }} /></span><b>{d.h}</b></li>)}</ul>
) : <Nic />;
const zebricek = (a: [string, number][]) => a.map(([t, v]) => ({ t, v, max: a[0][1], h: String(v) }));

function Cary({ data }: { data: { od: number; n: number; vse: number; n15: number; od15: number | null }[] }) {
  const [i, setI] = useState<number | null>(null);
  if (!data.length) return <Nic />;
  // na telefonu užší plátno, aby se popisky nezmenšily
  const W = innerWidth < 700 ? 340 : 640, H = 260, l = 34, p = 12, max = Math.ceil(Math.max(...data.map(d => Math.max(d.vse, d.od15 ?? 0))) / 20) * 20 || 20;
  const x = (k: number) => (data.length === 1 ? (l + W - p) / 2 : l + 24 + (k * (W - l - p - 48)) / (data.length - 1)), y = (v: number) => H - 28 - (v / max) * (H - 44);
  const rady = [{ k: 'vse' as const, t: 'Všichni', cl: 'a' }, { k: 'od15' as const, t: 'Dožili se 15 let', cl: 'b' }];
  return (
    <>
      <p className="st-legenda">{rady.map(r => <span key={r.k} className={r.cl}>{r.t}</span>)}</p>
      <svg className="st-cary" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Průměrný věk dožití po padesátiletích narození">
        {Array.from({ length: max / 20 + 1 }, (_, k) => k * 20).map(v => <g key={v}><path className="mrizka" d={`M${l} ${y(v)}H${W - p}`} /><text x={l - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        {rady.map(r => <g key={r.k} className={r.cl}><polyline points={data.flatMap((d, k) => (d[r.k] === null ? [] : [`${x(k)},${y(d[r.k]!)}`])).join(' ')} />{data.map((d, k) => d[r.k] !== null && <circle key={k} cx={x(k)} cy={y(d[r.k]!)} r={i === k ? 6 : 4.5} />)}</g>)}
        {data.map((d, k) => <g key={d.od}><text x={x(k)} y={H - 8} textAnchor="middle">{d.od}</text><rect x={x(k) - 22} y={0} width={44} height={H} tabIndex={0} aria-label={`Narození ${d.od} až ${d.od + 49}: všichni ${c(d.vse)} let z ${d.n}, po 15. roce ${c(d.od15)} let z ${d.n15}`} onPointerEnter={() => setI(k)} onFocus={() => setI(k)} onPointerLeave={() => setI(null)} onBlur={() => setI(null)} /></g>)}
      </svg>
      <p className="st-pozn" role="status">{i === null ? 'Rok pod grafem je začátek padesátiletí narození. Najetím ukážete hodnoty.' : `${data[i].od}–${data[i].od + 49}: všichni ${c(data[i].vse)} let (n = ${data[i].n}), po 15. roce ${c(data[i].od15)} let (n = ${data[i].n15})`}</p>
    </>
  );
}

type Radek = [string, (x: ReturnType<typeof spocti>['podlePohlavi'][number]) => [ReactNode, number?]];
const MESICE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const UMR: Record<number, string> = { 1: 'Do 1 roku', 5: 'Do 5 let', 15: 'Do 15 let' };
const pct = (a: number, n: number) => (n ? `${c((a / n) * 100)}\u00a0%` : '–');
const krajni = (a: Vek[], smer: 1 | -1) => a.reduce<Vek | null>((m, x) => (!m || (x.vek - m.vek) * smer > 0 ? x : m), null);

export default function Statistiky() {
  const [rozsahLet] = useState(() => { const r = osoby.map(o => o.rokRazeni).filter(Boolean); return [Math.floor(Math.min(...r) / 10) * 10, Math.max(new Date().getFullYear(), ...r)] as const; });
  const [f, setF] = useState<Filtr>({ rozsah: 'vse', strana: '', prijmeni: '', vychozi: '', od: rozsahLet[0], do: rozsahLet[1] });
  const zmen = (z: Partial<Filtr>) => setF(x => ({ ...x, ...z }));
  const [pohlavi, setPohlavi] = useState<'muzi' | 'zeny'>('muzi');
  const prijmeni = useMemo(() => seznamPrijmeni().filter(p => p.n >= 3).sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs')), []);
  const odlozeny = useDeferredValue(f);
  const s = useMemo(() => spocti(odlozeny), [odlozeny]);
  const vych = f.vychozi ? O.get(f.vychozi)! : null;
  const zmeneno = f.rozsah !== 'vse' || f.strana || f.prijmeni || f.vychozi || f.od !== rozsahLet[0] || f.do !== rozsahLet[1];
  const { M, F } = s.rodicVek;
  const extremy = [['Nejmladší matka', krajni(F.prvni, -1)], ['Nejstarší matka', krajni(F.posledni, 1)], ['Nejmladší otec', krajni(M.prvni, -1)], ['Nejstarší otec', krajni(M.posledni, 1)]] as const;
  const doz15 = s.doziti.filter(v => v >= 15);

  return (
    <main className="stranka statistiky"><h1>Statistiky</h1>
      <p className="uvodni">Čísla spočítaná z rodokmenu. U každého stojí, z kolika záznamů vychází (n).</p>

      <div className="st-filtry" role="group" aria-label="Filtry statistik">
        <label>Rozsah osob<select value={f.rozsah} onChange={e => zmen({ rozsah: e.target.value as Filtr['rozsah'] })}><option value="vse">Všichni v databázi</option><option value="predci">Pouze přímí předci</option><option value="pokrevni">Pokrevní příbuzní</option></select></label>
        <label>Rodová větev<select value={f.strana} onChange={e => zmen({ strana: e.target.value as Filtr['strana'] })}><option value="">Všechny větve</option><option value="o">Otcovská větev</option><option value="m">Mateřská větev</option></select></label>
        <label>Příjmení<select value={f.prijmeni} onChange={e => zmen({ prijmeni: e.target.value })}><option value="">všechna</option>{prijmeni.map(p => <option key={p.k} value={p.k}>{p.nazev} ({p.n})</option>)}</select></label>
        <div><span>Výchozí osoba</span>{vych ? <button className="cip bez" aria-label={`Zrušit výchozí osobu ${vych.jmeno}`} onClick={() => zmen({ vychozi: '' })}>{vych.jmeno} ×</button> : <VyberOsoby popisek="Výchozí osoba" placeholder="celý kmen" onVyber={id => zmen({ vychozi: id })} />}</div>
        <div className="st-obdobi"><span>Období: <b>{f.od}–{f.do}</b></span>
          <input type="range" aria-label="Od roku" min={rozsahLet[0]} max={rozsahLet[1]} value={f.od} onChange={e => zmen({ od: Math.min(+e.target.value, f.do) })} />
          <input type="range" aria-label="Do roku" min={rozsahLet[0]} max={rozsahLet[1]} value={f.do} onChange={e => zmen({ do: Math.max(+e.target.value, f.od) })} /></div>
        {zmeneno && <button onClick={() => setF({ rozsah: 'vse', strana: '', prijmeni: '', vychozi: '', od: rozsahLet[0], do: rozsahLet[1] })}>Zrušit filtry</button>}
      </div>
      <p className="st-pozn">{f.strana && !vych ? `Bez výchozí osoby je otcovská větev ${linie.slice(0, 2).map(l => l.nazev).join(' a ')}, mateřská ${linie.slice(2, 4).map(l => l.nazev).join(' a ')}. ` : ''}{(f.vychozi && f.rozsah === 'vse' && !f.strana) ? 'Výchozí osoba se projeví u přímých předků, pokrevních příbuzných, větví a úplnosti. ' : ''}Období se u lidí řídí rokem narození (u neznámých odhadem), na mapě a v měsících rokem události.</p>

      <Heatmapa udalosti={s.ev} />

      <section className="st-karty" aria-label="Souhrn">
        <Cislo t="Osob" v={s.lide.length.toLocaleString('cs')} />
        <Cislo t="Rodin" v={s.rod.length.toLocaleString('cs')} />
        <Cislo t="Generací" v={s.generaci} />
        <Cislo t="Věk dožití po 15. roce" v={c(prumer(doz15))} n={doz15.length} pod={<>medián {c(median(doz15))}; muži {c(prumer(s.podlePohlavi[0].dospeli))}, ženy {c(prumer(s.podlePohlavi[1].dospeli))}<br />včetně dětí {c(prumer(s.doziti))} (n = {s.doziti.length}), medián {c(median(s.doziti))}</>} />
        <Cislo t="Dětí v rodině" v={c(prumer(s.rod.filter(r => r.deti.length).map(r => r.deti.length)))} n={s.sDetmi} pod="průměr známých dětí" />
        <Cislo t="Nejvyšší dožitý věk" v={s.nejstarsi ? s.nejstarsi.vek : '–'} pod={s.nejstarsi && <><Jm id={s.nejstarsi.id} />, {leta(O.get(s.nejstarsi.id)!)}</>} n={s.doziti.length} />
      </section>

      <p className="st-pozn">Průměr včetně dětí vychází nízko a neříká, jak dlouho se tehdy běžně žilo: úmrtí malých dětí jsou v datech dohledaná mnohem častěji než úmrtí těch, kdo dospěli.</p>

      <h2>Muži a ženy</h2>
      <Blok t="Srovnání" siroky>
        <table><thead><tr><th /><th scope="col">Muži</th><th scope="col">Ženy</th></tr></thead><tbody>
          {([
            ['Osob', x => [x.n.toLocaleString('cs')]],
            ['Věk dožití po 15. roce', x => [c(prumer(x.dospeli)), x.dospeli.length]],
            ['Medián po 15. roce', x => [c(median(x.dospeli)), x.dospeli.length]],
            ['Nejvyšší dožitý věk', x => [x.veky.length ? Math.max(...x.veky) : '–', x.veky.length]],
            ...[1, 5, 15].map((k, i): Radek => [`Zemřelo ${UMR[k].toLowerCase()}`, x => [pct(x.umrtnost[i].zemrelo, x.umrtnost[i].n), x.umrtnost[i].n]]),
            ['Věk při prvním známém sňatku', x => [c(prumer(x.svatba)), x.svatba.length]],
            ['Věk při prvním známém dítěti', x => [c(prumer(x.prvni)), x.prvni.length]],
            ['Věk při posledním známém dítěti', x => [c(prumer(x.posledni)), x.posledni.length]],
            ['Zemřeli v obci, kde se narodili', x => [pct(x.cesty.filter(k => k === 0).length, x.cesty.length), x.cesty.length]],
          ] as Radek[]).map(([t, f]) => <tr key={t}><th scope="row">{t}</th>{s.podlePohlavi.map((x, i) => { const [v, n] = f(x); return <td key={i}>{v} {n !== undefined && <N n={n} />}</td>; })}</tr>)}
        </tbody></table>
      </Blok>

      <h2>Rodina a děti</h2>
      <div className="st-mrizka">
        <Blok t="Počet dětí v rodině" n={s.sDetmi} pozn="Jen rodiny s aspoň jedním známým dítětem.">
          <Sloupce data={s.rozlozeniDeti.map((y, i) => ({ x: String(i + 1), y }))} />
          {s.nejvetsi && <p>Nejpočetnější rodina: {[s.nejvetsi.otec, s.nejvetsi.matka].filter((x): x is string => !!x).map((id, i) => <span key={id}>{i ? ' a ' : ''}<Jm id={id} /></span>)}, dětí: {s.nejvetsi.deti.length}.</p>}
        </Blok>
        <Blok t="Věk rodičů při narození dětí" pozn="Jen přesně datovaná narození rodiče i dítěte.">
          <table><thead><tr><th /><th scope="col">Matka</th><th scope="col">Otec</th></tr></thead><tbody>
            {([['prvni', 'První známé dítě'], ['posledni', 'Poslední známé dítě']] as const).map(([k, t]) => <tr key={k}><th scope="row">{t}</th>{[F, M].map((x, i) => <td key={i}>{c(prumer(x[k].map(v => v.vek)))} <N n={x[k].length} /></td>)}</tr>)}
          </tbody></table>
          <dl className="udaje">{extremy.map(([t, v]) => v && <div key={t}><dt>{t}</dt><dd>{v.vek} let, <Jm id={v.id} /></dd></div>)}</dl>
        </Blok>
        <Blok t="Sourozenci a manželství">
          <dl className="udaje">
            <div><dt>Rozestup mezi sourozenci</dt><dd>{c(prumer(s.rozestupy))} roku <N n={s.rozestupy.length} /></dd></div>
            <div><dt>Věk ženicha při prvním známém sňatku</dt><dd>{c(prumer(s.svatbaVek.M))} <N n={s.svatbaVek.M.length} /></dd></div>
            <div><dt>Věk nevěsty při prvním známém sňatku</dt><dd>{c(prumer(s.svatbaVek.F))} <N n={s.svatbaVek.F.length} /></dd></div>
            <div><dt>Muž byl starší než žena o</dt><dd>{c(prumer(s.rozdil))} roku <N n={s.rozdil.length} /></dd></div>
            <div><dt>Věkový rozdíl bez ohledu na to, kdo je starší</dt><dd>{c(prumer(s.rozdil.map(Math.abs)))} roku <N n={s.rozdil.length} /></dd></div>
          </dl>
        </Blok>
        <Blok t="Dětská úmrtnost" pozn="Počítají se jen děti, u kterých víme, zda se daného věku dožily. Úmrtí se dohledávají snáz než osudy přeživších, skutečný podíl proto může být jiný.">
          <Pruhy data={s.umrtnost.map(u => ({ t: UMR[u.k], v: u.zemrelo, max: u.n, h: `${pct(u.zemrelo, u.n)} (n = ${u.n})` }))} />
          {s.umrtnostStoleti.length > 0 && <table><thead><tr><th scope="col">Narozeni</th>{[1, 5, 15].map(k => <th key={k} scope="col">{UMR[k]}</th>)}</tr></thead><tbody>
            {s.umrtnostStoleti.map(r => <tr key={r.s}><th scope="row">{r.s}–{r.s + 99}</th>{r.v.map(u => <td key={u.k}>{pct(u.zemrelo, u.n)} <N n={u.n} /></td>)}</tr>)}</tbody></table>}
        </Blok>
      </div>

      <h2>Demografie, jména a stěhování</h2>
      <div className="st-mrizka">
        <Blok t="Věk dožití v čase" n={s.doziti.length} siroky><Cary data={s.padesatileti} /></Blok>
        <Blok t="Nejčastější křestní jména">
          <div className="skupina" role="group" aria-label="Pohlaví"><button className="cip bez" aria-pressed={pohlavi === 'muzi'} onClick={() => setPohlavi('muzi')}>Muži</button><button className="cip bez" aria-pressed={pohlavi === 'zeny'} onClick={() => setPohlavi('zeny')}>Ženy</button></div>
          <Pruhy data={zebricek(s[pohlavi])} />
        </Blok>
        <Blok t="Nejčastější příjmení" pozn="Mužský a ženský tvar se počítají dohromady."><Pruhy data={zebricek(s.prij)} /></Blok>
        {s.mesice.map(m => <Blok key={m.typ} t={{ narozeni: 'Narození a křty po měsících', svatba: 'Sňatky po měsících', umrti: 'Úmrtí po měsících' }[m.typ]} n={m.n}><Sloupce data={m.m.map((y, i) => ({ x: MESICE[i], y }))} /></Blok>)}
        <Blok t="Z místa narození do místa úmrtí" n={s.km.length} pozn="Vzdušnou čarou mezi středy obcí.">
          <p className="st-velke">{c(prumer(s.km))} km</p><p>Medián {c(median(s.km))} km, v téže obci zemřelo {pct(s.km.filter(k => k === 0).length, s.km.length)} lidí.</p>
        </Blok>
        <Blok t="Nejčastější obce" pozn="Podle počtu narození, sňatků a úmrtí."><Pruhy data={zebricek(s.obce)} /></Blok>
        <Blok t="Úplnost kmene přímých předků" siroky pozn={vych ? `Generace počítáno od osoby ${vych.jmeno}. Možných předků v generaci n je 2 na n-tou.` : 'Generace se počítá jako na stránce Generace. Možných předků v generaci n je 2 na n-tou. Veřejná data vedou jen přes jeden pár prarodičů, takže pokrývají nejvýš polovinu míst. U jedné větve se počítá s její čtvrtinou.'}>
          <Pruhy data={s.uplnost.map(u => ({ t: vych ? `${u.g}. od výchozí osoby` : nazevGenerace(u.g), v: u.nalezeno, max: u.moznych, h: `${u.nalezeno.toLocaleString('cs')} z ${u.moznych.toLocaleString('cs')} (${pct(u.nalezeno, u.moznych)})` }))} />
        </Blok>
      </div>
    </main>
  );
}
