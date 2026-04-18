"use client";

import { useSession, signOut } from "next-auth/react";
import { Scissors } from "lucide-react";
import Link from "next/link";

export default function AdminLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session } = useSession();

  return (
    <div className="min-h-screen bg-[#f0ebe3]">
      {session && (
        <nav className="bg-secondary-brown text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scissors className="w-5 h-5 text-accent" />
            <span className="font-serif font-bold">Admin Panel</span>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <Link href="/admin/dashboard" className="hover:text-accent transition-colors">
              Dashboard
            </Link>
            <Link
              href="/admin/google-calendar"
              className="hover:text-accent transition-colors"
            >
              Google Kalender
            </Link>
            <Link
              href="/admin/dashboard/change-password"
              className="hover:text-accent transition-colors"
            >
              Endre passord
            </Link>
            <Link href="/" className="hover:text-accent transition-colors">
              Se nettside
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: "/admin/login" })}
              className="bg-primary/80 hover:bg-primary px-3 py-1.5 rounded-lg transition-colors"
            >
              Logg ut
            </button>
          </div>
        </nav>
      )}
      <main className="p-6">{children}</main>
    </div>
  );
}
