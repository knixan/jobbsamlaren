import Link from "next/link";
import { CircleHelpIcon } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  COVERED_MUNICIPALITIES,
  COVERED_REGIONS,
} from "@/integrations/kommun/coverage";
import { TEAMTAILOR_SITES } from "@/integrations/teamtailor/client";
import { CONTACT_EMAIL } from "@/lib/site";

type Question = {
  question: string;
  answer: React.ReactNode;
};

const leftColumn: Question[] = [
  {
    question: "Vad kostar det?",
    answer: (
      <p>
        Ingenting. Jobbsamlaren är gratis och drivs ideellt. AI-funktionerna
        använder din egen Gemini-nyckel, och Google har en gratisnivå som räcker
        långt. Vill du stödja tjänsten kan du ge en frivillig gåva.
      </p>
    ),
  },
  {
    question: "Behöver jag ett konto?",
    answer: (
      <p>
        Ja. Kontot behövs för att spara dina sökprofiler och följa upp jobben du
        hittat. Vi frågar bara efter namn, e-postadress och lösenord, och
        lösenordet sparas i hashad form.
      </p>
    ),
  },
  {
    question: "Var kommer jobben ifrån?",
    answer: (
      <p>
        Från Platsbanken, ITjobb.se, {TEAMTAILOR_SITES.length} konsult- och
        bemanningsföretag (bland andra Poolia, Jurek och Nexer), Sogeti och
        Capgemini samt {COVERED_MUNICIPALITIES.length} kommuner och{" "}
        {COVERED_REGIONS.length} regioner, bland andra Stockholm, Göteborg och
        Västra Götalandsregionen. Du väljer källor i varje sökprofil och hämtar
        nya jobb med knappen <em>Hämta nya jobb</em>.
      </p>
    ),
  },
];

const rightColumn: Question[] = [
  {
    question: "Vad är en Gemini-nyckel och behöver jag en?",
    answer: (
      <p>
        En egen API-nyckel från Google AI Studio. Utan den kan du söka jobb och
        hålla koll på din status. Med den får du AI-bedömning av annonserna,
        förslag på sökprofiler från ditt CV och hjälp med personliga brev.
        Nyckeln sparas krypterad, och efteråt visas bara de fyra sista tecknen.
      </p>
    ),
  },
  {
    question: "Hur fungerar AI-bedömningen?",
    answer: (
      <p>
        AI:n läser annonsen och jämför den med din sökprofil. Du får en poäng
        från 0 till 100 och skälen bakom, och ser arbetsform, senioritet och
        teknikstack. AI kan ha fel, så läs alltid annonsen innan du söker.
      </p>
    ),
  },
  {
    question: "Vad händer med mitt CV och mina uppgifter?",
    answer: (
      <p>
        En CV-fil som du laddar upp sparas aldrig. Texten läses ut, skickas till
        Gemini och kastas sedan. CV och brev som du själv väljer att spara
        ligger kvar på ditt konto tills du tar bort dem. Ber du AI skriva ett
        personligt brev skickas delar av ditt sparade CV till Gemini, men inte
        fälten för kontaktuppgifter. Vi använder ingen spårning, bara en cookie
        som håller dig inloggad. Under Inställningar kan du exportera eller
        radera allt. Läs mer i vår{" "}
        <Link href="/privacy">integritetspolicy</Link>.
      </p>
    ),
  },
];

/** Vanliga frågor på startsidan, i två kolumner. */
export function Faq() {
  return (
    <section
      id="vanliga-fragor"
      aria-labelledby="faq-title"
      className="scroll-mt-6 flex flex-col items-center gap-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <CircleHelpIcon
          aria-hidden="true"
          className="size-9 stroke-[1.5] text-foreground"
        />
        <h2 id="faq-title" data-thread="faq-title" className="landing-heading">
          <span className="landing-title-line landing-title-fade">
            Vanliga frågor
          </span>
        </h2>
      </div>

      <div
        data-thread="faq-list"
        className="grid w-full items-start gap-3 md:grid-cols-2 md:gap-x-8"
      >
        <FaqColumn questions={leftColumn} />
        <FaqColumn questions={rightColumn} />
      </div>

      <p data-thread="faq-end" className="text-sm text-muted-foreground">
        Hittar du inte svaret? Mejla{" "}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="font-semibold text-foreground underline underline-offset-4 hover:text-brand-accent"
        >
          {CONTACT_EMAIL}
        </a>
      </p>
    </section>
  );
}

function FaqColumn({ questions }: { questions: Question[] }) {
  return (
    <Accordion className="gap-3">
      {questions.map(({ question, answer }) => (
        <AccordionItem key={question} className="landing-faq-item px-5">
          <AccordionTrigger className="min-h-12 items-center py-3 text-[0.9375rem] font-semibold hover:no-underline">
            {question}
          </AccordionTrigger>
          <AccordionContent className="pb-5 leading-7 text-muted-foreground">
            {answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
