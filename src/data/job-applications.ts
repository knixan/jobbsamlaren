import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { JobProgressValue } from "@/lib/job-status";

type SetMatchesProgressOptions = {
  userId: string;
  /** Vilka av användarens matchningar som ändras, i en sökprofil. */
  where: Prisma.JobMatchWhereInput;
  progress: JobProgressValue;
  now?: Date;
};

/**
 * Sätter status på en eller flera matchningar och håller Sökta jobb i takt.
 * Anropas i en transaktion, så att listorna alltid stämmer.
 *
 * - Sökt: skapar ansökningar med annonsernas uppgifter. Finns en redan ändras
 *   den inte, så att ett datum som användaren rättat inte skrivs över.
 * - Annan status: tar bort ansökan från appen för jobb som var Sökt, om ingen
 *   annan av användarens sökprofiler fortfarande har annonsen som Sökt. Var
 *   jobbet inte Sökt rörs inget: ansökan kan komma från en raderad profil.
 *
 * Ändrar bara användarens egna matchningar. Returnerar hur många som ändrades.
 */
export async function setMatchesProgress(
  tx: Prisma.TransactionClient,
  { userId, where, progress, now = new Date() }: SetMatchesProgressOptions,
): Promise<number> {
  const owned = { searchProfile: { userId } };

  const matches = await tx.jobMatch.findMany({
    where: { AND: [where, owned] },
    select: {
      jobId: true,
      progress: true,
      job: {
        select: { title: true, company: true, location: true, url: true },
      },
    },
  });
  if (matches.length === 0) return 0;

  const { count } = await tx.jobMatch.updateMany({
    where: {
      AND: [where, owned, { jobId: { in: matches.map((m) => m.jobId) } }],
    },
    data: { progress },
  });

  if (progress === "APPLIED") {
    await tx.jobApplication.createMany({
      data: matches.map(({ jobId, job }) => ({
        userId,
        jobId,
        fromApp: true,
        title: job.title,
        company: job.company,
        location: job.location,
        url: job.url,
        appliedAt: now,
      })),
      skipDuplicates: true,
    });
    return count;
  }

  const wasApplied = matches
    .filter((match) => match.progress === "APPLIED")
    .map((match) => match.jobId);
  if (wasApplied.length === 0) return count;

  const stillApplied = await tx.jobMatch.findMany({
    where: { ...owned, jobId: { in: wasApplied }, progress: "APPLIED" },
    select: { jobId: true },
  });
  const keep = new Set(stillApplied.map((match) => match.jobId));

  await tx.jobApplication.deleteMany({
    where: {
      userId,
      jobId: { in: wasApplied.filter((jobId) => !keep.has(jobId)) },
      fromApp: true,
    },
  });
  return count;
}
