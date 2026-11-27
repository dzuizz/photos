import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${site.photographer} — Photographs`,
    template: `%s — ${site.brand}`,
  },
  description: `Landscapes, life on the street, and the natural world. Photographs by ${site.photographer}.`,
  authors: [{ name: site.photographer }],
  keywords: [
    "photography",
    "portfolio",
    "landscape",
    "street photography",
    "nature",
    site.photographer,
  ],
  openGraph: {
    title: `${site.photographer} — Photographs`,
    description:
      "Landscapes, life on the street, and the natural world. A collection of photographs.",
    type: "website",
  },
};
export const viewport: Viewport = { themeColor: "#f7f7f5" };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
