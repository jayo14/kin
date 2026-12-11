import { KIN_RELATIONSHIPS } from "@/lib/format";
import { StepHeading, TextField } from "./Field";
import Card from "@/components/ui/Card";
import PersonFields from "./PersonFields";

// Step 1: Who is your next of kin? One person: the vault pays out to one wallet.
export default function StepKin({ headingRef, ownerName, kin, errors, onOwnerName, onPersonChange }) {
  return (
    <div className="space-y-6">
      <div>
        <StepHeading ref={headingRef}>Who is your next of kin?</StepHeading>
        <p className="mt-3 text-lg">The person who receives your money. They need a Solana wallet.</p>
      </div>

      <Card>
        <TextField
          id="owner-name"
          label="Your name"
          hint="Only saved on this device, so your people see who the vault is from."
          value={ownerName}
          onChange={onOwnerName}
          error={errors["owner-name"]}
          autoComplete="name"
        />
      </Card>

      <PersonFields
        prefix="kin"
        index={0}
        title="Your next of kin"
        person={kin}
        errors={errors}
        relationships={KIN_RELATIONSHIPS}
        onChange={(field, value) => onPersonChange(field, value)}
      />
    </div>
  );
}
