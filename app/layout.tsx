import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Hanken_Grotesk, Caveat } from "next/font/google";
import { SITE } from "@/app/constants/content";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-hanken",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-caveat",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: SITE.title,
  description: SITE.description,
  keywords: [
    "Ekshvak Malladi",
    "Full-Stack Developer",
    "AI Automation",
    "n8n",
    "Voice Agent",
    "React",
    "Next.js",
    "Python",
    "SAP ABAP Cloud",
    "Vijayawada",
  ],
  authors: [{ name: SITE.name }],
  openGraph: {
    type: "website",
    title: SITE.title,
    description: SITE.description,
    siteName: SITE.name,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#111111",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: SITE.name,
    jobTitle: "Full-Stack & AI Automation Developer",
    email: `mailto:${SITE.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Vijayawada",
      addressCountry: "IN",
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "NRI Institute of Technology",
    },
    sameAs: [
      "https://www.linkedin.com/in/ekshvaksaim/",
      "https://github.com/MESSK29",
      "https://leetcode.com/u/ekshvaksaim/",
    ],
  };

  return (
    <html
      lang="en"
      data-theme="night"
      className={`${bodoni.variable} ${hanken.variable} ${caveat.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-[var(--bg-primary)] text-cream font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
