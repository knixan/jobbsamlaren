const MONTHS = [
  "jan",
  "feb",
  "mars",
  "apr",
  "maj",
  "juni",
  "juli",
  "aug",
  "sep",
  "okt",
  "nov",
  "dec",
];

/** "2024-03" blir "mars 2024" och "2024" förblir "2024". */
export function formatCvDate(date: string) {
  const [year, month] = date.split("-");
  const name = month ? MONTHS[Number(month) - 1] : undefined;
  return name ? `${name} ${year}` : year;
}

export function formatCvPeriod({
  start,
  end,
  current,
}: {
  start: string;
  end: string;
  current: boolean;
}) {
  const to = current ? "pågående" : formatCvDate(end);
  if (!start) return current ? "Pågående" : to;
  return to && (current || start !== end)
    ? `${formatCvDate(start)} – ${to}`
    : formatCvDate(start);
}

/** Länken som den visas i dokumentet, utan protokoll, www och sista snedstreck. */
export function formatCvUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}
