import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { O, R, barva, cesta, dnesniRodina, generaceCisla, kratce, leta, linie, nazevGenerace, nazevVetve, obdobiGenerace, osoby, partner, potomci, predci, rodice, rodinyOsoby, deti, vetve } from '../lib/data';
import { rozloz, skupinaOsoby, xg, KARTA, VYSKA, SIRKA, type Uzel, type Spoj } from '../lib/layout';
import { usePanZoom } from '../lib/panzoom';
import { jdi, profil } from '../lib/cesty';
import { VyberOsoby, Znacka } from './ui';
import Mapka from './Mapka';

const zkrat = (s: string, n = 25) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

const naRodinu = () => jdi('#/rodina');
/** 0 = jen barevné bloky, 1 = velká jména, 2 = vše */
export type Detail = 0 | 1 | 2;
export type Vyrez = { x0: number; y0: number; x1: number; y1: number };
export const Kresba = memo(function Kresba({ uzly, spoje, korenY, detail, vyrez, zvyr, linieF, vybrana, onVyber, onSkupina, onSbal, onRodina, rozbalene }: {
  uzly: Uzel[]; spoje: Spoj[]; korenY: number[]; detail: Detail; vyrez: Vyrez | null; zvyr: Set<string> | null; linieF: string; vybrana: string | null; rozbalene: Set<number>;
  onVyber: (u: Uzel) => void; onSkupina: (n: number) => void; onSbal: (n: number) => void; onRodina?: () => void;
}) {
  const poz = new Map(uzly.map(u => [u.klic, u]));
  const jas = (ids: (string | null)[]) => (zvyr ? ids.every(i => i && zvyr.has(i)) : true) && (!linieF || ids.some(i => i && O.get(i)!.linie === linieF));
  const xs = xg(2) + KARTA;
  const vidno = (g: number, y0: number, y1: number) => !vyrez || (y1 >= vyrez.y0 && y0 <= vyrez.y1 && xg(g) + KARTA >= vyrez.x0 && xg(g - 1) <= vyrez.x1);
  return (
    <>
      <g className="spoje">
        {korenY.length > 0 && [[0, 1], [2, 3]].map(([a, b], i) => {
          const y = (korenY[0] + korenY[1] + korenY[2] + korenY[3]) / 4 + (i ? 26 : -26); const x = xs + 40;
          return <g key={i} className={zvyr ? 'ztlum' : ''}>{[a, b].map(j => <path key={j} d={`M${xg(3)} ${korenY[j]}H${x}V${y}H${xs}`} stroke={linie[j].barva} strokeWidth={4} />)}</g>;
        })}
        {spoje.map(s => {
          const r = R.get(s.rodina)!; const p = s.rodice.map(k => poz.get(k)!); const d = s.deti.map(k => ({ u: poz.get(k.klic)!, stav: k.stav }));
          const xp = xg(s.g), xd = xg(s.g - 1) + KARTA, x = xp - s.posun * (s.hlavni ? 0.5 : 1); const ys = [...p, ...d.map(z => z.u)].map(u => u.y);
          if (!vidno(s.g, Math.min(...ys) - VYSKA, Math.max(...ys) + VYSKA)) return null;
          const prvni = p[0] ?? d[0].u; const b = barva(O.get(prvni.id)!); const vid = jas([prvni.id]); const hl = d.find(z => z.u.predek);
          const yr = s.hlavni && hl ? hl.u.y : p.length > 1 ? (p[0].y + p[1].y) / 2 : prvni.y; const jist = (st: string) => (st === 'D' ? undefined : '6 5');
          const popis = (r.svatba ? `Svatba: ${r.svatba.text}` : r.bezSvatby ? 'Rodiče dítěte, svatba neuvedena' : 'Datum svatby neznáme') + (r.pozn ? `, ${r.pozn}` : '');
          return (
            <g key={s.klic} className={(s.hlavni ? 'hlavni' : 'vedlejsi') + (vid ? '' : ' ztlum')} stroke={b}>
              <path d={`M${x} ${Math.min(...ys)}V${Math.max(...ys)}`} strokeDasharray={!p.length || (p.length > 1 && r.stav === 'P' && !s.hlavni) ? '6 5' : undefined} className={jas([prvni.id]) ? '' : 'ztlum'} />
              {p.map(u => <path key={u.klic} d={`M${xp} ${u.y}H${x}`} className={jas([u.id]) ? '' : 'ztlum'} />)}
              {d.map(({ u, stav }) => <path key={u.klic} d={`M${x} ${u.y}H${xd}`} strokeDasharray={jist(stav)} className={jas([u.id]) ? '' : 'ztlum'} />)}
              {detail === 2 && p.length > 1 && !r.bezSvatby && <g className="prsten" transform={`translate(${x} ${yr})`}><title>{popis}</title><circle r={9} className="podklad" /><circle cx={-3} r={4.6} /><circle cx={3} r={4.6} /></g>}
            </g>
          );
        })}
      </g>
      {korenY.length > 0 && <g transform={`translate(${xg(2)} ${(korenY[0] + korenY[1] + korenY[2] + korenY[3]) / 4})`} className="koren" role="link" tabIndex={0} aria-label="Dnešní rodina, na heslo" onClick={onRodina ?? naRodinu} onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); naRodinu(); } }}>
        <title>Žijící členové rodiny, zobrazí se po zadání hesla.</title>
        <rect y={-44} width={KARTA} height={88} rx={12} /><text x={KARTA / 2} y={-6} textAnchor="middle">Dnešní rodina</text><text x={KARTA / 2} y={16} textAnchor="middle" className="male">zobrazit na heslo</text>
      </g>}
      {uzly.map(u => {
        if (!vidno(u.g, u.y - VYSKA, u.y + VYSKA)) return null;
        const o = O.get(u.id)!; const j = jas([u.id]); const w = u.predek && (!o.zijici || o.cislo! > 3) ? 'predek' : 'pribuzny';
        return (
          <g key={u.klic} transform={`translate(${xg(u.g)} ${u.y})`} className={`uzel ${w} ${o.jistota}${u.kopie ? ' kopie' : ''}${j ? '' : ' ztlum'}${vybrana === u.id ? ' vybrany' : ''}`} style={{ '--b': barva(o) } as React.CSSProperties}>
            <g role="button" tabIndex={0} aria-label={`${o.jmeno}, ${leta(o)}`} onClick={() => onVyber(u)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onVyber(u); } }}>
              <title>{`${o.jmeno}${o.popis ? `\n${o.popis}` : ''}${u.kopie ? '\nTato osoba má v rodokmenu ještě jiné místo. Kliknutím k ní přejdete.' : ''}`}</title>
              <rect y={-VYSKA / 2} width={KARTA} height={VYSKA} rx={o.pohlavi === 'F' ? VYSKA / 2 : 5} className="telo" />
              {detail > 0 && <>
                <rect x={5} y={-15} width={27} height={30} rx={o.pohlavi === 'F' ? 13.5 : 4} className="cislo" /><text x={18.5} y={5.5} textAnchor="middle" className="cislo-t">{o.generace}</text>
                <text x={39} y={detail === 1 ? 7 : -3} className="jm">{u.kopie ? '↗ ' : ''}{zkrat(o.jmeno, (detail === 1 ? 16 : 23) - (u.kopie ? 2 : 0))}</text>
                {detail === 2 && <text x={39} y={13} className="roky" {...(leta(o).length > 28 ? { textLength: 153, lengthAdjust: 'spacingAndGlyphs' as const } : {})}>{leta(o)}</text>}
              </>}
            </g>
            {detail === 2 && u.skupina && (u.pocet ?? 0) > 0 && !u.sbaleno && (
              <g className="tlac" role="button" tabIndex={0} aria-label={rozbalene.has(u.skupina) ? 'Skrýt sourozence a jejich potomky' : `Ukázat ${u.pocet} příbuzných: sourozence a jejich potomky`} transform={`translate(${KARTA - 26} ${VYSKA / 2})`} onClick={() => onSkupina(u.skupina!)} onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onSkupina(u.skupina!); } }}>
                <title>{rozbalene.has(u.skupina) ? 'Skrýt sourozence a jejich potomky' : 'Ukázat sourozence a jejich potomky'}</title>
                <rect x={-20} y={-9} width={40} height={18} rx={9} /><text y={4} textAnchor="middle">{rozbalene.has(u.skupina) ? '−' : '+' + u.pocet}</text>
              </g>
            )}
            {detail === 2 && u.skupina && !u.bezRodicu && (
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

const vsechnaCisla = () => osoby.filter(o => o.predek).map(o => o.cislo!);
type Rezim = { typ: 'predci' | 'potomci' | 'cesta'; id: string; cil?: string } | null;

export default function Strom({ q }: { q: URLSearchParams }) {
  const pz = usePanZoom(0.045, 2.2); const { t, ref } = pz;
  const [rozb, setRozb] = useState<Set<number>>(() => new Set(dnesniRodina() ? [1, 2, 3, 7] : [])); const [sbal, setSbal] = useState<Set<number>>(new Set());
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
  const [okno, setOkno] = useState({ w: innerWidth, h: innerHeight - 60 });
  useEffect(() => { const z = new ResizeObserver(([e]) => setOkno({ w: e.contentRect.width, h: e.contentRect.height })); z.observe(ref.current!); return () => z.disconnect(); }, []);
  const detail: Detail = t.k < 0.32 ? 0 : t.k < 0.56 ? 1 : 2;
  // Kreslí se jen okolí obrazovky. Výřez je zaokrouhlený, aby se při posunu nepřepočítával v každém snímku.
  const krok = 2 ** Math.ceil(Math.log2(500 / t.k)); const dol = (v: number) => (Math.floor(v / krok) - 0.5) * krok, hor = (v: number) => (Math.ceil(v / krok) + 0.5) * krok;
  const [vx0, vy0, vx1, vy1] = [dol(-t.x / t.k), dol(-t.y / t.k), hor((okno.w - t.x) / t.k), hor((okno.h - t.y) / t.k)];
  const vyrez = useMemo(() => ({ x0: vx0, y0: vy0, x1: vx1, y1: vy1 }), [vx0, vy0, vx1, vy1]);
  const svetle = useCallback((id: string) => (!zvyr || zvyr.has(id)) && (!linieF || O.get(id)!.linie === linieF), [zvyr, linieF]);
  const [stahnout, setStahnout] = useState(false);
  const box = { x0: xg(L.prvni) - 20, x1: xg(Math.max(...L.uzly.map(u => u.g))) + KARTA + 20, y0: L.mez.y0, y1: L.mez.y1 };

  const odhal = useCallback((ids: string[]) => {
    const sk = ids.map(skupinaOsoby).filter((x): x is number => x !== null);
    setRozb(s => (sk.every(x => s.has(x)) ? s : new Set([...s, ...sk])));
    setSbal(s => { const pryc = new Set<number>(); for (const id of ids) { let n = O.get(id)!.cislo ?? (skupinaOsoby(id) ?? 0) * 2; for (n >>= 1; n > 0; n >>= 1) pryc.add(n); } const z = [...s].filter(x => !pryc.has(x)); return z.length === s.size ? s : new Set(z); });
  }, []);
  const ukaz = useCallback((id: string, k?: number) => { odhal([id]); setVyb(id); setHledaCestu(false); setCil({ id, k }); }, [odhal]);

  useEffect(() => {
    const id = q.get('osoba');
    if (id && O.has(id)) ukaz(id, 1);
    else { const r = ref.current!.getBoundingClientRect(); const y = L.stred; if (r.width < 700) pz.naStred(xg(L.prvni) - (L.prvni ? -20 : 20), y, 0.62, false, 0, 0.5); else pz.naStred(xg(L.prvni) - 30, y, Math.max(0.3, Math.min(0.72, r.width / (SIRKA * 5.4))), false, 0, 0.5); }
    // eslint-disable-next-line
  }, [q]);
  useEffect(() => {
    if (!cil) return; const u = L.uzly.find(x => x.id === cil.id && !x.kopie); if (!u) return;
    const uzke = ref.current!.clientWidth < 700; pz.naStred(xg(u.g) + KARTA / 2, u.y, cil.k ?? Math.max(0.75, t.k), true, uzke ? 0.5 : 0.4, uzke ? 0.3 : 0.5); setCil(null);
    // eslint-disable-next-line
  }, [cil, L]);

  const onVyber = useCallback((u: Uzel) => { if (pz.tah.current) return; if (u.kopie) ukaz(u.id); else { setVyb(u.id); setHledaCestu(false); } }, [ukaz]);
  const onRodina = useCallback(() => { if (!pz.tah.current) naRodinu(); }, []);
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
      <svg className={['bloky', 'daleko', ''][detail]} data-osob={L.uzly.length} role="group" aria-label="Interaktivní rodokmen">
        <g transform={`translate(${t.x} 0) scale(${t.k} 1)`}>{generaceCisla.map(g => <rect key={g} x={xg(g) - (SIRKA - KARTA) / 2} width={SIRKA} height="100%" className={g % 2 ? 'pas' : 'pas a'} />)}</g>
        <g transform={`translate(${t.x} ${t.y}) scale(${t.k})`}><Kresba uzly={L.uzly} spoje={L.spoje} korenY={L.korenY} detail={detail} vyrez={vyrez} zvyr={zvyr} linieF={linieF} vybrana={vyb} rozbalene={rozb} onVyber={onVyber} onSkupina={onSkupina} onSbal={onSbal} onRodina={onRodina} /></g>
      </svg>
      <div className="hlavicky" aria-hidden="true">
        {generaceCisla.map(g => { const p = obdobiGenerace(g); const w = SIRKA * t.k; return <button key={g} tabIndex={-1} data-ui onClick={() => naGeneraci(g)} style={{ left: t.x + (xg(g) + KARTA / 2) * t.k, width: w }}><b>{w > 90 ? nazevGenerace(g) : w > 24 || g % 2 ? g + '.' : ''}</b>{p && w > 110 && <span>nar. {p[0] === p[1] ? p[0] : `${p[0]}–${p[1]}`}</span>}</button>; })}
      </div>
      <div className="lista" data-ui>
        <VyberOsoby popisek="Najít osobu ve stromu" onVyber={id => ukaz(id, 1)} placeholder="Najít osobu" />
        <div className="skupina" role="group" aria-label="Rod">
          {linie.map(l => <button key={l.id} className="cip" aria-pressed={linieF === l.id} style={{ '--b': l.barva } as React.CSSProperties} onClick={() => { const z = linieF === l.id ? '' : l.id; setLinieF(z); if (z) setCil({ id: 'a' + l.koren, k: 0.6 }); }}>{l.nazev}</button>)}
        </div>
        <button aria-pressed={vseR} onClick={() => { setRozb(vseR ? new Set() : new Set(vsechnaCisla())); setCil({ id: vyb && (vseR ? O.get(vyb)!.predek : true) ? vyb : 'a13' }); }}>{vseR ? 'Jen předci' : 'Všichni příbuzní'}</button>
        <button onClick={() => pz.naStred(xg(L.prvni) + KARTA / 2, L.stred, 0.7, true, 0.25)}>Nejmladší</button>
        <button onClick={() => ukaz('a13672', 0.8)}>Nejstarší</button>
        <button aria-pressed={legenda} onClick={() => { setLegenda(!legenda); setStahnout(false); }}>Vysvětlivky</button>
        <button aria-pressed={stahnout} onClick={() => { setStahnout(!stahnout); setLegenda(false); }}>Stáhnout</button>
      </div>
      <div className="lupa" data-ui>
        <button onClick={() => pz.zoom(1.4)} aria-label="Přiblížit">+</button><button onClick={() => pz.zoom(1 / 1.4)} aria-label="Oddálit">−</button><button onClick={() => pz.vejdi({ ...box, y0: box.y0 - (box.y1 - box.y0) * 0.2 })} aria-label="Celý strom" title="Celý strom">⤢</button>
      </div>
      <Mapka uzly={L.uzly} box={box} t={t} okno={okno} svetle={svetle} presun={(x, y) => pz.naStred(x, y, undefined, false)} />
      {stahnout && (
        <aside className="legenda" data-ui>
          <button className="zavri" onClick={() => setStahnout(false)} aria-label="Zavřít">×</button>
          <h2>Stáhnout strom</h2>
          {dnesniRodina() && <p>Soubory obsahují jen veřejný rodokmen, bez dnešní rodiny.</p>}
          {[['predci', 'Jen předci'], ['vsichni', 'Všichni i s příbuznými']].map(([s, n]) => <div key={s}><h3>{n}</h3><div className="akce">{['pdf', 'png', 'svg'].map(f => <a key={f} className="tl" href={`./strom/rodokmen-${s}.${f}`} download>{f.toUpperCase()}</a>)}</div></div>)}
        </aside>
      )}
      {legenda && (
        <aside className="legenda" data-ui>
          <button className="zavri" onClick={() => setLegenda(false)} aria-label="Zavřít">×</button>
          <h2>Jak strom číst</h2>
          <p>Vlevo je dnešek, směrem doprava se jde do minulosti. Každý sloupec je jedna generace.</p>
          <ul>
            <li><b className="lb">8</b>číslo generace, počítá se od dneška</li>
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
          {rezim.typ === 'potomci' && <span>Zvýraznění potomci: <b>{O.get(rezim.id)!.jmeno}</b> ({zvyr!.size - 1}{!dnesniRodina() && ', bez žijících'})</span>}
          {rezim.typ === 'cesta' && <span>{c?.spolecni.length ? <>Nejbližší společní předci: {c.spolecni.map((s, i) => <span key={s}>{i ? ' a ' : ''}<button className="text" onClick={() => ukaz(s)}>{O.get(s)!.jmeno}</button></span>)}. Kroků k nim: {c.a.length - 1} a {c.b.length - 1}.</> : c ? <>Společného předka neznáme. Linie se spojily svatbou: {[R.get(c.pres!)!.otec!, R.get(c.pres!)!.matka!].map(x => O.get(x)!.jmeno).join(' a ')}.</> : <>Společného předka mezi zveřejněnými osobami neznáme.</>}</span>}
          <button onClick={() => setRezim(null)}>Zrušit</button>
        </div>
      )}
      {o && (
        <aside className="panel" data-ui style={{ '--b': barva(o) } as React.CSSProperties} aria-label={o.jmeno}>
          <button className="zavri" onClick={() => setVyb(null)} aria-label="Zavřít">×</button>
          <h2>{o.jmeno}</h2>
          <p className="panel-roky">{leta(o) || 'Data neznáme'}</p>
          <p>{!o.zijici && <Znacka j={o.jistota} />} <span className="tiche">{nazevGenerace(o.generace)}, {nazevVetve(o)}</span></p>
          {o.popis && <p>{o.popis}</p>}
          <dl>
            {rodice(o.id).length > 0 && <><dt>Rodiče</dt><dd>{rodice(o.id).map(x => <button key={x} className="text" onClick={() => ukaz(x)}>{O.get(x)!.jmeno}</button>)}</dd></>}
            {rodinyOsoby(o.id).map(r => { const p = partner(r, o.id); return p && <div key={r.id}><dt>{r.bezSvatby ? 'Rodič dítěte' : 'Manželství'}</dt><dd><button className="text" onClick={() => ukaz(p)}>{O.get(p)!.jmeno}</button>{r.svatba && <span className="tiche"> {kratce(r.svatba)}</span>}{r.pozn && <span className="tiche"> {r.pozn}</span>}</dd></div>; })}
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
      {!o && !rezim && !legenda && !stahnout && <p className="napoveda" data-ui>Klikněte na osobu, nebo na <b>+číslo</b> pro její sourozence.</p>}
    </div>
  );
}
