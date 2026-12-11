import AppHeader from "@/components/ui/AppHeader";
import CreateFlow from "@/components/create/CreateFlow";

export const metadata = { title: "Create your vault · inheritKin" };

// The page itself is a Server Component: it sends the header as plain HTML
// and hands the interactive form (CreateFlow) to the browser.
export default function CreatePage() {
  return (
    <>
      <AppHeader />
      <main>
        <CreateFlow />
      </main>
    </>
  );
}
