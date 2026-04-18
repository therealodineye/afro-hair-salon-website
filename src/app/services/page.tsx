import Link from "next/link";
import { Clock, ChevronRight, Scissors } from "lucide-react";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tjenester og priser | Constance's Hair Art",
  description:
    "Komplett oversikt over alle tjenester og priser hos Constance's Hair Art i Stavanger. Box braids, knotless braids, cornrows, twists, barnetjenester og vedlikehold.",
};

function formatPrice(min: number, max: number | null) {
  if (!max) return `fra ${min.toLocaleString("nb-NO")} kr`;
  return `${min.toLocaleString("nb-NO")} – ${max.toLocaleString("nb-NO")} kr`;
}

const categoryDescriptions: Record<string, string> = {
  "Box Braids":
    "Individuelle fletter i ulike størrelser. Allsidig beskyttelsesstil som varer lenge og kan styles på mange måter.",
  "Knotless Braids":
    "Knutefrie fletter starter flatt mot hodebunnen — mindre strekk, mer komfort. Ideelt for sensitive hodebunn.",
  Cornrows:
    "Fletter liggende tett inntil hodebunnen i rette eller kreative mønstre. Rask installasjon og klassisk look.",
  Twists:
    "Lette og spenstige twists som gir et avslappet naturlig utseende. Finnes i flere varianter.",
  "Barn (12 år og under)":
    "Alle barnetjenester utføres med ekstra forsiktighet og tålmodighet. Trygge og morsomme stiler for de minste.",
  Vedlikehold:
    "Vedlikeholdstjenester for å ta vare på håret ditt mellom bookinger.",
};

export default async function ServicesPage() {
  const allServices = await prisma.service.findMany({
    orderBy: [{ category: "asc" }, { priceMin: "asc" }],
  });

  // Group by category, preserving a sensible display order
  const categoryOrder = [
    "Box Braids",
    "Knotless Braids",
    "Cornrows",
    "Twists",
    "Barn (12 år og under)",
    "Vedlikehold",
  ];

  const grouped: Record<string, typeof allServices> = {};
  for (const s of allServices) {
    if (!grouped[s.category]) grouped[s.category] = [];
    grouped[s.category].push(s);
  }

  const orderedCategories = [
    ...categoryOrder.filter((c) => grouped[c]),
    ...Object.keys(grouped).filter((c) => !categoryOrder.includes(c)),
  ];

  return (
    <div>
      {/* Hero */}
      <section className="bg-secondary-brown py-20 text-center">
        <div className="max-w-2xl mx-auto px-4">
          <span className="text-xs font-medium text-accent uppercase tracking-widest">
            Tjenester &amp; Priser
          </span>
          <h1 className="font-serif text-5xl font-bold text-white mt-3 mb-4">
            Hva vi tilbyr
          </h1>
          <p className="text-white/70 leading-relaxed">
            Alle priser er startpriser. Endelig pris avhenger av hårlengde,
            tykkelse og stilkompleksitet.
          </p>
        </div>
      </section>

      {/* Quick nav */}
      <section className="bg-white border-b border-secondary-brown/10 sticky top-16 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {orderedCategories.map((cat) => (
              <a
                key={cat}
                href={`#${cat.toLowerCase().replace(/[^a-z]/g, "-")}`}
                className="px-3 py-1.5 text-xs font-medium rounded-full border border-secondary-brown/20 text-foreground/70 hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
              >
                {cat}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Services by category */}
      <section className="max-w-6xl mx-auto px-4 py-16 space-y-16">
        {orderedCategories.map((category) => (
          <div
            key={category}
            id={category.toLowerCase().replace(/[^a-z]/g, "-")}
            className="scroll-mt-28"
          >
            {/* Category header */}
            <div className="flex items-center gap-3 mb-3">
              <Scissors className="w-5 h-5 text-primary flex-shrink-0" />
              <h2 className="font-serif text-3xl font-bold text-secondary-brown">
                {category}
              </h2>
            </div>
            {categoryDescriptions[category] && (
              <p className="text-foreground/60 text-sm mb-6 max-w-2xl">
                {categoryDescriptions[category]}
              </p>
            )}

            {/* Service cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {grouped[category].map((service) => (
                <div
                  key={service.id}
                  className="bg-white border border-secondary-brown/10 rounded-2xl p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
                >
                  <h3 className="font-serif text-lg font-semibold text-secondary-brown mb-1">
                    {service.name}
                  </h3>
                  {service.description && (
                    <p className="text-sm text-foreground/55 leading-relaxed mb-4 flex-1">
                      {service.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t border-secondary-brown/8 mt-auto">
                    <span className="font-bold text-secondary-brown text-sm">
                      {formatPrice(service.priceMin, service.priceMax)}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-foreground/40 bg-secondary-brown/5 px-2 py-1 rounded-full">
                      <Clock className="w-3 h-3" />~{service.duration} min
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Pricing notes */}
      <section className="bg-[#f0ebe3] py-12">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-4">
            Om prisene
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm text-foreground/70 mb-8">
            <div className="bg-white rounded-xl p-4">
              <p className="font-semibold text-secondary-brown mb-1">
                Startpris
              </p>
              <p>
                Prisene varierer etter hårlengde, tykkelse og stilkompleksitet.
              </p>
            </div>
            <div className="bg-white rounded-xl p-4">
              <p className="font-semibold text-secondary-brown mb-1">
                Extensions
              </p>
              <p>
                Noen stiler krever extensions. Kan kjøpes hos oss eller tas med
                av kunden.
              </p>
            </div>
            <div className="bg-white rounded-xl p-4">
              <p className="font-semibold text-secondary-brown mb-1">
                Betaling
              </p>
              <p>Vi tar kort, kontant og Vipps.</p>
            </div>
          </div>
          <Link
            href="/booking"
            className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-8 py-3.5 rounded-full hover:bg-primary-dark transition-colors"
          >
            Book din time nå
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
