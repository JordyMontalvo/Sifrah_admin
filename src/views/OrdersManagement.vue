<template>
  <Layout>
    <section class="om" :class="{ 'is-collapsed': collapsed }">
      <aside class="om-side" aria-label="Áreas de gestión de pedidos">
        <button class="om-toggle" type="button" :aria-expanded="String(!collapsed)" aria-label="Plegar o desplegar el menú" @click="collapsed = !collapsed"><i class="fas fa-bars"></i></button>
        <p>Menú administrativo</p>
        <router-link v-if="canUse('comercial')" to="/gestion-pedidos/comercial" title="Comercial"><i class="fas fa-clipboard-list"></i><span>Comercial</span></router-link>
        <router-link v-if="canUse('finanzas')" to="/gestion-pedidos/finanzas" title="Finanzas"><i class="fas fa-coins"></i><span>Finanzas</span></router-link>
        <router-link v-if="canUse('despachos')" to="/gestion-pedidos/despachos" title="Despachos"><i class="fas fa-truck"></i><span>Despachos</span></router-link>
        <p>Administración</p>
        <small>{{ access.full ? "Administrador" : "Cuenta de equipo" }}</small>
      </aside>

      <main class="om-main">
        <header class="om-head">
          <div>
            <p>{{ breadcrumb }}</p>
            <h1>{{ isFinance ? "Validación de pagos" : isDispatch ? "Gestión de despachos" : isPromotions ? "Promociones vendidas" : "Gestión de pedidos" }}</h1>
          </div>
          <div class="om-head-actions">
            <button type="button" class="is-export" :disabled="exporting || (!isPromotions && !total)" @click="download">{{ exporting ? "Generando…" : "Descargar Excel (CSV)" }}</button>
            <button type="button" @click="openTool('/reports')">Ver Analytics</button>
            <button type="button" @click="openTool('/auto-healer-logs')">Logs de Auto-Sanador</button>
          </div>
        </header>

        <div class="om-body">
          <nav class="om-tabs" aria-label="Tipo de pedido">
            <button v-for="t in kindTabs" :key="t.key" type="button" :class="{ active: filters.kind === t.key }" @click="setKind(t.key)">{{ t.label }}</button>
          </nav>

          <PromotionSales v-if="isPromotions" ref="promotions" :years="years" @open="open" />
          <template v-else>
          <div class="om-stats">
            <div v-for="s in statCards" :key="s.label"><i :class="s.icon ? ['fas', s.icon] : 'is-money'" aria-hidden="true">{{ s.icon ? "" : "S/" }}</i><span>{{ s.label }}</span><strong>{{ s.value }}</strong></div>
          </div>

          <div class="om-list">
            <div class="om-list-head">
              <h2>{{ isFinance ? "Bandeja de pagos" : isDispatch ? "Pedidos y entregas" : listTitle }}</h2>
              <div>
                <button type="button" :class="{ 'has-filters': activeFilters }" @click="clearFilters">Limpiar filtros{{ activeFilters ? ` (${activeFilters})` : "" }}</button>
                <button type="button" :disabled="loading" @click="load">Actualizar</button>
              </div>
            </div>

            <form ref="filters" class="om-filters" @submit.prevent="applyFilters">
              <label class="is-search">Buscar <input v-model="filters.search" type="search" :placeholder="isFinance ? 'Código, nombre, DNI o N° de operación' : 'Código de pedido, nombre o DNI…'" @input="searchSoon" /></label>
              <label>Periodo comercial <select v-model="filters.period" @change="applyFilters"><option value="">Todos</option><option v-for="p in options.periods" :key="p.key" :value="p.key">{{ periodName(p.label) }}</option><option value="none">Sin periodo</option></select></label>
              <label>Año de registro <select v-model="filters.year" @change="applyFilters"><option value="">Todos</option><option v-for="y in years" :key="y" :value="y">{{ y }}</option></select></label>
              <label>Sede <select v-model="filters.office" @change="applyFilters"><option value="">Todas</option><option v-for="o in filterOffices" :key="o.id" :value="o.id">{{ o.name }}</option></select></label>
              <template v-if="isDispatch">
              <label class="is-status">Estado de pago <select v-model="filters.status" @change="applyFilters"><option value="">Todos</option><option value="approved">Aprobado</option><option value="cancel_requested">Anulación solicitada</option></select></label>
              <label>Estado de entrega <select v-model="filters.delivery" @change="applyFilters"><option value="">Todos</option><option value="pending">Pendiente</option><option value="transit">En tránsito</option><option value="partial">Entrega parcial</option><option value="complete">Entregado</option></select></label>
              <label>Modalidad <select v-model="filters.method" @change="applyFilters"><option value="">Todas</option><option value="pickup">Recojo en sede</option><option value="delivery">Delivery</option></select></label>
              </template>
              <label v-if="!isDispatch" class="is-status">Estado de pago <select v-model="filters.status" @change="applyFilters"><option value="">Todos</option><option value="pending">Pendiente</option><option value="approved">Aprobado</option><option value="rejected">Rechazado</option><option value="cancelled">Anulado</option><option value="cancel_requested">Anulación solicitada</option></select></label>
              <label v-if="!isDispatch">Medio de pago <select v-model="filters.channel" @change="applyFilters"><option value="">Todos</option><option v-for="c in options.channels" :key="c" :value="c">{{ c }}</option></select></label>
            </form>
            <div v-if="overflowing" class="om-filters-hint">
              <span>Todos los filtros en una fila · desplaza para ver los demás</span>
              <button type="button" aria-label="Ver filtros anteriores" @click="scrollFilters(-1)">‹</button>
              <button type="button" aria-label="Ver más filtros" @click="scrollFilters(1)">›</button>
            </div>

            <p v-if="loadError" class="om-error" role="alert">{{ loadError }} <button type="button" @click="load">Reintentar</button></p>

            <div class="om-table" :aria-busy="String(loading)">
              <table>
                <thead>
                  <tr v-if="isFinance"><th>Código de pedido</th><th>Fecha / periodo</th><th>Socio / cliente</th><th>Tipo de pedido</th><th class="om-num">Total pedido</th><th>Composición de pago</th><th>Canal / N° operación</th><th>Estado de pago / revisión</th><th>Acciones</th></tr>
                  <tr v-else-if="isDispatch"><th>Código de pedido</th><th>Fecha / periodo</th><th>Usuario</th><th>Sede</th><th>Modalidad</th><th>Productos</th><th class="om-num">Entregados</th><th>Entrega</th><th>Acciones</th></tr>
                  <tr v-else><th>Código de pedido</th><th>Fecha / periodo</th><th>Usuario</th><th v-if="showsSponsor">{{ filters.kind === "store" ? "Vendido por" : "Patrocinador" }}</th><th>Sede</th><th v-if="filters.kind === 'affiliation'">Plan</th><th>Productos</th><th class="om-num">Puntos</th><th class="om-num">Total</th><th v-if="filters.kind === 'savings'">Forma de pago</th><th>Pago</th><th>Entrega</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  <tr v-for="o in orders" :key="o.kind + o.id">
                    <td class="om-code"><button v-if="o.order_code" type="button" :title="`Copiar ${o.order_code}`" @click="copy(o.order_code)">{{ o.order_code }} <i class="far fa-copy"></i></button><span v-else>Sin código</span></td>
                    <td class="om-date">{{ dateTime(o.date) }}<small>{{ periodName(o.period_label) }}</small></td>
                    <td class="om-name"><strong>{{ o.customer.name }}</strong><small v-if="o.customer.dni">DNI: {{ o.customer.dni }}</small><small v-if="o.customer.phone">Cel. {{ phone(o.customer.phone) }}</small></td>
                    <template v-if="isFinance">
                      <td class="om-kind">{{ kinds[o.kind] }}<small v-if="o.is_upgrade">Upgrade</small></td>
                      <td class="om-num">{{ money(o.total) }}</td>
                      <td>
                        <OrderTag :tone="paymentTone(o)">{{ paymentTitle(o) }}</OrderTag>
                        <small v-for="line in paymentLines(o)" :key="line">{{ line }}</small>
                        <small v-if="o.payment.missing > 0" class="om-missing">Faltan {{ money(o.payment.missing) }}</small>
                        <small v-if="o.payment.excess > 0" class="om-excess">Excedente por regularizar: {{ money(o.payment.excess) }}</small>
                      </td>
                      <td class="om-ref">{{ externalNames(o) }}<small v-for="v in o.vouchers" :key="v.index">{{ v.number ? `N° ${v.number}` : "Sin número" }}</small><small v-for="p in extraReferences(o)" :key="p.id">N° {{ p.reference }}</small></td>
                    </template>
                    <template v-else-if="isDispatch">
                      <td>{{ o.office_name || "—" }}</td>
                      <td>{{ o.delivery.method === "delivery" ? "Delivery" : "Recojo en sede" }}</td>
                      <td :title="o.products.map((p) => `${p.name} x${p.quantity}`).join(', ')">{{ o.delivery.total }} {{ o.delivery.total === 1 ? "unidad" : "unidades" }}<small>{{ o.products.length }} {{ o.products.length === 1 ? "producto" : "productos distintos" }}</small></td>
                      <td class="om-num">{{ o.delivery.picked }} / {{ o.delivery.total }}</td>
                    </template>
                    <template v-else>
                      <template v-if="showsSponsor">
                        <td v-if="o.seller" class="om-name">{{ o.seller.name || "—" }}<small v-if="o.seller.dni">DNI: {{ o.seller.dni }}</small></td>
                        <td v-else-if="o.sponsor" class="om-name">{{ o.sponsor.name }}<small v-if="o.sponsor.dni">DNI: {{ o.sponsor.dni }}</small><OrderTag :tone="sponsorTone(o.sponsor.status)">{{ o.sponsor.label }}</OrderTag></td>
                        <td v-else>—</td>
                      </template>
                      <td>{{ o.office_name || (o.delivery.method === "delivery" ? "Delivery" : "—") }}</td>
                      <td v-if="filters.kind === 'affiliation'">{{ o.plan || "—" }}<small v-if="o.is_upgrade">Upgrade</small></td>
                      <td :title="o.products.map((p) => `${p.name} x${p.quantity}`).join(', ')">{{ o.delivery.total }} {{ o.delivery.total === 1 ? "unidad" : "unidades" }}<small>{{ o.products.length }} {{ o.products.length === 1 ? "producto" : "productos distintos" }}</small></td>
                      <td class="om-num">{{ o.points }} pts</td>
                      <td class="om-num">{{ money(o.total) }}</td>
                      <td v-if="filters.kind === 'savings'"><OrderTag :tone="paymentTone(o)">{{ paymentTitle(o) }}</OrderTag><small v-for="line in paymentLines(o)" :key="line">{{ line }}</small></td>
                    </template>
                    <td v-if="!isDispatch"><OrderTag :tone="statusTone(o.status)">{{ statusLabel(o.status) }}</OrderTag><small v-if="isFinance && reviewLabel(o)">{{ reviewLabel(o) }}</small><small v-if="o.cancel_requested && o.status === 'approved'">Anulación solicitada</small></td>
                    <td v-if="!isFinance"><OrderTag :tone="deliveryTone(o)">{{ deliveryLabel(o) }}</OrderTag><small v-if="isDispatch && o.cancel_requested">Anulación solicitada</small></td>
                    <td><button type="button" class="om-action" :class="actionClass(o)" @click="open(o)">{{ actionLabel(o) }}</button></td>
                  </tr>
                  <tr v-if="!orders.length && !loadError"><td colspan="12" class="om-empty">{{ loading ? "Cargando pedidos…" : "No hay pedidos con estos filtros." }}</td></tr>
                </tbody>
              </table>
            </div>

            <footer class="om-pages">
              <span>{{ total }} {{ total === 1 ? "registro" : "registros" }}</span>
              <div>
                <label>Mostrar: <select v-model.number="limit" @change="applyFilters"><option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option></select></label>
                <button type="button" :disabled="loading || page <= 1" @click="goTo(page - 1)">Anterior</button>
                <span>Página {{ page }} de {{ totalPages }}</span>
                <button type="button" :disabled="loading || page >= totalPages" @click="goTo(page + 1)">Siguiente</button>
              </div>
            </footer>
          </div>
          </template>
        </div>
      </main>

      <OrderDetailPanel
        v-if="selected"
        :id="selected.id"
        :kind="selected.kind"
        :area="area"
        :channels="options.correction_channels"
        :reject-reasons="options.reject_reasons"
        :offices="options.offices"
        :can-open-finance="canUse('finanzas')"
        @close="close"
        @copy="copy"
        @open-finance="openFinance"
        @notify="notify"
        @changed="load"
      />
      <div v-if="toast" class="om-toast" :class="{ 'is-error': !toast.ok }" role="status">{{ toast.text }}</div>
    </section>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import OrderTag from "@/components/OrderTag";
import PromotionSales from "@/components/PromotionSales";
import OrderDetailPanel from "@/components/OrderDetailPanel";
import api from "@/api";
import { currentAccess, viewQuery, recallFilters, rememberFilters } from "@/access";
import {
  KINDS, PAGE_SIZES, money, dateTime, statusLabel, statusTone, deliveryLabel, deliveryTone, sponsorTone, externalNames, paymentTitle, paymentTone, paymentLines,
  periodName, phone, registrationYears, downloadCsv,
} from "@/orders-format";

const emptyFilters = (kind) => ({ kind, search: "", period: "", year: "", office: "", status: "", channel: "", delivery: "", method: "" });

export default {
  name: "OrdersManagement",
  components: { Layout, OrderDetailPanel, OrderTag, PromotionSales },
  data() {
    return {
      kinds: KINDS,
      pageSizes: PAGE_SIZES,
      limit: 20,
      access: currentAccess(),
      collapsed: false,
      filters: emptyFilters("affiliation"),
      orders: [],
      stats: {},
      options: { offices: [], periods: [], channels: [], correction_channels: [], reject_reasons: [] },
      total: 0,
      page: 1,
      totalPages: 1,
      loading: false,
      loadError: "",
      exporting: false,
      selected: null,
      toast: null,
      overflowing: false,
    };
  },
  computed: {
    area() { return this.$route.params.area; },
    isFinance() { return this.area === "finanzas"; },
    isDispatch() { return this.area === "despachos"; },
    isCommercial() { return !this.isFinance && !this.isDispatch; },
    /** En Despachos, una cuenta de equipo solo filtra entre sus sedes. */
    filterOffices() {
      const mine = this.access.offices;
      return this.isDispatch && !mine.includes("all") ? this.options.offices.filter((o) => mine.includes(o.id)) : this.options.offices;
    },
    activeFilters() { return Object.keys(this.filters).filter((k) => k !== "kind" && this.filters[k]).length; },
    /** En Recompras el patrocinador se consulta en «Ver detalle». */
    showsSponsor() { return this.filters.kind !== "activation"; },
    isPromotions() { return this.filters.kind === "promotions"; },
    kindTabs() {
      const tabs = [
        { key: "affiliation", label: "Afiliaciones" },
        { key: "activation", label: "Recompras / Activaciones" },
        { key: "savings", label: "Canjes Bono Ahorro" },
        { key: "store", label: "Tienda externa" },
      ];
      return !this.isCommercial ? [{ key: "all", label: "Todos" }, ...tabs] : [...tabs, { key: "promotions", label: "Promociones" }];
    },
    breadcrumb() {
      if (this.isFinance) return "Finanzas / Validación de pagos";
      if (this.isDispatch) return "Despachos / Gestión de despachos";
      const tab = this.kindTabs.find((t) => t.key === this.filters.kind);
      return `Comercial / ${tab ? tab.label : "Pedidos"}`;
    },
    listTitle() {
      return { affiliation: "Lista de afiliaciones", activation: "Lista de recompras / activaciones", savings: "Lista de canjes Bono Ahorro", store: "Lista de tienda externa" }[this.filters.kind];
    },
    years: registrationYears,
    statCards() {
      const s = this.stats;
      if (this.isDispatch) {
        return [
          { icon: "fa-box", label: "Pedidos liberados", value: s.approved || 0 },
          { icon: "fa-clock", label: "Pendientes", value: s.delivery_pending || 0 },
          { icon: "fa-adjust", label: "Entregas parciales", value: s.delivery_partial || 0 },
          { icon: "fa-check", label: "Entregados", value: s.delivery_complete || 0 },
        ];
      }
      return this.isFinance
        ? [
            { icon: "fa-receipt", label: "Operaciones", value: s.total || 0 },
            { icon: "fa-check", label: "Pagos aprobados", value: s.approved || 0 },
            { icon: "fa-clock", label: "Monto externo por validar", value: money(s.external_pending) },
            { label: "Ingreso externo aprobado", value: money(s.external_approved) },
          ]
        : [
            { icon: "fa-clipboard-list", label: "Total registros", value: s.total || 0 },
            { icon: "fa-check", label: "Aprobados", value: s.approved || 0 },
            { icon: "fa-clock", label: "Pendientes", value: s.pending || 0 },
            { label: "Monto de pedidos aprobados", value: money(s.approved_amount) },
          ];
    },
  },
  watch: {
    "$route.query.pedido"() { this.openFromLink(); },
    area() {
      // «Abrir pago en Finanzas» conserva el pedido abierto al cambiar de área
      if (!this.keepSelected) this.selected = null;
      this.keepSelected = false;
      this.resetArea();
      this.openFromLink();
    },
  },
  created() {
    this.resetArea();
    this.openFromLink();
  },
  mounted() {
    window.addEventListener("resize", this.measureFilters);
    this.measureFilters();
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.measureFilters);
    clearTimeout(this.searchTimer);
    clearTimeout(this.toastTimer);
  },
  methods: {
    money, dateTime, statusLabel, statusTone, deliveryLabel, deliveryTone, sponsorTone, externalNames, paymentTitle, paymentTone, paymentLines, periodName, phone,
    extraReferences(o) { return o.payment.parts.filter((p) => p.reference); },
    /** Sale del estado del pago: el sistema no guarda una revisión aparte. */
    reviewLabel(o) {
      if (o.payment.mode === "bonus" || o.payment.mode === "balance") return "Sin voucher";
      return { pending: "Por revisar", approved: "Revisado", rejected: "Revisado" }[o.status] || "";
    },
    /** Las flechas solo aparecen si hay filtros fuera de la vista. */
    async measureFilters() {
      await this.$nextTick();
      const row = this.$refs.filters;
      this.overflowing = !!row && row.scrollWidth > row.clientWidth + 1;
    },
    scrollFilters(direction) {
      this.$refs.filters.scrollBy({ left: direction * 240, behavior: "smooth" });
    },
    resetArea() {
      // Cada área vuelve con los filtros y la página que tenía
      const { filters, page, limit } = recallFilters(this.area);
      this.filters = { ...emptyFilters(this.isCommercial ? "affiliation" : "all"), ...filters };
      this.orders = [];
      clearTimeout(this.searchTimer);
      this.page = page || 1;
      this.limit = PAGE_SIZES.includes(limit) ? limit : 20;
      this.load();
    },
    setKind(kind) {
      this.filters.kind = kind;
      this.orders = [];
      this.applyFilters();
    },
    clearFilters() {
      this.filters = emptyFilters(this.filters.kind);
      this.applyFilters();
    },
    applyFilters() {
      clearTimeout(this.searchTimer);
      this.page = 1;
      this.load();
    },
    searchSoon() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(this.applyFilters, 400);
    },
    goTo(page) {
      this.page = page;
      this.load();
    },
    async load() {
      // Solo cuenta la última petición: una respuesta lenta no pisa a la nueva
      const request = (this.lastRequest = (this.lastRequest || 0) + 1);
      rememberFilters(this.area, { filters: this.filters, page: this.page, limit: this.limit });
      if (this.isPromotions) {
        this.loading = false;
        return; // esa pestaña carga su propio reporte
      }
      this.measureFilters();
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await api.orders.GET({ ...this.filters, area: this.area, page: this.page, limit: this.limit });
        if (request !== this.lastRequest) return;
        if (data.error) throw new Error(data.msg);
        this.orders = data.orders;
        this.stats = data.stats;
        this.options = data.options;
        this.total = data.total;
        this.page = data.page;
        this.totalPages = data.totalPages;
      } catch (e) {
        if (request !== this.lastRequest) return;
        this.orders = [];
        this.loadError = "No se pudieron cargar los pedidos.";
      } finally {
        if (request === this.lastRequest) this.loading = false;
      }
    },
    actionClass(o) {
      if (this.isDispatch) return `is-${o.delivery.state}-delivery`;
      if (!this.isFinance) return "is-view";
      return { "is-pending": o.status === "pending", "is-approved": o.status === "approved", "is-void": ["cancelled", "rejected"].includes(o.status) };
    },
    actionLabel(o) {
      if (this.isDispatch) return { partial: "Continuar entrega", complete: "Ver detalle de entrega" }[o.delivery.state] || "Gestionar despacho";
      if (!this.isFinance) return "Ver detalle";
      const noExternal = o.payment.mode === "bonus" || o.payment.mode === "balance";
      if (o.status === "pending") return noExternal ? (o.kind === "savings" ? "Revisar canje" : "Revisar pedido") : "Validar pago";
      if (o.status === "rejected") return "Ver rechazo";
      if (o.status === "cancelled") return "Ver anulación";
      if (o.payment.mode === "bonus") return "Ver canje";
      return o.payment.mode === "balance" ? "Ver pago con saldo" : "Ver pago aprobado";
    },
    canUse(area) { return this.access.areas.includes(area); },
    open(o) { this.selected = { id: o.id, kind: o.kind }; },
    /** Las pestañas anteriores llegan aquí con el pedido en la dirección. */
    openFromLink() {
      const { pedido, tipo } = this.$route.query;
      if (pedido && KINDS[tipo]) this.selected = { id: String(pedido), kind: tipo };
    },
    close() {
      this.selected = null;
      if (this.$route.query.pedido) this.$router.replace({ path: this.$route.path });
    },
    openTool(path) {
      const filters = this.isPromotions
        ? { ...this.$refs.promotions.filters, promotion: this.$refs.promotions.selected, kind: "promotions" }
        : { ...this.filters };
      const office = [...this.options.offices, ...((this.$refs.promotions || {}).options || { offices: [] }).offices].find((o) => o.id === filters.office);
      if (office) filters.office_name = office.name;
      this.$router.push({ path, query: viewQuery(this.area, filters) });
    },
    openFinance() {
      this.keepSelected = true;
      this.$router.push("/gestion-pedidos/finanzas");
    },
    notify(toast) {
      clearTimeout(this.toastTimer);
      this.toast = toast;
      this.toastTimer = setTimeout(() => { this.toast = null; }, toast.ok ? 3000 : 7000);
    },
    async copy(code) {
      try {
        await navigator.clipboard.writeText(code);
        this.notify({ ok: true, text: `${code} copiado` });
      } catch (e) {
        this.notify({ ok: false, text: "No se pudo copiar el código" });
      }
    },
    async download() {
      this.exporting = true;
      try {
        if (this.isPromotions) {
          await this.$refs.promotions.download();
          return;
        }
        const { data } = await api.orders.GET({ ...this.filters, area: this.area, export: 1 });
        if (data.error) throw new Error(data.msg);
        const head = ["Código", "Tipo", "Fecha", "Periodo", "Cliente", "DNI", "Celular", "Patrocinador / vendedor", "Estado patrocinador", "Sede", "Plan", "Productos", "Puntos", "Total", "Saldo", "Bono Ahorro", "Pago externo", "Importe recibido", "Por regularizar", "Medio de pago", "N° operación", "Estado de pago", "Modalidad", "Entrega", "Unidades entregadas", "Unidades total"];
        const rows = data.orders.map((o) => [
          o.order_code, KINDS[o.kind], dateTime(o.date), o.period_label, o.customer.name, o.customer.dni, o.customer.phone,
          (o.seller || o.sponsor || {}).name, o.seller ? "" : (o.sponsor || {}).label, o.office_name, o.plan,
          o.products.map((p) => `${p.name} x${p.quantity}`).join("; "), o.points, o.total,
          ...(o.payment.mode === "unknown" ? ["Sin detalle", "", "", "", ""] : [o.payment.balance, o.payment.bonus, o.payment.external, o.payment.received, o.payment.excess]),
          externalNames(o), [...o.vouchers.map((v) => v.number), ...o.payment.parts.map((p) => p.reference)].filter(Boolean).join(" / "), statusLabel(o.status),
          o.delivery.method === "delivery" ? "Delivery" : "Recojo en sede", deliveryLabel(o), o.delivery.picked, o.delivery.total,
        ]);
        downloadCsv(`pedidos-${this.area}`, head, rows);
      } catch (e) {
        this.notify({ ok: false, text: "No se pudo generar el reporte" });
      } finally {
        this.exporting = false;
      }
    },
  },
};
</script>

<style scoped>
.om { display: flex; min-height: 80vh; background: #f7f8fc; color: #1f2940; }
.om-side { width: 208px; flex-shrink: 0; background: #fff; border-right: 1px solid #e8ebf3; padding: 16px 12px; }
.om-side a { display: flex; align-items: center; gap: 12px; padding: 10px 12px; margin-bottom: 4px; border-radius: 8px; color: #3b4663; font-weight: 600; font-size: 0.88rem; transition: background 0.15s, color 0.15s; }
.om-side p { padding: 16px 12px 8px; font-size: 0.7rem; font-weight: 600; color: #707b94; text-transform: uppercase; letter-spacing: 0.04em; }
.om-side small { padding: 0 12px; font-size: 0.8rem; color: #64708a; }
.is-collapsed .om-side p, .is-collapsed .om-side small { display: none; }
.om-side a:hover { background: #f8f7fd; }
.om-side a.router-link-active { background: #f0edfc; color: #5443b5; }
.om-side i { width: 18px; text-align: center; }
.om-toggle { border: 0; background: none; padding: 10px 12px; font-size: 1rem; cursor: pointer; color: #45539b; }
.is-collapsed .om-side { width: 62px; }
.is-collapsed .om-side span { display: none; }
.om-main { flex: 1; min-width: 0; }
.om-head { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; padding: 22px 28px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.om-head p { font-size: 0.8rem; opacity: 0.9; margin-bottom: 2px; }
.om-head h1 { font-size: 1.5rem; font-weight: 700; letter-spacing: -0.01em; line-height: 1.3; }
.om-head-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.om-head-actions a, .om-head-actions button { border: 1px solid rgba(255, 255, 255, 0.32); background: rgba(255, 255, 255, 0.12); color: #fff; border-radius: 8px; padding: 9px 14px; font: inherit; font-size: 0.83rem; font-weight: 600; cursor: pointer; transition: filter 0.15s, background 0.15s; }
.om-head-actions .is-export { background: #00a5bf; border-color: #00a5bf; }
.om-body { padding: 24px 28px 48px; }
.om-tabs { display: flex; gap: 4px; overflow-x: auto; background: #fff; border: 1px solid #e8ebf3; border-radius: 12px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); padding: 6px; }
.om-tabs button { border: 0; background: none; border-radius: 8px; padding: 9px 14px; font: inherit; font-size: 0.85rem; font-weight: 600; color: #5b6780; white-space: nowrap; cursor: pointer; transition: background 0.15s, color 0.15s; }
.om-tabs button.active { background: #f0edfc; color: #5443b5; }
.om-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 20px 0; }
.om-stats div { background: #fff; border: 1px solid #e8ebf3; border-radius: 12px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); padding: 18px 20px; }
.om-stats i { float: right; width: 32px; line-height: 32px; text-align: center; border-radius: 9px; background: #f2effc; color: #6656c4; font-size: 0.8rem; }
.om-stats i.is-money { font-style: normal; font-weight: 600; }
.om-stats span { display: block; margin-bottom: 4px; font-size: 0.8rem; color: #64708a; }
.om-stats strong { color: inherit; font-size: 1.4rem; font-weight: 700; line-height: 1.3; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; }
.om-list { background: #fff; border: 1px solid #e8ebf3; border-radius: 12px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); overflow: hidden; }
.om-list-head, .om-pages { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 16px 20px; }
.om-list-head h2 { font-size: 1.1rem; font-weight: 700; }
.om-list-head div, .om-pages div { display: flex; gap: 8px; align-items: center; }
.om-pages { font-size: 0.84rem; color: #64708a; }
.om-pages label { display: inline-flex; align-items: center; gap: 6px; margin-right: 8px; }
.om-pages select { height: 34px; border: 1px solid #dce1ec; border-radius: 8px; padding: 0 8px; background: #fff; color: #26314b; font: inherit; cursor: pointer; }
.om-pages select:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.om-list-head button, .om-pages button, .om-error button { border: 1px solid #dce1ec; background: #fff; border-radius: 8px; padding: 7px 13px; font: inherit; font-size: 0.82rem; font-weight: 600; color: #3b4663; cursor: pointer; transition: background 0.15s, border-color 0.15s; }
.om-list-head button:hover:not(:disabled), .om-pages button:hover:not(:disabled) { background: #f7f5fd; border-color: #c9c0ee; color: #5443b5; }
.om-tabs button:hover:not(.active) { background: #f8f9fc; color: #26314b; }
.om-head-actions button:hover:not(:disabled), .om-action:hover { filter: brightness(0.97); }
.om-list-head button.has-filters { background: #f5f2fd; border-color: #d9d2f5; color: #5443b5; }
.om button:disabled { opacity: 0.55; cursor: not-allowed; }
.om button:focus-visible, .om a:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.om-filters-hint { display: flex; align-items: center; gap: 6px; padding: 0 20px 14px; font-size: 0.78rem; color: #64708a; }
.om-filters-hint span { margin-right: auto; }
.om-filters-hint button { border: 1px solid #dce1ec; background: #fff; border-radius: 8px; width: 28px; height: 28px; font: inherit; font-weight: 600; color: #3b4663; cursor: pointer; }
.om-filters { display: flex; overflow-x: auto; scrollbar-width: thin; scrollbar-color: #dce1ec transparent; gap: 12px; padding: 4px 20px 20px; }
.om-filters label { display: grid; gap: 6px; flex: 0 0 140px; font-size: 0.78rem; font-weight: 600; color: #55617a; }
.om-filters .is-status { flex-basis: 190px; }
.om-filters .is-search { flex: 1 0 240px; }
.om-filters input, .om-filters select { border: 1px solid #dce1ec; border-radius: 8px; padding: 0 12px; font: inherit; font-size: 0.86rem; font-weight: 400; color: #26314b; background-color: #fff; width: 100%; height: 40px; transition: border-color 0.15s; }
.om-filters select { appearance: none; padding-right: 32px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%2364708a' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 4.5 6 8l3.5-3.5'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 11px center; text-overflow: ellipsis; }
.om-filters input:hover, .om-filters select:hover { border-color: #b9c1d3; }
.om-filters input:focus, .om-filters select:focus { outline: 3px solid #e6e1f9; border-color: #8f80d8; }
.om-table { overflow-x: auto; }
.om-table th.om-num, .om-table td.om-num { text-align: right; }
.om-table[aria-busy="true"] { opacity: 0.6; }
.om-table tr > :first-child { padding-left: 20px; }
.om-table tr > :last-child { padding-right: 20px; }
/* La acción queda a la vista aunque la tabla se desplace */
.om-table th:last-child, .om-table td:last-child:not(.om-empty) { position: sticky; right: 0; background: #fff; box-shadow: -6px 0 8px -6px rgba(23, 33, 58, 0.16); }
.om-table th:last-child { background: #fafbfe; }
.om-table tbody tr:hover > td { background: #fbfaff; }
.om-table table { width: 100%; font-size: 0.85rem; font-variant-numeric: tabular-nums; }
.om-table th { background: #fafbfe; color: #64708a; font-size: 0.75rem; font-weight: 600; text-align: left; padding: 12px; border-bottom: 1px solid #e8ebf3; }
.om-table td { padding: 14px 12px; border-bottom: 1px solid #eff1f7; vertical-align: middle; }
.om-table small { display: block; margin-top: 2px; color: #64708a; font-size: 0.76rem; }
.om-num, .om-code, .om-date, .om-table small { white-space: nowrap; }
.om-code button { border: 0; background: none; padding: 0; font: inherit; font-weight: 600; color: #5443b5; cursor: pointer; }
.om-code span { color: #64708a; }
.om-name { width: 165px; min-width: 135px; max-width: 190px; overflow-wrap: anywhere; }
.om-name strong { font-size: 0.975rem; font-weight: 700; line-height: 1.35; color: #17213a; }
.om-kind { min-width: 85px; }
.om-ref { min-width: 90px; }
.om-ref small { max-width: 160px; white-space: normal !important; overflow-wrap: anywhere; }
.om-table small.om-missing { color: #b91c1c; font-weight: 600; }
.om-table small.om-excess { color: #b45309; font-weight: 600; }
.om-action { border: 1px solid #cfe8dc; background: #f1faf6; color: #11694a; border-radius: 8px; padding: 7px 13px; font: inherit; font-size: 0.8rem; font-weight: 600; white-space: nowrap; cursor: pointer; transition: filter 0.15s; }
.om-action.is-view { background: #5740bb; border-color: #5740bb; color: #fff; }
.om-action.is-pending { background: #f5c338; border-color: #e0ad1c; color: #192538; }
.om-action.is-approved { background: #087c4d; border-color: #087c4d; color: #fff; }
.om-action.is-void { background: #b91c1c; border-color: #b91c1c; color: #fff; }
.om-action.is-pending-delivery, .om-action.is-transit-delivery { background: #5025af; border-color: #5025af; color: #fff; }
.om-action.is-partial-delivery { background: #b45309; border-color: #b45309; color: #fff; }
.om-action.is-complete-delivery { background: #1859b8; border-color: #1859b8; color: #fff; }
.om-empty { text-align: center; padding: 40px !important; color: #64708a; }
.om-error { margin: 0 16px 14px; padding: 12px; background: #fdeef0; color: #8d1b34; border-radius: 8px; }
.om-toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 1100; background: #2b2d4f; color: #fff; padding: 12px 20px; border-radius: 10px; font-size: 0.9rem; font-weight: 600; max-width: 90vw; box-shadow: 0 8px 24px rgba(23, 33, 58, 0.2); }
.om-toast.is-error { background: #a61f3c; }
@media (max-width: 1500px) {
  .om-table th, .om-table td { padding-left: 8px; padding-right: 8px; }
  .om-table tr > :first-child { padding-left: 16px; }
  .om-table tr > :last-child { padding-right: 12px; }
  .om-action { padding-left: 10px; padding-right: 10px; }
}
@media (max-width: 900px) {
  .om { flex-direction: column; }
  .om-side, .is-collapsed .om-side { width: 100%; display: flex; overflow-x: auto; padding: 8px; }
  .om-toggle, .om-side p, .om-side small { display: none; }
  .om-side a { white-space: nowrap; }
  .is-collapsed .om-side span { display: inline; }
  .om-stats { grid-template-columns: 1fr 1fr; }
  .om-head, .om-body { padding-left: 14px; padding-right: 14px; }
}
</style>
