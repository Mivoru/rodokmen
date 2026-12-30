import { useCallback, useEffect, useRef, useState } from 'react';
export type T = { x: number; y: number; k: number };
type Box = { x0: number; y0: number; x1: number; y1: number };

/** Posun a zvětšení myší, kolečkem, dotykem dvou prstů i z klávesnice. */
export function usePanZoom(min = 0.05, max = 3) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState<T>({ x: 0, y: 0, k: 1 });
  const cur = useRef(t); cur.current = t;
  const anim = useRef(0);
  const tah = useRef(false);
  const om = (k: number) => Math.min(max, Math.max(min, k));
  const jed = useCallback((cil: T, plynule = true) => {
    cancelAnimationFrame(anim.current);
    if (!plynule || matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(cil); return; }
    const od = cur.current, t0 = performance.now();
    const krok = (n: number) => {
      const p = Math.min(1, (n - t0) / 480), e = 1 - (1 - p) ** 3;
      setT({ x: od.x + (cil.x - od.x) * e, y: od.y + (cil.y - od.y) * e, k: od.k + (cil.k - od.k) * e });
      if (p < 1) anim.current = requestAnimationFrame(krok);
    };
    anim.current = requestAnimationFrame(krok);
  }, []);
  const zoom = useCallback((f: number, cx?: number, cy?: number, plynule = true) => {
    const r = ref.current!.getBoundingClientRect(); const c = cur.current; const k = om(c.k * f);
    const px = cx ?? r.width / 2, py = cy ?? r.height / 2;
    jed({ k, x: px - ((px - c.x) * k) / c.k, y: py - ((py - c.y) * k) / c.k }, plynule);
  }, [jed]);
  const naStred = useCallback((x: number, y: number, k?: number, plynule = true, dx = 0.5, dy = 0.5) => {
    const r = ref.current!.getBoundingClientRect(); const z = om(k ?? cur.current.k);
    jed({ k: z, x: r.width * dx - x * z, y: r.height * dy - y * z }, plynule);
  }, [jed]);
  const vejdi = useCallback((b: Box, plynule = true, okraj = 30) => {
    const r = ref.current!.getBoundingClientRect();
    const k = om(Math.min((r.width - 2 * okraj) / (b.x1 - b.x0), (r.height - 2 * okraj) / (b.y1 - b.y0)));
    jed({ k, x: r.width / 2 - ((b.x0 + b.x1) / 2) * k, y: r.height / 2 - ((b.y0 + b.y1) / 2) * k }, plynule);
  }, [jed]);
  useEffect(() => {
    const el = ref.current!; const prsty = new Map<number, { x: number; y: number }>(); let zac = { x: 0, y: 0 };
    const mist = (e: PointerEvent | WheelEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => { if ((e.target as Element).closest('[data-ui]')) return; cancelAnimationFrame(anim.current); prsty.set(e.pointerId, mist(e)); if (prsty.size === 1) { zac = mist(e); tah.current = false; } };
    const move = (e: PointerEvent) => {
      const a = prsty.get(e.pointerId); if (!a) return; const b = mist(e); const c = cur.current;
      if (!tah.current && Math.hypot(b.x - zac.x, b.y - zac.y) > 5) { tah.current = true; try { el.setPointerCapture(e.pointerId); } catch { /* ukazatel už zmizel */ } }
      if (prsty.size === 1) { if (tah.current) { const n = { ...c, x: c.x + b.x - a.x, y: c.y + b.y - a.y }; cur.current = n; setT(n); } }
      else {
        tah.current = true; const o = [...prsty.entries()].find(([i]) => i !== e.pointerId)![1];
        const d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(b.x - o.x, b.y - o.y); const k = om((c.k * d1) / (d0 || 1));
        const m0 = { x: (a.x + o.x) / 2, y: (a.y + o.y) / 2 }, m1 = { x: (b.x + o.x) / 2, y: (b.y + o.y) / 2 };
        const n = { k, x: m1.x - ((m0.x - c.x) * k) / c.k, y: m1.y - ((m0.y - c.y) * k) / c.k }; cur.current = n; setT(n);
      }
      if (prsty.size > 1 || tah.current) prsty.set(e.pointerId, b);
    };
    const up = (e: PointerEvent) => { prsty.delete(e.pointerId); if (!prsty.size) setTimeout(() => { tah.current = false; }, 0); };
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('[data-ui]')) return; e.preventDefault(); cancelAnimationFrame(anim.current); const m = mist(e); const c = cur.current;
      const k = om(c.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : e.deltaMode ? 0.05 : 0.0014)));
      const n = { k, x: m.x - ((m.x - c.x) * k) / c.k, y: m.y - ((m.y - c.y) * k) / c.k }; cur.current = n; setT(n);
    };
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); };
  }, []);
  const klavesy = (e: React.KeyboardEvent) => {
    if ((e.target as Element).closest('[data-ui]')) return;
    const s = 90, c = cur.current; const m: Record<string, () => void> = {
      ArrowLeft: () => jed({ ...c, x: c.x + s }), ArrowRight: () => jed({ ...c, x: c.x - s }), ArrowUp: () => jed({ ...c, y: c.y + s }), ArrowDown: () => jed({ ...c, y: c.y - s }),
      '+': () => zoom(1.3), '=': () => zoom(1.3), '-': () => zoom(1 / 1.3),
    };
    if (m[e.key]) { e.preventDefault(); m[e.key](); }
  };
  return { ref, t, tah, zoom, naStred, vejdi, klavesy };
}
