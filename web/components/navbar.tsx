'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { useRealtime } from '@/lib/realtime';
import { Bell, Car, LogOut } from 'lucide-react';

export function Navbar() {
  const { user, logout, loading } = useAuth();
  const { connected, unread, resetUnread } = useRealtime();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
      <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <Car className="text-brand" size={22} />
          AutoDeals
        </Link>
        <div className="flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <Link href="/dashboard" className="text-sm text-zinc-300 hover:text-white">Dashboard</Link>
              <Link
                href="/dashboard?tab=notifications"
                onClick={resetUnread}
                className="relative rounded-full p-2 hover:bg-zinc-900"
              >
                <Bell size={18} className={connected ? 'text-emerald-400' : 'text-zinc-400'} />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-4 w-4 rounded-full bg-brand text-[10px] font-bold flex items-center justify-center">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              <button onClick={logout} className="btn-ghost" aria-label="Déconnexion">
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-zinc-300 hover:text-white">Connexion</Link>
              <Link href="/signup" className="btn-primary">Créer un compte</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
