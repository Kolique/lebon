'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ChevronDown } from 'lucide-react';
import { api, type SavedSearch } from '@/lib/api';
import { EQUIPMENT_LABELS, FUEL_LABELS, TRANSMISSION_LABELS, VEHICLE_TYPE_LABELS, cn } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1, 'Nom requis'),
  brand: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
  yearMin: z.coerce.number().int().optional().nullable(),
  yearMax: z.coerce.number().int().optional().nullable(),
  kmMax: z.coerce.number().int().optional().nullable(),
  priceMin: z.coerce.number().int().optional().nullable(),
  priceMax: z.coerce.number().int().optional().nullable(),
  fuelTypes: z.array(z.string()).optional(),
  transmission: z.array(z.string()).optional(),
  hpMin: z.coerce.number().int().optional().nullable(),
  hpMax: z.coerce.number().int().optional().nullable(),
  vehicleTypes: z.array(z.string()).optional(),
  city: z.string().optional().nullable(),
  postalCode: z.string().optional().nullable(),
  maxDistanceKm: z.coerce.number().int().optional().nullable(),
  doors: z.coerce.number().int().optional().nullable(),
  firstOwnerOnly: z.boolean().optional(),
  serviceHistory: z.boolean().optional(),
  privateSellerOnly: z.boolean().optional(),
  professionalSellerOnly: z.boolean().optional(),
  warrantyRequired: z.boolean().optional(),
  accidentFree: z.boolean().optional(),
  critairClass: z.string().optional().nullable(),
  equipment: z.array(z.string()).optional(),
  alertActive: z.boolean().optional(),
  alertChannels: z.array(z.string()).optional(),
  alertMinScore: z.string().optional(),
  alertMaxPrice: z.coerce.number().int().optional().nullable(),
  alertMaxAgeMinutes: z.coerce.number().int().optional().nullable(),
});

type FormVals = z.infer<typeof schema>;

interface Props { initial?: SavedSearch | null; id?: string }

const DRAFT_KEY = 'autodeals_search_draft';

export function SearchForm({ initial, id }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm<FormVals>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? 'Ma recherche',
      brand: initial?.brand ?? '',
      model: initial?.model ?? '',
      yearMin: initial?.yearMin ?? null,
      yearMax: initial?.yearMax ?? null,
      kmMax: initial?.kmMax ?? null,
      priceMin: initial?.priceMin ?? null,
      priceMax: initial?.priceMax ?? null,
      fuelTypes: initial?.fuelTypes ?? [],
      transmission: initial?.transmission ?? [],
      vehicleTypes: initial?.vehicleTypes ?? [],
      city: initial?.city ?? '',
      postalCode: initial?.postalCode ?? '',
      maxDistanceKm: initial?.maxDistanceKm ?? null,
      firstOwnerOnly: initial?.firstOwnerOnly ?? false,
      serviceHistory: initial?.serviceHistory ?? false,
      privateSellerOnly: initial?.privateSellerOnly ?? false,
      professionalSellerOnly: initial?.professionalSellerOnly ?? false,
      warrantyRequired: initial?.warrantyRequired ?? false,
      accidentFree: initial?.accidentFree ?? false,
      critairClass: initial?.critairClass ?? '',
      equipment: initial?.equipment ?? [],
      alertActive: initial?.alertActive ?? true,
      alertChannels: initial?.alertChannels ?? ['inapp', 'email'],
      alertMinScore: initial?.alertMinScore ?? 'good',
      alertMaxPrice: initial?.alertMaxPrice ?? null,
      alertMaxAgeMinutes: initial?.alertMaxAgeMinutes ?? null,
    },
  });

  // localStorage draft autosave (only for new)
  useEffect(() => {
    if (initial) return;
    const draft = window.localStorage.getItem(DRAFT_KEY);
    if (draft) { try { reset(JSON.parse(draft)); } catch {} }
    const sub = watch((v) => window.localStorage.setItem(DRAFT_KEY, JSON.stringify(v)));
    return () => sub.unsubscribe();
  }, [initial, reset, watch]);

  async function onSubmit(values: FormVals) {
    setBusy(true);
    try {
      const payload = cleanPayload(values);
      if (id) {
        await api<SavedSearch>(`/searches/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        toast.success('Recherche mise à jour');
      } else {
        await api<SavedSearch>('/searches', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Recherche créée');
        window.localStorage.removeItem(DRAFT_KEY);
      }
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl p-4 py-8 space-y-4">
      <h1 className="text-2xl font-bold">{id ? 'Modifier la recherche' : 'Nouvelle recherche'}</h1>

      <Section title="Identification" defaultOpen>
        <Field label="Nom de la recherche" error={errors.name?.message}>
          <input className="w-full" {...register('name')} />
        </Field>
      </Section>

      <Section title="Véhicule" defaultOpen>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="Marque"><input className="w-full" {...register('brand')} placeholder="Renault" /></Field>
          <Field label="Modèle"><input className="w-full" {...register('model')} placeholder="Clio" /></Field>
          <Field label="Année min"><input type="number" className="w-full" {...register('yearMin')} /></Field>
          <Field label="Année max"><input type="number" className="w-full" {...register('yearMax')} /></Field>
          <Field label="Km max"><input type="number" className="w-full" {...register('kmMax')} /></Field>
        </div>
      </Section>

      <Section title="Budget" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix min (€)"><input type="number" className="w-full" {...register('priceMin')} /></Field>
          <Field label="Prix max (€)"><input type="number" className="w-full" {...register('priceMax')} /></Field>
        </div>
      </Section>

      <Section title="Caractéristiques">
        <Field label="Carburant">
          <CheckboxGroup control={control} name="fuelTypes" options={FUEL_LABELS} />
        </Field>
        <Field label="Boîte">
          <CheckboxGroup control={control} name="transmission" options={TRANSMISSION_LABELS} />
        </Field>
        <Field label="Type de véhicule">
          <CheckboxGroup control={control} name="vehicleTypes" options={VEHICLE_TYPE_LABELS} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="HP min"><input type="number" className="w-full" {...register('hpMin')} /></Field>
          <Field label="HP max"><input type="number" className="w-full" {...register('hpMax')} /></Field>
        </div>
      </Section>

      <Section title="Localisation">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="Ville"><input className="w-full" {...register('city')} /></Field>
          <Field label="Code postal"><input className="w-full" {...register('postalCode')} /></Field>
          <Field label="Rayon (km)"><input type="number" className="w-full" {...register('maxDistanceKm')} /></Field>
        </div>
      </Section>

      <Section title="Critères vendeur">
        <div className="grid grid-cols-2 gap-2">
          <Toggle label="Particulier uniquement" {...register('privateSellerOnly')} />
          <Toggle label="Professionnel uniquement" {...register('professionalSellerOnly')} />
          <Toggle label="Premier propriétaire" {...register('firstOwnerOnly')} />
          <Toggle label="Carnet d'entretien" {...register('serviceHistory')} />
          <Toggle label="Garantie requise" {...register('warrantyRequired')} />
          <Toggle label="Sans accident" {...register('accidentFree')} />
        </div>
        <Field label="Crit'Air">
          <select className="w-full" {...register('critairClass')}>
            <option value="">Tous</option><option value="E">E (élec)</option>
            <option value="1">1</option><option value="2">2</option>
            <option value="3">3</option><option value="4">4</option><option value="5">5</option>
          </select>
        </Field>
      </Section>

      <Section title="Équipements">
        <CheckboxGroup control={control} name="equipment" options={EQUIPMENT_LABELS} columns={2} />
      </Section>

      <Section title="Alertes" defaultOpen>
        <Toggle label="Alerte active" {...register('alertActive')} />
        <Field label="Canaux">
          <CheckboxGroup control={control} name="alertChannels" options={{ email: 'Email', push: 'Push navigateur', inapp: 'Dans l\'app' }} />
        </Field>
        <Field label="Seuil minimum">
          <select className="w-full" {...register('alertMinScore')}>
            <option value="any">Toutes</option>
            <option value="good">Bonnes affaires et +</option>
            <option value="excellent">Excellentes uniquement</option>
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix max (€)"><input type="number" className="w-full" {...register('alertMaxPrice')} /></Field>
          <Field label="Âge max annonce (min)"><input type="number" className="w-full" {...register('alertMaxAgeMinutes')} /></Field>
        </div>
      </Section>

      <div className="flex gap-3 pt-4">
        <button disabled={busy} type="submit" className="btn-primary">
          {busy ? 'Enregistrement...' : (id ? 'Mettre à jour' : 'Créer la recherche')}
        </button>
        <button type="button" onClick={() => router.push('/dashboard')} className="btn-ghost">Annuler</button>
      </div>
    </form>
  );
}

function cleanPayload(v: FormVals): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v)) {
    if (val === '' || val === null || val === undefined) continue;
    if (typeof val === 'number' && (val === 0 || Number.isNaN(val))) continue;
    if (Array.isArray(val) && val.length === 0) continue;
    out[k] = val;
  }
  return out;
}

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 font-semibold">
        {title}
        <ChevronDown className={cn('transition-transform', open && 'rotate-180')} size={18} />
      </button>
      {open && <div className="p-4 pt-0 space-y-3">{children}</div>}
    </div>
  );
}

function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-zinc-500 mb-1">{label}</div>
      {children}
      {error && <div className="text-xs text-red-400 mt-1">{error}</div>}
    </div>
  );
}

const Toggle = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label className="flex items-center gap-2 cursor-pointer text-sm">
    <input type="checkbox" className="w-auto accent-brand" {...props} />
    <span>{label}</span>
  </label>
);

function CheckboxGroup({ control, name, options, columns = 3 }: {
  control: ReturnType<typeof useForm<FormVals>>['control'];
  name: keyof FormVals;
  options: Record<string, string>;
  columns?: number;
}) {
  return (
    <Controller
      control={control}
      name={name as never}
      render={({ field }) => {
        const arr = (field.value as string[] | undefined) ?? [];
        const toggle = (key: string) => {
          const next = arr.includes(key) ? arr.filter((x) => x !== key) : [...arr, key];
          field.onChange(next);
        };
        return (
          <div className={cn('grid gap-2', columns === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
            {Object.entries(options).map(([k, label]) => (
              <label key={k} className={cn(
                'cursor-pointer rounded-md border px-3 py-2 text-xs transition',
                arr.includes(k) ? 'border-brand bg-brand/10 text-white' : 'border-zinc-800 bg-zinc-900 text-zinc-400',
              )}>
                <input type="checkbox" className="hidden" checked={arr.includes(k)} onChange={() => toggle(k)} />
                {label}
              </label>
            ))}
          </div>
        );
      }}
    />
  );
}
