// Tekstene til meme-reaksjonene. {navn} byttes ut med spilleren det gjelder.
// topp/bunn vises på TV-en, mobil vises på spillerens egen telefon. {DERE|DU} følger valget mellom lag og spillere.
// Ett sett for hvert design i public/temaer.js.
export const REAKSJONER = {
  gutta: {
    // Første lag som svarer. Vises som en stripe, så spørsmålet fortsatt kan leses.
    forst: [
      { topp: 'RASKESTE FINGER I BYGDA', bunn: '{navn}', mobil: 'RASKESTE FINGER I BYGDA' },
      { topp: 'TOMMEL MED TURBO', bunn: '{navn}', mobil: 'TOMMEL MED TURBO' },
      { topp: 'VENTET IKKE PÅ HJERNEN', bunn: '{navn}', mobil: '{DERE|DU} VENTET IKKE PÅ HJERNEN' },
      { topp: 'HOLDT PÅ Å KNUSE SKJERMEN', bunn: '{navn}', mobil: 'ROLIG NÅ, KOMPIS' },
      { topp: 'LUKTET GRATIS AKEVITT', bunn: '{navn}', mobil: 'HER GIKK DET UNNA' },
    ],
    feil: [
      { topp: 'NEI ASSÅ', bunn: 'INGEN KLARTE DEN. {navn} VAR IKKE ENGANG I NÆRHETEN', mobil: 'NEI ASSÅ' },
      { topp: 'SKAM DEG', bunn: 'INGEN RISKREM PÅ NOEN, SPESIELT IKKE {navn}', mobil: 'SKAM DEG' },
      { topp: 'HELT PÅ BÆRTUR', bunn: 'HELE GJENGEN. I DESEMBER.', mobil: 'HELT PÅ BÆRTUR' },
      { topp: 'BESTEMOR ER SKUFFA', bunn: 'ALLE BOMMET, OG HUN HADDE TROA PÅ {navn}', mobil: 'BESTEMOR ER SKUFFA' },
      { topp: 'SVARTE DERE MED ALBUEN?', bunn: 'NULL RIKTIGE. {navn} TRYKKET I HVERT FALL', mobil: 'SVARTE {DERE|DU} MED ALBUEN?' },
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
  },
  hytta: {
    forst: [
      { topp: 'RASKERE ENN VAFFELJERNET', bunn: '{navn}', mobil: 'RASKERE ENN VAFFELJERNET' },
      { topp: 'FØRST I LØYPA', bunn: '{navn}', mobil: 'FØRST I LØYPA' },
      { topp: 'KVIKK SOM ET EKORN', bunn: '{navn}', mobil: 'KVIKK SOM ET EKORN' },
      { topp: 'SATT KLAR MED TOMMELEN', bunn: '{navn}', mobil: 'SATT KLAR MED TOMMELEN' },
      { topp: 'UNNABAKKE HELE VEIEN', bunn: '{navn}', mobil: 'UNNABAKKE HELE VEIEN' },
    ],
    feil: [
      { topp: 'BOM I BAKKEN', bunn: 'INGEN KLARTE DEN. {navn} VAR HELT SIKKER', mobil: 'BOM I BAKKEN' },
      { topp: 'FEIL LØYPE', bunn: 'HELE GJENGEN GIKK FEIL. SNU VED NESTE MERKE', mobil: 'FEIL LØYPE' },
      { topp: 'INGEN FYR I PEISEN', bunn: 'ALLE BOMMET, IKKE BARE {navn}', mobil: 'INGEN FYR I PEISEN' },
      { topp: 'DET VAR NOK EN ELG', bunn: 'DERE SÅ NOE, MEN IKKE SVARET', mobil: 'DET VAR NOK EN ELG' },
      { topp: 'VAFFELEN BLE BRENT', bunn: 'INGEN RIKTIGE. {navn} TAR NESTE RØRE', mobil: 'VAFFELEN BLE BRENT' },
    ],
    riktig: [
      { topp: 'FULL FYR I PEISEN', bunn: '{navn} KUNNE DET', mobil: 'FULL FYR I PEISEN' },
      { topp: 'STERKT SOM KOKEKAFFE', bunn: 'DET ER RIKTIG, {navn}', mobil: 'STERKT SOM KOKEKAFFE' },
      { topp: 'FØRSTE VAFFEL ER KLAR', bunn: 'OG DEN GÅR TIL {navn}', mobil: 'FØRSTE VAFFEL ER KLAR' },
      { topp: 'KLOK SOM EN UGLE', bunn: 'UGLA ER IMPONERT, {navn}', mobil: 'KLOK SOM EN UGLE' },
      { topp: 'GULL I HYTTERENNET', bunn: '{navn} ØVERST PÅ PALLEN', mobil: 'GULL I HYTTERENNET' },
    ],
    ingen: [
      { topp: '*KNITRING FRA PEISEN*', bunn: 'INGEN SVARTE?', mobil: '*KNITRING FRA PEISEN*' },
      { topp: 'FROSSET FAST?', bunn: 'TIN TOMLENE TIL NESTE GANG', mobil: 'FROSSET FAST?' },
      { topp: 'STILLE SOM NYSNØ', bunn: 'INGEN SVARTE', mobil: 'STILLE SOM NYSNØ' },
      { topp: 'INGEN DEKNING?', bunn: 'SVARET KOM ALDRI NED FRA FJELLET', mobil: 'INGEN DEKNING?' },
      { topp: 'TOK DERE KVELDEN?', bunn: 'KLOKKA ER IKKE SÅ MYE', mobil: 'TOK {DERE|DU} KVELDEN?' },
    ],
    sist: [
      { topp: 'Må hente ved' },
      { topp: 'Tar oppvasken' },
      { topp: 'Må måke trappa' },
      { topp: 'Fikk den våte sokken' },
      { topp: 'Sover på gulvet' },
    ],
  },
  nyttar: {
    forst: [
      { topp: 'RASKERE ENN EN RAKETT', bunn: '{navn}', mobil: 'RASKERE ENN EN RAKETT' },
      { topp: 'TYVSTARTET NESTEN', bunn: '{navn}', mobil: 'TYVSTARTET NESTEN' },
      { topp: 'FØRST TIL GODTEBORDET', bunn: '{navn}', mobil: 'FØRST TIL GODTEBORDET' },
      { topp: 'KORT LUNTE', bunn: '{navn}', mobil: 'KORT LUNTE' },
      { topp: 'TOMMEL I FESTFORM', bunn: '{navn}', mobil: 'TOMMEL I FESTFORM' },
    ],
    feil: [
      { topp: 'RAKETTEN BLE VÅT', bunn: 'INGEN KLARTE DEN. {navn} VAR HELT SIKKER', mobil: 'RAKETTEN BLE VÅT' },
      { topp: 'BARE RØYK', bunn: 'DET SMALT IKKE FOR {navn} HELLER', mobil: 'BARE RØYK' },
      { topp: 'NYTT ÅR, SAMME FEIL', bunn: 'INGEN RIKTIGE I HELE SALEN', mobil: 'NYTT ÅR, SAMME FEIL' },
      { topp: 'FEIL FORSETT', bunn: 'TIL NESTE ÅR ØVER VI MER, {navn}', mobil: 'FEIL FORSETT' },
      { topp: 'TRE, TO, EN, NEI', bunn: 'ALLE BOMMET', mobil: 'TRE, TO, EN, NEI' },
    ],
    riktig: [
      { topp: 'FULLT FYRVERKERI', bunn: '{navn} KUNNE DET', mobil: 'FULLT FYRVERKERI' },
      { topp: 'ÅRETS SVAR', bunn: 'OG DET KOM FRA {navn}', mobil: 'ÅRETS SVAR' },
      { topp: 'DETTE SKINNER', bunn: 'DET ER RIKTIG, {navn}', mobil: 'DETTE SKINNER' },
      { topp: 'GLITTER OVERALT', bunn: 'TAKKET VÆRE {navn}', mobil: 'GLITTER OVERALT' },
      { topp: 'RETT TIL VÆRS', bunn: '{navn} TRAFF', mobil: 'RETT TIL VÆRS' },
    ],
    ingen: [
      { topp: '*STILLHET FØR TOLV*', bunn: 'INGEN SVARTE', mobil: '*STILLHET FØR TOLV*' },
      { topp: 'SOVNET DERE?', bunn: 'DET ER IKKE MIDNATT ENNÅ', mobil: 'SOVNET {DERE|DU}?' },
      { topp: 'HALLO DER INNE?', bunn: 'FESTEN ER HER UTE', mobil: 'HALLO DER INNE?' },
      { topp: 'LUNTA SLUKNET', bunn: 'INGEN SVARTE', mobil: 'LUNTA SLUKNET' },
      { topp: 'TOK DERE PAUSE?', bunn: 'DET GJORDE IKKE KLOKKA', mobil: 'TOK {DERE|DU} PAUSE?' },
    ],
    sist: [
      { topp: 'Rydder 1. januar' },
      { topp: 'Fikk den tomme skåla' },
      { topp: 'Må holde tale' },
      { topp: 'Holder søppelsekken' },
      { topp: 'Feier opp glitteret' },
    ],
  },
  show: {
    forst: [
      { topp: 'RASKEST PÅ KNAPPEN', bunn: '{navn}', mobil: 'RASKEST PÅ KNAPPEN' },
      { topp: 'TOMMEL PÅ AUTOPILOT', bunn: '{navn}', mobil: 'TOMMEL PÅ AUTOPILOT' },
      { topp: 'DROPPET TENKEPAUSEN', bunn: '{navn}', mobil: 'DROPPET TENKEPAUSEN' },
      { topp: 'FØRST I STUDIO', bunn: '{navn}', mobil: 'FØRST I STUDIO' },
      { topp: 'VENTET IKKE PÅ REGISSØREN', bunn: '{navn}', mobil: 'VENTET IKKE PÅ REGISSØREN' },
    ],
    feil: [
      { topp: 'BZZZZT', bunn: 'INGEN RIKTIGE. {navn} VAR HELT SIKKER', mobil: 'BZZZZT' },
      { topp: 'FEIL KANAL', bunn: 'SVARET GIKK PÅ DEN ANDRE, {navn}', mobil: 'FEIL KANAL' },
      { topp: 'TEKNISK FEIL', bunn: 'DEN SITTER MELLOM ØRENE', mobil: 'TEKNISK FEIL' },
      { topp: 'VI TAR EN PAUSE', bunn: 'INGEN KLARTE DEN, IKKE {navn} HELLER', mobil: 'VI TAR EN PAUSE' },
      { topp: 'PUBLIKUM SUKKER', bunn: 'HELE PANELET BOMMET', mobil: 'PUBLIKUM SUKKER' },
    ],
    riktig: [
      { topp: 'DET ER RIKTIG!', bunn: 'GI EN KLAPP FOR {navn}', mobil: 'DET ER RIKTIG!' },
      { topp: 'STÅENDE APPLAUS', bunn: 'SALEN REISER SEG FOR {navn}', mobil: 'STÅENDE APPLAUS' },
      { topp: 'VANDRENDE LEKSIKON', bunn: 'BLA OPP PÅ {navn}', mobil: 'VANDRENDE LEKSIKON' },
      { topp: 'RETT I BLINKEN', bunn: '{navn} KUNNE DET', mobil: 'RETT I BLINKEN' },
      { topp: 'MESTERLIG', bunn: 'TA DEG EN RUNDE I STUDIO, {navn}', mobil: 'MESTERLIG' },
    ],
    ingen: [
      { topp: '*TESTBILDE*', bunn: 'INGEN SVARTE', mobil: '*TESTBILDE*' },
      { topp: 'HALLO, STUDIO?', bunn: 'VI HØRER INGENTING', mobil: 'HALLO, STUDIO?' },
      { topp: 'TIDA ER UTE', bunn: 'OG INGEN SA NOE', mobil: 'TIDA ER UTE' },
      { topp: 'DØDTID PÅ LUFTA', bunn: 'NOEN MÅ TRYKKE PÅ NOE', mobil: 'DØDTID PÅ LUFTA' },
      { topp: 'MIKROFONEN VAR AV', bunn: 'TOMLENE VAR DET OGSÅ', mobil: 'MIKROFONEN VAR AV' },
    ],
    sist: [
      { topp: 'Får trøstepremien' },
      { topp: 'Vinner en kulepenn' },
      { topp: 'Vasker studio' },
      { topp: 'Må øve til neste gang' },
      { topp: 'Holder kabelen' },
    ],
  },
  paske: {
    forst: [
      { topp: 'RASK SOM EN HARE', bunn: '{navn}', mobil: 'RASK SOM EN HARE' },
      { topp: 'FØRST TIL PÅSKEEGGET', bunn: '{navn}', mobil: 'FØRST TIL PÅSKEEGGET' },
      { topp: 'HOPPET RETT I DET', bunn: '{navn}', mobil: '{DERE|DU} HOPPET RETT I DET' },
      { topp: 'PÅ SUKKER SIDEN FROKOST', bunn: '{navn}', mobil: 'PÅ SUKKER SIDEN FROKOST' },
      { topp: 'KLEKKET TIDLIG', bunn: '{navn}', mobil: '{DERE|DU} KLEKKET TIDLIG' },
    ],
    feil: [
      { topp: 'EGGET VAR TOMT', bunn: 'INGEN KLARTE DEN. {navn} VAR HELT SIKKER', mobil: 'EGGET VAR TOMT' },
      { topp: 'DÅRLIG SKIFØRE', bunn: 'DET GLAPP FOR ALLE, OGSÅ FOR {navn}', mobil: 'DÅRLIG SKIFØRE' },
      { topp: 'INGEN SKAM Å SNU', bunn: 'HELE GJENGEN GIKK FEIL VEI', mobil: 'INGEN SKAM Å SNU' },
      { topp: 'HAREN RISTER PÅ ØRENE', bunn: 'OG DET ER LANGE ØRER, {navn}', mobil: 'HAREN RISTER PÅ ØRENE' },
      { topp: 'SOLBRENT HJERNE', bunn: 'NULL RIKTIGE. HUSK SOLKREM, {navn}', mobil: 'SOLBRENT HJERNE' },
    ],
    riktig: [
      { topp: 'GULLEGG', bunn: 'OG DET VAR {navn} SOM LA DET', mobil: 'GULLEGG' },
      { topp: 'MYSTERIET ER LØST', bunn: 'DETEKTIVEN VAR {navn}', mobil: 'MYSTERIET ER LØST' },
      { topp: 'FULLT PÅSKEEGG', bunn: '{navn} KUNNE DET', mobil: 'FULLT PÅSKEEGG' },
      { topp: 'SOL FRA SKYFRI HIMMEL', bunn: 'DET ER RIKTIG, {navn}', mobil: 'SOL FRA SKYFRI HIMMEL' },
      { topp: 'KLOK SOM EN HØNE', bunn: 'OG DET ER MENT PENT, {navn}', mobil: 'KLOK SOM EN HØNE' },
    ],
    ingen: [
      { topp: '*SVAK PIPING*', bunn: 'INGEN SVARTE', mobil: '*SVAK PIPING*' },
      { topp: 'LIGGER DERE I SOLVEGGEN?', bunn: 'DET ER QUIZ', mobil: 'LIGGER {DERE|DU} I SOLVEGGEN?' },
      { topp: 'INGEN KLEKKET', bunn: 'RUG LITT TIL PÅ NESTE', mobil: 'INGEN KLEKKET' },
      { topp: 'SVARET ER GJEMT', bunn: 'LET BAK SOFAEN', mobil: 'SVARET ER GJEMT' },
      { topp: 'STILLE SOM LANGFREDAG', bunn: 'INGEN SVARTE', mobil: 'STILLE SOM LANGFREDAG' },
    ],
    sist: [
      { topp: 'Fikk det tomme egget' },
      { topp: 'Må plukke appelsinskall' },
      { topp: 'Bærer alle skiene hjem' },
      { topp: 'Fikk bare lakrisen' },
      { topp: 'Må grave fram bilen' },
    ],
  },
  // Roligere, og i vanlige bokstaver.
  jobb: {
    forst: [
      { topp: 'Raskest ute', bunn: '{navn}', mobil: 'Raskest ute' },
      { topp: 'Først på knappen', bunn: '{navn}', mobil: 'Først på knappen' },
      { topp: 'Trengte ingen betenkningstid', bunn: '{navn}', mobil: 'Raskt levert' },
    ],
    feil: [
      { topp: 'Ikke denne gangen', bunn: 'Ingen hadde riktig svar', mobil: 'Ikke denne gangen' },
      { topp: 'Den var vanskelig', bunn: 'Ingen klarte den', mobil: 'Den var vanskelig' },
      { topp: 'Godt forsøk', bunn: 'Men ingen riktige', mobil: 'Godt forsøk' },
    ],
    riktig: [
      { topp: 'Helt riktig', bunn: '{navn} var raskest', mobil: 'Helt riktig' },
      { topp: 'Godt svart', bunn: '{navn} kunne det', mobil: 'Godt svart' },
      { topp: 'Imponerende', bunn: 'Raskest med riktig svar: {navn}', mobil: 'Imponerende' },
    ],
    ingen: [
      { topp: 'Ingen svar', bunn: 'Da går vi videre', mobil: 'Ingen svar' },
      { topp: 'Helt stille', bunn: 'Ingen rakk å svare', mobil: 'Rakk ikke å svare' },
      { topp: 'Tenkepause', bunn: 'Ny sjanse på neste', mobil: 'Tenkepause' },
    ],
    sist: [
      { topp: 'Har mest å hente' },
      { topp: 'Sparer på kreftene' },
      { topp: 'Henter kaffe' },
    ],
    naer: [
      { topp: 'Nærmest', bunn: '{navn} var {unna} unna', mobil: 'Nærmest av alle' },
      { topp: 'Godt anslått', bunn: '{navn} bommet med {unna}', mobil: 'Godt anslått' },
    ],
    blink: [
      { topp: 'Helt nøyaktig', bunn: '{navn} traff tallet', mobil: 'Helt nøyaktig' },
      { topp: 'Midt i blinken', bunn: '{navn} hadde det riktige tallet', mobil: 'Midt i blinken' },
    ],
    delvis: [{ mobil: 'Nær nok til poeng' }, { mobil: 'Godt øyemål' }],
  },
};

// Slider-spørsmål, like i alle design som ikke har sine egne. {unna} er hvor langt fra riktig svar det beste laget var.
const SLIDER = {
  naer: [
    { topp: 'NÆRMEST PINNEN', bunn: '{navn} BOMMET MED {unna}', mobil: 'NÆRMEST AV ALLE' },
    { topp: 'MÅLEBÅND I ØYET', bunn: '{navn} VAR BARE {unna} UNNA', mobil: 'MÅLEBÅND I ØYET' },
    { topp: 'PÅ SLUMP, MEN PENT', bunn: '{navn} VAR NÆRMEST, {unna} UNNA', mobil: '{DERE|DU} VAR NÆRMEST' },
  ],
  blink: [
    { topp: 'MIDT I BLINKEN', bunn: '{navn} TRAFF HELT NØYAKTIG', mobil: 'MIDT I BLINKEN' },
    { topp: 'DETTE ER MISTENKELIG', bunn: '{navn} TRAFF PÅ KRONA', mobil: 'PÅ KRONA. MISTENKELIG.' },
  ],
  delvis: [
    { mobil: 'IKKE VERST' },
    { mobil: 'GODT ØYEMÅL' },
    { mobil: 'LITT SKJEVT, MEN GREIT' },
  ],
};

const forrige = {};

// Tilfeldig variant, men aldri den samme to ganger på rad for samme hendelse.
export function trekkReaksjon(tema, type, navn = '', unna = '') {
  const liste = REAKSJONER[tema][type] ?? SLIDER[type];
  const store = (x) => (tema === 'jobb' ? x : x.toUpperCase());
  let i = Math.floor(Math.random() * liste.length);
  if (i === forrige[type]) i = (i + 1 + Math.floor(Math.random() * (liste.length - 1))) % liste.length;
  forrige[type] = i;
  const ut = { type: SLIDER[type] ? 'riktig' : type };
  for (const [k, v] of Object.entries(liste[i])) ut[k] = v.replaceAll('{unna}', () => store(unna)).replaceAll('{navn}', () => store(navn));
  return ut;
}
