import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My profile",
  description:
    "Your CareSync patient profile — account details, visit history, live queue tokens and security.",
};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
