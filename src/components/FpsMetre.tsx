/** Compteur d'images par seconde, affiché uniquement en mode développement. */
import { useEffect, useRef, useState } from 'react';

export function FpsMetre({ sombre = false }: { sombre?: boolean }) {
  const [fps, setFps] = useState(0);
  const images = useRef(0);
  useEffect(() => {
    let raf = 0;
    let debut = performance.now();
    const boucle = (t: number) => {
      images.current++;
      if (t - debut >= 500) {
        setFps(Math.round((images.current * 1000) / (t - debut)));
        images.current = 0;
        debut = t;
      }
      raf = requestAnimationFrame(boucle);
    };
    raf = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (!import.meta.env.DEV) return null;
  return (
    <div
      className={`pas-impression pointer-events-none fixed bottom-2 left-2 z-[100] rounded px-2 py-0.5 font-mono text-[11px] tabulaire ${sombre ? 'bg-black/60 text-or-doux' : 'bg-encre/80 text-white'}`}
      style={{ color: fps && fps < 50 ? '#ff8a8a' : undefined }}
    >
      {fps} i/s
    </div>
  );
}
