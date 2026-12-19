// Tekstene til meme-reaksjonene. {navn} byttes ut med spilleren det gjelder.
// topp/bunn vises på TV-en, mobil vises på spillerens egen telefon.
export const REAKSJONER = {
  // Første lag som svarer. Vises som en stripe, så spørsmålet fortsatt kan leses.
  forst: [
    { topp: 'RASKESTE FINGER I BYGDA', bunn: '{navn}', mobil: 'RASKESTE FINGER I BYGDA' },
    { topp: 'TOMMEL MED TURBO', bunn: '{navn}', mobil: 'TOMMEL MED TURBO' },
    { topp: 'VENTET IKKE PÅ HJERNEN', bunn: '{navn}', mobil: 'DERE VENTET IKKE PÅ HJERNEN' },
    { topp: 'HOLDT PÅ Å KNUSE SKJERMEN', bunn: '{navn}', mobil: 'ROLIG NÅ, KOMPIS' },
    { topp: 'LUKTET GRATIS AKEVITT', bunn: '{navn}', mobil: 'HER GIKK DET UNNA' },
  ],
  feil: [
    { topp: 'NEI ASSÅ', bunn: 'INGEN KLARTE DEN. {navn} VAR IKKE ENGANG I NÆRHETEN', mobil: 'NEI ASSÅ' },
    { topp: 'SKAM DEG', bunn: 'INGEN RISKREM PÅ NOEN, SPESIELT IKKE {navn}', mobil: 'SKAM DEG' },
    { topp: 'HELT PÅ BÆRTUR', bunn: 'HELE GJENGEN. I DESEMBER.', mobil: 'HELT PÅ BÆRTUR' },
    { topp: 'BESTEMOR ER SKUFFA', bunn: 'ALLE BOMMET, OG HUN HADDE TROA PÅ {navn}', mobil: 'BESTEMOR ER SKUFFA' },
    { topp: 'SVARTE DERE MED ALBUEN?', bunn: 'NULL RIKTIGE. {navn} TRYKKET I HVERT FALL', mobil: 'SVARTE DERE MED ALBUEN?' },
  ],
  riktig: [
    { topp: 'JULENS GENI', bunn: 'GI {navn} DEN BESTE SVORBITEN', mobil: 'JULENS GENI' },
    { topp: 'HVA I SVARTE SVOR', bunn: '{navn} KUNNE DET', mobil: 'HVA I SVARTE SVOR' },
    { topp: 'SMARTERE ENN GENSEREN', bunn: 'DET ER RIKTIG, {navn}', mobil: 'SMARTERE ENN GENSEREN' },
    { topp: 'STORT HODE, STOR LUE', bunn: '{navn} TRENGER STØRRE NISSELUE', mobil: 'STORT HODE, STOR LUE' },
    { topp: 'HELT RÅTT', bunn: 'SOM RAKFISK, MEN BRA. GRATULERER, {navn}', mobil: 'HELT RÅTT' },
  ],
  ingen: [
    { topp: '*KREKELYDER*', bunn: 'INGEN? SERIØST?', mobil: '*KREKELYDER*' },
    { topp: 'HALLO?', bunn: 'ER DET NOEN HJEMME?', mobil: 'HALLO?' },
    { topp: 'DETTE BLE KLEINT', bunn: 'SOM TALEN TIL SJEFEN', mobil: 'DETTE BLE KLEINT' },
    { topp: 'TELEPATI FUNKER IKKE', bunn: 'SVARET KOM ALDRI FRAM', mobil: 'TELEPATI FUNKER IKKE' },
    { topp: 'ALLE SÅ I GULVET', bunn: 'GULVET VISSTE DET HELLER IKKE', mobil: 'ALLE SÅ I GULVET' },
  ],
  sist: [
    { topp: 'Får kull i strømpa' },
    { topp: 'Må sitte ved barnebordet' },
    { topp: 'Har fast oppvaskvakt' },
    { topp: 'Får sokker. I år igjen.' },
    { topp: 'Må spise resten av lutefisken' },
  ],
};

const forrige = {};

// Tilfeldig variant, men aldri den samme to ganger på rad for samme hendelse.
export function trekkReaksjon(type, navn = '') {
  const liste = REAKSJONER[type];
  let i = Math.floor(Math.random() * liste.length);
  if (i === forrige[type]) i = (i + 1 + Math.floor(Math.random() * (liste.length - 1))) % liste.length;
  forrige[type] = i;
  const ut = { type };
  for (const [k, v] of Object.entries(liste[i])) ut[k] = v.replaceAll('{navn}', () => navn.toUpperCase());
  return ut;
}
