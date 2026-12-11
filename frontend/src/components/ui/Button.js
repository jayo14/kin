import Link from "next/link";

// One pill button for the whole app. Pass `href` to get a link that looks
// like a button (Next.js prefetches it), or leave it out to get a <button>.
//
// variant: "primary" = blue, every main action
//          "alive"   = mint with ink text, only for I'm Alive
//          "outline" = white with an ink border, quiet secondary actions
//          "ghost"   = text only, for Back
// size:    "sm" (44px), "md" (48px) or "lg" (56px). All clear the 44px tap rule.

const VARIANTS = {
  primary: "bg-blue text-white hover:bg-[#08649f]",
  alive: "bg-mint text-ink hover:bg-[#62c8c0]",
  outline: "bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40",
  ghost: "bg-transparent text-ink hover:bg-ink/5",
};

const SIZES = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-12 px-6 text-base",
  lg: "min-h-14 px-8 text-lg",
};

export default function Button({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}) {
  const classes = [
    "btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold",
    "transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  ].join(" ");

  if (href) {
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
