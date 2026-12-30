import {
  Building2Icon,
  CircleHelpIcon,
  HouseIcon,
  ShuffleIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { effectiveWorkplace, workplaceLabel } from "@/lib/workplace";

const STYLES = {
  REMOTE: {
    icon: HouseIcon,
    className: "bg-workplace-remote-bg text-workplace-remote",
  },
  HYBRID: {
    icon: ShuffleIcon,
    className: "bg-workplace-hybrid-bg text-workplace-hybrid",
  },
  ONSITE: {
    icon: Building2Icon,
    className: "bg-workplace-onsite-bg text-workplace-onsite",
  },
};

/** Distans, hybrid eller på plats, och om uppgiften är tolkad. */
export function WorkplaceBadge(
  props: Parameters<typeof effectiveWorkplace>[0],
) {
  const workplace = effectiveWorkplace(props);
  const label = workplaceLabel(workplace);
  if (!workplace) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        <CircleHelpIcon data-icon="inline-start" aria-hidden="true" />
        {label}
      </Badge>
    );
  }
  const { icon: Icon, className } = STYLES[workplace.type];
  return (
    <Badge className={className}>
      <Icon data-icon="inline-start" aria-hidden="true" />
      {label}
    </Badge>
  );
}
