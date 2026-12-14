import { cookies } from "next/headers";
import { findSessionUser, SESSION_COOKIE } from "@/lib/auth";
import LoginClient from "@/components/auth/LoginClient";

/* Dynamic on purpose: the server checks the session cookie so the page
   renders the right state (form vs "already signed in") immediately. */
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const user = token ? await findSessionUser(token) : null;
  return (
    <LoginClient
      initialUser={
        user ? { id: user.id, name: user.name, email: user.email, phone: user.phone } : null
      }
    />
  );
}
