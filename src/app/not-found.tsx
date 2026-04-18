import Link from "next/link";
import { Scissors } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <Scissors className="w-14 h-14 text-primary/30 mx-auto mb-6" />
        <h1 className="font-serif text-6xl font-bold text-secondary-brown mb-3">404</h1>
        <h2 className="font-serif text-2xl font-semibold text-secondary-brown mb-4">
          Siden ble ikke funnet
        </h2>
        <p className="text-foreground/60 mb-8">
          Siden du leter etter eksisterer ikke, eller har blitt flyttet.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="bg-primary text-white px-6 py-3 rounded-full font-semibold hover:bg-primary-dark transition-colors"
          >
            Tilbake til forsiden
          </Link>
          <Link
            href="/booking"
            className="border border-primary text-primary px-6 py-3 rounded-full font-semibold hover:bg-primary/5 transition-colors"
          >
            Book time
          </Link>
        </div>
      </div>
    </div>
  );
}
