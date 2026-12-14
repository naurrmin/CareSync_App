import { NextResponse } from "next/server";
import { DOCTORS } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Live queue board: for each doctor, the "now serving" ticket and people
 * waiting. Values drift slightly per call to feel live (deterministic by
 * minute so it doesn't jump wildly).
 */
export async function GET() {
  const minuteSeed = Math.floor(Date.now() / 30000);
  const queue = DOCTORS.map((d, i) => {
    const wobble = ((minuteSeed * 37 + i * 91) % 7) - 3;
    const waiting = Math.max(0, d.queueNow + wobble);
    const nowServing = 100 + ((minuteSeed * 13 + i * 41) % 40) + waiting;
    return {
      doctorId: d.id,
      name: d.name,
      initials: d.initials,
      photo: d.photo,
      specialty: d.specialty,
      room: d.room,
      nowServing,
      waiting,
      avgConsult: 12 + (i % 3) * 3,
      status: i % 5 === 4 ? "on-break" : "consulting",
      nextSlot: d.nextSlot,
    };
  });

  return NextResponse.json({
    ok: true,
    updatedAt: new Date().toISOString(),
    globalNowServing: queue[0].nowServing,
    queue,
  });
}
