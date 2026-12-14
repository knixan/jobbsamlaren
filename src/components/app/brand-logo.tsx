import Image from "next/image";

import { SITE_LOGO_PATH } from "@/lib/site";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Image
        src={SITE_LOGO_PATH}
        alt=""
        width={483}
        height={416}
        className="h-9 w-auto shrink-0 sm:h-11"
        loading="eager"
      />
      <span className="font-sans text-sm font-bold tracking-tight text-foreground sm:text-lg">
        Jobbsamlaren
      </span>
    </span>
  );
}
