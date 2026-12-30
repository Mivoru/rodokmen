import { useEffect, useState } from 'react';
const cti = () => { const [c, q] = location.hash.replace(/^#\/?/, '').split('?'); return { cast: c.split('/').map(decodeURIComponent), q: new URLSearchParams(q ?? '') }; };
export function useCesta() {
  const [c, set] = useState(cti);
  useEffect(() => { const f = () => { set(cti()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return c;
}
export const jdi = (h: string) => { location.hash = h; };
export const profil = (id: string) => `#/osoba/${id}`;
export const veStromu = (id: string) => `#/strom?osoba=${id}`;
