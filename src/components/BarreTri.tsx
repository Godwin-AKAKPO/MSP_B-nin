/** « Classer dans l'ordre voulu » : critère de tri, inversion, ordre personnalisé. */
import { ArrowDownUp, GripVertical, RotateCcw } from 'lucide-react';
import { useApp } from '../etat';
import { OPTIONS_TRI, type CleTri } from '../lib/sorting';

export function BarreTri() {
  const { tri, inverse, changerTri, inverserTri, reinitialiserOrdrePerso } = useApp();
  const groupes = [...new Set(OPTIONS_TRI.map((o) => o.groupe))];
  const perso = tri === 'perso';
  return (
    <div className="pas-impression flex flex-wrap items-center gap-3">
      <label htmlFor="tri" className="surtitre">
        Classer par
      </label>
      <div className="relative">
        <select
          id="tri"
          value={tri}
          onChange={(e) => changerTri(e.target.value as CleTri)}
          className="appearance-none rounded-full border border-filet bg-papier py-2 pl-4 pr-9 text-[0.82rem] font-medium hover:border-or focus:border-or"
        >
          {groupes.map((g) => (
            <optgroup key={g} label={g}>
              {OPTIONS_TRI.filter((o) => o.groupe === g).map((o) => (
                <option key={o.cle} value={o.cle}>
                  {o.libelle}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[0.6rem] text-encre-douce">▼</span>
      </div>
      {!perso && (
        <button className={`bouton ${inverse ? 'border-or bg-or-doux/50' : ''}`} onClick={inverserTri} aria-pressed={inverse} title="Inverser le sens du tri">
          <ArrowDownUp size={14} /> {inverse ? 'Sens inversé' : 'Inverser'}
        </button>
      )}
      {perso ? (
        <>
          <span className="inline-flex items-center gap-1.5 text-[0.78rem] text-encre-douce">
            <GripVertical size={14} /> Glissez les lignes par la poignée (ou Espace + flèches). Ordre mémorisé sur cet ordinateur.
          </span>
          <button className="bouton" onClick={reinitialiserOrdrePerso}>
            <RotateCcw size={14} /> Réinitialiser
          </button>
        </>
      ) : (
        <button className="bouton" onClick={() => changerTri('perso')}>
          <GripVertical size={14} /> Ordre personnalisé
        </button>
      )}
    </div>
  );
}
