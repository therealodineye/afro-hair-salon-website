"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  Calendar,
  CheckCircle,
  XCircle,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Link as LinkIcon,
} from "lucide-react";
import { format } from "date-fns";
import { nb } from "date-fns/locale";

interface CalendarStatus {
  connected: boolean;
  webhookActive: boolean;
  webhookExpires: string | null;
}

function GoogleCalendarContent() {
  const { status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [calStatus, setCalStatus] = useState<CalendarStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [settingUp, setSettingUp] = useState(false);
  const [setupMessage, setSetupMessage] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (status === "unauthenticated") router.push("/admin/login");
  }, [status, router]);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/google-calendar/status");
      const d = await r.json();
      setCalStatus(d);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetchStatus();

    // Show messages from OAuth redirect query params
    const connected = searchParams.get("connected");
    const error = searchParams.get("error");
    if (connected === "true") {
      setSetupMessage({ type: "ok", text: "Google-kontoen ble koblet til." });
    } else if (error) {
      const messages: Record<string, string> = {
        no_code: "Ingen autorisasjonskode mottatt fra Google.",
        token_exchange_failed: "Kunne ikke hente tilgangstoken fra Google.",
        access_denied: "Tilgang avvist. Prøv igjen.",
      };
      setSetupMessage({ type: "error", text: messages[error] ?? `Feil: ${error}` });
    }
  }, [status, fetchStatus, searchParams]);

  const handleSetupWebhook = async () => {
    setSettingUp(true);
    setSetupMessage(null);
    try {
      const r = await fetch("/api/google-calendar/setup", { method: "POST" });
      const d = await r.json();
      if (r.ok) {
        setSetupMessage({
          type: "ok",
          text: `Webhook aktivert. Utløper ${format(new Date(d.expiresAt), "d. MMMM yyyy", { locale: nb })}. Husk å fornye det før den dato.`,
        });
        await fetchStatus();
      } else {
        setSetupMessage({ type: "error", text: d.error ?? "Ukjent feil ved oppsett av webhook." });
      }
    } finally {
      setSettingUp(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const webhookExpiryDate = calStatus?.webhookExpires ? new Date(calStatus.webhookExpires) : null;
  const webhookSoonExpires =
    webhookExpiryDate && webhookExpiryDate.getTime() - Date.now() < 2 * 24 * 60 * 60 * 1000;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-secondary-brown">Google Kalender</h1>
        <p className="text-foreground/60 text-sm mt-1">
          Koble til Google Kalender for toveis synkronisering av bookinger.
        </p>
      </div>

      {setupMessage && (
        <div
          className={`mb-6 flex items-start gap-3 p-4 rounded-xl text-sm ${
            setupMessage.type === "ok"
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {setupMessage.type === "ok" ? (
            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          )}
          {setupMessage.text}
        </div>
      )}

      {/* Step 1 — Connect account */}
      <div className="bg-white rounded-xl border border-secondary-brown/10 p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-secondary-brown text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
              1
            </span>
            <h2 className="font-semibold text-secondary-brown">Koble til Google-konto</h2>
          </div>
          {calStatus?.connected ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
              <CheckCircle className="w-3.5 h-3.5" /> Tilkoblet
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
              <XCircle className="w-3.5 h-3.5" /> Ikke tilkoblet
            </span>
          )}
        </div>

        <p className="text-sm text-foreground/60 mb-4">
          Klikk for å autorisere appen til å lese og skrive hendelser i Google Kalender.
          Du trenger en Google-konto med kalender der du ønsker å se bookingene.
        </p>

        <a
          href="/api/google-calendar/oauth"
          className="inline-flex items-center gap-2 bg-secondary-brown hover:bg-secondary-brown/90 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
        >
          <LinkIcon className="w-4 h-4" />
          {calStatus?.connected ? "Koble til på nytt" : "Koble til Google"}
        </a>

        <p className="text-xs text-foreground/40 mt-3">
          Du vil bli sendt til Googles samtykke-side og deretter tilbake hit.
        </p>
      </div>

      {/* Step 2 — Setup webhook */}
      <div
        className={`bg-white rounded-xl border border-secondary-brown/10 p-6 mb-4 ${
          !calStatus?.connected ? "opacity-50 pointer-events-none" : ""
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-secondary-brown text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
              2
            </span>
            <h2 className="font-semibold text-secondary-brown">Aktiver sanntidssynkronisering</h2>
          </div>
          {calStatus?.webhookActive ? (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                webhookSoonExpires
                  ? "text-amber-700 bg-amber-100"
                  : "text-green-700 bg-green-100"
              }`}
            >
              {webhookSoonExpires ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle className="w-3.5 h-3.5" />
              )}
              {webhookSoonExpires ? "Utløper snart" : "Aktiv"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
              <XCircle className="w-3.5 h-3.5" /> Inaktiv
            </span>
          )}
        </div>

        <p className="text-sm text-foreground/60 mb-1">
          Setter opp en webhook slik at systemet øyeblikkelig mottar beskjed når du
          legger til, endrer eller sletter en hendelse i Google Kalender.
        </p>
        {webhookExpiryDate && (
          <p className="text-xs text-foreground/40 mb-4">
            Utløper:{" "}
            {format(webhookExpiryDate, "d. MMMM yyyy 'kl.' HH:mm", { locale: nb })}
          </p>
        )}
        {!webhookExpiryDate && <div className="mb-4" />}

        <button
          onClick={handleSetupWebhook}
          disabled={settingUp || !calStatus?.connected}
          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors disabled:opacity-50"
        >
          {settingUp ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {calStatus?.webhookActive ? "Forny webhook" : "Aktiver webhook"}
        </button>

        <p className="text-xs text-foreground/40 mt-3">
          Webhook-kanalen utløper etter 6 dager og må fornyes. Gjenta dette hvert 5.–6. dag,
          eller sett opp automatisk fornyelse via serveren.
        </p>
      </div>

      {/* How it works */}
      <div className="bg-white rounded-xl border border-secondary-brown/10 p-6">
        <h2 className="font-semibold text-secondary-brown mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          Slik fungerer synkroniseringen
        </h2>
        <ul className="space-y-2 text-sm text-foreground/60">
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">→</span>
            <span>
              <strong>Nettside → Kalender:</strong> Nye bookinger vises som tentative hendelser.
              Når du bekrefter en booking, oppdateres hendelsen til bekreftet.
              Avlyste bookinger slettes fra kalenderen.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">→</span>
            <span>
              <strong>Kalender → Nettside:</strong> Legger du til en hendelse manuelt i Google
              Kalender, blokkeres den tilsvarende tidsluken automatisk på nettsiden slik at
              kunder ikke kan booke den.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-amber-500 mt-0.5">!</span>
            <span>
              Heldagshendelser og hendelser uten klokkeslett ignoreres.
              Bare hendelser med start- og sluttid blokkerer tidsluker.
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export default function GoogleCalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      }
    >
      <GoogleCalendarContent />
    </Suspense>
  );
}
