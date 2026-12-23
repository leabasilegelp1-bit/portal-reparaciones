'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  buildWhatsappOrderUrl,
  getStatusMeta,
  normalizePlate,
  ORDER_STATUSES,
} from '@/lib/orders';

export default function PanelPage() {
  const [tenants, setTenants] = useState([]);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({
    plate: '',
    customer_phone: '',
    issue: '',
    vehicle_model: '',
    customer_name: '',
    estimated_price: '',
  });
  const [saving, setSaving] = useState(false);

  const activeTenant = tenants.find((t) => t.id === selectedTenantId) || null;
  const baseUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  async function loadOrders(tenantId) {
    if (!tenantId) return;
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    setOrders(data || []);
  }

  useEffect(() => {
    async function init() {
      const { data } = await supabase.from('tenants').select('*').order('name');
      const list = data || [];
      setTenants(list);
      if (list[0]) {
        setSelectedTenantId(list[0].id);
        loadOrders(list[0].id);
      }
    }
    init();
  }, []);

  async function handleQuickCreate(e) {
    e.preventDefault();
    if (!selectedTenantId) return;
    setSaving(true);

    const plate = normalizePlate(form.plate);
    const code = `ORD-${Date.now().toString().slice(-5)}`;

    const { error } = await supabase.from('orders').insert({
      tenant_id: selectedTenantId,
      code,
      plate,
      vehicle_model: form.vehicle_model.trim() || 'Equipo / Vehículo',
      customer_name: form.customer_name.trim() || 'Cliente',
      customer_phone: form.customer_phone.trim(),
      issue: form.issue.trim(),
      estimated_price: form.estimated_price ? Number(form.estimated_price) : null,
      status: 'recibido',
    });

    setSaving(false);
    if (error) {
      alert(
        error.code === '23505'
          ? 'Ya hay una orden activa con esa patente/código. Marcá la anterior como Entregado.'
          : `Error al crear orden: ${error.message}`
      );
      return;
    }

    setForm({
      plate: '',
      customer_phone: '',
      issue: '',
      vehicle_model: '',
      customer_name: '',
      estimated_price: '',
    });
    loadOrders(selectedTenantId);
  }

  async function handleStatusChange(orderId, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (!error) loadOrders(selectedTenantId);
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold">Panel del Taller</h1>
          <p className="text-sm text-slate-400">Alta rápida en 15 seg + aviso por WhatsApp.</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedTenantId}
            onChange={(e) => {
              setSelectedTenantId(e.target.value);
              loadOrders(e.target.value);
            }}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <Link href="/config" className="rounded-xl border border-slate-700 px-3 py-2 text-sm">
            Config y QR
          </Link>
          {activeTenant && (
            <Link href={`/t/${activeTenant.slug}`} className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold">
              Vista pública
            </Link>
          )}
        </div>
      </header>

      <form onSubmit={handleQuickCreate} className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-3">
        <input
          placeholder="Patente o código *"
          required
          value={form.plate}
          onChange={(e) => setForm({ ...form, plate: e.target.value })}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm uppercase"
        />
        <input
          placeholder="WhatsApp cliente (ej 549221...) *"
          required
          value={form.customer_phone}
          onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
        />
        <input
          placeholder="Falla / trabajo *"
          required
          value={form.issue}
          onChange={(e) => setForm({ ...form, issue: e.target.value })}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
        />
        <input
          placeholder="Marca/Modelo (opcional)"
          value={form.vehicle_model}
          onChange={(e) => setForm({ ...form, vehicle_model: e.target.value })}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
        />
        <input
          placeholder="Cliente (opcional)"
          value={form.customer_name}
          onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
        />
        <input
          placeholder="Presupuesto $ (opcional)"
          type="number"
          value={form.estimated_price}
          onChange={(e) => setForm({ ...form, estimated_price: e.target.value })}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white md:col-span-3"
        >
          {saving ? 'Guardando...' : 'Ingresar orden rápida'}
        </button>
      </form>

      <section className="space-y-3">
        {orders.map((order) => {
          const meta = getStatusMeta(order.status);
          return (
            <div
              key={order.id}
              className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-400">{order.code} • {order.customer_name}</p>
                  <h2 className="font-bold">{order.plate} — {order.vehicle_model}</h2>
                  <p className="text-sm text-slate-300">{order.issue}</p>
                </div>
                {activeTenant && (
                  <a
                    href={buildWhatsappOrderUrl({ tenant: activeTenant, order, baseUrl })}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Avisar ({meta.label})
                  </a>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {ORDER_STATUSES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => handleStatusChange(order.id, s.key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      order.status === s.key
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}