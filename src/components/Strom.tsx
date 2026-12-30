import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { O, R, barva, cesta, generaceCisla, kratce, leta, linie, nazevGenerace, nazevVetve, obdobiGenerace, osoby, partner, potomci, predci, rodice, rodinyOsoby, deti, vetve } from '../lib/data';
import { rozloz, skupinaOsoby, xg, KARTA, VYSKA, SIRKA, type Uzel, type Spoj } from '../lib/layout';
import { usePanZoom } from '../lib/panzoom';
import { jdi, profil } from '../lib/cesty';
import { Ikona, VyberOsoby, Znacka } from './ui';

const zkrat = (s: string, n = 25) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

const Kresba = memo(function Kresba({ uzly, spoje, korenY, zvyr, linieF, vybrana, onVyber, onSkupina, onSbal, rozbalene }: {
  uzly: Uzel[]; spoje: Spoj[]; korenY: number[]; zvyr: Set<string> | null; linieF: string; vybrana: string | null; rozbalene: Set<number>;
  onVyber: (u: Uzel) => void; onSkupina: (n: number) => void; onSbal: (n: number) => void;
}) {
  const poz = new Map(uzly.map(u => [u.klic, u]));
  const jas = (ids: (string | null)[]) => (zvyr ? ids.every(i => i && zvyr.has(i)) : true) && (!linieF || ids.some(i => i && O.get(i)!.linie === linieF));
  const xs = xg(2) + KARTA;
  return (
    <>
      <g className="spoje">
        {[[0, 1], [2, 3]].map(([a, b], i) => {
          const y = (korenY[0] + korenY[1] + korenY[2] + korenY[3]) / 4 + (i ? 26 : -26); const x = xs + 40;
          return <g key={i} className={zvyr ? 'ztlum' : ''}>{[a, b].map(j => <path key={j} d={`M${xg(3)} ${korenY[j]}H${x}V${y}H${xs}`} stroke={linie[j].barva} strokeWidth={4} />)}</g>;
        })}
        {spoje.map(s => {
          const r = R.get(s.rodina)!; const p = s.rodice.map(k => poz.get(k)!); const d = s.deti.map(k => ({ u: poz.get(k.klic)!, stav: k.stav }));
          const xp = xg(s.g), xd = xg(s.g - 1) + KARTA, x = xp - s.posun * (s.hlavni ? 0.5 : 1); const ys = [...p, ...d.map(z => z.u)].map(u => u.y);
          const b = barva(O.get(p[0].id)!); const vid = jas([p[0].id]); const hl = d.find(z => z.u.predek);
          const yr = s.hlavni && hl ? hl.u.y : p.length > 1 ? (p[0].y + p[1].y) / 2 : p[0].y; const jist = (st: string) => (st === 'D' ? undefined : '6 5');
          const popis = r.svatba ? `Svatba: ${r.svatba.text}` : r.bezSvatby ? 'Rodiče dítěte, svatba neuvedena' : 'Datum svatby neznáme';
          return (
            <g key={s.klic} className={(s.hlavni ? 'hlavni' : 'vedlejsi') + (vid ? '' : ' ztlum')} stroke={b}>
              <path d={`M${x} ${Math.min(...ys)}V${Math.max(...ys)}`} strokeDasharray={p.length > 1 && r.stav === 'P' && !s.hlavni ? '6 5' : undefined} className={jas([p[0].id]) ? '' : 'ztlum'} />
              {p.map(u => <path key={u.klic} d={`M${xp} ${u.y}H${x}`} className={jas([u.id]) ? '' : 'ztlum'} />)}
              {d.map(({ u, stav }) => <path key={u.klic} d={`M${x} ${u.y}H${xd}`} strokeDasharray={jist(stav)} className={jas([u.id]) ? '' : 'ztlum'} />)}
              {p.length > 1 && !r.bezSvatby && <g className="prsten" transform={`translate(${x} ${yr})`}><title>{popis}</title><circle r={9} className="podklad" /><circle cx={-3} r={4.6} /><circle cx={3} r={4.6} /></g>}
            </g>
          );
        })}
      </g>
      <g transform={`translate(${xg(2)} ${(korenY[0] + korenY[1] + korenY[2] + korenY[3]) / 4})`} className="koren">
        <title>Žijící členové rodiny. Jejich údaje nezveřejňujeme.</title>
        <rect y={-44} width={KARTA} height={88} rx={12} /><text x={KARTA / 2} y={-6} textAnchor="middle">Dnešní rodina</text><text x={KARTA / 2} y={16} textAnchor="middle" className="male">žijící osoby nezveřejňujeme</text>
      </g>
      {uzly.map(u => {
        const o = O.get(u.id)!; const j = jas([u.id]); const w = u.predek ? 'predek' : 'pribuzny';
        return (
          <g key={u.klic} transform={`translate(${xg(u.g)} ${u.y})`} className={`uzel ${w} ${o.jistota}${u.kopie ? ' kopie' : ''}${j ? '' : ' ztlum'}${vybrana === u.id ? ' vybrany' : ''}`} style={{ '--b': barva(o) } as React.CSSProperties}>
            <g role="button" tabIndex={0} aria-label={`${o.jmeno}, ${leta(o)}`} onClick={() => onVyber(u)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onVyber(u); } }}>
              <title>{`${o.jmeno}${o.popis ? `\n${o.popis}` : ''}${u.kopie ? '\nTato osoba má v rodokmenu ještě jiné místo. Kliknutím k ní přejdete.' : ''}`}</title>
              <rect y={-VYSKA / 2} width={KARTA} height={VYSKA} rx={o.pohlavi === 'F' ? VYSKA / 2 : 5} className="telo" />
              <circle cx={15} r={5} className="puntik" />
              <text x={28} y={-3}>{u.kopie ? '↗ ' : ''}{zkrat(o.jmeno, u.kopie ? 22 : 25)}</text>
              <text x={28} y={13} className="roky">{leta(o)}</text>
            </g>
            {u.skupina && (u.pocet ?? 0) > 0 && !u.sbaleno && (
              <g className="tlac" role="button" tabIndex={0} aria-label={rozbalene.has(u.skupina) ? 'Skrýt sourozence a jejich potomky' : `Ukázat ${u.pocet} příbuzných: sourozence a jejich potomky`} transform={`translate(${KARTA - 26} ${VYSKA / 2})`} onClick={() => onSkupina(u.skupina!)} onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onSkupina(u.skupina!); } }}>
                <title>{rozbalene.has(u.skupina) ? 'Skrýt sourozence a jejich potomky' : 'Ukázat sourozence a jejich potomky'}</title>
                <rect x={-20} y={-9} width={40} height={18} rx={9} /><text y={4} textAnchor="middle">{rozbalene.has(u.skupina) ? '−' : '+' + u.pocet}</text>
              </g>
            )}
            {u.skupina && (
              <g className="tlac sbal" role="button" tabIndex={0} aria-label={u.sbaleno ? 'Rozbalit předky' : 'Sbalit předky'} transform={`translate(${KARTA + 1} 0)`} onClick={() => onSbal(u.skupina!)} onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onSbal(u.skupina!); } }}>
                <title>{u.sbaleno ? 'Rozbalit předky' : 'Sbalit předky'}</title><circle r={8} /><text y={4} textAnchor="middle">{u.sbaleno ? '+' : '‹'}</text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
});

const vsechnaCisla = osoby.filter(o => o.predek).map(o => o.cislo!);
type Rezim = { typ: 'predci' | 'potomci' | 'cesta'; id: string; cil?: string } | null;

export default function Strom({ q }: { q: URLSearchParams }) {
  const pz = usePanZoom(0.045, 2.2); const { t, ref } = pz;
  const [rozb, setRozb] = useState<Set<number>>(new Set()); const [sbal, setSbal] = useState<Set<number>>(new Set());
  const [vyb, setVyb] = useState<string | null>(null); const [rezim, setRezim] = useState<Rezim>(null); const [linieF, setLinieF] = useState(q.get('linie') ?? '');
  const [cil, setCil] = useState<{ id: string; k?: number } | null>(null); const [legenda, setLegenda] = useState(false); const [hledaCestu, setHledaCestu] = useState(false);
  const L = useMemo(() => rozloz(rozb, sbal), [rozb, sbal]);
  const c = useMemo(() => (rezim?.typ === 'cesta' && rezim.cil ? cesta(rezim.id, rezim.cil) : null), [rezim]);
  const zvyr = useMemo(() => {
    if (!rezim) return null;
    if (rezim.typ === 'predci') return new Set([rezim.id, ...predci(rezim.id)]);
    if (rezim.typ === 'potomci') return new Set([rezim.id, ...potomci(rezim.id)]);
    return c ? new Set([...c.spolecni, ...c.a, ...c.b]) : new Set([rezim.id, rezim.cil!]);
  }, [rezim, c]);
  const box = { x0: xg(2) - 20, x1: xg(Math.max(...L.uzly.map(u => u.g))) + KARTA + 20, y0: L.mez.y0, y1: L.mez.y1 };

  const odhal = useCallback((ids: string[]) => {
    const sk = ids.map(skupinaOsoby).filter((x): x is number => x !== null);
    setRozb(s => (sk.every(x => s.has(x)) ? s : new Set([...s, ...sk])));
    setSbal(s => { const pryc = new Set<number>(); for (const id of ids) { let n = O.get(id)!.cislo ?? (skupinaOsoby(id) ?? 0) * 2; for (n >>= 1; n > 11; n >>= 1) pryc.add(n); } const z = [...s].filter(x => !pryc.has(x)); return z.length === s.size ? s : new Set(z); });
  }, []);
  const ukaz = useCallback((id: string, k?: number) => { odhal([id]); setVyb(id); setHledaCestu(false); setCil({ id, k }); }, [odhal]);

  useEffect(() => {
    const id = q.get('osoba');
    if (id && O.has(id)) ukaz(id, 1);
    else { const r = ref.current!.getBoundingClientRect(); const y = L.korenY.reduce((a, b) => a + b) / 4; if (r.width < 700) pz.naStred(xg(2) + 20, y, 0.62, false, 0, 0.5); else pz.naStred(xg(2) - 30, y, Math.max(0.3, Math.min(0.72, r.width / (SIRKA * 5.4))), false, 0, 0.5); }
    // eslint-disable-next-line
  }, [q]);
  useEffect(() => {
    if (!cil) return; const u = L.uzly.find(x => x.id === cil.id && !x.kopie); if (!u) return;
    const uzke = ref.current!.clientWidth < 700; pz.naStred(xg(u.g) + KARTA / 2, u.y, cil.k ?? Math.max(0.75, t.k), true, uzke ? 0.5 : 0.4, uzke ? 0.3 : 0.5); setCil(null);
    // eslint-disable-next-line
  }, [cil, L]);

  const onVyber = useCallback((u: Uzel) => { if (pz.tah.current) return; if (u.kopie) ukaz(u.id); else { setVyb(u.id); setHledaCestu(false); } }, [ukaz]);
  /** Po rozbalení drží osobu, na kterou se kliklo, na stejném místě obrazovky. */
  const drz = useCallback((n: number, f: () => void) => { if (pz.tah.current) return; f(); setCil({ id: 'a' + n }); }, []);
  const onSkupina = useCallback((n: number) => drz(n, () => setRozb(s => { const z = new Set(s); z.has(n) ? z.delete(n) : z.add(n); return z; })), [drz]);
  const onSbal = useCallback((n: number) => drz(n, () => setSbal(s => { const z = new Set(s); z.has(n) ? z.delete(n) : z.add(n); return z; })), [drz]);
  const zapniRezim = (r: Rezim) => {
    setRezim(r); if (!r) return; const s = r.typ === 'predci' ? [...predci(r.id)] : r.typ === 'potomci' ? [...potomci(r.id)] : (() => { const x = cesta(r.id, r.cil!); return x ? [...x.a, ...x.b, ...x.spolecni] : [r.id, r.cil!]; })();
    odhal([r.id, ...s]); if (r.typ === 'cesta') setCil({ id: r.id, k: 0.5 });
  };
  const naGeneraci = (g: number) => {
    const u = L.uzly.filter(x => x.g === g && x.predek).sort((a, b) => a.y - b.y); if (!u.length) return;
    const stred = (ref.current!.clientHeight / 2 - t.y) / t.k; const n = u.reduce((a, b) => (Math.abs(b.y - stred) < Math.abs(a.y - stred) ? b : a)); pz.naStred(xg(g) + KARTA / 2, n.y, Math.max(0.6, t.k));
  };
  const o = vyb ? O.get(vyb)! : null; const vseR = rozb.size > 100;
  return (
    <div className="strom" ref={ref} onKeyDown={pz.klavesy}>
      <svg className={t.k < 0.36 ? 'daleko' : t.k < 0.6 ? 'stred' : ''} role="group" aria-label="Interaktivní rodokmen">
        <g transform={`translate(${t.x} 0) scale(${t.k} 1)`}>{generaceCisla.map((g, i) => <rect key={g} x={xg(g) - (SIRKA - KARTA) / 2} width={SIRKA} height="100%" className={i % 2 ? 'pas a' : 'pas'} />)}</g>
        <g transform={`translate(${t.x} ${t.y}) scale(${t.k})`}><Kresba {...L} zvyr={zvyr} linieF={linieF} vybrana={vyb} rozbalene={rozb} onVyber={onVyber} onSkupina={onSkupina} onSbal={onSbal} /></g>
      </svg>
      <div className="hlavicky" aria-hidden="true">
        {generaceCisla.filter(g => g > 2).map(g => { const p = obdobiGenerace(g); const w = SIRKA * t.k; return <button key={g} tabIndex={-1} data-ui onClick={() => naGeneraci(g)} style={{ left: t.x + (xg(g) + KARTA / 2) * t.k, width: w }}><b>{w > 90 ? nazevGenerace(g) : g + '.'}</b>{p && w > 110 && <span>nar. {p[0] === p[1] ? p[0] : `${p[0]}–${p[1]}`}</span>}</button>; })}
      </div>
      <div className="lista" data-ui>
        <VyberOsoby popisek="Najít osobu ve stromu" onVyber={id => ukaz(id, 1)} placeholder="Najít osobu" />
        <div className="skupina" role="group" aria-label="Rod">
          {linie.map(l => <button key={l.id} className="cip" aria-pressed={linieF === l.id} style={{ '--b': l.barva } as React.CSSProperties} onClick={() => { const z = linieF === l.id ? '' : l.id; setLinieF(z); if (z) setCil({ id: 'a' + l.koren, k: 0.6 }); }}>{l.nazev}</button>)}
        </div>
        <button aria-pressed={vseR} onClick={() => { setRozb(vseR ? new Set() : new Set(vsechnaCisla)); setCil({ id: vyb && (vseR ? O.get(vyb)!.predek : true) ? vyb : 'a13' }); }}>{vseR ? 'Jen předci' : 'Všichni příbuzní'}</button>
        <button onClick={() => pz.naStred(xg(2) + KARTA / 2, L.korenY.reduce((a, b) => a + b) / 4, 0.7, true, 0.25)}>Nejmladší</button>
        <button onClick={() => ukaz('a13672', 0.8)}>Nejstarší</button>
        <button aria-pressed={legenda} onClick={() => setLegenda(!legenda)}>Vysvětlivky</button>
      </div>
      <div className="lupa" data-ui>
        <button onClick={() => pz.zoom(1.4)} aria-label="Přiblížit">+</button><button onClick={() => pz.zoom(1 / 1.4)} aria-label="Oddálit">−</button><button onClick={() => pz.vejdi(box)} aria-label="Celý strom" title="Celý strom">⤢</button>
      </div>
      {legenda && (
        <aside className="legenda" data-ui>
          <button className="zavri" onClick={() => setLegenda(false)} aria-label="Zavřít">×</button>
          <h2>Jak strom číst</h2>
          <p>Vlevo je dnešek, směrem doprava se jde do minulosti. Každý sloupec je jedna generace.</p>
          <ul>
            <li><svg width="46" height="22"><rect x="1" y="2" width="44" height="18" rx="3" className="lt" /></svg>muž</li>
            <li><svg width="46" height="22"><rect x="1" y="2" width="44" height="18" rx="9" className="lt" /></svg>žena</li>
            <li><svg width="46" height="22"><rect x="1" y="2" width="44" height="18" rx="3" className="lt" strokeDasharray="5 4" /></svg>pravděpodobná vazba nebo hypotéza</li>
            <li><svg width="46" height="22" className="lp"><circle cx="20" cy="11" r="5" /><circle cx="26" cy="11" r="5" /></svg>manželství, najetím ukáže datum</li>
            <li><b className="lb">+12</b>ukáže sourozence a jejich potomky</li>
            <li><b className="lb">‹</b>sbalí předky dané osoby</li>
            <li><b className="lb">↗</b>osoba stojí ve stromu i jinde</li>
          </ul>
          <h3>Větve</h3><ul className="lv">{vetve.map(v => <li key={v.cislo}><i style={{ background: v.barva }} />{v.nazev}</li>)}</ul>
        </aside>
      )}
      {rezim && (
        <div className="hlaska" data-ui role="status">
          {rezim.typ === 'predci' && <span>Zvýraznění předci: <b>{O.get(rezim.id)!.jmeno}</b> ({zvyr!.size - 1})</span>}
          {rezim.typ === 'potomci' && <span>Zvýraznění potomci: <b>{O.get(rezim.id)!.jmeno}</b> ({zvyr!.size - 1}, bez žijících)</span>}
          {rezim.typ === 'cesta' && <span>{c?.spolecni.length ? <>Nejbližší společní předci: {c.spolecni.map((s, i) => <span key={s}>{i ? ' a ' : ''}<button className="text" onClick={() => ukaz(s)}>{O.get(s)!.jmeno}</button></span>)}. Kroků k nim: {c.a.length - 1} a {c.b.length - 1}.</> : c ? <>Společného předka neznáme. Linie se spojily svatbou: {[R.get(c.pres!)!.otec!, R.get(c.pres!)!.matka!].map(x => O.get(x)!.jmeno).join(' a ')}.</> : <>Společného předka mezi zveřejněnými osobami neznáme.</>}</span>}
          <button onClick={() => setRezim(null)}>Zrušit</button>
        </div>
      )}
      {o && (
        <aside className="panel" data-ui style={{ '--b': barva(o) } as React.CSSProperties} aria-label={o.jmeno}>
          <button className="zavri" onClick={() => setVyb(null)} aria-label="Zavřít">×</button>
          <h2>{o.jmeno}</h2>
          <p className="panel-roky">{leta(o) || 'Data neznáme'}</p>
          <p><Znacka j={o.jistota} /> <span className="tiche">{nazevGenerace(o.generace)}, {nazevVetve(o)}</span></p>
          {o.popis && <p>{o.popis}</p>}
          <dl>
            {rodice(o.id).length > 0 && <><dt>Rodiče</dt><dd>{rodice(o.id).map(x => <button key={x} className="text" onClick={() => ukaz(x)}>{O.get(x)!.jmeno}</button>)}</dd></>}
            {rodinyOsoby(o.id).map(r => { const p = partner(r, o.id); return p && <div key={r.id}><dt>{r.bezSvatby ? 'Rodič dítěte' : 'Manželství'}</dt><dd><button className="text" onClick={() => ukaz(p)}>{O.get(p)!.jmeno}</button>{r.svatba && <span className="tiche"> {kratce(r.svatba)}</span>}</dd></div>; })}
            {deti(o.id).length > 0 && <><dt>Děti</dt><dd>{deti(o.id).map(x => <button key={x} className="text" onClick={() => ukaz(x)}>{O.get(x)!.jmeno}</button>)}</dd></>}
          </dl>
          <div className="akce">
            <a className="hlavni-tl" href={profil(o.id)}>Celý profil</a>
            <button onClick={() => zapniRezim({ typ: 'predci', id: o.id })} disabled={!rodice(o.id).length}>Předci</button>
            <button onClick={() => zapniRezim({ typ: 'potomci', id: o.id })} disabled={!deti(o.id).length}>Potomci</button>
            <button aria-pressed={hledaCestu} onClick={() => setHledaCestu(!hledaCestu)}>Příbuzenství s…</button>
          </div>
          {hledaCestu && <VyberOsoby popisek="Druhá osoba" placeholder="Druhá osoba" onVyber={id => { zapniRezim({ typ: 'cesta', id: o.id, cil: id }); setHledaCestu(false); }} />}
        </aside>
      )}
      {!o && !rezim && !legenda && <p className="napoveda" data-ui>Klikněte na osobu, nebo na <b>+číslo</b> pro její sourozence. <button className="text" onClick={() => jdi('#/velky-strom')}>Velký strom se jmény</button></p>}
      <span className="skryte"><Ikona n="strom" /></span>
    </div>
  );
}
