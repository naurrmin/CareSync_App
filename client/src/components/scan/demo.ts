/* Demo patient for the scanner — mirrors the pharmacy demo record.
 * The MRZ is computed at runtime with correct ICAO check digits. */

import { mrzCheckDigit, luhnCheckDigit, type MrzData } from "./engine";

const DEMO_EID_BASE = "78419928765432"; // 784 + birth year 1992 + sequence
const DEMO_EID = DEMO_EID_BASE + luhnCheckDigit(DEMO_EID_BASE); // 784-1992-8765432-3

function buildDemoMrz(id: string): MrzData {
  const l1 = ("I<ARE" + id).padEnd(30, "<");
  const dob = "920814";
  const dobCheck = mrzCheckDigit(dob);
  const exp = "270813";
  const expCheck = mrzCheckDigit(exp);
  const mid = dob + dobCheck + "F" + exp + expCheck + "ARE";
  const part2 = (mid + "<".repeat(11)).slice(0, 29);
  const composite = mrzCheckDigit(l1.slice(5) + part2.slice(0, 7) + part2.slice(8, 15) + part2.slice(18, 29));
  const l2 = part2 + composite;
  const l3 = "ALMARZOOQI<<NOURA<<AHMED<<<<<".slice(0, 30).padEnd(30, "<");
  return {
    lines: [l1, l2, l3],
    idDigits: id,
    docNumber: l1.slice(5, 14),
    surname: "ALMARZOOQI",
    givenNames: "NOURA AHMED",
    dob: "1992-08-14",
    sex: "F",
    expiry: "2027-08-13",
    nationality: "ARE",
    dobCheckOk: true,
    expiryCheckOk: true,
    compositeOk: true,
    score: 1,
  };
}

export const SCAN_DEMO = {
  name: "Noura Al Marzooqi",
  eidDigits: DEMO_EID,
  dob: "1992-08-14",
  sex: "F" as const,
  nationality: "ARE",
  expiry: "2027-08-13",
  mrz: buildDemoMrz(DEMO_EID),
};
