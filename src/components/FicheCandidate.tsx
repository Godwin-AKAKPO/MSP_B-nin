/** Fiche candidate : panneau latéral avec le détail par juré, par épreuve et du comité. */
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useApp } from '../etat';
import { EPREUVES, MAX_COMITE, MAX_JURE, POSTES_COMITE } from '../lib/bareme';
import { fmt2, fmtEcart, fmtNote, ordinal } from '../lib/format';
import type { ResultatCandidate, StatutJure } from '../lib/types';
import { raisonAttente } from './LigneCandidate';

/** Barre comparée au barème : remplissage proportionnel (transform scaleX). */
function Barre({ valeur, max, fort = false }: { valeur: number | null; max: number; fort?: boolean }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-filet/60">
      <span
        className={`block h-full origin-left rounded-full ${fort ? 'bg-bordeaux' : 'bg-or'}`}
        style={{ transform: `scaleX(${valeur === null ? 0 : Math.min(1, valeur / max)})` }}
      />
    </span>
  );
}

const LIBELLE_STATUT: Record<StatutJure, string> = {
  actif: 'Actif',
  absent: 'Absent — aucune note',
  incomplet: 'Incomplet — ignoré',
  'comite-manquant': 'Comité manquant — ignoré',
};

function Contenu({ r }: { r: ResultatCandidate }) {
  return (
    <>
      <div className="surtitre">N° de passage {String(r.passage).padStart(2, '0')}</div>
      <h2 className="mt-1 font-serif text-[1.9rem] font-bold leading-tight text-bordeaux [overflow-wrap:anywhere]">{r.nom}</h2>
      <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <div className="surtitre">Rang</div>
          <div className="font-serif text-[2.4rem] font-bold leading-none">{r.rang ? ordinal(r.rang) : '—'}</div>
          {r.exAequo && <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-or">ex-aequo · départage au N°</div>}
        </div>
        <div>
          <div className="surtitre">Moyenne</div>
          <div className="font-serif text-[2.4rem] font-bold leading-none tabulaire">
            {fmt2(r.moyenne)}
            <span className="ml-1 font-sans text-sm font-normal text-encre-douce">/200</span>
          </div>
        </div>
        <div className="tabulaire text-sm text-encre-douce">
          <div>Total {fmt2(r.total)} /1000</div>
          <div>{r.juresActifs}/5 jurés actifs</div>
          <div>Écart avec la 1re : {r.rang === 1 ? 'en tête' : fmtEcart(r.ecartPremiere)}</div>
        </div>
      </div>
      {r.distinction && <div className="mt-3 text-[0.75rem] font-bold uppercase tracking-[0.2em] text-bordeaux">{r.distinction}</div>}
      {r.rang === null && <div className="mt-3 rounded-lg bg-or-doux/60 px-3 py-2 text-sm">En attente : {raisonAttente(r)}.</div>}

      <div className="filet-or my-6" />

      <section>
        <h3 className="surtitre mb-3">Comité d'organisation · saisi une fois, ajouté à chaque juré</h3>
        <div className="space-y-2.5">
          {POSTES_COMITE.map((p) => (
            <div key={p.cle} className="grid grid-cols-[1fr_4.5rem] items-center gap-x-4 gap-y-1 text-sm">
              <span>{p.libelle}</span>
              <span className="text-right tabulaire">
                <b>{fmtNote(r.brute.comite[p.cle])}</b> <span className="text-encre-douce">/{p.max}</span>
              </span>
              <span className="col-span-2">
                <Barre valeur={r.brute.comite[p.cle]} max={p.max} />
              </span>
            </div>
          ))}
          <div className="flex justify-between border-t border-filet pt-2 text-sm font-semibold tabulaire">
            <span>Comité</span>
            <span>
              {fmtNote(r.comite)} <span className="font-normal text-encre-douce">/{MAX_COMITE}</span>
            </span>
          </div>
        </div>
      </section>

      <div className="filet-or my-6" />

      <section>
        <h3 className="surtitre mb-3">Épreuves · moyenne des jurés actifs</h3>
        <div className="space-y-2.5">
          {EPREUVES.map((e) => (
            <div key={e.cle} className="grid grid-cols-[1fr_4.5rem] items-center gap-x-4 gap-y-1 text-sm">
              <span>{e.libelle}</span>
              <span className="text-right tabulaire">
                <b>{fmtNote(r.moyennesEpreuves[e.cle])}</b> <span className="text-encre-douce">/{e.max}</span>
              </span>
              <span className="col-span-2">
                <Barre valeur={r.moyennesEpreuves[e.cle]} max={e.max} fort />
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="filet-or my-6" />

      <section>
        <h3 className="surtitre mb-3">Détail par juré</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabulaire">
            <thead>
              <tr className="text-[0.62rem] uppercase tracking-[0.12em] text-encre-douce">
                <th className="py-1.5 text-left font-semibold">Juré</th>
                {EPREUVES.map((e) => (
                  <th key={e.cle} className="px-1 py-1.5 text-right font-semibold" title={e.libelle}>
                    {e.court.split(' ')[0]}
                    <span className="block font-normal normal-case tracking-normal">/{e.max}</span>
                  </th>
                ))}
                <th className="py-1.5 text-right font-semibold">
                  Total<span className="block font-normal normal-case tracking-normal">/{MAX_JURE}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {r.jures.map((j) => (
                <tr key={j.index} className={`border-t border-filet/70 ${j.statut !== 'actif' ? 'text-encre-douce' : ''}`}>
                  <td className="py-2 pr-2">
                    <span className="font-semibold text-encre">Jury {j.index + 1}</span>
                    <span className={`block text-[0.66rem] ${j.statut === 'actif' ? 'text-encre-douce' : 'text-bordeaux'}`}>{LIBELLE_STATUT[j.statut]}</span>
                  </td>
                  {EPREUVES.map((e) => (
                    <td key={e.cle} className="px-1 py-2 text-right">
                      {fmtNote(j.notes[e.cle])}
                    </td>
                  ))}
                  <td className="py-2 text-right font-semibold text-encre">{fmtNote(j.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[0.72rem] text-encre-douce">
          Total d'un juré = Comité + ses 4 notes, compté seulement si ses 4 notes sont saisies et le comité renseigné.
        </p>
      </section>
    </>
  );
}

export function FicheCandidate() {
  const { selection, selectionner, classement } = useApp();
  const r = classement.candidates.find((c) => c.passage === selection);
  const fermer = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!r) return;
    const precedent = document.activeElement as HTMLElement | null;
    fermer.current?.focus();
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && selectionner(null);
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('keydown', touche);
      precedent?.focus?.();
    };
  }, [r?.passage, selectionner]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {r && (
        <>
          <motion.div
            key="voile"
            className="pas-impression fixed inset-0 z-40 bg-encre/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => selectionner(null)}
          />
          <motion.aside
            key="fiche"
            role="dialog"
            aria-modal="true"
            aria-label={`Fiche de ${r.nom}`}
            className="pas-impression defilement-fin fixed inset-y-0 right-0 z-50 w-full max-w-[600px] overflow-y-auto border-l border-filet bg-papier px-7 pb-10 pt-6 shadow-[-30px_0_60px_-40px_rgba(46,35,38,.5)]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', ease: [0.22, 1, 0.36, 1], duration: 0.42 }}
          >
            <button ref={fermer} onClick={() => selectionner(null)} className="bouton-icone float-right" aria-label="Fermer la fiche">
              <X size={16} />
            </button>
            <Contenu r={r} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
