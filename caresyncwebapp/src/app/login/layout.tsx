import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in or create your account",
  description:
    "One free CareSync account keeps your patient details, visits and queue tokens in one place.",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
