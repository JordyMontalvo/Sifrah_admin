<template>
  <div>
    <div class="pr-stats">
      <div><i class="fas fa-box" aria-hidden="true"></i><span>Packs vendidos</span><strong>{{ totals.quantity }}</strong></div>
      <div><i class="is-money" aria-hidden="true">S/</i><span>Venta de promociones</span><strong>{{ money(totals.amount) }}</strong></div>
      <template v-if="management">
        <div><i class="is-money" aria-hidden="true">S/</i><span>Costo de productos</span><strong :class="{ 'is-missing': totals.cost === null }">{{ totals.cost === null ? "Sin registrar" : money(totals.cost) }}</strong></div>
        <div><i class="is-money" aria-hidden="true">S/</i><span>Margen bruto referencial</span><strong :class="{ 'is-missing': totals.cost === null }">{{ totals.cost === null ? "Sin registrar" : money(totals.costedAmount - totals.cost) }}</strong></div>
      </template>
    </div>

    <div class="pr-list">
      <header>
        <h2>Resumen de ventas por promoción</h2>
        <p>Consulta cantidades{{ management ? ", venta y margen" : " y venta" }} por promoción. Abre los socios y pedidos asociados. Solo pedidos aprobados; ya incluidos en las recompras.</p>
      </header>
      <div class="pr-filters">
        <label>Promoción <select v-model="selected"><option value="">Todas</option><option v-for="p in promotions" :key="p.key" :value="p.key">{{ p.name }} · {{ money(p.price) }}</option></select></label>
        <label>Periodo comercial <select v-model="filters.period" @change="load"><option value="">Todos</option><option v-for="p in options.periods" :key="p.key" :value="p.key">{{ periodName(p.label) }}</option><option value="none">Sin periodo</option></select></label>
        <label>Año de registro <select v-model="filters.year" @change="load"><option value="">Todos</option><option v-for="y in years" :key="y" :value="y">{{ y }}</option></select></label>
        <label>Sede <select v-model="filters.office" @change="load"><option value="">Todas</option><option v-for="o in options.offices" :key="o.id" :value="o.id">{{ o.name }}</option></select></label>
        <button v-if="selected || filters.period || filters.year || filters.office" type="button" @click="clearFilters">Limpiar filtros</button>
      </div>
      <p v-if="management && totals.cost !== null && totals.costedQuantity < totals.quantity" class="pr-partial">Costo y margen cubren {{ totals.costedQuantity }} de {{ totals.quantity }} packs: los demás se vendieron sin costo registrado.</p>
      <p v-if="loadError" class="pr-error" role="alert">{{ loadError }} <button type="button" @click="load">Reintentar</button></p>

      <div class="pr-table" :aria-busy="String(loading)">
        <table>
          <thead><tr><th>Promoción / versión</th><th>Contenido del pack</th><th class="is-num">Cantidad vendida</th><th class="is-num">Precio por pack</th><th class="is-num">Monto vendido</th><template v-if="management"><th class="is-num">Costo total</th><th class="is-num">Margen bruto</th></template><th class="is-num">Puntos</th><th class="is-num">Acciones</th></tr></thead>
          <tbody>
            <template v-for="p in visible">
              <tr :key="p.key" :class="{ 'is-open': expanded === p.key }">
                <td><strong>{{ p.name }}</strong><small>{{ versionLabel(p) }}</small></td>
                <td><template v-if="p.content.length"><div v-for="(c, i) in p.content" :key="i">{{ c }}</div></template><span v-else class="is-missing">Sin registrar</span></td>
                <td class="is-num">{{ p.quantity }} {{ p.quantity === 1 ? "pack" : "packs" }}<small v-if="p.units !== null">{{ p.units }} unidades físicas</small></td>
                <td class="is-num">{{ money(p.price) }}</td>
                <td class="is-num"><strong>{{ money(p.amount) }}</strong></td>
                <template v-if="management">
                  <td v-if="p.cost !== null" class="is-num">{{ money(p.cost) }}</td>
                  <td v-else class="is-num is-missing">Sin registrar<small v-if="p.costed">Solo {{ p.costed }} de {{ p.quantity }} packs</small></td>
                  <td :class="['is-num', { 'is-missing': p.cost === null }]"><strong v-if="p.cost !== null" class="is-margin">{{ money(p.amount - p.cost) }}</strong><template v-else>—</template></td>
                </template>
                <td class="is-num">{{ p.points }} pts/pack<small>{{ p.points_total }} pts total</small></td>
                <td class="is-num"><button type="button" :aria-expanded="String(expanded === p.key)" @click="toggle(p)">{{ expanded === p.key ? "Ocultar" : "Ver socios y pedidos" }}</button></td>
              </tr>
              <tr v-if="expanded === p.key" :key="p.key + '-sales'" class="pr-sales">
                <td :colspan="management ? 9 : 7">
                  <p v-if="!sales" role="status">{{ salesError || "Cargando pedidos…" }}</p>
                  <table v-else>
                    <thead><tr><th>Pedido</th><th>Fecha</th><th>Socio</th><th>Sede</th><th class="is-num">Packs</th><th class="is-num">Importe</th><th></th></tr></thead>
                    <tbody>
                      <tr v-for="(s, i) in sales" :key="i">
                        <td><strong>{{ s.order_code || "Sin código" }}</strong><small>{{ kinds[s.kind] }}</small></td>
                        <td>{{ dateTime(s.date) }}</td>
                        <td>{{ s.customer }}<small v-if="s.dni">DNI: {{ s.dni }}</small></td>
                        <td>{{ s.office_name || "—" }}</td>
                        <td class="is-num">{{ s.quantity }}</td>
                        <td class="is-num">{{ money(s.amount) }}</td>
                        <td class="is-num"><button type="button" @click="$emit('open', { id: s.id, kind: s.kind })">Ver detalle</button></td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </template>
            <tr v-if="!visible.length && !loadError"><td :colspan="management ? 9 : 7" class="pr-empty">{{ loading ? "Cargando promociones…" : "No hay promociones vendidas con estos filtros." }}</td></tr>
          </tbody>
        </table>
      </div>
      <footer>{{ visible.length }} {{ visible.length === 1 ? "promoción distinta" : "promociones distintas" }} · {{ totals.quantity }} {{ totals.quantity === 1 ? "pack aprobado" : "packs aprobados" }}</footer>
    </div>
  </div>
</template>

<script>
import api from "@/api";
import { recallFilters, rememberFilters } from "@/access";
import { KINDS, money, dateTime, periodName, downloadCsv } from "@/orders-format";

export default {
  name: "PromotionsReport",
  props: { years: { type: Array, required: true } },
  data() {
    return {
      kinds: KINDS,
      filters: { period: "", year: "", office: "" },
      selected: "",
      promotions: [],
      management: false,
      options: { offices: [], periods: [] },
      loading: false,
      loadError: "",
      expanded: "",
      sales: null,
      salesError: "",
    };
  },
  watch: {
    selected: "remember",
  },
  computed: {
    visible() { return this.selected ? this.promotions.filter((p) => p.key === this.selected) : this.promotions; },
    totals() {
      const sum = (list, key) => list.reduce((t, p) => t + p[key], 0);
      const costed = this.visible.filter((p) => typeof p.cost === "number");
      return {
        quantity: sum(this.visible, "quantity"),
        amount: sum(this.visible, "amount"),
        // El margen compara solo ventas cuyo costo se conoce
        cost: costed.length ? sum(costed, "cost") : null,
        costedAmount: sum(costed, "amount"),
        costedQuantity: sum(costed, "quantity"),
      };
    },
  },
  created() {
    const { filters, selected } = recallFilters("promociones");
    this.filters = { ...this.filters, ...filters };
    this.selected = selected || "";
    this.load();
  },
  methods: {
    money, dateTime, periodName,
    /** PROMO-001 · DIC-2026 / V1 */
    versionLabel(p) {
      const [, month, year] = this.day(p.version.since).split("/");
      const name = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"][month - 1];
      return [p.code, `${name ? `${name}-${year} / ` : ""}V${p.version.number}`].filter(Boolean).join(" · ");
    },
    day(date) { return dateTime(date).split(" ")[0]; },
    remember() { rememberFilters("promociones", { filters: this.filters, selected: this.selected }); },
    clearFilters() {
      this.filters = { period: "", year: "", office: "" };
      this.selected = "";
      this.load();
    },
    async load() {
      this.remember();
      const request = (this.lastRequest = (this.lastRequest || 0) + 1);
      this.loading = true;
      this.loadError = "";
      this.expanded = "";
      try {
        const { data } = await api.orders.promotions(this.filters);
        if (request !== this.lastRequest) return;
        if (data.error) throw new Error(data.msg);
        this.promotions = data.promotions;
        this.management = data.management;
        this.options = data.options;
        if (!data.promotions.some((p) => p.key === this.selected)) this.selected = "";
      } catch (e) {
        if (request !== this.lastRequest) return;
        this.promotions = [];
        this.loadError = "No se pudieron cargar las promociones.";
      } finally {
        if (request === this.lastRequest) this.loading = false;
      }
    },
    async toggle(p) {
      const key = this.expanded === p.key ? "" : p.key;
      this.expanded = key;
      this.sales = null;
      this.salesError = "";
      if (!key) return;
      try {
        const { data } = await api.orders.promotions({ ...this.filters, promotion: key });
        if (data.error) throw new Error(data.msg);
        if (this.expanded === key) this.sales = data.sales;
      } catch (e) {
        if (this.expanded === key) this.salesError = "No se pudieron cargar los pedidos.";
      }
    },
    download() {
      downloadCsv(
        "promociones",
        ["Promoción", "Versión", "Contenido", "Primera venta", "Última venta", "Packs vendidos", "Pedidos", "Precio por pack", "Monto vendido", "Puntos por pack", "Puntos total", "Unidades físicas", ...(this.management ? ["Costo total", "Margen bruto"] : [])],
        this.visible.map((p) => [p.name, this.versionLabel(p), p.content.join(" + "), dateTime(p.first_sale), dateTime(p.last_sale), p.quantity, p.orders, p.price, p.amount, p.points, p.points_total, p.units === null ? "Sin registrar" : p.units,
          ...(this.management ? (p.cost === null ? ["Sin registrar", ""] : [p.cost, Math.round((p.amount - p.cost) * 100) / 100]) : [])])
      );
    },
  },
};
</script>

<style scoped>
.pr-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin: 20px 0; }
.pr-stats div { background: #fff; border: 1px solid #e8ebf3; border-radius: 12px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); padding: 18px 20px; }
.pr-stats i { float: right; width: 32px; line-height: 32px; text-align: center; border-radius: 9px; background: #f2effc; color: #6656c4; font-size: 0.8rem; }
.pr-stats i.is-money { font-style: normal; font-weight: 600; }
.pr-stats span { display: block; margin-bottom: 4px; font-size: 0.8rem; color: #64708a; }
.pr-stats strong { color: #1f2940; font-size: 1.4rem; font-weight: 700; line-height: 1.3; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; }
.pr-stats strong.is-missing { color: #707b94; font-size: 0.95rem; font-weight: 500; line-height: 1.82rem; letter-spacing: 0; }
.is-missing { color: #707b94; font-weight: 400; }
.pr-list { background: #fff; border: 1px solid #e8ebf3; border-radius: 12px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); overflow: hidden; }
.pr-list header { padding: 20px 20px 4px; }
.pr-list h2 { font-size: 1.1rem; font-weight: 700; margin-bottom: 4px; }
.pr-list header p { max-width: 120ch; font-size: 0.83rem; line-height: 1.5; color: #64708a; }
.is-margin { color: #17825d; }
.pr-list footer { padding: 16px 20px; font-size: 0.84rem; color: #64708a; }
.pr-filters { display: flex; flex-wrap: wrap; gap: 14px; padding: 16px 20px 20px; }
.pr-filters label { display: grid; gap: 6px; flex: 0 1 220px; min-width: 150px; font-size: 0.78rem; font-weight: 600; color: #55617a; }
.pr-filters select { border: 1px solid #dce1ec; border-radius: 8px; padding: 0 12px; font: inherit; font-size: 0.86rem; font-weight: 400; color: #26314b; background-color: #fff; width: 100%; height: 40px; transition: border-color 0.15s; appearance: none; padding-right: 32px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%2364708a' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 4.5 6 8l3.5-3.5'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 11px center; text-overflow: ellipsis; }
.pr-table { overflow-x: auto; }
.pr-table[aria-busy="true"] { opacity: 0.6; }
.pr-table table { width: 100%; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
.pr-table th { background: #fafbfe; color: #64708a; font-size: 0.75rem; font-weight: 600; text-align: left; padding: 12px; white-space: nowrap; border-bottom: 1px solid #e8ebf3; }
.pr-table td { padding: 14px 12px; border-bottom: 1px solid #eff1f7; vertical-align: middle; }
.pr-table small { display: block; margin-top: 2px; font-weight: 400; color: #64708a; font-size: 0.76rem; }
.pr-list button { border: 1px solid #dce1ec; background: #fff; border-radius: 8px; padding: 7px 13px; font: inherit; font-size: 0.82rem; font-weight: 600; color: #3b4663; cursor: pointer; transition: background 0.15s, border-color 0.15s; white-space: nowrap; }
.pr-list button:hover { background: #f7f5fd; border-color: #c9c0ee; color: #5443b5; }
.pr-list .pr-filters button { align-self: end; height: 40px; border-color: #d9d2f5; background: #f5f2fd; color: #5443b5; }
.pr-filters select:hover { border-color: #b9c1d3; }
.pr-filters select:focus-visible { outline: 3px solid #d9d2f5; border-color: #8f80d8; }
.pr-table tr > :first-child { padding-left: 20px; }
.pr-table tr > :last-child { padding-right: 20px; }
.pr-table .is-num { text-align: right; white-space: nowrap; }
.pr-table td strong { font-weight: 600; }
.pr-table tbody tr:not(.pr-sales):hover > td, .pr-table tr.is-open > td { background: #fbfaff; }
.pr-list button:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.pr-sales > td { background: #faf9fe; padding: 16px 20px; }
.pr-sales table { background: #fff; border: 1px solid #e8ebf3; border-radius: 10px; border-collapse: separate; border-spacing: 0; overflow: hidden; }
.pr-empty { text-align: center; padding: 48px !important; color: #64708a; }
.pr-partial { margin: 0 16px 14px; font-size: 0.84rem; color: #865200; }
.pr-error { margin: 0 16px 14px; padding: 12px; background: #fdeef0; color: #8d1b34; border-radius: 8px; }
</style>
