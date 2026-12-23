// Gamemaster velger om det skal stå «spillere» eller «lag». Tekstene har begge formene: {lag|spillere}.
export const ORDVALG = ['spiller', 'lag']; // det første gjelder til gamemaster har valgt
export const velgOrd = (tekst, valg) => tekst.replace(/\{([^{|}]*)\|([^{|}]*)\}/g, (_, lag, spiller) => (valg === 'lag' ? lag : spiller));

// ---------- på skjermene ----------
let valgt = ORDVALG[0];
export const ord = (tekst) => velgOrd(tekst, valgt);
// Tekster som står fast i HTML-en, har begge formene i data-tekst.
export function brukOrd(valg) {
  if (valg === valgt || !ORDVALG.includes(valg)) return;
  valgt = valg;
  for (const el of document.querySelectorAll('[data-tekst]')) el.textContent = ord(el.dataset.tekst);
}
