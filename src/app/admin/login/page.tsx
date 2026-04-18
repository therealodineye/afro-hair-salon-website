"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scissors, Loader2 } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      username,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.ok) {
      router.push("/admin/dashboard");
    } else {
      setError("Feil brukernavn eller passord.");
    }
  };

  return (
    <div className="min-h-screen bg-secondary-brown flex items-center justify-center px-4">
      <div className="bg-background rounded-2xl p-8 w-full max-w-sm shadow-lg">
        <div className="flex items-center gap-2 mb-6 justify-center">
          <Scissors className="w-6 h-6 text-primary" />
          <span className="font-serif text-xl font-bold text-secondary-brown">
            Admin
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground/80 block mb-1">
              Brukernavn
            </label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
              placeholder="constance"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground/80 block mb-1">
              Passord
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-secondary-brown/20 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary"
              placeholder="••••••••"
              required
            />
          </div>
          {error && (
            <p className="text-xs text-red-500">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Logg inn
          </button>
        </form>
      </div>
    </div>
  );
}
