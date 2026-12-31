import { Fragment, StrictMode, Suspense, lazy, useEffect, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/alegreya/400.css'; import '@fontsource/alegreya/400-italic.css'; import '@fontsource/alegreya/700.css';
import '@fontsource/alegreya-sans/400.css'; import '@fontsource/alegreya-sans/500.css'; import '@fontsource/alegreya-sans/700.css';
import '@fontsource/grenze-gotisch/500.css';
import './styl.css';
import { O, dnesniRodina, sledujData, verzeDat, zamkniRodinu } from './lib/data';
import { useCesta } from './lib/cesty';
import Strom from './components/Strom';
import Rodina from './components/Rodina';
import Profil from './components/Profil';
import { CasovaOsa, Domu, Generace, Hledat, Nenalezeno, OProjektu, Pribehy } from './components/Stranky';

// statistiky i s mapou se stahují až při prvním otevření záložky
const Statistiky = lazy(() => import('./components/Statistiky'));

const MENU = [['strom', 'Strom'], ['generace', 'Generace'], ['cas', 'Časová osa'], ['statistiky', 'Statistiky'], ['pribehy', 'Kronika'], ['hledat', 'Lidé'], ['rodina', 'Dnešní rodina'], ['o-rodokmenu', 'O rodokmenu']];
function App() {
  const { cast, q } = useCesta(); const verze = useSyncExternalStore(sledujData, verzeDat); const [menu, setMenu] = useState(false); const [a, b] = cast;
  useEffect(() => {
    setMenu(false); if (!((a === 'pribehy' || a === 'generace') && b)) scrollTo(0, 0);
    const n = a === 'osoba' ? O.get(b)?.jmeno : MENU.find(m => m[0] === a)?.[1]; document.title = n ? `${n} | Rodokmen` : 'Rodokmen: Macelovi, Přibylovi, Špachmanovi, Kšírovi';
  }, [a, b, verze]);
  const plne = a === 'strom' || a === 'velky-strom';
  const s = !a ? <Domu /> : plne ? <Strom q={q} /> : a === 'osoba' && O.has(b) ? <Profil key={b} id={b} /> : a === 'generace' ? <Generace vybrana={+b || undefined} /> : a === 'cas' ? <CasovaOsa /> : a === 'statistiky' ? <Suspense fallback={<main className="stranka"><p role="status">Načítám statistiky…</p></main>}><Statistiky /></Suspense> : a === 'pribehy' ? <Pribehy id={b} /> : a === 'hledat' ? <Hledat q={q} /> : a === 'rodina' ? <Rodina /> : a === 'o-rodokmenu' ? <OProjektu /> : <Nenalezeno />;
  return (
    <div className={plne ? 'app plne' : 'app'}>
      <header className="hlava"><a className="logo" href="#/">Rodokmen</a><button className="menu-tl" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>Menu</button><nav id="menu" className={menu ? 'otevreno' : ''}>{MENU.map(([k, t]) => <a key={k} href={`#/${k}`} aria-current={a === k ? 'page' : undefined} onClick={() => setMenu(false)}>{t}</a>)}</nav></header>
      <Fragment key={verze}>{s}</Fragment>
      {!plne && <footer><p>Rodinný rodokmen sestavený z matrik. {dnesniRodina() ? <>Dnešní rodina je odemčená. <button className="text" onClick={zamkniRodinu}>Zamknout</button></> : 'Žijící osoby jsou jen v části na heslo.'}</p><a href="#/o-rodokmenu">Jak číst jistotu údajů</a></footer>}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
