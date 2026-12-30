import { describe, expect, it } from "vitest";

import { cleanHtml, decodeHtml, htmlToText } from "@/integrations/shared/html";

describe("HTML-avkodning", () => {
  it("avkodar svenska bokstäver som namngivna tecken", () => {
    expect(decodeHtml("G&ouml;teborg, &Auml;lvsj&ouml;, Ume&aring;")).toBe(
      "Göteborg, Älvsjö, Umeå",
    );
  });

  it("avkodar dubbelkodad text bara ett steg", () => {
    expect(decodeHtml("&amp;ouml;")).toBe("&ouml;");
  });

  it("lämnar okända namngivna tecken orörda", () => {
    expect(decodeHtml("&okant;")).toBe("&okant;");
  });

  it("tar bort taggar och avkodar i samma steg", () => {
    expect(cleanHtml("<td>J&ouml;nk&ouml;ping</td>")).toBe("Jönköping");
  });
});

describe("htmlToText", () => {
  it("behåller stycken, radbrytningar och listor", () => {
    expect(
      htmlToText(
        "<p><strong>Om rollen</strong></p>\n<p>Du bygger\n <span>webbappar</span>, i team.<br>Vi v&auml;xer.</p><ul><li><p>React</p></li><li></li><li>Node &amp; SQL</li><li> </li></ul><p>S&ouml;k nu!</p>",
      ),
    ).toBe(
      "Om rollen\n\nDu bygger webbappar, i team.\nVi växer.\n• React\n• Node & SQL\n\nSök nu!",
    );
  });

  it("behåller radbrytningar i text utan taggar", () => {
    expect(htmlToText("Plats: Linköping\r\nHeltid\n\n\n\nOm jobbet ")).toBe(
      "Plats: Linköping\nHeltid\n\nOm jobbet",
    );
  });
});
