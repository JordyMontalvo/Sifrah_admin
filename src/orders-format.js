// Textos y formatos compartidos por la página y el detalle de Gestión de pedidos

export const KINDS = {
  affiliation: "Afiliación",
  activation: "Recompra",
  savings: "Canje",
  store: "Tienda externa",
};

export const money = (v) =>
  `S/ ${(Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const dateTime = (v) => {
  const d = v ? new Date(v) : null;
  if (!d || isNaN(d)) return "—";
  return d.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).replace(",", "");
};

/** 900000103 -> "900 000 103" */
export const phone = (v) => String(v || "").replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3");

/** "12/2026" -> "Diciembre 2026"; otros formatos se muestran tal cual. */
export const periodName = (label) => {
  if (!label) return "Sin periodo";
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const s = String(label).trim();
  const m = s.match(/^(\d{1,2})[/-](\d{4})$/);
  const y = s.match(/^(\d{4})-(\d{1,2})$/);
  const month = m ? months[m[1] - 1] : y ? months[y[2] - 1] : null;
  return month ? `${month} ${m ? m[2] : y[1]}` : s;
};

export const statusLabel = (s) =>
  ({ pending: "Pendiente", approved: "Aprobado", rejected: "Rechazado", cancelled: "Anulado", cancel_requested: "Anulación solicitada" }[s] || s);

export const deliveryLabel = (order) => {
  const isDelivery = order.delivery.method === "delivery";
  return {
    unavailable: "Sin liberar",
    pending: isDelivery ? "Pendiente de envío" : "Pendiente de recojo",
    transit: "En tránsito",
    partial: isDelivery ? "Entrega parcial" : "Recojo parcial",
    complete: isDelivery ? "Entregado" : "Recogido",
  }[order.delivery.state];
};

export const modeLabel = (mode) =>
  ({
    external: "Sin saldo (solo voucher/banco)",
    mixed: "Mixto (saldo + pago externo)",
    balance: "Solo saldo",
    bonus: "Solo Bono Ahorro",
    bonus_mixed: "Bono Ahorro + pago externo",
    unknown: "Histórico sin detalle de saldo",
  }[mode] || mode);

export function downloadCsv(name, head, rows) {
  const cell = (v) => {
    if (typeof v === "number") return String(v);
    const s = v == null ? "" : String(v);
    // Un texto que empieza como fórmula no debe ejecutarse al abrir Excel
    return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  };
  const csv = "\ufeff" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const DELIVERY_STATES = { unavailable: "Sin liberar", pending: "Pendiente", transit: "En tránsito", partial: "Parcial", complete: "Entregado" };
export const deliveryStateLabel = (s) => DELIVERY_STATES[s] || s;

/** Filtros de una vista en texto, para Analytics y Logs de Auto-Sanador. */
export function filterLabels(f) {
  const kinds = { ...KINDS, all: "Todos los tipos", promotions: "Promociones vendidas" };
  return [
    { comercial: "Comercial", finanzas: "Finanzas", despachos: "Despachos" }[f.area],
    kinds[f.kind],
    f.promotion && "Una promoción",
    f.search && `Búsqueda: ${f.search}`,
    f.period && (f.period === "none" ? "Sin periodo" : `Periodo: ${periodName(f.period)}`),
    f.year && `Año: ${f.year}`,
    f.office && `Sede: ${f.office_name || "seleccionada"}`,
    f.status && `Pago: ${statusLabel(f.status)}`,
    f.channel && `Medio: ${f.channel}`,
    f.delivery && `Entrega: ${deliveryStateLabel(f.delivery)}`,
    f.method && (f.method === "delivery" ? "Delivery" : "Recojo en sede"),
  ].filter(Boolean);
}
