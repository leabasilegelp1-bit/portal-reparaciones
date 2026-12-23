import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import { buildWhatsappConsultUrl, getStatusMeta, ORDER_STATUSES } from '@/lib/orders';

export const dynamic = 'force-dynamic';

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default async function OrderDirectPage({ params }) {
  const { code } = await params;
  const supabase = getServerSupabase();

  if (!supabase) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <p className="text-amber-400">Faltan variables de Supabase en el entorno.</p>
      </main>
    );
  }

  const normalizedCode = decodeURIComponent(code).toUpperCase();

  const { data: order } = await supabase
    .from('orders')
    .select('*, tenants(*)')
    .eq('code', normalizedCode)
    .maybeSingle();

  if (!order) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <p className="text-rose-400">No encontramos la orden {normalizedCode}.</p>
      </main>
    );
  }

  const { data: history } = await supabase
    .from('order_status_history')
    .select('id, status, changed_at')
    .eq('order_id', order.id)
    .order('changed_at', { ascending: false });

  const tenant = order.tenants;
  const meta = getStatusMeta(order.status);
  const progressPct = (meta.step / ORDER_STATUSES.length) * 100;

  return (
    <main className="mx-auto max-w-xl space-y-5 p-6">
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">{tenant?.name}</p>
            <h1 className="text-2xl font-bold">{order.plate} — {order.vehicle_model}</h1>
            <p className="text-xs text-slate-400">Orden {order.code}</p>
          </div>
          <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-300">
            {meta.label}
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full"
            style={{ width: `${progressPct}%`, backgroundColor: tenant?.primary_color || '#1d4ed8' }}
          />
        </div>

        <p className="text-sm text-slate-300"><strong>Falla:</strong> {order.issue}</p>

        {history && history.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <p className="text-xs font-semibold uppercase text-slate-400">Historial</p>
            {history.map((h) => (
              <p key={h.id} className="text-xs text-slate-300">
                • {getStatusMeta(h.status).label} —{' '}
                {new Date(h.changed_at).toLocaleString('es-AR')}
              </p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {tenant && (
            <a
              href={buildWhatsappConsultUrl({ tenant, plateOrCode: order.code })}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Consultar por WhatsApp
            </a>
          )}
          {tenant && (
            <Link
              href={`/t/${tenant.slug}`}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-200"
            >
              Buscar otra patente
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}