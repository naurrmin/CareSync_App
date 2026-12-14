import { NextResponse } from "next / server";
import { addApproval, listApprovals } from "@/lib/store";
import { DEMO_INSURER } from "@/lib/data";

export const runtime = "nodejs";

const TREATMENTS = [
  "Follow-up consultation",
  "Physiotherapy program",
  "Prescribed medication",
  "Specialist referral",
  "Laboratory panel",
  "Radiology imaging",
];

/**
 * CareShield — OUR OWN dummy insurance app's API. Pre-approval requests
 * are sent here and travel through four stages. No real insurer is involved.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  }

  const policyNo = String(body.policyNo ?? "").trim();
  const memberName = String(body.memberName ?? "").trim();
  const emiratesId = String(body.emiratesId ?? "").trim();
  const treatment = String(body.treatment ?? "");

  const fields: Record<string, string> = {};
  if (!/^[A-Za-z0-9-]{6,18}$/.test(policyNo)) fields.policyNo = "Policy number looks too short (6–18 characters).";
  if (memberName.length < 3) fields.memberName = "Enter the policy holder's name.";
  if (!/^784-\d{4}-\d{7}-\d$/.test(emiratesId)) fields.emiratesId = "Emirates ID must look like 784-XXXX-XXXXXXX-X.";
  if (!TREATMENTS.includes(treatment)) fields.treatment = "Select the treatment to pre-approve.";

  if (Object.keys(fields).length > 0) {
    return NextResponse.json({ ok: false, error: "Some fields need attention.", fields }, { status: 400 });
  }

  const id = `AP-${Date.now().toString().slice(-6)}`;
  await addApproval({
    id,
    providerId: DEMO_INSURER.id,
    providerName: DEMO_INSURER.name,
    policyNo,
    memberName,
    emiratesId,
    treatment,
    requestedAt: new Date().toISOString(),
    stage: 0,
  });

  return NextResponse.json({
    ok: true,
    request: {
      id,
      provider: DEMO_INSURER.name,
      treatment,
      avgTime: "~3 min",
      coverage: 75 + (policyNo.length % 20), // illustrative
    },
  });
}

export async function GET() {
  return NextResponse.json({ ok: true, requests: await listApprovals() });
}
