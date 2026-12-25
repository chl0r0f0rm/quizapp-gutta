import { trygg, send } from '/strom.js';
import { medRom } from '/rom.js';
import { erSlider, tallTekst } from '/poengregel.js';

// Vinduet der gamemaster legger til og sletter egne spørsmål.
const $ = (id) => document.getElementById(id);
const skjema = $('egetskjema');
const felt = (navn) => skjema.elements[navn].value.trim();
// «7,32» og «10 000» skal virke. Tomt eller tull blir NaN, som serveren avviser.
const tall = (navn) => Number(felt(navn).replace(/\s/g, '').replace(',', '.').replace('−', '-') || NaN);

export function egneSporsmal({ info, hode, sett }) {
  const melding = (tekst, feil = false) => { $('egetsvar').textContent = tekst; $('egetsvar').classList.toggle('feil', feil); };

  function tegn() {
    $('aapneegne').textContent = `Egne spørsmål (${info.egne.length})`;
    $('kategoriliste').innerHTML = info.kategorier.map((k) => `<option value="${trygg(k.navn)}">`).join('');
    $('egneantall').textContent = info.lagerfeil ? 'Får ikke hentet de lagrede spørsmålene. Last siden på nytt.'
      : info.egne.length ? `${info.egne.length} lagret. Ubrukte går foran når runden trekkes. Jul og påske blandes ikke.` : 'Ingen ennå. Det første kommer med i neste runde.';
    $('egneliste').innerHTML = info.egne.toReversed().map((s) => `<li><span><small>${trygg(s.kategori)}</small>${trygg(s.sporsmal)}<b>${trygg(erSlider(s) ? `${tallTekst(s.riktig, s.enhet)} (skala ${tallTekst(s.min)} til ${tallTekst(s.maks)})` : s.riktig)}</b></span><button type="button" data-slett="${trygg(s.id)}" aria-label="Slett ${trygg(s.sporsmal)}" title="Slett">×</button></li>`).join('');
  }

  async function oppdater() {
    info = await fetch(medRom('/api/info'), { headers: hode }).then((r) => r.json());
    sett(info);
    tegn();
  }

  const slider = () => skjema.elements.type.value === 'slider';
  function visType() {
    for (const del of skjema.querySelectorAll('[data-for]')) {
      del.hidden = del.dataset.for !== skjema.elements.type.value;
      for (const i of del.querySelectorAll('input')) i.required = !del.hidden && i.name !== 'enhet';
    }
  }
  skjema.addEventListener('change', visType);

  skjema.addEventListener('submit', async (e) => {
    e.preventDefault();
    const felles = { kategori: felt('kategori'), sporsmal: felt('sporsmal'), fakta: felt('fakta') };
    const svar = slider() ? { slider: true, riktig: tall('tall'), min: tall('min'), maks: tall('maks'), enhet: felt('enhet') }
      : { riktig: felt('riktig'), feil: [felt('feil1'), felt('feil2'), felt('feil3')], niva: Number(felt('niva')) };
    if (slider() && [svar.riktig, svar.min, svar.maks].some(Number.isNaN)) return melding('Riktig tall og begge endene av skalaen må være tall.', true);
    const knapp = skjema.querySelector('button.knapp');
    knapp.disabled = true;
    try {
      await send('vert/nytt-sporsmal', { ...felles, ...svar }, hode);
      // Kategori og type står, så det går fort å legge inn flere.
      for (const i of skjema.querySelectorAll('input:not([type=radio], [name=kategori])')) i.value = '';
      skjema.elements.sporsmal.focus();
      melding('Lagret.');
      await oppdater();
    } catch (f) {
      melding(f instanceof TypeError ? 'Får ikke kontakt med quizen. Spørsmålet er ikke lagret.' : f.message, true);
    } finally {
      knapp.disabled = false;
    }
  });

  $('egneliste').addEventListener('click', async (e) => {
    const id = e.target.closest('[data-slett]')?.dataset.slett;
    const s = info.egne.find((x) => x.id === id);
    if (!s || !confirm(`Slette «${s.sporsmal}»?`)) return;
    try {
      await send('vert/slett-sporsmal', { id }, hode);
      melding('Slettet.');
      await oppdater();
    } catch (f) {
      melding(f instanceof TypeError ? 'Får ikke kontakt med quizen.' : f.message, true);
    }
  });

  $('aapneegne').hidden = false;
  $('aapneegne').addEventListener('click', () => { melding(''); $('egne').showModal(); });
  $('lukkegne').addEventListener('click', () => $('egne').close());
  visType();
  tegn();
}
