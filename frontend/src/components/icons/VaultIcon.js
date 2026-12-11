import IconBase from "./IconBase";

// A safe seen slightly from the left: the front door with a small dial,
// a spoked wheel handle, two hinges on the right, a side panel and two feet.
export default function VaultIcon({ strokeWidth = 1.5, ...props }) {
  return (
    <IconBase strokeWidth={strokeWidth} {...props}>
      <rect x="7.5" y="3.5" width="13" height="16" rx="1.5" />
      <path d="M7.5 4.5 4 6.5V19l3.5.5" />
      <circle cx="14" cy="7.3" r="1" />
      <circle cx="14" cy="13.6" r="2.5" />
      <path d="M14 9.6v8M10 13.6h8" strokeWidth="1.25" />
      <path d="M20.5 7h1.5v2.5h-1.5M20.5 13.5h1.5V16h-1.5" />
      <path d="M9.5 19.5V21M18.5 19.5V21" />
    </IconBase>
  );
}
