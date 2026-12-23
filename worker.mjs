// Cloudflare-utgaven. Sidene og sangene ligger som faste filer (se bygg.mjs), bare /api kommer hit.
// Hele quizen lever i minnet til ett Durable Object, så alle skjermene snakker med den samme.
import { DurableObject } from 'cloudflare:workers';
import alleSporsmal from './sporsmal.json';
import egneLyder from './dist/team_sounds.json'; // lages av bygg.mjs
import { Quiz, STROMHODER, raskeRegler, tolk, tolkKode } from './lib/quiz.mjs';

// Koden sjekkes i selve Worker-en, for et Durable Object kan henge igjen med gamle innstillinger.
// Svaret sendes videre i dette hodet, som alltid skrives over så ingen utenfra kan sette det selv.
const VERT = 'x-er-vert';
const FEIL = 'x-kodefeil';
function sjekkKode(req, env) {
  const riktig = env.VERTSKODE?.trim() ?? '';
  if (!riktig) return { feil: 'mangler' };
  if (riktig.length < 10) return { feil: 'kort' };
  const kode = tolkKode(req.headers.get('x-vertskode')) ?? new URL(req.url).searchParams.get('kode')?.trim();
  return { ok: kode === riktig };
}
const KODEFEIL = {
  mangler: 'Quizen finner ingen VERTSKODE. Legg den inn som Secret under Settings → Variables and Secrets i Cloudflare, og trykk Deploy.',
  kort: 'VERTSKODE i Cloudflare er for kort. Den må ha minst 10 tegn.',
};

const json = (kode, data) => Response.json(data, { status: kode, headers: { 'cache-control': 'no-store' } });

export class QuizRom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Quizen får nytt objekt for hver versjon, men gamemasters egne spørsmål bor i ett fast objekt som aldri byttes.
    const bank = () => env.QUIZ.get(env.QUIZ.idFromName('sporsmalsbank'));
    this.quiz = new Quiz({
      hentSporsmal: () => alleSporsmal, // sjekket av bygg.mjs
      lager: { les: () => bank().bankLes(), leggTil: (s) => bank().bankLeggTil(s), slett: (id) => bank().bankSlett(id) },
      egneLyder,
      hostet: true,
      regler: raskeRegler(Number(env.QUIZ_FART)),
      adresser: (vert) => (vert ? [vert] : []),
    });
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

  async fetch(req) {
    const url = new URL(req.url);
    const sti = url.pathname.slice('/api/'.length);
    const erVert = req.headers.get(VERT) === '1';
    try {
      if (req.method === 'POST') return json(...await this.quiz.trykk(sti, erVert, async () => tolk(req.headers.get('content-type'), await req.text())));
      if (req.method !== 'GET') return json(405, { feil: 'Nei asså.' });
      if (sti === 'info') return json(200, await this.quiz.info(erVert, url.origin, KODEFEIL[req.headers.get(FEIL)]));
      if (sti === 'strom' || sti === 'tilstand') {
        const gm = url.searchParams.get('rolle') === 'gm';
        if (gm && !erVert) return json(403, { feil: 'Feil vertskode.' });
        const skjerm = { id: url.searchParams.get('id') || undefined, gm, vert: url.origin, side: url.searchParams.get('side') };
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
    const lukk = (c) => {
      aapen = false;
      fra();
      try { c?.close(); } catch { /* alt lukket */ }
    };
    const kropp = new ReadableStream({
      start: (c) => {
        fra = this.quiz.koble({
          ...skjerm,
          skriv: (s) => {
            if (!aapen) return;
            // Leser ikke skjermen lenger, er den borte selv om nettet ikke har sagt fra.
            if (c.desiredSize < -40) return lukk(c);
            try { c.enqueue(koder.encode(s)); } catch { lukk(c); }
          },
        });
        req.signal.addEventListener('abort', () => lukk(c));
      },
      cancel: () => lukk(),
    });
    return new Response(kropp, { headers: STROMHODER });
  }
}

export default {
  fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const { ok, feil } = sjekkKode(req, env);
    const videre = new Request(req);
    videre.headers.set(VERT, ok ? '1' : '0');
    videre.headers.set(FEIL, feil ?? '');
    // Hver versjon får sitt eget objekt. Det gamle kan leve videre lenge etter en deploy, med gammel kode.
    return env.QUIZ.get(env.QUIZ.idFromName(env.VERSJON.id)).fetch(videre);
  },
};
