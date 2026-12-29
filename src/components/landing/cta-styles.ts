import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Startsidans två stora knappar: en med toning, en med bara kant. */
const ctaSize =
  "h-12 px-5 text-[0.9375rem] font-semibold sm:h-12 sm:px-7 sm:text-base has-data-[icon=inline-end]:pr-5 sm:has-data-[icon=inline-end]:pr-6";

export const primaryCta = cn(
  buttonVariants({ size: "lg" }),
  ctaSize,
  "landing-cta gap-2 sm:gap-3",
);

/** Ljus kant på den mörka ytan, lika i ljust och mörkt läge. */
const lightOutline =
  "border-white/70 bg-transparent hover:bg-white/10 dark:border-white/70 dark:bg-transparent dark:hover:bg-white/10";

export const outlineCta = cn(
  buttonVariants({ size: "lg", variant: "outline" }),
  ctaSize,
  "gap-2.5",
  lightOutline,
);

/** Kantknappen i det publika sidhuvudet. */
export const outlineHeaderLink = cn(
  buttonVariants({ variant: "outline" }),
  lightOutline,
);
