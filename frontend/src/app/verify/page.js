import AppHeader from "@/components/ui/AppHeader";
import VerifyFlow from "@/components/release/VerifyFlow";

export const metadata = { title: "Confirm · inheritKin" };

export default function VerifyPage() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-xl px-5 py-8">
        <VerifyFlow />
      </main>
    </>
  );
}
