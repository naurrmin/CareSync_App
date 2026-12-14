import { NextResponse } from "next/server";
import { findBooking, findBookingByPhone, addRx, listRxsByPhone } from "@/lib/store";
import {
  DEMO_INSURER,
  PHARMACY,
  PHARMACY_DEMO_PATIENT,
  NEW_RX_MEDS,
  regularMedsFor,
} from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Patient = {
  name: string;
  phone: string;
  ref: string;
  member: string;
};

/** Resolve a lookup string (booking reference, phone, or "demo") to a patient. */
async function resolvePatient(lookup: string): Promise<Patient | null> {
  const raw = lookup.trim();
  if (!raw) return null;

  // 1) booking reference (CS-26-…)
  if (/^cs-/i.test(raw)) {
    const b = await findBooking(raw);
    if (b) {
      return { name: b.name, phone: b.phone, ref: b.ref, member: "CSH-" + b.ref.slice(-4) };
    }
    return null;
  }

  // 2) built-in demo patient
  if (raw.toLowerCase() === "demo") {
    return {
      name: PHARMACY_DEMO_PATIENT.name,
      phone: PHARMACY_DEMO_PATIENT.phone.replace(/\s/g, ""),
      ref: "DEMO",
      member: PHARMACY_DEMO_PATIENT.member,
    };
  }

  // 3) phone number used at booking
  const phone = raw.replace(/[\s()-]/g, "");
  const b = await findBookingByPhone(phone);
  if (b) {
    return { name: b.name, phone: b.phone, ref: b.ref, member: "CSH-" + b.ref.slice(-4) };
  }
  return null;
}

/**
 * GET /api/pharmacy?lookup=<ref|phone|demo>
 * The patient's pharmacy profile: regular medications (pre-approved and
 * prepared in advance) + any new prescriptions already sent.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lookup = searchParams.get("lookup") ?? "";
  const patient = await resolvePatient(lookup);
  if (!patient) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "No pharmacy profile found with that reference or phone. Book a visit with that number — or open the demo record.",
      },
      { status: 404 }
    );
  }

  const regulars = regularMedsFor(patient.name).map((m) => ({
    ...m,
    status: "Pre-approved · prepared",
    via: DEMO_INSURER.name,
  }));

  const news = await listRxsByPhone(patient.phone);

  return NextResponse.json({
    ok: true,
    profile: {
      patient,
      regulars,
      news,
      pickup: {
        counter: PHARMACY.counter,
        location: PHARMACY.location,
        hours: PHARMACY.hours,
        approvalMinutes: PHARMACY.approvalMinutes,
      },
    },
  });
}

/**
 * POST /api/pharmacy  { lookup }
 * A new prescription the doctor just wrote: the app sends it to our own
 * dummy insurer (CareShield) for authorization — ~10 minutes, automatic.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  }

  const lookup = String(body.lookup ?? "");
  const patient = await resolvePatient(lookup);
  if (!patient) {
    return NextResponse.json(
      { ok: false, error: "Check your meds first — we need the patient to send the prescription." },
      { status: 404 }
    );
  }

  const med = NEW_RX_MEDS[Math.floor(Math.random() * NEW_RX_MEDS.length)];
  const id = `RX-${Date.now().toString().slice(-6)}`;

  await addRx({
    id,
    memberName: patient.name,
    phone: patient.phone,
    medication: med.name,
    dose: `${med.dose} · ${med.form}`,
    requestedAt: new Date().toISOString(),
  });

  return NextResponse.json({
    ok: true,
    rx: {
      id,
      medication: med.name,
      dose: med.dose,
      form: med.form,
      via: DEMO_INSURER.name,
      etaMinutes: PHARMACY.approvalMinutes,
      counter: PHARMACY.counter,
      location: PHARMACY.location,
    },
  });
}
