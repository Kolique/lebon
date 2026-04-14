'use client';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { SearchForm } from '@/components/search-form';

export default function NewSearchPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  if (!loading && !user) { router.replace('/login'); return null; }
  return <SearchForm />;
}
