'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) { toast.error('Mot de passe : 6 caractères minimum'); return; }
    setBusy(true);
    try {
      await signup(email, password);
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Inscription échouée');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md p-6 mt-16">
      <h1 className="text-2xl font-bold mb-2">Créer un compte</h1>
      <p className="text-zinc-400 text-sm mb-6">Et configure ta première alerte en 2 minutes.</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="input-label">
          <span>Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" />
        </label>
        <label className="input-label">
          <span>Mot de passe (6+ car.)</span>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full" />
        </label>
        <button disabled={busy} className="btn-primary w-full justify-center">
          {busy ? 'Création...' : 'Créer mon compte'}
        </button>
        <p className="text-sm text-zinc-400 text-center">
          Déjà inscrit ? <Link href="/login" className="text-brand hover:underline">Connexion</Link>
        </p>
      </form>
    </div>
  );
}
