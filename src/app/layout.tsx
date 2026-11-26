import type { Metadata, Viewport } from "next";
import { Google_Sans, Google_Sans_Code } from "next/font/google";
import "./globals.css";

const sans = Google_Sans({
  subsets: ["latin"],
  variable: "--font-google-sans",
  // Next has no metrics for Google Sans to size a fallback font.
  adjustFontFallback: false,
});
const mono = Google_Sans_Code({
  subsets: ["latin"],
  variable: "--font-google-sans-code",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "SMS · Student Management System",
  description: "Student Management System for the Registry team",
};

export const viewport: Viewport = {
  themeColor: "#f7f5f1",
  // Lets the mobile bottom navigation pad itself above the home indicator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={sans.variable + " " + mono.variable}>
      <body>{children}</body>
    </html>
  );
}
