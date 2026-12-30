import Link from "next/link";

import { LegalDocument, LegalSection } from "@/components/legal/legal-document";
import { CONTACT_EMAIL } from "@/lib/site";

export function Terms() {
  return (
    <LegalDocument
      title="Villkor"
      updated="30 december 2026"
      intro={
        <p>
          Genom att skapa ett konto godkänner du villkoren nedan. Hur vi
          hanterar dina uppgifter står i{" "}
          <Link href="/privacy">integritetspolicyn</Link>. Frågor skickar du
          till <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      }
    >
      <LegalSection title="Tjänsten">
        <p>
          Jobbsamlaren hämtar jobbannonser från Platsbanken, ITjobb.se,
          arbetsgivares egna karriärsidor och kommuners och regioners jobbsidor,
          och matchar dem mot dina sökprofiler. Du kan också skapa CV och
          personliga brev. Tjänsten är gratis och drivs ideellt, utan garantier
          om att den alltid fungerar eller är tillgänglig.
        </p>
      </LegalSection>

      <LegalSection title="Annonserna">
        <p>
          Annonserna kommer från tredje part. Vi ansvarar inte för att de är
          korrekta, aktuella eller fortfarande öppna. Kontrollera alltid
          annonsen hos arbetsgivaren innan du söker.
        </p>
      </LegalSection>

      <LegalSection title="AI-funktioner och din Gemini-nyckel">
        <p>
          AI-rankning, förslag från CV, ifyllning av CV:t och personliga brev är
          förslag, och AI kan ha fel. Läs igenom och rätta dem innan du använder
          dem. Du ansvarar för att uppgifterna i det du skickar till en
          arbetsgivare stämmer.
        </p>
        <p>
          När du ber AI skriva ett personligt brev används annonsen, Om mig och
          delar av ditt sparade CV. Vad som skickas till Google står i{" "}
          <Link href="/privacy">integritetspolicyn</Link>. Du använder din egen
          Gemini-nyckel: kostnader och kvoter hos Google står du för, och
          Googles villkor gäller för nyckeln.
        </p>
      </LegalSection>

      <LegalSection title="Tillåten användning">
        <p>
          Ladda bara upp sådant du har rätt att dela. Du får inte missbruka
          tjänsten, till exempel genom att försöka komma åt andras konton,
          belasta den med automatiserade anrop eller skrapa innehåll från den.
          Vid missbruk kan vi stänga av kontot.
        </p>
      </LegalSection>

      <LegalSection title="Ändringar och tillämplig lag">
        <p>
          Datumet överst visar senaste ändringen. Större ändringar berättar vi
          om i appen. Svensk lag gäller.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
