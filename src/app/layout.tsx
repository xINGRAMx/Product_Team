import "@fontsource-variable/inter";
import "@fontsource-variable/oxanium";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Product Team",
  description: "Talk to a Product Manager who runs a team of AI agents.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
