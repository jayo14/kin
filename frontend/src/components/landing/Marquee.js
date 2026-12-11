import SparkleIcon from "@/components/icons/SparkleIcon";
import MarqueePause from "./MarqueePause";

const WORDS = [
  "Name your kin",
  "Lock your money",
  "Check in",
  "No family fight",
  "Plan it once",
  "Protect them always",
];

function Row({ hidden = false }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {WORDS.map((word) => (
        <li key={word} className="flex items-center gap-6 pr-6 text-xl font-semibold whitespace-nowrap sm:text-2xl">
          {word}
          <SparkleIcon size={20} className="text-mint" />
        </li>
      ))}
    </ul>
  );
}

// An endless strip of words. Pure CSS: the row is printed twice and the track
// slides left by exactly one row (-50%), so the loop has no visible seam.
// It pauses on hover, with the button, and stops for reduced motion.
export default function Marquee() {
  return (
    <section aria-label="What inheritKin does" className="relative border-y border-ink/10 py-5">
      {/* Full-bleed strip, edge to edge like a ticker */}
      <div id="marquee" className="marquee overflow-hidden">
        <div className="marquee-track flex w-max">
          <Row />
          <Row hidden />
        </div>
      </div>
      <div className="marquee-pause-wrap absolute inset-y-0 right-0 flex items-center bg-ivory/90 pr-4 pl-3 sm:pr-8">
        <MarqueePause targetId="marquee" />
      </div>
    </section>
  );
}
