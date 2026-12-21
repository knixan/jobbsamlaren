import { KeyRoundIcon } from "lucide-react";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const PROVIDER_NAMES: Record<string, string> = {
  google: "Google",
  facebook: "Facebook",
  linkedin: "LinkedIn",
};

/** "Google", "Google och LinkedIn", "Google, Facebook och LinkedIn". */
export function formatProviderNames(providers: string[]) {
  const names = providers.map((id) => PROVIDER_NAMES[id] ?? id);
  if (names.length <= 1) {
    return names[0] ?? "en annan tjänst";
  }
  return `${names.slice(0, -1).join(", ")} och ${names.at(-1)}`;
}

/** Visas i stället för Byt lösenord när kontot inte har något lösenord. */
export function SocialLoginCard({ providers }: { providers: string[] }) {
  return (
    <Card>
      <CardHeader>
        <KeyRoundIcon aria-hidden="true" className="size-5 text-primary" />
        <CardTitle>Inloggning</CardTitle>
        <CardDescription>
          Du loggar in med {formatProviderNames(providers)}. Kontot har inget
          lösenord hos Jobbsamlaren, så det finns inget att byta här.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
