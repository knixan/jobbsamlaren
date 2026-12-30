import { formatCvUrl } from "@/lib/cv-format";
import type { CvContent } from "@/lib/validation/cv-document";

type DocumentHeaderProps = {
  sender: Pick<
    CvContent,
    "name" | "headline" | "email" | "phone" | "location" | "links"
  >;
  /** Adressen till profilbilden. Visas bara i CV:t. */
  photoUrl?: string | null;
};

/** Namn och kontaktuppgifter, likadant i CV:t och i det personliga brevet. */
export function DocumentHeader({
  sender,
  photoUrl = null,
}: DocumentHeaderProps) {
  const contact = [sender.email, sender.phone, sender.location].filter(hasText);
  const links = sender.links.filter(({ url }) => hasText(url));

  return (
    <header className="doc-header">
      {photoUrl ? (
        // Privat bild i rätt storlek, så bildoptimeringen behövs inte.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="doc-photo" src={photoUrl} alt="Profilbild" />
      ) : null}
      <div className="doc-header-text">
        <h1 className="doc-name">{sender.name}</h1>
        {hasText(sender.headline) ? (
          <p className="doc-headline">{sender.headline}</p>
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
  );
}

export function hasText(text: string) {
  return text.trim() !== "";
}

/** Klickbar även i PDF:en, men bara när det som står är en riktig webbadress. */
export function DocumentLink({ url }: { url: string }) {
  const text = formatCvUrl(url.trim());
  return /^https?:\/\//i.test(url.trim()) ? (
    <a href={url.trim()} target="_blank" rel="noreferrer">
      {text}
    </a>
  ) : (
    text
  );
}
