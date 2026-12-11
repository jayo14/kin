import Logo from "@/components/brand/Logo";

// Temporary brand check page (step 1). The real landing page replaces it in step 3.

const SWATCHES = [
  { name: "mint", hex: "#6ED3CB", cls: "bg-mint text-ink" },
  { name: "blue", hex: "#0A72B5", cls: "bg-blue text-white" },
  { name: "ivory", hex: "#FDFDF1", cls: "bg-ivory text-ink border border-ink/10" },
  { name: "sage", hex: "#EEF0E2", cls: "bg-sage text-ink" },
  { name: "deep", hex: "#0C2B26", cls: "bg-deep text-white" },
  { name: "ink", hex: "#13181A", cls: "bg-ink text-white" },
];

const SIZES = [72, 48, 32, 20];

export default function BrandCheck() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-12 space-y-12">
      <header className="space-y-3">
        <p className="text-sm font-semibold">Step 1 · brand check</p>
        <h1 className="headline text-[clamp(2.75rem,7vw,5.5rem)]">
          Your money, for your people, <span className="accent marker text-blue">no fight</span>.
        </h1>
        <p className="max-w-xl text-lg">
          Plus Jakarta Sans for everything, Fraunces italic for one or two words, and{" "}
          <span className="font-mono">0x7f3a…9c21</span> in JetBrains Mono.
        </p>
      </header>

      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Logo sizes (light)</h2>
        {SIZES.map((size) => (
          <div key={size} className="flex flex-wrap items-center gap-8">
            <span className="w-12 text-sm font-semibold">{size}px</span>
            <Logo variant="mark" height={size} />
            <Logo variant="compact" height={size} />
            {size >= 48 && <Logo variant="full" height={size} />}
          </div>
        ))}
      </section>

      <section className="rounded-3xl bg-deep p-8 space-y-6">
        <h2 className="text-xl font-semibold text-white">Logo sizes (on deep)</h2>
        {SIZES.map((size) => (
          <div key={size} className="flex flex-wrap items-center gap-8">
            <span className="w-12 text-sm font-semibold text-white">{size}px</span>
            <Logo variant="mark" tone="dark" height={size} />
            <Logo variant="compact" tone="dark" height={size} />
            {size >= 48 && <Logo variant="full" tone="dark" height={size} />}
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Colour tokens</h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {SWATCHES.map((s) => (
            <li key={s.name} className={`rounded-3xl p-5 shadow-soft ${s.cls}`}>
              <span className="block font-semibold">{s.name}</span>
              <span className="font-mono text-sm">{s.hex}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
