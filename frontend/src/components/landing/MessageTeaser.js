import Reveal from "@/components/ui/Reveal";
import EnvelopeIcon from "@/components/icons/EnvelopeIcon";
import LockIcon from "@/components/icons/LockIcon";

export default function MessageTeaser() {
  return (
    <section aria-labelledby="message-title" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <Reveal className="grid gap-8 rounded-3xl bg-sage p-7 sm:p-12 md:grid-cols-2 md:items-center">
        <div>
          <span className="grid size-12 place-items-center rounded-full bg-white text-blue">
            <EnvelopeIcon />
          </span>
          <h2 id="message-title" className="headline mt-5 text-[clamp(2rem,5vw,3rem)]">
            Message for my kin
          </h2>
          <p className="mt-3 text-lg">Leave a note that only opens after release.</p>
        </div>
        <figure className="rounded-3xl bg-white p-6 shadow-soft">
          <blockquote className="text-lg">&ldquo;Mum, this is for the shop rent. I love you.&rdquo;</blockquote>
          <figcaption className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink/75">
            <LockIcon size={18} /> Unlocks only after release
          </figcaption>
        </figure>
      </Reveal>
    </section>
  );
}
