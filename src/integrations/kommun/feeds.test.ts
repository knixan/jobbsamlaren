import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { parseMunicipalFeed } from "@/integrations/kommun/feeds";

const position = (overrides = {}) => ({
  guid: "EC5DD593-D59D-4141-96F7-D46FE9E64277",
  id: "1462788",
  title: "Två stödpedagoger, LSS",
  publishStartDate: "2026-12-01T00:00:00",
  applicationEndDate: "2027-01-03T23:59:59",
  employmentType: { name: "Tillsvidareanställning", id: "1" },
  ...overrides,
});

const assignment = (overrides = {}, ad = {}) => ({
  "@AssignmentId": "1463596",
  IsInternal: "0",
  PublishStartDate: "2026-12-03T00:00:00",
  ApplicationEndDate: "2026-12-31T23:59:59",
  Localization: {
    AssignmentLoc: {
      AssignmentTitle: "Sjuksköterska till kirurgen",
      WorkDescr: "Första stycket.\r\n\r\nAndra stycket.",
      Municipality: { Name: "Gävle" },
      County: { Name: "Gävleborgs län" },
      EmploymentType: { Name: "Tillsvidareanställning" },
      ...ad,
    },
  },
  ...overrides,
});

const assignments = (Assignment: unknown) => ({
  Assignmentlist: { Assignments: { Assignment } },
});

describe("Sitevisions lista (Mjölby)", () => {
  const parse = (data: unknown) =>
    parseMunicipalFeed(data, "SITEVISION_POSITIONS", "Mjölby kommun");

  it("läser titel, datum och anställningsform", () => {
    expect(parse({ positions: [position()] })).toEqual([
      expect.objectContaining({
        reference: "EC5DD593-D59D-4141-96F7-D46FE9E64277",
        title: "Två stödpedagoger, LSS",
        publishedAt: "2026-12-01",
        expiresAt: "2027-01-03T23:59:59+01:00",
        employmentType: "Tillsvidareanställning",
      }),
    ]);
  });

  it("hoppar över en trasig annons men behåller resten", () => {
    expect(
      parse({ positions: [position({ guid: "../annat" }), position()] }),
    ).toHaveLength(1);
  });

  it("klarar en annons utan sista ansökningsdag", () => {
    expect(
      parse({ positions: [position({ applicationEndDate: null })] })[0],
    ).toMatchObject({ expiresAt: null });
  });

  it("säger ifrån när formatet har ändrats, men inte när listan är tom", () => {
    expect(parse({ positions: [] })).toEqual([]);
    expect(() => parse({ jobb: [] })).toThrow("oväntat annonsformat");
    expect(() => parse({ positions: [{ rubrik: "Lärare" }] })).toThrow(
      "oväntat annonsformat",
    );
  });
});

describe("Vismas annonslista (Region Gävleborg)", () => {
  const parse = (data: unknown) =>
    parseMunicipalFeed(data, "VISMA_ASSIGNMENTS", "Region Gävleborg");

  it("läser ort, län och annonstext med styckena kvar", () => {
    expect(parse(assignments([assignment()]))).toEqual([
      expect.objectContaining({
        reference: "1463596",
        town: "Gävle",
        county: "Gävleborgs län",
        description: "Första stycket.\n\nAndra stycket.",
        expiresAt: "2026-12-31T23:59:59+01:00",
      }),
    ]);
  });

  it("klarar att en ensam annons inte ligger i en lista", () => {
    expect(parse(assignments(assignment()))).toHaveLength(1);
  });

  it("klarar att inga annonser finns", () => {
    expect(parse({ Assignmentlist: { Assignments: null } })).toEqual([]);
  });

  it("tar inte med interna tjänster", () => {
    expect(parse(assignments([assignment({ IsInternal: "1" })]))).toEqual([]);
  });

  it("säger ifrån när formatet har ändrats", () => {
    expect(() => parse(assignments([{ titel: "Läkare" }]))).toThrow(
      "oväntat annonsformat",
    );
  });
});
