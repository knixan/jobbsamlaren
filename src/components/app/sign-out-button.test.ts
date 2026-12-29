import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signOut: vi.fn(), assign: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/auth-client", () => ({
  authClient: { signOut: mocks.signOut },
}));

import { SignOutButton } from "@/components/app/sign-out-button";

describe("Logga ut", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", { location: { assign: mocks.assign } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("laddar om sidan, så att nästa användare inte ser det som låg kvar", async () => {
    await SignOutButton().props.onClick();

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(mocks.assign).toHaveBeenCalledWith("/sign-in");
  });
});
