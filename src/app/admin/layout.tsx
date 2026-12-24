import type { Metadata } from "next";
import { Suspense } from "react";
import { brandFont } from "@/styles/fonts";
import "@/styles/globals.css";

// Admin reads the session cookie on every request, so its pages block on
// the server instead of prerendering an instant shell.
export const instant = false;

export const metadata: Metadata = {
  title: "Admin | SAMPLE-Masala Co.",
  robots: { index: false, follow: false },
};

// Admin is English only and sits outside the /en and /hi shop routes.
// Every admin page reads the session cookie at request time, so the pages
// stream in behind this boundary.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={`${brandFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-neutral-50 text-neutral-900">
        <Suspense fallback={<p className="p-4">Loading…</p>}>{children}</Suspense>
      </body>
    </html>
  );
}
