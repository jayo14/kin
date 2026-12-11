import Link from "next/link";
import Logo from "@/components/brand/Logo";
import HeartIcon from "@/components/icons/HeartIcon";
import ShieldIcon from "@/components/icons/ShieldIcon";
import VaultIcon from "@/components/icons/VaultIcon";

// Full-width white top bar with a thin line underneath. It stays at the top
// while you scroll. Logo on the left, section links in the middle, actions
// on the right.
const LINKS = [
  { href: "#how-it-works", label: "How it works", Icon: HeartIcon },
  { href: "#security", label: "Security", Icon: ShieldIcon },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-20 border-b border-ink/10 bg-white">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:h-[4.5rem] sm:px-8"
      >
        <Link href="/" className="rounded-lg" aria-label="inheritKin home">
          <Logo variant="compact" height={32} />
        </Link>

        <ul className="hidden items-center gap-2 md:flex">
          {LINKS.map(({ href, label, Icon }) => (
            <li key={href}>
              <a
                href={href}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-[1.05rem] hover:bg-sage"
              >
                <Icon size={20} className="text-blue" />
                {label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            aria-label="My vault"
            title="My vault"
            className="grid size-11 place-items-center rounded-lg border border-ink/15 hover:bg-sage"
          >
            <VaultIcon size={20} />
          </Link>
          <Link
            href="/create"
            className="inline-flex min-h-11 items-center rounded-lg bg-blue px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-[#08649f] sm:px-5 sm:text-base"
          >
            Create your vault
          </Link>
        </div>
      </nav>
    </header>
  );
}
