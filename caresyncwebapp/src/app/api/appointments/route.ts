import { NextResponse } from "next/server";
import { addBooking, findBooking, findBookingByPhone, listApprovals } from "@/lib/store";
import { DOCTORS, makeBookingRef, VISIT_REASONS } from "@/lib/data";

export const runtime = "nodejs";

function bad(msg: string, fields?: Record<string, string>) {
  return NextResponse.json({ ok: false, error: msg, fields }, { status: 400 });
}

const EID_RE = /^784-\d{4}-\d{7}-\d$/;
const PHONE_RE = /^(?:\+971|0)?5[\d]\d{7}$/;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Invalid request body");
  }

  const name = String(body.name ?? "").trim();
  const phoneRaw = String(body.phone ?? "").replace(/[\s()-]/g, "");
  const eid = String(body.emiratesId ?? "").trim();
  const dob = String(body.dob ?? "").trim();
  const gender = String(body.gender ?? "");
  const email = String(body.email ?? "").trim();
  const doctorId = String(body.doctorId ?? "");
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");
  const reason = String(body.reason ?? "");

  const fields: Record<string, string> = {};
  if (name.length < 3) fields.name = "Please enter your full legal name.";
  if (!PHONE_RE.test(phoneRaw)) fields.phone = "Enter a valid UAE mobile (05x xxx xxxx).";
  if (!EID_RE.test(eid)) fields.emiratesId = "Emirates ID must look like 784-XXXX-XXXXXXX-X.";
  if (!dob) fields.dob = "Date of birth is required.";
  if (!gender) fields.gender = "Please select a gender.";
  const doctor = DOCTORS.find((d) => d.id === doctorId);
  if (!doctor) fields.doctorId = "Please choose a doctor.";
  if (!date) fields.date = "Please pick a date.";
  if (!time) fields.time = "Please pick a time slot.";
  if (!VISIT_REASONS.includes(reason)) fields.reason = "Please choose a reason for the visit.";

  if (Object.keys(fields).length > 0) {
    return bad("Some fields need attention.", fields);
  }

  const ref = makeBookingRef();
  await addBooking({
    ref,
    name,
    phone: phoneRaw,
    emiratesId: eid,
    dob,
    gender,
    email: email || undefined,
    doctorId: doctor!.id,
    doctorName: doctor!.name,
    date,
    time,
    reason,
    insurance: body.insurance
      ? {
          providerId: String((body.insurance as Record<string, unknown>).providerId ?? ""),
          providerName: String((body.insurance as Record<string, unknown>).providerName ?? ""),
          policyNo: String((body.insurance as Record<string, unknown>).policyNo ?? ""),
        }
      : null,
    createdAt: new Date().toISOString(),
    status: "booked",
  });

  const waitMin = 8 + doctor!.queueNow * 4;

  return NextResponse.json({
    ok: true,
    booking: {
      ref,
      doctorName: doctor!.name,
      doctorPhoto: doctor!.photo,
      room: doctor!.room,
      date,
      time,
      reason,
      estWait: waitMin,
    },
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ref = searchParams.get("ref");
  if (ref) {
    const b = await findBooking(ref);
    if (!b) return NextResponse.json({ ok: false, error: "Booking not found" }, { status: 404 });
    return NextResponse.json({ ok: true, booking: b });
  }
  const phone = searchParams.get("phone");
  if (phone) {
    const b = await findBookingByPhone(phone.replace(/[\s()-]/g, ""));
    if (!b) return NextResponse.json({ ok: false, error: "Booking not found" }, { status: 404 });
    return NextResponse.json({ ok: true, booking: b });
  }
  return NextResponse.json({ ok: true, approvals: await listApprovals() });
}
