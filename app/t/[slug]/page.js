'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  buildWhatsappConsultUrl,
  getStatusMeta,
  normalizePlate,
  ORDER_STATUSES,
} from '@/lib/orders';

function TenantPublicContent() {
  const { slug } = useParams();
  const [tenant, setTenant] = useState(null);
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadTenant() {
      setLoading(true);
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error || !data) {
        setErrorMsg('No encontramos este taller.');
      } else {
        setTenant(data);
      }
      setLoading(false);
    }
    if (slug) loadTenant();
  }, [slug]);

  async function handleSearch(e) {
    e.preventDefault();
    if (!tenant || !query.trim()) return;
    setSearching(true);
    setErrorMsg('');
    setOrder(null);

    const clean = query.trim().toUpperCase();
    const plateClean = normalizePlate(query);

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('tenant_id', tenant.id)
      .or(`code.eq.${clean},plate.eq.${plateClean}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      setErrorMsg('No hay ninguna orden con esa patente o código.');
    } else {
      setOrder(data);
    }
    setSearching(false);
  }

  if (loading) {
    return <main className="mx-auto max-w-xl p-6 text-slate-300">Cargando taller...</main>;
  }

  if (!tenant) {
    return <main className="mx-auto max-w-xl p-6 text-rose-400">{errorMsg || 'Taller no encontrado.'}</main>;
  }

  const meta = order ? getStatusMeta(order.status) : null;
  const progressPct = meta ? (meta.step / ORDER_STATUSES.length) * 100 : 0;

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <header
        className="rounded-2xl border border-slate-800 p-6"
        style={{ borderTopWidth: '6px', borderTopColor: tenant.primary_color || '#1d4ed8' }}
      >
        <h1 className="text-2xl font-bold">{tenant.name}</h1>
        <p className="mt-1 text-sm text-slate-400">
          {tenant.address || 'Seguimiento en vivo'} {tenant.hours ? `• ${tenant.hours}` : ''}
        </p>
        {tenant.payment_alias && (
          <p className="mt-2 text-xs text-slate-300">
            Alias de pago: <span className="font-mono font-semibold">{tenant.payment_alias}</span>
          </p>
        )}
      </header>

      <form onSubmit={handleSearch} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <label className="block text-sm font-medium text-slate-200">
          Ingresá tu patente o N° de orden
        </label>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej: AA123BB o ORD-104"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white uppercase outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl px-5 py-3 font-semibold text-white"
            style={{ backgroundColor: tenant.primary_color || '#1d4ed8' }}
          >
            {searching ? 'Buscando...' : 'Ver estado'}
          </button>
        </div>
        {errorMsg && <p className="text-sm text-amber-400">{errorMsg}</p>}
      </form>

      {order && (
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Orden {order.code}</p>
              <h2 className="text-xl font-bold">{order.plate} — {order.vehicle_model}</h2>
            </div>
            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-300">
              {meta.label}
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full transition-all"
              style={{ width: `${progressPct}%`, backgroundColor: tenant.primary_color || '#1d4ed8' }}
            />
          </div>

          <p className="text-sm text-slate-300"><strong>Falla:</strong> {order.issue}</p>
          {order.notes && <p className="text-sm text-slate-400"><strong>Notas:</strong> {order.notes}</p>}
          {order.estimated_price && (
            <p className="text-sm text-slate-200">
              <strong>Presupuesto estimado:</strong> ${Number(order.estimated_price).toLocaleString('es-AR')}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={buildWhatsappConsultUrl({ tenant, plateOrCode: order.code })}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              Consultar al taller por WhatsApp
            </a>
            <Link
              href={`/orden/${order.code}`}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-200"
            >
              Link directo de la orden
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}

export default function TenantPublicPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl p-6 text-slate-300">Cargando taller...</main>}>
      <TenantPublicContent />
    </Suspense>
  );
}
