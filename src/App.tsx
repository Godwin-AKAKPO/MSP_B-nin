/** Interface de travail (claire) : dépôt, podium, classement, contrôle, fiche. */
import { AnimatePresence, motion } from "framer-motion";
import { AlertOctagon, X } from "lucide-react";
import { lazy, Suspense, useRef } from "react";
import { BandeLecture } from "./components/BandeLecture";
import { BarreTri } from "./components/BarreTri";
import { EnTete } from "./components/EnTete";
import { FicheCandidate } from "./components/FicheCandidate";
import { FpsMetre } from "./components/FpsMetre";
import { ListeClassement } from "./components/ListeClassement";
import { PanneauControle } from "./components/PanneauControle";
import { Podium } from "./components/Podium";
import { TableImpression } from "./components/TableImpression";
import { ZoneDepot, type ZoneDepotRef } from "./components/ZoneDepot";
import { useApp } from "./etat";
import { EPREUVES } from "./lib/bareme";

const Projection = lazy(() => import("./projection/Projection"));

function BanniereErreur() {
  const { erreur, fermerErreur, suivi } = useApp();
  const message =
    erreur ??
    (suivi.actif && suivi.erreur
      ? {
          message: suivi.erreur,
          details: ["Le dernier classement valide reste affiché."],
        }
      : null);
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="pas-impression flex gap-3 rounded-2xl border border-bordeaux/30 bg-[#fdf1f3] px-5 py-4 text-sm"
        >
          <AlertOctagon size={18} className="mt-0.5 shrink-0 text-bordeaux" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-bordeaux">{message.message}</div>
            {message.details.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-encre">
                {message.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
            {erreur && (
              <div className="mt-2 text-encre-douce">
                Le classement affiché n'a pas été modifié.
              </div>
            )}
          </div>
          {erreur && (
            <button
              onClick={fermerErreur}
              className="bouton-icone h-8 w-8"
              aria-label="Fermer le message"
            >
              <X size={14} />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const { projection, classement, reglages, jeu } = useApp();
  const vide = jeu.source !== "fichier";
  const depot = useRef<ZoneDepotRef>(null);
  const classees = classement.candidates.filter((r) => r.rang !== null).length;
  const attente = classement.candidates.length - classees;

  return (
    <div className={reglages.sobre ? "sobre" : ""}>
      <div className={projection ? "hidden" : ""} aria-hidden={!!projection}>
        <EnTete onCharger={() => depot.current?.ouvrir()} />
        {!vide && <BandeLecture />}
        <main className="mx-auto max-w-[1500px] space-y-8 px-5 pb-20 pt-6 lg:px-8">
          <div
            className={
              vide
                ? "flex min-h-[calc(100vh-13rem)] flex-col justify-center gap-6"
                : ""
            }
          >
            <ZoneDepot ref={depot} />
            {vide && <BanniereErreur />}
          </div>
          {!vide && <BanniereErreur />}
          {!vide && (
            <>
              <div className="pas-impression">
                <Podium />
              </div>
              <div className="pas-impression grid gap-8 xl:grid-cols-[minmax(0,1fr)_330px]">
                <section aria-label="Classement complet">
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="surtitre">Classement complet</div>
                      <div className="font-serif text-[1.35rem] font-bold">
                        {classees} classée{classees > 1 ? "s" : ""}
                        {attente > 0 && (
                          <span className="ml-2 font-sans text-sm font-medium text-encre-douce">
                            · {attente} en attente
                          </span>
                        )}
                      </div>
                    </div>
                    <BarreTri />
                  </div>
                  <div className="filet-or-gauche mb-1" />
                  <ListeClassement />
                </section>
                <aside className="space-y-5">
                  <PanneauControle />
                  <section className="rounded-2xl border border-filet px-5 py-4 text-[0.78rem] leading-relaxed text-encre-douce">
                    <div className="surtitre mb-2">Méthode de calcul</div>
                    <p>
                      Chaque juré : Comité /76 +{" "}
                      {EPREUVES.map((e) => `${e.court} /${e.max}`).join(" + ")}{" "}
                      = /200, compté seulement si ses 4 notes sont saisies.
                    </p>
                    <p className="mt-1.5">
                      Moyenne /200 = moyenne des jurés actifs. Égalité :
                      départage au N° de passage. Les formules du classeur sont
                      ignorées, tout est recalculé.
                    </p>
                  </section>
                </aside>
              </div>
            </>
          )}
        </main>
        <FicheCandidate />
        {!vide && <TableImpression />}
      </div>
      {projection && (
        <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
          <Projection />
        </Suspense>
      )}
      <FpsMetre sombre={!!projection} />
    </div>
  );
}
