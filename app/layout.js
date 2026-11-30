import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata = {
  title: "Lensbook · Book photographers for events",
  description: "Browse portfolios, compare packages, pick a date and pay online.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Nav />
        <main>{children}</main>
        <footer className="footer">
          <span>Lensbook · Photography booking platform</span>
          <span>Demo project. Payments are simulated.</span>
        </footer>
      </body>
    </html>
  );
}
