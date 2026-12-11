import { useState } from "react";
import { getLabels } from "@/lib/vault";

// The names saved on this device for wallet addresses: { address: { name, relationship } }.
// Only used after the vault has loaded in the browser, so reading localStorage here is safe.
export function useLabels() {
  const [labels] = useState(getLabels);
  return labels;
}
