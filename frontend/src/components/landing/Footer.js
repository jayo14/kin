import Logo from "@/components/brand/Logo";

export default function Footer() {
  return (
    <footer className="bg-deep text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-14 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <Logo variant="full" tone="dark" height={72} />
        <p className="max-w-xs text-sm text-white/80">
          Built on Solana devnet with test SOL. No real money moves.
        </p>
      </div>
    </footer>
  );
}
