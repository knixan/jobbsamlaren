import { z } from "zod";

import { STATUS_TABS, type StatusTab } from "@/lib/job-status";
import {
  dashboardFiltersSchema,
  MAX_SHOWN,
} from "@/lib/validation/dashboard-filters";

/** Dashboardens filter som avgör vilka jobb som syns i en flik. */
export const listFiltersSchema = dashboardFiltersSchema.pick({
  q: true,
  location: true,
  source: true,
  workplace: true,
});

const selectionBase = {
  searchProfileId: z.string().cuid(),
  /** Fliken jobben markerades i. Bara jobb som fortfarande är där ändras. */
  tab: z.enum(
    STATUS_TABS.map((tab) => tab.value) as [StatusTab, ...StatusTab[]],
  ),
};

/**
 * Jobben som användaren har markerat i jobblistan: antingen de som bockats i,
 * eller alla i fliken som syns med filtren (även de som inte visas än).
 */
export const jobSelectionSchema = z.discriminatedUnion("mode", [
  z.object({
    ...selectionBase,
    mode: z.literal("ids"),
    jobIds: z.array(z.string().cuid()).min(1).max(MAX_SHOWN),
  }),
  z.object({
    ...selectionBase,
    mode: z.literal("all"),
    filters: listFiltersSchema,
  }),
]);

export type JobSelection = z.infer<typeof jobSelectionSchema>;

export const selectedProgressSchema = z.enum([
  "UNREAD",
  "INTERESTED",
  "APPLIED",
  "DISMISSED",
]);

export type SelectedProgress = z.infer<typeof selectedProgressSchema>;
