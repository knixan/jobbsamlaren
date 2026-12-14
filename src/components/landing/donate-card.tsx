import { HeartHandshakeIcon, HeartIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { DONATION_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Kort på startsidan med länk till PayPals donationssida. */
export function DonateCard() {
  return (
    <section
      id="donera"
      data-thread="donate"
      aria-labelledby="donate-title"
      className="landing-donate landing-reveal group relative grid scroll-mt-6 overflow-hidden rounded-[2.25rem] px-6 py-10 text-center sm:px-10 lg:grid-cols-[minmax(17rem,0.75fr)_minmax(0,1.25fr)] lg:px-14 lg:py-12 lg:text-left"
    >
      <div className="landing-donate-art relative mx-auto flex min-h-48 w-full max-w-sm items-center justify-center lg:mx-0 lg:min-h-64">
        <span className="landing-donate-halo" aria-hidden="true" />
        <span className="landing-donate-heart flex size-24 items-center justify-center rounded-full">
          <HeartHandshakeIcon aria-hidden="true" className="size-11" />
        </span>
        <span
          className="landing-donate-star landing-donate-star-one"
          aria-hidden="true"
        />
        <span
          className="landing-donate-star landing-donate-star-two"
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 flex max-w-2xl flex-col items-center justify-center gap-5 lg:items-start">
        <h2
          id="donate-title"
          className="font-heading text-4xl font-normal leading-none tracking-[-0.04em] text-white sm:text-5xl"
        >
          Stöd Jobbsamlaren
        </h2>
        <p className="leading-7 text-white/75">
          Jobbsamlaren är gratis och drivs ideellt. Vill du hjälpa till att
          hålla tjänsten igång kan du ge en frivillig gåva – valfritt belopp.
          Gåvorna går till drift: server, databas och domän. Betalningen sker
          hos PayPal.
        </p>
        {/* En vanlig länk: inget skript eller cookies från PayPal på våra sidor. */}
        <a
          href={DONATION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ size: "lg" }),
            "landing-donate-button px-5",
          )}
        >
          <HeartIcon aria-hidden="true" />
          Donera via PayPal
          <span className="sr-only"> (öppnas i en ny flik)</span>
        </a>
      </div>
    </section>
  );
}
