# Jobbsamlaren

En webbapp som samlar jobbannonser från flera källor och använder AI för att
matcha och rangordna dem mot användarens sökprofiler.

## Så fungerar Jobbsamlaren

Appen samlar jobbannonser från flera jobbsidor i en lista och håller ordning på
vilka jobb du är intresserad av och har sökt. Du loggar in med ditt eget konto.

I menyn finns Jobb, Sökta jobb, Sökprofiler, Jobbsidor, Om mig och
Inställningar. På mobilen ligger de under menyknappen högst upp.

Det enda som krävs för att komma igång är en sökprofil. Gemini-nyckeln, ditt
CV och _Om mig_ är valfria och behövs bara för AI-hjälpen.

### 1. Kom igång: konto och Gemini-nyckel

Skapa ett konto med namn, e-postadress och lösenord. Får du ett mejl med en
länk klickar du på den för att bekräfta adressen. Länken gäller i 24 timmar.

Vill du ha hjälp av AI lägger du in en egen Gemini-nyckel under
**Inställningar**. Den skapar du i
[Google AI Studio](https://aistudio.google.com/api-keys).

- **Med nyckel** kan du AI-ranka jobb, få förslag på sökprofiler från ditt CV
  och få utkast till personliga brev.
- **Utan nyckel** kan du fortfarande hämta jobb, sätta status och hålla koll på
  dina ansökningar.

Nyckeln sparas krypterad. Efteråt visas bara de fyra sista tecknen. Eventuell
kostnad och kvot ligger på ditt eget Google-konto.

### 2. Sökprofiler

En sökprofil beskriver vad du söker. Du kan ha upp till 10, till exempel en för
frontend och en för support. Under **Sökprofiler** väljer du _Ny sökprofil_ och
fyller i:

- **Roller och jobbtitlar:** det här styr sökningen. Skriv dem som de brukar stå
  i annonser.
- **Nyckelord:** breddar inte sökningen, men jobb som nämner dem hamnar högre
  upp i listan.
- **Platser:** orter eller län.
- **Arbetsformer:** distans, hybrid och på plats.
- **Exkludera ord i titeln:** jobb med orden i titeln sorteras bort, till exempel
  "chef".
- **Högsta erfarenhetskrav:** jobb som kräver fler år sorteras bort. Lämna tomt
  för obegränsat.
- **Jobbkällor:** var profilen ska söka. Alla är valda från början, se
  [Jobbkällor](#jobbkällor).

Tryck på **"Skapa och hämta jobb"**, så hämtas jobben direkt.

### 3. Skapa sökprofiler från ditt CV (valfritt)

Under **Sökprofiler** väljer du _Skapa från CV_ och laddar upp ditt CV som PDF
eller TXT, högst 4 MB. Du får upp till fem förslag som du kan ändra, godkänna
eller avvisa. Ingen profil skapas utan att du godkänner den.

Jobben hämtas inte direkt för de här profilerna. Tryck på _Hämta nya jobb_ när
profilen är skapad, eller vänta till nästa dagliga hämtning.

Filen sparas aldrig. Texten skickas till Gemini för analys och kastas sedan.

### Skapa ett CV och spara det som PDF (valfritt)

Under **CV och brev** fyller du i dina uppgifter en gång. Välj mellan fem mallar
och valfri färg; förhandsvisningen ändras direkt. Tryck på **Spara** för att spara
CV:t i appen, så kan du ändra det senare.

Har du redan ett CV trycker du på **Ladda upp gammalt CV** (PDF eller TXT, högst
4 MB), så fyller AI i formuläret. Det kräver din Gemini-nyckel. Filen sparas inte,
och inget i ditt sparade CV ändras förrän du trycker Spara.

Du kan också lägga till en profilbild (JPG, PNG eller WebP, högst 15 MB). Den
beskärs och krymps i webbläsaren innan den sparas.

**Spara som PDF** öppnar webbläsarens utskriftsruta. Välj _Spara som PDF_ som
skrivare.

Här finns också dina sparade personliga brev, högst tre. Med **Skriv eget brev**
skriver du ett brev utan annons och utan AI, i samma mallar och färger som CV:t.

### 4. Hämta jobb

Appen hämtar nya jobb automatiskt en gång per dygn (se
[Schemalagda sökningar](#schemalagda-sökningar)). Vill du se om det kommit något
nytt tidigare trycker du på **"Hämta nya jobb"** under _Jobb_ eller på
sökprofilen.

- Efteråt ser du hur många jobb som är nya och om någon källa inte gick att nå.
- Du kan hämta var femte minut per profil och högst 10 gånger i timmen totalt.

### 5. Gå igenom jobben

Under **Jobb** väljer du sökprofil högst upp. Du kan söka på titel eller företag,
filtrera på plats, arbetsform och källa, och sortera på relevans eller datum.

Sätt en status på varje jobb, så hamnar det under rätt flik:

- **Nya:** jobb du inte har tagit ställning till. Märket "Ny" försvinner när du
  öppnar annonsen, men jobbet ligger kvar här.
- **Intressanta:** jobb du vill spara.
- **Sökta:** jobb du har sökt. De hamnar också under _Sökta jobb_.
- **Inte aktuella:** jobb du har valt bort.
- **Exkluderade av filter:** jobb som profilens filter sorterade bort. På kortet
  står det varför.
- **Borttagna:** jobb du har tagit bort. Här kan du ta tillbaka dem.

**Ändra flera på en gång:** bocka i rutan på de jobb du vill ändra, eller
**"Markera alla"** ovanför listan. Sätt sedan status på dem eller ta bort dem. Finns
det fler jobb i fliken än de som visas kan du markera dem också. Under Borttagna kan
du ta tillbaka flera samtidigt.

**"Rensa listan"** tar bort de jobb som syns under Nya. Intressanta, sökta och
inte aktuella jobb ligger kvar. Ett borttaget jobb kommer inte tillbaka nästa
gång du hämtar.

### 6. Ta hjälp av AI (valfritt)

Tryck på de tre prickarna på ett jobb:

- **AI-ranka** jämför annonsen med din sökprofil. Du får en poäng från 0 till 100
  och skälen bakom. Om det framgår av annonsen ser du också arbetsform,
  senioritet och teknikstack.
- **Personligt brev** skriver ett utkast till just den annonsen. Spara först
  ditt CV under **CV och brev**, eller fyll i din erfarenhet under **Om mig**. Har
  du båda används båda, och säger de olika saker gäller CV:t. Tonläget väljer du
  under Om mig.

  Du kan ändra texten, välja mall och färg, kopiera och spara som PDF.

Brevet sparas först när du trycker **Spara**. Nästa gång öppnas det sparade brevet
utan nytt AI-anrop. Du kan ha högst tre brev; är det fullt väljer du vilket som
ersätts. Du kan göra högst fem AI-anrop i minuten. AI kan ha fel, så läs annonsen och brevet själv innan du
söker.

### 7. Sökta jobb

När du sätter ett jobb som _Sökt_ läggs det till här med dagens datum. Har du
sökt ett jobb någon annanstans lägger du till det själv. Då behövs bara titel,
företag och datum.

- Ansökningarna är grupperade per månad, med de senaste först.
- Sätt en status, till exempel Skickad, Intervju, Erbjudande eller Avslag.
- Skriv en anteckning, till exempel om kontaktperson eller vad du skickade med.

### 8. Jobbsidor

Här finns länkar till jobbsidor som appen inte hämtar från, till exempel LinkedIn
och Indeed. Du kan spara egna länkar, till exempel till en färdig sökning.

### Bra att veta

- Utgångna annonser döljs, men jobb du markerat som intressanta eller sökta
  ligger kvar.
- Tar du bort en sökprofil försvinner dess jobb, även de intressanta. Vill du
  behålla dem väljer du **Pausa** i stället.
- Ändrar du ett jobb från Sökt till en annan status tas ansökan bort från _Sökta
  jobb_, med datum och anteckning.
- Tar du bort en ansökan som kom från _Jobb_ ändras jobbet från Sökt till
  Intressant.
- Under **Inställningar** kan du byta lösenord, ladda ner dina data som en
  JSON-fil och radera kontot. En radering går inte att ångra.

## Teknik

- Next.js 16 med App Router, React 19 och TypeScript
- Tailwind CSS 4 och shadcn/ui (Base UI)
- Zod för validering vid systemgränser
- PostgreSQL med Prisma 7
- Better Auth med e-post och lösenord
- Gemini via användarens egen krypterade API-nyckel (BYOK)

## Kom igång

Krav: Node.js 22 eller senare och en PostgreSQL-databas.

Kopiera `.env.example` till `.env` och fyll i databas- och auth-värden. Skapa
`GEMINI_ENCRYPTION_KEY` som en slumpmässig 32-byte-nyckel kodad med base64.

```bash
npm install
npm run db:migrate
npm run dev
```

Öppna [http://localhost:3000](http://localhost:3000).

## Kontroller

```bash
npm run check
npm run build
```

`npm run check` kör ESLint, TypeScript, Vitest och Prettiers formatkontroll.

Faller `npm run build` med `Cannot read properties of null (reading
'useContext')` när sidorna förrenderas, är något i `.next` inaktuellt. Stoppa
dev-servern, ta bort hela `.next` och bygg igen. Det räcker inte alltid att ta
bort `.next/cache/turbopack` (10 december 2026 föll bygget ändå, men gick
igenom med tom `.next`). Mappen innehåller bara byggutdata och cache.

## Gemini-nycklar och rotation

Användarnas Gemini-nycklar valideras server-side och lagras med AES-256-GCM.
Användar-id ingår som autentiserad metadata, vilket hindrar att krypterad data
flyttas mellan konton. Nyckeln exponeras aldrig till klienten efter lagring.

Vid rotation:

1. Flytta nuvarande nyckel och version till
   `GEMINI_PREVIOUS_ENCRYPTION_KEY` respektive
   `GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION`.
2. Sätt en ny `GEMINI_ENCRYPTION_KEY` och höj
   `GEMINI_ENCRYPTION_KEY_VERSION`.
3. Behåll föregående nyckel tills alla credentials har krypterats om med den
   nya versionen. Det sker av sig självt när en användare gör ett AI-anrop,
   eller när hen sparar nyckeln igen. Kontrollera att inga gamla återstår:
   `SELECT count(*) FROM gemini_credential WHERE "keyVersion" <> <ny version>;`
   Ta sedan bort föregående nyckel ur secret store. Nycklar som fortfarande har
   den gamla versionen blir oläsliga, och användaren får spara sin nyckel igen.

## Funktioner

- **Sökprofiler** – skapa profiler med roller, nyckelord, platser och arbetsformer
- **Jobbmatchning** – annonser hämtas med knappen _Hämta nya jobb_ och matchas mot profiler
- **AI-klassificering** – Gemini rankar matchningar med relevanspoäng, skäl,
  arbetsform, senioritet och teknikstack
- **CV-analys** – ladda upp CV (PDF/TXT) och få AI-förslag på sökprofiler
- **Hantera jobblista** – sätt status (Intressant, Sökt, Inte aktuellt), ta bort
  enskilda jobb eller rensa de nya, och ta tillbaka borttagna
- **Sökta jobb** – följ upp ansökningar, även de som gjorts utanför appen
- **Personlig profil & personligt brev** – spara information om dig själv och
  generera anpassade personliga brev riktade till specifika annonser, eller skriv
  egna, och spara dem som PDF

## Jobbkällor

Varje sökprofil väljer vilka källor den ska söka i. Appen hämtar annonser från
följande sidor och företag:

| Källa                     | Vad som hämtas                                                 | Hur                                      |
| ------------------------- | -------------------------------------------------------------- | ---------------------------------------- |
| **Platsbanken**           | Arbetsförmedlingens annonser från hela Sverige                 | Öppet API (JobTech)                      |
| **ITjobb.se**             | IT-jobb, sökta efter profilens kategori och plats              | Scraper                                  |
| **Företag och bemanning** | Karriärsidorna hos 25 bolag som använder Teamtailor (se nedan) | Publika flöden (`jobs.json` + `jobs.md`) |
| **Sogeti / Capgemini**    | Lediga jobb hos Sogeti och Capgemini                           | Careergrains jobb-API                    |
| **Kommuner och regioner** | Lediga jobb hos 30 kommuner och 13 regioner (se nedan)         | Scraper + Varbis RSS                     |

Företagen och bemanningsbolagen som ingår: Job Solution, Nexer Tech Talent,
Nexer Recruit, Ants, Amendo, Thalamus IT, Planima, Avaron, Poolia, Skill,
Uniflex, Jurek, Hero, Prevas, Castra, B3 Consulting Group, Wise, Academic Work
(bara deras interna tjänster), Kry, Vardaga, Åhléns, Clas Ohlson, Oatly, Boozt
och Avanza. Alla har sina jobbsidor hos Teamtailor.

Appen söker bara hos de här bolagen, inte på alla Teamtailor-sidor. En profil
som väljer källan får alla 25 – enskilda bolag går inte att välja.

Kommunerna och regionerna som ingår:

- **Kommunernas egna jobbsidor:** Malmö, Helsingborg, Lund, Landskrona,
  Linköping, Norrköping, Mjölby, Örebro, Hallsberg, Askersund, Kumla, Laxå,
  Uppsala, Kalmar och Luleå
- **Regionernas egna jobbsidor:** Region Sörmland, Region Jönköpings län,
  Region Kronoberg och Region Gävleborg
- **Kommuner via Varbi:** Stockholm, Göteborg, Jönköping, Västerås, Umeå,
  Halmstad, Karlstad, Sundsvall, Nacka, Botkyrka, Haninge, Kungsbacka, Solna,
  Trollhättan och Sollentuna
- **Regioner via Varbi:** Region Stockholm, Västra Götalandsregionen, Region
  Östergötland, Region Värmland, Region Kalmar län, Region Gotland, Region
  Blekinge, Region Halland och Region Norrbotten

Profilens ort avgör vilka som söks. En kommun söks när profilen anger kommunen
eller länet, en region när profilen anger länet eller en kommun i länet (t.ex.
Borås för Västra Götalandsregionen). Regionjobben filtreras sedan på annonsens
ort, så Borås ger inte jobb i Skövde. "Stockholm" räknas som hela Stockholms
län. Tabellen över län och kommuner finns i
`src/integrations/shared/counties.ts`.

Nya källor läggs till som en ny mapp i `src/integrations/`. Nya Teamtailor-företag
läggs till i `src/integrations/teamtailor/client.ts`, nya kommunsidor i
`src/integrations/kommun/sites.ts` och nya Varbi-kunder i
`src/integrations/varbi/employers.ts`.

### Varför Teamtailor hämtas via jobs.json och jobs.md

Varje Teamtailor-sida har två publika flöden: `/jobs.json` med annonsernas fält
(titel, beskrivning, orter, datum, anställningsform) och `/jobs.md` med en rad
per annons (titel, orter och avdelning). Appen läser båda, sida för sida.

- **Färre anrop.** Förut lästes bolagens HTML-listor och sedan varje
  annonssida för sig, 56–172 anrop per profil. Nu räcker 34, med samma fält.
- **Samma eller fler träffar.** Många jobb hittas bara via avdelningen, t.ex.
  truckförare under "Lager & logistik". Avdelningen saknas i `jobs.json` men
  finns i `jobs.md`, så profilen matchas mot titel, orter och avdelning som
  förut. Med orterna i `jobs.json` hittas också annonser som bara säger
  "Flera platser".
- **Inte RSS.** `jobs.rss` slutar vid de första 100 annonserna, så stora bolag
  som Uniflex skulle tappa jobb.
- **Inte hela annonstexten.** Att matcha nyckelorden mot hela annonsen gav upp
  till tio gånger fler träffar, de flesta irrelevanta.
- **Samma id som förut,** så jobb som redan sparats känns igen och inte
  dubbleras.

Svarar något av flödena med fel, eller går ingen annons i `jobs.json` att
läsa, räknas bolaget som nere. Byter `jobs.md` format matchas annonserna på
titel och ort i stället: hellre färre träffar än inga. Mätningarna bakom valet
finns i `docs/jobbkallor.md`.

## Schemalagda sökningar

Jobben hämtas automatiskt en gång per dygn, kl. 05:00 UTC (06:00 svensk
vintertid, 07:00 sommartid), med schemat i `vercel.json`. De hämtas också med
knappen _Hämta nya jobb_ och när en profil skapas.

Vercel anropar `/api/cron/sync-jobs`, som är skyddad med `CRON_SECRET`
(Bearer-token). Vercel skickar token själv när `CRON_SECRET` är satt i
projektets miljövariabler. Saknas den svarar routen med 500 och inget hämtas.

Routen tar de aktiva sökprofiler som väntat längst, högst 50 per anrop, men
påbörjar ingen ny profil efter 200 sekunder. En körning hinner därför
oftast färre än 50 profiler; resten tas nästa dygn.

Efter synken städar routen (`src/data/cleanup.ts`), och loggar hur mycket som
togs bort:

- Borttagna jobb (_Ta bort_) raderas när annonsen gått ut eller inte setts hos
  källan på 30 dagar. Markeringen behövs bara så länge annonsen kan komma
  tillbaka.
- Annonser som ingen sökprofil har kvar raderas när de inte setts på 30 dagar.
- AI-anrop raderas efter 30 dagar. Loggen sparar bara vem och när, aldrig
  vilket jobb.

Jobb med status Läst, Intressant, Sökt eller Inte aktuellt rörs aldrig. Samma
städning körs när en admin klickar _Starta synk nu_ på /admin.

Gratisplanen (Hobby) tillåter högst en körning per dygn; ett tätare schema i
`vercel.json` stoppar driftsättningen. Lokalt (`npm run dev`) körs inget schema.

## Driftsättning på Vercel

**Miljövariabler** (Project Settings → Environment Variables):

| Variabel                       | Krävs      | Kommentar                                                                   |
| ------------------------------ | ---------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`                 | ja         | Neons adress med `-pooler`, används av appen                                |
| `DIRECT_URL`                   | rekommend. | Samma adress utan `-pooler`, används bara för migreringar                   |
| `BETTER_AUTH_SECRET`           | ja         | Minst 32 slumpmässiga tecken                                                |
| `BETTER_AUTH_URL`              | ja         | Den riktiga adressen, t.ex. `https://jobbsamlaren.se`                       |
| `GEMINI_ENCRYPTION_KEY`        | ja         | Base64-kodad 32-byte-nyckel. Utan den går nycklar inte att spara            |
| `GEMINI_MODEL`                 | nej        | Standard `gemini-3.5-flash`                                                 |
| `RESEND_API_KEY`, `EMAIL_FROM` | nej        | Slår på Glömt lösenord och mejlbekräftad radering                           |
| `CRON_SECRET`                  | ja         | Krävs för den dagliga hämtningen. Läses vid bygget: ny deploy efter ändring |

**Migreringar.** Vercel kör `npm run vercel-build`, som kör
`prisma migrate deploy` före `next build`, men bara när
`VERCEL_ENV=production`. Ett misslyckat migreringssteg stoppar bygget.
Förhandsversioner (preview) migrerar aldrig. Ge dem en egen Neon-gren som
`DATABASE_URL`, annars läser och skriver de i produktionsdatabasen.

**CI.** GitHub Actions (`.github/workflows/ci.yml`) kör `npm ci`,
`npx next typegen`, `npm run check` och `npm run build` vid varje push till
`main` och varje pull request, med platshållare i stället för riktiga
miljövariabler. Jobbet _Säkerhet_ validerar Prisma-schemat, kör `npm audit` och
letar efter hemligheter med gitleaks. CI når aldrig någon databas.

**Förhandsversioner (Preview) med testdatabas.** Görs i Vercel, inte i repot:

1. Koppla repot till Vercel (Git-integrationen). Varje push ger då en
   förhandsversion, och `main` blir produktion.
2. Skapa en egen Neon-gren för förhandsversionerna och sätt den som
   `DATABASE_URL` (och `DIRECT_URL`) för miljön **Preview**. Kör
   `prisma migrate deploy` mot grenen en gång för hand.
3. Ge Preview egna värden för `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` och
   `GEMINI_ENCRYPTION_KEY`, aldrig produktionens.
4. Prova första förhandsversionen för hand: startsidan och bilderna laddar, det
   går att logga in, och det går att skapa en sökprofil.

När Vercel är kopplat kör `.github/workflows/preview-smoke-test.yml`
röktestet (`scripts/smoke-test.mjs`) mot varje lyckad förhandsversion:
startsidan, bilderna, inloggning och registrering. Inloggning och att skapa en
sökprofil provas än så länge för hand. Är förhandsversionerna lösenordsskyddade
(Deployment Protection) läggs `VERCEL_AUTOMATION_BYPASS_SECRET` in som secret i
GitHub. Röktestet går också att köra lokalt:
`node scripts/smoke-test.mjs http://localhost:3000`.

**Gröna tester före produktion.** Jobbet på `main` kan starta Vercels bygge och
CI samtidigt. Med [Deployment Checks](https://vercel.com/docs/deployment-checks)
väntar Vercel med att släppa bygget till produktionsdomänen tills CI är grönt:
Project Settings → Deployment Checks → lägg till GitHub-kontrollen
**Kontroller och bygge** (och gärna **Säkerhet**).

**Admin.** /admin visar användare och jobbsynken och finns bara för rollen
`admin`. Den första adminen sätts direkt i databasen (Neons SQL Editor), efter
att kontot har registrerats:

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'din@adress.se';
```

Skriv rollen exakt `admin`, med små bokstäver och utan mellanslag. better-auth
godtar inget annat, och appen tolkar rollen likadant: med `Admin` ger /admin 404. Rollen läses vid varje sidvisning, så ingen ny inloggning behövs. Fler
admins görs sedan med knappen på /admin.

**Säkerhetsheaders** sätts för alla sidor i `next.config.ts`
(`src/lib/security/headers.ts`).

**Prova efter första driftsättningen:** registrering, skapa sökprofil och hämta
jobb, AI-ranka, personligt brev, CV-analys, ladda ner mina data och radera
konto. Med Resend: verifiera domänen i `EMAIL_FROM` och prova Glömt lösenord.

## CV-analys

Ladda upp ett CV (PDF/TXT) under _Sökprofiler → Skapa från CV_. Gemini
analyserar texten och föreslår sökprofiler baserat på roller, kompetenser och
erfarenhet. Inga profiler skapas utan godkännande. Filen sparas inte.

## Mallar för CV och brev

Sidan `/documents` sparar ett CV per användare i tabellen `cv` och högst tre
personliga brev i `cover_letter`. Mallarna ligger i
`src/components/documents/document.css` och används både i förhandsvisningen och i
utskriften. PDF:en skapas i webbläsaren och sparas inte.

## Projektstruktur

- `src/app` – routes, layouts och route handlers
- `src/components/ui` – shadcn-komponenter som ägs av projektet
- `src/lib` – delad domän- och infrastrukturkod
- `src/integrations` – jobbkällor (Platsbanken, ITjobb.se, Teamtailor,
  Sogeti/Capgemini och kommuner)
- `src/services/ai` – AI-tjänster (klassificering, CV-analys, personligt brev)
- `src/data` – dataåtkomst (Gemini-credentials)

Arbetet planeras i [GitHub-projektet](https://github.com/users/knixan/projects/29).
