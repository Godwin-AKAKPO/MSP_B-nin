/** Éléments communs des écrans de projection. */
import { Marque } from '../components/Marque';
import { fmt2 } from '../lib/format';
import type { ResultatCandidate } from '../lib/types';

export function EnTeteScene({ droite }: { droite?: string }) {
  return (
    <div className="absolute inset-x-[120px] top-[56px] flex items-center gap-6 text-or-doux">
      <Marque taille={58} sombre />
      <span className="text-[20px] font-semibold uppercase tracking-[0.42em]">Miss Politique Bénin 3</span>
      <span className="h-px flex-1 bg-gradient-to-r from-or/70 to-transparent" />
      <span className="text-[18px] font-medium uppercase tracking-[0.32em] text-or-doux/70">Grande finale</span>
      {droite && <span className="ml-6 text-[18px] tabulaire tracking-[0.2em] text-or-doux/60">{droite}</span>}
    </div>
  );
}

/** Colonne droite : candidates déjà révélées, par rang. Les noms longs sont tronqués proprement. */
export function TableauRevelees({ revelees, actuelle }: { revelees: ResultatCandidate[]; actuelle: number | null }) {
  const tri = [...revelees].sort((a, b) => a.rang! - b.rang!);
  return (
    <div className="absolute right-[90px] top-[230px] w-[420px]">
      <div className="mb-3 text-[16px] font-semibold uppercase tracking-[0.34em] text-or-doux/60">Classement</div>
      <div className="mb-2 h-px bg-gradient-to-r from-or/70 to-transparent" />
      <ol className="space-y-[2px]">
        {tri.map((r) => (
          <li
            key={r.passage}
            className={`grid grid-cols-[52px_1fr_auto] items-baseline gap-3 rounded-md px-3 py-[7px] ${r.passage === actuelle ? 'bg-or/15' : ''}`}
            style={{ transition: 'background-color .6s' }}
          >
            <span className={`font-serif text-[26px] font-bold tabulaire ${r.rang! <= 3 ? 'texte-or-plat' : 'text-or-doux/80'}`}>{r.rang}</span>
            <span className="truncate text-[20px] font-medium text-white/90">{r.nom}</span>
            <span className="text-[20px] font-semibold tabulaire text-or-doux">{fmt2(r.moyenne)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
