import Reveal from "@/components/ui/Reveal";
import FloatingCards from "./FloatingCards";

// The deep-green band with one giant serif phrase. The last letter is mint,
// as the single accent on the dark background.
export default function DarkBand() {
  return (
    <section aria-labelledby="band-title" className="overflow-hidden bg-deep text-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <Reveal>
          <p className="text-lg font-semibold sm:text-xl">Your money, for your people,</p>
          <h2
            id="band-title"
            className="accent mt-2 pb-[0.12em] text-[clamp(5rem,20vw,12rem)] leading-[0.9] whitespace-nowrap"
          >
            no figh<span className="text-mint">t</span>
          </h2>
          <p className="mt-4 max-w-md text-lg text-white/85">
            No arguments, no paperwork, no waiting years. The vault simply does what you asked.
          </p>
        </Reveal>
        <Reveal delay={150}>
          <FloatingCards />
        </Reveal>
      </div>
    </section>
  );
}
