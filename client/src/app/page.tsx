import AppHero from "@/components/home/AppHero";
import Marquee from "@/components/home/Marquee";
import HowToUse from "@/components/home/HowToUse";
import VisionBand from "@/components/home/VisionBand";
import AppPortal from "@/components/home/AppPortal";
import ClosingCta from "@/components/home/ClosingCta";
import Footer from "@/components/Footer";

/* The webapp's home: a short, point-wise intro, then the manual
   instructions (how the token works), then the four live doors. */
export default function HomePage() {
  return (
    <>
      <AppHero />
      <Marquee />
      <HowToUse />
      <VisionBand />
      <AppPortal />
      <ClosingCta />
      <Footer />
    </>
  );
}
