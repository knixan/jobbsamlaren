import { describe, expect, it } from "vitest";

import {
  changePasswordSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validation/account";

const firstMessage = (result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) => result.error?.issues[0]?.message;

describe("byta lösenord", () => {
  const giltigt = {
    currentPassword: "gammalt-lösen",
    newPassword: "nytt-lösen-123",
    confirmPassword: "nytt-lösen-123",
  };

  it("godkänner ett giltigt byte", () => {
    expect(changePasswordSchema.safeParse(giltigt).success).toBe(true);
  });

  it("kräver nuvarande lösenord", () => {
    const result = changePasswordSchema.safeParse({
      ...giltigt,
      currentPassword: "",
    });
    expect(firstMessage(result)).toBe("Ange ditt nuvarande lösenord.");
  });

  it("vägrar ett för kort nytt lösenord", () => {
    const result = changePasswordSchema.safeParse({
      ...giltigt,
      newPassword: "kort",
      confirmPassword: "kort",
    });
    expect(firstMessage(result)).toContain("minst 8 tecken");
  });

  it("vägrar ett för långt nytt lösenord", () => {
    const långt = "a".repeat(129);
    const result = changePasswordSchema.safeParse({
      ...giltigt,
      newPassword: långt,
      confirmPassword: långt,
    });
    expect(firstMessage(result)).toContain("högst 128 tecken");
  });

  it("säger till när de nya lösenorden inte matchar", () => {
    const result = changePasswordSchema.safeParse({
      ...giltigt,
      confirmPassword: "något-annat",
    });
    expect(firstMessage(result)).toBe("De nya lösenorden matchar inte.");
  });

  it("vägrar samma lösenord som det nuvarande", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "samma-lösen",
      newPassword: "samma-lösen",
      confirmPassword: "samma-lösen",
    });
    expect(firstMessage(result)).toContain("skilja sig");
  });
});

describe("radera konto", () => {
  // Om lösenordet krävs avgör servern (kontot kan sakna lösenord).
  it("godkänner ett tomt lösenord som inget lösenord", () => {
    const result = deleteAccountSchema.safeParse({ password: "" });
    expect(result.success).toBe(true);
    expect(result.data?.password).toBeUndefined();
  });

  it("godkänner när lösenordsfältet saknas (null från FormData)", () => {
    const result = deleteAccountSchema.safeParse({ password: null });
    expect(result.success).toBe(true);
    expect(result.data?.password).toBeUndefined();
  });

  it("godkänner ett angivet lösenord", () => {
    expect(
      deleteAccountSchema.safeParse({ password: "mitt-lösen" }).data?.password,
    ).toBe("mitt-lösen");
  });

  it("vägrar ett för långt lösenord", () => {
    expect(
      deleteAccountSchema.safeParse({ password: "a".repeat(129) }).success,
    ).toBe(false);
  });
});

describe("glömt och nytt lösenord", () => {
  it("kräver en giltig e-postadress", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "inte-en-adress" }).success,
    ).toBe(false);
    expect(
      forgotPasswordSchema.safeParse({ email: "anna@exempel.se" }).success,
    ).toBe(true);
  });

  it("kräver att det nya lösenordet bekräftas", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "nytt-lösen-123",
      confirmPassword: "nytt-lösen-124",
    });
    expect(firstMessage(result)).toBe("Lösenorden matchar inte.");
  });
});
