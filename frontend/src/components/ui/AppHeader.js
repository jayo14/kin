import Link from "next/link";
import Logo from "@/components/brand/Logo";
import Chip from "@/components/ui/Chip";
import ConnectWallet from "@/components/ui/ConnectWallet";

// The top bar for the app screens (create, dashboard, release): the same
// full-width white bar as the landing page, with the wallet on the right.
export default function AppHeader() {
  return (
    <header className="border-b border-ink/10 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:h-[4.5rem] sm:px-8">
        <Link href="/" aria-label="inheritKin home" className="rounded-lg">
          <Logo variant="compact" height={32} />
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <Chip>Live on Solana devnet</Chip>
          </span>
          <ConnectWallet />
        </div>
      </div>
    </header>
  );
}
