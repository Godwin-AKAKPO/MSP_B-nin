/**
 * Génère des sons de REMPLACEMENT (synthèse, libres de droits) dans public/sounds/.
 * Remplacez-les par des enregistrements professionnels en gardant les mêmes noms
 * (roulement, souffle, impact, applaudissements, coeur ; .mp3 ou .wav).
 * Usage : node scripts/generer-sons.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const TAUX = 22050;
let graine = 12345;
const alea = () => ((graine = (graine * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;

function wav(nom, echantillons) {
  const n = echantillons.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(TAUX, 24); buf.writeUInt32LE(TAUX * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  let max = 0;
  for (const v of echantillons) max = Math.max(max, Math.abs(v));
  const k = max > 0 ? 0.89 / max : 1;
  echantillons.forEach((v, i) => buf.writeInt16LE(Math.round(v * k * 32767), 44 + i * 2));
  writeFileSync(`public/sounds/${nom}.wav`, buf);
  console.log(`public/sounds/${nom}.wav  ${(n / TAUX).toFixed(2)} s`);
}

const piste = (s) => new Float32Array(Math.round(s * TAUX));
/** Passe-bas à un pôle. */
const passeBas = (x, a) => { let y = 0; return x.map((v) => (y += a * (v - y))); };

// Roulement de tambour : frappes de caisse claire rapides, boucle régulière de 2 s.
{
  const x = piste(2);
  const cadence = 26;
  for (let f = 0; f < 2 * cadence; f++) {
    const debut = Math.round((f / cadence) * TAUX);
    const force = 0.75 + 0.25 * Math.sin(f * 1.7);
    for (let i = 0; i < 900 && debut + i < x.length; i++) x[debut + i] += alea() * Math.exp(-i / 160) * force;
  }
  wav('roulement', passeBas(x, 0.55));
}
// Souffle : bruit filtré qui enfle puis retombe.
{
  const x = piste(1.6);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / x.length;
    const env = Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2;
    y += (0.02 + 0.25 * t) * (alea() - y);
    x[i] = y * env;
  }
  wav('souffle', x);
}
// Impact : grosse caisse grave + claquement + scintillement.
{
  const x = piste(2.2);
  for (let i = 0; i < x.length; i++) {
    const t = i / TAUX;
    const f = 48 + 60 * Math.exp(-t * 18);
    x[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 3.2) * 1.0
      + alea() * Math.exp(-t * 40) * 0.6
      + [1568, 2093, 2637, 3136].reduce((s, h, k) => s + Math.sin(2 * Math.PI * h * t + k) * Math.exp(-t * (2.5 + k)) * 0.06, 0);
  }
  wav('impact', x);
}
// Applaudissements : nombreuses claques courtes, densité qui monte puis s'éteint.
{
  const x = piste(6);
  for (let c = 0; c < 2600; c++) {
    const t = Math.abs(alea()) ** 0.8 * 5.6;
    const debut = Math.round(t * TAUX);
    const env = t < 0.6 ? t / 0.6 : t > 4.4 ? Math.max(0, (5.6 - t) / 1.2) : 1;
    const amp = (0.4 + 0.6 * Math.abs(alea())) * env;
    const duree = 220 + Math.round(Math.abs(alea()) * 200);
    for (let i = 0; i < duree && debut + i < x.length; i++) x[debut + i] += alea() * Math.exp(-i / 45) * amp;
  }
  const hp = passeBas(x, 0.15);
  wav('applaudissements', x.map((v, i) => v - hp[i] * 0.8));
}
// Battement de cœur : « lub-dub » grave, boucle de 1,05 s.
{
  const x = piste(1.05);
  for (const [debutS, amp] of [[0, 1], [0.26, 0.7]]) {
    const debut = Math.round(debutS * TAUX);
    for (let i = 0; i < TAUX * 0.25; i++) {
      const t = i / TAUX;
      x[debut + i] += Math.sin(2 * Math.PI * (42 + 30 * Math.exp(-t * 30)) * t) * Math.exp(-t * 16) * amp;
    }
  }
  wav('coeur', x);
}
