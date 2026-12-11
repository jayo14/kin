// The dashboard runs in the browser: it reads the vault from vault.js
// (localStorage), ticks the countdown every half second with a timer, and
// responds to taps. None of that can happen on the server.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import {
  checkIn,
  createDemoVault,
  getVault,
  secondsLeft,
  simulateMissedCheckIn,
  startDemoTimer,
  statusOf,
} from "@/lib/vault";
import StatusCard from "./StatusCard";
import DemoControls from "./DemoControls";
import VaultCards from "./VaultCards";

export default function Dashboard() {
  const router = useRouter();
  const [vault, setVault] = useState(undefined); // undefined = still loading, null = no vault
  // The current time. It starts at 0 because pages are pre-rendered at build
  // time, when "now" means nothing; the real time is set once we're in the browser.
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [checkedInAt, setCheckedInAt] = useState(null);
  const [announce, setAnnounce] = useState("");
  const leaving = useRef(false);

  // Load the vault once.
  useEffect(() => {
    getVault().then((loaded) => {
      setNow(Date.now());
      setVault(loaded);
    });
  }, []);

  // The clock: update "now" twice a second so the countdown moves.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const status = vault ? statusOf(vault, now) : null;
  const left = vault ? secondsLeft(vault, now) : 0;

  // When time runs out (or it was already released), go to the release screen.
  useEffect(() => {
    if ((status === "expired" || status === "released") && !leaving.current) {
      leaving.current = true;
      router.push("/release");
    }
  }, [status, router]);

  // Run an action that changes the vault, showing a busy state meanwhile.
  async function run(action) {
    setBusy(true);
    const updated = await action();
    setVault(updated);
    setNow(Date.now());
    setBusy(false);
    return updated;
  }

  async function handleCheckIn() {
    await run(checkIn);
    setCheckedInAt(Date.now());
    setAnnounce("Checked in. You are protected.");
  }

  async function handleDemoTimer() {
    await run(() => startDemoTimer(20));
    setCheckedInAt(null);
    setAnnounce("Demo started: 20 seconds until your next check-in.");
  }

  async function handleSimulateMissed() {
    setAnnounce("Check-in missed. Opening the release screen.");
    await run(simulateMissedCheckIn);
  }

  // ----- loading and empty states -----
  if (vault === undefined) {
    return (
      <div aria-busy="true" className="space-y-4">
        {/* Real words (not an empty box) so the heading is in the first HTML. */}
        <div className="rounded-3xl bg-deep p-6 text-white shadow-soft sm:p-8">
          <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">Opening your vault, one moment…</h1>
          <p className="mt-2 text-white/85">Getting your check-in time and your people.</p>
        </div>
        <div className="h-20 animate-pulse rounded-3xl bg-white" />
        <div className="h-20 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (vault === null) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-soft">
        <h1 className="headline text-[clamp(1.75rem,7vw,2.5rem)]">You don&apos;t have a vault yet</h1>
        <p className="mt-3 text-lg">Plan it once, and protect them always.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Button href="/create" size="lg">
            Create your vault
          </Button>
          <Button variant="outline" onClick={() => run(createDemoVault)} disabled={busy}>
            {busy ? "Opening the demo vault…" : "Use the demo vault"}
          </Button>
        </div>
      </div>
    );
  }

  // ----- the dashboard -----
  return (
    <div className="space-y-6">
      <StatusCard
        status={status}
        secondsLeft={left}
        announce={announce}
        checkedInAt={checkedInAt}
        busy={busy}
        onCheckIn={handleCheckIn}
      />
      <DemoControls onStartTimer={handleDemoTimer} onSimulateMissed={handleSimulateMissed} disabled={busy} />
      <VaultCards vault={vault} />
      <p className="text-center">
        <Chip>Demo on test USDC</Chip>
      </p>
    </div>
  );
}
