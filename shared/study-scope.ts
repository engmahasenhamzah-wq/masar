export type EditionMetadata = {
  title: string;
  editionYear: string;
  editionEvidence: string;
  verificationNote?: string;
};

export type StudyOptions = {
  schoolYears: string[];
  editionYears: string[];
  editionNumbers: ("first" | "second")[];
};

export function academicYearFromSource(source: EditionMetadata) {
  const text = `${source.editionEvidence} ${source.verificationNote ?? ""} ${source.title}`;
  const match = text.match(/(20\d{2})\s*[-–—/]\s*(20\d{2})/);
  return match ? `${match[1]}-${match[2]}` : "";
}

export function fileEditionFromSource(source: EditionMetadata) {
  const fileLine = `${source.editionYear} ${source.editionEvidence}`.split(
    /كتيّب الوزارة|كتيب الوزارة|سجل الوزارة|سجل وزارة/,
    1
  )[0];
  const years: string[] = fileLine.match(/20\d{2}/g) ?? [];
  const primary = source.editionYear.match(/20\d{2}/)?.[0] ?? years[0] ?? "";
  if (
    primary === "2020" &&
    years.includes("2025") &&
    /إعادة طباعة|أعيدت?\s*طباع/.test(fileLine)
  )
    return "2020-2025";
  return primary;
}

export function editionNumberFromSource(
  source: EditionMetadata
): "first" | "second" | "" {
  const fileLine = `${source.editionYear} ${source.editionEvidence}`.split(
    /كتيّب الوزارة|كتيب الوزارة|سجل الوزارة|سجل وزارة/,
    1
  )[0];
  if (/الطبعة الثانية|طبعة ثانية|طبعة ثان/i.test(fileLine)) return "second";
  if (/الطبعة الأولى|طبعة أولى|طبعة اولى|الطبعة الاولى|تجريبية/i.test(fileLine))
    return "first";
  return "";
}

export function scopeOptions(sources: EditionMetadata[]): StudyOptions {
  const schoolYears = [
    ...new Set(sources.map(academicYearFromSource).filter(Boolean)),
  ].sort();
  const editionYears = [
    ...new Set(sources.map(fileEditionFromSource).filter(Boolean)),
  ].sort((a, b) => b.localeCompare(a));
  const editionNumbers = [
    ...new Set(
      sources
        .map(editionNumberFromSource)
        .filter((value): value is "first" | "second" => value !== "")
    ),
  ];
  return { schoolYears, editionYears, editionNumbers };
}

export function labelEdition(value: string) {
  return value === "2020-2025" ? "2020–2025 (نسخ أقدم؛ ليست طبعة 2026)" : value;
}
