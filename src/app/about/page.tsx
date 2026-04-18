import { Heart, Award, MapPin, Star, Users, Leaf } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Om Constance | Constance's Hair Art",
  description:
    "Les om Constances reise fra Zambia til Stavanger, hennes 20 år med erfaring og lidenskap for afrikansk hårstyling.",
};

const ARRIVAL_YEAR = 2017;

export default function AboutPage() {
  const yearsInStavanger = new Date().getFullYear() - ARRIVAL_YEAR;
  return (
    <div>
      {/* Hero */}
      <section className="relative bg-secondary-brown py-24 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1589710751893-f9a6770ad71b?w=1400&q=80')",
          }}
        />
        <div className="relative max-w-3xl mx-auto px-4 text-center">
          <span className="text-xs font-medium text-accent uppercase tracking-widest">
            Min historie
          </span>
          <h1 className="font-serif text-5xl md:text-6xl font-bold text-white mt-3 mb-5">
            Fra Zambia til Stavanger
          </h1>
          <p className="text-white/70 text-lg leading-relaxed">
            En reise på tvers av to kontinenter, tre tiår og utallige frisyrer —
            alt drevet av én lidenskap.
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-start">
          {/* Image */}
          <div className="sticky top-24">
            <div
              className="rounded-2xl aspect-[3/4] bg-cover bg-center bg-secondary-brown/20 shadow-lg"
              style={{
                backgroundImage:
                  "url('connie_17_mai.jpg')",
              }}
            />
            <div className="mt-6 flex items-center gap-3 justify-center">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-accent text-accent" />
              ))}
              <span className="text-sm font-medium text-secondary-brown">
                5/5 stjerner på Google og Facebook
              </span>
            </div>
          </div>

          {/* Text */}
          <div className="space-y-8 text-foreground/70 leading-relaxed">
            <div>
              <h2 className="font-serif text-3xl font-bold text-secondary-brown mb-4">
                Røttene
              </h2>
              <p>
                Constance ble født og oppvokst i Kitwe, Zambia. Constance er utdannet Radiograf, og har jobbet som Radiograf ved sykehus i Zambia, men så lenge hun
                kan huske har hun sittet mellom beina til sin mor og bestemor
                mens de flettet hår og fortalte historier. Hårstyling var ikke
                bare kunst — det var en måte å bygge fellesskap, feire
                identitet og pleie selvtillit. Hårkunsten ble fort hennes store hobby og lidenskap. Hun lærte seg teknikker som cornrows, box braids, twists og mer, og begynte å style venner og familie på fritiden. Det var ikke lenge før hun innså at dette var mer enn en hobby.
              </p>
            </div>

            <div>
              <h2 className="font-serif text-3xl font-bold text-secondary-brown mb-4">
                Den profesjonelle reisen
              </h2>
              <p className="mb-4">
                Med over 20 år bak seg på salonger i Zambia, og Europa, har Constance mestret de fleste afrikanske
                hårteknikker. Hun har jobbet med kunder fra alle bakgrunner og
                tilpasset seg ulike hårtyper, teksturer og ønsker.
              </p>
              <p>
                Hennes styrke ligger ikke bare i teknikken, men i evnen til å
                lytte. Hvert hode er unikt. Hvert besøk er en samtale.
              </p>
            </div>

            <div>
              <h2 className="font-serif text-3xl font-bold text-secondary-brown mb-4">
                Stavanger | Hennes nye hjem
              </h2>
              <p className="mb-4">
                For {yearsInStavanger} år siden landet Constance i Stavanger med lidenskat og kjærlighet for sitt nye hjem, én
                koffert og en plan. I dag er hun en institusjon i det lokale
                hårmiljøet. Kunder reiser fra Bergen, Oslo og Haugesund for å
                la henne style og flette håret sitt.
              </p>
              <p>
                Målet er alltid det samme: at du forlater salongen med mer
                selvtillit enn du kom med.
              </p>
            </div>

            <div>
              <h2 className="font-serif text-3xl font-bold text-secondary-brown mb-4">
                Filosofien
              </h2>
              <p>
                Constance er opptatt av håretes helse fremfor alt. Hun bruker
                bare produkter som styrker og beskytter håret, og hun nekter å
                flette for stramt. &quot;Beskyttende stil skal faktisk beskytte&quot;,
                er mantraet hennes.
              </p>
            </div>

            <blockquote className="border-l-4 border-primary pl-6 py-2 italic text-secondary-brown font-serif text-xl">
              &quot;Håret ditt er din krone — jeg hjelper deg å bære den med
              stolthet.&quot;
              <footer className="text-sm font-sans font-medium text-foreground/50 mt-2 not-italic">
                — Constance
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-[#f0ebe3] py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="font-serif text-4xl font-bold text-secondary-brown text-center mb-12">
            Verdiene bak arbeidet
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Heart,
                title: "Omsorg",
                desc: "Hvert hode behandles med samme kjærlighet og oppmerksomhet.",
              },
              {
                icon: Award,
                title: "Kvalitet",
                desc: "20 år med erfaring og stolthet i hvert eneste flette.",
              },
              {
                icon: Leaf,
                title: "Hårens helse",
                desc: "Beskyttende stiler som faktisk beskytter — ingen kompromisser.",
              },
              {
                icon: Users,
                title: "Fellesskap",
                desc: "Hjemme hos henne er et trygt rom for alle, uansett bakgrunn.",
              },
            ].map((v) => (
              <div
                key={v.title}
                className="bg-white rounded-2xl p-6 text-center shadow-sm"
              >
                <v.icon className="w-8 h-8 text-primary mx-auto mb-3" />
                <h3 className="font-serif text-lg font-bold text-secondary-brown mb-2">
                  {v.title}
                </h3>
                <p className="text-sm text-foreground/60 leading-relaxed">
                  {v.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-8">
          <h2 className="font-serif text-4xl font-bold text-secondary-brown mb-3">
            Du finner meg i Kvernevik, Stavanger
          </h2>
          <div className="flex items-center justify-center gap-2 text-foreground/60">
            <MapPin className="w-4 h-4 text-primary" />
            <span>Kvernevik, Stavanger, Norge</span>
          </div>
        </div>
        <div className="rounded-2xl overflow-hidden border border-secondary-brown/10 shadow-md">
          <iframe
            src="https://maps.google.com/maps?q=Constance+Hair+Art,+Stavanger,+Norway&output=embed"
            width="100%"
            height="400"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary py-16 text-center">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className="font-serif text-4xl font-bold text-white mb-4">
            La hun ta vare på håret ditt
          </h2>
          <p className="text-white/80 mb-8">
            Book en tid og opplev den Afro-skandinaviske forskjellen.
          </p>
          <Link
            href="/booking"
            className="bg-white text-primary font-semibold px-10 py-4 rounded-full hover:bg-white/90 transition-colors inline-block"
          >
            Book din time
          </Link>
        </div>
      </section>
    </div>
  );
}
