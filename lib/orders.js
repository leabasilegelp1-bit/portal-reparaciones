export const ORDER_STATUSES = [
  { key: 'recibido', label: 'Recibido', step: 1 },
  { key: 'diagnostico', label: 'Diagnóstico', step: 2 },
  { key: 'esperando_repuesto', label: 'Esperando repuesto', step: 3 },
  { key: 'listo', label: 'Listo para retirar', step: 4 },
  { key: 'entregado', label: 'Entregado', step: 5 },
];

export function getStatusMeta(status) {
  return ORDER_STATUSES.find((s) => s.key === status) || ORDER_STATUSES[0];
}

export function normalizePlate(value = '') {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
}

export function buildWhatsappOrderUrl({ tenant, order, baseUrl }) {
  const cleanPhone = (order.customer_phone || '').replace(/\D/g, '');
  const meta = getStatusMeta(order.status);
  const trackingUrl = `${baseUrl}/orden/${encodeURIComponent(order.code)}`;
  const priceText = order.estimated_price
    ? `\nPresupuesto estimado: $${Number(order.estimated_price).toLocaleString('es-AR')}`
    : '';

  const text =
    `Hola ${order.customer_name}, te escribimos desde *${tenant.name}*.\n` +
    `Orden: *${order.code}* | Patente/Equipo: *${order.plate}*\n` +
    `Estado actual: *${meta.label}*${priceText}\n` +
    `Seguimiento en vivo: ${trackingUrl}`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsappConsultUrl({ tenant, plateOrCode = '' }) {
  const cleanPhone = (tenant.phone_whatsapp || '').replace(/\D/g, '');
  const ref = plateOrCode ? ` por la orden/patente ${plateOrCode}` : '';
  const text = `Hola ${tenant.name}, quería consultar${ref}.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}