import * as XLSX from "xlsx";

export interface ParsedRosterStudent {
  fullName: string;
  gender: "Female" | "Male";
  email: string;
}

const COMPOUND_SURNAME_PREFIXES = new Set([
  "de",
  "del",
  "dela",
  "delos",
  "los",
  "las",
  "la",
  "san",
  "santa",
  "santo",
  "sta",
  "sto",
  "mc",
  "mac",
  "van",
  "von",
]);

/**
 * Repairs common UTF-8/Windows-1252 mojibake for Spanish/Filipino characters (especially ñ/Ñ)
 * and normalizes to composed Unicode (NFC).
 */
export function normalizeUnicodeText(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/Ã±/g, "ñ")
    .replace(/Ã‘/g, "Ñ")
    .replace(/Ã¡/g, "á")
    .replace(/Ã©/g, "é")
    .replace(/Ã­/g, "í")
    .replace(/Ã³/g, "ó")
    .replace(/Ãº/g, "ú")
    .replace(/Ã/g, "Á")
    .replace(/Ã‰/g, "É")
    .replace(/Ã/g, "Í")
    .replace(/Ã“/g, "Ó")
    .replace(/Ãš/g, "Ú")
    .normalize("NFC")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Strips diacritics (e.g. ñ -> n, Ñ -> N, é -> e) for ASCII-safe emails and accent-insensitive search.
 */
export function stripDiacritics(raw: string): string {
  return normalizeUnicodeText(raw)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Locale-aware alphabetical comparator that handles Filipino/Spanish names including "ñ"/"Ñ" cleanly.
 */
export function compareNamesAlphabetical(a: string, b: string): number {
  const cleanA = normalizeUnicodeText(a || "");
  const cleanB = normalizeUnicodeText(b || "");
  return cleanA.localeCompare(cleanB, "en", {
    sensitivity: "base",
    numeric: true,
  });
}

function toTitleCase(str: string): string {
  return normalizeUnicodeText(str)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split("-")
        .map((part) => {
          if (!part) return "";
          const chars = Array.from(part);
          return chars[0].toLocaleUpperCase("es-ES") + chars.slice(1).join("");
        })
        .join("-")
    )
    .join(" ");
}

/**
 * Normalizes name formatting while preserving "ñ"/"Ñ" and 2nd names:
 * - "PEÑA, JUAN CARLOS M."   -> "Juan Carlos Peña"
 * - "DELA CRUZ, NIÑA MARIE"  -> "Niña Marie Dela Cruz"
 * - "Juan Carlos Peña"       -> "Juan Carlos Peña"
 */
export function normalizeStudentName(raw: string): string {
  if (!raw) return "";
  const trimmed = normalizeUnicodeText(raw);
  if (!trimmed) return "";

  // If formatted as "LASTNAME, FIRSTNAME [SECONDNAME] [MIDDLE INITIAL]"
  if (trimmed.includes(",")) {
    const parts = trimmed.split(",").map((p) => p.trim()).filter(Boolean);
    const lastName = parts[0] || "";
    let givenNames = parts.slice(1).join(" ").trim();

    // Strip trailing single-letter middle initial (e.g. "M." or "Ñ.") while keeping full 2nd names intact
    givenNames = givenNames.replace(/\s+\p{L}\.?$/u, "").trim();

    const formatted = `${givenNames} ${lastName}`.trim();
    return toTitleCase(formatted);
  }

  return toTitleCase(trimmed);
}

/**
 * Normalizes gender input from various formats (M, F, Male, Female, Lalaki, Babae).
 */
export function normalizeGender(raw: string): "Female" | "Male" {
  if (!raw) return "Female";
  const clean = normalizeUnicodeText(raw).toLowerCase();
  if (
    clean === "m" ||
    clean === "male" ||
    clean === "lalaki" ||
    clean === "boy" ||
    clean === "1"
  ) {
    return "Male";
  }
  return "Female";
}

/**
 * Generates a clean, valid student login email ending in @gmail.com.
 * - Transliterates "ñ"/"Ñ" -> "n" (and other accents) so email auth always succeeds
 * - Supports 2nd names AND compound Filipino surnames cleanly:
 *   "Juan Dela Cruz"         -> "juan.delacruz@gmail.com"
 *   "Juan Carlos Dela Cruz"  -> "juan.carlos.delacruz@gmail.com"
 *   "Niña Marie Peña"        -> "nina.marie.pena@gmail.com"
 *   "Niño Muñoz"             -> "nino.munoz@gmail.com"
 */
export function generateStudentEmail(fullName: string): string {
  const asciiName = stripDiacritics(fullName).toLowerCase();
  const rawParts = asciiName
    .split(/\s+/)
    .map((p) => p.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);

  if (rawParts.length === 0) return "";
  if (rawParts.length === 1) return `${rawParts[0]}@gmail.com`;

  // Exclude standalone single-letter middle initials (when there are 3+ tokens)
  const parts =
    rawParts.length >= 3
      ? rawParts.filter((token, idx) => idx === 0 || idx === rawParts.length - 1 || token.length > 1)
      : rawParts;

  if (parts.length <= 2) {
    return `${parts.join(".")}@gmail.com`;
  }

  // Detect compound surname prefixes before the last token (e.g. "dela cruz", "de los reyes", "san jose")
  let surnameStart = parts.length - 1;
  while (surnameStart > 1 && COMPOUND_SURNAME_PREFIXES.has(parts[surnameStart - 1])) {
    surnameStart--;
  }

  const givenTokens = parts.slice(0, surnameStart);
  const surnameToken = parts.slice(surnameStart).join("");

  return `${[...givenTokens, surnameToken].join(".")}@gmail.com`;
}

function cleanHeaderKey(key: string): string {
  return stripDiacritics(String(key || ""))
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isFullNameHeader(h: string): boolean {
  return (
    h === "student full name" ||
    h === "full name" ||
    h === "fullname" ||
    h === "student name" ||
    h === "learner name" ||
    h === "learners name" ||
    h === "name of learner" ||
    h === "pupil name" ||
    h === "name" ||
    h === "pangalan"
  );
}

function isFirstNameHeader(h: string): boolean {
  return (
    h === "first name" ||
    h === "firstname" ||
    h === "first" ||
    h === "1st name" ||
    h === "given name" ||
    h === "fname"
  );
}

function isSecondNameHeader(h: string): boolean {
  return (
    h === "second name" ||
    h === "secondname" ||
    h === "second" ||
    h === "2nd name" ||
    h === "2ndname" ||
    h === "other name" ||
    h === "second given name"
  );
}

function isMiddleNameHeader(h: string): boolean {
  return (
    h === "middle name" ||
    h === "middlename" ||
    h === "middle" ||
    h === "middle initial" ||
    h === "m i" ||
    h === "mi" ||
    h === "mname"
  );
}

function isLastNameHeader(h: string): boolean {
  return (
    h === "last name" ||
    h === "lastname" ||
    h === "last" ||
    h === "surname" ||
    h === "family name" ||
    h === "lname" ||
    h === "apelyido"
  );
}

function isSuffixHeader(h: string): boolean {
  return h === "suffix" || h === "ext" || h === "extension" || h === "name extension";
}

function isGenderHeader(h: string): boolean {
  return (
    h === "gender" ||
    h === "sex" ||
    h === "sex m f" ||
    h === "kasarian" ||
    h === "m f"
  );
}

function isRecognizedHeader(h: string): boolean {
  return (
    isFullNameHeader(h) ||
    isFirstNameHeader(h) ||
    isSecondNameHeader(h) ||
    isMiddleNameHeader(h) ||
    isLastNameHeader(h) ||
    isGenderHeader(h)
  );
}

/**
 * Decodes CSV bytes safely: tries strict UTF-8 first, then falls back to Windows-1252
 * (standard Excel CSV encoding on Windows, where ñ = 0xF1 and Ñ = 0xD1).
 */
function decodeCsvBuffer(arrayBuffer: ArrayBuffer): string {
  const bytes = new Uint8Array(arrayBuffer);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/**
 * Parses an Excel (.xlsx, .xls) or CSV (.csv) file into student roster rows.
 * - Preserves "ñ"/"Ñ" across UTF-8 and Windows-1252 Excel exports
 * - Supports both combined Full Name columns AND separate First Name / 2nd Name / Middle Name / Last Name columns
 * - Auto-detects header rows even if title/school banner rows appear at the top of the sheet
 * - STRICT SECURITY: Never looks for, parses, or records LRNs or passwords.
 */
export async function parseStudentRosterFile(
  file: File,
  _targetSection: string
): Promise<ParsedRosterStudent[]> {
  const arrayBuffer = await file.arrayBuffer();
  const isCsv = file.name.toLowerCase().endsWith(".csv");

  const workbook = isCsv
    ? XLSX.read(decodeCsvBuffer(arrayBuffer), { type: "string" })
    : XLSX.read(arrayBuffer, { type: "array", codepage: 1252 });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("The uploaded spreadsheet contains no sheets.");
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  if (!matrix || matrix.length === 0) {
    throw new Error("No data found in the uploaded spreadsheet.");
  }

  // Scan top 15 rows to locate the actual header row (supports sheets with school/section titles above table)
  let headerRowIdx = 0;
  let bestScore = -1;
  const maxScan = Math.min(matrix.length, 15);
  for (let r = 0; r < maxScan; r++) {
    const row = Array.isArray(matrix[r]) ? matrix[r] : [];
    const score = row.reduce<number>(
      (acc, cell) => acc + (isRecognizedHeader(cleanHeaderKey(String(cell ?? ""))) ? 1 : 0),
      0
    );
    if (score > bestScore && score > 0) {
      bestScore = score;
      headerRowIdx = r;
    }
  }

  const headerCells = (Array.isArray(matrix[headerRowIdx]) ? matrix[headerRowIdx] : []).map((c) =>
    cleanHeaderKey(String(c ?? ""))
  );

  const colIdx = {
    fullName: headerCells.findIndex(isFullNameHeader),
    firstName: headerCells.findIndex(isFirstNameHeader),
    secondName: headerCells.findIndex(isSecondNameHeader),
    middleName: headerCells.findIndex(isMiddleNameHeader),
    lastName: headerCells.findIndex(isLastNameHeader),
    suffix: headerCells.findIndex(isSuffixHeader),
    gender: headerCells.findIndex(isGenderHeader),
  };

  const results: ParsedRosterStudent[] = [];

  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = Array.isArray(matrix[r]) ? matrix[r] : [];
    const cellText = (idx: number) =>
      idx >= 0 && idx < row.length ? normalizeUnicodeText(String(row[idx] ?? "")) : "";

    let rawCombinedName = "";

    const hasSeparateParts =
      colIdx.firstName >= 0 || colIdx.secondName >= 0 || colIdx.lastName >= 0;

    if (hasSeparateParts) {
      const first = cellText(colIdx.firstName);
      const second = cellText(colIdx.secondName);
      const middle = cellText(colIdx.middleName);
      const last = cellText(colIdx.lastName);
      const suffix = cellText(colIdx.suffix);

      // Keep full 2nd name; omit bare single-letter middle initial if both first + last exist
      const middlePart =
        middle && middle.replace(/\./g, "").length > 1 ? middle : "";

      const assembled = [first, second, middlePart, last, suffix]
        .filter(Boolean)
        .join(" ")
        .trim();

      if (assembled) {
        rawCombinedName = assembled;
      } else if (colIdx.fullName >= 0) {
        rawCombinedName = cellText(colIdx.fullName);
      }
    } else if (colIdx.fullName >= 0) {
      rawCombinedName = cellText(colIdx.fullName);
    }

    // If a sheet has BOTH a "Name" column (containing first name) and a "2nd Name" column (without "First Name")
    if (
      colIdx.fullName >= 0 &&
      colIdx.firstName < 0 &&
      colIdx.secondName >= 0
    ) {
      const baseName = cellText(colIdx.fullName);
      const second = cellText(colIdx.secondName);
      const last = cellText(colIdx.lastName);
      const pieces = [baseName];
      if (second && !baseName.toLowerCase().includes(second.toLowerCase())) {
        pieces.push(second);
      }
      if (last && !baseName.toLowerCase().includes(last.toLowerCase())) {
        pieces.push(last);
      }
      rawCombinedName = pieces.filter(Boolean).join(" ").trim();
    }

    const cleanFullName = normalizeStudentName(rawCombinedName);
    if (!cleanFullName) continue;

    const rawGender = cellText(colIdx.gender);
    const gender = normalizeGender(rawGender);
    const email = generateStudentEmail(cleanFullName);

    results.push({
      fullName: cleanFullName,
      gender,
      email,
    });
  }

  return results;
}

/**
 * Generates and downloads a clean sample template (.xlsx) for teachers,
 * demonstrating support for 2nd names and "ñ" characters.
 */
export function downloadSampleRosterExcel() {
  const sampleData = [
    {
      "First Name": "Juan",
      "2nd Name": "Carlos",
      "Last Name": "Dela Cruz",
      "Gender": "Male",
    },
    {
      "First Name": "Niña",
      "2nd Name": "Marie",
      "Last Name": "Peña",
      "Gender": "Female",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);

  worksheet["!cols"] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Class Roster");

  XLSX.writeFile(workbook, "ReadSmart_Student_Roster_Template.xlsx");
}
