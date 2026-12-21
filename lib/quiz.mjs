// Det som er likt enten quizen kjører på laptopen (server.mjs) eller på Cloudflare (worker.mjs):
// hvilke trykk som finnes, hvem som får gjøre hva, og hva hver skjerm får tilsendt.
import { Spill } from './spill.mjs';
import { tilBrett } from './jeopardy.mjs';
import { qrSvg } from './qr.mjs';
import { medEgne, rensEget } from './egne.mjs';

export class Quiz {
  // lager tar vare på spørsmålene gamemaster legger til: { les(), leggTil(s), slett(id) }.
  // adresser(vert) gir adressene mobilene kan bruke. vert er adressen skjermen selv kom inn på.
  constructor({ hentSporsmal, lager, egneLyder, adresser, hostet, regler }) {
    this.lager = lager;
    this.egne = null; // hentes fra lageret første gang de trengs
    this.hentSporsmal = () => medEgne(hentSporsmal(), this.egne ?? []);
    this.adresser = adresser;
    this.hostet = hostet;
    this.skjermer = new Set(); // { skriv, id, gm, vert }
    this.valgtAdresse = null;
    this.spill = new Spill({ hentSporsmal: this.hentSporsmal, egneLyder, regler, vedEndring: () => [...this.skjermer].forEach((s) => this.sendTil(s)) });
    const spill = this.spill;
    this.spiller = {
      'bli-med': (d) => ({ id: spill.bliMed(d.navn, d.figur).id }),
      'velg-lyd': (d) => ({ laglyd: spill.velgLyd(d.id, d.nr) }),
      svar: (d) => ({ tatt: spill.svar(d.id, d.valg, d.tekst) }),
      'velg-rute': (d) => ({ tatt: spill.jeopardy?.velg(String(d.id), d.kategori, d.rad) ?? false }),
      buzz: (d) => ({ tatt: spill.jeopardy?.buzz(d.id, d.nr) ?? false }),
    };
    this.vert = {
      start: async (d) => {
        // Svarer ikke lageret, går quizen heller uten de egne spørsmålene enn å stå fast.
        await this.hentEgne().catch((e) => console.error('Får ikke hentet egne spørsmål:', e.message));
        spill.start(d.antall, d.kategorier, d.vanlige, d.jeopardy ? { skriv: d.jeopardy.skriv, form: d.jeopardy.form } : null);
      },
      'alle-sporsmal': () => this.alleSporsmal(),
      'nytt-sporsmal': (d) => this.leggTil(d),
      'slett-sporsmal': (d) => this.slett(d.id),
      videre: (d) => spill.videre(d.fase, d.nr),
      'velg-rute': (d) => ({ tatt: spill.jeopardy?.velg(null, d.kategori, d.rad) ?? false }),
      dom: (d) => spill.jeopardy?.dom(d.riktig, d.lag),
      'neste-velger': () => { if (spill.fase === 'brett') spill.jeopardy.nesteVelger(); spill.meld(); },
      resultat: () => { spill.jeopardy?.resultat(); spill.meld(); },
      avbryt: () => spill.avbryt(),
      fjern: (d) => spill.fjern(d.nr),
      poeng: (d) => spill.justerPoeng(d.nr, d.endring),
      lyd: (d) => spill.settLyd(d.paa),
      utseende: (d) => spill.settUtseende(d),
      adresse: (d) => {
        this.valgtAdresse = this.adresser()[d.nr] ?? null;
        spill.meld();
      },
    };
  }

  async hentEgne() {
    if (this.egne) return this.egne;
    // Spør flere samtidig, skal alle få den samme listen.
    this.henter ??= this.lager.les().finally(() => { this.henter = null; });
    const liste = await this.henter;
    return (this.egne ??= liste);
  }

  // Alt med fasit, til siden der gamemaster blar gjennom spørsmålene.
  async alleSporsmal() {
    let lagerfeil = false;
    await this.hentEgne().catch((e) => { lagerfeil = true; console.error('Får ikke hentet egne spørsmål:', e.message); });
    return { kategorier: this.hentSporsmal(), lagerfeil, quiz: this.spill.visning(null, true).quiz };
  }

  async leggTil(d) {
    const egne = await this.hentEgne();
    const s = { id: `${Date.now().toString(36).padStart(9, '0')}-${crypto.randomUUID().slice(0, 8)}`, ...rensEget(d, egne) };
    const likt = (x) => x.sporsmal.toLocaleLowerCase('nb') === s.sporsmal.toLocaleLowerCase('nb');
    if (this.hentSporsmal().some((k) => k.sporsmal.some(likt))) throw new Error('Det spørsmålet finnes allerede.');
    await this.lager.leggTil(s);
    egne.push(s);
    return { id: s.id };
  }

  async slett(id) {
    const i = (await this.hentEgne()).findIndex((s) => s.id === id);
    if (i < 0) throw new Error('Spørsmålet er alt slettet.');
    await this.lager.slett(id);
    this.egne = this.egne.filter((s) => s.id !== id);
  }

  bli(vert) {
    const alle = this.adresser(vert);
    const url = alle.includes(this.valgtAdresse) ? this.valgtAdresse : alle[0];
    return url ? { url, qr: qrSvg(url), hostet: this.hostet } : null;
  }

  sendTil(s) {
    const v = this.spill.visning(s.id, s.gm);
    if (!s.id && v.fase === 'lobby') v.bli = this.bli(s.vert);
    s.skriv(`data: ${JSON.stringify(v)}\n\n`);
  }

  // Kobler til en skjerm. Gir tilbake funksjonen som kobler den fra igjen.
  koble({ skriv, id, gm, vert }) {
    const s = { skriv, id, gm, vert };
    this.skjermer.add(s);
    if (id && this.spill.spillere.has(id)) this.spill.koble(id, 1);
    else this.sendTil(s);
    const puls = setInterval(() => skriv(': puls\n\n'), 15000);
    return () => {
      if (!this.skjermer.delete(s)) return;
      clearInterval(puls);
      if (id) this.spill.koble(id, -1);
    };
  }

  // sti er det som står etter /api/. lesData() kalles først når trykket er lov.
  async trykk(sti, erVert, lesData) {
    const [a, b] = sti.split('/');
    const vert = a === 'vert';
    if (vert && !erVert) return [403, { feil: 'Feil vertskode.' }];
    const tabell = vert ? this.vert : this.spiller;
    const navn = vert ? b : a;
    if (!Object.hasOwn(tabell, navn)) return [404, { feil: 'Finnes ikke.' }];
    return [200, (await tabell[navn](await lesData())) ?? {}];
  }

  async info(erVert, vert, kodefeil) {
    let lagerfeil = false;
    if (erVert) await this.hentEgne().catch((e) => { lagerfeil = true; console.error('Får ikke hentet egne spørsmål:', e.message); });
    return {
      vert: erVert,
      ...(!erVert && kodefeil && { kodefeil }),
      kategorier: this.hentSporsmal().map((k) => ({ navn: k.kategori, antall: k.sporsmal.length, vanlig: k.vanlig, sesong: k.sesong, brett: tilBrett(k, true) })),
      adresser: this.adresser(vert),
      ...(erVert && { egne: this.egne ?? [], lagerfeil }),
    };
  }
}

// Kravet om JSON gjør at andre nettsider ikke kan sende skjemaer hit.
export function tolk(type, tekst) {
  if (!/^application\/json/.test(type ?? '')) throw new Error('Forventet JSON.');
  if (tekst.length > 4096) throw new Error('For mye tekst.');
  const data = JSON.parse(tekst || '{}');
  if (!data || typeof data !== 'object') throw new Error('Forventet JSON.');
  return data;
}

// HTTP-hoder tåler ikke æøå, så skjermen sender koden URL-kodet.
export function tolkKode(hode) {
  try { return hode == null ? null : decodeURIComponent(hode).trim(); } catch { return hode; }
}

export const STROMHODER = { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' };
// Kortere klokker til testing.
export const raskeRegler = (fart) => (fart && fart !== 1 ? { kategoriMs: 4000 * fart, lesMs: 3000 * fart, svarMs: 20000 * fart, buzzMs: 20000 * fart, velgMs: 10000 * fart, skrivMs: 45000 * fart } : {});
