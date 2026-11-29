/** Podium des 3 premières : la 1re au centre, plus grande. Toujours selon le rang officiel (pas le tri). */
import { motion } from 'framer-motion';
import { useApp } from '../etat';
import { fmt2 } from '../lib/format';
import type { ResultatCandidate } from '../lib/types';
import { Odometre } from './Odometre';

function Marche({ r, place, sobre }: { r: ResultatCandidate | undefined; place: 1 | 2 | 3; sobre: boolean }) {
  const { selectionner } = useApp();
  const premiere = place === 1;
  if (!r)
    return (
      <div className={`flex flex-col items-center justify-end rounded-2xl border border-dashed border-filet px-5 text-center text-sm text-encre-douce ${premiere ? 'min-h-[15rem]' : 'min-h-[12rem]'}`}>
        <span className="mb-6">Place {place} · en attente de notes</span>
      </div>
    );
  return (
    <motion.button
      layout={!sobre}
      onClick={() => selectionner(r.passage)}
      className={`group relative flex min-w-0 flex-col items-center rounded-2xl text-center transition-colors focus:outline-none ${
        premiere ? 'bg-bordeaux px-6 pb-7 pt-6 text-white md:-mt-5' : 'border border-filet bg-papier px-5 pb-6 pt-5 hover:border-or'
      }`}
      aria-label={`${r.distinction} : ${r.nom}, ${fmt2(r.moyenne)} sur 200`}
    >
      {premiere && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(ellipse_at_50%_0%,rgba(224,161,0,.38),transparent_60%)]" />}
      <span className={`relative font-serif font-bold leading-none tabulaire ${premiere ? 'texte-or text-[4.6rem]' : 'text-bordeaux text-[3.2rem]'}`}>{place}</span>
      <span className={`relative mt-2 text-[0.66rem] font-bold uppercase tracking-[0.22em] ${premiere ? 'text-or' : 'text-bordeaux'}`}>{r.distinction}</span>
      <span className={`relative mx-auto my-3 block h-px w-16 ${premiere ? 'bg-or/70' : 'filet-or'}`} />
      <span
        className={`relative w-full font-semibold leading-snug [overflow-wrap:anywhere] line-clamp-3 ${premiere ? 'text-[1.2rem]' : 'text-[1.02rem]'}`}
        title={r.nom}
      >
        {r.nom}
      </span>
      <span className={`relative mt-1 text-[0.72rem] tabulaire ${premiere ? 'text-or-doux/80' : 'text-encre-douce'}`}>
        N° {String(r.passage).padStart(2, '0')}
        {r.exAequo ? ' · ex-aequo' : ''}
      </span>
      <span className="relative mt-4 flex items-baseline gap-1">
        <Odometre valeur={r.moyenne} duree={sobre ? 0 : 1000} className={`font-serif font-bold ${premiere ? 'text-[2.8rem] text-white' : 'text-[2.1rem] text-encre'}`} />
        <span className={`text-xs ${premiere ? 'text-or-doux/80' : 'text-encre-douce'}`}>/200</span>
      </span>
      <span className={`relative text-[0.72rem] tabulaire ${premiere ? 'text-or-doux/80' : 'text-encre-douce'}`}>
        {fmt2(r.total)} /1000 · {r.juresActifs}/5 jurés
      </span>
    </motion.button>
  );
}

export function Podium() {
  const { classement, reglages } = useApp();
  const top = classement.candidates.filter((r) => r.rang !== null);
  return (
    <section aria-label="Podium" className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1fr_1.18fr_1fr] md:gap-6">
      <div className="order-2 md:order-1">
        <Marche r={top[1]} place={2} sobre={reglages.sobre} />
      </div>
      <div className="order-1 md:order-2">
        <Marche r={top[0]} place={1} sobre={reglages.sobre} />
      </div>
      <div className="order-3">
        <Marche r={top[2]} place={3} sobre={reglages.sobre} />
      </div>
    </section>
  );
}
