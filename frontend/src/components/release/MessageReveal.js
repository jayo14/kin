import EnvelopeIllustration from "@/components/illustrations/EnvelopeIllustration";

// The message for my kin, delivered: the letter rises out of the envelope,
// then the note unfolds on a sage card below.
export default function MessageReveal({ message }) {
  if (!message) return null;
  return (
    <section aria-labelledby="message-title" className="message-reveal text-center">
      <EnvelopeIllustration className="mx-auto h-auto w-36" />
      <h2 id="message-title" className="mt-4 text-lg font-semibold">
        Your message was delivered:
      </h2>
      <blockquote className="message-note mx-auto mt-3 max-w-md rounded-3xl bg-sage px-6 py-5 text-left text-xl">
        &ldquo;{message}&rdquo;
      </blockquote>
    </section>
  );
}
