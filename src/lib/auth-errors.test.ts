import { describe, expect, it } from "vitest";

import { authErrorMessage, socialErrorMessage } from "@/lib/auth-errors";

describe("svenska felmeddelanden vid inloggning", () => {
  it("översätter fel e-post eller lösenord", () => {
    expect(
      authErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD" }, "sign-in"),
    ).toBe("Fel e-post eller lösenord.");
  });

  it("översätter konto som redan finns, oavsett exakt kod", () => {
    expect(
      authErrorMessage(
        { code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" },
        "sign-up",
      ),
    ).toContain("finns redan ett konto");
  });

  it("ber användaren bekräfta e-posten när kontot inte är verifierat", () => {
    expect(
      authErrorMessage({ code: "EMAIL_NOT_VERIFIED", status: 403 }, "sign-in"),
    ).toContain("bekräfta din e-postadress");
  });

  it("förklarar när servern nekar namnet vid registrering", () => {
    expect(
      authErrorMessage({ code: "INVALID_NAME", status: 403 }, "sign-up"),
    ).toContain("utan webbadresser");
  });

  it("säger till vid för många försök", () => {
    expect(authErrorMessage({ status: 429 }, "sign-in")).toContain(
      "För många försök",
    );
  });

  it("visar aldrig okända engelska fel", () => {
    expect(authErrorMessage({ code: "SOMETHING_NEW" }, "sign-up")).toBe(
      "Kontot kunde inte skapas. Försök igen.",
    );
  });

  it("skiljer på fel lösenord vid byte och radering", () => {
    expect(
      authErrorMessage({ code: "INVALID_PASSWORD" }, "change-password"),
    ).toBe("Nuvarande lösenord stämmer inte.");
    expect(
      authErrorMessage({ code: "INVALID_PASSWORD" }, "delete-account"),
    ).toBe("Lösenordet stämmer inte.");
  });

  it("säger att ett spärrat konto är spärrat", () => {
    expect(
      authErrorMessage({ code: "BANNED_USER", status: 403 }, "sign-in"),
    ).toBe("Ditt konto är spärrat. Kontakta oss om du tror att det är fel.");
  });

  it("översätter en ogiltig återställningslänk", () => {
    expect(
      authErrorMessage({ code: "INVALID_TOKEN" }, "reset-password"),
    ).toContain("ogiltig eller har gått ut");
  });

  it("ger ett eget reservmeddelande per åtgärd", () => {
    expect(authErrorMessage({}, "delete-account")).toBe(
      "Kontot kunde inte raderas. Försök igen.",
    );
  });
});

describe("fel vid inloggning med Google, Facebook och LinkedIn", () => {
  it("ber den med ett befintligt konto logga in med lösenord", () => {
    expect(socialErrorMessage("account_not_linked")).toBe(
      "Det finns redan ett konto med den e-postadressen. Logga in med e-post och lösenord.",
    );
  });

  it("förklarar när tjänsten inte gav någon e-postadress", () => {
    expect(socialErrorMessage("email_not_found")).toContain(
      "ingen e-postadress",
    );
  });

  it("ber om bekräftad e-post", () => {
    expect(socialErrorMessage("email_not_verified")).toContain(
      "bekräfta din e-postadress",
    );
  });

  it("säger att inloggningen avbröts när man trycker Avbryt hos tjänsten", () => {
    expect(socialErrorMessage("access_denied")).toBe("Inloggningen avbröts.");
  });

  it("känner igen ett spärrat konto oavsett versaler", () => {
    expect(socialErrorMessage("BANNED_USER")).toContain("spärrat");
  });

  it("visar aldrig en okänd kod från adressen", () => {
    const message = socialErrorMessage("<script>hej</script>");
    expect(message).toBe("Inloggningen misslyckades. Försök igen.");
    expect(socialErrorMessage("")).toBe(message);
  });
});
