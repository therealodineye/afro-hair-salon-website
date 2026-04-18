"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle, Loader2, MapPin, Clock, Phone } from "lucide-react";
import Link from "next/link";

const schema = z.object({
  name: z.string().min(2, "Navn må ha minst 2 tegn"),
  email: z.string().email("Ugyldig e-postadresse"),
  phone: z.string().max(30).optional(),
  message: z.string().min(10, "Meldingen er for kort").max(2000),
});

type FormData = z.infer<typeof schema>;

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        const err = await res.json();
        setServerError(err.error ?? "Noe gikk galt. Prøv igjen.");
      }
    } catch {
      setServerError("Noe gikk galt. Prøv igjen.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="bg-secondary-brown py-20 text-center">
        <div className="max-w-2xl mx-auto px-4">
          <span className="text-xs font-medium text-accent uppercase tracking-widest">
            Kontakt
          </span>
          <h1 className="font-serif text-5xl font-bold text-white mt-3 mb-4">
            Ta kontakt
          </h1>
          <p className="text-white/70">
            Spørsmål om tjenester, priser eller bestilling? Vi svarer raskt.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-16 grid grid-cols-1 md:grid-cols-5 gap-12">
        {/* Info panel */}
        <div className="md:col-span-2 space-y-8">
          <div>
            <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-5">
              Finn oss
            </h2>
            <ul className="space-y-4 text-sm text-foreground/70">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Stavanger, Norge</p>
                  <p className="text-foreground/50 text-xs mt-0.5">
                    Nøyaktig adresse oppgis ved booking
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Åpningstider</p>
                  <p>Mandag – Lørdag: 09:00 – 18:00</p>
                  <p>Søndag: Stengt</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Telefon</p>
                  <p>939 58 246 eller 917 57 387</p>
                  <p className="text-foreground/50 text-xs mt-1">
                    E-post: constancehairandthere@gmail.com
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="bg-[#f0ebe3] rounded-2xl p-5">
            <p className="text-sm font-semibold text-secondary-brown mb-2">
              Ønsker du heller å booke direkte?
            </p>
            <p className="text-xs text-foreground/60 mb-4">
              Bruk vår online booking — velg tjeneste, dato og tid på under 2 minutter.
            </p>
            <Link
              href="/booking"
              className="inline-block bg-primary text-white text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-primary-dark transition-colors"
            >
              Book time nå
            </Link>
          </div>

          <div className="bg-[#f0ebe3] rounded-2xl p-5">
            <p className="text-sm font-semibold text-secondary-brown mb-2">
              Vil du chatte?
            </p>
            <p className="text-xs text-foreground/60">
              Chatboten vår (nede til høyre) svarer umiddelbart på spørsmål om
              priser, tjenester og åpningstider — og kan koble deg videre til
              Constance om du trenger det.
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="md:col-span-3">
          {submitted ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
              <CheckCircle className="w-14 h-14 text-secondary-green mx-auto mb-4" />
              <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-2">
                Takk for henvendelsen!
              </h2>
              <p className="text-foreground/60 mb-6">
                Vi har mottatt meldingen din og svarer deg så snart som mulig.
                Sjekk gjerne innboksen din for en bekreftelse.
              </p>
              <Link
                href="/"
                className="text-primary font-semibold hover:underline text-sm"
              >
                Tilbake til forsiden
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-6">
                Send oss en melding
              </h2>

              <div>
                <label className="text-sm font-medium text-foreground/80 block mb-1">
                  Fullt navn *
                </label>
                <input
                  {...register("name")}
                  className="w-full border border-secondary-brown/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                  placeholder="Ditt navn"
                />
                {errors.name && (
                  <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-foreground/80 block mb-1">
                  E-post *
                </label>
                <input
                  {...register("email")}
                  type="email"
                  className="w-full border border-secondary-brown/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                  placeholder="din@email.no"
                />
                {errors.email && (
                  <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-foreground/80 block mb-1">
                  Telefon <span className="text-foreground/40">(valgfritt)</span>
                </label>
                <input
                  {...register("phone")}
                  type="tel"
                  className="w-full border border-secondary-brown/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                  placeholder="+47 900 00 000"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-foreground/80 block mb-1">
                  Melding *
                </label>
                <textarea
                  {...register("message")}
                  rows={5}
                  className="w-full border border-secondary-brown/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors resize-none"
                  placeholder="Beskriv gjerne hva du lurer på, hvilken tjeneste du er interessert i, eller noe annet vi bør vite."
                />
                {errors.message && (
                  <p className="text-xs text-red-500 mt-1">{errors.message.message}</p>
                )}
              </div>

              {serverError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600">
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-white py-4 rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "Sender..." : "Send melding"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
