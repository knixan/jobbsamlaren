import type { CvContent } from "@/lib/validation/cv-document";

/**
 * Påhittat CV och brev i mallarnas miniatyrer och på startsidan. Samma exempel
 * överallt, så att det är mallen som skiljer dem åt.
 */
export const EXAMPLE_CV: CvContent = {
  name: "Anna Andersson",
  headline: "Projektledare",
  email: "anna@exempel.se",
  phone: "070-000 00 00",
  location: "Linköping",
  links: [],
  summary:
    "Van projektledare som gillar tydliga mål, nöjda kunder och team som trivs. Har lett både digitala projekt och förändringsarbete, ofta med många inblandade och en tajt tidplan.",
  experience: [
    {
      id: "1",
      title: "Projektledare",
      employer: "Exempelbolaget",
      location: "Linköping",
      start: "2021",
      end: "",
      current: true,
      description:
        "Leder projekt från idé till leverans, med ansvar för tidplan, budget och kundkontakt. Håller i planering, uppföljning och möten för ett team på åtta personer.",
    },
    {
      id: "2",
      title: "Koordinator",
      employer: "Kommunen",
      location: "Norrköping",
      start: "2017",
      end: "2021",
      current: false,
      description:
        "Planerade aktiviteter och höll ihop samarbetet mellan flera avdelningar.",
    },
  ],
  education: [
    {
      id: "1",
      title: "Projektledning",
      school: "Yrkeshögskolan",
      start: "2015",
      end: "2017",
      current: false,
      description:
        "Projektmetodik, ledarskap, ekonomi och praktik i två verkliga projekt.",
    },
  ],
  projects: [
    {
      id: "1",
      title: "Ny bokningstjänst",
      url: "",
      description:
        "Ledde arbetet från förstudie till lansering. Tjänsten ersatte tre äldre system.",
    },
    {
      id: "2",
      title: "Digital introduktion för nyanställda",
      url: "",
      description:
        "Samlade utbildning, checklistor och kontaktpersoner på ett ställe.",
    },
  ],
  skills: [
    "Planering",
    "Budget",
    "Ledarskap",
    "Kommunikation",
    "Agila arbetssätt",
    "Riskhantering",
    "Upphandling",
  ],
  languages: [
    { id: "1", name: "Svenska", level: "modersmål" },
    { id: "2", name: "Engelska", level: "flytande" },
    { id: "3", name: "Tyska", level: "grunder" },
  ],
  other: "B-körkort. Ledare i en ideell idrottsförening sedan 2018.",
};

export const EXAMPLE_LETTER = `Hej!

Jag söker tjänsten som projektledare för att jag gillar tydliga mål, nöjda kunder och team som trivs.

De senaste åren har jag lett projekt från idé till leverans, med ansvar för tidplan, budget och kundkontakt. Före det planerade jag aktiviteter och höll ihop samarbetet mellan flera avdelningar.

Jag berättar gärna mer och ser fram emot att höra från er.

Med vänlig hälsning
Anna Andersson`;
