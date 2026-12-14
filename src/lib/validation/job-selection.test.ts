import { describe, expect, it } from "vitest";

import { MAX_SHOWN } from "@/lib/validation/dashboard-filters";
import {
  jobSelectionSchema,
  selectedProgressSchema,
} from "@/lib/validation/job-selection";

const jobId = "cm1234567890abcdefghijklmn";
const base = { searchProfileId: "cm1234567890abcdefghijklmo", tab: "new" };

function valid(value: unknown) {
  return jobSelectionSchema.safeParse(value).success;
}

describe("urvalet i jobblistan", () => {
  it("godtar ibockade jobb och alla i fliken", () => {
    expect(valid({ ...base, mode: "ids", jobIds: [jobId] })).toBe(true);
    expect(valid({ ...base, mode: "all", filters: { q: "React" } })).toBe(true);
  });

  it("vägrar ett tomt urval, för många jobb och ogiltiga id:n", () => {
    expect(valid({ ...base, mode: "ids", jobIds: [] })).toBe(false);
    expect(
      valid({
        ...base,
        mode: "ids",
        jobIds: Array.from({ length: MAX_SHOWN + 1 }, () => jobId),
      }),
    ).toBe(false);
    expect(valid({ ...base, mode: "ids", jobIds: ["x"] })).toBe(false);
  });

  it("vägrar okänd flik, okänt läge och saknat urval", () => {
    expect(
      valid({ ...base, tab: "hittepå", mode: "ids", jobIds: [jobId] }),
    ).toBe(false);
    expect(valid({ ...base, mode: "allt" })).toBe(false);
    expect(valid({ ...base, mode: "all" })).toBe(false);
    expect(valid(null)).toBe(false);
  });

  it("ignorerar ogiltiga filter, precis som dashboarden", () => {
    const parsed = jobSelectionSchema.parse({
      ...base,
      mode: "all",
      filters: { source: "<script>", workplace: "MARS" },
    });
    expect(parsed).toMatchObject({
      filters: { source: undefined, workplace: undefined },
    });
  });

  it("godtar bara statusarna i väljaren", () => {
    expect(selectedProgressSchema.safeParse("APPLIED").success).toBe(true);
    expect(selectedProgressSchema.safeParse("READ").success).toBe(false);
  });
});
