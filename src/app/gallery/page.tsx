"use client";

import { useState } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

const images = [
  {
    src: "https://images.unsplash.com/photo-1627384113710-424c9181ebbb?w=800&q=80",
    alt: "Knotless box braids",
    category: "Knotless Braids",
  },
  {
    src: "https://images.unsplash.com/photo-1589710751893-f9a6770ad71b?w=800&q=80",
    alt: "Afrikansk hår salon",
    category: "Cornrows",
  },
  {
    src: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80",
    alt: "Hår styling",
    category: "Box Braids",
  },
  {
    src: "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=800&q=80",
    alt: "Flettede frisyrer",
    category: "Twists",
  },
  {
    src: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=800&q=80",
    alt: "Braids",
    category: "Box Braids",
  },
  {
    src: "https://images.unsplash.com/photo-1605980776566-0486c3ac7617?w=800&q=80",
    alt: "Cornrows flette",
    category: "Cornrows",
  },
  {
    src: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&q=80",
    alt: "Naturlig hår",
    category: "Knotless Braids",
  },
  {
    src: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=800&q=80",
    alt: "Senegalese twists",
    category: "Twists",
  },
  {
    src: "https://images.unsplash.com/photo-1526045612212-70caf35c14df?w=800&q=80",
    alt: "Frisørsalong",
    category: "Salon",
  },
  {
    src: "https://images.unsplash.com/photo-1610705267928-1b9f2fa7f1c5?w=800&q=80",
    alt: "Afro hår",
    category: "Box Braids",
  },
  {
    src: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=800&q=80",
    alt: "Fletter close-up",
    category: "Knotless Braids",
  },
  {
    src: "https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=800&q=80",
    alt: "Skjønnhetsbehandling",
    category: "Salon",
  },
];

const categories = ["Alle", ...Array.from(new Set(images.map((i) => i.category)))];

export default function GalleryPage() {
  const [activeCategory, setActiveCategory] = useState("Alle");
  const [lightbox, setLightbox] = useState<number | null>(null);

  const filtered =
    activeCategory === "Alle"
      ? images
      : images.filter((i) => i.category === activeCategory);

  const openLightbox = (index: number) => setLightbox(index);
  const closeLightbox = () => setLightbox(null);
  const prev = () =>
    setLightbox((p) => (p === null ? null : (p - 1 + filtered.length) % filtered.length));
  const next = () =>
    setLightbox((p) => (p === null ? null : (p + 1) % filtered.length));

  return (
    <div>
      {/* Hero */}
      <section className="bg-secondary-brown py-20 text-center">
        <div className="max-w-2xl mx-auto px-4">
          <span className="text-xs font-medium text-accent uppercase tracking-widest">
            Portefølje
          </span>
          <h1 className="font-serif text-5xl font-bold text-white mt-3 mb-4">
            Galleri
          </h1>
          <p className="text-white/70">
            En kikk inn i Constances arbeid — hvert bilde forteller historien
            om stolthet, presisjon og omsorg.
          </p>
        </div>
      </section>

      {/* Filter */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-wrap gap-2 justify-center">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-primary text-white"
                  : "bg-white border border-secondary-brown/20 text-foreground/70 hover:border-primary hover:text-primary"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Masonry Grid */}
      <section className="max-w-6xl mx-auto px-4 pb-20">
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
          {filtered.map((img, idx) => (
            <div
              key={img.src}
              className="break-inside-avoid cursor-pointer group relative overflow-hidden rounded-xl"
              onClick={() => openLightbox(idx)}
            >
              <div className="relative">
                <Image
                  src={img.src}
                  alt={img.alt}
                  width={400}
                  height={500}
                  className="w-full h-auto object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-secondary-brown/0 group-hover:bg-secondary-brown/30 transition-colors duration-300 flex items-end p-3">
                  <span className="text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 px-2 py-1 rounded-full">
                    {img.category}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <button
            className="absolute top-4 right-4 text-white/80 hover:text-white"
            onClick={closeLightbox}
          >
            <X className="w-8 h-8" />
          </button>
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white"
            onClick={(e) => { e.stopPropagation(); prev(); }}
          >
            <ChevronLeft className="w-10 h-10" />
          </button>
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white"
            onClick={(e) => { e.stopPropagation(); next(); }}
          >
            <ChevronRight className="w-10 h-10" />
          </button>
          <div
            className="max-w-3xl max-h-[85vh] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={filtered[lightbox].src}
              alt={filtered[lightbox].alt}
              width={900}
              height={900}
              className="max-h-[85vh] w-auto object-contain rounded-lg"
            />
            <p className="text-center text-white/60 text-sm mt-3">
              {filtered[lightbox].category} — {filtered[lightbox].alt}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
