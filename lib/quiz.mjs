// Det som er likt enten quizen kjører på laptopen (server.mjs) eller på Cloudflare (worker.mjs):
// hvilke trykk som finnes, hvem som får gjøre hva, og hva hver skjerm får tilsendt.
import { REGLER, Spill } from './spill.mjs';
import { tilBrett } from './jeopardy.mjs';
import { qrSvg } from './qr.mjs';
import { medEgne, rensEget } from './egne.mjs';

const PULS = 2500; // ms mellom hvert livstegn. Skjermene kobler seg til på nytt når det blir stille (strom.js).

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
    this.okt = crypto.randomUUID(); // ny når serveren starter på nytt
    this.spill = new Spill({ hentSporsmal: this.hentSporsmal, egneLyder, regler, vedEndring: () => [...this.skjermer].forEach((s) => this.sendTil(s)) });
    // I Tegn og gjett går strekene rett til TV-en og gamemaster. Lagene som gjetter, må se på TV-en.
    this.spill.vedStrek = (d) => { for (const s of [...this.skjermer]) if (!s.id) s.skriv(`event: strek\ndata: ${JSON.stringify(d)}\n\n`); };
    const spill = this.spill;
    this.spiller = {
      'bli-med': (d) => ({ id: spill.bliMed(d.navn, d.figur).id }),
      'velg-lyd': (d) => ({ laglyd: spill.velgLyd(d.id, d.nr) }),
      svar: (d) => ({ tatt: spill.svar(d.id, d.valg, d.tekst) }),
      'velg-rute': (d) => ({ tatt: spill.jeopardy?.velg(String(d.id), d.kategori, d.rad) ?? false }),
      buzz: (d) => ({ tatt: spill.jeopardy?.buzz(d.id, d.nr) ?? false }),
      spok: (d) => ({ tatt: spill.modus?.plag?.(d.id, d.nr) ?? false }),
      'velg-ord': (d) => ({ tatt: spill.modus?.velgOrd?.(String(d.id), d.nr) ?? false }),
      strek: (d) => ({ tatt: spill.modus?.tegnStrek?.(String(d.id), d.nr, d.ops) ?? false }),
      gjett: (d) => spill.modus?.gjettOrd?.(d.id, d.nr, d.tekst) ?? { dom: null },
    };
    this.vert = {
      start: async (d) => {
        // Svarer ikke lageret, går quizen heller uten de egne spørsmålene enn å stå fast.
        await this.hentEgne().catch((e) => console.error('Får ikke hentet egne spørsmål:', e.message));
        spill.start(d.antall, d.kategorier, d.vanlige, d.jeopardy ? { skriv: d.jeopardy.skriv, form: d.jeopardy.form } : null, d.modus ?? null, d.tider ?? null);
      },
      'alle-sporsmal': () => this.alleSporsmal(),
      'nytt-sporsmal': (d) => this.leggTil(d),
      'slett-sporsmal': (d) => this.slett(d.id),
      videre: (d) => ({ tatt: spill.videre(d.fase, d.nr) }),
      'paa-nytt': (d) => spill.paaNytt(d.steg, d.runde),
      'velg-rute': (d) => ({ tatt: spill.jeopardy?.velg(null, d.kategori, d.rad) ?? false }),
      dom: (d) => spill.jeopardy?.dom(d.riktig, d.lag),
      'neste-velger': () => { if (spill.fase === 'brett') spill.jeopardy.nesteVelger(); spill.meld(); },
      resultat: () => { if (spill.modus && spill.fase === 'fasit') spill.tilTavle('slutt'); spill.jeopardy?.resultat(); spill.meld(); },
      liv: (d) => spill.modus?.juster?.(d.nr, d.endring),
      godkjenn: (d) => spill.modus?.godkjenn?.(d.gjett),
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

  // Alt en skjerm skal vise akkurat nå.
  bilde(s) {
    const v = this.spill.visning(s.id, s.gm);
    v.okt = this.okt;
    if (!s.id && v.fase === 'lobby') v.bli = this.bli(s.vert);
    return v;
  }

  // Går det galt med én skjerm, skal de andre likevel få sitt.
  sendTil(s) {
    try { s.skriv(`data: ${JSON.stringify(this.bilde(s))}\n\n`); } catch (e) { console.error('Får ikke sendt til en skjerm:', e); }
  }

  // Skjermer som mistenker at strømmen er død, spør her.
  tilstand(s) {
    this.spill.sjekkKlokka();
    if (s.id) this.spill.livstegn(s.id);
    return this.bilde(s);
  }

  // Kobler til en skjerm. Gir tilbake funksjonen som kobler den fra igjen.
  // side er siden som er åpen på skjermen. Kobler den seg til igjen, er den forrige strømmen død, også når nettet ikke har sagt fra.
  koble({ skriv, id, gm, vert, side }) {
    if (side) [...this.skjermer].find((x) => x.side === side)?.fra();
    const s = { skriv, id, gm, vert, side };
    this.skjermer.add(s);
    if (id && this.spill.spillere.has(id)) this.spill.koble(id, 1);
    else this.sendTil(s);
    const tegning = this.spill.modus?.tegningFor?.(id);
    if (tegning) skriv(`event: strek\ndata: ${JSON.stringify(tegning)}\n\n`);
    const puls = setInterval(() => {
      this.spill.sjekkKlokka();
      skriv(`event: puls\ndata: ${JSON.stringify({ v: this.spill.v, okt: this.okt })}\n\n`);
    }, PULS);
    return s.fra = () => {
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
    const d = await lesData();
    this.spill.sjekkKlokka();
    if (!vert) this.spill.livstegn(d.id);
    // runde er spørsmålet mobilen viste da noen trykket. Har spillet gått videre, gjelder ikke trykket.
    const gammelt = !vert && d.runde !== undefined && d.runde !== this.spill.runde;
    if (gammelt) return [200, { tatt: false, dom: null, gammelt, v: this.spill.v, okt: this.okt }];
    try {
      const svar = await tabell[navn](d);
      return [200, { ...svar, v: this.spill.v, okt: this.okt }];
    } catch (e) {
      e.message = this.spill.si(e.message);
      throw e;
    }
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
const KLOKKER = Object.keys(REGLER).filter((k) => k.endsWith('Ms'));
export const raskeRegler = (fart) => (fart && fart !== 1 ? Object.fromEntries(KLOKKER.map((k) => [k, REGLER[k] * fart])) : {});
