import Image from "next/image";
import {
  CheckIcon,
  ExternalLinkIcon,
  LinkIcon,
  LockIcon,
  SearchIcon,
  SparklesIcon,
  type LucideIcon,
} from "lucide-react";

import { HowItWorksSteps } from "@/components/landing/how-it-works-steps";
import { ProductDemo } from "@/components/landing/product-demo";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CAREERGRAIN_BRANDS } from "@/integrations/careergrain/client";
import {
  COVERED_MUNICIPALITIES,
  COVERED_REGIONS,
} from "@/integrations/kommun/coverage";
import { TEAMTAILOR_SITES } from "@/integrations/teamtailor/client";

const aiFeatures = [
  "Matchningspoäng med förklaring",
  "Förslag på sökprofiler från ditt CV",
  "Utkast till personliga brev",
];

const sourceGroups = [
  { title: "Jobbsidor", names: ["Platsbanken", "ITjobb.se"] },
  {
    title: "Företag via Teamtailor",
    names: TEAMTAILOR_SITES.map(({ name }) => name),
  },
  { title: "Företag via Careergrain", names: CAREERGRAIN_BRANDS },
  { title: "Kommuner", names: COVERED_MUNICIPALITIES },
  { title: "Regioner", names: COVERED_REGIONS },
];

const mainSourceCategories = [
  "Platsbanken",
  "ITjobb.se",
  "Teamtailor-företag",
  "Sogeti och Capgemini",
  "Kommuner och regioner",
];

function HowItWorksCardHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <CardHeader className="grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1">
      <span className="landing-feature-icon row-span-2 grid size-11 place-items-center self-start">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <CardTitle>
        <h3 className="text-2xl leading-tight tracking-tight">{title}</h3>
      </CardTitle>
      <CardDescription className="col-start-2 text-pretty leading-6">
        {description}
      </CardDescription>
    </CardHeader>
  );
}

export function HowItWorks() {
  return (
    <section
      id="sa-funkar-det"
      aria-labelledby="how-it-works-title"
      className="flex min-w-0 scroll-mt-6 flex-col gap-12 lg:gap-16"
    >
      <div className="landing-how-composition grid grid-cols-[minmax(0,1fr)] items-center gap-7 md:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] md:gap-6 lg:gap-10">
        <figure className="landing-story-figure group relative min-w-0">
          <Image
            src="/image/jobbsokare-tillsammans-editorial.webp"
            alt="Fyra jobbsökare samarbetar runt ett bord med datorer och anteckningar i en lummig studio."
            width={1752}
            height={897}
            sizes="(min-width: 1280px) 690px, (min-width: 768px) 56vw, calc(100vw - 40px)"
            className="relative h-auto w-full"
          />
        </figure>

        <div className="relative flex min-w-0 flex-col gap-5 md:py-3 lg:gap-6">
          <div className="flex flex-col gap-2">
            <h2
              id="how-it-works-title"
              data-thread="how-title"
              className="font-heading text-4xl font-normal leading-none tracking-[-0.04em] sm:text-5xl lg:text-6xl"
            >
              Så funkar det
            </h2>
            <p className="max-w-[42ch] text-sm leading-6 text-muted-foreground sm:text-base">
              Jobbsamlaren hjälper dig att hitta jobb som passar dig och hålla
              koll på vilka du har sökt.
            </p>
          </div>

          <HowItWorksSteps />
        </div>
      </div>

      <div className="landing-details flex flex-col gap-8 sm:gap-10">
        <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-6">
          <Card className="landing-feature-card landing-leaf landing-leaf-left min-w-0 rounded-[2rem_1.75rem_2rem_1.4rem]">
            <HowItWorksCardHeader
              icon={SparklesIcon}
              title="Värdefullt med AI"
              description="Med en egen Gemini-nyckel kan du få:"
            />
            <CardContent className="sm:pl-[calc(var(--card-spacing)+3.5rem)]">
              <ul role="list" className="flex flex-col gap-1">
                {aiFeatures.map((label) => (
                  <li key={label} className="flex items-start gap-2">
                    <CheckIcon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-brand-purple"
                    />
                    {label}
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="flex-wrap gap-x-4 gap-y-2 border-t-0 bg-transparent pt-0 sm:pl-[calc(var(--card-spacing)+3.5rem)]">
              <a
                href="https://aistudio.google.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ size: "lg" })}
              >
                Skapa en Gemini-nyckel
                <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
                <span className="sr-only"> i Google AI Studio (ny flik)</span>
              </a>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <LockIcon aria-hidden="true" className="size-4 shrink-0" />
                Nyckeln sparas krypterad.
              </p>
            </CardFooter>
          </Card>

          <Card
            data-thread="sources"
            className="landing-feature-card landing-leaf min-w-0 rounded-[1.5rem_2.5rem_1.65rem_2rem]"
          >
            <HowItWorksCardHeader
              icon={SearchIcon}
              title="Här söker vi jobb"
              description="Du väljer vilka källor varje sökprofil ska bevaka."
            />
            <CardContent className="flex flex-col gap-2">
              <ul
                role="list"
                aria-label="Huvudkategorier för jobbkällor"
                className="flex flex-wrap gap-2"
              >
                {mainSourceCategories.map((category) => (
                  <li key={category}>
                    <Badge variant="secondary">{category}</Badge>
                  </li>
                ))}
              </ul>
              <Accordion>
                <AccordionItem value="jobbkallor" className="rounded-xl border">
                  <AccordionTrigger className="min-h-11 items-center gap-3 px-3">
                    Visa fullständig täckning
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3">
                    <dl className="flex flex-col gap-3">
                      {sourceGroups.map(({ title, names }) => (
                        <div key={title}>
                          <dt className="font-semibold">{title}</dt>
                          <dd className="leading-6 text-muted-foreground">
                            {names.join(", ")}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
            <CardFooter className="items-start gap-2 border-t-0 bg-transparent pt-0">
              <LinkIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brand-purple"
              />
              <p className="leading-6 text-muted-foreground">
                <strong className="font-semibold text-foreground">
                  Saknar du en jobbsida?
                </strong>{" "}
                Lägg till direktlänkar i Övriga jobbsidor.
              </p>
            </CardFooter>
          </Card>
        </div>

        <ProductDemo />
      </div>
    </section>
  );
}
