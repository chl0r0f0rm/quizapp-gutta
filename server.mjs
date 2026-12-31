// Kvisster: alle lag svarer på mobilen, TV-en viser showet. Start med: node server.mjs
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sjekkSporsmal } from './lib/spill.mjs';
import { Quiz, STROMHODER, raskeRegler, tolk } from './lib/quiz.mjs';
import { BORTE, ROMTID, eierAv, erProve, nyNokkel, nyRomkode, rensRom, ventMedStenging } from './lib/rom.mjs';
import { oppsummer, romTall, tellOpp } from './lib/statistikk.mjs';
import { genserSvg } from './lib/genser.mjs';
import { lydfiler, lydtype } from './lib/lydfiler.mjs';

const ROT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
// HOSTET=1 når quizen ligger på nett. Da er serveren bak en mellomtjener, og hver gamemaster har sine egne spørsmål.
const HOSTET = process.env.HOSTET === '1';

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
// Statistikken ligger ved siden av dem igjen, så den som prøver noe med en annen fil for spørsmålene, ikke teller med.
const STATISTIKK = path.join(path.dirname(path.resolve(EGNE)), 'statistikk.json');
// Windows nekter av og til et øyeblikk, når noe annet holder i fila. Da prøver vi igjen.
async function byttUt(fra, til) {
  for (let i = 1; ; i++) {
    try { return await rename(fra, til); } catch (e) {
      if (i === 10 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
      await new Promise((r) => setTimeout(r, i * 20));
    }
  }
}
function lagerfil(fil, tom) {
  let skriver = Promise.resolve(); // én endring om gangen
  return {
    async les() {
      try { return JSON.parse(await readFile(fil, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return tom; throw e; }
    },
    endre(f) {
      const ferdig = skriver.then(async () => {
        await writeFile(`${fil}.ny`, JSON.stringify(f(await this.les()), null, 2));
        await byttUt(`${fil}.ny`, fil); // slik at et strømbrudd ikke etterlater en halv fil
      });
      skriver = ferdig.catch(() => {});
      return ferdig;
    },
  };
}
const lager = lagerfil(EGNE, []);
const tellere = lagerfil(STATISTIKK, {});
const tell = (endringer) => tellere.endre((tall) => ({ ...tall, ...tellOpp(tall, endringer) }));
// På laptopen deler alle rommene spørsmålene (eier er undefined). På nett ser hver gamemaster bare sine egne.
const lagerFor = (eier) => ({
  les: async () => (await lager.les()).filter((s) => s.eier === eier),
  leggTil: (s) => lager.endre((alle) => [...alle, eier ? { ...s, eier } : s]),
  slett: (id) => lager.endre((alle) => alle.filter((s) => s.id !== id || s.eier !== eier)),
});

// ---------- rommene ----------
// QUIZ_FART under 1 gir kortere klokker, og QUIZ_ROMTID (ms) kortere levetid. Begge er til testing.
const LEVETID = Number(process.env.QUIZ_ROMTID) || ROMTID;
const MAKS_ROM = 50;
const rommene = new Map(); // romkode -> { quiz, nokkel, opprettet, klokke }

function lagRom(eier, utseende) {
  if (rommene.size >= MAKS_ROM) throw new Error('Det er for mange åpne rom akkurat nå. Prøv igjen senere.');
  let kode;
  do kode = nyRomkode(); while (rommene.has(kode));
  const rom = { nokkel: nyNokkel(), opprettet: Date.now() };
  const fjern = () => { clearTimeout(rom.klokke); rommene.delete(kode); };
  rom.quiz = new Quiz({ hentSporsmal, lager: lagerFor(eier), egneLyder: lydfiler(LYDMAPPER.team_sounds), adresser, hostet: HOSTET, regler: raskeRegler(Number(process.env.QUIZ_FART)), rom: kode, vedSteng: fjern, ...(!erProve(eier) && { tell }) });
  if (utseende) rom.quiz.spill.settUtseende(utseende); // valgt på forsiden
  const utlop = () => {
    const vent = ventMedStenging(rom.quiz, rom.opprettet, LEVETID);
    if (vent) { rom.klokke = setTimeout(utlop, vent); return; }
    fjern();
    rom.quiz.steng();
  };
  rom.klokke = setTimeout(utlop, LEVETID);
  rommene.set(kode, rom);
  if (!erProve(eier)) tell(romTall()).catch((e) => console.error('Får ikke talt rommet:', e.message));
  return { rom: kode, nokkel: rom.nokkel };
}

const TYPER = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const GENSER = genserSvg();
const MONSTER = 'public, max-age=3600, stale-while-revalidate=604800'; // bakgrunnene er like på alle sidene, og skal ligge klare. Samme som i bygg.mjs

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

// Alt under /api/ som gjelder ett rom.
async function api(req, res, url, quiz, erVert) {
  const sti = url.pathname.slice('/api/'.length);
  if (req.method === 'POST') {
    const [kode, svar] = await quiz.trykk(sti, erVert, () => lesKropp(req));
    return json(res, kode, svar);
  }
  if (req.method !== 'GET') return json(res, 405, { feil: 'Nei asså.' });
  if (sti === 'info') return json(res, 200, await quiz.info(erVert, req.headers.host));
  if (sti !== 'strom' && sti !== 'tilstand') return json(res, 404, { feil: 'Finnes ikke.' });
  const rolle = url.searchParams.get('rolle');
  if (rolle === 'gm' && !erVert) return json(res, 403, { feil: 'Bare gamemaster kan se dette.' });
  const skjerm = { id: url.searchParams.get('id') || undefined, gm: rolle === 'gm', vert: req.headers.host, side: url.searchParams.get('side'), inngang: rolle === 'inngang' };
  if (sti === 'tilstand') return json(res, 200, quiz.tilstand(skjerm));
  res.writeHead(200, { ...STROMHODER, connection: 'keep-alive' });
  req.socket.setNoDelay(true);
  req.socket.setKeepAlive(true, 10000); // så vi merker det når en mobil er borte
  // Hoper det seg opp, er skjermen borte selv om nettet ikke har sagt fra.
  const skriv = (s) => { if (res.writableLength > 1e6) res.destroy(); else res.write(s); };
  res.on('close', quiz.koble({ ...skjerm, skriv, lukk: () => res.end() }));
}

const SIDER = { '/': 'forside.html', '/tv': 'tv.html', '/gm': 'gm.html', '/sporsmal': 'sporsmal.html', '/regler': 'regler.html', '/veiledning': 'veiledning.html', '/statistikk': 'statistikk.html' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const sti = url.pathname;
  try {
    if (sti === '/api/rom' && req.method === 'POST') {
      const { vertsid, utseende } = await lesKropp(req);
      return json(res, 200, lagRom(HOSTET ? await eierAv(vertsid) : undefined, utseende));
    }
    if (sti === '/api/statistikk' && req.method === 'GET') return json(res, 200, oppsummer(await tellere.les(), hentSporsmal()));
    if (sti.startsWith('/api/')) {
      const rom = rommene.get(rensRom(url.searchParams.get('rom')));
      if (!rom) return json(res, 404, BORTE);
      // Strømmen kan ikke sende hoder, så der står nøkkelen i adressen.
      return await api(req, res, url, rom.quiz, (req.headers['x-romnokkel'] ?? url.searchParams.get('nokkel')) === rom.nokkel);
    }
    if (req.method !== 'GET') return json(res, 405, { feil: 'Nei asså.' });

    if (sti === '/genser.svg') {
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': MONSTER });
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
    const fil = rensRom(sti.slice(1)) ? 'deltaker.html' : SIDER[sti] ?? sti.slice(1); // /ELG7 er mobilsiden til rommet
    const full = path.join(ROT, 'public', path.normalize(decodeURIComponent(fil)));
    const type = TYPER[path.extname(full)];
    if (!full.startsWith(path.join(ROT, 'public') + path.sep) || !type) return json(res, 404, { feil: 'Finnes ikke.' });
    const innhold = await readFile(full);
    res.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'cache-control': type === TYPER['.svg'] ? MONSTER : 'no-cache' });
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
    console.log(`Quizen kjører på port ${PORT}. Lag et rom på forsiden.`);
    return;
  }
  const mobil = adresser();
  console.log(`
  KVISSTER
  1. Åpne http://localhost:${PORT} og trykk «Lag et rom». Da er du gamemaster.
  2. Åpne storskjermen derfra og dra den over på TV-en.
  3. Deltakerne skanner koden på TV-en, eller går til ${mobil.join('  eller  ') || '(fant ikke noe nettverk)'}

  Avslutt med Ctrl+C.
`);
});
