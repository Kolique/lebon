'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api, type Listing } from '@/lib/api';
import { ListingCard } from '@/components/listing-card';
import { Bell, Filter, Zap } from 'lucide-react';

export default function Home() {
  const { data } = useQuery({
    queryKey: ['preview-listings'],
    queryFn: () => api<{ items: Listing[]; nextCursor: string | null }>('/listings?limit=8&sort=score'),
  });

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
          Trouve la perle rare
          <br />
          <span className="text-brand">avant tout le monde.</span>
        </h1>
        <p className="mt-6 text-zinc-400 text-lg max-w-2xl mx-auto">
          AutoDeals scanne en continu Leboncoin, La Centrale, ParuVendu et AutoScout24.
          Configure ta recherche une seule fois, reçois une alerte à chaque nouvelle affaire.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/signup" className="btn-primary px-6 py-3 text-base">Créer mon alerte →</Link>
          <Link href="#preview" className="btn-ghost px-6 py-3 text-base">Voir les affaires du jour</Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 grid gap-6 md:grid-cols-3">
        {[
          { icon: Filter, title: '1. Tu paramètres', desc: 'Marque, budget, km, équipements, ville. On garde ta recherche en mémoire.' },
          { icon: Zap, title: '2. On scanne 24/7', desc: 'Nos scrapers tournent en permanence. Dès qu\'une annonce apparaît, elle est notée.' },
          { icon: Bell, title: '3. Tu es alerté', desc: 'Email, push, in-app : le bon plan débarque dans ta poche en quelques secondes.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card p-6">
            <Icon className="text-brand mb-3" />
            <h3 className="font-bold text-lg">{title}</h3>
            <p className="text-zinc-400 text-sm mt-1">{desc}</p>
          </div>
        ))}
      </section>

      <section id="preview" className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Bonnes affaires actuelles</h2>
            <p className="text-zinc-400 text-sm">Classées automatiquement par notre algorithme de scoring</p>
          </div>
          <Link href="/signup" className="btn-primary">Créer mon compte</Link>
        </div>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {(data?.items ?? []).slice(0, 8).map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      </section>

      <footer className="border-t border-zinc-900 mt-20 py-8 text-center text-sm text-zinc-500">
        AutoDeals — agrégateur d&apos;annonces voitures d&apos;occasion · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
