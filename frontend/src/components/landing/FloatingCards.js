import CheckIcon from "@/components/icons/CheckIcon";
import ShieldIcon from "@/components/icons/ShieldIcon";
import UsersIcon from "@/components/icons/UsersIcon";

// Small make-believe app cards that bob gently on the dark band.
// Each one uses a different animation delay so they move out of step.
const CARDS = [
  { Icon: ShieldIcon, title: "You are protected", sub: "Next check-in in 27 days", offset: "sm:ml-0", delay: "0s" },
  { Icon: UsersIcon, title: "2 of 3 confirmed", sub: "Trusted people", offset: "sm:ml-16", delay: "-2s" },
  { Icon: CheckIcon, title: "Released to Mum", sub: "350 test USDC", offset: "sm:ml-6", delay: "-4s" },
];

export default function FloatingCards() {
  return (
    <ul className="flex flex-col gap-4" aria-label="Example notifications">
      {CARDS.map(({ Icon, title, sub, offset, delay }) => (
        <li key={title} className={offset}>
          <div
            className="float-card flex w-fit items-center gap-3 rounded-3xl bg-white py-3 pr-6 pl-3 text-ink shadow-soft"
            style={{ animationDelay: delay }}
          >
            <span className="grid size-10 place-items-center rounded-full bg-mint">
              <Icon size={20} />
            </span>
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-ink/75">{sub}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
