import { Plus_Jakarta_Sans, Fraunces, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// next/font downloads these at build time and serves them from our own
// domain, so the browser never calls Google and nothing shifts on load.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  display: "swap",
  variable: "--font-jakarta",
});

// Accent only: one or two emotional words per screen.
const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false, // only a few words use it, so it shouldn't slow the first paint
  variable: "--font-fraunces",
});

// Wallet addresses, tx hashes and amounts in proof boxes.
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false, // only used deep in the app, never in the first view
  variable: "--font-jetbrains",
});

export const metadata = {
  title: "inheritKin · plan it once, protect them always",
  description:
    "Your money, for your people, no fight. Lock test SOL in a vault, name your next of kin, and check in. Live on Solana devnet.",
};

export const viewport = {
  themeColor: "#FDFDF1",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrains.variable} antialiased`}
    >
      <body className="min-h-dvh bg-ivory text-ink font-sans">
        {/* If JavaScript is off, show scroll-reveal sections straight away. */}
        <noscript>
          <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
