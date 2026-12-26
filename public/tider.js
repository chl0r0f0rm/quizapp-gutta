// Nedtellingene i spillet, i sekunder. Serveren og gamemaster bruker de samme tallene.
// vanlig gjelder til gamemaster velger noe annet. min og maks er det gamemaster får velge mellom.
export const TIDER = {
  kategori: { vanlig: 4, min: 1, maks: 30 }, // plakaten før hver ny kategori
  les: { vanlig: 3, min: 1, maks: 60 }, // spørsmålet vises, men svarknappene er låst
  tempo: { vanlig: 0.4, min: 0.1, maks: 2, desimaler: 1 }, // Jeopardy: så lenge går det mellom hvert ord i spørsmålet
  svar: { vanlig: 20, min: 5, maks: 180 }, // tid til å svare, og tida poengene synker over
  fasit: { vanlig: 12, min: 5, maks: 60 }, // fasiten vises, når quizen går av seg selv
  tavle: { vanlig: 8, min: 3, maks: 60 }, // poengtavla mellom kategoriene, når quizen går av seg selv
  buzz: { vanlig: 20, min: 3, maks: 180 }, // tid til å trykke på buzzeren
  velg: { vanlig: 10, min: 3, maks: 120 }, // tid til å velge blant alternativene når man har ordet
  skriv: { vanlig: 45, min: 10, maks: 300 }, // tid til å skrive svaret når man har ordet
  bloff: { vanlig: 60, min: 10, maks: 300 }, // Bløffen: finne på en løgn
  gjett: { vanlig: 30, min: 5, maks: 180 }, // Bløffen: velge det dere tror er sant
  stem: { vanlig: 25, min: 5, maks: 180 }, // Hvem i rommet: stemme
  ord: { vanlig: 15, min: 5, maks: 60 }, // Tegn og gjett: velge ord
  tegn: { vanlig: 80, min: 20, maks: 300 }, // Tegn og gjett: tegne og gjette
  spok: { vanlig: 5, min: 1, maks: 30 }, // Siste lag står: så lenge plager et spøkelse mobilen
};

// Det gamemaster kan stille på i hver spillform. skriv: lagene skriver svaret i stedet for å velge.
// auto: quizen går av seg selv, så fasiten og poengtavla har også en klokke.
export function tiderFor(form, skriv = false, auto = false) {
  const svare = skriv ? 'skriv' : 'velg';
  return {
    klassisk: { kategori: 'Kategoriplakat', les: 'Før svarene åpner', svar: 'Tid til å svare', ...(auto && { fasit: 'Fasit', tavle: 'Poengtavle' }) },
    jeopardy: { tempo: 'Mellom hvert ord', buzz: 'Buzze etter siste ord', [svare]: 'Svare etter buzz' },
    bondesjakk: { les: 'Før {laget|spilleren} kan svare', [svare]: 'Tid til å svare', buzz: 'Buzze for å stjele' },
    overlev: { les: 'Før svarene åpner', svar: 'Tid til å svare', spok: 'Spøkelsene plager i' },
    bloff: { bloff: 'Skrive løgnen', gjett: 'Finne sannheten' },
    hvem: { stem: 'Tid til å stemme' },
    tegn: { ord: 'Velge ord', tegn: 'Tegne og gjette' },
  }[form];
}

// Hele sekunder innenfor grensene, eller tideler der det trengs. Er det ikke et tall, gjelder det vanlige.
export function rensTid(navn, sek) {
  const { vanlig, min, maks, desimaler = 0 } = TIDER[navn];
  const hakk = 10 ** desimaler;
  return typeof sek === 'number' && Number.isFinite(sek) ? Math.min(maks, Math.max(min, Math.round(sek * hakk) / hakk)) : vanlig;
}
