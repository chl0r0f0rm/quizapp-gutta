// Koden huskes bare i denne fanen, og fjernes fra adressefeltet så den ikke vises til andre.
// Brukes av sidene som bare er for gamemaster, og som har skjemaet «kode».
const skrevet = new URLSearchParams(location.search).get('kode')?.trim();
export const kode = skrevet ?? sessionStorage.getItem('vertskode') ?? '';
export const kodehode = kode ? { 'x-vertskode': encodeURIComponent(kode) } : {};
if (skrevet !== undefined) history.replaceState(null, '', location.pathname);

export const godtaKode = () => { if (kode) sessionStorage.setItem('vertskode', kode); };
export function sporOmKode(feil) {
  sessionStorage.removeItem('vertskode');
  document.getElementById('kodefeil').textContent = feil ?? (kode ? 'Feil kode. Prøv igjen.' : '');
  document.getElementById('kode').hidden = false;
  document.getElementById('kodefelt').focus();
}
