import { Suspense } from "react";
import Image from "next/image";

import { PublicHeader } from "@/components/app/public-header";
import { SiteFooter } from "@/components/app/site-footer";
import { AdvisorDialogues } from "@/components/landing/advisor-dialogues";
import { DocumentsShowcase } from "@/components/landing/documents-showcase";
import { DonateCard } from "@/components/landing/donate-card";
import { Faq } from "@/components/landing/faq";
import { GoldenThread } from "@/components/landing/golden-thread";
import { HowItWorks } from "@/components/landing/how-it-works";
import {
  LandingCallToAction,
  SignedOutCallToAction,
} from "@/components/landing/landing-auth-links";
import { landingFont } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <div
      className={cn(
        landingFont.variable,
        "landing-surface flex min-h-screen flex-col",
      )}
    >
      <PublicHeader />

      <main className="relative isolate mx-auto flex w-full max-w-7xl flex-col gap-12 px-5 pb-20 pt-4 sm:px-8 lg:gap-20 lg:pt-6">
        <GoldenThread />
        <section className="landing-hero relative grid min-h-[38rem] grid-cols-[minmax(0,1fr)] items-center gap-2 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <div className="relative z-10 flex min-w-0 flex-col items-start py-10 lg:py-14">
            <p className="mb-4 text-sm font-medium text-foreground/90">
              Smartare jobbsökning, utan brus
            </p>
            <h1 className="landing-title">
              <span className="landing-title-line">Rätt jobb ska</span>
              <span className="landing-title-line landing-title-accent">
                hitta fram
              </span>
              <span className="landing-title-line">till dig.</span>
              <TitleArrow />
            </h1>
            <p className="mb-7 mt-6 max-w-[28rem] text-base leading-[1.6] text-foreground/85">
              Skapa flera sökprofiler, hitta relevanta jobb och markera dem du
              sökt. Med din egen Gemini-nyckel kan du också analysera ditt CV
              och anpassa personliga brev.
            </p>
            <Suspense fallback={<SignedOutCallToAction />}>
              <LandingCallToAction />
            </Suspense>
          </div>
          <div
            data-thread="hero-art"
            className="landing-hero-art relative mx-auto min-w-0 w-full max-w-[44rem] self-end lg:-mr-24 lg:ml-0 lg:max-w-none"
          >
            <span
              className="landing-orbit landing-orbit-one"
              aria-hidden="true"
            />
            <span
              className="landing-orbit landing-orbit-two"
              aria-hidden="true"
            />
            <Image
              src="/image/hero-jobbmatchning-editorial.webp"
              alt=""
              width={1375}
              height={1144}
              sizes="(min-width: 1280px) 700px, (min-width: 1024px) 55vw, (min-width: 640px) 680px, 100vw"
              className="relative h-auto w-full drop-shadow-[0_35px_45px_rgba(0,14,38,0.45)]"
              preload
            />
          </div>
        </section>

        <HowItWorks />
        <DocumentsShowcase />
        <AdvisorDialogues />
        <DonateCard />
        <Faq />
      </main>
      <SiteFooter />
    </div>
  );
}

/** Pilen från "Rätt jobb ska", förbi "hitta fram" och ner till "dig." */
function TitleArrow() {
  return (
    <svg
      className="landing-title-arrow"
      viewBox="0 0 260 220"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="landing-arrow"
          gradientUnits="userSpaceOnUse"
          x1="240"
          y1="10"
          x2="20"
          y2="200"
        >
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.45" stopColor="#fcc848" />
          <stop offset="1" stopColor="#f7bd2c" />
        </linearGradient>
      </defs>
      <path
        d="M235 10C270 92 200 198 14 200C188 189 254 92 235 10Z"
        fill="url(#landing-arrow)"
        stroke="url(#landing-arrow)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M44 175C34 186 24 194 12 199C25 202 37 207 49 215"
        stroke="url(#landing-arrow)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
