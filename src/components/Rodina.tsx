import { useState, type FormEvent } from 'react';
import sifra from '../data/rodina-sifra.json';
import { O, barva, dnesniRodina, idClena, leta, odemkniRodinu, zamkniRodinu, type Clen, type DnesniRodina as Data } from '../lib/data';
import { profil } from '../lib/cesty';

const bajty = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function desifruj(heslo: string): Promise<Data> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(heslo.trim()), 'PBKDF2', false, ['deriveKey']);
  const klic = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bajty(sifra.sul), iterations: sifra.iter }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bajty(sifra.iv) }, klic, bajty(sifra.data))));
}

const W = 200, H = 46, SX = 262, SY = 62;
function Graf({ d }: { d: Data }) {
  const m = new Map(d.osoby.map(o => [o.id, o])); const x = (o: Clen) => o.s * SX, y = (o: Clen) => o.r * SY;
  const b = (o: Clen) => barva(O.get(idClena(o))!);
  const ys = d.osoby.map(y), y0 = Math.min(...ys) - H, y1 = Math.max(...ys) + H, w = Math.max(...d.osoby.map(x)) + W;
  return (
    <div className="rodina-graf" tabIndex={0} role="region" aria-label="Strom dnešní rodiny, lze posouvat do stran">
      <svg viewBox={`-4 ${y0} ${w + 8} ${y1 - y0}`} role="group" aria-label="Strom dnešní rodiny">
        {d.rodiny.map((r, i) => {
          const p = r.rodice.map(k => m.get(k)!), k = r.deti.map(z => m.get(z)!); const xd = k.length ? x(k[0]) + W : x(p[0]) - (SX - W) / 2;
          // druhá rodina téhož rodiče má svislou čáru vedle, aby děti nevypadaly jako společné
          const druha = d.rodiny.slice(0, i).some(q => q.rodice.some(z => r.rodice.includes(z))); const xs = k.length ? xd + (SX - W) / 2 + (druha ? 14 : 0) : xd; const v = [...p, ...k].map(y);
          return <g key={i} fill="none" stroke={b(p[0] ?? k[0])} strokeWidth={3} strokeDasharray={p.length ? undefined : '6 5'}>
            <path d={`M${xs} ${Math.min(...v)}V${Math.max(...v)}${p.map(o => `M${x(o)} ${y(o)}H${xs}`).join('')}${k.map(o => `M${xs} ${y(o)}H${xd}`).join('')}`} />
            {r.pozn && <text x={x(p[0]) + W / 2} y={(y(p[0]) + y(p[1])) / 2 + 4} textAnchor="middle" className="r-pozn" stroke="none">{r.pozn}</text>}
            {!p.length && <text x={xs + 12} y={(Math.min(...v) + Math.max(...v)) / 2 + 5} className="r-pozn" stroke="none">rodiče zatím nedoplněni</text>}
          </g>;
        })}
        {d.osoby.map(o => {
          const v = O.get(idClena(o))!, jm = v.jmeno, pod = v.zijici ? v.pozn : leta(v); const zena = v.pohlavi === 'F';
          const telo = <><rect y={-H / 2} width={W} height={H} rx={zena ? H / 2 : 5} /><text x={W / 2} y={pod ? -2 : 6} textAnchor="middle" className="r-jm">{jm}</text>{pod && <text x={W / 2} y={15} textAnchor="middle" className="r-pozn">{pod}</text>}</>;
          return <g key={o.id} className="r-uzel" transform={`translate(${x(o)} ${y(o)})`} style={{ '--b': b(o) } as React.CSSProperties}><a href={profil(v.id)}>{telo}</a></g>;
        })}
      </svg>
    </div>
  );
}

export default function Rodina() {
  const d = dnesniRodina(); const [heslo, setHeslo] = useState(''); const [stav, setStav] = useState<'' | 'ceka' | 'chyba'>('');
  const odemkni = async (e: FormEvent) => {
    e.preventDefault(); if (!heslo.trim() || stav === 'ceka') return; setStav('ceka');
    let x: Data; try { x = await desifruj(heslo); } catch { setStav('chyba'); return; } odemkniRodinu(x);
  };
  if (d) return (
    <main className="stranka"><h1>Dnešní rodina</h1><p className="uvodni">Odemčeno. Dnešní rodina je teď i ve velkém stromu, mezi lidmi, v generacích a ve statistikách. Zmizí po zamčení, zavření nebo obnovení stránky.</p>
      <Graf d={d} /><div className="akce"><a className="hlavni-tl" href="#/strom">Ukázat ve velkém stromu</a><button onClick={zamkniRodinu}>Zamknout</button></div></main>
  );
  return (
    <main className="stranka"><h1>Dnešní rodina</h1><p className="uvodni">Žijící členy rodiny ukážeme jen po zadání rodinného hesla.</p>
      <form className="heslo" onSubmit={odemkni}>
        <label htmlFor="heslo">Heslo</label>
        <div className="akce"><input id="heslo" type="password" autoComplete="current-password" value={heslo} onChange={e => { setHeslo(e.target.value); setStav(''); }} aria-invalid={stav === 'chyba'} aria-describedby="heslo-stav" /><button className="hlavni-tl" disabled={stav === 'ceka'}>{stav === 'ceka' ? 'Odemykám…' : 'Odemknout'}</button></div>
        <p id="heslo-stav" role="status">{stav === 'chyba' && 'Heslo nesouhlasí. Zkuste ho napsat znovu.'}</p>
      </form></main>
  );
}
