import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book time",
  description:
    "Book tid hos Constance's Hair Art i Stavanger. Velg tjeneste, dato og klokkeslett – enkelt og raskt online.",
  openGraph: {
    title: "Book time | Constance's Hair Art",
    description:
      "Book tid hos Constance's Hair Art i Stavanger. Velg tjeneste, dato og klokkeslett – enkelt og raskt online.",
    images: [{ url: "/frontpage_gallery/anisha1.webp", width: 1200, height: 630 }],
  },
};

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
