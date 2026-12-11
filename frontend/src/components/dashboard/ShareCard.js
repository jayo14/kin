import { useState } from "react";
import Card from "@/components/ui/Card";
import { reminderUrl } from "@/lib/vault";
import { useLabels } from "./useLabels";

// A link that copies to the clipboard.
function CopyLink({ label, path }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(`${window.location.origin}${path}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-full bg-sage px-5 text-left font-semibold hover:bg-[#e3e6d4]"
    >
      {label}
      <span className="text-sm text-blue" aria-live="polite">
        {copied ? "Copied" : "Copy link"}
      </span>
    </button>
  );
}

// Links to send to the people in the vault, plus the calendar reminder.
export default function ShareCard({ vault }) {
  const reminder = reminderUrl(vault.owner);
  const labels = useLabels();
  // The name rides along in the link, so the other person sees who it is from.
  const name = labels[vault.owner]?.name;
  const link = (page) => `/${page}?owner=${vault.owner}${name ? `&name=${encodeURIComponent(name)}` : ""}`;

  return (
    <Card as="section" aria-labelledby="share-title">
      <h2 id="share-title" className="text-lg font-semibold">
        Share with your people
      </h2>
      <p className="mt-1 text-ink/80">They open these links with their own wallet.</p>
      <div className="mt-4 space-y-3">
        <CopyLink label="For your next of kin" path={link("release")} />
        <CopyLink label="For your trusted people" path={link("verify")} />
        {reminder && (
          <a
            href={reminder}
            download
            className="flex min-h-11 items-center rounded-full px-5 font-semibold text-blue underline underline-offset-4"
          >
            Add a check-in reminder to my calendar
          </a>
        )}
      </div>
    </Card>
  );
}
