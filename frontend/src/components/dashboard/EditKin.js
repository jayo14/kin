import { useState } from "react";
import Button from "@/components/ui/Button";
import { SelectField, TextField, FieldError } from "@/components/create/Field";
import { changeKin } from "@/lib/vault";
import { checkAddress, KIN_RELATIONSHIPS } from "@/lib/format";
import { useLabels } from "./useLabels";

// A form, tucked inside a card, to change who gets the money.
export default function EditKin({ vault, onChange }) {
  const labels = useLabels();
  const current = labels[vault.kin];
  const [name, setName] = useState(current?.name || "");
  const [relationship, setRelationship] = useState(current?.relationship || "");
  const [address, setAddress] = useState(vault.kin);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [saved, setSaved] = useState(false);

  function validate() {
    const found = {};
    if (!name.trim()) found.name = "Please add their name.";
    if (!relationship) found.relationship = "How are they related to you?";
    const wallet = address.trim();
    const addressError = checkAddress(wallet);
    if (addressError) found.address = addressError;
    else if (wallet === vault.owner) found.address = "That is your own wallet. Choose someone else.";
    else if (vault.verifiers.includes(wallet)) found.address = "That wallet is already one of your trusted people.";
    return found;
  }

  async function handleSave() {
    const found = validate();
    setErrors(found);
    setSaved(false);
    if (Object.keys(found).length) return;
    setBusy(true);
    setProblem(null);
    try {
      await changeKin({
        person: { name: name.trim(), relationship, address: address.trim() },
        verifiers: vault.verifiers,
      });
      setSaved(true);
      await onChange();
    } catch (error) {
      setProblem(error);
    }
    setBusy(false);
  }

  return (
    <details className="info-card group rounded-3xl bg-white shadow-soft">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-6 py-4 text-lg font-semibold">
        Change next of kin
        <span className="text-sm font-semibold text-blue">Edit</span>
      </summary>
      <div className="space-y-4 px-6 pb-6">
        <p className="text-ink/80">
          This also stops any request for the money that is in progress. Phantom will ask you to approve it.
        </p>
        <TextField id="edit-kin-name" label="Full name" value={name} onChange={setName} error={errors.name} autoComplete="off" />
        <SelectField
          id="edit-kin-relationship"
          label="Relationship"
          value={relationship}
          onChange={setRelationship}
          options={KIN_RELATIONSHIPS}
          error={errors.relationship}
        />
        <TextField
          id="edit-kin-address"
          label="Wallet address"
          mono
          value={address}
          onChange={setAddress}
          error={errors.address}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <Button onClick={handleSave} disabled={busy}>
          {busy ? "Waiting for Phantom…" : "Save next of kin"}
        </Button>
        <p className="font-semibold" role="status">
          {saved ? "Saved. Your new next of kin is in place." : ""}
        </p>
        {problem && (
          <div role="alert">
            <FieldError message={problem.message} />
            {problem.hint && <p className="mt-1 pl-7 text-sm text-ink/75">{problem.hint}</p>}
          </div>
        )}
      </div>
    </details>
  );
}
