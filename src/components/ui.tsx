import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { O, barva, hledej, leta, nazevVetve, JISTOTA, type Jistota, type Osoba } from '../lib/data';
import { profil } from '../lib/cesty';

export const Znacka = ({ j }: { j: Jistota }) => <span className={`znacka ${j}`} title={JISTOTA[j].popis}>{JISTOTA[j].nazev}</span>;

export function Ikona({ n }: { n: 'narozeni' | 'svatba' | 'umrti' | 'stehovani' | 'dejiny' | 'hledat' | 'prace' | 'misto' | 'strom' }) {
  const d: Record<string, ReactNode> = {
    narozeni: <><path d="M12 21V11" /><path d="M12 13C12 8 8 6 4 6c0 5 3 7 8 7Z" /><path d="M12 11c0-4 3-7 8-7 0 5-3 7-8 7Z" /></>,
    svatba: <><circle cx="9" cy="13" r="5.5" /><circle cx="15" cy="13" r="5.5" /></>,
    umrti: <path d="M12 3v18M7 8.5h10" />,
    stehovani: <><path d="M4 18c4 0 3-10 8-10s3 6 8 2" /><path d="m17 6 3.5 3.5L16 12" /></>,
    dejiny: <><path d="M5 4h11l3 3v13H5z" /><path d="M8.5 10h7M8.5 14h7" /></>,
    hledat: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5.5 5.5" /></>,
    prace: <><path d="M14 4 20 10l-3 3-6-6z" /><path d="M12.5 8.5 4 17v3h3l8.500-8.500" /></>,
    misto: <><path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12Z" /><circle cx="12" cy="9" r="2.500" /></>,
    strom: <><path d="M12 21V9M12 15l-6-5M12 13l6-5" /><circle cx="12" cy="6" r="3" /><circle cx="5" cy="8.500" r="2" /><circle cx="19" cy="6.500" r="2" /></>,
  };
  return <svg className="ikona" viewBox="0 0 24 24" aria-hidden="true">{d[n]}</svg>;
}

export function Karta({ o, pozn }: { o: Osoba; pozn?: string }) {
  return (
    <a className={`karta ${o.jistota}`} href={profil(o.id)} style={{ '--b': barva(o) } as React.CSSProperties}>
      <strong>{o.jmeno}</strong>
      <span>{leta(o) || 'data neznámá'}</span>
      {pozn && <em>{pozn}</em>}
    </a>
  );
}
export const Karty = ({ ids, pozn }: { ids: string[]; pozn?: (o: Osoba) => string | undefined }) => (
  <div className="karty">{ids.map(i => <Karta key={i} o={O.get(i)!} pozn={pozn?.(O.get(i)!)} />)}</div>
);

/** Vyhledávání osoby s klávesnicí. */
export function VyberOsoby({ popisek, onVyber, placeholder = 'Jméno, místo nebo rok' }: { popisek: string; onVyber: (id: string) => void; placeholder?: string }) {
  const [q, setQ] = useState(''); const [i, setI] = useState(0); const [open, setOpen] = useState(false); const id = useId(); const box = useRef<HTMLDivElement>(null);
  const v = useMemo(() => hledej(q, 12), [q]);
  const vyber = (o?: Osoba) => { if (o) { onVyber(o.id); setQ(''); setOpen(false); } };
  return (
    <div className="vyber" ref={box} data-ui onBlur={e => { if (!box.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <label className="skryte" htmlFor={id}>{popisek}</label>
      <Ikona n="hledat" />
      <input id={id} type="search" autoComplete="off" placeholder={placeholder} value={q} role="combobox" aria-expanded={open && v.length > 0} aria-controls={id + 'l'} aria-activedescendant={open && v[i] ? id + i : undefined}
        onChange={e => { setQ(e.target.value); setI(0); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, v.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(i - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); vyber(v[i]); } else if (e.key === 'Escape') setOpen(false);
        }} />
      {open && q.trim() && (
        <ul id={id + 'l'} role="listbox">
          {v.map((o, n) => (
            <li key={o.id} id={id + n} role="option" aria-selected={n === i} onPointerDown={e => e.preventDefault()} onClick={() => vyber(o)} onPointerEnter={() => setI(n)}>
              <i style={{ background: barva(o) }} /><b>{o.jmeno}</b><span>{leta(o)}</span><small>{nazevVetve(o)}</small>
            </li>
          ))}
          {!v.length && <li className="nic">Nikdo neodpovídá. Zkuste jen část jména nebo obec.</li>}
        </ul>
      )}
    </div>
  );
}

/** Čísla předků v závorkách v badatelských záznamech změní na odkazy. */
export function Text({ t }: { t: string }) {
  return <>{t.split(/(\(\d{2,5}\))/).map((x, i) => { const m = /^\((\d+)\)$/.exec(x); const o = m && O.get('a' + m[1]); return o ? <a key={i} className="odkaz-c" href={profil(o.id)} title={`${o.jmeno} ${leta(o)}`}>({m![1]})</a> : x; })}</>;
}
