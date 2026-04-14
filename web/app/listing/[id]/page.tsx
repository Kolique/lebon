'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, EyeOff, Heart, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { api, formatKm, formatPrice, type Listing } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DEAL_LABELS, EQUIPMENT_LABELS, FUEL_LABELS, SOURCE_LABELS, TRANSMISSION_LABELS, VEHICLE_TYPE_LABELS, cn, timeAgo } from '@/lib/utils';

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [activeImg, setActiveImg] = useState(0);

  const { data: l, isLoading } = useQuery({
    queryKey: ['listing', id],
    queryFn: () => api<Listing>(`/listings/${id}`),
    enabled: !!id,
  });

  useEffect(() => {
    if (l && user) { api(`/listings/${l.id}/seen`, { method: 'POST' }).catch(() => {}); }
  }, [l, user]);

  const fav = useMutation({
    mutationFn: () => api<void>(`/favorites/${id}`, { method: 'POST' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['favorites'] }); toast.success('Ajouté aux favoris'); },
  });
  const hide = useMutation({
    mutationFn: () => api<void>(`/listings/${id}/hide`, { method: 'POST' }),
    onSuccess: () => toast.success('Annonce masquée'),
  });

  if (isLoading || !l) return <div className="p-12 text-center text-zinc-400">Chargement...</div>;

  const deal = l.dealCategory ? DEAL_LABELS[l.dealCategory] : null;
  const src = SOURCE_LABELS[l.sourceSite] ?? { name: l.sourceSite, cls: 'bg-zinc-700' };
  const marketDiff = l.marketPriceEstimate && l.price
    ? Math.round(((l.price - l.marketPriceEstimate) / l.marketPriceEstimate) * 100)
    : null;

  return (
    <div className="mx-auto max-w-5xl p-4 py-8 grid md:grid-cols-[1.3fr_1fr] gap-6">
      <div className="space-y-3">
        {l.images?.length ? (
          <>
            <div className="aspect-[16/10] rounded-xl overflow-hidden bg-zinc-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.images[activeImg]} alt={l.title} className="w-full h-full object-cover" />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {l.images.map((img, i) => (
                <button key={i} onClick={() => setActiveImg(i)} className={cn(
                  'shrink-0 w-20 h-16 rounded overflow-hidden border-2',
                  i === activeImg ? 'border-brand' : 'border-transparent opacity-70',
                )}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </>
        ) : <div className="aspect-[16/10] rounded-xl bg-zinc-900" />}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <span className={cn('badge text-white border-none', src.cls)}>{src.name}</span>
          {deal && <span className={deal.cls}>{deal.emoji} {deal.label}</span>}
          {l.dealScore != null && (
            <span className="badge bg-zinc-800 text-zinc-200 border border-zinc-700">Score {l.dealScore}/100</span>
          )}
        </div>

        <h1 className="text-2xl font-bold">{l.title}</h1>
        <div className="text-brand text-4xl font-extrabold">{formatPrice(l.price)}</div>

        {marketDiff !== null && (
          <p className="text-sm text-zinc-400">
            Prix médian marché : <span className="text-zinc-200">{formatPrice(l.marketPriceEstimate)}</span>
            {' · '}
            <span className={marketDiff < 0 ? 'text-emerald-400' : 'text-red-400'}>
              {marketDiff > 0 ? '+' : ''}{marketDiff}%
            </span>
          </p>
        )}

        <div className="card p-4 grid grid-cols-2 gap-3 text-sm">
          <Info label="Année" v={l.year ?? '—'} />
          <Info label="Km" v={formatKm(l.km)} />
          <Info label="Carburant" v={l.fuel ? FUEL_LABELS[l.fuel] ?? l.fuel : '—'} />
          <Info label="Boîte" v={l.transmission ? TRANSMISSION_LABELS[l.transmission] ?? l.transmission : '—'} />
          <Info label="Puissance" v={l.hp ? `${l.hp} ch` : '—'} />
          <Info label="Type" v={l.vehicleType ? VEHICLE_TYPE_LABELS[l.vehicleType] ?? l.vehicleType : '—'} />
          <Info label="Ville" v={l.city ?? '—'} />
          <Info label="Vendeur" v={l.sellerType === 'private' ? 'Particulier' : l.sellerType === 'professional' ? 'Pro' : '—'} />
        </div>

        {(l.pros?.length || l.cons?.length) && (
          <div className="grid grid-cols-2 gap-3">
            {l.pros?.length ? (
              <div className="card p-3">
                <h3 className="text-xs font-bold text-emerald-400 mb-2">+ POINTS FORTS</h3>
                <ul className="text-sm space-y-1">{l.pros.map((p, i) => <li key={i}>✓ {p}</li>)}</ul>
              </div>
            ) : null}
            {l.cons?.length ? (
              <div className="card p-3">
                <h3 className="text-xs font-bold text-red-400 mb-2">− POINTS FAIBLES</h3>
                <ul className="text-sm space-y-1">{l.cons.map((c, i) => <li key={i}>✗ {c}</li>)}</ul>
              </div>
            ) : null}
          </div>
        )}

        {l.description && (
          <div className="card p-4">
            <h3 className="text-xs font-bold text-zinc-400 mb-2">DESCRIPTION</h3>
            <p className="text-sm text-zinc-300 whitespace-pre-wrap">{l.description}</p>
          </div>
        )}

        {l.equipment?.length ? (
          <div className="card p-4">
            <h3 className="text-xs font-bold text-zinc-400 mb-2">ÉQUIPEMENTS</h3>
            <ul className="flex flex-wrap gap-2 text-xs">
              {l.equipment.map((e) => (
                <li key={e} className="bg-zinc-800 rounded px-2 py-1">{EQUIPMENT_LABELS[e] ?? e}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="text-xs text-zinc-500">
          Publié {timeAgo(l.postedAt)} · Source : {src.name}
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <a href={l.listingUrl} target="_blank" rel="noreferrer" className="btn-primary">
            <ExternalLink size={16} /> Voir l&apos;annonce
          </a>
          {user && (
            <>
              <button onClick={() => fav.mutate()} className="btn-ghost"><Heart size={16} /> Favori</button>
              <button onClick={() => hide.mutate()} className="btn-ghost"><EyeOff size={16} /> Masquer</button>
            </>
          )}
          <Link href={`/compare?ids=${l.id}`} className="btn-ghost"><Scale size={16} /> Comparer</Link>
        </div>
      </div>
    </div>
  );
}

function Info({ label, v }: { label: string; v: string | number }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="font-medium">{v}</div>
    </div>
  );
}
