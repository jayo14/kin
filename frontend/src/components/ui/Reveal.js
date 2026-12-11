// Wrap any section: it fades in and slides up 24px as it enters the screen.
// `delay` (ms) staggers items in a row. With reduced motion it simply shows.
//
// This is a plain Server Component: it only adds the "reveal" class.
// One small client component, <RevealObserver />, watches every .reveal
// element on the page and adds "is-visible". One watcher for the whole page
// means less JavaScript for the browser to start up than one per section.
export default function Reveal({ as: Tag = "div", delay = 0, className = "", children }) {
  return (
    <Tag
      className={`reveal ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
