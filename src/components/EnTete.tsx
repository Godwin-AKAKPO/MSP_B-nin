/** Bandeau supérieur : identité, source des données, actions de la soirée. */
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, FileSpreadsheet, Monitor, MonitorPlay, Printer, RefreshCw, Sparkles, Volume2, VolumeX, Radio, Square, Clapperboard } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '../etat';
import { heure } from '../lib/format';
import type { OrdreRevelation } from '../projection/sequence';
import { Marque } from './Marque';

export const ouvrirRegie = () => window.open(`${location.pathname}#/regie`, 'mpb3-regie', 'popup,width=1240,height=780');

const ORDRES: { cle: OrdreRevelation; libelle: string; detail: string }[] = [
  { cle: 'dernier', libelle: 'Du dernier au premier', detail: 'Une par une, la 1re en dernier, puis le podium' },
  { cle: 'premier', libelle: 'Du premier au dernier', detail: 'La gagnante d’abord' },
  { cle: 'perso', libelle: 'Ordre personnalisé', detail: 'L’ordre glissé à la main dans la liste' },
];

export function EnTete({ onCharger }: { onCharger: () => void }) {
  const { jeu, reglages, changerReglages, ouvrirProjection, suivi, suivreFichier, arreterSuivi, suiviPossible } = useApp();
  const [menu, setMenu] = useState(false);
  const boutonMenu = useRef<HTMLButtonElement>(null);
  const vide = jeu.source !== 'fichier';

  const lancer = (ordre: OrdreRevelation, repetition: boolean) => {
    setMenu(false);
    ouvrirProjection({ ordre, repetition });
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <header className="pas-impression sticky top-0 z-30 border-b border-filet/80 bg-ivoire/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Marque taille={44} />
          <div className="min-w-0">
            <div className="surtitre">Grande finale · Classement</div>
            <h1 className="truncate font-serif text-[1.45rem] font-bold leading-tight text-bordeaux">
              Miss Politique Bénin <span className="texte-or-plat">3</span>
            </h1>
          </div>
        </div>

        {/* Source des données : nom du classeur lu, ou « Aucun classeur chargé ». */}
        <div className="flex min-w-0 items-center gap-2">
          {vide ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-filet bg-papier px-3 py-1 text-[0.75rem] text-encre-douce">
              <FileSpreadsheet size={14} className="shrink-0" /> Aucun classeur chargé
            </span>
          ) : (
            <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-filet bg-papier px-3 py-1 text-[0.75rem]">
              <FileSpreadsheet size={14} className="shrink-0 text-bordeaux" />
              <span className="truncate font-medium" title={jeu.libelle}>{jeu.libelle}</span>
              <span className="shrink-0 text-encre-douce tabulaire">lu à {heure(jeu.luLe)}</span>
              {suivi.actif && (
                <span className="inline-flex shrink-0 items-center gap-1 text-[0.7rem] font-semibold text-bordeaux">
                  <Radio size={12} className="animate-pulse" /> suivi
                </span>
              )}
            </span>
          )}
        </div>

        <nav className="ml-auto flex flex-wrap items-center gap-2" aria-label="Actions">
          <button className="bouton" onClick={onCharger} title="Déposer ou recharger le classeur (.xlsx)">
            {vide ? <FileSpreadsheet size={15} /> : <RefreshCw size={15} />} {vide ? 'Charger le classeur' : 'Recharger'}
          </button>
          {suiviPossible &&
            (suivi.actif ? (
              <button className="bouton" onClick={arreterSuivi} title="Arrêter la relecture automatique">
                <Square size={13} /> Arrêter le suivi
              </button>
            ) : (
              <button className="bouton" onClick={suivreFichier} title="Relire le fichier toutes les 5 s s'il a changé (lecture seule)">
                <Eye size={15} /> Suivre le fichier
              </button>
            ))}

          <div className="relative">
            <button
              ref={boutonMenu}
              className="bouton-plein disabled:cursor-not-allowed disabled:opacity-40"
              onClick={() => setMenu((m) => !m)}
              aria-expanded={menu}
              aria-haspopup="menu"
              disabled={vide}
              title={vide ? 'Chargez d’abord le classeur' : undefined}
            >
              <MonitorPlay size={15} /> Projection
            </button>
            <AnimatePresence>
              {menu && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 top-[calc(100%+8px)] z-40 w-80 rounded-xl border border-filet bg-papier p-2 shadow-[0_18px_40px_-24px_rgba(46,35,38,.45)]"
                  onKeyDown={(e) => e.key === 'Escape' && (setMenu(false), boutonMenu.current?.focus())}
                >
                  <div className="surtitre px-3 pb-1 pt-2">Ordre de révélation</div>
                  {ORDRES.map((o, i) => (
                    <button
                      key={o.cle}
                      role="menuitem"
                      autoFocus={i === 0}
                      className="block w-full rounded-lg px-3 py-2 text-left hover:bg-or-doux/60 focus:bg-or-doux/60 focus:outline-none"
                      onClick={() => lancer(o.cle, false)}
                    >
                      <span className="block text-sm font-semibold">{o.libelle}</span>
                      <span className="block text-xs text-encre-douce">{o.detail}</span>
                    </button>
                  ))}
                  <div className="filet-or my-2" />
                  <button role="menuitem" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-or-doux/60" onClick={() => lancer('dernier', true)}>
                    <Clapperboard size={15} className="text-bordeaux" /> Répétition avec les données fictives
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button className="bouton" onClick={ouvrirRegie} title="Ouvrir l'écran régie dans une fenêtre séparée">
            <Monitor size={15} /> Régie
          </button>
          <button className="bouton" onClick={() => lancer('dernier', true)} title="Mode répétition : enchaînement complet avec les données fictives">
            <Clapperboard size={15} /> Répétition
          </button>
          <button className="bouton-icone disabled:opacity-40" onClick={() => window.print()} disabled={vide} title="Imprimer le classement" aria-label="Imprimer le classement">
            <Printer size={16} />
          </button>
          <span className="mx-1 h-6 w-px bg-filet" aria-hidden />
          <button
            className="bouton-icone"
            onClick={() => changerReglages({ muet: !reglages.muet })}
            aria-pressed={!reglages.muet}
            title={reglages.muet ? 'Son coupé — activer' : 'Son activé — couper'}
            aria-label={reglages.muet ? 'Activer le son' : 'Couper le son'}
          >
            {reglages.muet ? <VolumeX size={16} /> : <Volume2 size={16} className="text-bordeaux" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={reglages.volume}
            onChange={(e) => changerReglages({ volume: Number(e.target.value) })}
            aria-label="Volume général"
            className="w-20 accent-[#8C0223]"
            disabled={reglages.muet}
          />
          <button
            className={`bouton ${reglages.sobre ? 'border-bordeaux bg-or-doux/60' : ''}`}
            onClick={() => changerReglages({ sobre: !reglages.sobre })}
            aria-pressed={reglages.sobre}
            title="Mode sobre : animations allégées"
          >
            <Sparkles size={14} /> {reglages.sobre ? 'Mode sobre' : 'Mode gala'}
          </button>
        </nav>
      </div>
    </header>
  );
}
