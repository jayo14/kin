import { useSyncExternalStore } from "react";

const never = () => () => {};

// Reads ?owner=<address> from the page address. null while the page is being
// prebuilt (on the server), then the address, or "" when it is missing.
export function useOwnerParam() {
  return useSyncExternalStore(
    never,
    () => new URLSearchParams(window.location.search).get("owner") || "",
    () => null,
  );
}
