"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle } from "lucide-react";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword !== confirm) {
      setError("De nye passordene stemmer ikke overens.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Nytt passord må ha minst 8 tegn.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/admin/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setLoading(false);

    if (res.ok) {
      setSuccess(true);
      setTimeout(() => router.push("/admin/dashboard"), 2000);
    } else {
      const data = await res.json();
      setError(data.error ?? "Noe gikk galt.");
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto mt-16 text-center">
        <CheckCircle className="w-12 h-12 text-secondary-green mx-auto mb-4" />
        <h2 className="font-serif text-2xl font-bold text-secondary-brown mb-2">
          Passord endret!
        </h2>
        <p className="text-foreground/60">Du blir sendt tilbake til dashboardet...</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-8">
      <h1 className="font-serif text-3xl font-bold text-secondary-brown mb-2">
        Endre passord
      </h1>
      <p className="text-foreground/60 text-sm mb-8">
        Bruk et sterkt passord på minst 8 tegn.
      </p>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-secondary-brown/10 p-6 space-y-4"
      >
        <div>
          <label className="text-sm font-medium text-foreground/80 block mb-1">
            Nåværende passord
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
            placeholder="••••••••"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground/80 block mb-1">
            Nytt passord
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
            placeholder="Minst 8 tegn"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground/80 block mb-1">
            Bekreft nytt passord
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p className="text-xs text-red-500">{error}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Lagre nytt passord
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/dashboard")}
            className="px-4 py-3 rounded-lg border border-secondary-brown/20 text-sm text-foreground/60 hover:text-foreground transition-colors"
          >
            Avbryt
          </button>
        </div>
      </form>
    </div>
  );
}
