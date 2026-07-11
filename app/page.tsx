import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import LiveMatchBanner from "@/components/LiveMatchBanner";
import StatsBar from "@/components/StatsBar";
import AboutSection from "@/components/AboutSection";
import ServerStatus from "@/components/ServerStatus";
import DiscordEvents from "@/components/DiscordEvents";
import DiscordWidget from "@/components/DiscordWidget";
import ClanShowcase from "@/components/ClanShowcase";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <LiveMatchBanner />
      <main className="flex-1">
        <Hero />
        <StatsBar />
        <AboutSection />
        <ServerStatus />
        <DiscordEvents />
<ClanShowcase />
        <DiscordWidget />
      </main>
      <Footer />
    </>
  );
}
