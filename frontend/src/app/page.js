import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import Marquee from "@/components/landing/Marquee";
import FeatureCards from "@/components/landing/FeatureCards";
import HowItWorks from "@/components/landing/HowItWorks";
import DarkBand from "@/components/landing/DarkBand";
import MessageTeaser from "@/components/landing/MessageTeaser";
import TrustStrip from "@/components/landing/TrustStrip";
import Footer from "@/components/landing/Footer";
import RevealObserver from "@/components/ui/RevealObserver";

// The landing page. It's a Server Component with no data to fetch, so Next.js
// renders it to plain HTML at build time (static) and serves it instantly.
export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <FeatureCards />
        <HowItWorks />
        <DarkBand />
        <MessageTeaser />
        <TrustStrip />
      </main>
      <Footer />
      <RevealObserver />
    </>
  );
}
