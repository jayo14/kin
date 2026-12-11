import Link from "next/link";
import Logo from "@/components/brand/Logo";
import Chip from "@/components/ui/Chip";
import ConnectWallet from "@/components/ui/ConnectWallet";

// The simple top bar for the app screens (create, dashboard, release).
export default function AppHeader() {
  return (
    <header className="mx-auto flex max-w-xl items-center justify-between gap-3 px-5 pt-5">
      <Link href="/" aria-label="inheritKin home" className="rounded-full">
        <Logo variant="compact" height={30} />
      </Link>
      <div className="flex items-center gap-2">
        <span className="hidden sm:block">
          <Chip>Demo on test USDC</Chip>
        </span>
        <ConnectWallet />
      </div>
    </header>
  );
}
