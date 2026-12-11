import Button from "@/components/ui/Button";
import PlusIcon from "@/components/icons/PlusIcon";
import { KIN_RELATIONSHIPS } from "@/lib/format";
import { StepHeading } from "./Field";
import PersonFields from "./PersonFields";
import SplitSummary from "./SplitSummary";

export const MAX_KIN = 4;

// Step 1: Who is your next of kin?
export default function StepKin({ headingRef, kin, splits, errors, onPersonChange, onAdd, onRemove }) {
  return (
    <div className="space-y-6">
      <div>
        <StepHeading ref={headingRef}>Who is your next of kin?</StepHeading>
        <p className="mt-3 text-lg">The people who receive your money. You can add more than one.</p>
      </div>

      {kin.map((person, i) => (
        <PersonFields
          key={i}
          prefix="kin"
          index={i}
          title={kin.length > 1 ? `Person ${i + 1}` : "Your next of kin"}
          person={person}
          errors={errors}
          relationships={KIN_RELATIONSHIPS}
          onChange={(field, value) => onPersonChange(i, field, value)}
          onRemove={i > 0 ? () => onRemove(i) : null}
        />
      ))}

      {kin.length < MAX_KIN && (
        <Button variant="outline" onClick={onAdd}>
          <PlusIcon size={20} /> Add another person
        </Button>
      )}

      <SplitSummary kin={kin} splits={splits} />
    </div>
  );
}
