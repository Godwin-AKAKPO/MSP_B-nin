/** Une ligne du classement complet. */
import { ChevronRight, GripVertical } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import { MAX_JURE, NB_JURES } from '../lib/bareme';
import { fmtEcart } from '../lib/format';
import type { ResultatCandidate } from '../lib/types';
import { Odometre } from './Odometre';

export function raisonAttente(r: ResultatCandidate) {
  if (r.comite === null) return 'Comité non saisi';
  if (r.jures.some((j) => j.statut === 'incomplet')) return 'Notes de jury incomplètes';
  return 'Aucune note de jury';
}

interface Props {
  r: ResultatCandidate;
  position: number;
  onOuvrir: () => void;
  poignee?: HTMLAttributes<HTMLButtonElement> | null;
  sobre: boolean;
}

export function LigneCandidate({ r, position, onOuvrir, poignee, sobre }: Props) {
  const attente = r.rang === null;
  const ratio = r.moyenne !== null ? r.moyenne / MAX_JURE : 0;
  return (
    <div className={`group relative grid items-center gap-x-4 rounded-xl px-3 py-3 transition-colors hover:bg-papier md:grid-cols-[auto_4.2rem_3.2rem_minmax(0,1fr)_9.5rem_7rem_5.5rem_6rem_1.25rem] grid-cols-[auto_3.2rem_minmax(0,1fr)_7.5rem] ${attente ? 'opacity-70' : ''}`}>
      {/* Poignée de glisser-déposer (mode « Ordre personnalisé ») */}
      {poignee ? (
        <button
          {...poignee}
          className="flex h-9 w-6 cursor-grab touch-none items-center justify-center rounded text-encre-douce hover:text-bordeaux active:cursor-grabbing"
          aria-label={`Déplacer ${r.nom} (position ${position})`}
        >
          <GripVertical size={16} />
        </button>
      ) : (
        <span className="w-0" />
      )}

      {/* Rang */}
      <div className="text-center">
        {attente ? (
          <span className="font-serif text-xl text-encre-douce">—</span>
        ) : (
          <span className={`font-serif font-bold leading-none tabulaire ${r.rang! <= 3 ? 'text-bordeaux' : 'text-encre'} text-[1.9rem]`}>{r.rang}</span>
        )}
        {r.exAequo && <span className="mt-0.5 block text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-or">ex-aequo</span>}
      </div>

      {/* N° de passage */}
      <div className="hidden text-center md:block">
        <span className="block text-[0.6rem] uppercase tracking-[0.16em] text-encre-douce">N°</span>
        <span className="font-semibold tabulaire">{String(r.passage).padStart(2, '0')}</span>
      </div>

      {/* Nom, distinction, barre de progression */}
      <button onClick={onOuvrir} className="min-w-0 text-left focus:outline-none" aria-label={`Ouvrir la fiche de ${r.nom}`}>
        <span className="block text-[0.98rem] font-semibold leading-snug [overflow-wrap:anywhere] line-clamp-2" title={r.nom}>
          <span className="mr-1.5 text-encre-douce md:hidden tabulaire">{String(r.passage).padStart(2, '0')}</span>
          {r.nom}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[0.72rem]">
          {r.distinction && <span className="font-bold uppercase tracking-[0.14em] text-bordeaux">{r.distinction}</span>}
          {attente && <span className="font-semibold uppercase tracking-[0.12em] text-encre-douce">En attente · {raisonAttente(r)}</span>}
        </span>
        <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-filet/60">
          <span
            className="block h-full origin-left rounded-full"
            style={{
              transform: `scaleX(${ratio})`,
              transition: sobre ? 'none' : 'transform 900ms cubic-bezier(.22,1,.36,1)',
              background: r.rang === 1 ? 'linear-gradient(90deg,#b07c00,#e0a100,#f6cf5a)' : 'linear-gradient(90deg,#8c0223,#b3344f)',
            }}
          />
        </span>
      </button>

      {/* Moyenne /200 */}
      <div className="text-right">
        <Odometre valeur={r.moyenne} duree={sobre ? 0 : 900} className="font-serif text-[1.75rem] font-bold leading-none text-encre" vide="—" />
        <span className="block text-[0.62rem] uppercase tracking-[0.16em] text-encre-douce">moyenne /200</span>
      </div>

      {/* Total /1000 */}
      <div className="hidden text-right md:block">
        <Odometre valeur={r.total} duree={sobre ? 0 : 900} className="text-[1.02rem] font-semibold" />
        <span className="block text-[0.62rem] uppercase tracking-[0.16em] text-encre-douce">total /1000</span>
      </div>

      {/* Jurés actifs */}
      <div className="hidden md:block" title={`${r.juresActifs} juré(s) actif(s) sur ${NB_JURES}`}>
        <span className="flex gap-1">
          {r.jures.map((j) => (
            <span
              key={j.index}
              className={`h-2 w-2 rounded-full ${j.statut === 'actif' ? 'bg-bordeaux' : j.statut === 'incomplet' ? 'bg-or' : 'border border-filet bg-transparent'}`}
              title={`Jury ${j.index + 1} : ${j.statut === 'actif' ? 'actif' : j.statut === 'incomplet' ? 'incomplet' : j.statut === 'absent' ? 'absent' : 'comité manquant'}`}
            />
          ))}
        </span>
        <span className="mt-1 block text-[0.72rem] tabulaire text-encre-douce">
          {r.juresActifs}/{NB_JURES} jurés
        </span>
      </div>

      {/* Écart avec la 1re */}
      <div className="hidden text-right md:block">
        <span className={`text-[0.9rem] tabulaire ${r.ecartPremiere === 0 ? 'text-or font-semibold' : 'text-encre'}`}>{r.rang === 1 ? 'en tête' : fmtEcart(r.ecartPremiere)}</span>
        <span className="block text-[0.62rem] uppercase tracking-[0.16em] text-encre-douce">écart 1re</span>
      </div>

      <ChevronRight size={16} className="hidden text-encre-douce opacity-0 transition-opacity group-hover:opacity-100 md:block" aria-hidden />
    </div>
  );
}
