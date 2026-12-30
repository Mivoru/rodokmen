import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/alegreya/400.css'; import '@fontsource/alegreya/400-italic.css'; import '@fontsource/alegreya/700.css';
import '@fontsource/alegreya-sans/400.css'; import '@fontsource/alegreya-sans/500.css'; import '@fontsource/alegreya-sans/700.css';
import '@fontsource/grenze-gotisch/500.css';
import './styl.css';
import { O } from './lib/data';
import { useCesta } from './lib/cesty';
import Strom from './components/Strom';
import Profil from './components/Profil';
import { CasovaOsa, Domu, Generace, Hledat, Nenalezeno, OProjektu, Pribehy, VelkyStrom } from './components/Stranky';

const MENU = [['strom', 'Strom'], ['velky-strom', 'Velký strom'], ['generace', 'Generace'], ['cas', 'Časová osa'], ['pribehy', 'Kronika'], ['hledat', 'Lidé'], ['o-rodokmenu', 'O rodokmenu']];
function App() {
  const { cast, q } = useCesta(); const [menu, setMenu] = useState(false); const [a, b] = cast;
  useEffect(() => {
    setMenu(false); if (!((a === 'pribehy' || a === 'generace') && b)) scrollTo(0, 0);
    const n = a === 'osoba' ? O.get(b)?.jmeno : MENU.find(m => m[0] === a)?.[1]; document.title = n ? `${n} | Rodokmen` : 'Rodokmen: Macelovi, Přibylovi, Špachmanovi, Kšírovi';
  }, [a, b]);
  const plne = a === 'strom' || a === 'velky-strom';
  const s = !a ? <Domu /> : a === 'strom' ? <Strom q={q} /> : a === 'velky-strom' ? <VelkyStrom /> : a === 'osoba' && O.has(b) ? <Profil key={b} id={b} /> : a === 'generace' ? <Generace vybrana={+b || undefined} /> : a === 'cas' ? <CasovaOsa /> : a === 'pribehy' ? <Pribehy id={b} /> : a === 'hledat' ? <Hledat q={q} /> : a === 'o-rodokmenu' ? <OProjektu /> : <Nenalezeno />;
  return (
    <div className={plne ? 'app plne' : 'app'}>
      <header className="hlava"><a className="logo" href="#/">Rodokmen</a><button className="menu-tl" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>Menu</button><nav id="menu" className={menu ? 'otevreno' : ''}>{MENU.map(([k, t]) => <a key={k} href={`#/${k}`} aria-current={a === k ? 'page' : undefined} onClick={() => setMenu(false)}>{t}</a>)}</nav></header>
      {s}
      {!plne && <footer><p>Rodinný rodokmen sestavený z matrik. Žijící osoby nezveřejňujeme.</p><a href="#/o-rodokmenu">Jak číst jistotu údajů</a></footer>}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
