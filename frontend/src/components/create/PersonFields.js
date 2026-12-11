import Card from "@/components/ui/Card";
import { TextField, SelectField } from "./Field";
import TrashIcon from "@/components/icons/TrashIcon";

// Name, relationship and wallet for one person, on a white card.
// `prefix` keeps ids unique: "kin-0-name", "verifier-2-address"...
// Pass `relationships` for a dropdown, or leave it out for a text box.
export default function PersonFields({ prefix, index, title, person, errors, onChange, onRemove, relationships }) {
  const id = (field) => `${prefix}-${index}-${field}`;

  return (
    <Card as="fieldset">
      {/* A legend must be the first thing in a fieldset; float makes it behave like a normal block */}
      <legend className="float-left min-h-11 pr-28 pt-1.5 text-lg font-semibold">{title}</legend>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-5 right-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-sage"
        >
          <TrashIcon size={18} /> Remove<span className="sr-only"> {title}</span>
        </button>
      )}
      <div className="clear-both space-y-4 pt-3">
      <TextField
        id={id("name")}
        label="Full name"
        value={person.name}
        onChange={(v) => onChange("name", v)}
        error={errors[id("name")]}
        autoComplete="off"
      />
      {relationships ? (
        <SelectField
          id={id("relationship")}
          label="Relationship"
          value={person.relationship}
          onChange={(v) => onChange("relationship", v)}
          options={relationships}
          error={errors[id("relationship")]}
        />
      ) : (
        <TextField
          id={id("relationship")}
          label="Relationship"
          placeholder="e.g. Friend, Pastor, Cousin"
          value={person.relationship}
          onChange={(v) => onChange("relationship", v)}
          error={errors[id("relationship")]}
          autoComplete="off"
        />
      )}
      <TextField
        id={id("address")}
        label="Wallet address"
        placeholder="Solana wallet address"
        mono
        value={person.address}
        onChange={(v) => onChange("address", v)}
        error={errors[id("address")]}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      </div>
    </Card>
  );
}
