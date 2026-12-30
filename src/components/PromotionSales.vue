<template>
  <div class="ps">
    <header>
      <div>
        <h2>Promociones vendidas</h2>
        <p>Compras individuales de los socios, solo pedidos aprobados. El resumen por campaña está en <router-link to="/catalogo/historial-promociones">Historial de promociones</router-link>.</p>
      </div>
      <button type="button" :disabled="loading" @click="load">Actualizar</button>
    </header>
    <form class="ps-filters" @submit.prevent="applyFilters">
      <label class="is-search">Buscar <input v-model="filters.search" type="search" placeholder="Código de pedido, nombre o DNI…" @input="searchSoon" /></label>
      <label>Promoción <select v-model="selected" @change="applyFilters"><option value="">Todas</option><option v-for="p in options.promotions" :key="p.key" :value="p.key">{{ p.name }} · {{ money(p.price) }}</option></select></label>
      <label>Periodo comercial <select v-model="filters.period" @change="applyFilters"><option value="">Todos</option><option v-for="p in options.periods" :key="p.key" :value="p.key">{{ periodName(p.label) }}</option><option value="none">Sin periodo</option></select></label>
      <label>Año de registro <select v-model="filters.year" @change="applyFilters"><option value="">Todos</option><option v-for="y in years" :key="y" :value="y">{{ y }}</option></select></label>
      <label>Sede <select v-model="filters.office" @change="applyFilters"><option value="">Todas</option><option v-for="o in options.offices" :key="o.id" :value="o.id">{{ o.name }}</option></select></label>
      <button v-if="hasFilters" type="button" @click="clearFilters">Limpiar filtros</button>
    </form>
    <p v-if="loadError" class="ps-error" role="alert">{{ loadError }} <button type="button" @click="load">Reintentar</button></p>
    <div class="ps-table" :aria-busy="String(loading)">
      <table>
        <thead><tr><th>Código de pedido</th><th>Fecha</th><th>Socio</th><th>Sede</th><th>Promoción</th><th class="is-num">Packs</th><th class="is-num">Importe</th><th>Acción</th></tr></thead>
        <tbody>
          <tr v-for="(s, i) in sales" :key="i">
            <td class="ps-code"><strong>{{ s.order_code || "Sin código" }}</strong><small>{{ kinds[s.kind] }}</small></td>
            <td class="ps-code">{{ dateTime(s.date) }}</td>
            <td class="ps-name"><strong>{{ s.customer }}</strong><small v-if="s.dni">DNI: {{ s.dni }}</small></td>
            <td>{{ s.office_name || "—" }}</td>
            <td class="ps-name">{{ s.promotion }}</td>
            <td class="is-num">{{ s.quantity }}</td>
            <td class="is-num">{{ money(s.amount) }}</td>
            <td><button type="button" class="is-view" @click="$emit('open', { id: s.id, kind: s.kind })">Ver pedido</button></td>
          </tr>
          <tr v-if="!sales.length && !loadError"><td colspan="8" class="ps-empty">{{ loading ? "Cargando ventas…" : "No hay promociones vendidas con estos filtros." }}</td></tr>
        </tbody>
      </table>
    </div>
    <footer>
      <span>{{ total }} {{ total === 1 ? "venta" : "ventas" }} · {{ quantity }} {{ quantity === 1 ? "pack" : "packs" }} · {{ money(amount) }}</span>
      <div>
        <label>Mostrar: <select v-model.number="limit" @change="applyFilters"><option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option></select></label>
        <button type="button" :disabled="loading || page <= 1" @click="goTo(page - 1)">Anterior</button>
        <span>Página {{ page }} de {{ totalPages }}</span>
        <button type="button" :disabled="loading || page >= totalPages" @click="goTo(page + 1)">Siguiente</button>
      </div>
    </footer>
  </div>
</template>

<script>
import api from "@/api";
import { recallFilters, rememberFilters } from "@/access";
import { KINDS, PAGE_SIZES, money, dateTime, periodName, downloadCsv } from "@/orders-format";

const VIEW = "promociones-ventas";
const emptyFilters = () => ({ search: "", period: "", year: "", office: "" });

export default {
  name: "PromotionSales",
  props: { years: { type: Array, required: true } },
  data() {
    return {
      kinds: KINDS, pageSizes: PAGE_SIZES, limit: 20, filters: emptyFilters(), selected: "", sales: [], options: { offices: [], periods: [], promotions: [] },
      total: 0, quantity: 0, amount: 0, page: 1, totalPages: 1, loading: false, loadError: "",
    };
  },
  computed: {
    hasFilters() { return !!this.selected || Object.values(this.filters).some(Boolean); },
  },
  created() {
    const { filters, selected, page, limit } = recallFilters(VIEW);
    this.filters = { ...this.filters, ...filters };
    this.selected = selected || "";
    this.page = page || 1;
    this.limit = PAGE_SIZES.includes(limit) ? limit : 20;
    this.load();
  },
  beforeDestroy() { clearTimeout(this.searchTimer); },
  methods: {
    money, dateTime, periodName,
    params() { return { ...this.filters, promotion: this.selected }; },
    searchSoon() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(this.applyFilters, 400);
    },
    applyFilters() {
      clearTimeout(this.searchTimer);
      this.goTo(1);
    },
    clearFilters() {
      this.filters = emptyFilters();
      this.selected = "";
      this.applyFilters();
    },
    goTo(page) {
      this.page = page;
      this.load();
    },
    async load() {
      const request = (this.lastRequest = (this.lastRequest || 0) + 1);
      rememberFilters(VIEW, { filters: this.filters, selected: this.selected, page: this.page, limit: this.limit });
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await api.orders.promotionSales({ ...this.params(), page: this.page, limit: this.limit });
        if (request !== this.lastRequest) return;
        if (data.error) throw new Error(data.msg);
        ["sales", "options", "total", "quantity", "amount", "page", "totalPages"].forEach((k) => { this[k] = data[k]; });
        // La promoción elegida puede no existir en el nuevo periodo o sede
        if (this.selected && !data.options.promotions.some((p) => p.key === this.selected)) {
          this.selected = "";
          this.goTo(1);
        }
      } catch (e) {
        if (request !== this.lastRequest) return;
        this.sales = [];
        this.loadError = "No se pudieron cargar las ventas de promociones.";
      } finally {
        if (request === this.lastRequest) this.loading = false;
      }
    },
    async download() {
      const { data } = await api.orders.promotionSales({ ...this.params(), export: 1 });
      if (data.error) throw new Error(data.msg);
      downloadCsv(
        "promociones-vendidas",
        ["Código de pedido", "Tipo", "Fecha", "Socio", "DNI", "Sede", "Promoción", "Packs", "Importe"],
        data.sales.map((s) => [s.order_code, KINDS[s.kind], dateTime(s.date), s.customer, s.dni, s.office_name, s.promotion, s.quantity, s.amount])
      );
    },
  },
};
</script>

<style scoped>
.ps { margin-top: 20px; background: #fff; border: 1px solid #e8ebf3; border-radius: 12px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); overflow: hidden; }
.ps header, .ps footer { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 20px; }
.ps header > div { flex: 1; }
.ps h2 { font-size: 1.1rem; font-weight: 700; margin-bottom: 4px; }
.ps header p { font-size: 0.83rem; color: #64708a; }
.ps a { color: #5443b5; text-decoration: underline; }
.ps footer { font-size: 0.84rem; color: #64708a; }
.ps footer div { display: flex; align-items: center; gap: 8px; }
.ps footer label { display: inline-flex; align-items: center; gap: 6px; margin-right: 8px; }
.ps footer select { height: 34px; border: 1px solid #dce1ec; border-radius: 8px; padding: 0 8px; background: #fff; color: #26314b; font: inherit; cursor: pointer; }
.ps footer select:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.ps button { border: 1px solid #dce1ec; background: #fff; border-radius: 8px; padding: 7px 13px; font: inherit; font-size: 0.82rem; font-weight: 600; color: #3b4663; white-space: nowrap; cursor: pointer; }
.ps button.is-view { background: #5740bb; border-color: #5740bb; color: #fff; }
.ps button:disabled { opacity: 0.55; cursor: not-allowed; }
.ps button:focus-visible, .ps a:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.ps-filters { display: flex; flex-wrap: wrap; gap: 12px; padding: 4px 20px 20px; }
.ps-filters label { display: grid; gap: 6px; flex: 0 1 180px; min-width: 140px; font-size: 0.78rem; font-weight: 600; color: #55617a; }
.ps-filters .is-search { flex: 1 1 240px; }
.ps-filters input, .ps-filters select { width: 100%; height: 40px; border: 1px solid #dce1ec; border-radius: 8px; padding: 0 12px; font: inherit; font-size: 0.86rem; font-weight: 400; color: #26314b; background-color: #fff; }
.ps-filters input:focus, .ps-filters select:focus { outline: 3px solid #e6e1f9; border-color: #8f80d8; }
.ps-filters > button { align-self: end; height: 40px; }
.ps-table { overflow-x: auto; }
.ps-table[aria-busy="true"] { opacity: 0.6; }
.ps table { width: 100%; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
.ps th { background: #fafbfe; color: #64708a; font-size: 0.75rem; font-weight: 600; text-align: left; padding: 12px; border-bottom: 1px solid #e8ebf3; white-space: nowrap; }
.ps td { padding: 14px 12px; border-bottom: 1px solid #eff1f7; vertical-align: middle; }
.ps small { display: block; margin-top: 2px; color: #64708a; font-size: 0.76rem; }
.ps-code { white-space: nowrap; }
.ps-code strong { color: #5443b5; font-weight: 600; }
.ps-name { min-width: 170px; max-width: 240px; overflow-wrap: anywhere; }
.ps-name strong { font-size: 0.975rem; font-weight: 700; line-height: 1.35; color: #17213a; }
.ps .is-num { text-align: right; white-space: nowrap; }
.ps tr > :first-child { padding-left: 20px; }
.ps-empty { text-align: center; padding: 48px !important; color: #64708a; }
.ps-error { margin: 0 20px 14px; padding: 12px; background: #fdeef0; color: #8d1b34; border-radius: 8px; }
</style>
