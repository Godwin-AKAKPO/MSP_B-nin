/** Logo de l'événement (public/brand/logo.png) ou, à défaut, monogramme sobre « MPB 3 ». */
import { useEffect, useState } from 'react';
import { prechargerImage } from '../lib/polices';

let logoDisponible: boolean | null = null;
const verification = prechargerImage('brand/logo.png').then((ok) => (logoDisponible = ok));

export function useLogo() {
  const [ok, setOk] = useState<boolean | null>(logoDisponible);
  useEffect(() => {
    if (ok === null) verification.then(setOk);
  }, [ok]);
  return ok;
}

export function Monogramme({ taille = 44, sombre = false }: { taille?: number; sombre?: boolean }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: taille, height: taille, boxShadow: `inset 0 0 0 ${sombre ? Math.max(1, taille / 60) : 1}px ${sombre ? 'rgba(224,161,0,.85)' : 'var(--color-or)'}` }}
      aria-label="Miss Politique Bénin 3"
      role="img"
    >
      <span className="font-serif font-bold leading-none" style={{ fontSize: taille * 0.26, color: sombre ? '#fff1c7' : 'var(--color-bordeaux)' }}>
        MPB<span className="texte-or-plat ml-[0.08em]">3</span>
      </span>
    </span>
  );
}

export function Marque({ taille = 44, sombre = false }: { taille?: number; sombre?: boolean }) {
  const logo = useLogo();
  if (logo) return <img src="brand/logo.png" alt="Miss Politique Bénin" style={{ height: taille }} className="w-auto object-contain" />;
  return <Monogramme taille={taille} sombre={sombre} />;
}
