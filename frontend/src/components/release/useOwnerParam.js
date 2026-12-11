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

// Reads ?name=<text> from the page address: the owner's name, if the link has one.
export function useOwnerName() {
  return useSyncExternalStore(
    never,
    () => new URLSearchParams(window.location.search).get("name") || "",
    () => "",
  );
}
