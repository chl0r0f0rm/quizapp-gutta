# Kvisster

Quiz med storskjerm, gamemaster og mobiler. `LES-MEG.md` forklarer spillformene, innstillingene og hvor innholdet endres.

## Før du begynner

- Les `~\Desktop\test-spill\HR-teamet\samarbeidsregler.md`. Der står hvem som eier hva, og hva som krever et ja.
- Alle agenter skal ha riktig modell etter rollen. Slå opp rollen i `~\Desktop\test-spill\vibe-code-studio\modeller.json` før du starter en økt eller underagent, og oppgi modellen uttrykkelig. Hvilken rolle som er hva, står i samarbeidsreglene.

## Push legger ut spillet

Hver push til `main` legger ut en ny versjon på Cloudflare og **stenger alle rom som er åpne**. Spør brukeren først. Øk versjonsnummeret i `public/forside.html` før hver opplasting.

## Kode

- Quizen kjører to steder: `server.mjs` på laptopen og `worker.mjs` på Cloudflare. Reglene de deler, ligger i `lib/`. Endrer du den ene, sjekk om den andre trenger det samme.
- `dist/` lages av `bygg.mjs`. Endre i `public/`, aldri i `dist/`.
- Bløffen er skjult med vilje. Ikke fjern koden, og ikke ta den fram igjen uten at brukeren ber om det.

## Kjøre

```powershell
node server.mjs
```

Åpne http://localhost:3000. Start på nytt etter endringer i spørsmål, lyder, tekster eller regler. Når du prøver noe, bruk en annen port med `$env:PORT`, og en egen fil for egne spørsmål med `$env:EGNE_SPORSMAL`.

Det finnes ingen automatiske tester. Prøv endringen i nettleseren, og si hva du ikke har prøvd.

## Kommandoer på denne PC-en

- **Bruk PowerShell, aldri Bash.** Bash stopper i oppstarten (`/usr/bin/ln: Permission denied`).
- **Skriv kode til en fil med Write i scratchpad, og kjør fila** med `node`. Kode limt inn i kommandoen gir skrivefeil og utløser sperrene i PowerShell.
- **Bruk hele stier**, ikke `..\`. Det stoppes ofte.
- **Slett i en egen kommando.** Sperren mot sletting slår også ut på ordet «del» i vanlig tekst, for det betyr slett i PowerShell.
- **PowerShell er versjon 5.1 og låst** (Constrained Language Mode). `[IO.File]::`, `[Math]::`, `[pscustomobject]@{}` og `New-Object` på de fleste typer feiler. Bruk Read og Edit på filer, og `node` til resten.
- Ta med `-Encoding utf8` når PowerShell leser eller skriver filer. Ellers blir æ, ø og å ødelagt.
- Les en fil med Read før du skriver over den med Write. Ellers feiler det.
- Glob og Grep tar ikke mønstre inni hverandre. Skriv `{a,b,c}`, ikke `{a,{b,c}}`.

Norsk bokmål til brukeren, i spillet og i kommentarer i koden.
