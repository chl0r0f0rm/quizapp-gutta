// Temaet som er valgt på denne maskinen. Inne i et rom gjelder temaet til rommet, og det kommer fra serveren.
import { hent, lagringsvar } from '/lagring.js';
import { FORSTE_TEMA, TEMAER } from '/temaer.js';

const gyldig = (id) => (typeof id === 'string' && Object.hasOwn(TEMAER, id) ? id : undefined);
const iAdressen = gyldig(new URLSearchParams(location.search).get('tema'));
const lagret = gyldig(hent('quiz-utseende')?.tema);

// Forsiden viser det siste valget. De andre sidene følger siden de ble åpnet fra.
export const valgtTema = (location.pathname === '/' && lagringsvar() === 'ja' ? lagret ?? iAdressen : iAdressen ?? lagret) ?? FORSTE_TEMA;

// Lenker til sidene uten rom tar med temaet, så det følger med også når nettleseren ikke får lagre noe.
const UTEN_ROM = ['/', '/regler', '/veiledning'];
for (const trykk of ['click', 'auxclick']) {
  addEventListener(trykk, (e) => {
    const lenke = e.target.closest?.('a[href^="/"]');
    if (!lenke || !UTEN_ROM.includes(lenke.pathname)) return;
    const adresse = new URL(lenke.href);
    adresse.searchParams.set('tema', document.documentElement.dataset.tema ?? valgtTema);
    lenke.href = adresse.pathname + adresse.search + adresse.hash;
  }, true);
}
