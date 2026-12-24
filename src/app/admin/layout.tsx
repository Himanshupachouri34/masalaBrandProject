import type { Metadata } from "next";
import { brandFont } from "@/styles/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Admin | SAMPLE-Masala Co.",
  robots: { index: false, follow: false },
};

// Admin is English only and sits outside the /en and /hi shop routes.
// Sign-in and the editing screens come in F3.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={`${brandFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
