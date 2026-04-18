import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kontakt",
  description:
    "Ta kontakt med Constance's Hair Art i Stavanger. Send melding, finn oss på kart eller ring oss direkte.",
  openGraph: {
    title: "Kontakt | Constance's Hair Art",
    description:
      "Ta kontakt med Constance's Hair Art i Stavanger. Send melding, finn oss på kart eller ring oss direkte.",
    images: [{ url: "/frontpage_gallery/anisha1.webp", width: 1200, height: 630 }],
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
