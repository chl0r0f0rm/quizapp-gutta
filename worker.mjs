// Cloudflare-utgaven. Sidene og sangene ligger som faste filer (se bygg.mjs), bare /api kommer hit.
// Hele quizen lever i minnet til ett Durable Object, så alle skjermene snakker med den samme.
import { DurableObject } from 'cloudflare:workers';
import alleSporsmal from './sporsmal.json';
import { Quiz, STROMHODER, raskeRegler, tolk, tolkKode } from './lib/quiz.mjs';

const json = (kode, data) => Response.json(data, { status: kode, headers: { 'cache-control': 'no-store' } });

export class QuizRom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.quiz = new Quiz({
      hentSporsmal: () => alleSporsmal, // sjekket av bygg.mjs
      hostet: true,
      regler: raskeRegler(Number(env.QUIZ_FART)),
      adresser: (vert) => (vert ? [vert] : []),
    });
  }

  async fetch(req) {
    const url = new URL(req.url);
    const sti = url.pathname.slice('/api/'.length);
    const kode = tolkKode(req.headers.get('x-vertskode')) ?? url.searchParams.get('kode')?.trim();
    const fasitkode = this.env.VERTSKODE?.trim() ?? '';
    const erVert = fasitkode.length >= 10 && kode === fasitkode;
    const kodefeil = !fasitkode ? 'Quizen finner ingen VERTSKODE. Legg den inn under Settings → Variables and Secrets på selve Worker-en i Cloudflare, ikke under Build.'
      : fasitkode.length < 10 ? 'VERTSKODE i Cloudflare er for kort. Den må ha minst 10 tegn.' : null;
    try {
      if (req.method === 'POST') return json(...await this.quiz.trykk(sti, erVert, async () => tolk(req.headers.get('content-type'), await req.text())));
      if (req.method !== 'GET') return json(405, { feil: 'Nei asså.' });
      if (sti === 'info') return json(200, this.quiz.info(erVert, url.origin, kodefeil));
      if (sti === 'strom') {
        const gm = url.searchParams.get('rolle') === 'gm';
        if (gm && !erVert) return json(403, { feil: 'Feil vertskode.' });
        return this.strom(req, { id: url.searchParams.get('id') || undefined, gm, vert: url.origin });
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
            if (c.desiredSize < -40) lukk(c);
            else c.enqueue(koder.encode(s));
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
    return env.QUIZ.get(env.QUIZ.idFromName('gutta')).fetch(req);
  },
};
