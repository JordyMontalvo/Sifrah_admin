<template>
  <div class="oa">
    <p v-if="loadError" class="oa-error" role="alert">{{ loadError }} <button type="button" @click="load">Reintentar</button></p>
    <p v-else-if="!data" role="status">Cargando reporte…</p>
    <template v-else>
      <div class="oa-stats">
        <div><span>{{ isPromotions ? "Pedidos con promociones" : "Pedidos" }}</span><strong>{{ data.total }}</strong></div>
        <div><span>Aprobados</span><strong>{{ data.approved }}</strong></div>
        <div><span>{{ isPromotions ? "Venta de promociones" : "Monto aprobado" }}</span><strong>{{ money(data.amount) }}</strong></div>
        <div v-if="!isPromotions"><span>Ingreso externo aprobado</span><strong>{{ money(data.external) }}</strong></div>
      </div>
      <p v-if="!data.total" class="oa-empty">No hay pedidos con estos filtros.</p>
      <div v-else class="oa-grid">
        <section v-for="b in blocks" :key="b.title">
          <h2>{{ b.title }}</h2>
          <table>
            <thead><tr><th>{{ b.head }}</th><th>{{ b.unit }}</th><th v-if="b.amounts">Monto aprobado</th></tr></thead>
            <tbody>
              <tr v-for="r in b.rows" :key="r.key">
                <td>{{ b.label(r.key) }}<i :style="{ width: `${(100 * r.count) / b.max}%` }" aria-hidden="true"></i></td>
                <td>{{ r.count }}</td>
                <td v-if="b.amounts">{{ money(r.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </template>
  </div>
</template>

<script>
import api from "@/api";
import { KINDS, money, statusLabel, deliveryStateLabel, periodName } from "@/orders-format";

const same = (v) => v;

export default {
  name: "OrdersAnalytics",
  props: { filters: { type: Object, required: true } },
  data() { return { data: null, loadError: "" }; },
  computed: {
    isPromotions() { return this.filters.kind === "promotions"; },
    blocks() {
      const d = this.data;
      const block = (title, head, list, label, amounts = true) => {
        const rows = list.map((r) => ({ key: r.key, amount: r.amount, count: r.orders === undefined ? r.quantity : r.orders }));
        return { title, head, label, amounts, unit: amounts ? "Pedidos" : "Cantidad", rows, max: Math.max(1, ...rows.map((r) => r.count)) };
      };
      return [
        block("Por mes de registro", "Mes", d.months, (k) => (k === "Sin fecha" ? k : periodName(k))),
        block("Por tipo", "Tipo", d.kinds, (k) => KINDS[k] || k),
        block("Por estado de pago", "Estado", d.statuses, statusLabel),
        block("Por estado de entrega", "Entrega", d.deliveries, deliveryStateLabel),
        block("Por sede", "Sede", d.offices, same),
        block("Por medio de pago", "Medio", d.channels, same),
        block(this.isPromotions ? "Promociones vendidas" : "Productos más pedidos (aprobados)", "Producto", d.products, same, false),
      ].filter((b) => b.rows.length);
    },
  },
  watch: { filters: { immediate: true, handler: "load" } },
  methods: {
    money,
    async load() {
      this.data = null;
      this.loadError = "";
      try {
        const { data } = await api.orders.analytics(this.filters);
        if (data.error) throw new Error(data.msg);
        this.data = data.analytics;
      } catch (e) {
        this.loadError = "No se pudo cargar el reporte.";
      }
    },
  },
};
</script>

<style scoped>
.oa { color: #17213a; }
.oa-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 14px; margin-bottom: 16px; }
.oa-stats div, .oa-grid section { background: #fff; border: 1px solid #e1e6f0; border-radius: 10px; padding: 14px 16px; }
.oa-stats span { display: block; font-size: 0.8rem; color: #64708a; }
.oa-stats strong { font-size: 1.35rem; }
.oa-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 14px; }
.oa-grid h2 { font-size: 1.05rem; font-weight: 800; margin-bottom: 8px; }
.oa-grid table { width: 100%; font-size: 0.86rem; }
.oa-grid th { text-align: left; font-size: 0.76rem; color: #64708a; padding: 6px 4px; }
.oa-grid td { padding: 8px 4px; border-top: 1px solid #e8ecf3; }
.oa-grid td i { display: block; height: 4px; margin-top: 5px; border-radius: 2px; background: #6656c4; }
.oa-grid th:not(:first-child), .oa-grid td:not(:first-child) { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.oa-empty { background: #fff; border: 1px solid #e1e6f0; border-radius: 10px; padding: 40px; text-align: center; color: #64708a; }
.oa-error { padding: 12px; background: #fdeef0; color: #8d1b34; border-radius: 8px; }
.oa-error button { border: 1px solid #d5dbe8; background: #fff; border-radius: 7px; padding: 6px 12px; font: inherit; font-weight: 700; cursor: pointer; }
</style>
