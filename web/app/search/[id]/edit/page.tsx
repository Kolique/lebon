'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api, type SavedSearch } from '@/lib/api';
import { SearchForm } from '@/components/search-form';
import { useAuth } from '@/lib/auth';

export default function EditSearchPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['search', id],
    queryFn: () => api<SavedSearch>(`/searches/${id}`),
    enabled: !!id && !!user,
  });

  if (!loading && !user) { router.replace('/login'); return null; }
  if (isLoading || !data) return <div className="p-12 text-center text-zinc-400">Chargement...</div>;
  return <SearchForm initial={data} id={id} />;
}
