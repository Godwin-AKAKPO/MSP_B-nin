/**
 * Finale (ordre « du dernier au premier »).
 *  - Duel : l'écran s'assombrit, battement de cœur ; les deux finalistes côte à côte,
 *    le projecteur passe de l'une à l'autre (plus vite si S est maintenue).
 *  - Couronnement : le projecteur s'arrête sur la gagnante, explosion de particules d'or,
 *    couronne dessinée trait par trait qui descend, poussière d'or, zoom lent,
 *    titre « Miss Politique Bénin 3 ». La 2e devient « 1ère Dauphine » avec son score.
 * Les deux phases partagent la même instance pour un enchaînement continu.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { fmt2 } from '../lib/format';
import { gsap, SplitText } from '../lib/flip';
import { son } from '../lib/son';
import type { ResultatCandidate } from '../lib/types';
import { ambiance } from './Ambiance';
import { Couronne, dorerCaracteres, jouerReflet, Reflet, type CouronneRef } from './Couronne';
import { tailleNom } from './EcranCandidate';
import { EnTeteScene } from './elements';

const CENTRES = [560, 1360]; // centres horizontaux des deux cartes en duel
const LARGEUR_CARTE = 660;
const ANGLE = 30; // orientation du projecteur vers chaque carte

interface Props {
  phase: 'duel' | 'couronnement';
  finalistes: [ResultatCandidate, ResultatCandidate]; // ordre d'affichage (par N° de passage)
  gagnante: number;
  suspense: boolean;
  sobre: boolean;
}

export function EcranFinale({ phase, finalistes, gagnante, suspense, sobre }: Props) {
  const racine = useRef<HTMLDivElement>(null);
  const couronneRef = useRef<CouronneRef>(null);
  const balayage = useRef<gsap.core.Tween | null>(null);
  const iG = finalistes.findIndex((f) => f.passage === gagnante);
  const iD = 1 - iG;

  // Duel : assombrissement, battement, projecteur en va-et-vient.
  useLayoutEffect(() => {
    if (phase !== 'duel') return;
    son.jouer('coeur', 0.9);
    const ctx = gsap.context(() => {
      if (sobre) return;
      gsap.fromTo('.voile', { opacity: 0 }, { opacity: 0.55, duration: 1.2 });
      gsap.fromTo('.carte', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, ease: 'gala', stagger: 0.25 });
      gsap.fromTo('.annonce', { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.6 });
      gsap.set('.projecteur', { rotate: ANGLE });
      balayage.current = gsap.to('.projecteur', { rotate: -ANGLE, duration: 1.25, ease: 'power2.inOut', yoyo: true, repeat: -1 });
    }, racine);
    return () => {
      ctx.revert();
      balayage.current = null;
    };
  }, [phase, sobre]);

  // S maintenue pendant le duel : tout s'accélère.
  useEffect(() => {
    balayage.current?.timeScale(suspense ? 2.2 : 1);
    if (phase === 'duel') {
      if (suspense) son.jouer('roulement', 0.7);
      else son.arreter('roulement');
    }
  }, [suspense, phase]);

  // Couronnement.
  useLayoutEffect(() => {
    if (phase !== 'couronnement') return;
    son.arreter('coeur', 400);
    son.arreter('roulement', 100);
    const el = racine.current!;
    const q = gsap.utils.selector(el);
    const cartes = q('.carte');
    const ctx = gsap.context(() => {
      const dxG = 960 - CENTRES[iG];
      const dxD = 300 - CENTRES[iD];
      if (sobre) {
        gsap.set(cartes[iG], { x: dxG, y: -20, scale: 1.08 });
        gsap.set(cartes[iD], { x: dxD, y: 300, scale: 0.55 });
        gsap.set([q('.titre-final'), q('.score-g'), q('.dauphine')], { opacity: 1 });
        gsap.set('.voile', { opacity: 0.2 });
        couronneRef.current?.jouer(true);
        son.jouer('applaudissements', 0.8);
        return;
      }
      const split = new SplitText(q('.titre-final-texte'), { type: 'chars', charsClass: 'inline-block' });
      const restaurer = dorerCaracteres(split.chars);
      gsap.set(q('.titre-final'), { opacity: 1 });
      gsap.set(split.chars, { opacity: 0 });
      gsap.set(cartes, { opacity: 1 });
      gsap.set('.voile', { opacity: 0.55 });
      gsap.set('.projecteur', { rotate: iG === 0 ? ANGLE : -ANGLE });
      const tl = gsap.timeline();
      tl.to(cartes[iD], { opacity: 0.4, duration: 0.35 }, 0)
        .add(() => {
          son.jouer('impact', 1);
          son.jouer('applaudissements', 0.9);
          ambiance.eclat(960, 470, 420, 1.7);
          ambiance.reglerPluie(90);
        }, 0.4)
        .fromTo(q('.impact'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.2, duration: 0.15 }, 0.4)
        .to(q('.impact'), { opacity: 0, scale: 1.8, duration: 0.9 }, 0.55)
        .to('.voile', { opacity: 0.15, duration: 1.2 }, 0.4)
        .to('.projecteur', { rotate: 0, duration: 0.9, ease: 'gala' }, 0.4)
        .to(cartes[iG], { x: dxG, y: -20, scale: 1.08, duration: 1.0, ease: 'gala' }, 0.4)
        .to(cartes[iD], { x: dxD, y: 300, scale: 0.55, opacity: 1, duration: 1.0, ease: 'gala' }, 0.45)
        .fromTo(q('.dauphine'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.0)
        .add(couronneRef.current!.jouer(false), 0.9)
        .add(() => ambiance.eclat(960, 300, 200, 1.1), 2.7)
        .to(split.chars, { opacity: 1, yPercent: 0, duration: 0.6, ease: 'gala', stagger: 0.045, startAt: { yPercent: 60 } }, 1.3)
        .add(jouerReflet(q('.titre-final')[0], 0, 1.3), 2.6)
        // Zoom lent sur la gagnante.
        .to(q('.zoom'), { scale: 1.06, duration: 16, ease: 'none' }, 1.4);
      return () => {
        split.revert();
        restaurer();
      };
    }, el);
    return () => ctx.revert();
  }, [phase, sobre, iG, iD]);

  useEffect(() => () => ambiance.reglerPluie(0), []);

  return (
    <div ref={racine} className="absolute inset-0">
      <div className="voile pointer-events-none absolute inset-0 bg-black" style={{ opacity: sobre ? 0.5 : 0 }} />
      {/* Battement de cœur : halo pulsé (transform + opacity) */}
      {phase === 'duel' && (
        <div
          className="battement pointer-events-none absolute left-1/2 top-[560px] h-[1100px] w-[1500px] -ml-[750px] -mt-[550px] rounded-full"
          style={{
            background: 'radial-gradient(ellipse, rgba(140,2,35,.85), rgba(140,2,35,.25) 45%, transparent 70%)',
            animation: sobre ? 'none' : `battement ${suspense ? 0.68 : 1.05}s ease-in-out infinite`,
          }}
        />
      )}
      <EnTeteScene />
      <div
        className="projecteur pointer-events-none absolute left-[960px] top-[-120px] h-[1300px] w-[1000px] -ml-[500px]"
        style={{
          transformOrigin: '50% 0%',
          background: 'radial-gradient(ellipse 20% 72% at 50% 0%, rgba(255,244,214,.6), rgba(255,214,102,.18) 55%, transparent 76%)',
          mixBlendMode: 'screen',
        }}
      />
      <div
        className="impact pointer-events-none absolute left-[960px] top-[470px] h-[1600px] w-[1600px] -ml-[800px] -mt-[800px] rounded-full opacity-0"
        style={{ background: 'radial-gradient(circle, rgba(255,250,235,1), rgba(255,214,102,.5) 25%, transparent 60%)' }}
      />

      {phase === 'duel' && (
        <div className="annonce absolute inset-x-0 top-[190px] text-center font-serif text-[58px] italic text-or-doux">Et la Miss Politique Bénin 3 est…</div>
      )}

      {/* Titre final, lettre par lettre */}
      <div className="titre-final absolute inset-x-0 top-[150px] text-center opacity-0">
        <div className="relative inline-block">
          <span className="titre-final-texte texte-or font-serif text-[92px] font-black leading-none tracking-[-0.01em]">Miss Politique Bénin 3</span>
          <Reflet />
        </div>
      </div>

      <div className="zoom absolute inset-0" style={{ transformOrigin: '50% 55%' }}>
        {finalistes.map((f, i) => {
          const estG = i === iG;
          return (
            <div
              key={f.passage}
              className="carte absolute top-[360px] flex flex-col items-center text-center"
              style={{ left: CENTRES[i] - LARGEUR_CARTE / 2, width: LARGEUR_CARTE }}
            >
              {estG && (
                <div className="mb-1 h-[130px]">
                  <Couronne ref={couronneRef} largeur={210} />
                </div>
              )}
              {!estG && <div className="mb-1 h-[130px]" />}
              <div className="text-[22px] font-semibold uppercase tracking-[0.34em] text-or-doux/80">N° {String(f.passage).padStart(2, '0')}</div>
              <div
                className="mt-3 font-serif font-bold leading-[1.04] text-white [overflow-wrap:anywhere]"
                style={{ fontSize: tailleNom(f.nom, 88), display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
              >
                {f.nom}
              </div>
              <div className="mt-5 h-px w-40 bg-gradient-to-r from-transparent via-or to-transparent" />
              {phase === 'duel' && <div className="mt-4 text-[22px] uppercase tracking-[0.4em] text-or">Finaliste</div>}
              {phase === 'couronnement' && estG && (
                <div className="score-g mt-5 flex items-baseline gap-3">
                  <span className="font-serif text-[110px] font-bold leading-none text-white tabulaire">{fmt2(f.moyenne)}</span>
                  <span className="text-[32px] text-or-doux/70">/200</span>
                </div>
              )}
              {phase === 'couronnement' && !estG && (
                <div className="dauphine mt-5 opacity-0">
                  <div className="text-[44px] font-bold uppercase tracking-[0.3em] text-or">1ère Dauphine</div>
                  <div className="mt-2 font-serif text-[90px] font-bold leading-none text-white tabulaire">
                    {fmt2(f.moyenne)}
                    <span className="ml-3 font-sans text-[34px] font-normal text-or-doux/70">/200</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Palmarès final : 2e, 1re (au centre, plus grande), 3e. */
export function EcranPalmares({ podium, sobre }: { podium: ResultatCandidate[]; sobre: boolean }) {
  const racine = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (sobre) return;
    ambiance.reglerPluie(35);
    const ctx = gsap.context(() => {
      gsap.fromTo('.marche', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.9, ease: 'gala', stagger: { each: 0.25, from: 'end' } });
      gsap.fromTo('.titre-palmares', { opacity: 0, letterSpacing: '0.1em' }, { opacity: 1, letterSpacing: '0.5em', duration: 1.4, ease: 'gala' });
    }, racine);
    return () => {
      ctx.revert();
      ambiance.reglerPluie(0);
    };
  }, [sobre]);
  const ordre = [podium[1], podium[0], podium[2]];
  return (
    <div ref={racine} className="absolute inset-0">
      <EnTeteScene />
      <div className="titre-palmares absolute inset-x-0 top-[170px] text-center text-[30px] font-semibold uppercase text-or-doux" style={{ letterSpacing: '0.5em' }}>
        Palmarès
      </div>
      <div className="absolute inset-x-[120px] bottom-[110px] grid grid-cols-[1fr_1.2fr_1fr] items-end gap-10">
        {ordre.map((r, i) =>
          r ? (
            <div
              key={r.passage}
              className={`marche flex flex-col items-center rounded-[28px] px-8 text-center ${i === 1 ? 'bg-bordeaux/70 pb-14 pt-10 ring-1 ring-or/60' : 'bg-white/[0.04] pb-10 pt-8 ring-1 ring-or/25'}`}
            >
              <div className={`font-serif font-black leading-none ${i === 1 ? 'texte-or text-[200px]' : 'texte-or-plat text-[140px]'}`}>{r.rang}</div>
              <div className={`mt-3 font-bold uppercase tracking-[0.3em] text-or ${i === 1 ? 'text-[26px]' : 'text-[20px]'}`}>{r.distinction}</div>
              <div className="my-5 h-px w-32 bg-gradient-to-r from-transparent via-or to-transparent" />
              <div
                className="font-serif font-bold leading-[1.05] text-white [overflow-wrap:anywhere]"
                style={{ fontSize: tailleNom(r.nom, i === 1 ? 64 : 48), display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
              >
                {r.nom}
              </div>
              <div className={`mt-5 font-serif font-bold tabulaire text-white ${i === 1 ? 'text-[72px]' : 'text-[56px]'}`}>
                {fmt2(r.moyenne)}
                <span className="ml-2 font-sans text-[24px] font-normal text-or-doux/70">/200</span>
              </div>
            </div>
          ) : (
            <div key={i} />
          ),
        )}
      </div>
    </div>
  );
}
