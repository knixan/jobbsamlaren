import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), findUnique: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getCurrentUserForMutation: mocks.getUser }));
vi.mock("@/lib/prisma", () => ({
  prisma: { cvPhoto: { findUnique: mocks.findUnique } },
}));

import { GET } from "./route";

describe("Profilbilden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ id: "user-1" });
    mocks.findUnique.mockResolvedValue({ data: new Uint8Array([1, 2, 3]) });
  });

  it("ger bara den inloggades egen bild, utan cache", async () => {
    const response = await GET();

    expect(mocks.findUnique.mock.calls[0][0].where).toEqual({
      userId: "user-1",
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([1, 2, 3]),
    );
  });

  it("läser inget för den som inte är inloggad", async () => {
    mocks.getUser.mockResolvedValue(null);

    expect((await GET()).status).toBe(401);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("svarar 404 utan bild och läcker inte databasfel", async () => {
    mocks.findUnique.mockResolvedValue(null);
    expect((await GET()).status).toBe(404);

    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.findUnique.mockRejectedValue(new Error("neon nere"));
    const response = await GET();
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("neon");
  });
});
