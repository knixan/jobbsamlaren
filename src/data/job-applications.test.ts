import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { setMatchesProgress } from "@/data/job-applications";
import type { Prisma } from "@/generated/prisma/client";

const tx = {
  jobMatch: { findMany: vi.fn(), updateMany: vi.fn() },
  jobApplication: { createMany: vi.fn(), deleteMany: vi.fn() },
};
const client = tx as unknown as Prisma.TransactionClient;

const now = new Date("2026-12-08T10:00:00Z");
const job = {
  title: "Backendutvecklare",
  company: "Exempelbolaget AB",
  location: "Stockholm",
  url: "https://exempel.se/jobb/1",
};
const where = { searchProfileId: "profil-1" };
const owned = { searchProfile: { userId: "user-1" } };

/** Matchningarna före ändringen, och de som är Sökta i någon profil efteråt. */
function matches(
  before: { jobId: string; progress: string }[],
  stillApplied: string[] = [],
) {
  tx.jobMatch.findMany
    .mockResolvedValueOnce(before.map((match) => ({ ...match, job })))
    .mockResolvedValueOnce(stillApplied.map((jobId) => ({ jobId })));
  tx.jobMatch.updateMany.mockResolvedValue({ count: before.length });
}

describe("setMatchesProgress", () => {
  beforeEach(() => vi.resetAllMocks());

  it("ändrar bara användarens egna matchningar", async () => {
    matches([{ jobId: "job-1", progress: "UNREAD" }]);

    const count = await setMatchesProgress(client, {
      userId: "user-1",
      where,
      progress: "INTERESTED",
    });

    expect(count).toBe(1);
    expect(tx.jobMatch.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { AND: [where, owned] } }),
    );
    expect(tx.jobMatch.updateMany).toHaveBeenCalledWith({
      where: { AND: [where, owned, { jobId: { in: ["job-1"] } }] },
      data: { progress: "INTERESTED" },
    });
  });

  it("skapar ansökningar för alla jobb som blir Sökta, utan att skriva över", async () => {
    matches([
      { jobId: "job-1", progress: "UNREAD" },
      { jobId: "job-2", progress: "INTERESTED" },
    ]);

    await setMatchesProgress(client, {
      userId: "user-1",
      where,
      progress: "APPLIED",
      now,
    });

    const application = {
      userId: "user-1",
      fromApp: true,
      ...job,
      appliedAt: now,
    };
    expect(tx.jobApplication.createMany).toHaveBeenCalledWith({
      data: [
        { ...application, jobId: "job-1" },
        { ...application, jobId: "job-2" },
      ],
      // En befintlig ansökan (och ett rättat datum) skrivs aldrig över.
      skipDuplicates: true,
    });
    expect(tx.jobApplication.deleteMany).not.toHaveBeenCalled();
  });

  it("gör inget när urvalet inte träffar något av användarens jobb", async () => {
    matches([]);

    const count = await setMatchesProgress(client, {
      userId: "user-1",
      where,
      progress: "APPLIED",
    });

    expect(count).toBe(0);
    expect(tx.jobMatch.updateMany).not.toHaveBeenCalled();
    expect(tx.jobApplication.createMany).not.toHaveBeenCalled();
  });

  it("tar bort ansökningarna från appen när jobben inte längre är Sökta", async () => {
    matches([
      { jobId: "job-1", progress: "APPLIED" },
      { jobId: "job-2", progress: "APPLIED" },
    ]);

    await setMatchesProgress(client, {
      userId: "user-1",
      where,
      progress: "INTERESTED",
    });

    expect(tx.jobApplication.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: "user-1",
        jobId: { in: ["job-1", "job-2"] },
        fromApp: true,
      },
    });
  });

  it("behåller ansökan när en annan sökprofil fortfarande har jobbet som Sökt", async () => {
    matches(
      [
        { jobId: "job-1", progress: "APPLIED" },
        { jobId: "job-2", progress: "APPLIED" },
      ],
      ["job-1"],
    );

    await setMatchesProgress(client, {
      userId: "user-1",
      where,
      progress: "DISMISSED",
    });

    expect(tx.jobApplication.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1", jobId: { in: ["job-2"] }, fromApp: true },
    });
  });

  // Ansökan finns kvar när sökprofilen den kom från raderas, och samma annons
  // kan ligga som Ny i en annan profil.
  it("rör inga ansökningar för jobb som inte var Sökta", async () => {
    matches([
      { jobId: "job-1", progress: "UNREAD" },
      { jobId: "job-2", progress: "READ" },
    ]);

    await setMatchesProgress(client, {
      userId: "user-1",
      where,
      progress: "DISMISSED",
    });

    expect(tx.jobApplication.deleteMany).not.toHaveBeenCalled();
  });
});
