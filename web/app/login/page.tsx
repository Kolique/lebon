'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Connexion échouée');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md p-6 mt-16">
      <h1 className="text-2xl font-bold mb-6">Connexion</h1>
      <form onSubmit={submit} className="space-y-4">
        <label className="input-label">
          <span>Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" />
        </label>
        <label className="input-label">
          <span>Mot de passe</span>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full" />
        </label>
        <button disabled={busy} className="btn-primary w-full justify-center">
          {busy ? 'Connexion...' : 'Se connecter'}
        </button>
        <p className="text-sm text-zinc-400 text-center">
          Pas encore de compte ?{' '}
          <Link href="/signup" className="text-brand hover:underline">Créer un compte</Link>
        </p>
      </form>
    </div>
  );
}
