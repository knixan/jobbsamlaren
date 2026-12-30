import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  create: vi.fn(),
  deleteMany: vi.fn(),
  match: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    coverLetter: {
      findMany: mocks.findMany,
      findFirst: mocks.findFirst,
      updateMany: mocks.updateMany,
      createManyAndReturn: mocks.create,
      deleteMany: mocks.deleteMany,
    },
    jobMatch: { findFirst: mocks.match },
  },
}));

import {
  deleteCoverLetter,
  getSavedLetters,
  letterDefaults,
  saveCoverLetter,
} from "@/data/cover-letters";
import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";
import { emptyCvContent } from "@/lib/validation/cv-document";

const savedAt = "2026-12-29T18:00:00.000Z";
const target = { id: "brev-1", savedAt };
const letter = {
  title: "Projektledare, Exempelbolaget",
  body: "Hej! Jag söker tjänsten.",
  design: DEFAULT_DOCUMENT_DESIGN,
  jobId: null,
  target: null,
};
const row = {
  id: "brev-1",
  slot: 1,
  jobId: null,
  title: "Gammalt brev",
  body: "Hej!",
  template: "nordic",
  accentColor: "#285b63",
  updatedAt: new Date(savedAt),
};

describe("Spara personligt brev", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.findMany.mockResolvedValue([]);
    mocks.findFirst.mockResolvedValue(null);
    mocks.create.mockResolvedValue([{ id: "brev-ny" }]);
    mocks.updateMany.mockResolvedValue({ count: 1 });
  });

  it("lägger ett nytt brev på första lediga plats", async () => {
    mocks.findMany.mockResolvedValue([{ slot: 1 }, { slot: 3 }]);

    const result = await saveCoverLetter("user-1", letter);

    expect(result).toMatchObject({ status: "saved", id: "brev-ny" });
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(mocks.create.mock.calls[0][0]).toMatchObject({
      data: { userId: "user-1", slot: 2, title: letter.title },
      skipDuplicates: true,
    });
  });

  it("nekar ett fjärde brev och visar vilka som går att ersätta", async () => {
    mocks.findMany.mockResolvedValue(
      [1, 2, 3].map((slot) => ({ ...row, id: `brev-${slot}`, slot })),
    );

    const result = await saveCoverLetter("user-1", letter);

    expect(result.status).toBe("full");
    expect(result.status === "full" && result.letters).toHaveLength(3);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("går inte över taket när en annan flik tar den sista platsen", async () => {
    mocks.findMany.mockResolvedValue([{ slot: 1 }, { slot: 2 }]);
    mocks.create.mockResolvedValue([]);
    mocks.findMany.mockResolvedValueOnce([{ slot: 1 }, { slot: 2 }]);
    mocks.findMany.mockResolvedValueOnce([row, row, row]);

    const result = await saveCoverLetter("user-1", letter);

    expect(mocks.create).toHaveBeenCalledOnce();
    expect(result.status).toBe("full");
  });

  it("skriver bara över det valda brevet, i den version användaren såg", async () => {
    const result = await saveCoverLetter("user-1", { ...letter, target });

    expect(result).toMatchObject({ status: "saved", id: "brev-1" });
    expect(mocks.updateMany.mock.calls[0][0].where).toEqual({
      id: "brev-1",
      userId: "user-1",
      updatedAt: new Date(savedAt),
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("skriver inte över ett brev som ändrats eller tagits bort", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    const result = await saveCoverLetter("user-1", { ...letter, target });

    expect(result).toEqual({ status: "conflict" });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each([null, target])(
    "sparar inte samma brev en gång till efter ett avbrott (mål: %o)",
    async (openTarget) => {
      mocks.updateMany.mockResolvedValue({ count: 0 });
      mocks.findFirst.mockResolvedValue({
        id: "brev-2",
        updatedAt: new Date(savedAt),
      });

      const result = await saveCoverLetter("user-1", {
        ...letter,
        target: openTarget,
      });

      expect(result).toEqual({ status: "saved", id: "brev-2", savedAt });
      expect(mocks.findFirst.mock.calls[0][0].where).toMatchObject({
        userId: "user-1",
        title: letter.title,
        body: letter.body,
      });
      expect(mocks.create).not.toHaveBeenCalled();
    },
  );

  it("kopplar bara brevet till en annons bland användarens egna jobb", async () => {
    mocks.match.mockResolvedValueOnce({ jobId: "jobb-1" });
    await saveCoverLetter("user-1", { ...letter, jobId: "jobb-1" });
    expect(mocks.match.mock.calls[0][0].where).toEqual({
      jobId: "jobb-1",
      searchProfile: { userId: "user-1" },
    });
    expect(mocks.create.mock.calls[0][0].data.jobId).toBe("jobb-1");

    // Någon annans jobb: brevet sparas ändå, men utan koppling.
    mocks.match.mockResolvedValueOnce(null);
    await saveCoverLetter("user-1", { ...letter, jobId: "jobb-2" });
    expect(mocks.create.mock.calls[1][0].data.jobId).toBeNull();
  });

  it("behåller kopplingen när jobbet inte längre matchar profilen", async () => {
    mocks.match.mockResolvedValue(null);
    mocks.findFirst.mockResolvedValueOnce({ jobId: "jobb-1" });

    await saveCoverLetter("user-1", { ...letter, jobId: "jobb-1", target });

    expect(mocks.findFirst.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      jobId: "jobb-1",
    });
    expect(mocks.updateMany.mock.calls[0][0].data.jobId).toBe("jobb-1");
  });
});

describe("Sparade brev", () => {
  beforeEach(() => vi.resetAllMocks());

  it("läser bara användarens egna brev", async () => {
    mocks.findMany.mockResolvedValue([row]);

    const [saved] = await getSavedLetters("user-1");

    expect(mocks.findMany.mock.calls[0][0].where).toEqual({ userId: "user-1" });
    expect(saved).toMatchObject({
      id: "brev-1",
      design: { template: "nordic", accentColor: "#285b63" },
      savedAt,
    });
  });

  it("visar brevet även när mallen inte finns längre", async () => {
    mocks.findMany.mockResolvedValue([{ ...row, template: "borttagen" }]);

    const [saved] = await getSavedLetters("user-1");

    expect(saved).toMatchObject({
      body: "Hej!",
      design: DEFAULT_DOCUMENT_DESIGN,
    });
  });

  it("tar bara bort användarens eget brev, i den version användaren såg", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 1 });

    await expect(deleteCoverLetter("user-1", target)).resolves.toBe("deleted");

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: {
        id: "brev-1",
        userId: "user-1",
        updatedAt: new Date(savedAt),
      },
    });
  });

  // Ett ersatt brev har samma id som det nya, så id:t räcker inte.
  it("tar inte bort ett brev som ersatts i en annan flik", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });
    mocks.findFirst.mockResolvedValue({ id: "brev-1" });

    await expect(deleteCoverLetter("user-1", target)).resolves.toBe("conflict");
  });

  it("är klar när brevet redan är borttaget", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });
    mocks.findFirst.mockResolvedValue(null);

    await expect(deleteCoverLetter("user-1", target)).resolves.toBe("deleted");
  });
});

describe("Avsändare och utseende", () => {
  const user = { name: "Anna", email: "anna@exempel.se" };

  it("kommer från det sparade CV:t", () => {
    const design = { template: "nordic", accentColor: "#285b63" } as const;
    const content = {
      ...emptyCvContent({ name: "Anna Andersson", email: "" }),
      phone: "070-000 00 00",
      summary: "Hör inte hemma i brevet.",
    };

    const defaults = letterDefaults(user, {
      status: "ok",
      content,
      design,
      savedAt,
    });

    expect(defaults).toEqual({
      sender: {
        name: "Anna Andersson",
        headline: "",
        email: "",
        phone: "070-000 00 00",
        location: "",
        links: [],
      },
      defaultDesign: design,
    });
  });

  it.each(["missing", "invalid"] as const)(
    "kommer från kontot när CV:t inte går att använda (%s)",
    (status) => {
      const { sender, defaultDesign } = letterDefaults(user, { status });

      expect(sender).toMatchObject(user);
      expect(defaultDesign).toEqual(DEFAULT_DOCUMENT_DESIGN);
    },
  );
});
