import { StepHeading } from "./Field";
import PersonFields from "./PersonFields";

// Step 3: Who can confirm? Exactly three trusted people.
export default function StepVerifiers({ headingRef, verifiers, errors, onPersonChange }) {
  return (
    <div className="space-y-6">
      <div>
        <StepHeading ref={headingRef}>Who can confirm?</StepHeading>
        <p className="mt-3 text-lg">2 of these 3 must confirm before anything is released.</p>
        <p className="mt-1 text-ink/75">They can confirm, but they can never move or receive your money.</p>
      </div>

      {verifiers.map((person, i) => (
        <PersonFields
          key={i}
          prefix="verifier"
          index={i}
          title={`Trusted person ${i + 1}`}
          person={person}
          errors={errors}
          onChange={(field, value) => onPersonChange(i, field, value)}
        />
      ))}
    </div>
  );
}
