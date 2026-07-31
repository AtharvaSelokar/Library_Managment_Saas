import type { Metadata } from "next";
import "./globals.css";
import { LibraryProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Laxmi Narayan Study Center",
  description: "Library seat booking system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-slate-50 text-slate-900">
      <body className="bg-slate-50 text-slate-900">
        <LibraryProvider>{children}</LibraryProvider>
      </body>
    </html>
  );
}