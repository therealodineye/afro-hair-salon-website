"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/", label: "Hjem" },
  { href: "/about", label: "Om Constance" },
  { href: "/services", label: "Tjenester" },
  // { href: "/gallery", label: "Galleri" }, // TODO: uncomment when gallery is ready
  { href: "/contact", label: "Kontakt" },
  { href: "/booking", label: "Book time", cta: true },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={`sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-secondary-brown/10 transition-all duration-500 ${
        scrolled ? "shadow-md" : "shadow-none"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center flex-shrink-0 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hair-art-logo2.png"
            alt="Constance's Hair Art"
            className={`w-auto transition-all duration-500 ${
              scrolled ? "h-[60px]" : "h-[108px]"
            }`}
            onError={(e) => {
              e.currentTarget.style.display = "none";
              const fallback = e.currentTarget.nextElementSibling as HTMLElement;
              if (fallback) fallback.style.display = "inline";
            }}
          />
          <span className="font-serif text-lg font-bold text-secondary-brown tracking-wide" style={{ display: "none" }}>
            Constance&apos;s Hair Art
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {links.map((l) =>
            l.cta ? (
              <Link
                key={l.href}
                href={l.href}
                className="bg-primary text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-primary-dark transition-colors"
              >
                {l.label}
              </Link>
            ) : (
              <Link
                key={l.href}
                href={l.href}
                className={`text-sm font-medium transition-colors relative ${
                  isActive(l.href)
                    ? "text-primary"
                    : "text-foreground/70 hover:text-primary"
                }`}
              >
                {l.label}
                {isActive(l.href) && (
                  <span className="absolute -bottom-[1.15rem] left-0 right-0 h-0.5 bg-primary rounded-full" />
                )}
              </Link>
            )
          )}
        </nav>

        {/* Mobile toggle */}
        <button
          className="md:hidden p-2 text-foreground"
          onClick={() => setOpen(!open)}
          aria-label="Åpne meny"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-background border-t border-secondary-brown/10 px-4 pb-4">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`block py-3 text-sm font-medium border-b border-secondary-brown/5 last:border-0 ${
                l.cta
                  ? "text-primary font-semibold"
                  : isActive(l.href)
                  ? "text-primary font-semibold"
                  : "text-foreground/80"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
