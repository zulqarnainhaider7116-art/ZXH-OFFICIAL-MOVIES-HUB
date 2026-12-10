import type { Metadata, Viewport } from "next";
import "../src/styles.css";
import "../src/reference-layout.css";
import "../src/liquid-glass-theme.css";
import "./globals.css";
import "./movibox-reference.css";
import "./movibox-app-rebuild.css";
import "../src/zxh-pixels-glass.css";
import "../src/xurvyna-glass-adapt.css";
import "../movibox/src/index.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://zxh-official-movies-hub.vercel.app"),
  title: {
    default: "XURVYNA — Premium Movies, Series & Live TV",
    template: "%s | XURVYNA",
  },
  description: "Discover movies, series, short dramas and live television in the XURVYNA entertainment experience by ZXH OFFICIAL.",
  applicationName: "XURVYNA",
  manifest: "/manifest.json",
  icons: { icon: ["/favicon.svg", "/favicon.jpg"], apple: "/favicon.jpg" },
  keywords: ["XURVYNA", "ZXH OFFICIAL", "movies", "series", "short drama", "live TV", "entertainment"],
  authors: [{ name: "ZULQARNAIN X HAIDER" }],
  creator: "ZULQARNAIN X HAIDER",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: "XURVYNA — Premium Movies, Series & Live TV",
    description: "Movies, series, short dramas and live TV in one entertainment experience.",
    siteName: "XURVYNA",
  },
  twitter: {
    card: "summary_large_image",
    title: "XURVYNA — Premium Movies, Series & Live TV",
    description: "Movies, series, short dramas and live TV in one entertainment experience.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#08090c",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
