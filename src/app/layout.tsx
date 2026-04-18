import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SessionProvider from "@/components/SessionProvider";
import ChatWidgetConditional from "@/components/ChatWidgetConditional";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });

const SITE_URL = "https://constancehairart.com";

export const metadata: Metadata = {
  title: {
    default: "Constance's Hair Art | Frisør Stavanger",
    template: "%s | Constance's Hair Art",
  },
  description:
    "Profesjonell afrikansk hårstyling i Stavanger. Box braids, knotless braids, cornrows og twists. Book time online. 20 års erfaring. 5/5 stjerner.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    type: "website",
    locale: "nb_NO",
    url: SITE_URL,
    siteName: "Constance's Hair Art",
    title: "Constance's Hair Art | Frisør Stavanger",
    description:
      "Afro-skandinavisk hårstyling i Stavanger. Book tid online – box braids, cornrows, twists og mer.",
    images: [
      {
        url: "/frontpage_gallery/anisha1.webp",
        width: 1200,
        height: 630,
        alt: "Constance's Hair Art – afrikansk hårstyling i Stavanger",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Constance's Hair Art",
    description: "Premium afrikansk hårstyling i Stavanger. Book tid online.",
    images: ["/frontpage_gallery/anisha1.webp"],
  },
  alternates: {
    canonical: SITE_URL,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "HairSalon",
  name: "Constance's Hair Art",
  description:
    "Premium Afro-Scandinavian hair styling in Stavanger. Box braids, cornrows, twists and more.",
  url: SITE_URL,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Stavanger",
    addressCountry: "NO",
  },
  openingHours: "Mo-Sa 09:00-18:00",
  priceRange: "300–3500 NOK",
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "5",
    bestRating: "5",
    ratingCount: "1",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nb">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${inter.variable} ${playfair.variable} font-sans antialiased flex flex-col min-h-screen bg-background text-foreground`}
      >
        <SessionProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
          <Footer />
          <ChatWidgetConditional />
        </SessionProvider>
      </body>
    </html>
  );
}
