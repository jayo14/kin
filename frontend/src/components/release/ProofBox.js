import ExternalIcon from "@/components/icons/ExternalIcon";
import { shortAddress } from "@/lib/format";

// "Proof onchain · tx 0x9be2…44af · view on explorer ↗" in JetBrains Mono.
// The link comes from the data layer (vault.js), so the real network drops in later.
export default function ProofBox({ txHash, explorerUrl }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-3xl bg-deep px-5 py-4 font-mono text-sm text-white">
      <span className="text-mint">Proof onchain</span>
      <span aria-hidden="true">·</span>
      <span>
        tx <span title={txHash}>{shortAddress(txHash)}</span>
      </span>
      <span aria-hidden="true">·</span>
      <a
        href={explorerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4"
      >
        view on explorer
        <ExternalIcon size={16} />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </p>
  );
}
