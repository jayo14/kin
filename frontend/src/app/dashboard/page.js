import AppHeader from "@/components/ui/AppHeader";
import Dashboard from "@/components/dashboard/Dashboard";

export const metadata = { title: "Your vault · inheritKin" };

// Server Component: sends the header as plain HTML and lets the
// interactive Dashboard (countdown, I'm Alive) run in the browser.
export default function DashboardPage() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-xl px-5 pt-6 pb-16">
        <Dashboard />
      </main>
    </>
  );
}
