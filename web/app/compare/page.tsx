'use client';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api, formatKm, formatPrice, type Listing } from '@/lib/api';
import { cn, FUEL_LABELS, TRANSMISSION_LABELS } from '@/lib/utils';

export default function ComparePage() {
  const params = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean);
  const { data, isLoading } = useQuery({
    queryKey: ['compare', ids.join(',')],
    queryFn: () => api<Listing[]>('/compare', { method: 'POST', body: JSON.stringify({ listingIds: ids }) }),
    enabled: ids.length > 0,
  });

  if (ids.length === 0) return <div className="p-12 text-center text-zinc-400">Aucune annonce à comparer.</div>;
  if (isLoading) return <div className="p-12 text-center text-zinc-400">Chargement...</div>;
  if (!data?.length) return <div className="p-12 text-center text-zinc-400">Pas de résultats.</div>;

  const rows: { label: string; pick: (l: Listing) => string | number | null; better?: 'min' | 'max' }[] = [
    { label: 'Prix', pick: (l) => l.price, better: 'min' },
    { label: 'Année', pick: (l) => l.year, better: 'max' },
    { label: 'Km', pick: (l) => l.km, better: 'min' },
    { label: 'Score', pick: (l) => l.dealScore, better: 'max' },
    { label: 'Puissance', pick: (l) => l.hp, better: 'max' },
    { label: 'Carburant', pick: (l) => l.fuel ? FUEL_LABELS[l.fuel] ?? l.fuel : null },
    { label: 'Boîte', pick: (l) => l.transmission ? TRANSMISSION_LABELS[l.transmission] ?? l.transmission : null },
    { label: 'Ville', pick: (l) => l.city },
    { label: 'Source', pick: (l) => l.sourceSite },
  ];

  function isBest(vals: (string | number | null)[], i: number, better?: 'min' | 'max') {
    if (!better) return false;
    const nums = vals.map((v) => (typeof v === 'number' ? v : Number.NaN));
    const valid = nums.filter((n) => !Number.isNaN(n));
    if (valid.length < 2) return false;
    const target = better === 'min' ? Math.min(...valid) : Math.max(...valid);
    return nums[i] === target;
  }

  return (
    <div className="mx-auto max-w-6xl p-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Comparateur</h1>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-2">
          <thead>
            <tr>
              <th className="text-left text-sm text-zinc-500">Critère</th>
              {data.map((l) => (
                <th key={l.id} className="card p-3 text-left align-top w-56">
                  <div className="aspect-[16/10] bg-zinc-800 rounded mb-2 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.images?.[0] && <img src={l.images[0]} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="text-sm font-semibold line-clamp-2">{l.title}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const values = data.map((l) => r.pick(l));
              return (
                <tr key={r.label}>
                  <td className="text-xs uppercase text-zinc-500 pr-2">{r.label}</td>
                  {values.map((v, i) => (
                    <td key={i} className={cn(
                      'card p-3 text-sm',
                      isBest(values, i, r.better) && 'border-brand/60 text-brand font-bold',
                    )}>
                      {r.label === 'Prix' ? formatPrice(v as number | null)
                        : r.label === 'Km' ? formatKm(v as number | null)
                        : v ?? '—'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
