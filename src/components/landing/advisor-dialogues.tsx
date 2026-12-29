"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowUpRightIcon, UsersIcon } from "lucide-react";

import {
  advisorDialogues,
  type DialogueLine,
} from "@/components/landing/advisor-dialogue-data";
import { outlineCta, primaryCta } from "@/components/landing/cta-styles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

const defaultIllustrations = [
  "/image/samtal-ur-verkligheten.webp",
  "/image/samtal-ur-verkligheten-annonser.webp",
  "/image/samtal-ur-verkligheten-anteckningar.webp",
];

type Portraits = { source: string } & Record<DialogueLine["speaker"], string>;

const defaultPortraits: Portraits = {
  source: defaultIllustrations[0],
  advisor: "31% 29%",
  participant: "83% 30%",
};

const alternatePortraits: Portraits = {
  source: "/image/samtal-ur-verkligheten-truckkortet.webp",
  advisor: "26% 25%",
  participant: "82% 25%",
};

const scenes = {
  truckkortet: {
    src: "/image/samtal-ur-verkligheten-truckkortet.webp",
    alt: "",
    portraits: alternatePortraits,
  },
  filmvisning: {
    src: "/image/samtal-ur-verkligheten-filmvisning.webp",
    alt: "Arbetsförmedlaren står vid en tv och presenterar filmen för en grupp sittande deltagare.",
    portraits: alternatePortraits,
  },
  trettioAnsokningar: {
    src: "/image/samtal-ur-verkligheten-trettio-ansokningar.webp",
    alt: "",
    portraits: defaultPortraits,
  },
};

const speakers = {
  advisor: "Arbetsförmedlaren",
  participant: "Deltagaren",
};

type PageTurn = { from: number; direction: "next" | "previous" };

export function AdvisorDialogues() {
  const [api, setApi] = useState<CarouselApi>();
  const [{ current, turn }, setPage] = useState<{
    current: number;
    turn: PageTurn | null;
  }>({ current: 0, turn: null });

  useEffect(() => {
    if (!api) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const turnPage = () => {
      const nextIndex = api.selectedScrollSnap();
      const animate = !reducedMotion.matches;
      setPage((page) => {
        if (nextIndex === page.current) return page;
        return {
          current: nextIndex,
          turn: animate
            ? {
                from: page.current,
                direction: nextIndex > page.current ? "next" : "previous",
              }
            : null,
        };
      });
    };
    const resetPage = () => {
      setPage({ current: api.selectedScrollSnap(), turn: null });
    };
    const stopMotion = () => {
      if (reducedMotion.matches) resetPage();
    };

    resetPage();
    api.on("select", turnPage);
    api.on("reInit", resetPage);
    reducedMotion.addEventListener("change", stopMotion);

    return () => {
      api.off("select", turnPage);
      api.off("reInit", resetPage);
      reducedMotion.removeEventListener("change", stopMotion);
    };
  }, [api]);

  return (
    <section
      id="samtal-ur-verkligheten"
      aria-labelledby="dialogues-title"
      className="flex min-w-0 scroll-mt-6 flex-col gap-4"
    >
      <h2
        id="dialogues-title"
        data-thread="dialogues-title"
        className="landing-heading"
      >
        <span className="landing-title-line">När Rusta &amp; Matcha</span>{" "}
        <span className="landing-title-line landing-title-accent">
          inte håller
        </span>
      </h2>
      <p className="mt-2 max-w-[42rem] leading-[1.65] text-foreground/85">
        En bra handledare kan göra stor skillnad. Tyvärr har inte alla
        handledare rätt kompetens för just dig! Samtalen nedan visar samtal
        tagna ur verkligheten från Rusta och Matcha.
      </p>
      <p className="max-w-[42rem] leading-[1.65] text-foreground/85">
        Vill du ha ett bollplank? Sök en mentor med rätt kompetens via Rootr,
        där du också kan visa upp din portfolio. I Jobbsamlaren hittar du jobb
        som passar din kompetens och håller koll på vilka du har sökt.
      </p>
      <p
        data-thread="dialogues-text"
        className="max-w-[42rem] leading-[1.65] text-foreground/85"
      >
        Rootr är en plattform byggd för kandidaterna, där jobbsökandet ska vara
        mer transparent och mindre ensamt. Det är också en bra jobbsida för
        alla, med stort fokus på tech. Väl värd ett besök:{" "}
        <a
          href="https://rootr.se/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-foreground underline underline-offset-4 hover:text-brand-accent"
        >
          rootr.se
          <span className="sr-only"> (öppnas i en ny flik)</span>
        </a>
      </p>
      <div className="mb-6 mt-3 flex flex-wrap gap-3">
        <a
          href="https://tech.rootr.se/mentor"
          target="_blank"
          rel="noopener noreferrer"
          className={primaryCta}
        >
          Sök mentor
          <ArrowUpRightIcon data-icon="inline-end" aria-hidden="true" />
          <span className="sr-only">(öppnas i en ny flik)</span>
        </a>
        <a
          href="https://mentor.rootr.se/"
          target="_blank"
          rel="noopener noreferrer"
          className={outlineCta}
        >
          Bli mentor
          <UsersIcon data-icon="inline-end" aria-hidden="true" />
          <span className="sr-only">(öppnas i en ny flik)</span>
        </a>
      </div>
      <Carousel
        setApi={setApi}
        opts={{ align: "start", duration: 0 }}
        aria-label="Illustrerade samtal om jobbsökande"
        aria-roledescription="karusell"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <p
            aria-live="polite"
            aria-atomic="true"
            className="text-sm text-muted-foreground"
          >
            Samtal {current + 1} av {advisorDialogues.length}
          </p>
          <div className="flex items-center gap-2">
            <CarouselPrevious
              className="static m-0"
              aria-label="Föregående samtal"
            />
            <CarouselNext className="static m-0" aria-label="Nästa samtal" />
          </div>
        </div>

        <div
          data-thread="book"
          className="landing-comic-book"
          data-turning={turn ? "" : undefined}
        >
          <div className="landing-comic-track">
            <CarouselContent className="items-start touch-pan-y touch-pinch-zoom">
              {advisorDialogues.map(({ title }, index) => (
                <CarouselItem
                  key={title}
                  aria-hidden={index !== current}
                  aria-roledescription="blad"
                  aria-label={`Samtal ${index + 1} av ${advisorDialogues.length}`}
                  className={cn(index !== current && "h-0")}
                >
                  <DialoguePage index={index} />
                </CarouselItem>
              ))}
            </CarouselContent>
          </div>
          {turn && (
            <div
              key={`${turn.from}-${current}`}
              aria-hidden="true"
              data-page-turn={turn.direction}
              className="landing-comic-leaf"
              onAnimationEnd={(event) => {
                if (event.target !== event.currentTarget) return;
                setPage((page) =>
                  page.turn === turn ? { ...page, turn: null } : page,
                );
              }}
            >
              <div className="landing-comic-front">
                <DialoguePage index={turn.from} />
              </div>
              <div className="landing-comic-back" />
            </div>
          )}
          {current > 0 && (
            <PageCorner
              direction="previous"
              onClick={() => api?.scrollPrev()}
            />
          )}
          {current < advisorDialogues.length - 1 && (
            <PageCorner direction="next" onClick={() => api?.scrollNext()} />
          )}
        </div>
      </Carousel>
    </section>
  );
}

/** Genväg för mus. Pilknapparna ovanför gör samma sak för tangentbord och skärmläsare. */
function PageCorner({
  direction,
  onClick,
}: {
  direction: PageTurn["direction"];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      data-direction={direction}
      className="landing-comic-corner"
      onClick={onClick}
    />
  );
}

function DialoguePage({ index }: { index: number }) {
  const { title, lines, scene: sceneId } = advisorDialogues[index];
  const scene = sceneId ? scenes[sceneId] : undefined;
  const portraits = scene?.portraits ?? defaultPortraits;

  return (
    <Card className="landing-comic-paper gap-0 overflow-hidden border py-0 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center">
      <Image
        src={
          scene?.src ??
          defaultIllustrations[index % defaultIllustrations.length]
        }
        alt={scene?.alt ?? ""}
        draggable={false}
        width={1200}
        height={800}
        sizes="(min-width: 1280px) 623px, (min-width: 1024px) 50vw, calc(100vw - 40px)"
        className="h-auto w-full lg:rounded-none"
      />
      <div className="flex min-w-0 flex-col gap-4 py-4 sm:py-6">
        <CardHeader>
          <CardTitle>
            <h3 className="text-lg">{title}</h3>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol role="list" className="flex flex-col gap-3">
            {lines.map((line, lineIndex) =>
              "direction" in line ? (
                <li
                  key={lineIndex}
                  className="px-2 text-sm text-muted-foreground italic"
                >
                  {line.direction}
                </li>
              ) : (
                <SpeechBubble
                  key={lineIndex}
                  line={line}
                  portraits={portraits}
                />
              ),
            )}
          </ol>
        </CardContent>
      </div>
    </Card>
  );
}

function SpeechBubble({
  line,
  portraits,
}: {
  line: DialogueLine;
  portraits: Portraits;
}) {
  const participant = line.speaker === "participant";

  return (
    <li
      className={cn(
        "flex max-w-[96%] items-start gap-2",
        participant ? "flex-row-reverse self-end" : "self-start",
      )}
    >
      <span
        aria-hidden="true"
        className="mt-1 size-9 shrink-0 rounded-full bg-muted bg-no-repeat [background-size:auto_400%] ring-1 ring-border"
        style={{
          backgroundImage: `url(${portraits.source})`,
          backgroundPosition: portraits[line.speaker],
        }}
      />
      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          participant && "items-end",
        )}
      >
        <span className="px-1 text-xs font-medium text-muted-foreground">
          {speakers[line.speaker]}
        </span>
        <p
          className={cn(
            "rounded-2xl px-3 py-2 text-sm leading-6 sm:px-4",
            participant
              ? "rounded-tr-sm bg-primary text-primary-foreground"
              : "rounded-tl-sm bg-muted text-foreground",
          )}
        >
          {line.text}
        </p>
      </div>
    </li>
  );
}
