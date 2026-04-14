'use client';

import Link from 'next/link';
import { type Listing, formatKm, formatPrice } from '@/lib/api';
import { DEAL_LABELS, SOURCE_LABELS, cn, timeAgo } from '@/lib/utils';
import { Flame } from 'lucide-react';

export function ListingCard({ l }: { l: Listing }) {
  const src = SOURCE_LABELS[l.sourceSite] ?? { name: l.sourceSite, cls: 'bg-zinc-700' };
  const deal = l.dealCategory ? DEAL_LABELS[l.dealCategory] : null;
  return (
    <Link href={`/listing/${l.id}`} className="card group hover:border-brand/60 transition">
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-800">
        {l.images?.[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.images[0]} alt={l.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
        )}
        <div className="absolute left-2 top-2 flex gap-1">
          <span className={cn('badge text-white border-none', src.cls)}>{src.name}</span>
          {deal && <span className={deal.cls}>{deal.emoji} {deal.label}</span>}
        </div>
        {l.dealScore != null && l.dealScore >= 80 && (
          <div className="absolute right-2 top-2 flex items-center gap-1 bg-brand/90 px-2 py-1 rounded-md text-xs font-bold">
            <Flame size={12} /> {l.dealScore}/100
          </div>
        )}
      </div>
      <div className="p-3 space-y-1.5">
        <h3 className="font-semibold text-sm line-clamp-1">{l.title}</h3>
        <div className="text-brand text-xl font-bold">{formatPrice(l.price)}</div>
        <div className="text-xs text-zinc-400 flex items-center gap-2 flex-wrap">
          <span>{l.year ?? '—'}</span>
          <span>·</span>
          <span>{formatKm(l.km)}</span>
          <span>·</span>
          <span className="truncate">{l.city ?? '—'}</span>
        </div>
        <div className="text-[11px] text-zinc-500">{timeAgo(l.postedAt)}</div>
      </div>
    </Link>
  );
}
