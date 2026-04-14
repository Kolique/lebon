'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { useAuth } from './auth';

interface NotificationPayload {
  id: string;
  listing: { id: string; title: string; price: number | null; dealScore: number | null; dealCategory: string | null };
  searchName: string;
  sentAt: string;
}

interface RealtimeCtx {
  connected: boolean;
  unread: number;
  resetUnread: () => void;
}

const Ctx = createContext<RealtimeCtx>({ connected: false, unread: 0, resetUnread: () => {} });

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [connected, setConnected] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!token) return;
    const url = process.env.NEXT_PUBLIC_WS_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
    const socket: Socket = io(url, { path: '/ws', transports: ['websocket'], auth: { token } });
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('notification', (n: NotificationPayload) => {
      setUnread((u) => u + 1);
      toast.success(`${n.searchName} : ${n.listing.title}`, {
        description: `${n.listing.price?.toLocaleString('fr-FR')} € · Score ${n.listing.dealScore ?? '?'}/100`,
        action: { label: 'Voir', onClick: () => { window.location.href = `/listing/${n.listing.id}`; } },
      });
    });
    return () => { socket.disconnect(); };
  }, [token]);

  const value = useMemo(() => ({ connected, unread, resetUnread: () => setUnread(0) }), [connected, unread]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRealtime(): RealtimeCtx {
  return useContext(Ctx);
}
