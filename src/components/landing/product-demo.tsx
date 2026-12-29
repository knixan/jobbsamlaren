import Image from "next/image";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  HashIcon,
  LayersIcon,
  LinkIcon,
  ListChecksIcon,
  MapPinIcon,
  MonitorIcon,
  SearchIcon,
  SparklesIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PROFILE_TONE, STATUS_TONE } from "@/lib/job-status";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const profile = {
  name: "Frontendutvecklare",
  roles: "Frontendutvecklare och webbutvecklare",
  locations: "Norrköping och Linköping",
  keywords: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  workplaces: "Hybrid och distans",
  sources: "Platsbanken och ITjobb.se",
  matchCount: 74,
};

const profileDetails = [
  { label: "Roller", value: profile.roles, icon: LayersIcon },
  { label: "Platser", value: profile.locations, icon: MapPinIcon },
  { label: "Arbetsformer", value: profile.workplaces, icon: MonitorIcon },
  { label: "Källor", value: profile.sources, icon: LinkIcon },
];

const matches = [
  {
    title: "Frontendutvecklare",
    company: "Nordic Product Lab",
    location: "Norrköping",
    source: "Platsbanken",
    workplace: "Hybrid",
    status: "Ny",
    tone: STATUS_TONE.new.badge,
    score: 92,
    technologies: ["React", "TypeScript"],
    reason: "Rollen, platsen och båda teknikerna matchar profilen.",
  },
  {
    title: "Webbutvecklare",
    company: "Bright Commerce",
    location: "Linköping",
    source: "ITjobb.se",
    workplace: "Distans",
    status: "Intressant",
    tone: STATUS_TONE.interested.badge,
    score: 84,
    technologies: ["Next.js", "Tailwind CSS"],
    reason: "Distans och två av profilens nyckelord matchar.",
  },
] as const;

/** Publik förhandsvisning av en sökprofil och dess exempelmatchningar. */
export function ProductDemo() {
  return (
    <section
      aria-labelledby="example-profiles-title"
      className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,4fr)] xl:grid-rows-[auto_1fr] xl:gap-x-6 xl:gap-y-0"
    >
      {/* Avståndet under texten ger guldtråden plats att gå mellan den och kortet.
          På mobil korsar tråden texten, så där är den ett kort som döljer tråden. */}
      <p className="max-w-[62ch] text-pretty leading-7 text-muted-foreground max-md:mb-4 max-md:max-w-none max-md:rounded-3xl max-md:border max-md:bg-card max-md:p-5 xl:col-start-2 xl:mb-16 xl:pl-24">
        Platsbanken låter dig redan söka bland alla jobb. Problemet är inte att
        hitta annonser, utan att det är för många som inte passar.{" "}
        <strong className="mt-1 block font-semibold text-foreground">
          I Jobbsamlaren beskriver du en gång vad du söker i dina olika
          sökprofiler, och sedan ser du bara det som är relevant, samlat från
          flera källor.
        </strong>
      </p>

      <div className="flex flex-col gap-4 md:max-xl:flex-row-reverse md:max-xl:items-end md:max-xl:justify-between xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:pt-24">
        <figure
          data-thread="map"
          className="landing-map mx-auto mb-3 w-full max-w-md md:max-xl:mx-0 md:max-xl:-mb-5 xl:-ml-6 xl:mb-6 xl:w-[25rem] 2xl:-ml-16 2xl:w-[28rem] xl:max-w-none"
        >
          <Image
            src="/image/sverigekarta-jobbsokare.webp"
            alt="Tre personer letar efter jobb med förstoringsglas på en Sverigekarta."
            width={1728}
            height={720}
            sizes="(min-width: 640px) 448px, calc(100vw - 40px)"
            className="h-auto w-full"
          />
        </figure>
        <div className="flex flex-col gap-1">
          <h3
            id="example-profiles-title"
            data-thread="demo-title"
            className="font-heading text-3xl font-semibold leading-none tracking-tight xl:text-[clamp(1.625rem,2.3vw,2rem)]"
          >
            Exempelprofil
          </h3>
          <p className="text-sm text-muted-foreground">
            Så kan en sökprofil och dess jobbsida se ut med fiktiva annonser.
          </p>
        </div>
      </div>

      <div
        data-thread="demo"
        className="landing-demo-frame grid min-w-0 gap-3 p-3 xl:col-start-2 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:p-4"
      >
        <Card size="sm" className="landing-demo-panel min-w-0">
          <CardHeader className="grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 has-data-[slot=card-action]:grid-cols-[auto_minmax(0,1fr)_auto]">
            <SearchIcon
              aria-hidden="true"
              className="landing-demo-icon size-5"
            />
            <CardTitle className="col-start-2">
              <h4>Sökprofil</h4>
            </CardTitle>
            <CardDescription className="col-start-2">
              {profile.name}
            </CardDescription>
            <CardAction className="col-start-3">
              <Badge className={PROFILE_TONE}>Aktiv</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <dl className="landing-demo-fields grid [&>div]:grid-cols-[6.25rem_minmax(0,1fr)]">
              {profileDetails.map(({ label, value, icon: Icon }) => (
                <div key={label}>
                  <dt>
                    <Icon aria-hidden="true" className="size-4" />
                    {label}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
              <div>
                <dt>
                  <HashIcon aria-hidden="true" className="size-4" />
                  Nyckelord
                </dt>
                <dd className="flex flex-wrap gap-1">
                  {profile.keywords.map((keyword) => (
                    <Badge key={keyword} variant="outline">
                      {keyword}
                    </Badge>
                  ))}
                </dd>
              </div>
            </dl>
          </CardContent>
          <CardFooter className="mt-auto border-t-0 bg-transparent pt-0">
            <p className="landing-demo-total flex flex-wrap items-center gap-2 font-medium">
              {profile.matchCount} matchande jobb
              <ArrowRightIcon
                aria-hidden="true"
                className="hidden size-4 md:block"
              />
              <ArrowDownIcon aria-hidden="true" className="size-4 md:hidden" />
            </p>
          </CardFooter>
        </Card>

        <Card size="sm" className="landing-demo-panel landing-leaf min-w-0">
          <CardHeader>
            <div className="flex items-center gap-3">
              <BriefcaseBusinessIcon
                aria-hidden="true"
                className="landing-demo-icon size-5 shrink-0"
              />
              <div className="min-w-0">
                <CardTitle>
                  <h4>Jobbsidan</h4>
                </CardTitle>
                <CardDescription>
                  Visar {matches.length} av {profile.matchCount} matchande jobb
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul role="list" className="flex flex-col gap-2">
              {matches.map((match) => (
                <li
                  key={match.title}
                  className="landing-demo-match flex flex-col gap-1.5 rounded-xl border border-border p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                    <div className="min-w-0 grow basis-36">
                      <h5 className="font-semibold">{match.title}</h5>
                      <p className="text-xs leading-5 text-muted-foreground">
                        {match.company} · {match.location} · {match.source}
                      </p>
                    </div>
                    <Badge className="bg-success">
                      <SparklesIcon
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                      {match.score}% match
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge className={match.tone}>{match.status}</Badge>
                    <Badge variant="outline">{match.workplace}</Badge>
                    {match.technologies.map((technology) => (
                      <Badge key={technology} variant="outline">
                        {technology}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {match.reason}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="mt-auto border-t-0 bg-transparent pt-0">
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <ListChecksIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Spara intressanta jobb och markera vilka du har sökt.
            </p>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}
