'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export default function ProfilePage() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (!loading && !user) { router.replace('/login'); return null; }

  async function enablePush() {
    const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapid) { toast.error('VAPID public key non configurée'); return; }
    if (!('serviceWorker' in navigator)) { toast.error('Service Worker non supporté'); return; }
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { toast.error('Permission refusée'); return; }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid),
      });
      const json = sub.toJSON() as { endpoint: string; keys?: { p256dh: string; auth: string } };
      await api('/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
      });
      toast.success('Notifications push activées');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Échec');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mon profil</h1>
        <p className="text-zinc-400 text-sm mt-1">{user?.email}</p>
      </div>
      <div className="card p-4 space-y-3">
        <h2 className="font-semibold">Notifications push navigateur</h2>
        <p className="text-sm text-zinc-400">
          Reçois une notification browser dès qu&apos;une bonne affaire tombe, même si l&apos;onglet est fermé.
        </p>
        <button onClick={enablePush} disabled={busy} className="btn-primary">
          {busy ? 'Configuration...' : 'Activer les notifications push'}
        </button>
      </div>
      <div className="card p-4">
        <button onClick={logout} className="btn-ghost">Se déconnecter</button>
      </div>
    </div>
  );
}
