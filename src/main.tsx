import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Polices embarquées (fonctionnent hors ligne le jour J).
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/bodoni-moda/400.css';
import '@fontsource/bodoni-moda/400-italic.css';
import '@fontsource/bodoni-moda/700.css';
import '@fontsource/bodoni-moda/900.css';
import './index.css';
import App from './App';
import { FournisseurApp } from './etat';
import { chargerGotham } from './lib/polices';
import Regie from './regie/Regie';

chargerGotham();

// Routage minimal : « #/regie » ouvre l'écran régie (fenêtre séparée).
const regie = location.hash.startsWith('#/regie');
document.title = regie ? 'Régie · Miss Politique Bénin 3' : 'Classement · Miss Politique Bénin 3';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {regie ? (
      <Regie />
    ) : (
      <FournisseurApp>
        <App />
      </FournisseurApp>
    )}
  </StrictMode>,
);
