import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: { cv: { findUnique: mocks.findUnique } },
}));

import { getSavedCv } from "@/data/cv";
import { emptyCvContent } from "@/lib/validation/cv-document";

const content = emptyCvContent({ name: "Anna", email: "" });

const updatedAt = new Date("2026-12-29T18:00:00.000Z");

describe("Sparat CV", () => {
  beforeEach(() => vi.clearAllMocks());

  it("läser bara användarens eget CV", async () => {
    mocks.findUnique.mockResolvedValue({
      content,
      template: "nordic",
      accentColor: "#285b63",
      updatedAt,
    });

    await expect(getSavedCv("user-1")).resolves.toEqual({
      status: "ok",
      content,
      design: { template: "nordic", accentColor: "#285b63" },
      savedAt: "2026-12-29T18:00:00.000Z",
    });
    expect(mocks.findUnique.mock.calls[0][0].where).toEqual({
      userId: "user-1",
    });
  });

  it("skiljer på inget CV och ett trasigt CV", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.findUnique.mockResolvedValue(null);
    await expect(getSavedCv("user-1")).resolves.toEqual({ status: "missing" });

    mocks.findUnique.mockResolvedValue({
      content: { name: "Anna" },
      template: "nordic",
      accentColor: "#285b63",
      updatedAt,
    });
    await expect(getSavedCv("user-1")).resolves.toEqual({ status: "invalid" });
  });
});
