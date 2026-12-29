import type { ReactNode } from "react";

import { DocumentSheet } from "@/components/documents/document-sheet";
import { formatCvPeriod, formatCvUrl } from "@/lib/cv-format";
import type { DocumentDesign } from "@/lib/document-design";
import type { CvContent } from "@/lib/validation/cv-document";

type CvDocumentProps = {
  content: CvContent;
  design: DocumentDesign;
  /** Adressen till profilbilden, eller null när användaren inte har någon. */
  photoUrl?: string | null;
};

/**
 * CV:t som det ser ut på papper. Tar emot det som står i formuläret just nu,
 * alltså även text som inte är validerad än. Tomma avsnitt visas inte.
 */
export function CvDocument({
  content,
  design,
  photoUrl = null,
}: CvDocumentProps) {
  const contact = [content.email, content.phone, content.location].filter(
    hasText,
  );
  const links = content.links.filter(({ url }) => hasText(url));
  const experience = content.experience.filter((item) =>
    [item.title, item.employer, item.description].some(hasText),
  );
  const education = content.education.filter((item) =>
    [item.title, item.school, item.description].some(hasText),
  );
  const projects = content.projects.filter((item) =>
    [item.title, item.url, item.description].some(hasText),
  );
  const languages = content.languages.filter(({ name }) => hasText(name));
  const hasSide = content.skills.length > 0 || languages.length > 0;

  return (
    <DocumentSheet design={design}>
      <header className="doc-header">
        {photoUrl ? (
          // Privat bild i rätt storlek, så bildoptimeringen behövs inte.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="doc-photo" src={photoUrl} alt="Profilbild" />
        ) : null}
        <div className="doc-header-text">
          <h1 className="doc-name">{content.name}</h1>
          {hasText(content.headline) ? (
            <p className="doc-headline">{content.headline}</p>
          ) : null}
          {contact.length > 0 || links.length > 0 ? (
            <ul className="doc-contact">
              {contact.map((text) => (
                <li key={text}>{text}</li>
              ))}
              {links.map(({ id, url }) => (
                <li key={id}>
                  <DocumentLink url={url} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>

      <div className="doc-columns">
        <div className="doc-main">
          {hasText(content.summary) ? (
            <Section title="Presentation">
              <p className="doc-text">{content.summary.trim()}</p>
            </Section>
          ) : null}
          {experience.length > 0 ? (
            <Section title="Arbetslivserfarenhet">
              {experience.map((item) => (
                <Item
                  key={item.id}
                  title={item.title}
                  meta={[item.employer, item.location]
                    .filter(hasText)
                    .join(", ")}
                  dates={formatCvPeriod(item)}
                  description={item.description}
                />
              ))}
            </Section>
          ) : null}
          {education.length > 0 ? (
            <Section title="Utbildning">
              {education.map((item) => (
                <Item
                  key={item.id}
                  title={item.title}
                  meta={item.school}
                  dates={formatCvPeriod(item)}
                  description={item.description}
                />
              ))}
            </Section>
          ) : null}
          {projects.length > 0 ? (
            <Section title="Projekt">
              {projects.map((item) => (
                <Item
                  key={item.id}
                  title={item.title}
                  meta={
                    hasText(item.url) ? <DocumentLink url={item.url} /> : null
                  }
                  description={item.description}
                />
              ))}
            </Section>
          ) : null}
          {hasText(content.other) ? (
            <Section title="Övrigt">
              <p className="doc-text">{content.other.trim()}</p>
            </Section>
          ) : null}
        </div>

        {hasSide ? (
          <div className="doc-side">
            {content.skills.length > 0 ? (
              <Section title="Kompetenser">
                <ul className="doc-list">
                  {content.skills.map((skill) => (
                    <li key={skill}>{skill}</li>
                  ))}
                </ul>
              </Section>
            ) : null}
            {languages.length > 0 ? (
              <Section title="Språk">
                <ul className="doc-list">
                  {languages.map(({ id, name, level }) => (
                    <li key={id}>
                      {name}
                      {hasText(level) ? (
                        <span className="doc-list-detail"> {level}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
          </div>
        ) : null}
      </div>
    </DocumentSheet>
  );
}

function hasText(text: string) {
  return text.trim() !== "";
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="doc-section">
      <h2 className="doc-section-title">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Item({
  title,
  meta,
  dates,
  description,
}: {
  title: string;
  meta: ReactNode;
  dates?: string;
  description: string;
}) {
  return (
    <div className="doc-item">
      <div className="doc-item-head">
        <div>
          <h3 className="doc-item-title">{title}</h3>
          {meta ? <p className="doc-item-meta">{meta}</p> : null}
        </div>
        {dates ? <p className="doc-item-dates">{dates}</p> : null}
      </div>
      {hasText(description) ? (
        <p className="doc-text">{description.trim()}</p>
      ) : null}
    </div>
  );
}

/** Klickbar även i PDF:en, men bara när det som står är en riktig webbadress. */
function DocumentLink({ url }: { url: string }) {
  const text = formatCvUrl(url.trim());
  return /^https?:\/\//i.test(url.trim()) ? (
    <a href={url.trim()} target="_blank" rel="noreferrer">
      {text}
    </a>
  ) : (
    text
  );
}
