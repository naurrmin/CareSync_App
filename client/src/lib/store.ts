import fs from "fs/promises";
import path from "path";

const DATA_DIR = process.env.DATA_DIR
  ? path.join(process.env.DATA_DIR, "care-sync")
  : path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "state.json");

export type Booking = {
  ref: string;
  name: string;
  phone: string;
  emiratesId: string;
  dob: string;
  gender: string;
  email?: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  reason: string;
  insurance?: { providerId: string; providerName: string; policyNo: string } | null;
  createdAt: string;
  status: "booked" | "checked-in" | "completed";
  queueNo?: number;
};

export type ApprovalRequest = {
  id: string;
  providerId: string;
  providerName: string;
  policyNo: string;
  memberName: string;
  emiratesId: string;
  treatment: string;
  requestedAt: string;
  stage: number; // 0..3 index into STAGES
};

export type PharmacyRx = {
  id: string;
  memberName: string;
  phone: string;
  medication: string;
  dose: string;
  requestedAt: string;
};

export const APPROVAL_STAGES = [
  "Request submitted",
  "Eligibility validated",
  "Clinical review",
  "Pre-approval granted",
];

type State = {
  bookings: Booking[];
  approvals: ApprovalRequest[];
  pharmacy: PharmacyRx[];
  seq: number;
};

async function read(): Promise<State> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const s = JSON.parse(raw);
    // tolerate older state files written before the pharmacy feature
    return {
      bookings: s.bookings ?? [],
      approvals: s.approvals ?? [],
      pharmacy: s.pharmacy ?? [],
      seq: s.seq ?? 100,
    };
  } catch {
    return { bookings: [], approvals: [], pharmacy: [], seq: 100 };
  }
}

async function write(s: State) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(s, null, 2));
}

export async function addBooking(b: Booking): Promise<void> {
  const s = await read();
  s.bookings.unshift(b);
  await write(s);
}

export async function findBooking(ref: string): Promise<Booking | undefined> {
  const s = await read();
  const norm = ref.trim().toUpperCase();
  return s.bookings.find(
    (b) => b.ref.toUpperCase() === norm || (b.phone === ref && false)
  );
}

export async function findBookingByPhone(phone: string): Promise<Booking | undefined> {
  const s = await read();
  return s.bookings.find((b) => b.phone === phone && b.status !== "completed");
}

/** Find an open booking by the 15-digit Emirates ID number (scanned). */
export async function findBookingByEid(eid: string): Promise<Booking | undefined> {
  const s = await read();
  const norm = eid.replace(/-/g, "").trim();
  return s.bookings.find(
    (b) => b.emiratesId.replace(/-/g, "") === norm && b.status !== "completed"
  );
}

export async function markCheckedIn(ref: string, queueNo: number): Promise<Booking | undefined> {
  const s = await read();
  const b = s.bookings.find((x) => x.ref.toUpperCase() === ref.trim().toUpperCase());
  if (b) {
    b.status = "checked-in";
    b.queueNo = queueNo;
    await write(s);
  }
  return b;
}

/** All bookings belonging to one account (matched by phone or email). */
export async function listBookingsForUser(
  phone: string,
  email?: string
): Promise<Booking[]> {
  const s = await read();
  const norm = phone.replace(/\D/g, "");
  return s.bookings.filter((b) => {
    const p = b.phone.replace(/\D/g, "");
    return (
      (!!p && p === norm) ||
      (!!email && !!b.email && b.email.trim().toLowerCase() === email.trim().toLowerCase())
    );
  });
}

export async function addApproval(a: ApprovalRequest): Promise<void> {
  const s = await read();
  s.approvals.unshift(a);
  await write(s);
}

export async function listApprovals(): Promise<ApprovalRequest[]> {
  const s = await read();
  return s.approvals;
}

export async function addRx(rx: PharmacyRx): Promise<void> {
  const s = await read();
  s.pharmacy.unshift(rx);
  await write(s);
}

export async function listRxsByPhone(phone: string): Promise<PharmacyRx[]> {
  const s = await read();
  const norm = phone.replace(/\D/g, "");
  return s.pharmacy.filter((r) => r.phone.replace(/\D/g, "") === norm);
}
