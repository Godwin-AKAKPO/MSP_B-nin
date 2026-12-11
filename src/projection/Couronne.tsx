/**
 * Couronne dorée en SVG, dessinée trait par trait (stroke-dashoffset) puis remplie d'or,
 * avant de descendre sur la gagnante.
 */
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { gsap } from '../lib/flip';

export interface CouronneRef {
  /** Timeline de dessin + descente ; `sobre` = apparition simple. */
  jouer: (sobre: boolean) => gsap.core.Timeline;
}

export const Couronne = forwardRef<CouronneRef, { largeur?: number }>(function Couronne({ largeur = 260 }, ref) {
  const svg = useRef<SVGSVGElement>(null);

  useImperativeHandle(ref, () => ({
    jouer(sobre) {
      const racine = svg.current!;
      const traits = Array.from(racine.querySelectorAll<SVGGeometryElement>('.trait'));
      const remplissage = racine.querySelector('.remplissage');
      const joyaux = racine.querySelectorAll('.joyau');
      const tl = gsap.timeline();
      if (sobre) {
        gsap.set(traits, { strokeDashoffset: 0 });
        tl.fromTo(racine, { opacity: 0 }, { opacity: 1, duration: 0.4 }).set([remplissage, joyaux], { opacity: 1 });
        return tl;
      }
      traits.forEach((t) => {
        const l = t.getTotalLength();
        gsap.set(t, { strokeDasharray: l, strokeDashoffset: l });
      });
      gsap.set(racine, { opacity: 1, y: -170, scale: 1.25 });
      gsap.set([remplissage, ...joyaux], { opacity: 0 });
      tl.to(traits, { strokeDashoffset: 0, duration: 0.55, stagger: 0.16, ease: 'power2.inOut' })
        .to(remplissage, { opacity: 1, duration: 0.5 }, '-=0.1')
        .to(joyaux, { opacity: 1, scale: 1, transformOrigin: '50% 50%', duration: 0.3, stagger: 0.06, ease: 'back.out(3)' }, '<')
        .to(racine, { y: 0, scale: 1, duration: 1.1, ease: 'impact' }, '+=0.15');
      return tl;
    },
  }));

  return (
    <svg ref={svg} width={largeur} height={largeur * 0.62} viewBox="0 0 260 160" aria-hidden style={{ opacity: 0, overflow: 'visible' }}>
      <defs>
        <linearGradient id="or-couronne" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1c7" />
          <stop offset="0.35" stopColor="#f6cf5a" />
          <stop offset="0.7" stopColor="#e0a100" />
          <stop offset="1" stopColor="#9c6a00" />
        </linearGradient>
      </defs>
      <g className="remplissage">
        <path d="M30 128 L18 46 L72 92 L130 22 L188 92 L242 46 L230 128 Z" fill="url(#or-couronne)" opacity="0.92" />
        <rect x="28" y="124" width="204" height="22" rx="4" fill="url(#or-couronne)" />
      </g>
      <g fill="none" stroke="#fff1c7" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
        <path className="trait" d="M28 135 H232" />
        <path className="trait" d="M30 128 L18 46 L72 92 L130 22 L188 92 L242 46 L230 128" />
        <path className="trait" d="M28 124 H232 V146 H28 Z" />
        <path className="trait" d="M52 112 Q130 86 208 112" />
      </g>
      {[
        [18, 42, 7],
        [130, 17, 9],
        [242, 42, 7],
        [72, 135, 5],
        [130, 135, 6],
        [188, 135, 5],
      ].map(([cx, cy, r], i) => (
        <circle key={i} className="joyau" cx={cx} cy={cy} r={r} fill={i % 3 === 1 ? '#8c0223' : '#fff1c7'} stroke="#e0a100" strokeWidth="2" />
      ))}
    </svg>
  );
});

/** Reflet doré qui traverse un texte : barre lumineuse (transform seul) en mélange « overlay ». */
export function Reflet() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span
        className="reflet-barre absolute inset-y-0 left-0 w-[28%]"
        style={{
          opacity: 0,
          background: 'linear-gradient(90deg, transparent, rgba(255,250,230,.9) 50%, transparent)',
          mixBlendMode: 'overlay',
        }}
      />
    </span>
  );
}

export function jouerReflet(conteneur: Element | null, delai = 0, duree = 1.1) {
  if (!conteneur) return gsap.timeline();
  // La barre n'est visible que pendant son passage (opacité 0 au repos).
  const barres = conteneur.querySelectorAll('.reflet-barre');
  return gsap
    .timeline({ delay: delai })
    .fromTo(barres, { xPercent: -120, skewX: -18 }, { xPercent: 380, duration: duree, ease: 'power2.inOut' }, 0)
    .fromTo(barres, { opacity: 0 }, { opacity: 1, duration: duree * 0.3, ease: 'sine.out' }, 0)
    .to(barres, { opacity: 0, duration: duree * 0.35, ease: 'sine.in' }, duree * 0.65);
}

/** Étoile scintillante à 4 branches (comme sur l'affiche). */
export function Etincelle({ taille = 22, className = '', style }: { taille?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden className={className} style={style}>
      <path d="M12 0 C12.8 8 16 11.2 24 12 C16 12.8 12.8 16 12 24 C11.2 16 8 12.8 0 12 C8 11.2 11.2 8 12 0 Z" fill="#fff1c7" />
      <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
    </svg>
  );
}

/**
 * Après un SplitText, le dégradé « texte-or » (background-clip: text) d'un parent ne suit pas
 * les lettres animées : on reporte le dégradé sur chaque lettre. Renvoie la fonction de restauration.
 */
export function dorerCaracteres(chars: Element[]) {
  const parents = new Set<Element>();
  for (const c of chars) {
    const p = c.parentElement?.closest('.texte-or');
    if (p) {
      parents.add(p);
      c.classList.add('texte-or');
    }
  }
  parents.forEach((p) => p.classList.remove('texte-or'));
  return () => parents.forEach((p) => p.classList.add('texte-or'));
}
