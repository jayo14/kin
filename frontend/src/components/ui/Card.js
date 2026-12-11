// A rounded card. tone sets the background; `lift` adds the hover lift.
//
// tone: "white" (default) | "sage" (soft) | "deep" (dark green, white text)
// as:   the HTML tag to render, e.g. "li", "section", "article"

const TONES = {
  white: "bg-white text-ink",
  sage: "bg-sage text-ink",
  deep: "bg-deep text-white",
};

export default function Card({ as: Tag = "div", tone = "white", lift = false, className = "", children, ...rest }) {
  const classes = [
    "relative rounded-3xl p-6 shadow-soft",
    TONES[tone],
    lift ? "card-lift" : "",
    className,
  ].join(" ");

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
