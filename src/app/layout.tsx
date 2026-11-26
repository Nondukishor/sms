import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Registry",
  description: "Student management system for the Registry team",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="font-sans">
      <body>{children}</body>
    </html>
  );
}
