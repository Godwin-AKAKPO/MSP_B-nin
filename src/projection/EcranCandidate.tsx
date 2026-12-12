/**
 * Révélation d'une candidate (scène 1920×1080).
 *  - Suspense (touche S maintenue) : le projecteur balaie, la silhouette du nom reste floue,
 *    le score défile au hasard ; roulement de tambour en boucle.
 *  - Révélation : impact lumineux, nom lettre par lettre, score qui s'arrête NET sur sa valeur exacte
 *    (affichée dès la première image), rang en très grand en Bodoni avec feuille d'or animée.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Odometre } from '../components/Odometre';
import { fmt2 } from '../lib/format';
import { gsap, SplitText } from '../lib/flip';
import { son } from '../lib/son';
import type { ResultatCandidate } from '../lib/types';
import { ambiance } from './Ambiance';
import { Couronne, jouerReflet, Reflet, type CouronneRef } from './Couronne';
import { EnTeteScene, TableauRevelees } from './elements';

/** Taille du nom selon sa longueur : les noms longs tiennent sur 3 lignes au plus. */
export function tailleNom(nom: string, base = 100) {
  const n = nom.length;
  if (n <= 13) return base;
  if (n <= 26) return base * 0.8;
  if (n <= 40) return base * 0.66;
  if (n <= 60) return base * 0.54;
  return base * 0.46;
}

interface Props {
  r: ResultatCandidate;
  suspense: boolean;
  couronne: boolean;
  podium: boolean;
  revelees: ResultatCandidate[];
  progression: string;
  sobre: boolean;
}

const SILHOUETTE = 'Xxxxxxx Xxxxxxxxx';

export function EcranCandidate({ r, suspense, couronne, podium, revelees, progression, sobre }: Props) {
  const racine = useRef<HTMLDivElement>(null);
  const nomRef = useRef<HTMLDivElement>(null);
  const rangRef = useRef<HTMLDivElement>(null);
  const couronneRef = useRef<CouronneRef>(null);
  const [scoreHasard, setScoreHasard] = useState(100);
  const revele = !suspense;

  // Suspense : score aléatoire, projecteur qui balaie, roulement de tambour.
  useEffect(() => {
    if (!suspense) return;
    son.jouer('roulement', 0.9);
    const id = window.setInterval(() => setScoreHasard(80 + Math.random() * 110), 95);
    const ctx = gsap.context(() => {
      gsap.fromTo('.projecteur', { rotate: -26 }, { rotate: 26, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.fromTo('.silhouette', { opacity: 0.35 }, { opacity: 0.75, duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }, racine);
    return () => {
      window.clearInterval(id);
      ctx.revert();
      son.arreter('roulement', 120);
    };
  }, [suspense]);

  // Révélation.
  useLayoutEffect(() => {
    if (!revele) return;
    const el = racine.current!;
    const q = gsap.utils.selector(el);
    son.jouer('impact', 0.9);
    son.jouer('souffle', 0.5);
    if (couronne) son.jouer('applaudissements', 0.8);
    const ctx = gsap.context(() => {
      if (sobre) {
        gsap.from([nomRef.current, rangRef.current, q('.details')], { opacity: 0, duration: 0.3, stagger: 0.05 });
        if (couronne) couronneRef.current?.jouer(true);
        return;
      }
      const split = new SplitText(nomRef.current!, { type: 'words,chars', charsClass: 'inline-block' });
      const pas = Math.min(0.035, 0.75 / Math.max(1, split.chars.length));
      const tl = gsap.timeline();
      tl.fromTo(q('.impact'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.15, duration: 0.14, ease: 'power2.out' }, 0)
        .to(q('.impact'), { opacity: 0, scale: 1.6, duration: 0.7, ease: 'power2.out' }, 0.14)
        .fromTo(rangRef.current, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'impact' }, 0.02)
        .add(jouerReflet(rangRef.current, 0, 1.0), 0.45)
        .fromTo(split.chars, { opacity: 0, yPercent: 55, rotateX: -60 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: 0.5, ease: 'gala', stagger: pas }, 0.05)
        .fromTo(q('.details'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'gala', stagger: 0.06 }, 0.3)
        .fromTo(q('.projecteur'), { opacity: 0 }, { opacity: 0.6, rotate: 0, duration: 0.8 }, 0);
      ambiance.eclat(760, 470, couronne ? 320 : podium ? 160 : 90, couronne ? 1.4 : 1);
      if (couronne) {
        tl.add(couronneRef.current!.jouer(false), 0.4).add(() => ambiance.eclat(760, 300, 220, 1.2), 1.6);
        ambiance.reglerPluie(70);
      }
      return () => split.revert();
    }, el);
    return () => ctx.revert();
  }, [revele, sobre, couronne, podium]);

  // La pluie d'or continue tant que l'écran de la gagnante est affiché.
  useEffect(() => () => void (couronne && ambiance.reglerPluie(0)), [couronne]);

  const taille = tailleNom(r.nom);

  return (
    <div ref={racine} className="absolute inset-0">
      <EnTeteScene droite={progression} />

      {/* Projecteur */}
      <div
        className="projecteur pointer-events-none absolute left-[760px] top-[-80px] h-[1200px] w-[900px] -ml-[450px]"
        style={{
          transformOrigin: '50% 0%',
          opacity: suspense ? 0.85 : 0.6,
          background: 'radial-gradient(ellipse 22% 70% at 50% 0%, rgba(255,240,200,.55), rgba(255,214,102,.16) 55%, transparent 75%)',
          mixBlendMode: 'screen',
        }}
      />
      <div
        className="impact pointer-events-none absolute left-[760px] top-[470px] h-[1400px] w-[1400px] -ml-[700px] -mt-[700px] rounded-full opacity-0"
        style={{ background: 'radial-gradient(circle, rgba(255,250,235,.95), rgba(255,214,102,.45) 25%, transparent 60%)' }}
      />

      {/* Bloc principal */}
      <div className="absolute left-[110px] top-[230px] flex h-[640px] w-[1230px] items-center gap-[48px]">
        {/* Rang */}
        <div className="flex w-[370px] shrink-0 flex-col items-center">
          <div ref={rangRef} className="relative font-serif font-black leading-[0.82]" style={{ fontSize: r.rang! >= 10 ? 290 : 370 }}>
            {revele ? (
              <>
                <span className="texte-or tabulaire">{r.rang}</span>
                <Reflet />
              </>
            ) : (
              <span className="text-or/30 blur-[14px]">{r.rang}</span>
            )}
          </div>
          {r.distinction ? (
            <div className={`details mt-6 text-center text-[30px] font-semibold uppercase tracking-[0.26em] text-or`}>{revele ? r.distinction : '…'}</div>
          ) : (
            <div className="details mt-5 text-center font-serif text-[44px] italic text-or-doux">
              {revele ? (
                <>
                  {r.rang}
                  <sup className="text-[0.55em]">e</sup> place
                </>
              ) : (
                '…'
              )}
            </div>
          )}
          {revele && r.exAequo && <div className="details mt-2 text-[20px] uppercase tracking-[0.3em] text-or-doux/70">ex-aequo</div>}
        </div>

        <div className="h-[560px] w-px shrink-0 bg-gradient-to-b from-transparent via-or/70 to-transparent" />

        {/* Nom + score */}
        <div className="min-w-0 flex-1">
          <div className="details text-[24px] font-semibold uppercase tracking-[0.34em] text-or-doux/80">N° de passage {revele ? String(r.passage).padStart(2, '0') : '··'}</div>
          {couronne && revele && (
            <div className="-mb-4 mt-2 flex justify-start">
              <Couronne ref={couronneRef} largeur={200} />
            </div>
          )}
          <div
            ref={nomRef}
            className={`mt-4 font-serif font-bold leading-[1.02] text-white [overflow-wrap:anywhere] ${revele ? '' : 'silhouette blur-[16px]'}`}
            style={{ fontSize: revele ? taille : 96, perspective: 600, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: revele ? 'hidden' : 'visible' }}
          >
            {revele ? r.nom : SILHOUETTE}
          </div>
          <div className="mt-10 flex items-baseline gap-4">
            {/* Valeur exacte dès l'apparition ; en suspense, valeur au hasard. */}
            <Odometre valeur={revele ? r.moyenne : scoreHasard} duree={revele ? 140 : 90} decalage={revele ? 18 : 0} className="font-serif text-[150px] font-bold text-white" />
            <span className="text-[40px] text-or-doux/70">/200</span>
          </div>
          {revele && (
            <div className="details mt-4 flex gap-10 text-[24px] tabulaire text-or-doux/80">
              <span>Total {fmt2(r.total)} /1000</span>
              <span>
                {r.juresActifs}/5 jurés
              </span>
            </div>
          )}
        </div>
      </div>

      <TableauRevelees revelees={revelees} actuelle={revele ? r.passage : null} />
    </div>
  );
}
