import AppHeader from "@/components/ui/AppHeader";

// Placeholder until step 6 builds the real release screen.
export const metadata = { title: "Released · inheritKin" };

export default function ReleasePage() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="headline text-4xl">No check-in was received.</h1>
        <p className="mt-4">The release screen is coming next.</p>
      </main>
    </>
  );
}
