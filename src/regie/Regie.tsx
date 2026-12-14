/**
 * Écran régie (fenêtre séparée, ouverte depuis l'interface par « Régie »).
 * Montre l'étape en cours et la PROCHAINE candidate à révéler, avec les commandes.
 * Communique avec l'écran public par BroadcastChannel (aucun réseau).
 * Les touches de la télécommande fonctionnent aussi quand cette fenêtre a le focus.
 */
import { AlertTriangle, ChevronLeft, ChevronRight, Clapperboard, Drum, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Monogramme } from '../components/Marque';
import { ouvrirCanal, type Commande, type EtatProjection } from '../lib/canal';

export default function Regie() {
  const [etat, setEtat] = useState<EtatProjection | null>(null);
  const [maintenant, setMaintenant] = useState(Date.now());
  const canal = useRef<ReturnType<typeof ouvrirCanal> | null>(null);

  useEffect(() => {
    canal.current = ouvrirCanal((m) => m.type === 'etat' && setEtat(m.etat));
    canal.current.envoyer({ type: 'ping' });
    const id = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => {
      window.clearInterval(id);
      canal.current?.fermer();
    };
  }, []);

  const envoyer = (commande: Commande) => canal.current?.envoyer({ type: 'commande', commande });

  // Mêmes raccourcis que l'écran public.
  useEffect(() => {
    const bas = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === 's' || k === 'S') {
        if (!e.repeat) envoyer('suspense-debut');
      } else if (e.repeat) return;
      else if (k === ' ' || k === 'ArrowRight' || k === 'PageDown') envoyer('suivant');
      else if (k === 'ArrowLeft' || k === 'PageUp') envoyer('precedent');
      else if (k === 'Enter') envoyer('generique');
      else if (k === 'r' || k === 'R') envoyer('recommencer');
      else return;
      e.preventDefault();
    };
    const haut = (e: KeyboardEvent) => (e.key === 's' || e.key === 'S') && envoyer('suspense-fin');
    window.addEventListener('keydown', bas);
    window.addEventListener('keyup', haut);
    return () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
    };
  }, []);

  const connectee = !!etat?.ouverte && maintenant - etat.horodatage < 4000;
  const courante = etat?.etapes[etat.index];
  const prochaine = etat?.etapes[etat.index + 1];

  return (
    <div className="min-h-screen bg-bordeaux-nuit text-or-doux">
      <header className="flex items-center gap-4 border-b border-or/20 px-8 py-4">
        <Monogramme taille={40} sombre />
        <div>
          <div className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-or-doux/60">Écran régie</div>
          <div className="font-serif text-xl font-bold text-white">Miss Politique Bénin 3</div>
        </div>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {etat?.repetition && connectee && <span className="rounded-full border border-or/50 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em]">Répétition</span>}
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${connectee ? 'bg-or/20 text-or' : 'bg-white/10 text-white/60'}`}>
            <span className={`h-2 w-2 rounded-full ${connectee ? 'bg-or' : 'bg-white/40'}`} />
            {connectee ? 'Projection connectée' : 'Projection fermée'}
          </span>
        </div>
      </header>

      {!connectee ? (
        <div className="mx-auto max-w-2xl px-8 py-24 text-center">
          <div className="font-serif text-3xl font-bold text-white">En attente de l'écran public</div>
          <p className="mt-4 text-or-doux/70">
            Dans la fenêtre principale (sur l'écran public), cliquez sur « Projection » et choisissez l'ordre de révélation.
            Cette régie se synchronise automatiquement.
          </p>
        </div>
      ) : (
        <main className="grid gap-8 px-8 py-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section>
            {etat!.donneesModifiees && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-or/50 bg-or/10 px-5 py-3 text-sm">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-or" />
                Le classeur a été mis à jour depuis le début de la projection. L'écran public garde les données du lancement :
                appuyez sur « Recommencer » (R) pour repartir avec les nouvelles notes.
              </div>
            )}
            <div className="text-xs font-semibold uppercase tracking-[0.3em] text-or-doux/60">À l'écran</div>
            <div className="mt-2 rounded-2xl border border-or/20 px-6 py-5">
              <div className="text-2xl font-semibold text-white [overflow-wrap:anywhere]">{courante?.libelle}</div>
              <div className="mt-1 text-or-doux/70 tabulaire">{courante?.detail}</div>
              {etat!.suspense && <div className="mt-3 text-sm font-bold uppercase tracking-[0.25em] text-or">Suspense en cours</div>}
            </div>

            <div className="mt-8 text-xs font-semibold uppercase tracking-[0.3em] text-or">Prochaine révélation</div>
            <div className="mt-2 rounded-2xl bg-bordeaux px-6 py-6 ring-1 ring-or/50">
              <div className="font-serif text-4xl font-bold text-white [overflow-wrap:anywhere]">{prochaine ? prochaine.libelle : 'Fin de la cérémonie'}</div>
              {prochaine && <div className="mt-2 text-lg text-or-doux/80 tabulaire">{prochaine.detail}</div>}
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <BoutonRegie onClick={() => envoyer('generique')} icone={<Clapperboard size={20} />} libelle="Générique" touche="Entrée" />
              <BoutonRegie onClick={() => envoyer('precedent')} icone={<ChevronLeft size={20} />} libelle="Précédent" touche="← PageUp" />
              <button
                className="flex select-none flex-col items-center gap-1 rounded-xl border border-or/40 px-4 py-4 text-sm font-semibold text-or-doux hover:bg-or/10 active:bg-or/25"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  envoyer('suspense-debut');
                }}
                onPointerUp={() => envoyer('suspense-fin')}
                onPointerCancel={() => envoyer('suspense-fin')}
              >
                <Drum size={20} /> Suspense
                <span className="text-[0.65rem] font-normal text-or-doux/60">maintenir · S</span>
              </button>
              <BoutonRegie onClick={() => envoyer('suivant')} icone={<ChevronRight size={22} />} libelle="Suivant" touche="Espace → PageDown" fort />
              <BoutonRegie onClick={() => envoyer('recommencer')} icone={<RotateCcw size={18} />} libelle="Recommencer" touche="R" />
            </div>
            <button className="mt-4 inline-flex items-center gap-2 text-sm text-or-doux/60 hover:text-or" onClick={() => envoyer('quitter')}>
              <X size={14} /> Quitter la projection
            </button>
          </section>

          <aside>
            <div className="text-xs font-semibold uppercase tracking-[0.3em] text-or-doux/60">Déroulé</div>
            <ol className="mt-3 max-h-[70vh] space-y-1 overflow-y-auto pr-2">
              {etat!.etapes.map((e, i) => (
                <li
                  key={i}
                  className={`rounded-lg px-3 py-2 text-sm ${i === etat!.index ? 'bg-or/20 text-white' : i < etat!.index ? 'text-or-doux/40' : 'text-or-doux/80'}`}
                >
                  <div className="truncate font-medium">{e.libelle}</div>
                  <div className="truncate text-xs opacity-70 tabulaire">{e.detail}</div>
                </li>
              ))}
            </ol>
          </aside>
        </main>
      )}
    </div>
  );
}

function BoutonRegie({ onClick, icone, libelle, touche, fort }: { onClick: () => void; icone: React.ReactNode; libelle: string; touche: string; fort?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-1 rounded-xl px-4 py-4 text-sm font-semibold ${fort ? 'bg-or text-bordeaux-nuit hover:bg-or-clair' : 'border border-or/40 text-or-doux hover:bg-or/10'}`}
    >
      {icone} {libelle}
      <span className={`text-[0.65rem] font-normal ${fort ? 'text-bordeaux-nuit/70' : 'text-or-doux/60'}`}>{touche}</span>
    </button>
  );
}
