// Forsiden: lag et rom og bli gamemaster, eller gå inn i et rom som finnes.
import { tittel } from '/tema.js';
import { rensRom } from '/romkode.js';
import { glemRom, huskRom, medRom, mineRom, nokkelTil, vertsid } from '/rom.js';

const $ = (id) => document.getElementById(id);
const UTEN_NETT = 'Får ikke kontakt med quizen. Prøv igjen.';
$('logo').innerHTML = tittel('Julequiz for gutta');

const tv = new URLSearchParams(location.search).get('til') === 'tv';
if (tv) {
  $('blitittel').textContent = 'Koble til storskjermen';
  $('romhjelp').textContent = 'Romkoden står hos gamemaster';
  $('blimed').textContent = 'Vis quizen her';
  $('nytt').hidden = true;
  $('tiltv').textContent = 'Skal du heller spille eller lage et rom?';
  $('tiltv').href = '/';
}

$('lag').addEventListener('click', async () => {
  $('lagfeil').textContent = '';
  $('lag').disabled = true;
  try {
    const r = await fetch('/api/rom', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vertsid: vertsid() }) });
    const svar = await r.json();
    if (!r.ok) throw new Error(svar.feil);
    huskRom(svar.rom, svar.nokkel);
    location.href = `/gm?rom=${svar.rom}`;
  } catch (e) {
    $('lagfeil').textContent = e.name === 'SecurityError' || e.name === 'QuotaExceededError' ? 'Nettleseren får ikke lagre noe. Åpne siden i et vanlig vindu, ikke et privat.' : e instanceof TypeError || e instanceof SyntaxError ? UTEN_NETT : e.message;
    $('lag').disabled = false;
  }
});
addEventListener('pageshow', () => { $('lag').disabled = false; });

const finnes = async (kode) => (await fetch(medRom('/api/tilstand?rolle=inngang', kode), { cache: 'no-store' })).ok;

$('tilrom').addEventListener('submit', async (e) => {
  e.preventDefault();
  const kode = rensRom($('romkode').value);
  const feil = (tekst) => { $('romfeil').textContent = tekst; $('romkode').focus(); };
  if (!kode) return feil('En romkode er tre bokstaver og et tall, for eksempel ELG7.');
  $('romfeil').textContent = '';
  try {
    if (!await finnes(kode)) return feil(`Fant ikke rom ${kode}. Se om koden er riktig.`);
    location.href = tv ? `/tv?rom=${kode}` : `/${kode}`;
  } catch { feil(UTEN_NETT); }
});

// Har du et rom åpent fra før, kommer du rett tilbake til det.
for (const kode of mineRom()) {
  fetch(medRom('/api/info', kode), { headers: { 'x-romnokkel': nokkelTil(kode) }, cache: 'no-store' }).then(async (r) => {
    if (r.status === 404 && (await r.json()).borte) return glemRom(kode);
    if (r.ok) $('mine').insertAdjacentHTML('beforeend', `<li><a href="/gm?rom=${kode}">Fortsett som gamemaster i ${kode}</a></li>`);
  }).catch(() => {});
}
