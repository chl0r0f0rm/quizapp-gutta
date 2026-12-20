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

## Egne spørsmål

Trykk **Egne spørsmål** hos gamemaster. Du kan lage spørsmål med fire svar, eller slider der lagene gjetter et tall.
Nye spørsmål kommer med først i neste runde, så lenge kategorien passer til designet.
På Cloudflare ligger de trygt også når du legger ut en ny versjon. På laptopen ligger de i `egne-sporsmal.json`.
De to stedene deler ikke spørsmål, så legg dem inn der du skal spille.

## Poeng

Riktig svar gir 150 poeng med en gang og synker til 50 når de 20 sekundene er ute. Feil svar gir 0.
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
  Slider-spørsmål har et tall som `riktig`, og `min`, `maks` og `enhet` i stedet for `feil`.
- **Meme-tekster:** `lib/reaksjoner.mjs`
- **Design:** navn, figurer og tekster i `public/temaer.js`, farger og skrifter i `public/temaer.css`
- **Egne laglyder:** legg lydfiler (wav, mp3, m4a, ogg, flac) i `team_sounds`.
  De blir Lyd 1, Lyd 2 og så videre, før de innebygde. Bare de fire første sekundene spilles.
- **Innebygde laglyder:** `public/lyd.js`
- **Tid og poeng:** `REGLER` øverst i `lib/spill.mjs`

Start quizen på nytt etter at du har endret laglyder, spørsmål, tekster eller regler. På Cloudflare: push endringen.
