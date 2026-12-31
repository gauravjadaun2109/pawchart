import type { Metadata, Viewport } from "next";
import { Noto_Serif, Poppins } from "next/font/google";
import "./globals.css";

const notoSerif = Noto_Serif({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PawChart — Portable Pet Health Records for Owners & Vets",
  description:
    "Unified pet medical records connecting Pawrents (pet parents) and verified Pawctors (veterinary clinics & staff) with consent-based phone lookup, QR Pet Pass, and full audit trails.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#003451" },
    { media: "(prefers-color-scheme: dark)", color: "#081720" },
  ],
};

const THEME_INIT_SCRIPT = `
try {
  var saved = localStorage.getItem("color-scheme");
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta && (saved === "light" || saved === "dark")) {
    meta.content = saved;
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${notoSerif.variable} ${poppins.variable}`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased selection:bg-[#bfe37f]/40 selection:text-[#003451]">
        {children}
      </body>
    </html>
  );
}
