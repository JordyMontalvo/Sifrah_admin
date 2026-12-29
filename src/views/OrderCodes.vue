<template>
  <Layout>
    <section class="oc">
      <p class="oc-crumb">Gestión de pedidos / Administración</p>
      <h1>Códigos de pedido</h1>
      <p class="oc-help">Asigna el código único (SF-26-000029) a los pedidos que aún no lo tienen, por año y del más antiguo al más reciente. El código anterior queda guardado y sigue sirviendo para buscar. No cambia pagos, entregas, puntos ni comprobantes.</p>
      <p v-if="message" :class="['oc-msg', { 'is-error': !message.ok }]" role="status">{{ message.text }}</p>

      <div class="oc-card">
        <h2>1. Revisar pedidos</h2>
        <p>Solo cuenta los pedidos y muestra qué códigos recibirían. No escribe nada.</p>
        <button type="button" :class="{ 'is-primary': !review }" :disabled="!!busy" @click="load">{{ busy === "review" ? "Revisando…" : "Revisar pedidos" }}</button>

        <template v-if="review">
          <p class="oc-total"><strong>{{ number(review.total) }} pedidos:</strong> {{ breakdown }}.</p>
          <div class="oc-table">
            <table>
              <thead><tr><th>Año de registro</th><th>Ya tienen código</th><th>Por asignar</th><th>Códigos que recibirán</th></tr></thead>
              <tbody>
                <tr v-for="y in review.years" :key="y.year">
                  <td><strong>{{ y.year }}</strong></td>
                  <td>{{ number(y.coded) }}</td>
                  <td>{{ number(y.pending) }}</td>
                  <td>{{ y.pending ? `${y.first} a ${y.last}` : "Completo" }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="review.repeated" class="oc-warn">Hay {{ number(review.repeated) }} pedidos con un código repetido.</p>
          <p v-if="review.undated.length" class="oc-warn">Hay pedidos sin fecha válida; hay que corregirlos antes de asignar: {{ review.undated.join(", ") }}</p>
        </template>
      </div>

      <div v-if="review && canAssign" class="oc-card">
        <h2>2. Asignar códigos</h2>
        <p>{{ review.pending ? `${number(review.pending)} pedidos recibirán su código nuevo.` : "No hay pedidos antiguos por asignar: solo se activará el formato nuevo." }} Después, las compras nuevas continuarán esa numeración.</p>
        <label class="oc-check"><input v-model="backup" type="checkbox" /> Confirmo que hay una copia de seguridad de la base hecha hoy.</label>
        <button type="button" class="is-primary" :disabled="!backup || !!busy" @click="assign">{{ busy === "assign" ? "Asignando… no cierres esta página" : "Asignar códigos" }}</button>
      </div>

      <div v-if="result" class="oc-card">
        <h2>Resultado</h2>
        <ul>
          <li>Pedidos que recibieron código: <strong>{{ number(result.assigned) }}</strong></li>
          <li>Pedidos antes y después: <strong>{{ number(result.before) }} y {{ number(result.total) }}</strong></li>
          <li>Sin código nuevo: <strong>{{ number(result.pending) }}</strong></li>
          <li>Códigos repetidos: <strong>{{ number(result.repeated) }}</strong></li>
          <li>Pedidos con otros datos cambiados: <strong>{{ number(result.altered) }}</strong></li>
        </ul>
        <p v-if="result.altered" class="oc-warn">Puede ser alguien que los estaba usando en ese momento. Revísalos: {{ result.altered_orders.join(", ") }}</p>
      </div>
    </section>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import api from "@/api";

const KINDS = { affiliations: "afiliaciones", activations: "recompras", savings: "canjes de Bono Ahorro", store: "de tienda externa" };

export default {
  name: "OrderCodes",
  components: { Layout },
  data() {
    return { review: null, result: null, backup: false, busy: "", message: null };
  },
  computed: {
    breakdown() {
      return Object.keys(KINDS).map((k) => `${this.number(this.review.kinds[k])} ${KINDS[k]}`).join(", ");
    },
    canAssign() {
      return !this.review.undated.length && (this.review.pending > 0 || !this.review.active);
    },
  },
  methods: {
    number(n) { return Number(n || 0).toLocaleString("en-US"); },
    async load() {
      this.busy = "review";
      this.message = null;
      try {
        const { data } = await api.orderCodes.GET();
        if (data.error) throw new Error(data.msg);
        this.review = data.review;
      } catch (e) {
        this.message = { ok: false, text: "No se pudieron revisar los pedidos." };
      } finally {
        this.busy = "";
      }
    },
    async assign() {
      if (this.busy) return;
      this.busy = "assign";
      this.message = null;
      try {
        const { data } = await api.orderCodes.POST({ action: "assign", backup: this.backup });
        if (data.error) {
          this.message = { ok: false, text: data.msg };
          return;
        }
        this.review = this.result = data.review;
        this.backup = false;
        const clean = !data.review.pending && !data.review.repeated;
        this.message = clean
          ? { ok: true, text: "Listo: todos los pedidos tienen su código." }
          : { ok: false, text: "Terminó, pero quedaron pedidos por revisar. Mira el resultado." };
      } catch (e) {
        // El servidor puede seguir trabajando aunque se corte la respuesta
        this.message = { ok: false, text: "No llegó la respuesta. Espera un minuto y pulsa «Revisar pedidos» para ver cómo quedó." };
      } finally {
        this.busy = "";
      }
    },
  },
};
</script>

<style scoped>
.oc { max-width: 980px; margin: 0 auto; padding: 24px 20px 48px; color: #17213a; }
.oc-crumb { font-size: 0.82rem; color: #64708a; }
.oc h1 { font-size: 1.6rem; font-weight: 800; }
.oc h2 { font-size: 1.15rem; font-weight: 800; margin-bottom: 8px; }
.oc-help { margin: 8px 0 18px; max-width: 75ch; color: #45506a; }
.oc-card { background: #fff; border: 1px solid #e1e6f0; border-radius: 10px; padding: 18px; margin-bottom: 18px; }
.oc-card button { margin-top: 12px; }
.oc-total { margin-top: 18px; }
.oc-table { overflow-x: auto; margin-top: 8px; }
.oc table { width: 100%; font-size: 0.9rem; }
.oc th { text-align: left; font-size: 0.76rem; color: #45506a; padding: 8px 6px; }
.oc td { padding: 9px 6px; border-top: 1px solid #e8ecf3; white-space: nowrap; }
.oc-check { display: flex; gap: 8px; align-items: center; margin-top: 12px; font-weight: 700; }
.oc button { border: 1px solid #d5dbe8; background: #fff; color: #17213a; border-radius: 7px; padding: 8px 14px; font: inherit; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
.oc button.is-primary { background: #6656c4; border-color: #6656c4; color: #fff; }
.oc button:disabled { opacity: 0.45; cursor: not-allowed; }
.oc button:focus-visible, .oc input:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.oc-warn { margin-top: 12px; color: #8d1b34; font-weight: 700; overflow-wrap: anywhere; }
.oc-msg { padding: 11px 14px; border-radius: 8px; background: #d8f3e6; color: #11694a; font-weight: 700; margin-bottom: 14px; }
.oc-msg.is-error { background: #fdeef0; color: #8d1b34; }
</style>
