/* ------------------------------------------------------------------ */
/* Emirates ID scan engine — pure functions, no browser APIs.          */
/*                                                                     */
/* - EID number: 15 digits (784-YYYY-NNNNNNN-C), Luhn check digit      */
/* - Card MRZ: ICAO 9303 TD1, 3 lines x 30 chars, 7-3-1 check digits  */
/*   (verified against the official ICAO Utopia specimen).            */
/* - Real-camera tolerant: OCR confusion repair, structural line       */
/*   discovery, per-line ID search, Luhn / front cross validation.     */
/* ------------------------------------------------------------------ */

export type EidNumber = {
  digits: string; // 784YYYYNNNNNNNC
  display: string; // 784-YYYY-NNNNNNN-C
  luhnOk: boolean;
};

export type MrzField = { label: string; value: string; ok: boolean | null };

export type MrzData = {
  lines: string[]; // the 3 normalized 30-char lines
  idDigits: string | null; // 15-digit EID found inside the MRZ
  docNumber: string;
  surname: string;
  givenNames: string;
  dob: string | null; // ISO yyyy-mm-dd
  sex: "M" | "F" | "X" | null;
  expiry: string | null; // ISO yyyy-mm-dd
  nationality: string;
  dobCheckOk: boolean | null;
  expiryCheckOk: boolean | null;
  compositeOk: boolean | null;
  score: number; // 0..1 confidence over parsed fields
};

/* ---------------- Luhn (EID check digit) ---------------- */

export function luhnCheckDigit(num: string): number {
  let total = 0;
  for (let i = 0; i < num.length; i++) {
    const posFromRight = num.length - 1 - i; // 0 = rightmost payload digit
    let d = parseInt(num[i], 10);
    if (posFromRight % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    total += d;
  }
  return (10 - (total % 10)) % 10;
}

export function luhnValid(digits: string): boolean {
  if (!/^\d{15}$/.test(digits)) return false;
  return luhnCheckDigit(digits.slice(0, 14)) === parseInt(digits[14], 10);
}

export function formatEidDisplay(digits: string): string {
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 14)}-${digits.slice(14)}`;
}

/** Pull a 784-prefixed 15-digit number out of raw OCR text. */
export function extractEidNumber(raw: string): string | null {
  // common OCR confusions: O->0, I/l/|->1
  const fixed = raw
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/[Ss](?=\d)/g, "5");
  const squeezed = fixed.replace(/[\s\u00A0]/g, "");
  const candidates: string[] = [];

  // pass 1: printed with separators, as on the card front (784-1990-1234567-6)
  const m1 = squeezed.match(/784[-–]?\d{4}[-–]?\d{7}[-–]?\d/);
  if (m1) candidates.push(m1[0].replace(/\D/g, ""));

  // pass 2: any long digit run containing a 784-prefixed 15-digit window
  const runs = fixed.match(/\d[\d\s\-–]{13,24}/g) ?? [];
  for (const r of runs) {
    const digitsOnly = r.replace(/\D/g, "");
    for (let i = 0; i + 15 <= digitsOnly.length; i++) {
      if (digitsOnly.startsWith("784", i)) candidates.push(digitsOnly.slice(i, i + 15));
    }
  }

  const valid = candidates.filter((c) => luhnValid(c));
  if (valid.length) return valid[0];
  return candidates[0] ?? null;
}

/* ---------------- MRZ check digits (7-3-1) ---------------- */

const CHAR_V: Record<string, number> = {};
for (let i = 0; i <= 9; i++) CHAR_V[String(i)] = i;
for (let i = 0; i < 26; i++) CHAR_V[String.fromCharCode(65 + i)] = 10 + i;
CHAR_V["<"] = 0;

function mrzValue(ch: string): number {
  return CHAR_V[ch] ?? 0;
}

export function mrzCheckDigit(field: string): number {
  const w = [7, 3, 1];
  let total = 0;
  for (let i = 0; i < field.length; i++) total += mrzValue(field[i]) * w[i % 3];
  return total % 10;
}

/* ---------------- OCR confusion repair ---------------- */

/** High-confidence glyph confusions inside digit-only MRZ fields. */
const DIGIT_FIX: Record<string, string> = {
  O: "0", Q: "0", D: "0",
  I: "1", L: "1", l: "1", "|": "1", "!": "1",
  S: "5", B: "8", Z: "2", G: "6",
};

function fixDigits(field: string): string {
  return Array.from(field)
    .map((ch) => (/^[0-9]$/.test(ch) ? ch : DIGIT_FIX[ch] ?? ch))
    .join("");
}

/** Map a line's chars to digits where a digit is plausible (null = not mappable). */
function mapToDigits(line: string): (string | null)[] {
  return Array.from(line).map((ch) => (/^[0-9]$/.test(ch) ? ch : DIGIT_FIX[ch] ?? null));
}

/* ---------------- MRZ line discovery + parsing ---------------- */

function cleanMrzLine(l: string): string {
  return l
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9<]/g, "");
}

/** Structural score of a cleaned line as an MRZ line (higher = more MRZ-like). */
function lineScore(l: string): number {
  if (!l) return -10;
  let s = 0;
  const len = l.length;
  if (len >= 28 && len <= 31) s += 3;
  else if (len >= 24) s += 1;
  else if (len < 15) return -10;
  const fillers = (l.match(/</g) ?? []).length;
  if (fillers >= 2) s += 3;
  else if (fillers >= 1) s += 1;
  // line-1 shape: doc code + state + digits
  if (/^[IATKEL1C][<D][A-Z]{3}/.test(l)) s += 3;
  // line-2 shape: YYMMDDC sex YYMMDDC
  if (/^\d{6}[\d<][MFX<]/.test(l)) s += 3;
  if (/^\d{6}[0-9]/.test(l)) s += 1;
  // line-3 shape: NAME<<NAME (double filler, mostly letters)
  if (/^[A-Z]{2,}<<[A-Z]{2,}/.test(l)) s += 3;
  if (l.includes("784")) s += 2;
  if (/[^A-Z0-9<]/.test(l)) s -= 0; // already stripped
  // penalize random alnum noise rows: no fillers AND no structure
  if (fillers === 0 && !/^\d{6}[\d<][MFX<]/.test(l) && !/^[IATKEL1C][<D][A-Z]{3}/.test(l)) s -= 3;
  return s;
}

/** Normalize OCR text into the best MRZ candidate lines (2-3).
 *  Discovers lines by structural scoring over a sliding window, so
 *  partially-misread fillers or a missed first line still parse. */
export function findMrzLines(raw: string): string[] | null {
  const rawLines = raw.split(/[\r\n]+/).map(cleanMrzLine).filter(Boolean);
  if (!rawLines.length) return null;

  // windows of 2-3 adjacent lines; MRZ lines are adjacent in OCR output
  let best: { score: number; lines: string[] } | null = null;
  for (let w = 3; w >= 2; w--) {
    for (let i = 0; i + w <= rawLines.length; i++) {
      const win = rawLines.slice(i, i + w);
      const score = win.reduce((acc, l) => acc + lineScore(l), 0) + (w === 3 ? 1 : 0);
      if (!best || score > best.score) best = { score, lines: win };
    }
  }
  if (!best || best.score < 5) return null;
  const lines = best.lines.slice(-3).map((l) => (l.length > 30 ? l.slice(0, 30) : l.padEnd(30, "<")));
  return lines;
}

function mrzDate(s: string): { iso: string | null; ok: boolean | null } {
  if (!/^\d{6}$/.test(s)) return { iso: null, ok: null };
  const yy = parseInt(s.slice(0, 2), 10);
  const mm = parseInt(s.slice(2, 4), 10);
  const dd = parseInt(s.slice(4, 6), 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return { iso: null, ok: false };
  const year = yy >= 70 ? 1900 + yy : 2000 + yy;
  return { iso: `${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`, ok: true };
}

/** Find the 15-digit EID number — per line only (never across line
 *  boundaries), with OCR digit-confusion repair. Returns the first
 *  Luhn-valid hit; if `ref` is given, a fuzzy single-substitution match
 *  against it wins (front/back cross validation). */
export function findIdInMrz(lines: string[], ref?: string | null): string | null {
  const candidates: string[] = [];
  for (const line of lines) {
    const mapped = mapToDigits(line);
    for (let i = 0; i + 15 <= mapped.length; i++) {
      const win = mapped.slice(i, i + 15);
      if (win.some((c) => c === null)) continue;
      const digits = win.join("");
      if (!digits.startsWith("784")) continue;
      if (luhnValid(digits)) return digits;
      candidates.push(digits);
    }
  }
  // fallback: fuzzy-match a candidate against the front reading
  // (one misread digit is repaired by the authoritative front number)
  if (ref && /^\d{15}$/.test(ref)) {
    for (const cand of candidates) {
      if (cand === ref) return cand;
      if (cand.length === ref.length) {
        let diff = 0;
        for (let i = 0; i < cand.length; i++) if (cand[i] !== ref[i]) diff++;
        if (diff === 1) return ref;
      }
    }
  }
  return null;
}

function parseName(line: string): { surname: string; given: string } {
  const l = line.replace(/<+$/, "");
  const parts = l.split("<<");
  const surname = (parts[0] ?? "").replace(/</g, " ").trim();
  const given = (parts[1] ?? "").replace(/</g, " ").trim();
  return { surname, given };
}

export function parseMrz(lines: string[]): MrzData | null {
  if (lines.length < 2 || lines.length > 3) return null;
  let l1 = lines[0];
  let l2 = lines[1];
  let l3 = lines[2] ?? "<".repeat(30);

  // L1 start repair: "T<ARE", "1<ARE", "K<ARE"… are OCR reads of "I<ARE"
  if (l1.length >= 2 && /[<D]/.test(l1[1] ?? "") && !/^[IAC]/.test(l1[0] ?? "")) {
    l1 = "I" + l1.slice(1);
  }

  // L2-shift: the doc-code line was missed and lines are [L2, L3]
  if (/^\d{6}[\d<][MFX<]/.test(l1.slice(0, 8)) && /^[A-Z]{2,}/.test(l2.slice(0, 4))) {
    l3 = l2;
    l2 = l1;
    l1 = "I<" + "<".repeat(28); // unknown doc line
  }

  if (l1.length !== 30 || l2.length !== 30) return null;
  // after a shift, l1 must still look like a header (may be all fillers)
  if (!/^[IAC<]/.test(l1[0] ?? "")) return null;

  const docNumber = l1.slice(5, 14);
  const docCheck = parseInt(l1[14] ?? "", 10);
  const idDigits = findIdInMrz(lines);

  const dobRaw = fixDigits(l2.slice(0, 6));
  const dobCheck = parseInt(fixDigits(l2[6] ?? ""), 10);
  const sexCh = l2[7] ?? "<";
  const expRaw = fixDigits(l2.slice(8, 14));
  const expCheck = parseInt(fixDigits(l2[14] ?? ""), 10);
  const nationality = l2.slice(15, 18).replace(/</g, "");
  const composite = parseInt(l2[29] ?? "", 10);

  const dob = mrzDate(dobRaw);
  const expiry = mrzDate(expRaw);

  const dobCheckOk = /^\d$/.test(l2[6] ?? "") ? mrzCheckDigit(dobRaw) === dobCheck : null;
  const expiryCheckOk = /^\d$/.test(l2[14] ?? "") ? mrzCheckDigit(expRaw) === expCheck : null;
  // Composite: line1 positions 6-30, line2 positions 1-7, 9-15, 19-29 (ICAO 9303 p5)
  const compField = l1.slice(5) + l2.slice(0, 7) + l2.slice(8, 15) + l2.slice(18, 29);
  const compositeOk = /^\d$/.test(l2[29] ?? "") ? mrzCheckDigit(compField) === composite : null;
  const docCheckOk = /^\d$/.test(l1[14] ?? "") ? mrzCheckDigit(docNumber) === docCheck : null;

  const { surname, given } = parseName(l3);

  let score = 0;
  const total = 6;
  if (idDigits) score++;
  if (dob.iso) score++;
  if (expiry.iso) score++;
  if (surname) score++;
  if (given) score++;
  if (nationality.length === 3) score++;

  const sex: "M" | "F" | "X" | null =
    sexCh === "M" ? "M" : sexCh === "F" ? "F" : sexCh === "<" ? null : "X";

  return {
    lines,
    idDigits,
    docNumber,
    surname,
    givenNames: given,
    dob: dob.iso,
    sex,
    expiry: expiry.iso,
    nationality,
    dobCheckOk,
    expiryCheckOk,
    compositeOk,
    score: score / total,
  };
}

/* ---------------- reading consensus ---------------- */

/** Counts consecutive agreeing readings; accepts once `need` agree. */
export class Consensus {
  private last = "";
  private count = 0;
  constructor(private need: number = 2) {}
  push(value: string): boolean {
    if (!value) {
      this.reset();
      return false;
    }
    if (value === this.last) this.count++;
    else {
      this.last = value;
      this.count = 1;
    }
    return this.count >= this.need;
  }
  reset() {
    this.last = "";
    this.count = 0;
  }
}

export const MRZ_WHITELIST = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<";
