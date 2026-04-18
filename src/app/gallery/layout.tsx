import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Galleri",
  description:
    "Se bilder av box braids, knotless braids, cornrows og twists utført av Constance i Stavanger. Bli inspirert til din neste frisyre.",
  openGraph: {
    title: "Galleri | Constance's Hair Art",
    description:
      "Se bilder av box braids, knotless braids, cornrows og twists utført av Constance i Stavanger.",
    images: [{ url: "/frontpage_gallery/anisha1.webp", width: 1200, height: 630 }],
  },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
