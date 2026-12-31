// Setter temaet før siden tegnes, så skjermen aldri er i feil tema mens resten lastes. Derfor er dette et vanlig
// skript øverst i <head>: moduler kommer for sent. Er temaet til et rom ukjent, er skjermen mørk til serveren har svart.
window.temavalg = (() => {
  const les = (navn) => { try { return localStorage.getItem(navn); } catch { return null; } };
  const svar = les('quiz-lagring'); // se lagring.js
  let lagret;
  try { if (svar !== 'nei') lagret = JSON.parse(les('quiz-utseende')).tema; } catch { /* ingenting er lagret */ }
  const iAdressen = new URLSearchParams(location.search).get('tema');
  const sti = location.pathname;
  // Forsiden viser det siste valget. De andre sidene følger siden de ble åpnet fra.
  const valg = (sti === '/' && svar === 'ja' ? [lagret, iAdressen] : [iAdressen, lagret]).filter((id) => /^[a-z]+$/.test(id ?? ''));
  // Rommet kan ha et annet tema enn det som er lagret her. Bare gamemaster gjetter, for rommet er laget i samme nettleser.
  const tidlig = ['/', '/regler', '/veiledning', '/statistikk'].includes(sti) ? valg[0] ?? 'gutta' : ['/gm', '/sporsmal'].includes(sti) ? valg[0] : valg.find((id) => id === iAdressen);
  if (tidlig) document.documentElement.dataset.tema = tidlig;
  return valg;
})();
