import { FIGUR, wordart } from '/figurer.js';
import * as lyd from '/lyd.js';
import { lytt, send, sett, trygg, poeng, BOKSTAV, ROLIG } from '/strom.js';

const $ = (id) => document.getElementById(id);
const NOKKEL = 'julequiz-for-gutta';
const VELG = { nisse: 'Nisse', rein: 'Reinsdyr', juletre: 'Juletre', lutefisk: 'Lutefisk', pinnekjott: 'Pinnekjøtt', akevitt: 'Akevitt' };

let id = null;
try { id = localStorage.getItem(NOKKEL); } catch { /* privat modus: da må man logge inn på nytt ved omlasting */ }
const husk = (v) => { id = v; try { v ? localStorage.setItem(NOKKEL, v) : localStorage.removeItem(NOKKEL); } catch { /* samme */ } };

let t = null;
let stopp = null;
let sendt = null; // { nr, valg }: vises med en gang, før serveren har svart
let visteReaksjon = 0;

$('logo').innerHTML = wordart('JULEQUIZ', 'FOR GUTTA');
const start = Math.floor(Math.random() * 6);
$('figurer').innerHTML = Object.entries(VELG).map(([k, navn], i) =>
  `<label><input type="radio" name="figur" value="${k}" aria-label="${navn}" ${i === start ? 'checked' : ''}>${FIGUR[k]}</label>`).join('');

function visInngang() {
  stopp?.();
  stopp = null;
  husk(null);
  $('spill').hidden = true;
  $('inngang').hidden = false;
}

$('inngang').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('feil').textContent = '';
  try {
    const { id: ny } = await send('bli-med', { navn: $('navn').value, figur: new FormData(e.target).get('figur') });
    husk(ny);
    document.activeElement?.blur();
    koble();
  } catch (f) {
    $('feil').textContent = f instanceof TypeError ? 'Får ikke kontakt med quizen. Er du på riktig wifi?' : f.message;
  }
});

function koble() {
  stopp?.();
  stopp = lytt(`/api/strom?id=${encodeURIComponent(id)}`, {
    vedTilstand: (ny) => {
      if (!ny.meg) return visInngang(); // fjernet av verten, eller serveren er startet på nytt
      t = ny;
      $('inngang').hidden = true;
      $('spill').hidden = false;
      tegn();
    },
    vedBrudd: (b) => { $('brudd').hidden = !b; },
  });
}

// Svarknappene er julekuler med bokstaven på.
const kule = (bokstav, i) => `<svg viewBox="0 0 100 116" aria-hidden="true"><circle cx="50" cy="9" r="6" fill="none" stroke="#ffd500" stroke-width="4"/><path d="M38 14h24v12H38z" fill="#ffd500" stroke="#111" stroke-width="4"/><circle cx="50" cy="68" r="43" fill="${['#ff1030', '#00a13a', '#2f6bff', '#d01fc0'][i]}" stroke="#111" stroke-width="5"/><ellipse cx="32" cy="46" rx="11" ry="6" transform="rotate(-38 32 46)" fill="#fff" opacity=".8"/><text x="50" y="86" text-anchor="middle" font-size="50" fill="#fff" stroke="#111" stroke-width="7" paint-order="stroke">${bokstav}</text></svg>`;
const valgknapper = (laast) => `<div class="valg ${laast ? 'laast' : ''}">${t.sporsmal.alternativer.map((a, i) => `<button data-svar="${i}" ${laast ? 'disabled' : ''}>${kule(BOKSTAV[i], i)}<span>${trygg(a)}</span></button>`).join('')}</div>`;
const bilde = (f) => `<div class="stor">${FIGUR[f]}</div>`;

// Returnerer [beskjed, underbeskjed, flate]
function innhold() {
  const { meg, sporsmal: s, fase, reaksjon: r } = t;
  switch (fase) {
    case 'lobby': return ['Velg laglyd', 'Den spilles på TV-en når dere svarer', `<div class="lyder">${Array.from({ length: t.antallLyder }, (_, i) => `<button data-lyd="${i}">Lyd ${i + 1}</button>`).join('')}</div>`];
    case 'kategori': return [trygg(t.kategori.navn), `Kategori ${t.kategori.nr} av ${t.kategori.antall}`, bilde(meg.figur)];
    case 'les': return ['Les på TV-en', 'Knappene åpner straks', valgknapper(true)];
    case 'svar': {
      const valg = meg.valg ?? (sendt?.nr === t.nr ? sendt.valg : null);
      if (valg === null) return ['Hva svarer dere?', 'Raskt svar gir flere poeng', valgknapper(false)];
      const forst = r?.type === 'forst' && r.lag === meg.nr;
      return [forst ? trygg(r.mobil) : 'Levert!', `Dere svarte ${BOKSTAV[valg]}: ${trygg(s.alternativer[valg])}`, bilde(meg.figur)];
    }
    case 'fasit':
      if (meg.riktig) return [trygg(meg.mobil), `+${meg.fikk} poeng`, bilde('gris')];
      return [trygg(meg.mobil), `Riktig svar: ${trygg(s.alternativer[s.fasit])}`, bilde(meg.valg === null ? 'krekel' : 'lutefisk')];
    case 'tavle':
    case 'slutt':
      if (meg.sist) return [trygg(t.sistTekst), `Dere er på ${meg.plass}. plass`, bilde('kull')];
      if (meg.plass === 1 && fase === 'slutt') return ['Julens genier', 'Dere vant!', bilde('gris')];
      return [`Dere er på ${meg.plass}. plass`, fase === 'slutt' ? 'Takk for i kveld' : 'Det er ikke over ennå', bilde(meg.figur)];
    default: return ['', '', ''];
  }
}

// Knappene merkes uten å lages på nytt, så listen ikke hopper mens noen blar i den.
function merkLyder(nyFlate) {
  const tatt = new Set(t.tavle.map((s) => s.lydnr));
  for (const k of document.querySelectorAll('[data-lyd]')) {
    const nr = Number(k.dataset.lyd);
    const min = nr === t.meg.lydnr;
    k.setAttribute('aria-pressed', min);
    k.disabled = !min && tatt.has(nr);
    if (min && nyFlate) k.scrollIntoView({ block: 'center' });
  }
}

function tegn() {
  if (sendt && (t.fase !== 'svar' || sendt.nr !== t.nr)) sendt = null;
  sett($('meg'), `${FIGUR[t.meg.figur]}<span>${trygg(t.meg.navn)}</span>`);
  $('poeng').textContent = `${poeng(t.meg.poeng)} p`;
  const [tekst, under, flate] = innhold();
  const b = $('beskjed');
  if (sett(b, `<span>${tekst}${under ? `<small>${under}</small>` : ''}</span>`)) {
    b.classList.remove('ny');
    void b.offsetWidth;
    b.classList.add('ny');
  }
  const nyFlate = sett($('flate'), flate);
  if (t.fase === 'lobby') merkLyder(nyFlate);

  const r = t.reaksjon;
  if (r && r.nr !== visteReaksjon) {
    visteReaksjon = r.nr;
    const monster = r.type === 'forst' ? (r.lag === t.meg.nr ? 60 : 0) : t.meg.riktig ? [60, 40, 60, 40, 200] : 400;
    if (monster && !ROLIG.matches) navigator.vibrate?.(monster);
  }
}

$('flate').addEventListener('click', (e) => {
  const lydknapp = e.target.closest('[data-lyd]');
  if (lydknapp) {
    lyd.settLyd(true); // må skje i selve trykket, ellers får ikke mobilen lage lyd
    lyd.stans();
    Promise.all([send('velg-lyd', { id, nr: Number(lydknapp.dataset.lyd) }), lyd.vekk()])
      .then(([{ laglyd }]) => lyd.spill('lag', laglyd))
      .catch(() => {}); // noen andre tok den først: knappen blir grå av seg selv
    return;
  }
  const knapp = e.target.closest('[data-svar]');
  if (!knapp || t.fase !== 'svar' || sendt || t.meg.valg !== null) return;
  const forsok = { nr: t.nr, valg: Number(knapp.dataset.svar) };
  sendt = forsok;
  tegn();
  send('svar', { id, valg: forsok.valg }).catch(() => {
    // Svaret kom ikke fram, så knappene må tilbake.
    if (sendt === forsok) { sendt = null; tegn(); }
  });
});
$('flate').addEventListener('contextmenu', (e) => e.preventDefault());

if (id) koble();
else visInngang();
