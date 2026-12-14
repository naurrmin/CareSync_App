import { cookies } from "next/headers";
import { findSessionUser, SESSION_COOKIE } from "@/lib/auth";
import { getMePayload } from "@/lib/profile";
import ProfileClient from "@/components/auth/ProfileClient";

/* Dynamic on purpose: the server checks the session cookie and renders the
   signed-in profile — or the sign-up gate — without a client-side flash. */
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const user = token ? await findSessionUser(token) : null;
  const initialMe = user ? await getMePayload(user.id) : null;
  return <ProfileClient initialMe={initialMe} />;
}
