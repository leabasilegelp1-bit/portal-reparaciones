'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function ConfigPage() {
  const [tenant, setTenant] = useState(null);
  const [newSlug, setNewSlug] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = tenant ? `${origin}/t/${tenant.slug}` : '';
  const qrImgUrl = publicUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(publicUrl)}`
    : '';

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('tenants').select('*').limit(1).maybeSingle();
      if (data) setTenant(data);
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (!tenant) return;
    const { error } = await supabase
      .from('tenants')
      .update({
        name: tenant.name,
        primary_color: tenant.primary_color,
        phone_whatsapp: tenant.phone_whatsapp,
        address: tenant.address,
        hours: tenant.hours,
        payment_alias: tenant.payment_alias,
      })
      .eq('id', tenant.id);
    setSavedMsg(error ? `Error: ${error.message}` : 'Guardado.');
  }

  async function handleCreateTenant(e) {
    e.preventDefault();
    const { data, error } = await supabase
      .from('tenants')
      .insert({
        slug: newSlug.toLowerCase().trim(),
        name: newName.trim(),
        phone_whatsapp: newPhone.trim(),
      })
      .select()
      .single();
    if (error) {
      setSavedMsg(`Error: ${error.message}`);
      return;
    }
    setTenant(data);
    setNewSlug('');
    setNewName('');
    setNewPhone('');
    setSavedMsg('Nuevo taller creado.');
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Configuración y Cartel QR</h1>
        <Link href="/panel" className="rounded-xl border border-slate-700 px-3 py-2 text-sm">
          Volver al panel
        </Link>
      </header>

      {tenant && (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleSave} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="font-semibold">Datos de {tenant.name}</h2>
            <input
              value={tenant.name}
              onChange={(e) => setTenant({ ...tenant, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              value={tenant.phone_whatsapp}
              onChange={(e) => setTenant({ ...tenant, phone_whatsapp: e.target.value })}
              placeholder="WhatsApp (ej 549221...)"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              value={tenant.address || ''}
              onChange={(e) => setTenant({ ...tenant, address: e.target.value })}
              placeholder="Dirección"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <input
              value={tenant.payment_alias || ''}
              onChange={(e) => setTenant({ ...tenant, payment_alias: e.target.value })}
              placeholder="Alias de pago"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            />
            <div className="flex items-center gap-3">
              <label className="text-sm text-slate-300">Color principal:</label>
              <input
                type="color"
                value={tenant.primary_color || '#1d4ed8'}
                onChange={(e) => setTenant({ ...tenant, primary_color: e.target.value })}
              />
            </div>
            <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold">
              Guardar cambios
            </button>
            {savedMsg && <p className="text-sm text-emerald-400">{savedMsg}</p>}
          </form>

          <section className="flex flex-col items-center justify-center space-y-3 rounded-2xl border border-slate-800 bg-white p-6 text-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Cartel mostrador</p>
            <h2 className="text-xl font-bold">{tenant.name}</h2>
            {qrImgUrl && <img src={qrImgUrl} alt="QR del taller" className="h-52 w-52" />}
            <p className="break-all text-xs text-slate-600">{publicUrl}</p>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Imprimir cartel
            </button>
          </section>
        </div>
      )}

      <form onSubmit={handleCreateTenant} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="font-semibold">Alta rápida de otro taller (demo en vivo)</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <input
            required
            placeholder="slug (ej: taller-perez)"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Nombre del taller"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="WhatsApp (549221...)"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold">
          Crear taller
        </button>
      </form>
    </main>
  );
}