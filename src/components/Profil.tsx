import { useMemo } from 'react';
import { O, JISTOTA, barva, cz, deti, dnesniRodina, kratce, leta, linie, nazevGenerace, nazevVetve, partner, potomci, predci, pribehy, rodice, rodinaPuvodu, rodinyOsoby, sourozenci, udalosti, zaznamy, type Osoba, type Udaj } from '../lib/data';
import { jdi, veStromu } from '../lib/cesty';
import { Ikona, Karty, Text, Znacka } from './ui';

const f = (o: Osoba, m: string, z: string) => (o.pohlavi === 'F' ? z : m);
/** Věk v celých letech, jen když jsou obě data přesná na den. */
function vek(a: Udaj, b: Udaj) {
  if (!a?.datum || !b?.datum || a.typ !== 'přesně' || b.typ !== 'přesně') return null;
  const [r, m, d] = a.datum.split('-').map(Number), [R2, M, D] = b.datum.split('-').map(Number);
  return R2 - r - (M < m || (M === m && D < d) ? 1 : 0);
}
const male = (o: Osoba) => { const v = vek(o.narozeni, o.umrti); return v !== null ? v < 15 : /zemřel[a]? (malý|malá|jako|druhý|ve věku|v prvním|v osmi|v půl|v roce|v devíti|ve čtvrt|ve dvou|ve třech|v jednom|deset)|mrtvě|polomrtvá/.test(o.popis); };

function medailon(o: Osoba) {
  const v: string[] = []; const d = deti(o.id).map(x => O.get(x)!); const r = rodinyOsoby(o.id).filter(x => !x.bezSvatby && partner(x, o.id)); const s = sourozenci(o.id);
  const l = linie.find(x => x.id === o.linie)!;
  if (o.zijici) { v.push(`${o.jmeno} patří k dnešní rodině, rod ${l.nazev}.`); if (o.pozn) v.push(`${o.pozn[0].toUpperCase()}${o.pozn.slice(1)}.`); if (o.popis) v.push(o.popis); return v; }
  v.push(o.predek ? `${o.jmeno} patří k přímým předkům, je to ${nazevGenerace(o.generace)} na straně rodu ${l.nazev}.` : o.prizeny ? `${o.jmeno} ${f(o, 'patřil', 'patřila')} k rodině sňatkem nebo společným dítětem.` : `${o.jmeno} ${f(o, 'patřil', 'patřila')} k vedlejší větvi rodu ${l.nazev}.`);
  if (o.omezeno) v.push('Z ohledu na žijící příbuzné uvádíme jen roky života.');
  if (o.popis) v.push(`V zápisech: ${o.popis}.`);
  if (s.vlastni.length) v.push(`${f(o, 'Měl', 'Měla')} nejméně ${s.vlastni.length} ${s.vlastni.length === 1 ? 'známého sourozence' : 'známých sourozenců'}${s.polorodi.length ? ` a ${s.polorodi.length} ${s.polorodi.length === 1 ? 'polorodého' : 'polorodých'}` : ''}.`);
  if (r.length > 1) v.push(`${f(o, 'Byl ženatý', 'Byla vdaná')} nejméně ${r.length}krát.`);
  for (const x of r) { const w = vek(o.narozeni, x.svatba); if (w !== null) v.push(`Při svatbě ${kratce(x.svatba)} ${f(o, 'mu', 'jí')} bylo ${w} let.`); }
  if (d.length) { const m = d.filter(male).length; v.push(`Známe ${cz(d.length, 'dítě', 'děti', 'dětí')}${m ? `, z toho ${m} ${m === 1 ? 'nejspíš zemřelo' : 'nejspíš zemřely'} v dětství`.replace(/(\d+) nejspíš zemřely/, (a, n) => (Number(n) > 4 ? `${n} nejspíš zemřelo` : a)) : ''}.`); }
  const w = vek(o.narozeni, o.umrti); if (w !== null && w > 0) v.push(`${f(o, 'Dožil', 'Dožila')} se ${w} ${w === 1 ? 'roku' : 'let'}.`);
  return v;
}
function zajimavosti(o: Osoba) {
  const v: string[] = []; const s = sourozenci(o.id).vlastni.map(x => O.get(x)!);
  const dv = s.filter(x => x.narozeni?.datum && x.narozeni.datum === o.narozeni?.datum); if (dv.length) v.push(`Z dvojčat: ve stejný den ${dv[0].pohlavi === 'F' ? 'se narodila' : 'se narodil'} ${dv[0].jmeno}.`);
  const jm = s.filter(x => x.jmeno.split(' ')[0] === o.jmeno.split(' ')[0] && x.rokRazeni < o.rokRazeni); if (jm.length && !dv.length) v.push(`Stejné křestní jméno dostal už starší sourozenec (${jm.map(x => kratce(x.narozeni)).join(', ')}). Jméno se často opakovalo po zemřelém dítěti.`);
  for (const r of rodinyOsoby(o.id)) { const w = vek(o.narozeni, r.svatba); if (w !== null && w < 18) v.push(`${f(o, 'Ženil', 'Vdávala')} se v ${w} letech.`); const p = partner(r, o.id); const wp = p && vek(O.get(p)!.narozeni, r.svatba); if (w !== null && wp && Math.abs(w - wp) >= 15) v.push(`Mezi manželi byl věkový rozdíl ${Math.abs(w - wp)} let.`); }
  if (['a836', 'a837', 'a1672'].includes(o.id)) v.push('V rodokmenu předků se objevuje dvakrát, protože se jeho potomci mezi sebou vzali.'.replace('jeho', f(o, 'jeho', 'její')));
  const w = vek(o.narozeni, o.umrti); if (w && w >= 80) v.push(`Na svou dobu ${f(o, 'se dožil', 'se dožila')} vysokého věku.`);
  if (o.totozny) v.push('Nejspíš jde o tutéž osobu, která stojí v rodokmenu ještě na jiném místě.');
  return v;
}

export default function Profil({ id }: { id: string }) {
  const o = O.get(id)!;
  const kontext = useMemo(() => { if (o.zijici) return []; const od = o.rokRazeni, w = o.umrti?.rok ?? (deti(id).length ? Math.max(...deti(id).map(x => O.get(x)!.rokRazeni)) : od + (male(o) ? 1 : 0)); return udalosti.dejiny.filter(d => (d.do ?? d.rok) >= od && d.rok <= w); }, [id]);
  const s = sourozenci(id), r = rodinyOsoby(id), rod = rodice(id), puv = rodinaPuvodu(id); const pr = pribehy.filter(p => p.osoby.includes(id));
  const osa = useMemo(() => {
    type U = { k: string; t: string; i: 'narozeni' | 'svatba' | 'umrti' | 'dejiny' | 'stehovani'; id?: string }; const l: U[] = []; const k = (u: Udaj) => u?.datum ?? (u?.rok ? `${u.rok}` : null);
    if (k(o.narozeni)) l.push({ k: k(o.narozeni)!, t: `${/křest/.test(o.narozeni!.text) ? 'Křest' : 'Narození'}: ${o.narozeni!.text.replace('křest ', '')}`, i: 'narozeni' });
    for (const x of r) { const p = partner(x, id); if (k(x.svatba)) l.push({ k: k(x.svatba)!, t: `Svatba${p ? `: ${O.get(p)!.jmeno}` : ''} (${x.svatba!.text})`, i: 'svatba', id: p ?? undefined }); for (const d of x.deti) { const c = O.get(d.id)!; if (k(c.narozeni)) l.push({ k: k(c.narozeni)!, t: `${c.pohlavi === 'F' ? 'Dcera' : 'Syn'}: ${c.jmeno} (${kratce(c.narozeni)})`, i: 'narozeni', id: c.id }); } }
    for (const p of rod) { const c = O.get(p)!; if (c.umrti?.rok && ['přesně', 'asi'].includes(c.umrti.typ) && c.umrti.rok <= (o.umrti?.rok ?? 9999)) l.push({ k: k(c.umrti)!, t: `${c.pohlavi === 'F' ? 'Zemřela matka' : 'Zemřel otec'} ${c.jmeno}`, i: 'umrti', id: p }); }
    for (const x of udalosti.stehovani) if (x.osoby.includes(id)) l.push({ k: `${x.rok}`, t: `${x.titul} (${x.poznamka})`, i: 'stehovani' });
    if (k(o.umrti)) l.push({ k: k(o.umrti)!, t: `Úmrtí: ${o.umrti!.text}`, i: 'umrti' });
    return l.sort((a, b) => a.k.localeCompare(b.k));
  }, [id]);
  const b = barva(o); const monogram = o.jmeno.split(' ').map(x => x[0]).filter(x => /\p{L}/u.test(x)).slice(0, 2).join('');
  const zaj = zajimavosti(o); const nal = [...new Set([...o.nalezy, ...r.flatMap(x => x.nalezy)])];
  return (
    <main className="stranka profil" style={{ '--b': b } as React.CSSProperties}>
      <nav className="drobky"><a href="#/hledat">Lidé</a> / <a href={`#/generace/${o.generace}`}>{nazevGenerace(o.generace)}</a></nav>
      <header className="p-hlava">
        <svg className="medailon" viewBox="0 0 200 240" role="img" aria-label="Portrét není k dispozici">
          <title>Portrét není k dispozici</title>
          <ellipse cx="100" cy="112" rx="78" ry="96" fill="none" stroke={b} strokeWidth="5" /><ellipse cx="100" cy="112" rx="69" ry="87" fill={b} fillOpacity=".12" stroke={b} strokeWidth="1" />
          <text x="100" y="138" textAnchor="middle">{monogram}</text>
          <g fill="none" stroke={b} strokeWidth="3" strokeLinecap="round"><path d="M100 208v24M100 222c-14 0-22-6-28-16M100 222c14 0 22-6 28-16" /></g>
        </svg>
        <div>
          <h1>{o.jmeno}</h1>{o.provdana && <p className="provd">provdaná {o.provdana}</p>}
          <p className="p-roky">{leta(o) || 'Data života neznáme'}</p>
          <p className="p-stitky">{!o.zijici && <Znacka j={o.jistota} />}<a className="cip" style={{ '--b': b } as React.CSSProperties} href={`#/strom?linie=${o.linie}`}>{nazevVetve(o)}</a>{o.povolani.map(x => <a key={x} className="cip bez" href={`#/hledat?povolani=${encodeURIComponent(x)}`}>{x}</a>)}</p>
          <div className="akce"><a className="hlavni-tl" href={veStromu(id)}>Ukázat ve stromu</a><button onClick={() => (history.length > 1 ? history.back() : jdi('#/strom'))}>Zpět</button></div>
        </div>
      </header>
      <div className="p-telo">
        <div>
          <section><h2>Medailon</h2><p className="uvodni">{medailon(o).join(' ')}</p>
            {o.jistota !== 'dolozeno' && <p className="upozorneni"><b>{JISTOTA[o.jistota].nazev}.</b> {JISTOTA[o.jistota].popis}{o.pres.length > 0 && <> Linie sem vede přes: {o.pres.map((x, i) => <span key={x}>{i ? ', ' : ''}<a href={`#/osoba/${x}`}>{O.get(x)!.jmeno}</a></span>)}.</>}</p>}
          </section>
          {!o.zijici && <section><h2>Základní údaje</h2><dl className="udaje">
            <dt>Narození</dt><dd>{o.narozeni?.text ?? 'neznáme'}</dd><dt>Úmrtí</dt><dd>{o.umrti?.text ?? 'neznáme'}</dd>
            {o.mista.length > 0 && <><dt>Místa</dt><dd>{o.mista.map((m, i) => <span key={m}>{i ? ', ' : ''}<a href={`#/hledat?misto=${encodeURIComponent(m)}`}>{m}</a></span>)}</dd></>}
            {o.povolani.length > 0 && <><dt>Povolání a stav</dt><dd>{o.povolani.join(', ')}</dd></>}
          </dl></section>}
          <section><h2>Rodina</h2>
            <h3>Rodiče</h3>{rod.length ? <><Karty ids={rod} />{puv && !o.zijici && (!puv.otec || !puv.matka) && <p className="tiche">{puv.otec ? 'Matku zápis neuvádí, nebo ji zatím neznáme.' : 'Otce zápis neuvádí, nebo ho zatím neznáme.'}</p>}{puv?.deti.find(d => d.id === id)?.stav === 'P' && <p className="tiche">Vazba na rodiče je pravděpodobná, ne dokázaná.</p>}</> : <p className="tiche">{o.zijici ? 'Rodiče zatím nejsou doplnění.' : 'Rodiče zatím neznáme.'}</p>}
            {r.map(x => { const p = partner(x, id); return (
              <div key={x.id} className="rodina"><h3>{x.bezSvatby ? 'Děti s' : p ? 'Manželství' : o.zijici ? 'Děti' : 'Děti, druhý rodič neuveden'}{!x.bezSvatby && p && x.svatba && <span className="tiche"> {x.svatba.text}</span>}{x.pozn && <span className="tiche"> {x.pozn}</span>}</h3>
                {p && <Karty ids={[p]} />}{x.soukrome ? <p className="tiche">Údaje o dětech nezveřejňujeme.</p> : x.deti.length > 0 && <><h4>{cz(x.deti.length, 'dítě', 'děti', 'dětí')}</h4><Karty ids={x.deti.map(d => d.id)} pozn={c => (c.predek && o.predek && !c.zijici ? 'vede k dnešní rodině' : undefined)} /></>}
              </div>); })}
            {s.vlastni.length > 0 && <><h3>Sourozenci</h3><Karty ids={s.vlastni} /></>}{s.polorodi.length > 0 && <><h3>Polorodí sourozenci</h3><Karty ids={s.polorodi} /></>}
          </section>
          {pr.length > 0 && <section><h2>V kronice</h2><ul className="odkazy">{pr.map(p => <li key={p.id}><a href={`#/pribehy/${p.id}`}>{p.titul}</a> <span className="tiche">{p.obdobi}</span></li>)}</ul></section>}
        </div>
        <aside>
          {osa.length > 0 && <section><h2>Život v datech</h2><ol className="osa-m">{osa.map((u, i) => <li key={i} className={u.i}><Ikona n={u.i} /><span className="rok">{u.k.slice(0, 4)}</span>{u.id ? <a href={`#/osoba/${u.id}`}>{u.t}</a> : <span>{u.t}</span>}</li>)}</ol></section>}
          {zaj.length > 0 && <section><h2>Zajímavosti</h2><ul>{zaj.map(z => <li key={z}>{z}</li>)}</ul></section>}
          {kontext.length > 0 && <section><h2>Co se dělo ve světě</h2><ul className="kontext">{kontext.map(d => <li key={d.titul}><b>{d.rok}{d.do ? `–${d.do}` : ''}</b> {d.titul}</li>)}</ul><p className="tiche">Dobové události, ne doklad o osobní účasti.</p></section>}
          <section><h2>Rozsah rodu</h2><p>Známých předků: <b>{predci(id).size}</b><br />Známých potomků{!dnesniRodina() && ' bez žijících'}: <b>{potomci(id).size}</b></p></section>
        </aside>
      </div>
      {!o.zijici && <section className="prameny"><h2>Prameny a badatelské záznamy</h2>
        {o.prameny && <p><Text t={o.prameny} /></p>}
        {nal.map(k => { const z = zaznamy[k]; return <details key={k}><summary>{z.nadpis} <span className="tiche">{z.stav === 'D' ? 'doloženo' : 'pravděpodobné'}</span></summary><p><Text t={z.text} /></p>{z.zdroj && <p className="zdroj">Pramen: {z.zdroj}</p>}</details>; })}
        {!o.prameny && !nal.length && <ZdrojRodiny o={o} />}
        <p className="tiche">Zápis „148-4 sken 122“ znamená signaturu matriky a číslo snímku v archivu. Písmeno P označuje pravděpodobný údaj.</p>
      </section>}
    </main>
  );
}
function ZdrojRodiny({ o }: { o: Osoba }) {
  const r = rodinaPuvodu(o.id) ?? rodinyOsoby(o.id)[0]; const l = r ? [r.otec, r.matka].filter((x): x is string => !!x && !!O.get(x)!.prameny) : [];
  return l.length ? <p>Údaj pochází z výpisků k rodině. Prameny jsou uvedené u osob: {l.map((x, i) => <span key={x}>{i ? ', ' : ''}<a href={`#/osoba/${x}`}>{O.get(x)!.jmeno}</a></span>)}.</p> : <p>Údaj pochází z výpisků k rodině bez samostatné citace.</p>;
}
