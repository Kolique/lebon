'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bell, BellOff, Copy, Edit, Plus, Trash } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api, type Listing, type NotificationItem, type SavedSearch } from '@/lib/api';
import { ListingCard } from '@/components/listing-card';
import { timeAgo, cn } from '@/lib/utils';

type Tab = 'searches' | 'listings' | 'favorites' | 'notifications';

export default function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) ?? 'searches');

  if (!loading && !user) { router.replace('/login'); return null; }
  if (loading) return <div className="p-12 text-center text-zinc-400">Chargement...</div>;

  return (
    <div className="mx-auto max-w-6xl p-4 py-8">
      <h1 className="text-3xl font-bold">Mon tableau de bord</h1>
      <p className="text-zinc-400 text-sm mt-1">Bonjour {user?.email}</p>

      <nav className="mt-6 flex gap-2 border-b border-zinc-800">
        {(['searches', 'listings', 'favorites', 'notifications'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-2 text-sm border-b-2 transition',
              tab === t ? 'border-brand text-white' : 'border-transparent text-zinc-400 hover:text-zinc-100',
            )}
          >
            {t === 'searches' && 'Mes recherches'}
            {t === 'listings' && 'Annonces'}
            {t === 'favorites' && 'Favoris'}
            {t === 'notifications' && 'Notifications'}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === 'searches' && <SearchesTab />}
        {tab === 'listings' && <ListingsTab />}
        {tab === 'favorites' && <FavoritesTab />}
        {tab === 'notifications' && <NotificationsTab />}
      </div>
    </div>
  );
}

function SearchesTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['searches'], queryFn: () => api<SavedSearch[]>('/searches') });

  const mutateDel = useMutation({
    mutationFn: (id: string) => api<void>(`/searches/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['searches'] }),
  });
  const mutateDup = useMutation({
    mutationFn: (id: string) => api<SavedSearch>(`/searches/${id}/duplicate`, { method: 'POST' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['searches'] }); toast.success('Recherche dupliquée'); },
  });
  const mutateToggle = useMutation({
    mutationFn: (id: string) => api<SavedSearch>(`/searches/${id}/toggle-alert`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['searches'] }),
  });

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Link href="/search/new" className="btn-primary"><Plus size={16} /> Nouvelle recherche</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {data?.length === 0 && (
          <div className="col-span-full text-center py-12 card">
            <p className="text-zinc-400">Aucune recherche pour le moment.</p>
            <Link href="/search/new" className="btn-primary mt-3 inline-flex">Créer ma première recherche</Link>
          </div>
        )}
        {data?.map((s) => (
          <div key={s.id} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-lg">{s.name}</h3>
                <p className="text-zinc-400 text-sm mt-1">
                  {[s.brand, s.model].filter(Boolean).join(' ') || 'Toutes marques'}
                  {s.priceMax ? ` · Max ${s.priceMax.toLocaleString('fr-FR')} €` : ''}
                  {s.yearMin ? ` · ${s.yearMin}+` : ''}
                  {s.kmMax ? ` · <${s.kmMax.toLocaleString('fr-FR')} km` : ''}
                </p>
                <p className="text-xs text-zinc-500 mt-1">Canaux : {s.alertChannels.join(', ')} · Seuil : {s.alertMinScore}</p>
              </div>
              <button
                onClick={() => mutateToggle.mutate(s.id)}
                className={cn('btn-ghost', s.alertActive && 'text-brand border-brand/60')}
                title={s.alertActive ? 'Désactiver' : 'Activer'}
              >
                {s.alertActive ? <Bell size={16} /> : <BellOff size={16} />}
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <Link href={`/search/${s.id}/edit`} className="btn-ghost flex-1 justify-center text-xs"><Edit size={14} /> Éditer</Link>
              <button onClick={() => mutateDup.mutate(s.id)} className="btn-ghost text-xs"><Copy size={14} /></button>
              <button
                onClick={() => { if (confirm('Supprimer ?')) mutateDel.mutate(s.id); }}
                className="btn-ghost text-xs text-red-400 hover:text-red-300"
              ><Trash size={14} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ListingsTab() {
  const [cat, setCat] = useState<string>('all');
  const [source, setSource] = useState<string>('all');
  const { data, isLoading } = useQuery({
    queryKey: ['listings', cat, source],
    queryFn: () => api<{ items: Listing[]; nextCursor: string | null }>(
      `/listings?limit=48&sort=score${cat !== 'all' ? `&dealCategory=${cat}` : ''}${source !== 'all' ? `&source=${source}` : ''}`,
    ),
  });
  return (
    <div>
      <div className="flex gap-3 flex-wrap mb-4">
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">Toutes catégories</option>
          <option value="excellent">🔥 Excellentes</option>
          <option value="good">✅ Bonnes</option>
          <option value="fair">⚖️ Correctes</option>
          <option value="overpriced">❌ Trop chères</option>
        </select>
        <select value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="all">Toutes sources</option>
          <option value="seed">Demo</option>
          <option value="leboncoin">Leboncoin</option>
          <option value="lacentrale">La Centrale</option>
          <option value="paruvendu">ParuVendu</option>
          <option value="autoscout24">AutoScout24</option>
        </select>
      </div>
      {isLoading ? <div className="text-zinc-400 text-center py-12">Chargement...</div> : (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {data?.items.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      )}
    </div>
  );
}

function FavoritesTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['favorites'],
    queryFn: () => api<Listing[]>('/favorites'),
  });
  if (isLoading) return <div className="text-zinc-400 text-center py-12">Chargement...</div>;
  if (!data?.length) return <div className="card p-8 text-center text-zinc-400">Aucun favori pour le moment.</div>;
  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      {data.map((l) => <ListingCard key={l.id} l={l} />)}
    </div>
  );
}

function NotificationsTab() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<NotificationItem[]>('/notifications'),
  });
  const mutateRead = useMutation({
    mutationFn: (id: string) => api<void>(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  if (!data?.length) return <div className="card p-8 text-center text-zinc-400">Pas encore de notifs. Active une alerte !</div>;
  return (
    <ul className="space-y-2">
      {data.map((n) => (
        <li key={n.id} className={cn('card p-4 flex items-center justify-between', !n.readAt && 'border-brand/40')}>
          <div>
            <p className="text-sm font-medium">
              Nouvelle annonce via <span className="text-brand">{n.channel}</span>
            </p>
            <p className="text-xs text-zinc-500">{timeAgo(n.sentAt)}</p>
          </div>
          <div className="flex gap-2">
            {n.listingId && <Link href={`/listing/${n.listingId}`} className="btn-ghost text-xs">Voir</Link>}
            {!n.readAt && (
              <button onClick={() => mutateRead.mutate(n.id)} className="btn-ghost text-xs">Marquer lu</button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
