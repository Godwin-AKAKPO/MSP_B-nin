/**
 * Polices : Gotham est chargée seulement si ses fichiers existent dans public/fonts/
 * (licence commerciale : non fournie). Sinon Montserrat (embarquée, fonctionne hors ligne).
 * Fichiers recherchés : Gotham-Book, Gotham-Medium, Gotham-Bold (.woff2, .woff ou .otf).
 */
const GRAISSES: [string, string][] = [
  ['Gotham-Book', '400'],
  ['Gotham-Medium', '500'],
  ['Gotham-Bold', '700'],
];
const EXTENSIONS = ['woff2', 'woff', 'otf'];

async function existe(url: string) {
  try {
    const r = await fetch(url, { method: 'HEAD' });
    return r.ok && !(r.headers.get('content-type') ?? '').includes('text/html');
  } catch {
    return false;
  }
}

export async function chargerGotham() {
  for (const [nom, poids] of GRAISSES) {
    for (const ext of EXTENSIONS) {
      const url = `fonts/${nom}.${ext}`;
      if (await existe(url)) {
        try {
          const f = new FontFace('Gotham', `url(${url})`, { weight: poids });
          await f.load();
          document.fonts.add(f);
        } catch {
          /* fichier illisible : on reste sur Montserrat */
        }
        break;
      }
    }
  }
}

/** Précharge les graisses utilisées en projection pour éviter tout saut de police pendant le spectacle. */
export function prechargerPolicesProjection() {
  const specs = ['700 100px "Bodoni Moda"', '900 100px "Bodoni Moda"', 'italic 400 100px "Bodoni Moda"', '600 40px Montserrat', '700 40px Montserrat', '500 20px Montserrat'];
  return Promise.all(specs.map((s) => document.fonts.load(s).catch(() => undefined)));
}

/** Précharge des images (logo, affiche) ; renvoie celles qui existent. */
export function prechargerImage(src: string): Promise<boolean> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(true);
    img.onerror = () => ok(false);
    img.src = src;
  });
}
