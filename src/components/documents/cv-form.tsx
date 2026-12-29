"use client";

import type { ReactNode } from "react";

import {
  FieldGrid,
  ItemList,
  PeriodFields,
  TextField,
} from "@/components/documents/cv-fields";
import { TagInput } from "@/components/profiles/tag-input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { CV_LIMITS, type CvContent } from "@/lib/validation/cv-document";

type CvFormProps = {
  content: CvContent;
  onChange: (changes: Partial<CvContent>) => void;
  /** Fel per fält, se cvContentErrors. */
  errors: Record<string, string>;
  openSections: string[];
  onOpenSectionsChange: (sections: string[]) => void;
};

/** Avsnitten i formuläret och vilka fält i CvContent de innehåller. */
const SECTION_FIELDS: Record<string, Array<keyof CvContent>> = {
  contact: ["name", "headline", "email", "phone", "location", "links"],
  summary: ["summary"],
  experience: ["experience"],
  education: ["education"],
  skills: ["skills"],
  projects: ["projects"],
  languages: ["languages"],
  other: ["other"],
};

/** Avsnitten som innehåller minst ett fel. */
export function sectionsWithErrors(errors: Record<string, string>) {
  const fields = new Set(Object.keys(errors).map((path) => path.split(".")[0]));
  return Object.entries(SECTION_FIELDS)
    .filter(([, names]) => names.some((name) => fields.has(name)))
    .map(([section]) => section);
}

const newId = () => Math.random().toString(36).slice(2, 12);

export function CvForm({
  content,
  onChange,
  errors,
  openSections,
  onOpenSectionsChange,
}: CvFormProps) {
  const invalidSections = sectionsWithErrors(errors);
  const section = (id: string, title: string, count?: number) => ({
    id,
    title,
    count,
    invalid: invalidSections.includes(id),
  });

  return (
    <Accordion
      multiple
      value={openSections}
      onValueChange={(value) => onOpenSectionsChange(value as string[])}
    >
      <Section {...section("contact", "Kontakt")}>
        <FieldGrid>
          <TextField
            label="Namn"
            value={content.name}
            autoComplete="name"
            error={errors.name}
            onChange={(name) => onChange({ name })}
          />
          <TextField
            label="Yrkestitel"
            value={content.headline}
            placeholder="Frontendutvecklare"
            error={errors.headline}
            onChange={(headline) => onChange({ headline })}
          />
          <TextField
            label="E-post"
            type="email"
            value={content.email}
            autoComplete="email"
            error={errors.email}
            onChange={(email) => onChange({ email })}
          />
          <TextField
            label="Telefon"
            type="tel"
            value={content.phone}
            autoComplete="tel"
            error={errors.phone}
            onChange={(phone) => onChange({ phone })}
          />
          <TextField
            label="Ort"
            value={content.location}
            placeholder="Linköping"
            error={errors.location}
            onChange={(location) => onChange({ location })}
          />
        </FieldGrid>
        <p className="mt-5 mb-2! text-sm font-medium">Länkar</p>
        <ItemList
          items={content.links}
          max={CV_LIMITS.links}
          itemLabel={(_, index) => `Länk ${index + 1}`}
          addLabel="Lägg till länk"
          createItem={() => ({ id: newId(), url: "" })}
          onChange={(links) => onChange({ links })}
          error={errors.links}
        >
          {(item, index, update) => (
            <TextField
              label="Adress"
              type="url"
              value={item.url}
              placeholder="linkedin.com/in/ditt-namn"
              error={errors[`links.${index}.url`]}
              onChange={(url) => update({ url })}
            />
          )}
        </ItemList>
      </Section>

      <Section {...section("summary", "Presentation")}>
        <TextField
          label="Kort om dig"
          multiline
          value={content.summary}
          placeholder="Två till fyra meningar om vem du är och vad du är bra på."
          error={errors.summary}
          onChange={(summary) => onChange({ summary })}
        />
      </Section>

      <Section
        {...section(
          "experience",
          "Arbetslivserfarenhet",
          content.experience.length,
        )}
      >
        <ItemList
          items={content.experience}
          max={CV_LIMITS.experience}
          itemLabel={(item, index) => item.title.trim() || `Jobb ${index + 1}`}
          addLabel="Lägg till jobb"
          createItem={() => ({
            id: newId(),
            title: "",
            employer: "",
            location: "",
            start: "",
            end: "",
            current: false,
            description: "",
          })}
          onChange={(experience) => onChange({ experience })}
          error={errors.experience}
        >
          {(item, index, update) => {
            const error = (field: string) =>
              errors[`experience.${index}.${field}`];
            return (
              <FieldGrid>
                <TextField
                  label="Titel"
                  className="sm:col-span-2"
                  value={item.title}
                  error={error("title")}
                  onChange={(title) => update({ title })}
                />
                <TextField
                  label="Arbetsgivare"
                  value={item.employer}
                  error={error("employer")}
                  onChange={(employer) => update({ employer })}
                />
                <TextField
                  label="Ort"
                  value={item.location}
                  error={error("location")}
                  onChange={(location) => update({ location })}
                />
                <PeriodFields
                  value={item}
                  onChange={update}
                  startError={error("start")}
                  endError={error("end")}
                  currentLabel="Jag jobbar här nu"
                />
                <TextField
                  label="Beskrivning"
                  className="sm:col-span-2"
                  multiline
                  value={item.description}
                  error={error("description")}
                  onChange={(description) => update({ description })}
                />
              </FieldGrid>
            );
          }}
        </ItemList>
      </Section>

      <Section
        {...section("education", "Utbildning", content.education.length)}
      >
        <ItemList
          items={content.education}
          max={CV_LIMITS.education}
          itemLabel={(item, index) =>
            item.title.trim() || `Utbildning ${index + 1}`
          }
          addLabel="Lägg till utbildning"
          createItem={() => ({
            id: newId(),
            title: "",
            school: "",
            start: "",
            end: "",
            current: false,
            description: "",
          })}
          onChange={(education) => onChange({ education })}
          error={errors.education}
        >
          {(item, index, update) => {
            const error = (field: string) =>
              errors[`education.${index}.${field}`];
            return (
              <FieldGrid>
                <TextField
                  label="Utbildning"
                  value={item.title}
                  error={error("title")}
                  onChange={(title) => update({ title })}
                />
                <TextField
                  label="Skola"
                  value={item.school}
                  error={error("school")}
                  onChange={(school) => update({ school })}
                />
                <PeriodFields
                  value={item}
                  onChange={update}
                  startError={error("start")}
                  endError={error("end")}
                  currentLabel="Jag studerar här nu"
                />
                <TextField
                  label="Beskrivning"
                  className="sm:col-span-2"
                  multiline
                  value={item.description}
                  error={error("description")}
                  onChange={(description) => update({ description })}
                />
              </FieldGrid>
            );
          }}
        </ItemList>
      </Section>

      <Section {...section("skills", "Kompetenser", content.skills.length)}>
        <Field>
          <FieldLabel htmlFor="cv-skills">Kompetenser</FieldLabel>
          <TagInput
            id="cv-skills"
            name="skills"
            defaultValue={content.skills}
            placeholder="React, projektledning, B-körkort…"
            onTagsChange={(skills) => onChange({ skills })}
          />
          <FieldDescription>
            Tryck Enter eller komma efter varje kompetens.
          </FieldDescription>
          {errors.skills ? <FieldError>{errors.skills}</FieldError> : null}
        </Field>
      </Section>

      <Section {...section("projects", "Projekt", content.projects.length)}>
        <ItemList
          items={content.projects}
          max={CV_LIMITS.projects}
          itemLabel={(item, index) =>
            item.title.trim() || `Projekt ${index + 1}`
          }
          addLabel="Lägg till projekt"
          createItem={() => ({
            id: newId(),
            title: "",
            url: "",
            description: "",
          })}
          onChange={(projects) => onChange({ projects })}
          error={errors.projects}
        >
          {(item, index, update) => {
            const error = (field: string) =>
              errors[`projects.${index}.${field}`];
            return (
              <FieldGrid>
                <TextField
                  label="Namn"
                  value={item.title}
                  error={error("title")}
                  onChange={(title) => update({ title })}
                />
                <TextField
                  label="Länk"
                  type="url"
                  value={item.url}
                  error={error("url")}
                  onChange={(url) => update({ url })}
                />
                <TextField
                  label="Beskrivning"
                  className="sm:col-span-2"
                  multiline
                  value={item.description}
                  error={error("description")}
                  onChange={(description) => update({ description })}
                />
              </FieldGrid>
            );
          }}
        </ItemList>
      </Section>

      <Section {...section("languages", "Språk", content.languages.length)}>
        <ItemList
          items={content.languages}
          max={CV_LIMITS.languages}
          itemLabel={(item, index) => item.name.trim() || `Språk ${index + 1}`}
          addLabel="Lägg till språk"
          createItem={() => ({ id: newId(), name: "", level: "" })}
          onChange={(languages) => onChange({ languages })}
          error={errors.languages}
        >
          {(item, index, update) => (
            <FieldGrid>
              <TextField
                label="Språk"
                value={item.name}
                placeholder="Engelska"
                error={errors[`languages.${index}.name`]}
                onChange={(name) => update({ name })}
              />
              <TextField
                label="Nivå"
                value={item.level}
                placeholder="Flytande"
                error={errors[`languages.${index}.level`]}
                onChange={(level) => update({ level })}
              />
            </FieldGrid>
          )}
        </ItemList>
      </Section>

      <Section {...section("other", "Övrigt")}>
        <TextField
          label="Övrigt"
          multiline
          value={content.other}
          placeholder="Körkort, certifikat, referenser lämnas på begäran…"
          error={errors.other}
          onChange={(other) => onChange({ other })}
        />
      </Section>
    </Accordion>
  );
}

function Section({
  id,
  title,
  count,
  invalid,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  invalid: boolean;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={id}>
      <AccordionTrigger className="gap-2 py-3.5">
        {title}
        {count ? (
          <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">
            {count}
            <span className="sr-only"> ifyllda</span>
          </span>
        ) : null}
        {invalid ? (
          <span className="text-xs text-destructive">Behöver rättas</span>
        ) : null}
      </AccordionTrigger>
      {/* Luft i sidled så att fältens fokusring inte klipps. */}
      <AccordionContent className="px-1 pt-1 pb-5">{children}</AccordionContent>
    </AccordionItem>
  );
}
