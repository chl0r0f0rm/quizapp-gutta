// Julequiz for gutta: alle lag svarer på mobilen, TV-en viser showet. Start med: node server.mjs
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { randomBytes, randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sjekkSporsmal } from './lib/spill.mjs';
import { Quiz, STROMHODER, raskeRegler, tolk, tolkKode } from './lib/quiz.mjs';
import { genserSvg } from './lib/genser.mjs';
import { lydfiler, lydtype } from './lib/lydfiler.mjs';

const ROT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
// HOSTET=1 når quizen ligger på nett. Da må gamemaster alltid ha vertskoden, og den må være lang.
const HOSTET = process.env.HOSTET === '1';
const VERTSKODE = process.env.VERTSKODE || (HOSTET ? randomBytes(9).toString('base64url') : String(randomInt(1000, 10000)));
if (HOSTET && VERTSKODE.length < 10) {
  console.error('Kan ikke starte: VERTSKODE må ha minst 10 tegn når quizen ligger på nett.');
  process.exit(1);
}

const hentSporsmal = () => sjekkSporsmal(JSON.parse(readFileSync(path.join(ROT, 'sporsmal.json'), 'utf8').replace(/^\uFEFF/, '')));
try {
  const k = hentSporsmal();
  console.log(`Fant ${k.reduce((n, x) => n + x.sporsmal.length, 0)} spørsmål i ${k.length} kategorier.`);
} catch (e) {
  console.error(`Kan ikke starte: ${e.message}`);
  process.exit(1);
}

// vert er adressen skjermen selv brukte, for på nett kjenner ikke serveren sin egen.
function adresser(vert) {
  if (process.env.QUIZ_URL) return [process.env.QUIZ_URL];
  if (HOSTET) return /^[a-z0-9.-]{1,80}(:\d+)?$/i.test(vert ?? '') ? [`https://${vert}`] : [];
  const funn = [];
  for (const [navn, liste] of Object.entries(os.networkInterfaces())) {
    for (const a of liste ?? []) {
      if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
      // Virtuelle kort og VPN er sjelden det mobilene står på, så de havner bakerst.
      const virtuell = /vethernet|virtual|vmware|wsl|docker|vpn|tunnel|tap|tailscale|zscaler/i.test(navn);
      funn.push({ url: `http://${a.address}:${PORT}`, vekt: (virtuell ? 10 : 0) + (a.address.startsWith('192.168.') ? 0 : 1) });
    }
  }
  return funn.sort((a, b) => a.vekt - b.vekt).map((f) => f.url);
}

// Sangene i musikk går etter hverandre på storskjermen. I team_sounds ligger egne laglyder.
const LYDMAPPER = { musikk: path.join(ROT, 'musikk'), team_sounds: path.join(ROT, 'team_sounds') };

// Spørsmålene gamemaster legger til selv, ligger i en egen fil ved siden av.
const EGNE = process.env.EGNE_SPORSMAL || path.join(ROT, 'egne-sporsmal.json');
let skriver = Promise.resolve(); // én endring om gangen
// Windows nekter av og til et øyeblikk, når noe annet holder i fila. Da prøver vi igjen.
async function byttUt(fra, til) {
  for (let i = 1; ; i++) {
    try { return await rename(fra, til); } catch (e) {
      if (i === 10 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
      await new Promise((r) => setTimeout(r, i * 20));
    }
  }
}
const lager = {
  async les() {
    try { return JSON.parse(await readFile(EGNE, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; }
  },
  endre(f) {
    const ferdig = skriver.then(async () => {
      await writeFile(`${EGNE}.ny`, JSON.stringify(f(await this.les()), null, 2));
      await byttUt(`${EGNE}.ny`, EGNE); // slik at et strømbrudd ikke etterlater en halv fil
    });
    skriver = ferdig.catch(() => {});
    return ferdig;
  },
  leggTil(s) { return this.endre((alle) => [...alle, s]); },
  slett(id) { return this.endre((alle) => alle.filter((s) => s.id !== id)); },
};

// QUIZ_FART under 1 gir kortere klokker, til testing.
const quiz = new Quiz({ hentSporsmal, lager, egneLyder: lydfiler(LYDMAPPER.team_sounds), adresser, hostet: HOSTET, regler: raskeRegler(Number(process.env.QUIZ_FART)) });

const TYPER = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const GENSER = genserSvg();

const json = (res, kode, data) => {
  res.writeHead(kode, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
};

async function lesKropp(req) {
  let s = '';
  for await (const bit of req) {
    s += bit;
    if (s.length > 4096) break; // tolk() sier fra
  }
  return tolk(req.headers['content-type'], s);
}

const erVert = (req, kode = tolkKode(req.headers['x-vertskode'])) => {
  if (HOSTET) return kode === VERTSKODE;
  // Bak en mellomtjener ser alle ut som denne maskinen. Da slipper ingen inn som gamemaster uten HOSTET.
  if (req.headers['x-forwarded-for'] || req.headers.forwarded) return false;
  const fra = req.socket.remoteAddress ?? '';
  return fra === '::1' || fra === '127.0.0.1' || fra === '::ffff:127.0.0.1' || kode === VERTSKODE;
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const sti = url.pathname;
  try {
    if (req.method === 'POST' && sti.startsWith('/api/')) {
      const [kode, svar] = await quiz.trykk(sti.slice('/api/'.length), erVert(req), () => lesKropp(req));
      return json(res, kode, svar);
    }
    if (req.method !== 'GET') return json(res, 405, { feil: 'Nei asså.' });

    if (sti === '/api/strom' || sti === '/api/tilstand') {
      const id = url.searchParams.get('id') || undefined;
      const gm = url.searchParams.get('rolle') === 'gm';
      if (gm && !erVert(req, url.searchParams.get('kode'))) return json(res, 403, { feil: 'Feil vertskode.' });
      const skjerm = { id, gm, vert: req.headers.host, side: url.searchParams.get('side') };
      if (sti === '/api/tilstand') return json(res, 200, quiz.tilstand(skjerm));
      res.writeHead(200, { ...STROMHODER, connection: 'keep-alive' });
      req.socket.setNoDelay(true);
      req.socket.setKeepAlive(true, 10000); // så vi merker det når en mobil er borte
      // Hoper det seg opp, er skjermen borte selv om nettet ikke har sagt fra.
      const skriv = (s) => { if (res.writableLength > 1e6) res.destroy(); else res.write(s); };
      res.on('close', quiz.koble({ ...skjerm, skriv }));
      return;
    }
    if (sti === '/api/info') return json(res, 200, await quiz.info(erVert(req), req.headers.host));
    if (sti === '/genser.svg') {
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'max-age=3600' });
      return res.end(GENSER);
    }
    if (sti === '/musikk.json') return json(res, 200, lydfiler(LYDMAPPER.musikk));
    const [, navn, onsket] = /^\/(musikk|team_sounds)\/(.+)$/.exec(sti) ?? [];
    if (navn) {
      const lyd = lydfiler(LYDMAPPER[navn]).find((f) => f === decodeURIComponent(onsket));
      if (!lyd) return json(res, 404, { feil: 'Finnes ikke.' });
      const innhold = await readFile(path.join(LYDMAPPER[navn], lyd));
      res.writeHead(200, { 'content-type': lydtype(lyd), 'cache-control': HOSTET ? 'private, max-age=86400' : 'no-cache' });
      return res.end(innhold);
    }
    const fil = { '/': 'deltaker.html', '/tv': 'tv.html', '/gm': 'gm.html', '/sporsmal': 'sporsmal.html', '/regler': 'regler.html' }[sti] ?? sti.slice(1);
    const full = path.join(ROT, 'public', path.normalize(decodeURIComponent(fil)));
    const type = TYPER[path.extname(full)];
    if (!full.startsWith(path.join(ROT, 'public') + path.sep) || !type) return json(res, 404, { feil: 'Finnes ikke.' });
    const innhold = await readFile(full);
    res.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-cache' });
    res.end(innhold);
  } catch (e) {
    if (res.headersSent) return res.end();
    json(res, e.code === 'ENOENT' ? 404 : 400, { feil: e.code === 'ENOENT' ? 'Finnes ikke.' : e.message });
  }
});

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} er opptatt. Kjører quizen allerede? Ellers: sett PORT til noe annet.` : e.message);
  process.exit(1);
});
server.listen(PORT, () => {
  if (HOSTET) {
    console.log(`Quizen kjører på port ${PORT}. Gamemaster: /gm${process.env.VERTSKODE ? '' : ` med vertskoden ${VERTSKODE}`}`);
    return;
  }
  const mobil = adresser();
  console.log(`
  JULEQUIZ FOR GUTTA
  1. Gamemaster (denne maskinen):  http://localhost:${PORT}/gm
     Gamemaster (annen maskin):    ${mobil[0] ?? 'http://<ip>:' + PORT}/gm?kode=${VERTSKODE}
  2. Storskjerm (TV-en):           ${mobil[0] ?? 'http://localhost:' + PORT}/tv
  3. Deltakere (samme nett):       ${mobil.join('  eller  ') || 'fant ikke noe nettverk'}

  Avslutt med Ctrl+C.
`);
});
