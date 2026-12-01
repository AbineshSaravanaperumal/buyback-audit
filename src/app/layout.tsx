import type { Metadata } from "next";
import "./globals.css";
import { NavHeader } from "@/components/NavHeader";

export const metadata: Metadata = {
  title: "Buyback Audit",
  description: "Discover where your time and energy leak and get concrete actions.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">
        <NavHeader />
        {children}
      </body>
    </html>
  );
}
