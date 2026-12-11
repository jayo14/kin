// The release screen runs in the browser: it reads the vault from vault.js
// (localStorage) and plays the steps one after another with timers.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import DrawnCheck from "@/components/ui/DrawnCheck";
import { confirmRelease, getVault, releaseFunds, resetVault, statusOf } from "@/lib/vault";
import PayoutCard from "./PayoutCard";
import BalanceCards from "./BalanceCards";
import ProofBox from "./ProofBox";
import MessageReveal from "./MessageReveal";
import FullRecord from "./FullRecord";

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// One trusted person's row: a check that draws itself once they confirm.
function ConfirmRow({ person, confirmed, done }) {
  return (
    <li className="flex items-center gap-3 py-2">
      {confirmed ? (
        <DrawnCheck size={32} />
      ) : (
        <span className={`grid size-8 place-items-center rounded-full border-2 border-white/30 ${done ? "" : "waiting-dot"}`} aria-hidden="true">
          <span className="size-2 rounded-full bg-white/60" />
        </span>
      )}
      <span className="flex-1">
        <span className="block font-semibold">{person.name}</span>
        <span className="text-sm text-white/75">{person.relationship}</span>
      </span>
      <span className="text-sm font-semibold text-white/85">
        {confirmed ? "Confirmed" : done ? "Not needed" : "Waiting…"}
      </span>
    </li>
  );
}

export default function ReleaseSequence() {
  const router = useRouter();
  const [vault, setVault] = useState(undefined); // undefined = loading, null = none
  const [phase, setPhase] = useState("loading"); // loading | active | confirming | released
  const [announce, setAnnounce] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function play() {
      let current = await getVault();
      setVault(current);
      if (!current) return;

      // Already released earlier: show the result straight away.
      if (current.release) {
        setPhase("released");
        return;
      }
      // Still checking in: nothing to release.
      if (statusOf(current, Date.now()) !== "expired") {
        setPhase("active");
        return;
      }

      setPhase("confirming");
      setAnnounce("No check-in was received. Asking your trusted people to confirm.");
      await pause(1200);

      // Two of the three trusted people confirm, one at a time.
      for (const index of [0, 1]) {
        current = await confirmRelease(index);
        setVault(current);
        setAnnounce(`${current.verifiers[index].name} confirmed. ${index + 1} of 2 needed.`);
        await pause(900);
      }

      await releaseFunds();
      current = await getVault();
      setVault(current);
      setPhase("released");
      setAnnounce(`Funds released to ${current.kin[0].name.split(" ")[0]}.`);
    }

    play();
  }, []);

  async function startOver() {
    await resetVault();
    router.push("/dashboard");
  }

  // ----- loading, no vault, still active -----
  if (phase === "loading" && vault === undefined) {
    // Real words (not an empty box) so the page shows its heading in the very
    // first HTML, before any JavaScript has run.
    return (
      <div aria-busy="true" className="rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8">
        <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">Opening the vault, one moment…</h1>
        <p className="mt-2 text-white/85">Looking for the latest check-in and your trusted people.</p>
      </div>
    );
  }

  if (vault === null) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-soft">
        <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">There&apos;s no vault here yet</h1>
        <div className="mt-6 flex justify-center">
          <Button href="/create" size="lg">
            Create your vault
          </Button>
        </div>
      </div>
    );
  }

  if (phase === "active") {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-soft">
        <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">Your vault is still protected</h1>
        <p className="mt-3 text-lg">You&apos;re checking in, so nothing has been released.</p>
        <div className="mt-6 flex justify-center">
          <Button href="/dashboard" size="lg">
            Back to my vault
          </Button>
        </div>
      </div>
    );
  }

  // ----- the release story -----
  const released = phase === "released" && vault.release;
  const confirmedCount = vault.verifiers.filter((v) => v.confirmed).length;
  const payouts = released ? vault.release.payouts : [];
  const main = payouts.reduce((best, p) => (!best || p.percent > best.percent ? p : best), null);
  const others = payouts.filter((p) => p !== main);

  return (
    <div className="space-y-8">
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* 1 and 2: no check-in, then trusted people confirm one by one */}
      <section aria-labelledby="missed-title" className="rise-in rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8">
        <h1 id="missed-title" className="headline text-[clamp(1.75rem,7vw,2.5rem)]">
          No check-in was received.
        </h1>
        <p className="mt-2 text-white/85">
          {confirmedCount < 2 ? "Asking your trusted people to confirm…" : "2 of 3 trusted people confirmed."}
        </p>
        <ul className="mt-4 divide-y divide-white/10">
          {vault.verifiers.map((person, i) => (
            <ConfirmRow key={i} person={person} confirmed={person.confirmed} done={confirmedCount >= 2} />
          ))}
        </ul>
      </section>

      {/* 3 and onwards: the result */}
      {released && (
        <>
          <section aria-labelledby="released-title" className="rise-in text-center">
            <h2 id="released-title" className="headline text-[clamp(2.25rem,9vw,3.5rem)]">
              Funds released to <span className="accent marker text-blue">{main.name.split(" ")[0]}</span>
            </h2>
            <p className="mt-3 text-lg">The vault did exactly what you asked it to.</p>
          </section>

          <div className="rise-in" style={{ animationDelay: "150ms" }}>
            <PayoutCard main={main} others={others} />
          </div>
          <div className="rise-in" style={{ animationDelay: "300ms" }}>
            <BalanceCards release={vault.release} />
          </div>
          <div className="rise-in" style={{ animationDelay: "450ms" }}>
            <ProofBox txHash={vault.release.txHash} explorerUrl={vault.release.explorerUrl} />
          </div>
          <div className="rise-in" style={{ animationDelay: "600ms" }}>
            <MessageReveal message={vault.message} />
          </div>
          <div className="rise-in space-y-4" style={{ animationDelay: "750ms" }}>
            <FullRecord vault={vault} />
            <p className="text-center">
              <button
                type="button"
                onClick={startOver}
                className="inline-flex min-h-11 items-center px-3 font-semibold text-blue underline underline-offset-4"
              >
                Start the demo again
              </button>
            </p>
          </div>
        </>
      )}
    </div>
  );
}
