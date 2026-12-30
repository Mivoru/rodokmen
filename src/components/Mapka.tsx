import { useEffect, useRef } from 'react';
import { O, barva } from '../lib/data';
import { xg, KARTA, VYSKA, type Uzel } from '../lib/layout';
import type { T } from '../lib/panzoom';

type Box = { x0: number; y0: number; x1: number; y1: number };
/** Malý přehled celého stromu. Kliknutím nebo tažením se přesune výřez. */
export default function Mapka({ uzly, box, t, okno, svetle, presun }: { uzly: Uzel[]; box: Box; t: T; okno: { w: number; h: number }; svetle: (id: string) => boolean; presun: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null); const maxW = okno.w < 700 ? 84 : 150, maxH = Math.max(120, Math.min(okno.w < 700 ? 210 : 440, okno.h - 260));
  const k = Math.min(maxW / (box.x1 - box.x0), maxH / (box.y1 - box.y0)); const w = Math.max(56, (box.x1 - box.x0) * k), h = (box.y1 - box.y0) * k; const kx = w / (box.x1 - box.x0);
  useEffect(() => {
    const c = ref.current!, d = devicePixelRatio || 1; c.width = w * d; c.height = h * d; const g = c.getContext('2d')!; g.scale(d, d);
    for (const u of uzly) { const o = O.get(u.id)!; g.globalAlpha = svetle(u.id) ? (u.predek ? 1 : 0.55) : 0.12; g.fillStyle = barva(o); g.fillRect((xg(u.g) - box.x0) * kx, (u.y - VYSKA / 2 - box.y0) * k, KARTA * kx, Math.max(1, VYSKA * k)); }
  }, [uzly, w, h, svetle]);
  const jed = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); presun(box.x0 + (e.clientX - r.left) / kx, box.y0 + (e.clientY - r.top) / k); };
  const omez = (v: number, m: number) => Math.max(0, Math.min(m, v));
  const x0 = omez((-t.x / t.k - box.x0) * kx, w), x1 = omez(((okno.w - t.x) / t.k - box.x0) * kx, w), y0 = omez((-t.y / t.k - box.y0) * k, h), y1 = omez(((okno.h - t.y) / t.k - box.y0) * k, h);
  return (
    <div className="mapka" data-ui aria-hidden="true" style={{ width: w, height: h }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); jed(e); }} onPointerMove={e => { if (e.buttons) jed(e); }}>
      <canvas ref={ref} style={{ width: w, height: h }} /><i style={{ left: x0, top: y0, width: Math.max(4, x1 - x0), height: Math.max(4, y1 - y0) }} />
    </div>
  );
}
