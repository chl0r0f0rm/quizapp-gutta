// Samler sidene og sangene i dist/ for Cloudflare. Kjøres av seg selv av wrangler.
import { cpSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sjekkSporsmal } from './lib/spill.mjs';
import { genserSvg } from './lib/genser.mjs';

const ROT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROT, 'dist');
const MAKS = 25 * 1024 * 1024; // Cloudflares grense per fil

sjekkSporsmal(JSON.parse(readFileSync(path.join(ROT, 'sporsmal.json'), 'utf8')));

rmSync(DIST, { recursive: true, force: true });
cpSync(path.join(ROT, 'public'), DIST, { recursive: true });
copyFileSync(path.join(DIST, 'deltaker.html'), path.join(DIST, 'index.html'));
writeFileSync(path.join(DIST, 'genser.svg'), genserSvg());

mkdirSync(path.join(DIST, 'musikk'));
const sanger = readdirSync(ROT).filter((f) => /\.(wav|mp3|m4a|ogg|flac)$/i.test(f)).sort().filter((f) => {
  if (statSync(path.join(ROT, f)).size <= MAKS) return true;
  console.warn(`Hopper over «${f}»: Cloudflare tar bare filer opptil 25 MB. Lagre den som mp3.`);
  return false;
});
for (const f of sanger) copyFileSync(path.join(ROT, f), path.join(DIST, 'musikk', f));
writeFileSync(path.join(DIST, 'musikk.json'), JSON.stringify(sanger));
// Sangene er store, så TV-en skal slippe å laste dem på nytt for hver runde i ringen.
writeFileSync(path.join(DIST, '_headers'), '/musikk/*\n  Cache-Control: private, max-age=86400\n');
console.log(`dist/ er klar med ${sanger.length} sanger.`);
