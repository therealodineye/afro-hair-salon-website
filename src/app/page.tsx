import Link from "next/link";
import HeroVideo from "@/components/HeroVideo";
import GalleryGrid from "@/components/GalleryGrid";
import prisma from "@/lib/prisma";
import {
  Star,
  Award,
  Clock,
  ChevronRight,
  Scissors,
  Heart,
  MapPin,
  Phone,
} from "lucide-react";

function IconInstagram({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
    </svg>
  );
}

function IconFacebook({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
    </svg>
  );
}

// Prevent static rendering at build time — this page reads from the database
export const dynamic = "force-dynamic";

async function getFeaturedServices() {
  const services = await prisma.service.findMany({
    where: {
      category: { in: ["Knotless Braids", "Box Braids", "Cornrows"] },
    },
    orderBy: [{ category: "asc" }, { priceMin: "asc" }],
    take: 6,
  });
  return services;
}

function formatPrice(min: number, max: number | null) {
  if (!max) return `fra ${min.toLocaleString("nb-NO")} kr`;
  return `${min.toLocaleString("nb-NO")} – ${max.toLocaleString("nb-NO")} kr`;
}

const GALLERY_IMAGES = [
  { id: "1",  src: "/frontpage_gallery/anisha1.webp",       caption: "Box Braids" },
  { id: "2",  src: "/frontpage_gallery/girl_colorful1.webp", caption: "Knotless Braids" },
  { id: "3",  src: "/frontpage_gallery/long_cornrows.webp",  caption: "Cornrows" },
  { id: "4",  src: "/frontpage_gallery/anisha2.webp",        caption: "Senegalese Twists" },
  { id: "5",  src: "/frontpage_gallery/girl1.webp",          caption: "Goddess Braids" },
  { id: "6",  src: "/frontpage_gallery/twist2.webp",         caption: "Twists" },
  { id: "7",  src: "/frontpage_gallery/girl_colorful2.webp", caption: "Knotless Braids" },
  { id: "8",  src: "/frontpage_gallery/long_cornrows2.webp", caption: "Cornrows" },
  { id: "9",  src: "/frontpage_gallery/anisha3.webp",        caption: "Box Braids" },
  { id: "10", src: "/frontpage_gallery/braids_boy.webp",     caption: "Kids Braids" },
  { id: "11", src: "/frontpage_gallery/boy1.webp",           caption: "Kids Cornrows" },
  { id: "12", src: "/frontpage_gallery/braids_pattern.webp", caption: "Braid Detail" },
];

export default async function HomePage() {
  const featured = await getFeaturedServices();

  return (
    <div>
      {/* Hero — aspect-video makes the hero exactly 16:9; video fits with zero cropping at any width */}
      <section className="relative bg-[#534336] overflow-hidden w-full aspect-video min-h-[420px] flex items-end">
        <HeroVideo />
        <div className="absolute inset-0 bg-gradient-to-b from-[#534336]/40 via-transparent to-[#534336]/90" />

        <div className="relative w-full max-w-6xl mx-auto px-4 pb-10 md:pb-16 text-center">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/booking"
              className="bg-primary hover:bg-primary-dark text-white font-semibold px-9 py-4 rounded-full transition-all text-base shadow-lg hover:shadow-primary/30 hover:scale-105"
            >
              Book time nå
            </Link>
            {/* <Link href="/gallery" ...>Se galleriet</Link> — uncomment when gallery is ready */}
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="bg-primary text-white">
        <div className="max-w-6xl mx-auto px-4 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="flex items-center justify-center gap-3">
            <Award className="w-5 h-5 text-white/70" />
            <span className="font-medium text-sm">20 år erfaring</span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-white" />
              ))}
            </div>
            <span className="font-medium text-sm">5/5 stjerner</span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Clock className="w-5 h-5 text-white/70" />
            <span className="font-medium text-sm">Man–Lør 09:00–18:00</span>
          </div>
        </div>
      </section>

      {/* Featured services */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="font-serif text-4xl font-bold text-secondary-brown mb-3">
            Populære tjenester
          </h2>
          <p className="text-foreground/60 max-w-xl mx-auto">
            Håndlaget med omsorg og presisjon. Alle priser inkluderer
            profesjonell behandling og stelling av håret ditt.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((service) => (
            <div
              key={service.id}
              className="bg-white border border-secondary-brown/10 rounded-2xl p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group border-l-4 border-l-primary/30 hover:border-l-primary"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="inline-block bg-primary/8 text-primary text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full mb-2">
                    {service.category}
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-secondary-brown">
                    {service.name}
                  </h3>
                </div>
                <Scissors className="w-5 h-5 text-secondary-brown/20 group-hover:text-primary transition-colors mt-1 flex-shrink-0" />
              </div>
              {service.description && (
                <p className="text-sm text-foreground/60 mb-4 leading-relaxed">
                  {service.description}
                </p>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-secondary-brown/8">
                <span className="font-bold text-secondary-brown">
                  {formatPrice(service.priceMin, service.priceMax)}
                </span>
                <span className="text-xs text-foreground/40 bg-secondary-brown/5 px-2 py-1 rounded-full">
                  ~{service.duration} min
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="text-center mt-10">
          <Link
            href="/booking"
            className="inline-flex items-center gap-2 text-primary font-semibold hover:underline"
          >
            Se alle tjenester og book nå
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* About teaser */}
      <section className="bg-[#f0ebe3] py-20">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="rounded-2xl overflow-hidden aspect-[4/5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/woman_braids_transparent12.png"
              alt="Hårstyling"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <span className="text-xs font-medium text-primary uppercase tracking-wider">
              Om Constance
            </span>
            <h2 className="font-serif text-4xl font-bold text-secondary-brown mt-2 mb-5">
              20 år. To kontinenter. Én lidenskap.
            </h2>
            <p className="text-foreground/70 leading-relaxed mb-4">
              Constance ble født og oppvokst i Zambia, der hun lærte kunsten å
              flette hår fra sin mor og bestemor. Med 20 år bak seg på salonger
              i Europa og Afrika, bosatte hun seg i Stavanger for 9 år siden.
            </p>
            <p className="text-foreground/70 leading-relaxed mb-7">
              I dag kombinerer hun afrikansk tradisjon med skandinavisk
              presisjon — og resultatet taler for seg selv: 5/5 stjerner fra
              Stavanger-kunder som kommer tilbake gang på gang.
            </p>
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-primary" />
              <span className="text-sm text-foreground/60 italic">
                &quot;Håret ditt er din krone — jeg hjelper deg å bære den med stolthet.&quot;
              </span>
            </div>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 mt-7 text-primary font-semibold hover:underline"
            >
              Les hennes historie
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="font-serif text-4xl font-bold text-secondary-brown mb-3">
            Hva kundene sier
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: "Amara O.",
              text: "Constance er uten tvil den beste i Stavanger! Knotless braids sitter perfekt, og hun er så omtenksom med håret mitt.",
            },
            {
              name: "Silje R.",
              text: "Fantastisk resultat. Jeg bestilte cornrows for første gang og følte meg i trygge hender hele veien. Blir absolutt tilbake!",
            },
            {
              name: "Fatou D.",
              text: "Har vært hos mange frisører, men ingen kan matche Constances teknikk og tålmodighet. 5 stjerner er ikke nok!",
            },
          ].map((review) => (
            <div
              key={review.name}
              className="bg-white border border-secondary-brown/10 rounded-2xl p-7 relative hover:shadow-md transition-shadow"
            >
              <span className="absolute top-5 right-6 font-serif text-6xl text-primary/10 leading-none select-none">
                &ldquo;
              </span>
              <div className="flex gap-0.5 mb-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-accent text-accent" />
                ))}
              </div>
              <p className="text-sm text-foreground/70 leading-relaxed mb-5 relative z-10">
                {review.text}
              </p>
              <div className="flex items-center gap-3 pt-4 border-t border-secondary-brown/8">
                <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary font-bold text-xs">
                    {review.name.charAt(0)}
                  </span>
                </div>
                <span className="text-sm font-semibold text-secondary-brown">
                  {review.name}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="text-center mt-8">
          <a
            href="https://www.google.com/maps/search/Constance's+Hair+Art+Stavanger"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-foreground/50 hover:text-primary transition-colors"
          >
            <Star className="w-3.5 h-3.5 fill-accent text-accent" />
            Les alle anmeldelser på Google
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* ── Photo gallery ───────────────────────────────────────────────── */}
      <section className="py-20 bg-[#1a0f07]">
        <div className="max-w-6xl mx-auto px-4">

          {/* Instagram profile link */}
          <div className="flex justify-center mb-10">
            <a
              href="https://www.instagram.com/constancehairart"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-full pl-1.5 pr-5 py-1.5 transition-all duration-300"
            >
              {/* Instagram gradient avatar circle */}
              <span className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600">
                <IconInstagram className="w-4 h-4 text-white" />
              </span>
              <span className="text-white/70 group-hover:text-white text-sm font-medium tracking-wide transition-colors">
                @constancehairart
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white/60 transition-colors" />
            </a>
          </div>

          {/* Photo grid with lightbox */}
          <GalleryGrid images={GALLERY_IMAGES} />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="https://www.instagram.com/constancehairart"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 bg-gradient-to-r from-amber-800 to-amber-600 hover:from-amber-700 hover:to-amber-500 text-white font-semibold px-8 py-3.5 rounded-full transition-all duration-300 hover:scale-105 shadow-lg shadow-amber-900/40"
            >
              <IconInstagram className="w-4 h-4" />
              Følg @constancehairart
            </a>
            <a
              href="https://www.facebook.com/constancehairandthere/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 border border-white/20 hover:border-white/40 text-white/70 hover:text-white font-medium px-8 py-3.5 rounded-full transition-all duration-300 backdrop-blur-sm"
            >
              <IconFacebook className="w-4 h-4" />
              Facebook-side
            </a>
          </div>
        </div>
      </section>

      {/* ── Find us — Map + Info ─────────────────────────────────────────── */}
      <section className="bg-[#f5f0e8] py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="text-xs font-medium text-primary uppercase tracking-wider">
              Finn oss
            </span>
            <h2 className="font-serif text-4xl font-bold text-secondary-brown mt-2">
              Besøk oss i Stavanger
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-stretch">
            {/* Info card */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              {/* Opening hours */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-secondary-brown/8">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-primary" />
                  <h3 className="font-serif font-semibold text-secondary-brown text-lg">
                    Åpningstider
                  </h3>
                </div>
                <div className="space-y-2 text-sm">
                  {[
                    ["Mandag – Fredag", "09:00 – 18:00"],
                    ["Lørdag", "09:00 – 18:00"],
                    ["Søndag", "Stengt"],
                  ].map(([day, hours]) => (
                    <div key={day} className="flex justify-between items-center">
                      <span className="text-foreground/60">{day}</span>
                      <span
                        className={`font-medium ${
                          hours === "Stengt"
                            ? "text-foreground/30"
                            : "text-secondary-brown"
                        }`}
                      >
                        {hours}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Location + social */}
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-secondary-brown/8 flex-1">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="w-5 h-5 text-primary" />
                  <h3 className="font-serif font-semibold text-secondary-brown text-lg">
                    Kontakt
                  </h3>
                </div>
                <div className="space-y-3 text-sm">
                  <p className="text-foreground/70">Stavanger, Norge</p>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Kontaktskjema
                  </Link>
                  <div className="pt-2 flex flex-col gap-2">
                    <a
                      href="https://www.instagram.com/constancehairart"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-foreground/60 hover:text-primary transition-colors text-xs"
                    >
                      <IconInstagram className="w-3.5 h-3.5" />
                      @constancehairart
                    </a>
                    <a
                      href="https://www.facebook.com/constancehairandthere/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-foreground/60 hover:text-primary transition-colors text-xs"
                    >
                      <IconFacebook className="w-3.5 h-3.5" />
                      Constance Hair &amp; There
                    </a>
                  </div>
                </div>
              </div>

              <Link
                href="/booking"
                className="bg-primary hover:bg-primary-dark text-white font-semibold px-6 py-4 rounded-2xl transition-colors text-center text-sm shadow-md"
              >
                Book tid nå →
              </Link>
            </div>

            {/* Google Maps */}
            <div className="lg:col-span-3 rounded-2xl overflow-hidden shadow-xl border border-secondary-brown/10 min-h-[380px]">
              <iframe
                src="https://maps.google.com/maps?q=Constance+Hair+Art+Stavanger&output=embed&hl=no"
                width="100%"
                height="100%"
                style={{ border: 0, minHeight: "380px" }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Constance Hair Art – kart"
              />
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary py-16 text-center">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className="font-serif text-4xl font-bold text-white mb-4">
            Klar for en forvandling?
          </h2>
          <p className="text-white/70 mb-8">
            Book din time på nett — enkelt, raskt og uten venteliste-stress.
          </p>
          <Link
            href="/booking"
            className="bg-white hover:bg-white/90 text-primary font-semibold px-10 py-4 rounded-full transition-colors inline-block"
          >
            Book din time
          </Link>
        </div>
      </section>
    </div>
  );
}
