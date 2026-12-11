import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import ArrowRightIcon from "@/components/icons/ArrowRightIcon";

// The first thing people see. It is plain server-rendered HTML (no scroll
// reveal) so the headline paints immediately: that keeps Lighthouse happy.
export default function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 sm:pt-24 sm:pb-24">
      <Chip className="mb-6">Demo on test USDC</Chip>
      <h1 className="headline max-w-5xl text-[clamp(2.75rem,7vw,5.5rem)]">
        If anything happens to you,{" "}
        <span className="accent marker text-blue">who</span> gets your money?
      </h1>
      <p className="mt-6 max-w-2xl text-lg sm:text-xl">
        Name your next of kin once. Your money stays locked while you&apos;re alive, and goes
        straight to them if you stop checking in.
      </p>
      <div className="mt-8 flex flex-col items-start gap-3">
        <Button href="/create" size="lg">
          Create your vault <ArrowRightIcon size={20} />
        </Button>
        <p className="pl-2 text-sm text-ink/75">Free to try · No lawyer needed</p>
      </div>
    </section>
  );
}
