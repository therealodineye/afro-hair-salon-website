"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  format,
  startOfToday,
  isSameDay,
  getDay,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isBefore,
} from "date-fns";
import { nb } from "date-fns/locale";
import { ChevronLeft, ChevronRight, CheckCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

// Types
interface Service {
  id: string;
  category: string;
  name: string;
  priceMin: number;
  priceMax: number | null;
  duration: number;
  description: string | null;
}

const contactSchema = z.object({
  clientName: z.string().min(2, "Navn må ha minst 2 tegn"),
  clientEmail: z.string().email("Ugyldig e-postadresse"),
  clientPhone: z.string().min(5, "Ugyldig telefonnummer"),
  notes: z.string().optional(),
});

type ContactForm = z.infer<typeof contactSchema>;

function formatPrice(min: number, max: number | null) {
  if (!max) return `fra ${min.toLocaleString("nb-NO")} kr`;
  return `${min.toLocaleString("nb-NO")} – ${max.toLocaleString("nb-NO")} kr`;
}

// Step indicator
function StepIndicator({ step }: { step: number }) {
  const steps = ["Velg tjeneste", "Velg tid", "Kontaktinfo"];
  return (
    <div className="flex items-center justify-center gap-0 mb-10">
      {steps.map((label, i) => {
        const idx = i + 1;
        const active = step === idx;
        const done = step > idx;
        return (
          <div key={label} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  done
                    ? "bg-secondary-green text-white"
                    : active
                    ? "bg-primary text-white"
                    : "bg-secondary-brown/10 text-foreground/40"
                }`}
              >
                {done ? <CheckCircle className="w-5 h-5" /> : idx}
              </div>
              <span
                className={`text-xs mt-1 font-medium ${
                  active ? "text-primary" : "text-foreground/40"
                }`}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`h-0.5 w-16 mx-2 mb-4 transition-colors ${
                  step > idx ? "bg-secondary-green" : "bg-secondary-brown/10"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// Calendar Component
const MAX_MONTHS_AHEAD = 3;

function Calendar({
  selectedDate,
  onSelect,
}: {
  selectedDate: Date | null;
  onSelect: (date: Date) => void;
}) {
  const [viewMonth, setViewMonth] = useState(startOfMonth(startOfToday()));
  const today = startOfToday();
  const maxMonth = startOfMonth(addMonths(today, MAX_MONTHS_AHEAD));

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 1 }),
  });

  const isDisabled = (day: Date) => {
    const dow = getDay(day);
    return dow === 0 || isBefore(day, today) || !isBefore(day, addMonths(today, MAX_MONTHS_AHEAD + 1));
  };

  return (
    <div className="bg-white rounded-xl border border-secondary-brown/10 p-4">
      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setViewMonth((m) => subMonths(m, 1))}
          className="p-1 hover:text-primary transition-colors disabled:opacity-30"
          disabled={viewMonth <= startOfMonth(today)}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-semibold text-secondary-brown capitalize">
          {format(viewMonth, "MMMM yyyy", { locale: nb })}
        </span>
        <button
          onClick={() => setViewMonth((m) => addMonths(m, 1))}
          className="p-1 hover:text-primary transition-colors disabled:opacity-30"
          disabled={viewMonth >= maxMonth}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      {/* Day headers */}
      <div className="grid grid-cols-7 mb-2">
        {["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"].map((d) => (
          <div
            key={d}
            className="text-center text-xs font-medium text-foreground/40 py-1"
          >
            {d}
          </div>
        ))}
      </div>
      {/* Days */}
      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day) => {
          const disabled = isDisabled(day);
          const isToday = isSameDay(day, today);
          const isSelected = selectedDate && isSameDay(day, selectedDate);
          const inMonth =
            day.getMonth() === viewMonth.getMonth();

          return (
            <button
              key={day.toISOString()}
              disabled={disabled || !inMonth}
              onClick={() => onSelect(day)}
              className={`aspect-square text-sm rounded-lg transition-colors ${
                !inMonth
                  ? "text-foreground/20 cursor-default"
                  : isSelected
                  ? "bg-primary text-white font-semibold"
                  : isToday
                  ? "bg-primary/10 text-primary font-semibold hover:bg-primary/20"
                  : disabled
                  ? "text-foreground/20 cursor-not-allowed line-through"
                  : "hover:bg-primary/10 text-foreground"
              }`}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function BookingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [services, setServices] = useState<Record<string, Service[]>>({});
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [servicesError, setServicesError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactForm>({ resolver: zodResolver(contactSchema) });

  // Load services
  useEffect(() => {
    fetch("/api/services")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load");
        return r.json();
      })
      .then((d) => setServices(d.grouped))
      .catch(() => setServicesError(true));
  }, []);

  // Load slots when date or service changes — send plain YYYY-MM-DD (no timezone ambiguity)
  useEffect(() => {
    if (!selectedDate || !selectedService) return;
    setLoadingSlots(true);
    setSlots([]);
    setSelectedSlot(null);
    const dateParam = format(selectedDate, "yyyy-MM-dd");
    fetch(`/api/availability?date=${dateParam}&serviceId=${selectedService.id}`)
      .then((r) => r.json())
      .then((d) => setSlots(d.slots ?? []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [selectedDate, selectedService]);

  const onSubmit = async (data: ContactForm) => {
    if (!selectedService || !selectedSlot) return;
    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        serviceId: selectedService.id,
        date: selectedSlot,
      }),
    });

    setSubmitting(false);
    if (res.ok) {
      setSuccess(true);
    } else {
      const err = await res.json();
      setError(err.error ?? "Noe gikk galt. Prøv igjen.");
    }
  };

  if (success) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <CheckCircle className="w-16 h-16 text-secondary-green mx-auto mb-4" />
          <h2 className="font-serif text-3xl font-bold text-secondary-brown mb-3">
            Booking mottatt!
          </h2>
          <p className="text-foreground/70 mb-2">
            Vi bekrefter timen din snart. Sjekk innboksen din for detaljer.
          </p>
          <p className="text-sm text-foreground/50">
            {selectedService?.name} —{" "}
            {selectedSlot &&
              format(new Date(selectedSlot), "EEEE d. MMMM 'kl.' HH:mm", {
                locale: nb,
                timeZone: "Europe/Oslo",
              } as Parameters<typeof format>[2])}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <div className="text-center mb-10">
        <span className="text-xs font-medium text-primary uppercase tracking-widest">
          Bestilling
        </span>
        <h1 className="font-serif text-4xl font-bold text-secondary-brown mt-2">
          Book din time
        </h1>
        <p className="text-foreground/60 mt-2">
          Enkelt, raskt og uten ring-for-å-bestille.
        </p>
      </div>

      <StepIndicator step={step} />

      {/* Step 1: Service */}
      {step === 1 && (
        <div>
          <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-6">
            Velg tjeneste
          </h2>
          {servicesError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-600 mb-6">
              Kunne ikke laste tjenester. Prøv å laste siden på nytt.
            </div>
          )}
          {Object.entries(services).map(([category, items]) => (
            <div key={category} className="mb-6">
              <h3 className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">
                {category}
              </h3>
              <div className="space-y-2">
                {items.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedService(s)}
                    className={`w-full text-left rounded-xl border p-4 transition-all ${
                      selectedService?.id === s.id
                        ? "border-primary bg-primary/5"
                        : "border-secondary-brown/10 bg-white hover:border-primary/40"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-secondary-brown">
                          {s.name}
                        </p>
                        {s.description && (
                          <p className="text-xs text-foreground/50 mt-0.5">
                            {s.description}
                          </p>
                        )}
                      </div>
                      <div className="text-right flex-shrink-0 ml-4">
                        <p className="text-sm font-semibold text-secondary-brown">
                          {formatPrice(s.priceMin, s.priceMax)}
                        </p>
                        <p className="text-xs text-foreground/40">
                          ~{s.duration} min
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-3 mt-4">
            <button
              disabled={!selectedService}
              onClick={() => setStep(2)}
              className="flex-1 bg-primary text-white py-4 rounded-xl font-semibold disabled:opacity-40 hover:bg-primary-dark transition-colors"
            >
              Neste: Velg tid
            </button>
            <button
              onClick={() => router.push("/")}
              className="flex-1 border border-secondary-brown/20 text-foreground/70 py-4 rounded-xl font-semibold hover:border-secondary-brown/40 hover:text-foreground transition-colors"
            >
              Avbryt
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Date & Time */}
      {step === 2 && (
        <div>
          <button
            onClick={() => setStep(1)}
            className="flex items-center gap-1 text-sm text-foreground/60 hover:text-primary mb-6"
          >
            <ChevronLeft className="w-4 h-4" /> Tilbake
          </button>
          <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-2">
            Velg dato og tid
          </h2>
          <p className="text-sm text-foreground/50 mb-6">
            Valgt tjeneste:{" "}
            <strong className="text-secondary-brown">
              {selectedService?.name}
            </strong>{" "}
            (~{selectedService?.duration} min)
          </p>

          <Calendar selectedDate={selectedDate} onSelect={setSelectedDate} />

          {selectedDate && (
            <div className="mt-6">
              <p className="text-sm font-medium text-secondary-brown mb-3 capitalize">
                Ledige tider —{" "}
                {format(selectedDate, "EEEE d. MMMM", { locale: nb })}
              </p>
              {loadingSlots ? (
                <div className="flex items-center gap-2 text-foreground/50">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Laster tider...</span>
                </div>
              ) : slots.length === 0 ? (
                <p className="text-sm text-foreground/50">
                  Ingen ledige tider denne dagen. Prøv en annen dato.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        selectedSlot === slot
                          ? "bg-primary text-white"
                          : "bg-white border border-secondary-brown/15 hover:border-primary hover:text-primary"
                      }`}
                    >
                      {format(new Date(slot), "HH:mm")}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 mt-8">
            <button
              disabled={!selectedSlot}
              onClick={() => setStep(3)}
              className="flex-1 bg-primary text-white py-4 rounded-xl font-semibold disabled:opacity-40 hover:bg-primary-dark transition-colors"
            >
              Neste: Kontaktinfo
            </button>
            <button
              onClick={() => router.push("/")}
              className="flex-1 border border-secondary-brown/20 text-foreground/70 py-4 rounded-xl font-semibold hover:border-secondary-brown/40 hover:text-foreground transition-colors"
            >
              Avbryt
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Contact */}
      {step === 3 && (
        <form onSubmit={handleSubmit(onSubmit)}>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="flex items-center gap-1 text-sm text-foreground/60 hover:text-primary mb-6"
          >
            <ChevronLeft className="w-4 h-4" /> Tilbake
          </button>
          <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-2">
            Din kontaktinfo
          </h2>

          {/* Summary */}
          <div className="bg-[#f0ebe3] rounded-xl p-4 mb-6 text-sm">
            <p>
              <strong>Tjeneste:</strong> {selectedService?.name}
            </p>
            <p>
              <strong>Tid:</strong>{" "}
              {selectedSlot &&
                format(
                  new Date(selectedSlot),
                  "EEEE d. MMMM 'kl.' HH:mm",
                  { locale: nb }
                )}
            </p>
            <p>
              <strong>Pris:</strong>{" "}
              {selectedService &&
                formatPrice(selectedService.priceMin, selectedService.priceMax)}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground/80 block mb-1">
                Fullt navn *
              </label>
              <input
                {...register("clientName")}
                className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
                placeholder="Ditt navn"
              />
              {errors.clientName && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.clientName.message}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-foreground/80 block mb-1">
                E-post *
              </label>
              <input
                {...register("clientEmail")}
                type="email"
                className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
                placeholder="din@email.no"
              />
              {errors.clientEmail && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.clientEmail.message}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-foreground/80 block mb-1">
                Telefon *
              </label>
              <input
                {...register("clientPhone")}
                type="tel"
                className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
                placeholder="+47 900 00 000"
              />
              {errors.clientPhone && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.clientPhone.message}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-foreground/80 block mb-1">
                Notater / ønsker (valgfritt)
              </label>
              <textarea
                {...register("notes")}
                rows={3}
                className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary resize-none"
                placeholder="Er det noe spesielt du ønsker, eller har du allergier vi bør vite om?"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="flex gap-3 mt-6">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-primary text-white py-4 rounded-xl font-semibold disabled:opacity-60 hover:bg-primary-dark transition-colors flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? "Sender..." : "Bekreft booking"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex-1 border border-secondary-brown/20 text-foreground/70 py-4 rounded-xl font-semibold hover:border-secondary-brown/40 hover:text-foreground transition-colors"
            >
              Avbryt
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
