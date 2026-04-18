"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { nb } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  Calendar,
  User,
  Phone,
  Mail,
  Scissors,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

interface Appointment {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceName: string;
  date: string;
  duration: number;
  status: string;
  notes: string | null;
  source: string;
}

const statusConfig: Record<
  string,
  { label: string; color: string; icon: React.ElementType }
> = {
  PENDING: { label: "Venter", color: "bg-yellow-100 text-yellow-700", icon: Clock },
  CONFIRMED: { label: "Bekreftet", color: "bg-green-100 text-green-700", icon: CheckCircle },
  CANCELLED: { label: "Avlyst", color: "bg-red-100 text-red-600", icon: XCircle },
};

// Auto-refresh every 60 seconds
const REFRESH_INTERVAL = 60_000;

export default function DashboardPage() {
  const { status } = useSession();
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("ALL");
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/admin/login");
  }, [status, router]);

  const fetchAppointments = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const r = await fetch("/api/admin/appointments");
      const d = await r.json();
      setAppointments(d.appointments ?? []);
      setLastRefreshed(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetchAppointments();
    const interval = setInterval(() => fetchAppointments(true), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [status, fetchAppointments]);

  const updateStatus = async (id: string, newStatus: string) => {
    setUpdating(id);
    setConfirmCancel(null);
    const res = await fetch("/api/admin/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: newStatus }),
    });
    if (res.ok) {
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
      );
    }
    setUpdating(null);
  };

  const filtered =
    filter === "ALL"
      ? appointments
      : appointments.filter((a) => a.status === filter);

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-secondary-brown">
            Bookingdashboard
          </h1>
          <p className="text-foreground/60 text-sm mt-1">
            Administrer og bekreft bestillinger
          </p>
        </div>
        <button
          onClick={() => fetchAppointments(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-foreground/50 hover:text-primary transition-colors mt-1 flex-shrink-0"
          title="Oppdater"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {lastRefreshed
            ? `Oppdatert ${format(lastRefreshed, "HH:mm")}`
            : "Oppdater"}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          {
            label: "Venter",
            count: appointments.filter((a) => a.status === "PENDING").length,
            color: "text-yellow-600",
          },
          {
            label: "Bekreftet",
            count: appointments.filter((a) => a.status === "CONFIRMED").length,
            color: "text-green-600",
          },
          {
            label: "Avlyst",
            count: appointments.filter((a) => a.status === "CANCELLED").length,
            color: "text-red-500",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-xl p-4 border border-secondary-brown/10 text-center"
          >
            <p className={`text-3xl font-bold font-serif ${s.color}`}>{s.count}</p>
            <p className="text-sm text-foreground/60">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-6">
        {["ALL", "PENDING", "CONFIRMED", "CANCELLED"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f
                ? "bg-secondary-brown text-white"
                : "bg-white text-foreground/60 border border-secondary-brown/10 hover:border-secondary-brown/30"
            }`}
          >
            {f === "ALL" ? "Alle" : f === "PENDING" ? "Venter" : f === "CONFIRMED" ? "Bekreftet" : "Avlyst"}
          </button>
        ))}
      </div>

      {/* Appointments */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-foreground/40">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Ingen bookinger</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((appt) => {
            const cfg = statusConfig[appt.status] ?? statusConfig.PENDING;
            const StatusIcon = cfg.icon;
            return (
              <div
                key={appt.id}
                className="bg-white rounded-xl border border-secondary-brown/10 p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                      {appt.source === "google_calendar" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-600">
                          <Calendar className="w-3 h-3" />
                          Google Kalender
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-2 text-foreground/70">
                        <User className="w-4 h-4 text-primary flex-shrink-0" />
                        {appt.clientName}
                      </div>
                      <div className="flex items-center gap-2 text-foreground/70">
                        <Scissors className="w-4 h-4 text-primary flex-shrink-0" />
                        {appt.serviceName}
                      </div>
                      <div className="flex items-center gap-2 text-foreground/70">
                        <Mail className="w-4 h-4 text-primary flex-shrink-0" />
                        {appt.clientEmail}
                      </div>
                      <div className="flex items-center gap-2 text-foreground/70">
                        <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                        {appt.clientPhone}
                      </div>
                      <div className="flex items-center gap-2 text-foreground/70 col-span-2">
                        <Calendar className="w-4 h-4 text-primary flex-shrink-0" />
                        <span className="capitalize">
                          {format(
                            new Date(appt.date),
                            "EEEE d. MMMM yyyy 'kl.' HH:mm",
                            { locale: nb }
                          )}{" "}
                          (~{appt.duration} min)
                        </span>
                      </div>
                      {appt.notes && (
                        <p className="col-span-2 text-xs text-foreground/50 italic">
                          Notat: {appt.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions — Google Calendar blocks are managed via Google Calendar */}
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    {appt.source === "google_calendar" ? (
                      <span className="text-xs text-foreground/40 italic text-right">
                        Administreres i<br />Google Kalender
                      </span>
                    ) : (
                    <>
                    {appt.status !== "CONFIRMED" && (
                      <button
                        disabled={updating === appt.id}
                        onClick={() => updateStatus(appt.id, "CONFIRMED")}
                        className="bg-green-100 hover:bg-green-200 text-green-700 text-xs font-medium px-3 py-2 rounded-lg transition-colors disabled:opacity-50"
                      >
                        Bekreft
                      </button>
                    )}

                    {appt.status !== "CANCELLED" && (
                      <>
                        {confirmCancel === appt.id ? (
                          // Confirmation step
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-1 text-xs text-red-600 font-medium">
                              <AlertTriangle className="w-3 h-3" />
                              Vil du avlyse?
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                disabled={updating === appt.id}
                                onClick={() => updateStatus(appt.id, "CANCELLED")}
                                className="bg-red-500 hover:bg-red-600 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                              >
                                Ja, avlys
                              </button>
                              <button
                                onClick={() => setConfirmCancel(null)}
                                className="bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors"
                              >
                                Nei
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            disabled={updating === appt.id}
                            onClick={() => setConfirmCancel(appt.id)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 text-xs font-medium px-3 py-2 rounded-lg transition-colors disabled:opacity-50"
                          >
                            Avlys
                          </button>
                        )}
                      </>
                    )}

                    {updating === appt.id && (
                      <Loader2 className="w-4 h-4 animate-spin text-foreground/40 mx-auto" />
                    )}
                    </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
