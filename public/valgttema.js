// Temaet som er valgt på denne maskinen. Inne i et rom gjelder temaet til rommet, og det kommer fra serveren.
import { FORSTE_TEMA, TEMAER } from '/temaer.js';

// forst.js har funnet det i adressen og i nettleseren, med det som gjelder først.
export const valgtTema = window.temavalg?.find((id) => Object.hasOwn(TEMAER, id)) ?? FORSTE_TEMA;

// Lenker til sidene uten rom tar med temaet, så det følger med også når nettleseren ikke får lagre noe.
const UTEN_ROM = ['/', '/regler', '/veiledning', '/statistikk'];
for (const trykk of ['click', 'auxclick']) {
  addEventListener(trykk, (e) => {
    const lenke = e.target.closest?.('a[href^="/"]');
    if (!lenke || !UTEN_ROM.includes(lenke.pathname)) return;
    const adresse = new URL(lenke.href);
    adresse.searchParams.set('tema', document.documentElement.dataset.tema ?? valgtTema);
    lenke.href = adresse.pathname + adresse.search + adresse.hash;
  }, true);
}
