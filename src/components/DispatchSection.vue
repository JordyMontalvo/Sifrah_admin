<template>
  <div>
    <section class="ds-box is-data">
      <h3>Datos del despacho</h3>
      <dl class="ds-grid">
        <div><dt>Socio / cliente</dt><dd>{{ order.customer.name }}</dd></div>
        <div><dt>DNI</dt><dd>{{ order.customer.dni || "—" }}</dd></div>
        <div><dt>Celular</dt><dd>{{ phone(order.customer.phone) || "—" }}</dd></div>
        <div><dt>Tipo de pedido</dt><dd>{{ kindLabel }}</dd></div>
        <div><dt>Modalidad</dt><dd>{{ isDelivery ? "Delivery" : "Recojo en sede" }}</dd></div>
        <div><dt>Sede de origen / recojo</dt><dd>{{ order.office_name || "Sin sede asignada" }}</dd></div>
        <template v-if="isDelivery">
          <div><dt>Destinatario</dt><dd>{{ info.recipient_name || order.customer.name }}</dd></div>
          <div><dt>Dirección de entrega</dt><dd>{{ address || "Sin dirección registrada" }}</dd></div>
          <div><dt>Teléfono de contacto</dt><dd>{{ phone(info.recipient_phone || order.customer.phone) || "—" }}</dd></div>
          <div><dt>Operador / seguimiento</dt><dd>{{ order.shipment ? order.shipment.operator : "Pendiente" }} · {{ (order.shipment && order.shipment.tracking) || "Sin código" }}</dd></div>
          <div v-if="agency"><dt>Agencia elegida</dt><dd>{{ agency }}</dd></div>
          <div v-if="info.delivery_notes"><dt>Notas</dt><dd>{{ info.delivery_notes }}</dd></div>
        </template>
      </dl>

      <p v-if="isDelivery" class="ds-note">Para un delivery ya programado se revisa una corrección de despacho, no el cambio de sede de recojo.</p>
      <p v-else-if="order.delivery.picked > 0" class="ds-note">Este pedido ya registra una entrega. El cambio de sede está bloqueado.</p>
      <form v-else-if="changing" class="ds-form" @submit.prevent="$emit('run', { action: 'change_office', office, reason, rev: order.dispatch_rev }, 'Sede actualizada')">
        <label>Nueva sede
          <select v-model="office" required>
            <option value="" disabled>Seleccionar sede</option>
            <option v-for="o in targets" :key="o.id" :value="o.id">{{ o.name }}</option>
          </select>
        </label>
        <label>Motivo del cambio <input v-model.trim="reason" maxlength="500" required placeholder="Motivo" /></label>
        <small>El stock descontado de este pedido pasará de la sede actual a la nueva. Verifica antes que haya productos allí.</small>
        <div class="ds-actions">
          <button type="button" :disabled="saving" @click="changing = false">Cancelar</button>
          <button class="is-primary" type="submit" :disabled="saving">Guardar cambio de sede</button>
        </div>
      </form>
      <div v-else-if="open" class="ds-actions"><button type="button" @click="changing = true">Cambiar sede de recojo</button></div>
    </section>

    <section v-if="isDelivery && open" class="ds-box is-blue">
      <h3>Gestión del delivery</h3>
      <form class="ds-form" @submit.prevent="$emit('run', { action: 'register_shipment', operator, tracking, rev: order.dispatch_rev }, 'Envío registrado')">
        <label>Operador logístico <input v-model.trim="operator" maxlength="80" required placeholder="Agencia, courier o motorizado" /></label>
        <label>Código de seguimiento <input v-model.trim="tracking" maxlength="80" placeholder="Guía o referencia" /></label>
        <small>Registrar el envío no significa que los productos hayan sido recibidos. Confirma cantidades cuando se acredite la entrega.</small>
        <div class="ds-actions"><button class="is-primary" type="submit" :disabled="saving || !shipmentChanged">{{ order.shipment ? "Corregir envío" : "Registrar envío" }}</button></div>
      </form>
    </section>

    <section class="ds-box is-main">
      <h3>{{ isDelivery ? "Registro de recepción" : "Registro de recojo" }}</h3>
      <p class="ds-progress"><OrderTag :tone="deliveryTone(order)">{{ deliveryLabel(order) }}</OrderTag> {{ order.delivery.picked }} de {{ order.delivery.total }} unidades entregadas</p>
      <div class="ds-table">
        <table>
          <thead><tr><th>Producto</th><th>Pedido</th><th>Entregado</th><th>Pendiente</th><th v-if="canDeliver">Entregar ahora</th></tr></thead>
          <tbody>
            <tr v-for="p in lines" :key="p.key">
              <td>{{ p.name }}<small v-if="p.pack" class="ds-content">Del pack {{ p.pack }}</small><small v-else-if="p.content.length" class="ds-content">Contiene: {{ p.content.join(" + ") }}</small></td><td class="is-ordered">{{ p.quantity }}</td><td class="is-picked">{{ p.picked }}</td><td><span :class="p.quantity > p.picked ? 'is-left' : 'is-none'">{{ p.quantity - p.picked }}</span></td>
              <td v-if="canDeliver"><input v-model.number="now[p.key]" type="number" min="0" step="1" :max="p.quantity - p.picked" :disabled="p.picked >= p.quantity || saving" :aria-label="`Entregar ahora: ${p.name}`" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="open && !canDeliver" class="ds-note">Registra primero el envío para poder confirmar lo recibido.</p>
      <template v-if="canDeliver">
        <p v-if="invalid" class="ds-note" role="alert">Usa números enteros que no superen lo pendiente de cada producto.</p>
        <label v-if="isPartial" class="ds-partial">Motivo de entrega parcial *
          <textarea v-model.trim="partialReason" maxlength="500" required :disabled="saving" placeholder="Ej.: sin stock de Detox en la sucursal"></textarea>
          <small>Quedarán {{ left }} {{ left === 1 ? "unidad pendiente" : "unidades pendientes" }}. El motivo se guarda en el historial.</small>
        </label>
        <div class="ds-actions">
          <button type="button" :disabled="saving" @click="fillAll">Marcar todas las pendientes</button>
          <button class="is-primary" type="button" :disabled="saving || invalid || !units || (isPartial && !partialReason)" @click="deliver">{{ saving ? "Guardando…" : "Registrar entrega" }}</button>
        </div>
      </template>
      <p v-if="order.delivery.state === 'complete'" class="ds-done">Entrega completada. Las fechas, los responsables y las cantidades registradas están en el historial.</p>
    </section>
  </div>
</template>

<script>
import OrderTag from "@/components/OrderTag";
import { deliveryLabel, deliveryTone, phone } from "@/orders-format";

export default {
  name: "DispatchSection",
  components: { OrderTag },
  props: {
    order: { type: Object, required: true },
    kindLabel: { type: String, required: true },
    address: { type: String, default: "" },
    offices: { type: Array, default: () => [] },
    saving: { type: Boolean, default: false },
  },
  data() {
    return { changing: false, office: "", reason: "", operator: "", tracking: "", now: {}, partialReason: "" };
  },
  computed: {
    info() { return this.order.delivery_info || {}; },
    isDelivery() { return this.order.delivery.method === "delivery"; },
    open() { return this.order.status === "approved" && this.order.delivery.state !== "complete"; },
    // Pedidos antiguos sin modalidad guardada no exigen registrar un envío
    canDeliver() { return this.open && (this.info.method !== "delivery" || !!this.order.shipment); },
    targets() { return this.offices.filter((o) => o.active !== false && String(o.id) !== String(this.order.office)); },
    agency() { return (this.info.agency_info && this.info.agency_info.agency_name) || ""; },
    shipmentChanged() {
      const s = this.order.shipment || { operator: "", tracking: "" };
      return !!this.operator && (this.operator !== s.operator || this.tracking !== s.tracking);
    },
    /** Una fila por producto físico; los packs con contenido registrado van desglosados. */
    lines() {
      return this.order.delivery_lines.map((l) => {
        const product = this.order.products.find((p) => p.index === l.index);
        return { ...l, key: `${l.index}-${l.part}`, content: (product && product.content) || [] };
      });
    },
    invalid() {
      return this.lines.some((p) => {
        const n = this.now[p.key] || 0;
        return !Number.isInteger(n) || n < 0 || n > p.quantity - p.picked;
      });
    },
    units() { return this.lines.reduce((sum, p) => sum + (Number(this.now[p.key]) || 0), 0); },
    left() { return this.order.delivery.total - this.order.delivery.picked - this.units; },
    /** El motivo solo se pide si con esta entrega aún quedan unidades. */
    isPartial() { return !this.invalid && this.units > 0 && this.left > 0; },
  },
  watch: {
    order: { immediate: true, handler: "reset" },
  },
  methods: {
    deliveryLabel, deliveryTone, phone,
    reset() {
      this.changing = false;
      this.office = "";
      this.reason = "";
      this.partialReason = "";
      this.operator = (this.order.shipment && this.order.shipment.operator) || "";
      this.tracking = (this.order.shipment && this.order.shipment.tracking) || "";
      this.now = this.lines.reduce((all, p) => ({ ...all, [p.key]: 0 }), {});
    },
    fillAll() {
      this.now = this.lines.reduce((all, p) => ({ ...all, [p.key]: p.quantity - p.picked }), {});
    },
    deliver() {
      const items = this.lines
        .filter((p) => this.now[p.key] > 0)
        .map((p) => ({ index: p.index, part: p.part, id: p.id, quantity: this.now[p.key] }));
      const reason = this.isPartial ? this.partialReason : "";
      this.$emit("run", { action: "register_delivery", items, reason, rev: this.order.dispatch_rev }, "Entrega registrada");
    },
  },
};
</script>

<style scoped>
.ds-box { border: 1px solid #e8ebf3; border-radius: 12px; padding: 0 20px 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); }
.ds-box h3 { margin: 0 -20px 16px; padding: 12px 20px 12px 17px; font-size: 0.95rem; font-weight: 600; border-left: 3px solid; border-radius: 11px 11px 0 0; }
.is-blue h3 { background: #f4f8fd; color: #2f5f96; border-color: #8bb4d6; }
.is-data { background: #f8fafc; box-shadow: none; padding-bottom: 14px; }
.is-data h3 { margin-bottom: 10px; padding-top: 9px; padding-bottom: 9px; background: #455a75; color: #fff; border-color: #455a75; font-weight: 700; font-size: 0.86rem; }
.is-data .ds-grid { grid-template-columns: repeat(3, 1fr); gap: 10px 20px; }
.is-data .ds-grid dd { font-size: 0.87rem; }
.is-main { border: 2px solid #087c4d; box-shadow: 0 4px 14px rgba(8, 124, 77, 0.12); }
.is-main h3 { background: #087c4d; color: #fff; border-left: 0; border-radius: 8px 8px 0 0; font-size: 1.08rem; font-weight: 700; }
.ds-grid, .ds-form { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
.ds-grid dt { margin-bottom: 2px; font-size: 0.78rem; color: #64708a; }
.ds-grid dd { font-size: 0.93rem; font-weight: 600; overflow-wrap: anywhere; }
.ds-grid + .ds-form { margin-top: 14px; }
.ds-form label { font-size: 0.82rem; font-weight: 600; color: #45506a; display: grid; gap: 6px; }
.ds-form input, .ds-form select { border: 1px solid #dce1ec; border-radius: 8px; padding: 9px 12px; font: inherit; font-weight: 400; color: #26314b; background-color: #fff; width: 100%; }
.ds-form small, .ds-form .ds-actions { grid-column: 1 / -1; }
.ds-form small { color: #64708a; font-size: 0.8rem; }
.ds-form .ds-actions { margin-top: 0; }
.ds-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.ds-actions button { border: 1px solid #dce1ec; background: #fff; border-radius: 8px; padding: 9px 15px; font: inherit; font-size: 0.85rem; font-weight: 600; color: #3b4663; cursor: pointer; transition: filter 0.15s; }
.ds-actions button.is-primary { background: #6656c4; border-color: #6656c4; color: #fff; }
.ds-actions button:disabled { opacity: 0.55; cursor: not-allowed; }
.ds-actions button:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.ds-note { margin-top: 16px; padding: 12px 16px; font-size: 0.85rem; border: 1px solid #f2dcb0; border-radius: 10px; background: #fffaf0; color: #6b4600; }
.ds-done { margin-top: 12px; font-size: 0.85rem; color: #11694a; }
.ds-progress { font-size: 0.9rem; margin-bottom: 12px; }
.ds-progress em { margin-right: 6px; }
.is-ordered { font-weight: 700; }
.is-picked { font-weight: 700; color: #087c4d; }
.is-left { display: inline-block; min-width: 34px; padding: 3px 10px; border-radius: 6px; background: #f5c338; color: #192538; font-weight: 700; text-align: center; }
.is-none { color: #75809a; }
.ds-partial { display: grid; gap: 6px; margin-top: 16px; padding: 14px 16px; border: 1px solid #f6c86a; border-radius: 10px; background: #fff8e8; font-size: 0.87rem; font-weight: 700; color: #b45309; }
.ds-partial textarea { width: 100%; min-height: 64px; border: 1px solid #e3b75c; border-radius: 8px; padding: 9px 12px; font: inherit; font-weight: 400; color: #26314b; background: #fff; }
.ds-partial textarea:focus { outline: 3px solid #fbe3ad; border-color: #b45309; }
.ds-partial small { font-weight: 400; color: #6b4600; }
.ds-table { overflow-x: auto; }
.ds-table table { width: 100%; font-size: 0.86rem; font-variant-numeric: tabular-nums; }
.ds-table th, .ds-table td { padding: 11px 12px; text-align: left; border-bottom: 1px solid #eff1f7; vertical-align: middle; }
.ds-table th { color: #1d6f60; background: #eef8f3; font-size: 0.76rem; font-weight: 600; }
.ds-table th:not(:first-child), .ds-table td:not(:first-child) { text-align: right; }
.ds-table input { text-align: right; }
.ds-form input:focus, .ds-form select:focus, .ds-table input:focus { outline: 3px solid #e6e1f9; border-color: #8f80d8; }
.ds-content { display: block; color: #64708a; }
.ds-table input { width: 84px; border: 1px solid #dce1ec; border-radius: 8px; padding: 7px 10px; font: inherit; }
.ds-table input:disabled { background: #f4f6fa; color: #75809a; }
@media (max-width: 760px) { .ds-form, .is-data .ds-grid { grid-template-columns: 1fr; } }
</style>
