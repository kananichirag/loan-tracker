import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import "./globals.css";

// Inter for body text and every number (it has a proper ₹ sign and even-width digits);
// Plus Jakarta Sans for headings.
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-display", display: "swap", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "Shree Kuber Finance", template: "%s · Shree Kuber Finance" },
  description: "Track customers, loans and EMIs",
  applicationName: "Shree Kuber Finance",
  appleWebApp: { capable: true, title: "Shree Kuber Finance", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/logo.svg", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#15143d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${display.variable}`}>
      <body>
        <ConfirmProvider>{children}</ConfirmProvider>
      </body>
    </html>
  );
}
