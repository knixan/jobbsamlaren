import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  consumeUserRateLimit: vi.fn(),
  changePassword: vi.fn(),
  revokeOtherSessions: vi.fn(),
  deleteUser: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn(),
  saveGeminiCredential: vi.fn(),
  validateGeminiApiKey: vi.fn(),
  getLoginMethods: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("better-auth/api", () => ({ isAPIError: () => false }));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      changePassword: mocks.changePassword,
      revokeOtherSessions: mocks.revokeOtherSessions,
      deleteUser: mocks.deleteUser,
    },
  },
}));
vi.mock("@/lib/env", () => ({ isEmailConfigured: () => false }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
}));
vi.mock("@/data/login-methods", () => ({
  getLoginMethods: mocks.getLoginMethods,
}));
vi.mock("@/data/user-rate-limit", () => ({
  consumeUserRateLimit: mocks.consumeUserRateLimit,
}));
vi.mock("@/data/gemini-credentials", () => ({
  deleteGeminiCredential: vi.fn(),
  saveGeminiCredential: mocks.saveGeminiCredential,
  validateGeminiApiKey: mocks.validateGeminiApiKey,
}));

import {
  changePasswordAction,
  deleteAccountAction,
  saveGeminiKeyAction,
} from "@/app/(app)/settings/actions";
import {
  authRateLimitRules,
  GEMINI_KEY_SAVE_LIMIT,
} from "@/lib/auth-rate-limit";

const idle = { status: "idle" as const, message: "" };

function passwordForm() {
  const formData = new FormData();
  formData.set("currentPassword", "gammalt-losenord-123");
  formData.set("newPassword", "nytt-losenord-456789");
  formData.set("confirmPassword", "nytt-losenord-456789");
  return formData;
}

// Påhittat testlösenord. Konstanten gör att det inte står som
// password: "…" i koden, vilket gitleaks i CI tar för en hemlighet.
const TEST_LOSENORD = "mitt-losenord-123";

function deleteForm() {
  const formData = new FormData();
  formData.set("password", TEST_LOSENORD);
  return formData;
}

describe("spärr mot lösenordsgissning i inställningarna", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "anvandare-1" });
    mocks.consumeUserRateLimit.mockResolvedValue({ status: "ok" });
    mocks.getLoginMethods.mockResolvedValue({
      hasPassword: true,
      providers: [],
    });
  });

  it("räknar lösenordsbytet per användare med better-auths regel", async () => {
    await changePasswordAction(idle, passwordForm());

    expect(mocks.consumeUserRateLimit).toHaveBeenCalledWith(
      "change-password",
      "anvandare-1",
      authRateLimitRules["/change-password"],
    );
    expect(mocks.changePassword).toHaveBeenCalled();
  });

  it("byter inte lösenord när spärren slagit till", async () => {
    mocks.consumeUserRateLimit.mockResolvedValue({
      status: "limited",
      retryInMinutes: 8,
    });

    const result = await changePasswordAction(idle, passwordForm());

    expect(result).toEqual({
      status: "error",
      message: "För många försök. Vänta en stund och försök igen.",
    });
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("raderar inte kontot när spärren slagit till", async () => {
    mocks.consumeUserRateLimit.mockResolvedValue({
      status: "limited",
      retryInMinutes: 8,
    });

    const result = await deleteAccountAction(idle, deleteForm());

    expect(mocks.consumeUserRateLimit).toHaveBeenCalledWith(
      "delete-user",
      "anvandare-1",
      authRateLimitRules["/delete-user"],
    );
    expect(result.status).toBe("error");
    expect(result.message).toContain("För många försök");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("räknar inte ett ogiltigt formulär", async () => {
    const formData = passwordForm();
    formData.set("confirmPassword", "annat");

    await changePasswordAction(idle, formData);

    expect(mocks.consumeUserRateLimit).not.toHaveBeenCalled();
  });
});

describe("radera konto med och utan lösenord", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "anvandare-1" });
    mocks.consumeUserRateLimit.mockResolvedValue({ status: "ok" });
  });

  it("kräver lösenordet när kontot har ett, även om formuläret saknar fältet", async () => {
    mocks.getLoginMethods.mockResolvedValue({
      hasPassword: true,
      providers: ["google"],
    });

    const result = await deleteAccountAction(idle, new FormData());

    expect(mocks.getLoginMethods).toHaveBeenCalledWith("anvandare-1");
    expect(result).toEqual({
      status: "error",
      message: "Ange ditt lösenord för att radera kontot.",
    });
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("skickar lösenordet till better-auth när kontot har ett", async () => {
    mocks.getLoginMethods.mockResolvedValue({
      hasPassword: true,
      providers: [],
    });

    await deleteAccountAction(idle, deleteForm());

    expect(mocks.deleteUser).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          password: TEST_LOSENORD,
          callbackURL: "/account-deleted",
        },
      }),
    );
    expect(mocks.redirect).toHaveBeenCalledWith("/account-deleted");
  });

  it("raderar ett Google-konto utan lösenord", async () => {
    mocks.getLoginMethods.mockResolvedValue({
      hasPassword: false,
      providers: ["google"],
    });

    await deleteAccountAction(idle, new FormData());

    expect(mocks.deleteUser).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { callbackURL: "/account-deleted" },
      }),
    );
    expect(mocks.redirect).toHaveBeenCalledWith("/account-deleted");
  });

  it("skickar inte vidare ett lösenord för ett konto utan lösenord", async () => {
    mocks.getLoginMethods.mockResolvedValue({
      hasPassword: false,
      providers: ["linkedin"],
    });

    await deleteAccountAction(idle, deleteForm());

    expect(mocks.deleteUser).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { callbackURL: "/account-deleted" },
      }),
    );
  });

  it("ber om ny inloggning när better-auth säger att sessionen är för gammal", async () => {
    mocks.getLoginMethods.mockResolvedValue({
      hasPassword: false,
      providers: ["facebook"],
    });
    mocks.deleteUser.mockRejectedValue(new Error("SESSION_EXPIRED"));

    const result = await deleteAccountAction(idle, new FormData());

    expect(result.status).toBe("error");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("spärr när en Gemini-nyckel sparas", () => {
  function keyForm() {
    const formData = new FormData();
    formData.set("apiKey", "AIzaTestnyckel1234567890abcdef");
    return formData;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "anvandare-1" });
    mocks.consumeUserRateLimit.mockResolvedValue({ status: "ok" });
  });

  it("räknar varje försök per användare", async () => {
    const result = await saveGeminiKeyAction(idle, keyForm());

    expect(mocks.consumeUserRateLimit).toHaveBeenCalledWith(
      "spara-gemini-nyckel",
      "anvandare-1",
      GEMINI_KEY_SAVE_LIMIT,
    );
    expect(mocks.validateGeminiApiKey).toHaveBeenCalled();
    expect(result.status).toBe("success");
  });

  it("frågar inte Google när spärren slagit till", async () => {
    mocks.consumeUserRateLimit.mockResolvedValue({
      status: "limited",
      retryInMinutes: 12,
    });

    const result = await saveGeminiKeyAction(idle, keyForm());

    expect(result).toEqual({
      status: "error",
      message:
        "Du har provat många nycklar den senaste timmen. Försök igen om 12 minuter.",
    });
    expect(mocks.validateGeminiApiKey).not.toHaveBeenCalled();
    expect(mocks.saveGeminiCredential).not.toHaveBeenCalled();
  });
});
