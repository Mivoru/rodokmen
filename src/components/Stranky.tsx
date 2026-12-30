import { useEffect, useMemo, useState } from 'react';
import { O, JISTOTA, barva, cz, generaceCisla, hledej, linie, nazevGenerace, nazevVetve, obdobiGenerace, osoby, pribehy, rodiny, vetve, vsechnyUdalosti, type Jistota, type Udalost } from '../lib/data';
import { jdi, profil } from '../lib/cesty';
import { usePanZoom } from '../lib/panzoom';
import { Ikona, Karta, Karty, VyberOsoby, Znacka } from './ui';

const predkove = osoby.filter(o => o.predek && o.id !== 'a6732');
const S = (b: string) => ({ '--b': b }) as React.CSSProperties;

export function Domu() {
  const roky = osoby.filter(o => o.narozeni?.rok).map(o => o.narozeni!.rok!);
  return (
    <main className="domu">
      <section className="hero">
        <div className="hero-text">
          <h1>Rodokmen</h1>
          <p className="rody">{linie.map(l => <a key={l.id} href={`#/strom?linie=${l.id}`} style={S(l.barva)}>{l.nazev}</a>)}</p>
          <p>Čtyři rody z Bydžovska, Rokycanska, Pardubicka a Liběchovska. Přes {osoby.length - 23} lidí ze starých matrik, od 17. století po naše prababičky a pradědečky.</p>
          <div className="akce"><a className="hlavni-tl" href="#/strom">Otevřít interaktivní strom</a><a className="tl" href="#/velky-strom">Prohlédnout velký strom</a></div>
          <VyberOsoby popisek="Najít předka" placeholder="Najít předka podle jména" onVyber={id => jdi(profil(id))} />
        </div>
        <a className="hero-strom" href="#/velky-strom" aria-label="Otevřít velký strom"><img src="./strom/strom-uvod.webp" alt="Strom se čtyřmi barevnými větvemi a jmény předků" width="1880" height="1300" fetchPriority="high" /></a>
      </section>
      <section className="cisla" aria-label="Rodokmen v číslech">
        {[[predkove.length, 'přímých předků'], [osoby.filter(o => !o.predek).length, 'sourozenců, potomků a manželů'], [generaceCisla.filter(g => g > 2 && osoby.some(o => o.predek && o.generace === g)).length, 'generací předků'], [Math.min(...roky), 'nejstarší odhad narození'], [new Set(osoby.flatMap(o => o.mista)).size, 'obcí']].map(([n, t]) => <p key={t}><b>{n}</b>{t}</p>)}
      </section>
      <section className="stranka uvod"><h2>Odkud přicházíme</h2>
        <div className="dva"><p className="uvodni">Naši předci byli převážně baráčníci, podruzi, domkáři a řemeslníci. V matrikách najdeme zámečníky, ševce, krejčí, šenkýře i několik rychtářů. Většina z nich prožila život v okruhu pár vesnic a o jejich svatbách, dětech a stěhování mluví jen krátké zápisy farářů.</p>
          <p>Data vznikla čtením matrik, většinou přímo z originálů. Ne všechno je jisté, a proto má každý člověk označení, zda je doložený, pravděpodobný, nebo jde o hypotézu. Žijící členy rodiny nezveřejňujeme.</p></div>
        <div className="rody-k">{linie.map(l => { const n = osoby.filter(o => o.linie === l.id); return <a key={l.id} href={`#/strom?linie=${l.id}`} style={S(l.barva)}><h3>{l.nazev}</h3><p className="kraj">{l.kraj}</p><p>{l.text}</p><span>{n.filter(o => o.predek).length} předků, {cz(n.filter(o => !o.predek).length, 'další příbuzný', 'další příbuzní', 'dalších příbuzných')}</span></a>; })}</div>
      </section>
      <section className="stranka"><h2>Příběhy z matrik</h2><div className="pribehy-n">{['unor-1812', 'dva-sourozenci', 'svobodny-zamecnik', 'baba-rozina'].map(i => { const p = pribehy.find(x => x.id === i)!; return <a key={i} href={`#/pribehy/${i}`}><span>{p.obdobi}</span><h3>{p.titul}</h3><p>{p.text[0]}</p></a>; })}</div><p><a href="#/pribehy">Všechny příběhy</a></p></section>
    </main>
  );
}

export function VelkyStrom() {
  const pz = usePanZoom(0.02, 3); const { t, ref } = pz; const [hotovo, setHotovo] = useState(false);
  const W = 16000, H = 10667; useEffect(() => { pz.vejdi({ x0: 0, y0: 0, x1: W, y1: H }, false, 8); }, []);
  return (
    <div className="velky" ref={ref} tabIndex={0} onKeyDown={pz.klavesy} aria-label="Velký strom, posouvejte šipkami a přibližujte klávesami plus a minus">
      <div className="v-platno" style={{ transform: `translate(${t.x}px,${t.y}px)`, width: W * t.k, height: H * t.k }}>
        {!hotovo && <img src="./strom/rodokmen-nahled.webp" alt="" />}<img src="./strom/rodokmen.svg" alt="Rodokmen v podobě stromu se jmény všech osob" onLoad={() => setHotovo(true)} style={{ opacity: hotovo ? 1 : 0 }} draggable={false} />
      </div>
      <div className="lista" data-ui><h1>Velký strom</h1><a className="tl" href="./strom/rodokmen.pdf" download>PDF k tisku</a><a className="tl" href="./strom/rodokmen.png" download>PNG</a><a className="tl" href="./strom/rodokmen.svg" download>SVG</a></div>
      <div className="lupa" data-ui><button onClick={() => pz.zoom(1.5)} aria-label="Přiblížit">+</button><button onClick={() => pz.zoom(1 / 1.5)} aria-label="Oddálit">−</button><button onClick={() => pz.vejdi({ x0: 0, y0: 0, x1: W, y1: H }, true, 8)} aria-label="Celý strom">⤢</button></div>
      <p className="napoveda" data-ui>Velké listy na větvích jsou přímí předci, malé lístky jejich sourozenci, manželé a potomci.</p>
    </div>
  );
}

export function Generace({ vybrana }: { vybrana?: number }) {
  const [l, setL] = useState(''); const [vse, setVse] = useState(false);
  useEffect(() => { if (vybrana) document.getElementById('g' + vybrana)?.scrollIntoView(); }, [vybrana]);
  const max = Math.max(...generaceCisla.map(g => osoby.filter(o => o.generace === g).length));
  return (
    <main className="stranka"><h1>Generace</h1>
      <p className="uvodni">Generace počítáme od dnešních potomků. První zveřejněná je třetí generace, tedy prarodiče rodičů. Každá další je o krok starší. Počet předků by se měl pokaždé zdvojnásobit, prameny ale postupně řídnou.</p>
      <div className="filtry"><div className="skupina" role="group" aria-label="Rod"><button className="cip bez" aria-pressed={!l} onClick={() => setL('')}>Všechny rody</button>{linie.map(x => <button key={x.id} className="cip" style={S(x.barva)} aria-pressed={l === x.id} onClick={() => setL(l === x.id ? '' : x.id)}>{x.nazev}</button>)}</div>
        <label><input type="checkbox" checked={vse} onChange={e => setVse(e.target.checked)} /> I sourozenci a další příbuzní</label></div>
      {generaceCisla.map(g => {
        const v = osoby.filter(o => o.generace === g); const z = v.filter(o => (!l || o.linie === l) && (vse || o.predek)).sort((a, b) => (a.vetev ?? 0) - (b.vetev ?? 0) || Number(b.predek) - Number(a.predek) || a.rokRazeni - b.rokRazeni); const p = obdobiGenerace(g); if (!z.length) return null; const moz = 2 ** g; const pn = v.filter(o => o.predek).length;
        return (
          <section key={g} id={'g' + g} className="gen">
            <header><h2>{nazevGenerace(g)}</h2><p>{p ? `předci narozeni ${p[0]}–${p[1]}` : 'jen vedlejší větve'}</p>
              <p className="tiche">{pn > 0 && <>{cz(pn, 'známý předek', 'známí předci', 'známých předků')} z {moz.toLocaleString('cs')} možných, </>}celkem {cz(v.length, 'osoba', 'osoby', 'osob')}</p>
              <div className="pruh" style={{ width: `${(v.length / max) * 100}%` }}>{vetve.map(w => { const n = v.filter(o => o.vetev === w.cislo || (!o.vetev && o.linie === w.linie && w.nazev.slice(0, 4) === linie.find(q => q.id === w.linie)!.nazev.slice(0, 4))).length; return n ? <i key={w.cislo} style={{ flex: n, background: w.barva }} title={`${w.nazev}: ${n}`} /> : null; })}</div></header>
            <Karty ids={z.map(o => o.id)} pozn={o => (vse && !o.predek ? 'příbuzný' : undefined)} />
          </section>);
      })}
    </main>
  );
}

const TYPY: { id: Udalost['typ']; n: string }[] = [{ id: 'narozeni', n: 'Narození' }, { id: 'svatba', n: 'Svatby' }, { id: 'umrti', n: 'Úmrtí' }, { id: 'stehovani', n: 'Stěhování' }, { id: 'dejiny', n: 'Dějiny' }];
export function CasovaOsa() {
  const [typy, setTypy] = useState<Set<string>>(new Set(TYPY.map(t => t.id))); const [l, setL] = useState(''); const [osoba, setOsoba] = useState(''); const [od, setOd] = useState(1610); const [doR, setDo] = useState(2030); const [kolik, setKolik] = useState(8); const [tip, setTip] = useState<number | null>(null);
  const zaklad = useMemo(() => vsechnyUdalosti.filter(u => typy.has(u.typ) && (!l || !u.linie || u.linie === l) && (!osoba || u.osoby.includes(osoba) || (u.typ === 'dejiny' && u.rok >= O.get(osoba)!.rokRazeni && u.rok <= (O.get(osoba)!.umrti?.rok ?? O.get(osoba)!.rokRazeni + 60)))), [typy, l, osoba]);
  const dek = useMemo(() => { const m = new Map<number, number>(); for (const u of zaklad) if (u.typ !== 'dejiny') { const d = Math.floor(u.rok / 10) * 10; m.set(d, (m.get(d) ?? 0) + 1); } return m; }, [zaklad]);
  const v = zaklad.filter(u => u.rok >= od && u.rok <= doR); const sk = [...Map.groupBy(v, u => Math.floor(u.rok / 10) * 10)]; const maxD = Math.max(1, ...dek.values());
  const vsD = Array.from({ length: 42 }, (_, i) => 1610 + i * 10); const cele = od === 1610 && doR === 2030;
  useEffect(() => setKolik(8), [zaklad, od, doR]);
  return (
    <main className="stranka"><h1>Časová osa</h1><p className="uvodni">Datované události z matrik vedle velkých dějin. Kliknutím na desetiletí v grafu vyberete období.</p>
      <div className="filtry">
        <div className="skupina" role="group" aria-label="Druh události">{TYPY.map(t => <button key={t.id} className="cip bez" aria-pressed={typy.has(t.id)} onClick={() => setTypy(s => { const n = new Set(s); n.has(t.id) ? n.delete(t.id) : n.add(t.id); return n; })}><Ikona n={t.id} />{t.n}</button>)}</div>
        <div className="skupina" role="group" aria-label="Rod">{linie.map(x => <button key={x.id} className="cip" style={S(x.barva)} aria-pressed={l === x.id} onClick={() => setL(l === x.id ? '' : x.id)}>{x.nazev}</button>)}</div>
        {osoba ? <button className="cip bez" aria-pressed onClick={() => setOsoba('')}>{O.get(osoba)!.jmeno} ×</button> : <VyberOsoby popisek="Jen události osoby" placeholder="Jen události osoby" onVyber={setOsoba} />}
      </div>
      <figure className="hist"><figcaption>Počet rodinných událostí podle desetiletí</figcaption>
        <div className="hist-r">{vsD.map(d => { const n = dek.get(d) ?? 0; const vyb = d >= od && d <= doR; return <button key={d} aria-label={`${d} až ${d + 9}: ${cz(n, 'událost', 'události', 'událostí')}`} className={vyb ? '' : 'mimo'} onPointerEnter={() => setTip(d)} onPointerLeave={() => setTip(null)} onFocus={() => setTip(d)} onBlur={() => setTip(null)} onClick={() => { if (od === d && doR === d + 9) { setOd(1610); setDo(2030); } else { setOd(d); setDo(d + 9); } }}><i style={{ height: `${(n / maxD) * 100}%` }} />{tip === d && <span className="tip">{d}–{d + 9}<b>{n}</b></span>}</button>; })}</div>
        <div className="hist-o" aria-hidden="true">{[1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000].map(y => <span key={y} style={{ left: `${((y - 1610) / 420) * 100}%` }}>{y}</span>)}</div></figure>
      <div className="rozsah"><label>Od <input type="number" min={1600} max={2030} value={od} onChange={e => setOd(+e.target.value)} /></label><label>do <input type="number" min={1600} max={2030} value={doR} onChange={e => setDo(+e.target.value)} /></label>{!cele && <button onClick={() => { setOd(1610); setDo(2030); }}>Celé období</button>}<span className="tiche" role="status">{cz(v.length, 'událost', 'události', 'událostí')}</span></div>
      {!v.length && <p className="prazdno">V tomto výběru nic není. Rozšiřte období nebo zapněte další druhy událostí.</p>}
      <div className="osa">{sk.slice(0, kolik).map(([d, us]) => <section key={d}><h2>{d}</h2><ol>{us.map((u, i) => <li key={i} className={u.typ} style={u.linie ? S(barva(O.get(u.osoby[0])!)) : undefined}><Ikona n={u.typ} /><time>{u.asi && u.typ !== 'dejiny' ? 'asi ' : ''}{u.rok}{u.do ? `–${u.do}` : ''}</time><div>{u.osoby.length === 1 ? <a href={profil(u.osoby[0])}>{u.titul}</a> : u.typ === 'svatba' ? <>{u.osoby.map((x, j) => <span key={x}>{j ? ' a ' : ''}<a href={profil(x)}>{O.get(x)!.jmeno}</a></span>)}</> : <b>{u.titul}</b>}{u.pozn && <small>{u.pozn}</small>}</div></li>)}</ol></section>)}</div>
      {sk.length > kolik && <p><button className="hlavni-tl" onClick={() => setKolik(kolik + 10)}>Další desetiletí</button></p>}
    </main>
  );
}

export function Pribehy({ id }: { id?: string }) {
  useEffect(() => { if (id) document.getElementById('p-' + id)?.scrollIntoView(); }, [id]);
  return (
    <main className="stranka pribehy"><h1>Rodinná kronika</h1><p className="uvodni">Příběhy sestavené jen z toho, co říkají matriky. U každého stojí i to, co nevíme.</p>
      <nav className="obsah" aria-label="Obsah kroniky">{pribehy.map(p => <a key={p.id} href={`#/pribehy/${p.id}`}>{p.titul}</a>)}</nav>
      {pribehy.map(p => <article key={p.id} id={'p-' + p.id}><header><h2>{p.titul}</h2><p>{p.obdobi}</p><Znacka j={p.jistota} /></header><div>{p.text.map((t, i) => <p key={i} className={i ? '' : 'uvodni'}>{t}</p>)}<p className="nevime"><b>Co nevíme.</b> {p.nevime}</p><Karty ids={p.osoby} /></div></article>)}
    </main>
  );
}

const moznosti = (f: (o: (typeof osoby)[number]) => string[]) => { const m = new Map<string, number>(); for (const o of osoby) for (const x of f(o)) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => a[0].localeCompare(b[0], 'cs')); };
const MISTA = moznosti(o => o.mista), PRACE = moznosti(o => o.povolani);
export function Hledat({ q }: { q: URLSearchParams }) {
  const g = (k: string) => q.get(k) ?? ''; const [text, setText] = useState(g('q')); const [n, setN] = useState(60);
  const zmen = (k: string, v: string) => { const p = new URLSearchParams(q); v ? p.set(k, v) : p.delete(k); setN(60); history.replaceState(null, '', `#/hledat?${p}`); dispatchEvent(new HashChangeEvent('hashchange')); };
  const v = useMemo(() => {
    const sPrib = new Set(pribehy.flatMap(p => p.osoby));
    const f = osoby.filter(o => (!g('generace') || o.generace === +g('generace')) && (!g('vetev') || String(o.vetev) === g('vetev')) && (!g('misto') || o.mista.includes(g('misto'))) && (!g('povolani') || o.povolani.includes(g('povolani'))) && (!g('jistota') || o.jistota === g('jistota')) && (!g('stoleti') || Math.floor(o.rokRazeni / 50) * 50 === +g('stoleti')) && (g('jen') !== 'predci' || o.predek) && (g('pribeh') !== '1' || sPrib.has(o.id)));
    return text.trim() ? hledej(text, 999, f) : [...f].sort((a, b) => a.prijmeni.localeCompare(b.prijmeni, 'cs') || a.rokRazeni - b.rokRazeni);
  }, [q, text]);
  const Sel = ({ k, t, m }: { k: string; t: string; m: [string, string][] }) => <label>{t}<select value={g(k)} onChange={e => zmen(k, e.target.value)}><option value="">vše</option>{m.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></label>;
  const pouzito = [...q.keys()].length > 0 || text;
  return (
    <main className="stranka"><h1>Lidé</h1>
      <div className="hledani"><label className="skryte" htmlFor="hl">Hledat</label><input id="hl" type="search" placeholder="Jméno, obec, rok nebo povolání" value={text} onChange={e => { setText(e.target.value); setN(60); }} />
        <div className="vybery"><Sel k="generace" t="Generace" m={generaceCisla.map(x => [String(x), nazevGenerace(x)])} /><Sel k="vetev" t="Větev" m={vetve.map(x => [String(x.cislo), x.nazev])} /><Sel k="stoleti" t="Narození" m={[1600, 1650, 1700, 1750, 1800, 1850, 1900].map(x => [String(x), `${x}–${x + 49}`])} /><Sel k="misto" t="Obec" m={MISTA.map(([a, b]) => [a, `${a} (${b})`])} /><Sel k="povolani" t="Povolání" m={PRACE.map(([a, b]) => [a, `${a} (${b})`])} /><Sel k="jistota" t="Jistota" m={(Object.keys(JISTOTA) as Jistota[]).map(x => [x, JISTOTA[x].nazev])} /></div>
        <div className="zaskrt"><label><input type="checkbox" checked={g('jen') === 'predci'} onChange={e => zmen('jen', e.target.checked ? 'predci' : '')} /> Jen přímí předci</label><label><input type="checkbox" checked={g('pribeh') === '1'} onChange={e => zmen('pribeh', e.target.checked ? '1' : '')} /> Vystupuje v příběhu</label>{pouzito && <button onClick={() => { setText(''); jdi('#/hledat'); }}>Zrušit filtry</button>}</div></div>
      <p role="status" className="tiche">{cz(v.length, 'osoba', 'osoby', 'osob')}</p>
      {!v.length && <p className="prazdno">Nikdo neodpovídá. Uberte některý filtr, nebo zkuste kratší část jména.</p>}
      <div className="karty">{v.slice(0, n).map(o => <Karta key={o.id} o={o} pozn={[o.predek ? 'předek' : '', nazevVetve(o)].filter(Boolean).join(', ')} />)}</div>
      {v.length > n && <p><button className="hlavni-tl" onClick={() => setN(n + 120)}>Ukázat další</button></p>}
    </main>
  );
}

export function OProjektu() {
  const pc = (j: Jistota) => predkove.filter(o => o.jistota === j).length;
  return (
    <main className="stranka text"><h1>O rodokmenu</h1>
      <h2>Jak vznikl</h2><p>Základem byl starší rodinný rodokmen. Údaje jsme ověřovali v digitalizovaných matrikách, hlavně ve sbírkách archivů v Zámrsku, Plzni a Praze. Kde to šlo, četli jsme původní zápisy, jinde rejstříky.</p>
      <h2>Co znamená jistota</h2><table><tbody>{(Object.keys(JISTOTA) as Jistota[]).map(j => <tr key={j}><td><Znacka j={j} /></td><td>{JISTOTA[j].popis}</td><td>{cz(pc(j), 'předek', 'předci', 'předků')}</td></tr>)}</tbody></table>
      <p>Zápisy si občas odporují: liší se věk, číslo domu i jméno matky. Rozpory neškrtáme, ale necháváme je u profilu v části Prameny a badatelské záznamy.</p>
      <h2>Kdo tu chybí a proč</h2><p>Žijící lidé v rodokmenu nejsou, ani jejich jména. U nejmladší zveřejněné generace uvádíme jen roky. Chybí také lidé, jejichž příbuzenství zatím nejde doložit ani rozumně odhadnout. Portréty zatím nemáme, místo nich je monogram.</p>
      <p>Počet {predkove.length} předků nezapočítává dvakrát Jana Matyse staršího, který v rodokmenu stojí na dvou místech.</p>
      <h2>Data a úpravy</h2><p>Osoby, manželství, vazby rodičů a dětí, záznamy i příběhy jsou v samostatných souborech JSON. Nového člověka stačí doplnit do dat, strom i profily se přepočítají samy.</p>
      <p className="tiche">V datech je {osoby.length} osob a {rodiny.length} rodin.</p>
    </main>
  );
}
export const Nenalezeno = () => <main className="stranka"><h1>Tady nic není</h1><p>Odkaz nevede k žádné osobě ani stránce.</p><p><a href="#/hledat">Hledat v lidech</a></p></main>;
