import Reveal from "@/components/ui/Reveal";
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
      className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-20 sm:px-8 sm:pb-28"
    >
      <h2 id="security-title" className="sr-only">
        Security
      </h2>
      <ul className="grid gap-4 border-y border-ink/10 py-8 sm:grid-cols-3">
        {POINTS.map(({ Icon, text }, i) => (
          <Reveal as="li" key={text} delay={i * 100} className="flex items-center gap-3 font-semibold">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-blue shadow-soft">
              <Icon size={22} />
            </span>
            {text}
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
