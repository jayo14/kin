// Throwaway devnet wallets for trying the app. They hold only test SOL (for
// fees). Their keys are NOT in this repo: the person who made them keeps them
// and imports them into Phantom to act as the kin or a trusted person.
export const DEMO_KIN = {
  name: "Stephanie",
  relationship: "Sister",
  address: "BLELWTzHYMV87VWwacc6rEUSNS58jYSepi7oYyvfqHqP",
};

export const DEMO_VERIFIERS = [
  { name: "Trusted person 1", relationship: "Friend", address: "EAgcjXiDJpyuZ9SaoGyFjvUNtBoAExtyhPHg1EzC1pyy" },
  { name: "Trusted person 2", relationship: "Cousin", address: "BFUPxpPyn2CqfdocBWUr1JVkPNsR1kvqEgoB7h76hJXD" },
  { name: "Trusted person 3", relationship: "Neighbour", address: "BR9j9V4WQvs5NqF9icgDPs131La7PdN2JbWYrrw2kWLi" },
];
