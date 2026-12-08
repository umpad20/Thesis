export const ARCHIVED_SECTION_PREFIX = "__ARCHIVED__::";

export function isArchivedSection(section?: string | null): boolean {
  return typeof section === "string" && section.startsWith(ARCHIVED_SECTION_PREFIX);
}

export function encodeArchivedSection(originalSection?: string | null): string {
  const clean = extractOriginalSection(originalSection) || "Grade 3-A";
  return `${ARCHIVED_SECTION_PREFIX}${clean}`;
}

export function extractOriginalSection(section?: string | null): string {
  if (!section) return "Grade 3-A";
  if (section.startsWith(ARCHIVED_SECTION_PREFIX)) {
    return section.slice(ARCHIVED_SECTION_PREFIX.length).trim() || "Grade 3-A";
  }
  return section.trim();
}
