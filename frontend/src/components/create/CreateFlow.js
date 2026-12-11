// The create flow runs in the browser: it remembers what you type (useState),
// checks each step as you go, slides between steps, and saves the vault
// through vault.js (localStorage), which only exists in the browser.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import ProgressBar from "@/components/ui/ProgressBar";
import ArrowRightIcon from "@/components/icons/ArrowRightIcon";
import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";
import VaultIcon from "@/components/icons/VaultIcon";
import { createVault, DEMO_VAULT_INPUT } from "@/lib/vault";
import { checkAddress, familyName, splitEqually } from "@/lib/format";
import StepKin, { MAX_KIN } from "./StepKin";
import StepAmount from "./StepAmount";
import StepVerifiers from "./StepVerifiers";
import StepCheckIn, { INTERVALS } from "./StepCheckIn";
import Review from "./Review";
import Success from "./Success";

const QUESTIONS = 4; // steps 0-3 are questions
const REVIEW = 4;
const SUCCESS = 5;

const blankPerson = () => ({ name: "", relationship: "", address: "" });

// Checks the name, relationship and wallet of each person in a list.
function checkPeople(people, prefix, errors) {
  people.forEach((person, i) => {
    if (!person.name.trim()) errors[`${prefix}-${i}-name`] = "Please add their name.";
    if (!person.relationship.trim()) errors[`${prefix}-${i}-relationship`] = "How are they related to you?";
    const addressError = checkAddress(person.address);
    if (addressError) errors[`${prefix}-${i}-address`] = addressError;
  });
}

export default function CreateFlow() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(null); // null = first view, no slide
  const [kin, setKin] = useState([blankPerson()]);
  // Shares are typed in by the user (as text, "" = not answered yet). We never guess them.
  const [splits, setSplits] = useState([""]);
  const [amount, setAmount] = useState("");
  const [verifiers, setVerifiers] = useState([blankPerson(), blankPerson(), blankPerson()]);
  const [intervalSeconds, setIntervalSeconds] = useState(INTERVALS[0].seconds);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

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
    setKin([blankPerson()]);
    setSplits([""]);
    setAmount("");
    setVerifiers([blankPerson(), blankPerson(), blankPerson()]);
    setIntervalSeconds(INTERVALS[0].seconds);
    setMessage("");
    setErrors({});
  }

  // After the success animation, go to the dashboard.
  useEffect(() => {
    if (step !== SUCCESS) return;
    const timer = setTimeout(() => {
      router.push("/dashboard");
      resetForm();
    }, 2400);
    return () => clearTimeout(timer);
  }, [step, router]);

  function clearError(key) {
    if (errors[key]) setErrors(({ [key]: _removed, ...rest }) => rest);
  }

  // ----- validation -----
  function validate(current) {
    const found = {};
    if (current === 0) checkPeople(kin, "kin", found);
    if (current === 1) {
      const value = Number(amount);
      if (!amount) found.amount = "Enter how much you're locking.";
      else if (!(value > 0)) found.amount = "That needs to be more than 0.";
      splits.forEach((share, i) => {
        if (share === "") found[`split-${i}`] = `How much should ${familyName(kin[i], "this person")} get?`;
      });
      const total = splits.reduce((sum, n) => sum + Number(n || 0), 0);
      if (!Object.keys(found).some((k) => k.startsWith("split-")) && total !== 100) {
        found.splits = `The shares add up to ${total}%. They need to make 100%.`;
      }
    }
    if (current === 2) checkPeople(verifiers, "verifier", found);
    return found;
  }

  // Focus the first field with a problem so it's easy to fix.
  function focusFirstError(found) {
    const first = Object.keys(found)[0];
    const id = first === "splits" ? "split-0" : first;
    requestAnimationFrame(() => document.getElementById(id)?.focus());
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
    setSaving(true);
    await createVault({
      kin,
      amount: Number(amount),
      splits: splits.map(Number),
      verifiers,
      intervalSeconds,
      message: message.trim(),
    });
    setSaving(false);
    goTo(SUCCESS, "forward");
  }

  // ----- edits -----
  function updatePerson(setList, prefix) {
    return (index, field, value) => {
      setList((list) => list.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
      clearError(`${prefix}-${index}-${field}`);
    };
  }

  function addKin() {
    if (kin.length >= MAX_KIN) return;
    setKin([...kin, blankPerson()]);
    setSplits([...splits, ""]);
  }

  function removeKin(index) {
    setKin(kin.filter((_, i) => i !== index));
    setSplits(splits.filter((_, i) => i !== index));
    setErrors({});
  }

  function setSplit(index, value) {
    setSplits(splits.map((n, i) => (i === index ? value : n)));
    setErrors(({ splits: _total, [`split-${index}`]: _one, ...rest }) => rest);
  }

  function fillDemo() {
    setKin(DEMO_VAULT_INPUT.kin.map((p) => ({ ...p })));
    setSplits(DEMO_VAULT_INPUT.splits.map(String));
    setAmount(String(DEMO_VAULT_INPUT.amount));
    setVerifiers(DEMO_VAULT_INPUT.verifiers.map((p) => ({ ...p })));
    setIntervalSeconds(DEMO_VAULT_INPUT.intervalSeconds);
    setMessage(DEMO_VAULT_INPUT.message);
    setErrors({});
  }

  // ----- screens -----
  const screens = [
    <StepKin
      key="kin"
      headingRef={headingRef}
      kin={kin}
      errors={errors}
      onPersonChange={updatePerson(setKin, "kin")}
      onAdd={addKin}
      onRemove={removeKin}
    />,
    <StepAmount
      key="amount"
      headingRef={headingRef}
      kin={kin}
      amount={amount}
      splits={splits}
      errors={errors}
      onAmount={(v) => {
        setAmount(v);
        clearError("amount");
      }}
      onSplit={setSplit}
      onAllToOne={() => {
        setSplits(kin.map((_, i) => (i === 0 ? "100" : "0")));
        setErrors({});
      }}
      onSplitEqually={() => {
        setSplits(splitEqually(kin.length).map(String));
        setErrors({});
      }}
    />,
    <StepVerifiers
      key="verifiers"
      headingRef={headingRef}
      verifiers={verifiers}
      errors={errors}
      onPersonChange={updatePerson(setVerifiers, "verifier")}
    />,
    <StepCheckIn
      key="checkin"
      headingRef={headingRef}
      intervalSeconds={intervalSeconds}
      message={message}
      onInterval={setIntervalSeconds}
      onMessage={setMessage}
    />,
    <Review
      key="review"
      headingRef={headingRef}
      data={{ kin, splits, amount, verifiers, intervalSeconds, message }}
      onEdit={(s) => goTo(s, "back")}
    />,
    <Success key="success" headingRef={headingRef} onLeave={resetForm} />,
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
                onClick={fillDemo}
                className="-mb-1 inline-flex min-h-11 shrink-0 items-center rounded-full bg-sage px-4 text-sm font-semibold hover:bg-[#e3e6d4]"
              >
                Use demo details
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
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <Button variant="ghost" onClick={handleBack} disabled={saving}>
              <ChevronLeftIcon size={20} /> Back
            </Button>
            {step === REVIEW ? (
              <Button onClick={handleLock} disabled={saving} aria-busy={saving || undefined} size="lg">
                <VaultIcon size={20} /> {saving ? "Locking your vault…" : "Lock my vault"}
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
