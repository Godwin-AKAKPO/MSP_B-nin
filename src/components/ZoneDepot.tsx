/**
 * Dépôt du classeur : zone cliquable + dépôt n'importe où dans la fenêtre.
 * Sur Chrome, le dépôt fournit aussi une poignée de fichier, réutilisée par « Suivre le fichier ».
 * Le fichier est seulement LU (arrayBuffer) : jamais modifié ni envoyé.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { FileUp, Lock } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useApp } from '../etat';

export interface ZoneDepotRef {
  ouvrir: () => void;
}

async function extraire(dt: DataTransfer): Promise<{ fichier: File | null; poignee: FileSystemFileHandle | null }> {
  const item = Array.from(dt.items).find((i) => i.kind === 'file');
  let poignee: FileSystemFileHandle | null = null;
  // Chrome : getAsFileSystemHandle() doit être appelé de façon synchrone dans l'événement de dépôt.
  const promesse = item && 'getAsFileSystemHandle' in item ? (item as unknown as { getAsFileSystemHandle: () => Promise<FileSystemHandle | null> }).getAsFileSystemHandle() : null;
  const fichier = dt.files[0] ?? null;
  try {
    const h = await promesse;
    if (h && h.kind === 'file') poignee = h as FileSystemFileHandle;
  } catch {
    /* non supporté */
  }
  return { fichier, poignee };
}

export const ZoneDepot = forwardRef<ZoneDepotRef>(function ZoneDepot(_, ref) {
  const { chargerFichier, jeu, revenirDemo } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const compteur = useRef(0);
  const demo = jeu.source === 'demo';

  useImperativeHandle(ref, () => ({ ouvrir: () => input.current?.click() }));

  // Dépôt n'importe où dans la fenêtre.
  useEffect(() => {
    const entre = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      compteur.current++;
      setSurvol(true);
    };
    const sort = () => {
      compteur.current = Math.max(0, compteur.current - 1);
      if (compteur.current === 0) setSurvol(false);
    };
    const dessus = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const depose = async (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      compteur.current = 0;
      setSurvol(false);
      const { fichier, poignee } = await extraire(e.dataTransfer);
      if (fichier) chargerFichier(fichier, poignee);
    };
    window.addEventListener('dragenter', entre);
    window.addEventListener('dragleave', sort);
    window.addEventListener('dragover', dessus);
    window.addEventListener('drop', depose);
    return () => {
      window.removeEventListener('dragenter', entre);
      window.removeEventListener('dragleave', sort);
      window.removeEventListener('dragover', dessus);
      window.removeEventListener('drop', depose);
    };
  }, [chargerFichier]);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) chargerFichier(f);
          e.target.value = '';
        }}
      />
      <div className="pas-impression flex items-center gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={`group flex min-w-0 flex-1 items-center gap-4 rounded-2xl border border-dashed px-5 text-left transition-colors ${
            demo ? 'border-or/70 bg-papier py-4 hover:bg-or-doux/40' : 'border-filet bg-transparent py-2.5 hover:border-or hover:bg-papier'
          }`}
        >
          <span className={`flex shrink-0 items-center justify-center rounded-full bg-bordeaux text-or-doux ${demo ? 'h-11 w-11' : 'h-8 w-8'}`}>
            <FileUp size={demo ? 20 : 15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block font-semibold ${demo ? 'text-[0.95rem]' : 'text-[0.82rem]'}`}>
              {demo ? 'Déposez ici le classeur de notation (.xlsx), ou cliquez pour le choisir' : 'Déposer une version à jour du classeur'}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-encre-douce">
              <Lock size={11} className="shrink-0" /> Lecture seule : le fichier est lu dans ce navigateur, jamais modifié ni envoyé.
              {demo && ' Les données affichées ci-dessous sont fictives.'}
            </span>
          </span>
        </button>
        {!demo && (
          <button type="button" className="shrink-0 text-[0.75rem] text-encre-douce underline decoration-filet underline-offset-4 hover:text-bordeaux" onClick={revenirDemo}>
            Revenir à la démo
          </button>
        )}
      </div>

      <AnimatePresence>
        {survol && (
          <motion.div
            className="pas-impression fixed inset-0 z-[60] flex items-center justify-center bg-bordeaux-nuit/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              className="rounded-3xl border border-or/60 px-16 py-12 text-center text-or-doux"
            >
              <FileUp size={40} className="mx-auto mb-4 text-or" />
              <div className="font-serif text-3xl font-bold">Déposez le classeur</div>
              <div className="mt-2 text-sm text-or-doux/70">Grille de Notation · .xlsx · lecture seule</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});
