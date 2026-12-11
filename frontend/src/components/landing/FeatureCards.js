import Card from "@/components/ui/Card";
import Reveal from "@/components/ui/Reveal";
import HeartIcon from "@/components/icons/HeartIcon";
import VaultIcon from "@/components/icons/VaultIcon";
import ClockIcon from "@/components/icons/ClockIcon";

const FEATURES = [
  { Icon: HeartIcon, title: "Name your kin", text: "Mum, wife, brother. You choose." },
  { Icon: VaultIcon, title: "Lock your money", text: "Nobody can touch it, not even family." },
  { Icon: ClockIcon, title: "Check in to stay protected", text: "One tap, once a month." },
];

export default function FeatureCards() {
  return (
    <section aria-labelledby="features-title" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <Reveal>
        <h2 id="features-title" className="headline max-w-3xl text-[clamp(2rem,5vw,3.5rem)]">
          Three things. Done once.
        </h2>
      </Reveal>
      <ul className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6">
        {FEATURES.map(({ Icon, title, text }, i) => (
          <Reveal as="li" key={title} delay={i * 100}>
            <Card lift className="h-full p-7">
              <span className="grid size-12 place-items-center rounded-full bg-sage text-blue">
                <Icon />
              </span>
              <h3 className="mt-5 text-xl font-semibold">{title}</h3>
              <p className="mt-1 text-ink/80">{text}</p>
            </Card>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
