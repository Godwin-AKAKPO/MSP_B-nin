/**
 * Générique d'ouverture (~8 s, touche Entrée) :
 * écran noir → un faisceau balaie l'écran comme sur l'affiche → les étoiles s'allument une à une →
 * le logo apparaît dans un halo → « Miss Politique Bénin 3 » arrive lettre par lettre (SplitText)
 * → un reflet doré traverse le titre → « Grande finale ».
 * `etat` : 'veille' (avant Entrée), 'joue' (animation), 'fini' (état final immédiat, ex. retour arrière).
 */
import { useLayoutEffect, useRef } from 'react';
import { Marque } from '../components/Marque';
import { gsap, SplitText } from '../lib/flip';
import { son } from '../lib/son';
import { dorerCaracteres, Etincelle, jouerReflet, Reflet } from './Couronne';

/** Positions fixes des étoiles (en px scène), disposées comme sur l'affiche. */
const ETOILES: [number, number, number][] = [
  [255, 168, 26], [1640, 210, 22], [1820, 470, 18], [310, 560, 20], [470, 860, 16], [1700, 880, 24],
  [820, 120, 14], [1180, 980, 14], [140, 760, 12], [1500, 120, 12], [1300, 300, 10], [620, 330, 10],
  [1060, 160, 12], [1860, 700, 12], [90, 330, 14], [960, 930, 10],
];

export function Generique({ etat, sobre, onFin }: { etat: 'veille' | 'joue' | 'fini'; sobre: boolean; onFin?: () => void }) {
  const racine = useRef<HTMLDivElement>(null);
  const titre = useRef<HTMLDivElement>(null);
  const fin = useRef(onFin);
  fin.current = onFin;

  useLayoutEffect(() => {
    const el = racine.current!;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      const lignes = q('.ligne-titre');
      if (etat === 'veille') {
        gsap.set(q('.noir'), { opacity: 1 });
        gsap.set([q('.faisceau-g'), q('.etoile'), q('.halo'), q('.logo'), q('.sous-titre'), titre.current], { opacity: 0 });
        return;
      }
      if (etat === 'fini' || sobre) {
        gsap.set(q('.noir'), { opacity: 0 });
        gsap.set([q('.etoile'), q('.halo'), q('.logo'), q('.sous-titre'), titre.current], { opacity: 1 });
        gsap.set(q('.faisceau-g'), { opacity: 0.85, rotate: 8, xPercent: 0 });
        if (etat === 'joue' && sobre) {
          gsap.from(el, { opacity: 0, duration: 0.8, onComplete: () => fin.current?.() });
        }
        return;
      }

      // --- Séquence complète ---
      const split = new SplitText(lignes, { type: 'chars', charsClass: 'inline-block' });
      const restaurer = dorerCaracteres(split.chars);
      const tl = gsap.timeline({ onComplete: () => fin.current?.() });
      gsap.set([q('.etoile'), q('.halo'), q('.logo'), q('.sous-titre')], { opacity: 0 });
      gsap.set(titre.current, { opacity: 1 });
      gsap.set(split.chars, { opacity: 0 });
      gsap.set(q('.faisceau-g'), { opacity: 0, rotate: -38, xPercent: -30 });

      tl.add(() => son.jouer('souffle', 0.7), 0.5)
        // 0,5 → 2,8 s : le faisceau balaie l'écran pendant que le noir se lève.
        .to(q('.noir'), { opacity: 0, duration: 2.2, ease: 'power1.inOut' }, 0.5)
        .to(q('.faisceau-g'), { opacity: 1, duration: 1.1, ease: 'power2.out' }, 0.6)
        .to(q('.faisceau-g'), { rotate: 8, xPercent: 0, duration: 2.6, ease: 'glisse' }, 0.6)
        // 1,6 → 3,8 s : les étoiles s'allument une à une.
        .fromTo(q('.etoile'), { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(3)', stagger: { each: 0.13, from: 'random' } }, 1.6)
        // 3,2 → 4,6 s : le logo dans son halo.
        .fromTo(q('.halo'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'gala' }, 3.2)
        .fromTo(q('.logo'), { opacity: 0, scale: 0.86, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 1.0, ease: 'gala' }, 3.4)
        // 4,4 → 6,3 s : le titre lettre par lettre.
        .fromTo(
          split.chars,
          { opacity: 0, yPercent: 70, rotateX: -70, transformOrigin: '50% 100%' },
          { opacity: 1, yPercent: 0, rotateX: 0, duration: 0.75, ease: 'gala', stagger: 0.055 },
          4.4,
        )
        .add(() => son.jouer('impact', 0.5), 6.1)
        // 6,3 → 7,5 s : reflet doré.
        .add(jouerReflet(titre.current, 0, 1.2), 6.3)
        .fromTo(q('.sous-titre'), { opacity: 0, letterSpacing: '0.2em' }, { opacity: 1, letterSpacing: '0.62em', duration: 1.3, ease: 'gala' }, 6.7);
      return () => {
        split.revert();
        restaurer();
      };
    }, el);
    return () => ctx.revert();
  }, [etat, sobre]);

  return (
    <div ref={racine} className="absolute inset-0">
      {/* Grand faisceau de l'affiche : lumière chaude venant du haut */}
      <div
        className="faisceau-g pointer-events-none absolute left-1/2 top-[-760px] h-[2200px] w-[2400px] -ml-[1200px]"
        style={{
          transformOrigin: '50% 0%',
          background:
            'radial-gradient(ellipse 22% 36% at 50% 36%, rgba(255,226,140,.95), rgba(246,160,40,.55) 35%, rgba(200,40,30,.18) 62%, transparent 76%)',
          mixBlendMode: 'screen',
        }}
      />
      {ETOILES.map(([x, y, t], i) => (
        <span key={i} className="etoile absolute" style={{ left: x - t / 2, top: y - t / 2 }}>
          <Etincelle taille={t} style={{ animation: `scintille ${2.4 + (i % 5) * 0.5}s ease-in-out ${i * 0.3}s infinite` }} />
        </span>
      ))}

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="relative mb-6 flex h-[150px] items-center justify-center">
          <div className="halo absolute h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,214,102,.45),rgba(224,161,0,.12)_45%,transparent_70%)]" />
          <div className="logo relative rounded-full">
            <Marque taille={128} sombre />
          </div>
        </div>
        <div ref={titre} className="relative text-center font-serif font-black leading-[0.86]" style={{ perspective: 800 }}>
          <div className="ligne-titre texte-or text-[230px] tracking-[-0.02em]">Miss</div>
          <div className="ligne-titre text-[150px] tracking-[-0.02em] text-white">Politique</div>
          <div className="ligne-titre text-[168px] tracking-[-0.02em]">
            <span className="texte-or">Bénin</span> <span className="text-white">3</span>
          </div>
          <Reflet />
        </div>
        <div className="sous-titre mt-10 text-[26px] font-semibold uppercase text-or-doux" style={{ letterSpacing: '0.62em' }}>
          Grande finale
        </div>
      </div>
      <div className="noir pointer-events-none absolute inset-0 bg-black" />
    </div>
  );
}
