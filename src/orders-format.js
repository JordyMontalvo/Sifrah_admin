// Textos y formatos compartidos por la página y el detalle de Gestión de pedidos

/** Cantidades que ofrece «Mostrar» en las listas de pedidos. */
export const PAGE_SIZES = [10, 20, 50, 100, 200, 500, 1000];

export const KINDS = {
  affiliation: "Afiliación",
  activation: "Recompra / Activación",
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

/** Colores de OrderTag según el estado. */
export const statusTone = (s) =>
  ({ pending: "yellow", approved: "green", rejected: "red", cancelled: "red" }[s] || "neutral");

export const deliveryTone = (order) => {
  return { unavailable: "red", pending: "yellow", transit: "blue", partial: "orange", complete: "green" }[order.delivery.state];
};

export const sponsorTone = (s) => ({ affiliated: "green", pending: "yellow", none: "red" }[s] || "neutral");

/** Nombre de los medios externos, uno por pago: «Yape», «Yape + Yape» o «Yape + Tarjeta». */
export const externalNames = (order) => {
  const names = order.payment.parts.map((p) => p.channel);
  return names.length ? names.join(" + ") : order.channel;
};

/** Cómo se pagó, con el nombre real del medio. */
export const paymentTitle = (order) => {
  const { mode, parts } = order.payment;
  if (mode === "external") return new Set(parts.map((p) => p.channel)).size > 1 ? "Pago mixto" : externalNames(order);
  return {
    mixed: "Pago mixto",
    balance: "Solo saldo",
    bonus: "Solo Bono Ahorro",
    bonus_mixed: "Bono Ahorro + pago externo",
    unknown: "Histórico sin detalle de saldo",
  }[mode] || mode;
};

export const paymentTone = (order) => {
  // «Yape + Yape» lleva el color de Yape
  const { mode, parts } = order.payment;
  const same = mode === "external" && new Set(parts.map((p) => p.channel)).size === 1;
  const title = same ? parts[0].channel : paymentTitle(order);
  return { "Solo saldo": "slate", BCP: "blue", "Pago mixto": "blue", "Bono Ahorro + pago externo": "blue", Efectivo: "green", "Histórico sin detalle de saldo": "neutral" }[title] || "purple";
};

/** Desglose del pago, una línea por medio. */
export const paymentLines = (order) => {
  const { mode, balance, bonus, external, parts, received } = order.payment;
  if (mode === "unknown") return [`${order.channel}: importe sin registrar`];
  const own = [
    balance > 0 && `${mode === "balance" ? "Saldo aplicado" : "Saldo"}: ${money(balance)}`,
    bonus > 0 && `${mode === "bonus" ? "Bono Ahorro aplicado" : "Bono Ahorro"}: ${money(bonus)}`,
  ].filter(Boolean);
  if (!(external > 0)) return [...own, "Ingreso externo: S/ 0.00"];
  const lines = [...own, ...parts.map((p) => `${p.channel}: ${money(p.amount)}`)];
  if (lines.length > 1) lines.push(`Total: ${money(balance + bonus + received)}`);
  if (mode === "external") lines.push("Sin saldo aplicado");
  return lines;
};

/** Años de registro para los filtros, del actual a 2024. */
export const registrationYears = () => {
  const now = new Date().getFullYear();
  return Array.from({ length: now - 2023 }, (_, i) => String(now - i));
};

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
