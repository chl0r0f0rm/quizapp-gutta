# Julequiz for gutta

Trenger bare Node.js (nodejs.org). Ingenting annet skal installeres.

## Sånn starter du

1. Dobbeltklikk `start.cmd`. Gamemaster-siden åpner seg. La det svarte vinduet stå åpent hele kvelden.
2. Koble laptopen til TV-en med HDMI, og velg «Utvid» (Windows + P).
3. Trykk **Åpne storskjermen**, dra vinduet over på TV-en og klikk én gang i det. Da får du fullskjerm og lov til å spille lyd.
4. Trykk **Lyd på TV** i gamemaster. Lyden og musikken er av til du gjør det.
5. Lagene skanner QR-koden på TV-en, skriver lagnavn og velger laglyd på mobilen. Lyden kan byttes helt til quizen starter.
6. Skriv navnet på quizen og velg design.
7. Trykk start. `Mellomrom` går videre, `M` slår lyden av og på.

Hold gamemaster-vinduet for deg selv, for der står fasiten.

## De tre skjermene

| Hvem | Adresse |
|---|---|
| Gamemaster på laptopen | `http://localhost:3000/gm` |
| Storskjerm på TV-en | `http://localhost:3000/tv` |
| Deltakere på mobilen | QR-koden på TV-en |

Mobilen kan holdes stående eller liggende. Liggende får svarene to kolonner, som på TV-en.
Har noen låst rotasjonen på telefonen, trykker de **Snu**.

## Navn og design

Gamemaster velger mellom Jul med gutta, Hyttekos, Nyttårsfest, Quizshow og Påskekos før quizen starter.
Alle skjermene bytter med en gang. Skriver du ikke noe navn, brukes det som hører til designet.
Påskekos trekker påskespørsmål, de andre trekker julespørsmål. De vanlige quizkategoriene er med i alle.
Nede til høyre velger du hvor mange av kategoriene som skal være **Vanlig quiz**, fra ingen til alle.

## Jeopardy

Velg **Jeopardy** hos gamemaster før start. Da spiller dere på et brett med fem spørsmål i hver kategori, fra 100 til 500 poeng.

1. Laget som har tur, velger rute på mobilen. Første lag trekkes.
2. Alle får en buzzer. Den åpner etter tre sekunder, og førstemann får svare.
3. Riktig svar gir poengene på ruta, og laget velger neste. Feil svar trekker like mange, og de andre får prøve.

Før start velger du om lagene skal få **fire alternativer** eller **skrive svaret selv**. Skriver de selv, godkjenner du svaret.
Sier de svaret høyt, kan du dømme før de har skrevet ferdig. Slider-spørsmål er ikke med.
Poengene på ruta kommer fra `niva` (1 til 5) i `sporsmal.json`. For egne spørsmål velger du det i skjemaet.

## Bondesjakk

Velg **Bondesjakk** hos gamemaster før start. Brettet har ni ruter med hver sin kategori.

1. Turen går på rundgang. Laget som har tur, velger rute på mobilen og svarer først.
2. Riktig svar tar ruta. Feil svar åpner buzzeren for de andre, og den som svarer riktig, stjeler ruta.
3. Tar ingen ruta, står den ledig med et nytt spørsmål neste gang.
4. Tre på rad vannrett, loddrett eller på skrå vinner. Blir brettet fullt, vinner laget med flest ruter.

Hver rute gir 100 poeng, og tre på rad gir 600 ekstra. Svarformen velges før start, som i Jeopardy.

## Spilleregler

Trykk **Spilleregler** hos gamemaster, eller åpne `/regler`. Siden forklarer klassisk quiz, Jeopardy og Bondesjakk med tegninger. Den viser ingen fasit, så den kan vises på TV-en eller sendes til lagene.

## Se gjennom spørsmålene

Trykk **Alle spørsmål** hos gamemaster. Der ligger alle kategoriene med spørsmål, svar og fasit, og du kan søke.
Siden åpner seg i en egen fane og krever vertskoden, akkurat som gamemaster. Ikke vis den på TV-en.

## Egne spørsmål

Trykk **Egne spørsmål** hos gamemaster. Du kan lage spørsmål med fire svar, eller slider der lagene gjetter et tall.
Nye spørsmål kommer med først i neste runde, så lenge kategorien passer til designet.
På Cloudflare ligger de trygt også når du legger ut en ny versjon. På laptopen ligger de i `egne-sporsmal.json`.
De to stedene deler ikke spørsmål, så legg dem inn der du skal spille.

## Poeng

Riktig svar gir 150 poeng med en gang og synker til 50 når de 20 sekundene er ute. Feil svar gir 0.

Streak: Etter tre riktige på rad gir hvert nye riktige svar 25 ekstra poeng, helt til laget svarer feil eller ikke svarer. Gjelder ikke Jeopardy.
På slider-spørsmål får de nærmeste mest, og den som er mer enn en femdel av skalaen unna, får 0.
Poengene vises først når fasiten kommer. Gamemaster kan gi eller ta 50 poeng.

## Hvis mobilene ikke kommer inn

- Laptop og mobiler må være på samme wifi, og ikke på gjestenett.
- Viser TV-en feil adresse, kan du velge en annen i gamemaster før start.
- Brannmuren på laptopen må slippe inn port 3000. På en jobb-laptop er det ofte IT som bestemmer det.
  Da er det enkleste å kopiere hele mappen til en privat maskin og starte den der.

## Legge quizen på Cloudflare

Da når mobilene quizen over internett, og brannmuren på laptopen spiller ingen rolle.

1. Gå til Workers på dash.cloudflare.com, opprett en ny Worker og velg å importere git-repoet.
2. Byggekommando: `node bygg.mjs`. Deploy-kommando: `npx wrangler deploy`. Navn: `quizapp-gutta`.
3. Når den er lagt ut: Settings → Variables and Secrets → legg til en **Secret** som heter `VERTSKODE`, med minst 10 tegn.
   Uten den kommer ingen inn som gamemaster. Ikke del den, for den gir tilgang til fasiten.
4. Åpne `/gm` på adressen du får, og skriv koden. Storskjermen ligger på `/tv`.

- Hver gang du pusher til git, legges en ny versjon ut. Ikke gjør det midt i quizen, for da forsvinner lagene og poengene.
- Alle med adressen kan bli med og laste ned sangene og laglydene.
- Hver sang kan være på høyst 25 MB.

## Endre innholdet

- **Musikk:** legg lydfiler (wav, mp3, m4a, ogg, flac) i denne mappen. De spilles i alfabetisk rekkefølge og begynner forfra.
- **Spørsmål:** `sporsmal.json`. Hvert spørsmål har `riktig`, tre `feil` og en `fakta` som vises etterpå.
  `niva` er vanskelighetsgraden i Jeopardy. `kunValg` betyr at spørsmålet ikke gir mening uten alternativene.
  Slider-spørsmål har et tall som `riktig`, og `min`, `maks` og `enhet` i stedet for `feil`.
- **Meme-tekster:** `lib/reaksjoner.mjs`
- **Design:** navn, figurer og tekster i `public/temaer.js`, farger og skrifter i `public/temaer.css`
- **Egne laglyder:** legg lydfiler (wav, mp3, m4a, ogg, flac) i `team_sounds`.
  De blir Lyd 1, Lyd 2 og så videre, før de innebygde. Bare de fire første sekundene spilles.
- **Innebygde laglyder:** `public/lyd.js`
- **Tid og poeng:** `REGLER` øverst i `lib/spill.mjs`

Start quizen på nytt etter at du har endret laglyder, spørsmål, tekster eller regler. På Cloudflare: push endringen.
