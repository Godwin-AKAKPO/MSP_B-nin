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
  const { chargerFichier, jeu } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const compteur = useRef(0);
  const vide = jeu.source !== 'fichier';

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
      {vide ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="pas-impression group mx-auto flex w-full max-w-3xl flex-col items-center gap-5 rounded-3xl border-2 border-dashed border-or/70 bg-papier px-8 py-20 text-center transition-colors hover:border-bordeaux hover:bg-or-doux/40"
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-bordeaux text-or-doux transition-transform group-hover:scale-105">
            <FileUp size={34} />
          </span>
          <span className="font-serif text-[1.9rem] font-bold leading-tight text-bordeaux">Glissez-déposez le classeur de notation</span>
          <span className="text-[0.95rem] text-encre">
            Fichier Excel (.xlsx) · ou <span className="font-semibold text-bordeaux underline underline-offset-4">cliquez pour le choisir</span>
          </span>
          <span className="flex items-center gap-1.5 text-[0.78rem] text-encre-douce">
            <Lock size={12} className="shrink-0" /> Lecture seule : le fichier est lu dans ce navigateur, jamais modifié ni envoyé.
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="pas-impression group flex w-full min-w-0 items-center gap-4 rounded-2xl border border-dashed border-filet bg-transparent px-5 py-2.5 text-left transition-colors hover:border-or hover:bg-papier"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bordeaux text-or-doux">
            <FileUp size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.82rem] font-semibold">Déposer une version à jour du classeur</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-encre-douce">
              <Lock size={11} className="shrink-0" /> Lecture seule : le fichier est lu dans ce navigateur, jamais modifié ni envoyé.
            </span>
          </span>
        </button>
      )}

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
