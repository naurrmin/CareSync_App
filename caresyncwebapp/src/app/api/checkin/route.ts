import { NextResponse } from "next/server";
import { findBooking, findBookingByEid, findBookingByPhone, markCheckedIn } from "@/lib/store";
import { DOCTORS } from "@/lib/data";

export const runtime = "nodejs";

/**
 * Digital check-in: look up booking by reference or phone, mark present,
 * assign a live queue number.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  }

  const ref = String(body.ref ?? "").trim();
  const phone = String(body.phone ?? "").replace(/[\s()-]/g, "");
  const eid = String(body.eid ?? "").replace(/[\s-]/g, "");
  const eidLast4 = String(body.eidLast4 ?? "").trim();

  let booking = ref ? await findBooking(ref) : undefined;
  if (!booking && phone) booking = await findBookingByPhone(phone);
  if (!booking && eid) booking = await findBookingByEid(eid);

  if (!booking) {
    return NextResponse.json(
      {
        ok: false,
        error: eid
          ? "No open booking found under that Emirates ID. Book a visit with it first, then check in."
          : "No booking found with those details. Check the reference from your confirmation screen.",
      },
      { status: 404 }
    );
  }

  // A scanned (or keyed) Emirates ID must match the booking's ID number
  if (eid) {
    const stored = booking.emiratesId.replace(/-/g, "");
    if (stored !== eid) {
      return NextResponse.json(
        {
          ok: false,
          error: "That Emirates ID doesn't match this booking. Scan the card the visit was booked with.",
        },
        { status: 400 }
      );
    }
  }

  // Identity verification: last 4 digits of Emirates ID must match booking
  const storedLast4 = booking.emiratesId.replace(/-/g, "").slice(-4);
  if (eidLast4 && storedLast4 !== eidLast4) {
    return NextResponse.json(
      { ok: false, error: "Emirates ID digits do not match this booking." },
      { status: 400 }
    );
  }

  const doctor = DOCTORS.find((d) => d.id === booking!.doctorId);
  const ahead = doctor ? doctor.queueNow : 5;
  const queueNo = ahead + 1;
  const estWait = ahead * 4 + 6;

  const updated = await markCheckedIn(booking.ref, queueNo);

  return NextResponse.json({
    ok: true,
    checkin: {
      ref: booking.ref,
      name: booking.name,
      doctorName: booking.doctorName,
      doctorPhoto: doctor?.photo,
      room: doctor?.room,
      time: booking.time,
      queueNo,
      ahead,
      estWait,
      token: `T-${String(queueNo).padStart(3, "0")}`,
    },
    booking: updated,
  });
}
