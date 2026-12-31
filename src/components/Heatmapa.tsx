import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { HeatLayer } from 'leaflet.heat';
import 'leaflet/dist/leaflet.css';
import { O, cz, vetve } from '../lib/data';
import { profil } from '../lib/cesty';
import { SOURADNICE, klicPrijmeni, seznamPrijmeni, type Bod, type TypUdalosti } from '../lib/statistiky';
import { Ikona } from './ui';

const TYPY: [TypUdalosti | 'vse', string][] = [['narozeni', 'Narození'], ['umrti', 'Úmrtí'], ['svatba', 'Sňatky'], ['vse', 'Všechny události']];
const NAZEV: Record<TypUdalosti, string> = { narozeni: 'narození', svatba: 'sňatek', umrti: 'úmrtí' };

/** Seznam lidí a událostí v obci pro bublinu mapy. Skládá se jako DOM, texty se tak nevykládají jako HTML. */
function bublina(obec: string, ev: Bod[]) {
  const el = (t: string, text = '') => { const e = document.createElement(t); e.textContent = text; return e; };
  const box = el('div'); box.className = 'bublina';
  box.append(el('h3', obec), el('p', cz(ev.length, 'událost', 'události', 'událostí')));
  const ul = el('ul');
  for (const u of [...ev].sort((a, b) => (a.rok ?? 9999) - (b.rok ?? 9999))) {
    const li = el('li'); li.append(el('time', u.rok ? String(u.rok) : '?'), el('span', NAZEV[u.typ] + ' '));
    u.osoby.forEach((id, i) => { const a = el('a', O.get(id)!.jmeno) as HTMLAnchorElement; a.href = profil(id); if (i) li.append(' a '); li.append(a); });
    ul.append(li);
  }
  box.append(ul); return box;
}

export default function Heatmapa({ udalosti }: { udalosti: Bod[] }) {
  const [typ, setTyp] = useState<TypUdalosti | 'vse'>('vse'); const [rezim, setRezim] = useState<'heat' | 'body'>('heat');
  const box = useRef<HTMLDivElement>(null); const mapa = useRef<L.Map | null>(null);
  // vybrané větve (číslo) a příjmení (klíč) se sčítají
  const [vyb, setVyb] = useState<number[]>([]); const [jmena, setJmena] = useState<string[]>([]);
  const prijmeni = useMemo(() => seznamPrijmeni().filter(p => p.n >= 3).sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs')), []);
  const zvolene = useMemo(() => udalosti.filter(u => (typ === 'vse' || u.typ === typ) && ((!vyb.length && !jmena.length) || u.osoby.some(id => { const o = O.get(id)!; return vyb.includes(o.vetev!) || jmena.includes(klicPrijmeni(o.prijmeni)); }))), [udalosti, typ, vyb, jmena]);
  const obce = useMemo(() => [...Map.groupBy(zvolene.filter(u => u.obec), u => u.obec!)], [zvolene]);
  const naMape = obce.reduce((n, [, l]) => n + l.length, 0);

  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false }).setView([50.1, 14.9], 8);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 16, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    mapa.current = m;
    return () => { m.remove(); mapa.current = null; };
  }, []);

  // Výřez se srovná jen při změně sady obcí, ne při přepnutí režimu
  const klic = obce.map(o => o[0]).sort().join('|');
  useEffect(() => { if (obce.length) mapa.current!.fitBounds(L.latLngBounds(obce.map(([n]) => SOURADNICE[n])), { padding: [36, 36], maxZoom: 12, animate: false }); }, [klic]);

  useEffect(() => {
    const m = mapa.current!; const vrstva = L.layerGroup().addTo(m);
    if (rezim === 'heat') {
      if (!obce.length) return () => { vrstva.remove(); };
      const max = Math.sqrt(Math.max(...obce.map(([, l]) => l.length)));
      // odmocnina, aby jedna velká obec nepřebila ostatní
      const h = new HeatLayer(obce.map(([n, l]) => [...SOURADNICE[n], Math.sqrt(l.length) / max]), { radius: 30, blur: 22, max: 1, maxZoom: 8, minOpacity: 0.35, gradient: { 0.2: '#d9c48f', 0.5: '#c9822e', 0.8: '#9c3421', 1: '#5c1a10' } });
      vrstva.addLayer(h as unknown as L.Layer);
      return () => { vrstva.remove(); };
    }
    const kresli = () => {
      vrstva.clearLayers();
      // sloučí obce, které by se na obrazovce překrývaly
      const sk: { p: L.Point; obce: typeof obce; n: number }[] = [];
      for (const x of [...obce].sort((a, b) => b[1].length - a[1].length)) {
        const p = m.project(SOURADNICE[x[0]]); const s = sk.find(q => q.p.distanceTo(p) < 44);
        if (s) { s.obce.push(x); s.n += x[1].length; } else sk.push({ p, obce: [x], n: x[1].length });
      }
      for (const s of sk) {
        const d = Math.round(Math.min(52, 26 + Math.sqrt(s.n) * 1.2)); const jedna = s.obce.length === 1;
        const nazev = jedna ? s.obce[0][0] : cz(s.obce.length, 'obec', 'obce', 'obcí');
        const z = L.marker(SOURADNICE[s.obce[0][0]], { icon: L.divIcon({ className: 'shluk' + (jedna ? '' : ' vice'), html: String(s.n), iconSize: [d, d] }), title: `${nazev}: ${s.n}`, alt: `${nazev}: ${s.n}` }).addTo(vrstva);
        if (jedna) z.bindPopup(() => bublina(s.obce[0][0], s.obce[0][1]), { maxWidth: 320, minWidth: 240 });
        else z.on('click', () => m.fitBounds(L.latLngBounds(s.obce.map(([n]) => SOURADNICE[n])), { padding: [60, 60] }));
      }
    };
    kresli(); m.on('zoomend', kresli);
    return () => { m.off('zoomend', kresli); m.closePopup(); vrstva.remove(); };
  }, [obce, rezim]);

  return (
    <section className="st-mapa" aria-labelledby="st-mapa-n">
      <h2 id="st-mapa-n">Kde se to odehrávalo</h2>
      <div className="filtry">
        <div className="skupina" role="group" aria-label="Druh události">{TYPY.map(([k, t]) => <button key={k} className="cip bez" aria-pressed={typ === k} onClick={() => setTyp(k)}>{k !== 'vse' && <Ikona n={k} />}{t}</button>)}</div>
        <div className="skupina" role="group" aria-label="Zobrazení mapy"><button className="cip bez" aria-pressed={rezim === 'heat'} onClick={() => setRezim('heat')}>Heatmapa</button><button className="cip bez" aria-pressed={rezim === 'body'} onClick={() => setRezim('body')}><Ikona n="misto" />Obce</button></div>
      </div>
      <div className="filtry">
        <div className="skupina" role="group" aria-label="Větve na mapě">{vetve.map(v => <button key={v.cislo} className="cip" style={{ '--b': v.barva } as React.CSSProperties} aria-pressed={vyb.includes(v.cislo)} onClick={() => setVyb(x => (x.includes(v.cislo) ? x.filter(y => y !== v.cislo) : [...x, v.cislo]))}>{v.nazev}</button>)}</div>
        <div className="skupina" role="group" aria-label="Příjmení na mapě">
          <select aria-label="Přidat příjmení na mapu" value="" onChange={e => { if (e.target.value) setJmena(x => [...x, e.target.value]); }}><option value="">Přidat příjmení</option>{prijmeni.filter(p => !jmena.includes(p.k)).map(p => <option key={p.k} value={p.k}>{p.nazev} ({p.n})</option>)}</select>
          {jmena.map(k => <button key={k} className="cip bez" aria-pressed onClick={() => setJmena(x => x.filter(y => y !== k))}>{prijmeni.find(p => p.k === k)!.nazev} ×</button>)}
          {(vyb.length > 0 || jmena.length > 0) && <button onClick={() => { setVyb([]); setJmena([]); }}>Všechny větve</button>}
        </div>
      </div>
      <div ref={box} className="mapa-platno" />
      <p className="tiche st-n" role="status">Na mapě {naMape} z {cz(zvolene.length, 'události', 'událostí', 'událostí')}, bez určeného místa {zvolene.length - naMape}. Obcí: {obce.length}. {rezim === 'heat' ? 'Tmavší barva znamená víc událostí.' : 'Kliknutím na obec se ukážou lidé, kliknutím na shluk se mapa přiblíží.'}</p>
    </section>
  );
}
