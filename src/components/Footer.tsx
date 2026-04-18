import Link from "next/link";
import { MapPin, Star, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-secondary-brown text-white/80 pt-12 pb-6">
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Brand */}
        <div>
          <div className="mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hair-art-logo2.png"
              alt="Constance's Hair Art"
              className="h-20 w-auto object-contain"
            />
          </div>
          <p className="text-sm leading-relaxed text-white/60">
            Afro-skandinavisk hårstyling. 20 år med global erfaring, forankret i
            Stavanger.
          </p>
          <div className="flex items-center gap-1 mt-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-accent text-accent" />
            ))}
            <span className="ml-2 text-xs text-white/60">
              5/5 stjerner på Google &amp; Facebook
            </span>
          </div>
        </div>

        {/* Links */}
        <div>
          <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">
            Navigasjon
          </h4>
          <ul className="space-y-2 text-sm">
            {[
              { href: "/", label: "Hjem" },
              { href: "/about", label: "Om Constance" },
              { href: "/gallery", label: "Galleri" },
              { href: "/booking", label: "Book time" },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-accent transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">
            Finn oss
          </h4>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
              <span>Stavanger, Norge</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-accent flex-shrink-0" />
              <Link href="/contact" className="hover:text-accent transition-colors">
                Send oss en melding
              </Link>
            </li>
            <li className="flex items-center gap-2">
              <Link
                href="/booking"
                className="bg-accent/20 hover:bg-accent/30 text-accent text-xs font-semibold px-3 py-1.5 rounded-full transition-colors"
              >
                Book time online
              </Link>
            </li>
          </ul>
          <p className="text-xs text-white/50 mt-4">Man – Lør: 09:00 – 18:00</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 mt-10 pt-6 border-t border-white/10 text-xs text-white/40 flex flex-col sm:flex-row justify-between gap-2">
        <span>© {new Date().getFullYear()} Constance&apos;s Hair Art. Alle rettigheter forbeholdt.</span>
        <Link href="/admin" className="hover:text-white/60 transition-colors">
          Admin
        </Link>
      </div>
    </footer>
  );
}
