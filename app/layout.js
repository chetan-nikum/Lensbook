import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import Nav from "@/components/Nav";
import { themeScript } from "@/components/ThemeToggle";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(site),
  title: { default: "Lensbook · Book photographers for events", template: "%s · Lensbook" },
  description: "Browse photographer portfolios, compare packages, check availability and book a photographer for your wedding, portrait session, concert or corporate event.",
  openGraph: { siteName: "Lensbook", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2e9" },
    { media: "(prefers-color-scheme: dark)", color: "#151412" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#content" className="skip">Skip to content</a>
        <Nav />
        <main id="content">{children}</main>
        <footer className="footer">
          <span>Lensbook · Photography booking platform</span>
          <span>Demo profiles use credited stock photos from Pexels. Payments are recorded manually or simulated; no real money moves.</span>
        </footer>
      </body>
    </html>
  );
}
