# inheritKin frontend: project notes

## What we are building

inheritKin is a hackathon project: a crypto inheritance vault. The user locks test SOL (Solana devnet) in a vault, names their next of kin, picks trusted people to confirm, and checks in with an "I'm Alive" button. If they stop checking in and 2 of 3 trusted people confirm, the money goes to their kin automatically.

- Tagline: plan it once · protect them always
- Pitch line: Your money, for your people, no fight.
- Positioning: "Sarcophagus does files. GoodTrust does documents. Trust & Will does paper. inheritKin does the money, automatically."

Frontend only. The Solana program (`contracts/`), its TypeScript SDK (`contracts/sdk`) and the read-only API (`backend/`) are built by a teammate. Every blockchain call goes through `frontend/src/lib/vault.js`; the Phantom wallet is in `frontend/src/lib/wallet.js`.

The topic is death, but the app must feel warm, calm, safe and human. Never a dark crypto page, a bank statement or a funeral home.

## Where code lives

- All app code is in `frontend/`. Do not create files outside `frontend/` other than this file.
- Run every command from inside `frontend/` (`cd frontend && pnpm dev`).
- `frontend/AGENTS.md` is written by Next.js: this Next.js version has breaking changes. Read `frontend/node_modules/next/dist/docs/` before using an API you are unsure of.

## Tech stack (do not change)

- Next.js (App Router), JavaScript (not TypeScript), Tailwind CSS v4 (tokens in `src/app/globals.css` under `@theme`)
- pnpm only. Never npm or yarn; never commit `package-lock.json` or `yarn.lock`.
- No UI component libraries, no animation libraries, no icon packages, no date libraries, no lodash.
- Fonts via `next/font/google` only, `display: "swap"`, latin subset:
  - Plus Jakarta Sans 400/600/800 for everything (`font-sans`)
  - Fraunces Italic, one weight, accent only, one or two emotional words per screen (`font-accent`)
  - JetBrains Mono 400 for addresses, tx hashes, amounts in proof boxes (`font-mono`)

## Speed rules

Target Lighthouse mobile 95+ for Performance, Accessibility and Best Practices.

- Server Components by default. `"use client"` only for: I'm Alive button, countdown and demo timer, create-flow stepper, scroll-reveal wrapper, marquee pause control, wallet pill. Keep them small and at the bottom of the tree.
- Put a short comment above every `"use client"` explaining why it needs the browser (the user is learning Next.js).
- All images are SVG (no PNG/JPG/WebP). Icons are hand-written inline SVG components in `src/components/icons/` using `currentColor`. Each SVG under 4 KB, with width and height set.
- Favicon: `src/app/icon.svg`. No external scripts, analytics or embeds.
- Use `Intl.NumberFormat` and plain Date maths. Statically render the landing page. Prefetch `/create` with `next/link`.
- Animate only transform and opacity. Run `pnpm build` at the end and fix every warning.

## Brand

| Token | Hex | Use | Text on top |
|---|---|---|---|
| mint | #6ED3CB | Highlights only: I'm Alive, marker stripe, badges, dots, progress fill, one accent letter on dark band | ink only |
| blue | #0A72B5 | Every main button and link, "Kin" in wordmark, logo dots | white |
| ivory | #FDFDF1 | Background everywhere, hero included (never plain white) | ink |
| sage | #EEF0E2 | Soft cards, chips, message-for-my-kin box | ink |
| deep | #0C2B26 | Dark band, status card, footer, favicon background | white |
| ink | #13181A | Headlines and body | n/a |

- Never mint as text on ivory/white. Never mint as a full-width section background. Never red. Never black page backgrounds.
- Marker stripe: `background: linear-gradient(transparent 60%, var(--mint) 60%)` (utility class `marker`).
- Headlines: Jakarta 800, `-0.03em`, landing size `clamp(2.75rem, 7vw, 5.5rem)`. Body 16–18px, line-height 1.6. Labels/buttons 600.
- Cards `rounded-3xl`; buttons, chips, nav `rounded-full`. Soft shadow `0 12px 32px -14px rgba(12,43,38,0.25)` (`shadow-soft`).
- Landing page: Wealth by Clay treatment. App screens: Trust & Will simple. Take style only; never copy their logos, illustrations or text.

### Logo

Shield outline with a tree inside: one trunk, three branches ending in round dots (one per person protected). Outline and tree ink, dots blue. Wordmark "inherit" ink + "Kin" blue, Jakarta 800, tight. Files in `frontend/public/brand/`: `logo.svg`, `logo-compact.svg`, `mark.svg`, `mark-on-deep.svg`. React version: `src/components/brand/Logo.js`.

## Motion

All motion inside `@media (prefers-reduced-motion: no-preference)`; marquee stops when reduced motion is on.

- Scroll reveal: fade + slide up 24px, IntersectionObserver threshold 0.15, once.
- Floating cards on dark band: bob 6px over 6s ease-in-out, out of step.
- Marquee: ivory, ink text, mint ✦, pure CSS, duplicated content, pauses on hover, with a pause button.
- Card hover: lift 4px, deeper shadow, 200ms ease-out.
- Create flow steps slide horizontally. I'm Alive: scale 0.96, ripple, self-drawing checkmark.

## Words

| Say | Never |
|---|---|
| Vault | contract, sarcophagus |
| Your next of kin | beneficiary |
| I'm Alive | rewrap, heartbeat tx |
| Released to Mum | resurrection, unwrap |
| Trusted people | oracle, multisig signers |
| Message for my kin | n/a |

Never in visible UI text: dead, death, die, grave, coffin, skull, "dead man's switch", testator, probate, executor, embalmer, corpse, "trustless inheritance protocol".

## Pages (build order)

1. `/` landing (Clay style)
2. `/create` 4 steps, one question per screen, then review, success, redirect to `/dashboard`. One next of kin (the program has no percentage split).
3. `/dashboard` status card, I'm Alive, countdown, cards. For a short demo pick "Demo: every minute" when creating the vault.
4. `/release` gentle release sequence, payout, real before/after balances, proof box

## Data layer

`src/lib/vault.js` is the only file that talks to the chain. It uses `@kin/sdk` against the `kin` program on Solana devnet, signed by the user's Phantom wallet (`src/lib/wallet.js`). Money is test SOL: the program holds native SOL, so USDC is not supported. The Solana code is loaded with `import()` so pages that never touch the chain stay light.

Functions: `createVault`, `getVault`, `checkIn`, `addFunds`, `withdrawFunds`, `requestRelease`, `confirmRelease`, `releaseFunds`, `getActivity`. Every error is turned into a plain sentence (with a hint) by the SDK's `friendlyError`.

The program has one next of kin, three trusted people, no message and no percentage split. Names and relationships are kept only on the device (localStorage), because the chain stores wallet addresses only.

Config (all optional, see `frontend/.env.example`): `NEXT_PUBLIC_SOLANA_RPC_URL`, `NEXT_PUBLIC_KIN_PROGRAM_ID` (use a copy you deployed yourself), `NEXT_PUBLIC_KIN_API_URL` (activity and calendar reminder).

Pages: `/release?owner=<address>` is for the next of kin (ask for and collect the money) and `/verify?owner=<address>` is for a trusted person (confirm). The owner copies both links from the dashboard.

## Accessibility

Tap targets ≥ 44×44px. Focus ring: 2px blue outline, offset 2px. Countdown/status `aria-live="polite"`. Every field has a real `<label>`. Decorative SVGs `aria-hidden="true"`; the logo has `role="img"` and a `<title>`.

Mobile first: design at 375px, then scale up.

## Authorship (strict)

Never add AI attribution anywhere in this project: no `Co-Authored-By` or session trailers in commit messages, no "Generated with…" lines in pull requests or GitHub comments, and no mention of an AI assistant in code comments. Commits are authored by the user, never by an assistant identity.

## How to work with the user

They are learning Next.js. Build in order and stop after each step with a 3-line summary. Keep code simple and readable; clarity over cleverness.
