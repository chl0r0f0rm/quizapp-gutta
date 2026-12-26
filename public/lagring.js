// Gamemaster bestemmer om nettleseren kan huske navn, tema, tider og egne quizer til neste gang.
// Uten et ja lagres bare det som må til for å styre rommet: nøklene i rom.js og dette svaret.
const SVAR = 'quiz-lagring';
const VALGFRITT = ['quiz-utseende', 'quiz-tider', 'quiz-egne-quizer'];

const les = (navn) => { try { return localStorage.getItem(navn); } catch { return null; } };
let svaret = les(SVAR); // 'ja', 'nei' eller null når det ikke er svart
export const lagringsvar = () => svaret;

export function hent(navn) {
  if (svaret === 'nei') return null;
  try { return JSON.parse(les(navn)); } catch { return null; }
}

// Gir true bare når det faktisk ble lagret.
export function lagre(navn, verdi) {
  if (svaret !== 'ja') return false;
  try { localStorage.setItem(navn, JSON.stringify(verdi)); return true; } catch { return false; }
}

const vindu = document.getElementById('lagring'); // finnes bare hos gamemaster
let vedSvar = () => {};
vindu?.addEventListener('click', (e) => {
  const valg = e.target.closest('[data-lagring]')?.dataset.lagring;
  if (!valg) return;
  svaret = valg;
  try {
    localStorage.setItem(SVAR, valg);
    if (valg === 'nei') for (const navn of VALGFRITT) localStorage.removeItem(navn);
  } catch { /* privat modus: svaret gjelder til siden lukkes */ }
  vindu.close();
  vedSvar(valg);
});

// Lukkes vinduet uten svar, lagres ingenting, og spørsmålet kommer igjen neste gang siden åpnes.
export function sporOmLagring(ferdig) {
  vedSvar = ferdig;
  vindu.showModal();
}
