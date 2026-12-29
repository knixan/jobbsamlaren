import { beforeEach, describe, expect, it, vi } from "vitest";

const action = vi.hoisted(() => vi.fn());
vi.mock("@/app/(app)/documents/actions", () => ({ saveCvAction: action }));

import { saveCv } from "@/components/documents/save-cv";
import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";
import { emptyCvContent } from "@/lib/validation/cv-document";

const opened = "2026-12-29T18:00:00.000Z";
const later = "2026-12-29T18:05:00.000Z";
const cv = (name: string) => ({
  content: emptyCvContent({ name, email: "" }),
  design: DEFAULT_DOCUMENT_DESIGN,
  savedAt: opened,
});
const conflict = (name: string) => ({
  status: "conflict",
  message: "Ändrat i en annan flik.",
  // Databasen (jsonb) behåller inte fältens ordning.
  current: {
    design: cv(name).design,
    content: Object.fromEntries(Object.entries(cv(name).content).reverse()),
    savedAt: later,
  },
});
const success = { status: "success", message: "Sparat.", savedAt: later };

describe("Spara CV från formuläret", () => {
  beforeEach(() => action.mockReset());

  it("fortsätter efter ett tappat svar, även när användaren skrivit mer", async () => {
    const unanswered: string[] = [];
    action.mockRejectedValueOnce(new Error("nätet bröts"));
    expect((await saveCv(cv("Anna"), unanswered)).status).toBe("error");

    action.mockResolvedValueOnce(conflict("Anna"));
    action.mockResolvedValueOnce(success);
    expect(await saveCv(cv("Anna Andersson"), unanswered)).toEqual(success);
    expect(action.mock.lastCall?.[0]).toMatchObject({
      content: { name: "Anna Andersson" },
      savedAt: later,
    });
    expect(unanswered).toEqual([]);
  });

  it("skriver aldrig över det som en annan flik sparat", async () => {
    const unanswered: string[] = [];
    action.mockRejectedValueOnce(new Error("nätet bröts"));
    await saveCv(cv("Anna"), unanswered);

    action.mockResolvedValueOnce(conflict("Från mobilen"));
    expect((await saveCv(cv("Anna"), unanswered)).status).toBe("conflict");
    expect(action).toHaveBeenCalledTimes(2);
  });
});
