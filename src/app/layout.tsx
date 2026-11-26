import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "SMS · Student Management System",
  description: "Student Management System for the Registry team",
};

export const viewport: Viewport = {
  themeColor: "#0f0f0f",
  // Lets the mobile bottom navigation pad itself above the home indicator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={manrope.variable + " " + mono.variable}>
      <body>{children}</body>
    </html>
  );
}
