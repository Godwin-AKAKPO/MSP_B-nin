/**
 * Effet de « lecture » cinématique au chargement d'un nouveau classeur :
 * les lignes défilent, les compteurs tournent comme des rouleaux, puis la bande s'efface.
 * Bande non bloquante (le classement exact est déjà affiché dessous) ; ~1,8 s.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useApp } from '../etat';
import { EPREUVES, POSTES_COMITE } from '../lib/bareme';
import { Odometre } from './Odometre';

export function BandeLecture() {
  const { jetonLecture, jeu, classement, reglages } = useApp();
  const [visible, setVisible] = useState(false);
  const [compteurs, setCompteurs] = useState([0, 0, 0]);

  useEffect(() => {
    if (!jetonLecture || reglages.sobre) return;
    const notes = jeu.candidates.reduce(
      (n, c) => n + POSTES_COMITE.filter((p) => c.comite[p.cle] !== null).length + c.jures.reduce((m, j) => m + EPREUVES.filter((e) => j[e.cle] !== null).length, 0),
      0,
    );
    const classees = classement.candidates.filter((r) => r.rang !== null).length;
    setVisible(true);
    setCompteurs([0, 0, 0]);
    const t1 = window.setTimeout(() => setCompteurs([jeu.candidates.length, notes, classees]), 60);
    const t2 = window.setTimeout(() => setVisible(false), 1900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jetonLecture]);

  const noms = jeu.candidates.map((c) => `${String(c.passage).padStart(2, '0')}  ${c.nom}`);
  const entier = (v: number) => String(Math.round(v));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="pas-impression pointer-events-none fixed inset-x-0 top-[76px] z-20 mx-auto flex max-w-[1500px] justify-center px-5"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12, transition: { duration: 0.35 } }}
        >
          <div className="flex w-full max-w-3xl items-center gap-6 overflow-hidden rounded-2xl bg-bordeaux-nuit px-6 py-3 text-or-doux shadow-[0_20px_50px_-30px_rgba(26,0,7,.9)]">
            <div className="relative h-14 min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(transparent,black_30%,black_70%,transparent)]">
              <motion.div
                className="font-mono text-[0.72rem] leading-[1.15rem] text-or-doux/80"
                initial={{ y: 0 }}
                animate={{ y: -(noms.length * 18.4) + 40 }}
                transition={{ duration: 1.5, ease: [0.4, 0, 0.2, 1] }}
              >
                {noms.map((n) => (
                  <div key={n} className="truncate">
                    {n}
                  </div>
                ))}
              </motion.div>
            </div>
            {[
              ['candidates', compteurs[0]],
              ['notes lues', compteurs[1]],
              ['classées', compteurs[2]],
            ].map(([lib, v]) => (
              <div key={lib as string} className="text-center">
                <Odometre valeur={v as number} format={entier} duree={1300} decalage={120} className="font-serif text-[1.7rem] font-bold text-or" />
                <div className="text-[0.6rem] uppercase tracking-[0.2em] text-or-doux/70">{lib}</div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
