/** Palmarès final affiché à la fin de la projection : le podium. */
import { useLayoutEffect, useRef } from 'react';
import { fmt2 } from '../lib/format';
import { gsap } from '../lib/flip';
import type { ResultatCandidate } from '../lib/types';
import { ambiance } from './Ambiance';
import { tailleNom } from './EcranCandidate';
import { EnTeteScene } from './elements';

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
