import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Folio — A journal of ideas and craft",
    template: "%s · Folio",
  },
  description:
    "An independent editorial blog about ideas, craft, technology, and the quiet work of making things worth reading.",
  applicationName: "Folio",
  authors: [{ name: "Folio" }],
  creator: "Folio",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Folio",
    title: "Folio — A journal of ideas and craft",
    description:
      "An independent editorial blog about ideas, craft, technology, and the quiet work of making things worth reading.",
    images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "Folio journal" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Folio — A journal of ideas and craft",
    description:
      "An independent editorial blog about ideas, craft, technology, and the quiet work of making things worth reading.",
    images: ["/og-default.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f3" },
    { media: "(prefers-color-scheme: dark)", color: "#211e1b" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
