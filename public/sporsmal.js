// Siden der gamemaster kan bla gjennom alt som finnes av kategorier og spørsmål, med fasit.
import '/kreverrom.js';
import { brukTema } from '/tema.js';
import { erSlider, tallTekst } from '/poengregel.js';
import { send, sett, trygg } from '/strom.js';
import { medRom, vertshode, visStengt } from '/rom.js';

const $ = (id) => document.getElementById(id);
const smaa = (t) => String(t).toLocaleLowerCase('nb');
const GRUPPER = [
  ['Vanlig quiz', (k) => k.vanlig],
  ['Jul', (k) => !k.vanlig && k.sesong !== 'paske'],
  ['Påske', (k) => !k.vanlig && k.sesong === 'paske'],
];

let kategorier = [];
let lagerfeil = false;
let valgt = ''; // navnet på kategorien, tomt for alle

function kort(s) {
  const svar = erSlider(s)
    ? `<li class="rett">${trygg(tallTekst(s.riktig, s.enhet))}</li><li>Slider fra ${tallTekst(s.min)} til ${trygg(tallTekst(s.maks, s.enhet))}</li>`
    : `<li class="rett">${trygg(s.riktig)}</li>${s.feil.map((f) => `<li>${trygg(f)}</li>`).join('')}`;
  return `<li><h3>${trygg(s.sporsmal)}${s.egen ? ' <small>Egen</small>' : ''}${erSlider(s) ? '' : ` <small class="poeng">${(s.niva ?? 3) * 100} p</small>`}</h3><ul class="svarliste">${svar}</ul>${s.fakta ? `<p>${trygg(s.fakta)}</p>` : ''}</li>`;
}

function tegn() {
  const ord = smaa($('sok').value).split(/\s+/).filter(Boolean);
  const type = $('type').value;
  const passer = (s) => (!type || (type === 'egen' ? s.egen : erSlider(s) === (type === 'slider'))) && ord.every((o) => s.sok.includes(o));
  const treff = kategorier.map((k) => ({ ...k, sporsmal: k.sporsmal.filter(passer) }));
  const antall = (liste) => liste.reduce((n, k) => n + k.sporsmal.length, 0);
  const grupper = GRUPPER.map(([navn, med]) => [navn, treff.filter(med)]).filter(([, liste]) => liste.length);

  const knapp = (navn, tekst, n) => `<button type="button" data-kategori="${trygg(navn)}" aria-pressed="${navn === valgt}"><span>${trygg(tekst)}</span><b>${n}</b></button>`;
  sett($('kategorier'), knapp('', 'Alle kategorier', antall(treff))
    + grupper.map(([navn, liste]) => `<h2>${navn}</h2>${liste.map((k) => knapp(k.kategori, k.kategori, k.sporsmal.length)).join('')}`).join(''));
  const punkt = (navn, tekst, n) => `<option value="${trygg(navn)}" ${navn === valgt ? 'selected' : ''}>${trygg(tekst)} (${n})</option>`;
  sett($('velgkategori'), punkt('', 'Alle', antall(treff))
    + grupper.map(([navn, liste]) => `<optgroup label="${navn}">${liste.map((k) => punkt(k.kategori, k.kategori, k.sporsmal.length)).join('')}</optgroup>`).join(''));

  const vises = grupper.flatMap(([, liste]) => liste).filter((k) => k.sporsmal.length && (!valgt || k.kategori === valgt));
  const n = antall(vises);
  $('treff').textContent = `${n} ${ord.length || type ? 'treff' : 'spørsmål'}${valgt ? ` i ${valgt}` : ` i ${vises.length} ${vises.length === 1 ? 'kategori' : 'kategorier'}`}.${lagerfeil ? ' Får ikke hentet de egne spørsmålene. Last siden på nytt.' : ''}`;
  const tomt = `<p>Fant ingen spørsmål her.</p>${valgt && antall(treff) ? `<button type="button" class="knapp liten" data-kategori="">Vis ${antall(treff)} treff i alle kategorier</button>` : ''}`;
  return sett($('sporsmal'), vises.map((k) => `<section><h2>${trygg(k.kategori)}</h2><ol>${k.sporsmal.map(kort).join('')}</ol></section>`).join('') || tomt);
}

function tilToppen() {
  if (!tegn()) return;
  $('liste').scrollTop = 0;
  if (scrollY > $('liste').offsetTop) scrollTo(0, $('liste').offsetTop);
}
function velg(navn) {
  valgt = navn;
  tilToppen();
}
$('alle').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-kategori]');
  if (!b) return;
  const iMenyen = $('kategorier').contains(b);
  velg(b.dataset.kategori);
  // Menyen tegnes på nytt, så fokus må settes tilbake for dem som bruker tastaturet.
  if (iMenyen) [...$('kategorier').querySelectorAll('button')].find((x) => x.dataset.kategori === valgt)?.focus();
  else $('sok').focus();
});
$('velgkategori').addEventListener('change', (e) => velg(e.target.value));
$('sok').addEventListener('input', tilToppen);
$('type').addEventListener('change', tilToppen);

async function hent() {
  const svar = await send('vert/alle-sporsmal', {}, vertshode);
  brukTema(svar.quiz, 'Alle spørsmål – ');
  $('tilgm').href = medRom(`/gm?tema=${svar.quiz.tema}`);
  lagerfeil = svar.lagerfeil;
  kategorier = svar.kategorier.map((k) => ({
    ...k,
    sporsmal: k.sporsmal.map((s) => ({ ...s, sok: smaa([s.sporsmal, s.riktig, ...(s.feil ?? []), s.enhet ?? '', s.fakta ?? ''].join(' ')) })),
  }));
  if (!kategorier.some((k) => k.kategori === valgt)) valgt = '';
  tegn();
}

$('tilgm').href = medRom('/gm');
const info = await fetch(medRom('/api/info'), { headers: vertshode }).then((r) => r.json());
if (info.borte) visStengt();
else if (!info.vert) { brukTema(info.quiz, 'Alle spørsmål – '); $('ikkevert').hidden = false; }
else {
  await hent();
  $('alle').hidden = false;
  // Nye egne spørsmål og nytt design kommer med når gamemaster går tilbake til fanen.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) hent().catch(() => {}); });
}
