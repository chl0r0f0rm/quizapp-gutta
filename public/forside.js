// Forsiden: lag et rom og bli gamemaster, eller gå inn i et rom som finnes.
import { holdPlass, merkTema, settTema, temaknapper, tittel } from '/tema.js';
import { valgtTema } from '/valgttema.js';
import { hent, lagre } from '/lagring.js';
import { rensRom } from '/romkode.js';
import { glemRom, huskRom, medRom, mineRom, nokkelTil, vertsid } from '/rom.js';

const $ = (id) => document.getElementById(id);
const UTEN_NETT = 'Får ikke kontakt med quizen. Prøv igjen.';

// ---------- temaet ----------
// Rommet lages med det, og resten av sidene følger etter.
const HUSK = 'quiz-utseende'; // samme lager som gamemaster bruker, så navnet på quizen blir med
let tema = valgtTema;
function visTema() {
  settTema(tema);
  $('logo').innerHTML = tittel('Kvisster');
  merkTema($('temaer'), tema);
}
$('temaer').innerHTML = temaknapper();
visTema();
$('temaer').addEventListener('click', (e) => {
  const valgt = e.target.closest('button')?.dataset.tema;
  if (!valgt) return;
  tema = valgt;
  visTema();
  // Får ikke nettleseren lagre, står temaet i adressen. Da overlever det at siden lastes på nytt.
  const adresse = new URL(location.href);
  if (lagre(HUSK, { ...hent(HUSK), tema })) adresse.searchParams.delete('tema');
  else adresse.searchParams.set('tema', tema);
  history.replaceState(null, '', adresse);
});

const tv = new URLSearchParams(location.search).get('til') === 'tv';
if (tv) {
  $('blitittel').textContent = 'Koble til storskjermen';
  $('romhjelp').textContent = 'Romkoden står hos gamemaster';
  $('blimed').textContent = 'Vis quizen her';
  $('nytt').hidden = true;
  $('tiltv').textContent = 'Skal du heller spille eller lage et rom?';
  $('tiltv').href = '/';
}
const hold = () => holdPlass('nav a, #versjon', 'section label, section h3, section p:not(.feil)');
hold();
addEventListener('resize', hold);

$('lag').addEventListener('click', async () => {
  $('lagfeil').textContent = '';
  $('lag').disabled = true;
  try {
    const r = await fetch('/api/rom', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vertsid: vertsid(), utseende: { ...hent(HUSK), tema } }) });
    const svar = await r.json();
    if (!r.ok) throw new Error(svar.feil);
    huskRom(svar.rom, svar.nokkel);
    location.href = `/gm?rom=${svar.rom}&tema=${tema}`;
  } catch (e) {
    $('lagfeil').textContent = e.name === 'SecurityError' || e.name === 'QuotaExceededError' ? 'Nettleseren får ikke lagre noe. Åpne siden i et vanlig vindu, ikke et privat.' : e instanceof TypeError || e instanceof SyntaxError ? UTEN_NETT : e.message;
    $('lag').disabled = false;
  }
});
// Går man tilbake hit, kan både temaet og rommene være endret i mellomtida.
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); else $('lag').disabled = false; });

// Gir temaet til rommet, så neste side starter i det. Uten svar finnes ikke rommet.
const temaIRom = async (kode) => {
  const r = await fetch(medRom('/api/tilstand?rolle=inngang', kode), { cache: 'no-store' });
  return r.ok && (await r.json()).quiz.tema;
};

$('tilrom').addEventListener('submit', async (e) => {
  e.preventDefault();
  const kode = rensRom($('romkode').value);
  const feil = (tekst) => { $('romfeil').textContent = tekst; $('romkode').focus(); };
  if (!kode) return feil('En romkode er tre bokstaver og et tall, for eksempel ELG7.');
  $('romfeil').textContent = '';
  try {
    const romtema = await temaIRom(kode);
    if (!romtema) return feil(`Fant ikke rom ${kode}. Se om koden er riktig.`);
    location.href = `${tv ? medRom('/tv', kode) : `/${kode}`}${tv ? '&' : '?'}tema=${romtema}`;
  } catch { feil(UTEN_NETT); }
});

// Har du et rom åpent fra før, kommer du rett tilbake til det.
for (const kode of mineRom()) {
  fetch(medRom('/api/info', kode), { headers: { 'x-romnokkel': nokkelTil(kode) }, cache: 'no-store' }).then(async (r) => {
    if (r.status === 404 && (await r.json()).borte) return glemRom(kode);
    if (r.ok) $('mine').insertAdjacentHTML('beforeend', `<li><a href="/gm?rom=${kode}&tema=${(await r.json()).quiz.tema}">Fortsett som gamemaster i ${kode}</a></li>`);
  }).catch(() => {});
}
