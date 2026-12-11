// The create flow runs in the browser: it remembers what you type (useState),
// checks each step as you go, slides between steps, and sends the vault to
// Solana through your Phantom wallet, which only exists in the browser.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import ProgressBar from "@/components/ui/ProgressBar";
import ArrowRightIcon from "@/components/icons/ArrowRightIcon";
import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";
import VaultIcon from "@/components/icons/VaultIcon";
import { createVault, getVault, getWalletBalance } from "@/lib/vault";
import { getWallet } from "@/lib/wallet";
import { checkAddress, formatSOL } from "@/lib/format";
import StepKin from "./StepKin";
import StepAmount from "./StepAmount";
import StepVerifiers from "./StepVerifiers";
import StepCheckIn, { INTERVALS } from "./StepCheckIn";
import Review from "./Review";
import { DEMO_KIN, DEMO_VERIFIERS } from "./demoPeople";
import { FieldError } from "./Field";
import Success from "./Success";

const QUESTIONS = 4; // steps 0-3 are questions
const REVIEW = 4;
const SUCCESS = 5;

const blankPerson = () => ({ name: "", relationship: "", address: "" });

// Checks the name, relationship and wallet of each person in a list.
// `taken` holds wallets already used, because the program needs every wallet to be different.
function checkPeople(people, prefix, errors, taken = []) {
  const seen = [...taken];
  people.forEach((person, i) => {
    if (!person.name.trim()) errors[`${prefix}-${i}-name`] = "Please add their name.";
    if (!person.relationship.trim()) errors[`${prefix}-${i}-relationship`] = "How are they related to you?";
    const address = person.address.trim();
    const addressError = checkAddress(address);
    if (addressError) errors[`${prefix}-${i}-address`] = addressError;
    else if (seen.includes(address)) errors[`${prefix}-${i}-address`] = "Each person needs their own wallet. This one is already used.";
    else seen.push(address);
  });
}

export default function CreateFlow() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(null); // null = first view, no slide
  const [ownerName, setOwnerName] = useState("");
  const [kin, setKin] = useState(blankPerson());
  const [amount, setAmount] = useState("");
  const [verifiers, setVerifiers] = useState([blankPerson(), blankPerson(), blankPerson()]);
  const [intervalId, setIntervalId] = useState(INTERVALS[0].id);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [balance, setBalance] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [receipt, setReceipt] = useState(null);

  // Find the connected wallet and its balance, so we can check the amount.
  useEffect(() => {
    let cancelled = false;
    getWallet().then(async (address) => {
      if (cancelled) return;
      setWallet(address);
      if (address) setBalance(await getWalletBalance(address).catch(() => null));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Move keyboard/screen-reader focus to the new question after each step change.
  const headingRef = useRef(null);
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  // Start fresh. Next.js keeps this page alive in the background after you
  // leave it, so without this a return visit would reopen the success screen.
  function resetForm() {
    setStep(0);
    setDirection(null);
    setOwnerName("");
    setKin(blankPerson());
    setAmount("");
    setVerifiers([blankPerson(), blankPerson(), blankPerson()]);
    setIntervalId(INTERVALS[0].id);
    setErrors({});
    setSubmitError(null);
    setReceipt(null);
  }

  // After the success animation, go to the dashboard.
  useEffect(() => {
    if (step !== SUCCESS) return;
    const timer = setTimeout(() => {
      router.push("/dashboard");
      resetForm();
    }, 6000);
    return () => clearTimeout(timer);
  }, [step, router]);

  function clearError(key) {
    if (errors[key]) setErrors(({ [key]: _removed, ...rest }) => rest);
  }

  // ----- validation -----
  function validate(current) {
    const found = {};
    if (current === 0) {
      if (!ownerName.trim()) found["owner-name"] = "Please add your name.";
      checkPeople([kin], "kin", found, wallet ? [wallet] : []);
    }
    if (current === 1) {
      const value = Number(amount);
      if (!amount) found.amount = "Enter how much you're locking.";
      else if (!(value > 0)) found.amount = "That needs to be more than 0.";
      else if (balance !== null && value > balance - 0.01) {
        found.amount = `Your wallet has ${formatSOL(balance)}. Keep a little for network fees.`;
      }
    }
    if (current === 2) checkPeople(verifiers, "verifier", found, [kin.address.trim(), ...(wallet ? [wallet] : [])]);
    return found;
  }

  // Focus the first field with a problem so it's easy to fix.
  function focusFirstError(found) {
    const first = Object.keys(found)[0];
    requestAnimationFrame(() => document.getElementById(first)?.focus());
  }

  // ----- navigation -----
  function goTo(next, dir) {
    setDirection(dir);
    setStep(next);
  }

  function handleContinue() {
    const found = validate(step);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    goTo(step + 1, "forward");
  }

  function handleBack() {
    setErrors({});
    if (step === 0) router.push("/");
    else goTo(step - 1, "back");
  }

  async function handleLock() {
    // Re-check every step in case something was edited from the review screen.
    for (let s = 0; s < QUESTIONS; s++) {
      const found = validate(s);
      if (Object.keys(found).length) {
        setErrors(found);
        goTo(s, "back");
        focusFirstError(found);
        return;
      }
    }
    setSubmitError(null);
    setSaving(true);
    try {
      const address = await getWallet();
      if (!address) throw new Error("Connect your Phantom wallet first (top right).");
      if (await getVault(address)) {
        throw new Error("This wallet already has a vault. Open your dashboard to manage it.");
      }
      const timers = INTERVALS.find((option) => option.id === intervalId);
      const result = await createVault({
        kin: kin.address.trim(),
        verifiers: verifiers.map((v) => v.address.trim()),
        amount: Number(amount),
        timers: {
          checkInPeriod: timers.checkInPeriod,
          gracePeriod: timers.gracePeriod,
          fallbackWait: timers.fallbackWait,
        },
        people: [{ name: ownerName.trim(), relationship: "Owner", address }, kin, ...verifiers].map((p) => ({ ...p, address: p.address.trim() })),
      });
      setReceipt(result);
      goTo(SUCCESS, "forward");
    } catch (error) {
      setSubmitError(error);
    }
    setSaving(false);
  }

  // ----- edits -----
  function updateKin(field, value) {
    setKin((person) => ({ ...person, [field]: value }));
    clearError(`kin-0-${field}`);
  }

  function updateVerifier(index, field, value) {
    setVerifiers((list) => list.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
    clearError(`verifier-${index}-${field}`);
  }

  // Fills in the throwaway devnet wallets, so the app can be tried without finding addresses.
  function fillDemoPeople() {
    setKin({ ...DEMO_KIN });
    setVerifiers(DEMO_VERIFIERS.map((person) => ({ ...person })));
    setErrors({});
  }

  // ----- screens -----
  const screens = [
    <StepKin
      key="kin"
      headingRef={headingRef}
      ownerName={ownerName}
      kin={kin}
      errors={errors}
      onOwnerName={(v) => {
        setOwnerName(v);
        clearError("owner-name");
      }}
      onPersonChange={updateKin}
    />,
    <StepAmount
      key="amount"
      headingRef={headingRef}
      kin={kin}
      amount={amount}
      balance={balance}
      errors={errors}
      onAmount={(v) => {
        setAmount(v);
        clearError("amount");
      }}
    />,
    <StepVerifiers
      key="verifiers"
      headingRef={headingRef}
      verifiers={verifiers}
      errors={errors}
      onPersonChange={updateVerifier}
    />,
    <StepCheckIn key="checkin" headingRef={headingRef} intervalId={intervalId} onInterval={setIntervalId} />,
    <Review
      key="review"
      headingRef={headingRef}
      data={{ ownerName, kin, amount, verifiers, intervalId }}
      onEdit={(s) => goTo(s, "back")}
    />,
    <Success key="success" headingRef={headingRef} receipt={receipt} onLeave={resetForm} />,
  ];

  const errorCount = Object.keys(errors).length;

  return (
    <div className="mx-auto max-w-xl px-5 pb-32 sm:pb-20">
      {step < SUCCESS && (
        <div className="sticky top-0 z-10 -mx-5 bg-ivory px-5 pt-5 pb-4">
          <div className="flex items-end justify-between gap-3">
            <ProgressBar
              step={Math.min(step + 1, QUESTIONS)}
              total={QUESTIONS}
              label={step === REVIEW ? "Review" : undefined}
              className="flex-1"
            />
            {step === 0 && (
              <button
                type="button"
                onClick={fillDemoPeople}
                className="-mb-1 inline-flex min-h-11 shrink-0 items-center rounded-full bg-sage px-4 text-sm font-semibold hover:bg-[#e3e6d4]"
              >
                Use demo people
              </button>
            )}
          </div>
        </div>
      )}

      {/* Screen reader summary when a step has problems */}
      <p className="sr-only" aria-live="polite">
        {errorCount ? `${errorCount} thing${errorCount > 1 ? "s" : ""} to fix on this step.` : ""}
      </p>

      {/* The key makes React swap in the new step, which plays the slide-in animation. */}
      <div className="-mx-5 overflow-x-clip px-5 pt-2 pb-4">
        {/* No slide on the very first step (direction is null), so the page shows at once. */}
        <div key={step} className={direction ? `step-in-${direction}` : undefined}>
          {screens[step]}
        </div>
      </div>

      {step < SUCCESS && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-ivory px-5 py-3 sm:static sm:mt-10 sm:border-0 sm:bg-transparent sm:p-0">
          {submitError && (
            <div className="mx-auto mb-3 max-w-xl" role="alert">
              <FieldError message={submitError.message} />
              {submitError.hint && <p className="mt-1 pl-7 text-sm text-ink/75">{submitError.hint}</p>}
            </div>
          )}
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <Button variant="ghost" onClick={handleBack} disabled={saving}>
              <ChevronLeftIcon size={20} /> Back
            </Button>
            {step === REVIEW ? (
              <Button onClick={handleLock} disabled={saving} aria-busy={saving || undefined} size="lg">
                <VaultIcon size={20} /> {saving ? "Waiting for Phantom…" : "Lock my vault"}
              </Button>
            ) : (
              <Button onClick={handleContinue} size="lg">
                Continue <ArrowRightIcon size={20} />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
