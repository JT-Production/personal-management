import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "daylist — Make space for what matters",
  description: "A calmer way to organize your day and focus on what matters.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
