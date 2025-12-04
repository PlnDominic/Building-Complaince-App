import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Building Compliance App - BAB Municipal Assembly",
  description: "Building layout compliance checker for Ghana Building Code (GS 1207:2018)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
