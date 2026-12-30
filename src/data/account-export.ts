import "server-only";

import { getLettersForExport } from "@/data/cover-letters";
import { getCvPhoto } from "@/data/cv-photo";
import { prisma } from "@/lib/prisma";

/**
 * Allt som hör till användaren, för GDPR-rätten till tillgång och
 * dataportabilitet. Uttryckliga select: lösenordshash, sessionstoken,
 * den krypterade Gemini-nyckeln och annonsernas råsvar tas aldrig med.
 */
export async function getAccountExport(userId: string) {
  const [
    user,
    userProfile,
    cv,
    cvPhoto,
    coverLetters,
    searchProfiles,
    jobMatches,
    jobSiteLinks,
    jobApplications,
    sessions,
    geminiCredential,
    aiRequests,
    loginMethods,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        emailVerified: true,
        createdAt: true,
        // Satt av en admin. Ingår så att användaren ser allt som sparats.
        role: true,
        banned: true,
        banReason: true,
      },
    }),
    prisma.userProfile.findUnique({
      where: { userId },
      select: {
        about: true,
        experience: true,
        projects: true,
        education: true,
        strengths: true,
        lookingFor: true,
        tonePreference: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.cv.findUnique({
      where: { userId },
      select: {
        content: true,
        template: true,
        accentColor: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    getCvPhoto(userId),
    getLettersForExport(userId),
    prisma.searchProfile.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        roles: true,
        keywords: true,
        locations: true,
        workplaceTypes: true,
        excludedTerms: true,
        maxExperienceYears: true,
        active: true,
        lastSyncedAt: true,
        createdAt: true,
        updatedAt: true,
        sources: { select: { jobSource: { select: { name: true } } } },
      },
    }),
    prisma.jobMatch.findMany({
      where: { searchProfile: { userId } },
      orderBy: { matchedAt: "desc" },
      select: {
        searchProfileId: true,
        relevanceScore: true,
        reasons: true,
        workplaceType: true,
        seniority: true,
        techStack: true,
        progress: true,
        filterExcluded: true,
        hiddenAt: true,
        matchedAt: true,
        job: {
          select: {
            title: true,
            company: true,
            location: true,
            url: true,
            publishedAt: true,
            source: { select: { name: true } },
          },
        },
      },
    }),
    prisma.jobSiteLink.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { name: true, url: true, createdAt: true },
    }),
    prisma.jobApplication.findMany({
      where: { userId },
      orderBy: { appliedAt: "desc" },
      select: {
        title: true,
        company: true,
        location: true,
        url: true,
        status: true,
        notes: true,
        appliedAt: true,
        fromApp: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        createdAt: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true,
      },
    }),
    prisma.geminiCredential.findUnique({
      where: { userId },
      select: { lastFour: true, validatedAt: true, createdAt: true },
    }),
    prisma.aiRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    // Hur man loggar in: "credential" (lösenord), "google", "facebook" eller
    // "linkedin". Lösenordshash och leverantörens tokens tas aldrig med.
    prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { providerId: true, createdAt: true },
    }),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    account: user,
    aboutMe: userProfile,
    cv,
    // En data-URL går att klistra in i webbläsaren för att se bilden.
    cvPhoto: cvPhoto
      ? {
          image: `data:image/jpeg;base64,${Buffer.from(cvPhoto.data).toString("base64")}`,
          updatedAt: cvPhoto.updatedAt,
        }
      : null,
    coverLetters,
    searchProfiles: searchProfiles.map(({ sources, ...profile }) => ({
      ...profile,
      sources: sources.map((source) => source.jobSource.name),
    })),
    jobMatches: jobMatches.map(({ job, ...match }) => ({
      ...match,
      job: {
        title: job.title,
        company: job.company,
        location: job.location,
        url: job.url,
        publishedAt: job.publishedAt,
        source: job.source.name,
      },
    })),
    jobSiteLinks,
    jobApplications,
    sessions,
    geminiKey: geminiCredential
      ? { configured: true, ...geminiCredential }
      : { configured: false },
    aiRequests,
    loginMethods: loginMethods.map(({ providerId, createdAt }) => ({
      method: providerId === "credential" ? "lösenord" : providerId,
      createdAt,
    })),
  };
}
