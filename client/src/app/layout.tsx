import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Preloader from "@/components/Preloader";

export const metadata: Metadata = {
  title: {
    default: "CareSync — Hospital Appointment & Smart Queue Management",
    template: "%s · CareSync",
  },
  description:
    "CareSync replaces hospital token queues with smart appointments, digital check-in with a live Emirates ID & face scan, pre-approvals through its own CareShield demo insurer, and an integrated pharmacy that prepares your medications in advance — so patients spend less time waiting and more time receiving care.",
  icons: { icon: "/favicon.png" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#F2EBE2" />
        {/* function.ai typography language:
            high-contrast editorial serif (echoes the CareSync wordmark & Financier Display),
            Martian Mono for eyebrows/labels, Manrope for UI text */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600&family=Martian+Mono:wght@300;400;500;600&family=Manrope:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="grain font-sans">
        <Preloader />
        <Navbar />
        <main className="min-h-screen">{children}</main>
      </body>
    </html>
  );
}
