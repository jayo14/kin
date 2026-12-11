import Reveal from "@/components/ui/Reveal";
import TrustedPerson from "@/components/illustrations/TrustedPerson";
import VaultIcon from "@/components/icons/VaultIcon";
import UsersIcon from "@/components/icons/UsersIcon";
import ShieldIcon from "@/components/icons/ShieldIcon";

const POINTS = [
  { Icon: VaultIcon, text: "Held by a vault, not by us" },
  { Icon: UsersIcon, text: "2 of 3 trusted people must confirm" },
  { Icon: ShieldIcon, text: "Cancel anytime while you're checking in" },
];

export default function TrustStrip() {
  return (
    <section
      id="security"
      aria-labelledby="security-title"
      className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28"
    >
      <div className="grid items-center gap-10 border-y border-ink/10 py-12 md:grid-cols-[auto_1fr] md:gap-16">
        <Reveal className="order-2 md:order-1">
          <TrustedPerson className="mx-auto h-auto w-full max-w-[240px] md:max-w-[300px]" />
        </Reveal>
        <div className="order-1 md:order-2">
          <Reveal>
            <h2 id="security-title" className="headline text-[clamp(2rem,5vw,3.5rem)]">
              Safe by design
            </h2>
          </Reveal>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ Icon, text }, i) => (
              <Reveal as="li" key={text} delay={i * 100} className="flex items-center gap-4 text-lg font-semibold">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-blue shadow-soft">
                  <Icon size={22} />
                </span>
                {text}
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
