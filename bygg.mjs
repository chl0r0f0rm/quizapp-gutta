// Samler sidene og sangene i dist/ for Cloudflare. Kjøres av seg selv av wrangler.
import { cpSync, copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sjekkSporsmal } from './lib/spill.mjs';
import { genserSvg } from './lib/genser.mjs';
import { lydfiler } from './lib/lydfiler.mjs';

const ROT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROT, 'dist');
const MAKS = 25 * 1024 * 1024; // Cloudflares grense per fil

sjekkSporsmal(JSON.parse(readFileSync(path.join(ROT, 'sporsmal.json'), 'utf8')));

rmSync(DIST, { recursive: true, force: true });
cpSync(path.join(ROT, 'public'), DIST, { recursive: true });
copyFileSync(path.join(DIST, 'forside.html'), path.join(DIST, 'index.html'));
writeFileSync(path.join(DIST, 'genser.svg'), genserSvg());

// Kopierer lydfilene i en mappe til dist/<navn>/, med filnavnene i dist/<navn>.json.
function kopierLyder(fra, navn) {
  const filer = lydfiler(fra).filter((f) => {
    if (statSync(path.join(fra, f)).size <= MAKS) return true;
    console.warn(`Hopper over «${f}»: Cloudflare tar bare filer opptil 25 MB. Lagre den som mp3.`);
    return false;
  });
  mkdirSync(path.join(DIST, navn));
  for (const f of filer) copyFileSync(path.join(fra, f), path.join(DIST, navn, f));
  writeFileSync(path.join(DIST, `${navn}.json`), JSON.stringify(filer));
  return filer.length;
}
const sanger = kopierLyder(path.join(ROT, 'musikk'), 'musikk');
const laglyder = kopierLyder(path.join(ROT, 'team_sounds'), 'team_sounds');
// Sangene er store, så TV-en skal slippe å laste dem på nytt for hver runde i ringen.
// Bakgrunnene er like på alle sidene, og skal ligge klare når neste side åpnes.
writeFileSync(path.join(DIST, '_headers'), `${['musikk', 'team_sounds'].map((n) => `/${n}/*\n  Cache-Control: private, max-age=86400\n`).join('')}/*.svg\n  Cache-Control: public, max-age=3600, stale-while-revalidate=604800\n`);
console.log(`dist/ er klar med ${sanger} sanger og ${laglyder} egne laglyder.`);
