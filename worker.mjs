// Cloudflare-utgaven. Sidene og sangene ligger som faste filer (se bygg.mjs), bare /api kommer hit.
// Hvert rom er sitt eget Durable Object, så alle skjermene i rommet snakker med den samme quizen.
import { DurableObject } from 'cloudflare:workers';
import alleSporsmal from './sporsmal.json';
import egneLyder from './dist/team_sounds.json'; // lages av bygg.mjs
import { Quiz, STROMHODER, raskeRegler, tolk } from './lib/quiz.mjs';
import { rensUtseende } from './lib/spill.mjs';
import { BORTE, ROMTID, eierAv, erProve, nyNokkel, nyRomkode, rensRom, ventMedStenging } from './lib/rom.mjs';
import { oppsummer, romTall, tellOpp } from './lib/statistikk.mjs';

const json = (kode, data) => Response.json(data, { status: kode, headers: { 'cache-control': 'no-store' } });

export class QuizRom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rom = null; // { kode, nokkel, eier, utseende, opprettet }: ligger også i lageret, så rommet overlever at objektet startes på nytt
    this.quiz = null;
    this.stengt = false;
    this.levetid = Number(env.QUIZ_ROMTID) || ROMTID; // kortere til testing
  }

  // Gir false når koden er i bruk.
  async lagRom(kode, nokkel, eier, utseende) {
    if (await this.ctx.storage.get('rom')) return false;
    const rom = { kode, nokkel, eier, utseende, opprettet: Date.now() };
    await this.ctx.storage.put('rom', rom);
    await this.ctx.storage.setAlarm(rom.opprettet + this.levetid);
    this.stengt = false;
    return true;
  }

  async hentRom() {
    const rom = this.rom ?? await this.ctx.storage.get('rom');
    if (!rom || this.stengt) return null;
    this.rom = rom;
    // Egne spørsmål ligger i et fast objekt for hver gamemaster, så de er der også i neste rom og neste versjon.
    const bank = () => this.env.QUIZ.get(this.env.QUIZ.idFromName(`bank:${rom.eier}`));
    if (this.quiz) return rom;
    this.quiz = new Quiz({
      hentSporsmal: () => alleSporsmal, // sjekket av bygg.mjs
      lager: { les: () => bank().bankLes(), leggTil: (s) => bank().bankLeggTil(s), slett: (id) => bank().bankSlett(id) },
      egneLyder,
      hostet: true,
      regler: raskeRegler(Number(this.env.QUIZ_FART)),
      adresser: (vert) => (vert ? [vert] : []),
      rom: rom.kode,
      vedSteng: () => this.slettRom(),
      ...(!erProve(rom.eier) && { tell: (endringer) => statistikk(this.env).tell(endringer) }),
    });
    if (rom.utseende) this.quiz.spill.settUtseende(rom.utseende); // valgt på forsiden
    return rom;
  }

  async slettRom() {
    this.stengt = true;
    this.rom = this.quiz = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  // Tida er ute.
  async alarm() {
    const rom = await this.hentRom();
    if (!rom) return;
    const vent = ventMedStenging(this.quiz, rom.opprettet, this.levetid);
    if (vent) return void await this.ctx.storage.setAlarm(Date.now() + vent);
    this.quiz.steng();
    await this.slettRom();
  }

  // Spørsmålsbanken. Kalles bare fra de andre objektene, aldri utenfra.
  // Et gammelt objekt kan leve videre etter en deploy, så disse tre må virke likt i alle versjoner.
  async bankLes() {
    return [...(await this.ctx.storage.list({ prefix: 's:' })).values()];
  }

  async bankLeggTil(s) {
    await this.ctx.storage.put(`s:${s.id}`, s);
  }

  async bankSlett(id) {
    await this.ctx.storage.delete(`s:${id}`);
  }

  // Statistikken ligger i et fast objekt for alle rommene. Tallene holdes i minnet, så siden kan åpnes uten å lese lageret hver gang.
  // Kalles også bare fra de andre objektene, og må som banken virke likt i alle versjoner.
  tellere() {
    this.tall ??= this.ctx.storage.list().then((alle) => Object.fromEntries(alle)).catch((e) => { this.tall = null; throw e; });
    return this.tall;
  }

  async tell(endringer) {
    const tall = await this.tellere();
    const nye = tellOpp(tall, endringer);
    Object.assign(tall, nye);
    await this.ctx.storage.put(nye);
  }

  async fetch(req) {
    const url = new URL(req.url);
    const sti = url.pathname.slice('/api/'.length);
    try {
      const rom = await this.hentRom();
      if (!rom) return json(404, BORTE);
      // Strømmen kan ikke sende hoder, så der står nøkkelen i adressen.
      const erVert = (req.headers.get('x-romnokkel') ?? url.searchParams.get('nokkel')) === rom.nokkel;
      if (req.method === 'POST') return json(...await this.quiz.trykk(sti, erVert, async () => tolk(req.headers.get('content-type'), await req.text())));
      if (req.method !== 'GET') return json(405, { feil: 'Nei asså.' });
      if (sti === 'info') return json(200, await this.quiz.info(erVert, url.origin));
      if (sti === 'strom' || sti === 'tilstand') {
        const gm = url.searchParams.get('rolle') === 'gm';
        if (gm && !erVert) return json(403, { feil: 'Bare gamemaster kan se dette.' });
        const skjerm = { id: url.searchParams.get('id') || undefined, gm, vert: url.origin, side: url.searchParams.get('side'), inngang: url.searchParams.get('rolle') === 'inngang' };
        return sti === 'strom' ? this.strom(req, skjerm) : json(200, this.quiz.tilstand(skjerm));
      }
      return json(404, { feil: 'Finnes ikke.' });
    } catch (e) {
      return json(400, { feil: e.message });
    }
  }

  strom(req, skjerm) {
    const koder = new TextEncoder();
    let fra = () => {};
    let aapen = true;
    let ko = 0; // plassen i køen sist vi skrev
    let lest = Date.now(); // sist skjermen leste noe
    const lukk = (c) => {
      aapen = false;
      fra();
      try { c?.close(); } catch { /* alt lukket */ }
    };
    const kropp = new ReadableStream({
      start: (c) => {
        fra = this.quiz.koble({
          ...skjerm,
          lukk: () => lukk(c),
          skriv: (s) => {
            if (!aapen) return;
            // Leser ikke skjermen lenger, er den borte selv om nettet ikke har sagt fra.
            // Svarer 60 på en gang, kan køen bli lang et øyeblikk uten at noe er galt.
            if (c.desiredSize > ko || c.desiredSize >= 0) lest = Date.now();
            if (c.desiredSize < -500 || (c.desiredSize < -40 && Date.now() - lest > 8000)) return lukk(c);
            try { c.enqueue(koder.encode(s)); ko = c.desiredSize; } catch { lukk(c); }
          },
        });
        req.signal.addEventListener('abort', () => lukk(c));
      },
      cancel: () => lukk(),
    });
    return new Response(kropp, { headers: STROMHODER });
  }
}

// Hver versjon får sine egne objekter. De gamle kan leve videre lenge etter en deploy, med gammel kode.
const romobjekt = (env, kode) => env.QUIZ.get(env.QUIZ.idFromName(`rom:${env.VERSJON.id}:${kode}`));
const statistikk = (env) => env.QUIZ.get(env.QUIZ.idFromName('statistikk')); // det samme i alle versjoner

async function lagRom(req, env, ctx) {
  const { vertsid, utseende } = tolk(req.headers.get('content-type'), await req.text());
  const rent = utseende && rensUtseende(utseende);
  const eier = await eierAv(vertsid);
  const nokkel = nyNokkel();
  for (let i = 0; i < 8; i++) {
    const rom = nyRomkode();
    if (!await romobjekt(env, rom).lagRom(rom, nokkel, eier, rent)) continue;
    if (!erProve(eier)) ctx.waitUntil(statistikk(env).tell(romTall()).catch((e) => console.error('Får ikke talt rommet:', e.message)));
    return { rom, nokkel };
  }
  throw new Error('Fant ingen ledig romkode. Prøv igjen.');
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) {
      // /ELG7 er mobilsiden til rommet. Resten er faste filer.
      return env.ASSETS.fetch(rensRom(url.pathname.slice(1)) ? new Request(new URL('/deltaker', url), req) : req);
    }
    if (url.pathname === '/api/rom' && req.method === 'POST') {
      try { return json(200, await lagRom(req, env, ctx)); } catch (e) { return json(400, { feil: e.message }); }
    }
    if (url.pathname === '/api/statistikk' && req.method === 'GET') return json(200, oppsummer(await statistikk(env).tellere(), alleSporsmal));
    const kode = rensRom(url.searchParams.get('rom'));
    return kode ? romobjekt(env, kode).fetch(req) : json(404, BORTE);
  },
};
