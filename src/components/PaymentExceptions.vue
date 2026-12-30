<template>
  <details class="px" :open="order.payment.exceptional">
    <summary class="px-head">
      <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
      <span><strong>Casos excepcionales</strong><small>¿El socio pagó de menos o de más? Regístralo aquí</small></span>
      <i class="fas fa-chevron-down px-arrow" aria-hidden="true"></i>
    </summary>
    <p class="px-help">Registra el importe real como una corrección auditada, sin editar la evidencia. Si falta dinero, añade otro pago recibido; si sobra, el sistema calcula el excedente.</p>

    <template v-if="order.payment.exceptional">
      <table>
        <thead><tr><th>Medio</th><th>Referencia</th><th v-if="hasOffice">Sede</th><th class="px-amount">Importe</th><th v-if="editable"></th></tr></thead>
        <tbody>
          <tr v-for="p in order.payment.parts" :key="p.id || 'main'">
            <td>{{ p.channel }}<small>{{ p.id ? "Pago complementario" : "Pago declarado" }}</small></td>
            <td>{{ (p.id ? p.reference : mainReference) || "—" }}<a v-if="isLink(p.support)" :href="p.support" target="_blank" rel="noopener noreferrer">Ver voucher</a></td>
            <td v-if="hasOffice">{{ officeName(p.office) }}</td>
            <td class="px-amount">{{ money(p.amount) }}</td>
            <td v-if="editable"><button v-if="p.id" type="button" :disabled="saving" @click="removing = p.id">Retirar</button></td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td :colspan="hasOffice ? 3 : 2">Corresponde pagar</td><td>{{ money(order.payment.external) }}</td><td v-if="editable"></td></tr>
          <tr><td :colspan="hasOffice ? 3 : 2">Total recibido</td><td>{{ money(order.payment.received) }}</td><td v-if="editable"></td></tr>
        </tfoot>
      </table>
      <p v-if="order.payment.missing > 0" class="px-state is-missing"><strong>Faltan {{ money(order.payment.missing) }}.</strong> No se puede aprobar hasta registrar el pago complementario.</p>
      <p v-else-if="order.payment.excess > 0" class="px-state is-excess"><strong>Excedente de {{ money(order.payment.excess) }} pendiente de regularizar.</strong> No suma venta, puntos ni saldo.</p>
      <p v-else class="px-state is-ok"><strong>Importe conciliado.</strong></p>
      <p v-if="order.received_payment" class="px-help">Motivo del importe real: {{ order.received_payment.reason }}</p>
    </template>

    <template v-if="editable">
      <form v-if="removing" class="px-form" @submit.prevent="send({ action: 'remove_extra_payment', extraId: removing, reason: removeReason }, 'Pago complementario retirado')">
        <label class="is-wide">Motivo para retirar el pago complementario <input v-model.trim="removeReason" maxlength="500" required /></label>
        <div class="px-actions"><button type="button" :disabled="saving" @click="removing = ''">Cancelar</button><button type="submit" class="is-primary" :disabled="saving">Retirar pago</button></div>
      </form>

      <details class="px-item">
        <summary>Registrar importe real / excedente</summary>
        <form class="px-form" @submit.prevent="send({ action: 'register_received', amount: received.amount, reason: received.reason }, 'Importe real registrado')">
          <label>Importe real recibido (S/) <input v-model.trim="received.amount" type="number" min="0.01" max="100000" step="0.01" required /></label>
          <p v-if="preview" class="px-preview">{{ preview }}</p>
          <label class="is-wide">Motivo <textarea v-model.trim="received.reason" maxlength="500" required placeholder="Ej.: el voucher es por un importe menor"></textarea></label>
          <div class="px-actions"><button type="submit" class="is-primary" :disabled="saving">Guardar importe real</button></div>
        </form>
      </details>

      <details class="px-item">
        <summary>Registrar pago complementario</summary>
        <p class="px-help">Úsalo cuando el socio completa lo que faltaba con otro pago. Le corresponde pagar {{ money(order.payment.external) }}.</p>
        <form class="px-form" @submit.prevent="sendExtra">
          <label v-if="!order.received_payment" class="is-wide">¿Cuánto llegó en el primer pago? (S/) <input v-model.trim="extra.received" type="number" min="0.01" max="100000" step="0.01" required placeholder="Lo que muestra el comprobante y confirma tu cuenta" /></label>
          <label>Importe recibido (S/) <input v-model.trim="extra.amount" type="number" min="0.01" max="100000" step="0.01" required placeholder="Monto faltante" /></label>
          <label>Medio de pago
            <select v-model="extra.channel" required>
              <option value="" disabled>Seleccionar</option>
              <option v-for="c in channels" :key="c" :value="c">{{ c }}</option>
            </select>
          </label>
          <label>{{ isCash ? "Foto del recibo" : "Voucher del pago" }} <input ref="file" type="file" accept="image/jpeg,image/png,image/webp" required @change="pickFile" /><small>Imagen JPG, PNG o WEBP de hasta 4 MB</small></label>
          <label>{{ isCash ? "Referencia / constancia de caja (opcional)" : "N° de operación" }} <input v-model.trim="extra.reference" maxlength="60" :required="!isCash" placeholder="N° operación o recibo" /></label>
          <label class="is-wide">Motivo / observación (opcional) <input v-model.trim="extra.reason" maxlength="500" placeholder="Por qué se completó en oficina" /></label>
          <p v-if="fileError" class="px-state is-missing is-wide" role="alert">{{ fileError }}</p>
          <img v-if="support" class="px-shot is-wide" :src="support" alt="Vista previa del voucher" />
          <p v-if="extraPreview" class="px-preview is-wide">{{ extraPreview }}</p>
          <div class="px-actions"><button type="submit" class="is-primary" :disabled="saving || reading">{{ saving ? "Guardando…" : "Registrar pago complementario" }}</button></div>
        </form>
      </details>
    </template>
  </details>
</template>

<script>
import { money } from "@/orders-format";

const MAX_FILE = 4 * 1024 * 1024;

export default {
  name: "PaymentExceptions",
  props: {
    order: { type: Object, required: true },
    editable: { type: Boolean, default: false },
    channels: { type: Array, default: () => [] },
    offices: { type: Array, default: () => [] },
    saving: { type: Boolean, default: false },
  },
  data() { return this.blank(); },
  computed: {
    /** Los pagos registrados antes podían llevar sede. */
    hasOffice() { return this.order.payment.parts.some((p) => p.office); },
    isCash() { return this.extra.channel === "Efectivo"; },
    mainReference() { return this.order.vouchers.map((v) => v.number).filter(Boolean).join(" / "); },
    /** Qué pasará con el importe escrito, antes de guardarlo. */
    preview() {
      const amount = Number(this.received.amount);
      if (!(amount > 0)) return "";
      return this.balance(amount + this.extrasTotal);
    },
    extraPreview() {
      const amount = Number(this.extra.amount);
      const first = this.order.received_payment ? this.order.received_payment.amount : Number(this.extra.received);
      return amount > 0 && first > 0 ? this.balance(first + this.extrasTotal + amount) : "";
    },
    extrasTotal() { return this.order.payment.parts.filter((p) => p.id).reduce((sum, p) => sum + p.amount, 0); },
  },
  watch: {
    // Si no se pudo guardar, lo escrito se conserva
    "order.payment_rev"() { Object.assign(this.$data, this.blank()); if (this.$refs.file) this.$refs.file.value = ""; },
  },
  methods: {
    money,
    blank() {
      return {
        received: { amount: "", reason: "" },
        extra: { received: "", amount: "", channel: "", reference: "", reason: "" },
        support: "", reading: false, fileError: "", removing: "", removeReason: "",
      };
    },
    balance(received) {
      const diff = Math.round((received - this.order.payment.external) * 100) / 100;
      if (diff < 0) return `Faltarán ${money(-diff)}`;
      return diff > 0 ? `Excedente por regularizar: ${money(diff)}` : "Coincide con lo que corresponde pagar";
    },
    isLink(url) { return /^https?:\/\//i.test(url || ""); },
    officeName(id) {
      const office = id && this.offices.find((o) => String(o.id) === String(id));
      return office ? office.name : id || "—";
    },
    pickFile(e) {
      const file = e.target.files[0];
      this.support = "";
      this.fileError = "";
      if (!file) return;
      if (file.size > MAX_FILE) {
        this.fileError = "La imagen supera los 4 MB.";
        e.target.value = "";
        return;
      }
      this.reading = true;
      const reader = new FileReader();
      reader.onload = () => { this.support = String(reader.result); };
      reader.onerror = () => { this.fileError = "No se pudo leer la imagen."; };
      reader.onloadend = () => { this.reading = false; };
      reader.readAsDataURL(file);
    },
    sendExtra() { this.send({ action: "add_extra_payment", ...this.extra, support: this.support.split(",")[1] || "" }, "Pago complementario registrado"); },
    send(payload, message) { this.$emit("run", { ...payload, rev: this.order.payment_rev }, message); },
  },
};
</script>

<style scoped>
.px { border: 1px solid #f0c76a; border-radius: 12px; background: #fff; padding: 14px 18px; margin-bottom: 16px; }
.px summary { cursor: pointer; font-size: 0.93rem; color: #34425c; }
.px summary:focus-visible, .px button:focus-visible { outline: 3px solid #a99fe8; outline-offset: 2px; border-radius: 4px; }
.px > .px-head { display: flex; align-items: center; gap: 14px; margin: -14px -18px; padding: 14px 18px; list-style: none; border-left: 5px solid #f5c338; border-radius: 11px; background: #fff8e6; color: #7a4d00; }
.px[open] > .px-head { margin-bottom: 0; border-radius: 11px 11px 0 0; }
.px-head::-webkit-details-marker { display: none; }
.px-head > i:first-child { font-size: 1.2rem; color: #b45309; }
.px-head > span { flex: 1; }
.px-head:hover { filter: brightness(0.98); }
.px-head strong { font-size: 1rem; }
.px-head small { display: block; color: #6b5320; font-size: 0.82rem; }
.px-arrow { transition: transform 0.2s; }
.px[open] > .px-head .px-arrow { transform: rotate(180deg); }
.px summary strong { color: inherit; font-weight: 600; }
.px-help { margin-top: 10px; font-size: 0.83rem; color: #55617a; }
.px-item { border: 1px solid #dfe3ee; border-radius: 8px; background: #fff; padding: 12px 14px; margin-top: 12px; }
.px-item summary { font-weight: 600; color: #4b3fa3; }
.px table { width: 100%; margin-top: 12px; font-size: 0.86rem; font-variant-numeric: tabular-nums; }
.px th, .px td { padding: 9px 10px; border-bottom: 1px solid #e8ebf3; text-align: left; vertical-align: top; }
.px th { font-size: 0.76rem; font-weight: 600; color: #64708a; }
.px .px-amount, .px tfoot td:nth-child(2) { text-align: right; }
.px tfoot td { font-weight: 600; }
.px td small, .px td a { display: block; font-size: 0.77rem; color: #64708a; }
.px td a { color: #5443b5; text-decoration: underline; }
.px-state { margin-top: 12px; padding: 10px 14px; border-radius: 8px; border: 1px solid; font-size: 0.87rem; }
.px-state strong { color: inherit; }
.px-state.is-missing { background: #fef2f2; border-color: #efb4b4; color: #991b1b; }
.px-state.is-excess { background: #fff8e8; border-color: #f6c86a; color: #7a3d06; }
.px-state.is-ok { background: #ebf8f1; border-color: #a5d8bf; color: #065f3c; }
.px-form { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; margin-top: 14px; }
.px-form label { display: grid; gap: 6px; align-content: start; font-size: 0.82rem; font-weight: 600; color: #45506a; }
.px-form input, .px-form select, .px-form textarea { width: 100%; border: 1px solid #cfd6e4; border-radius: 8px; padding: 9px 12px; font: inherit; font-weight: 400; color: #26314b; background-color: #fff; }
.px-form textarea { min-height: 64px; }
.px-form .is-wide, .px-actions { grid-column: 1 / -1; }
.px-form label small { font-weight: 400; color: #64708a; }
.px-shot { max-width: 100%; max-height: 260px; border: 1px solid #dfe3ee; border-radius: 8px; }
.px-preview { align-self: end; padding-bottom: 10px; font-size: 0.87rem; font-weight: 600; color: #4b3fa3; }
.px-actions { display: flex; justify-content: flex-end; gap: 8px; }
.px button { border: 1px solid #cfd6e4; background: #fff; border-radius: 8px; padding: 8px 14px; font: inherit; font-size: 0.83rem; font-weight: 600; color: #3b4663; cursor: pointer; }
.px button.is-primary { background: #5740bb; border-color: #5740bb; color: #fff; }
.px button:disabled { opacity: 0.55; cursor: not-allowed; }
@media (max-width: 760px) { .px-form { grid-template-columns: 1fr; } }
</style>
