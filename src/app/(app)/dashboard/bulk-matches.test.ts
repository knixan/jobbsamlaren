import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateMany: vi.fn(),
  setMatchesProgress: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: vi.fn().mockResolvedValue({ id: "user-1" }),
}));
vi.mock("@/lib/prisma", () => {
  const prisma = {
    jobMatch: { updateMany: mocks.updateMany },
    $transaction: (fn: (tx: unknown) => unknown) => fn(prisma),
  };
  return { prisma };
});
vi.mock("@/data/job-applications", () => ({
  setMatchesProgress: mocks.setMatchesProgress,
}));

import {
  hideSelectedMatchesAction,
  restoreSelectedMatchesAction,
  setSelectedProgressAction,
} from "@/app/(app)/dashboard/actions";
import type { StatusTab } from "@/lib/job-status";
import type {
  JobSelection,
  SelectedProgress,
} from "@/lib/validation/job-selection";

const jobIds = ["cm1234567890abcdefghijklm1", "cm1234567890abcdefghijklm2"];
const searchProfileId = "cm1234567890abcdefghijklmo";

const picked = (tab: StatusTab): JobSelection => ({
  mode: "ids",
  searchProfileId,
  tab,
  jobIds,
});

const pickedWhere = (hiddenAt: unknown, status: unknown) => ({
  AND: [
    {
      searchProfileId,
      searchProfile: { userId: "user-1" },
      hiddenAt,
      jobId: { in: jobIds },
    },
    status,
  ],
});

describe("ändra flera markerade jobb", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateMany.mockResolvedValue({ count: 2 });
    mocks.setMatchesProgress.mockResolvedValue(2);
  });

  it("sätter status på de ibockade jobben i fliken", async () => {
    const result = await setSelectedProgressAction(
      picked("interested"),
      "APPLIED",
    );

    expect(result).toEqual({ status: "success", count: 2 });
    expect(mocks.setMatchesProgress).toHaveBeenCalledWith(expect.anything(), {
      userId: "user-1",
      where: pickedWhere(null, { progress: "INTERESTED" }),
      progress: "APPLIED",
    });
  });

  it("sätter status på alla i fliken som syns med filtren", async () => {
    await setSelectedProgressAction(
      {
        mode: "all",
        searchProfileId,
        tab: "new",
        filters: {
          q: undefined,
          location: undefined,
          source: "platsbanken",
          workplace: undefined,
        },
      },
      "DISMISSED",
    );

    const { where } = mocks.setMatchesProgress.mock.calls[0]![1];
    expect(where).toEqual({
      AND: [
        expect.objectContaining({
          searchProfileId,
          searchProfile: { userId: "user-1" },
          hiddenAt: null,
          job: { source: { slug: "platsbanken" } },
        }),
        { filterExcluded: false, progress: { in: ["UNREAD", "READ"] } },
      ],
    });
  });

  it("tar bort jobben med en tidsstämpel som går att ångra", async () => {
    const result = await hideSelectedMatchesAction(picked("applied"));

    const { where, data } = mocks.updateMany.mock.calls[0]![0] as {
      where: unknown;
      data: { hiddenAt: Date };
    };
    expect(where).toEqual(pickedWhere(null, { progress: "APPLIED" }));
    expect(result).toEqual({
      status: "success",
      count: 2,
      hiddenAt: data.hiddenAt.toISOString(),
    });
  });

  it("tar tillbaka de markerade jobben under Borttagna", async () => {
    const result = await restoreSelectedMatchesAction(picked("removed"));

    expect(result).toEqual({ status: "success", count: 2 });
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: pickedWhere({ not: null }, {}),
      data: { hiddenAt: null },
    });
  });

  it("ändrar inget med ogiltigt urval, okänd status eller fel flik", async () => {
    const results = await Promise.all([
      setSelectedProgressAction(
        { ...picked("new"), jobIds: [] } as JobSelection,
        "APPLIED",
      ),
      setSelectedProgressAction(picked("new"), "STARRED" as SelectedProgress),
      hideSelectedMatchesAction(picked("removed")),
      restoreSelectedMatchesAction(picked("new")),
    ]);

    expect(results.map((result) => result.status)).toEqual(
      Array(4).fill("error"),
    );
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.setMatchesProgress).not.toHaveBeenCalled();
  });
});
