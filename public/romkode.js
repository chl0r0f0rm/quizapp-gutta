// Brukes både på serveren og i nettleseren. Gir koden med store bokstaver, eller null når den ikke ser ut som en romkode.
export function rensRom(tekst) {
  const kode = String(tekst ?? '').trim().toUpperCase();
  return /^[A-Z]{3}[0-9]$/.test(kode) ? kode : null;
}
