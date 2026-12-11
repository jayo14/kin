import Link from "next/link";
import Logo from "@/components/brand/Logo";
import Button from "@/components/ui/Button";

// Pill nav on ivory: logo left, two section links, and the main action.
export default function Nav() {
  return (
    <header className="mx-auto max-w-6xl px-4 pt-4 sm:px-8 sm:pt-6">
      <nav
        aria-label="Main"
        className="flex items-center justify-between gap-3 rounded-full bg-white py-2 pr-2 pl-4 shadow-soft"
      >
        <Link href="/" className="rounded-full" aria-label="inheritKin home">
          <Logo variant="compact" height={30} />
        </Link>
        <ul className="hidden items-center gap-1 md:flex">
          <li>
            <a href="#how-it-works" className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold hover:bg-sage">
              How it works
            </a>
          </li>
          <li>
            <a href="#security" className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold hover:bg-sage">
              Security
            </a>
          </li>
        </ul>
        <Button href="/create" className="px-5 text-[0.95rem]">
          Create your vault
        </Button>
      </nav>
    </header>
  );
}
