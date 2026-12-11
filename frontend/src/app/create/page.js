import Link from "next/link";

// Placeholder until step 4 builds the real create flow.
export const metadata = { title: "Create your vault · inheritKin" };

export default function CreatePage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <h1 className="headline text-4xl">Create your vault</h1>
      <p className="mt-4">This flow is coming next.</p>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center font-semibold text-blue underline">
        Back home
      </Link>
    </main>
  );
}
