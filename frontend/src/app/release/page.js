import AppHeader from "@/components/ui/AppHeader";
import ReleaseSequence from "@/components/release/ReleaseSequence";

export const metadata = { title: "Released · inheritKin" };

// Server Component: the header is plain HTML; the release story itself
// (ReleaseSequence) plays in the browser.
export default function ReleasePage() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-xl px-5 pt-6 pb-16">
        <ReleaseSequence />
      </main>
    </>
  );
}
