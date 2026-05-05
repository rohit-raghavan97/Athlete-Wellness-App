import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Athlete Wellness Monitor",
  description: "MVP wellness monitoring for athletes and coaches"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
