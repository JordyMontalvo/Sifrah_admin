<template>
  <Layout>
    <section class="pc">
      <p class="pc-crumb">Gestión de pedidos / Administración</p>
      <h1>Packs y costos</h1>
      <p class="pc-help">Registra qué productos trae cada promoción y cuánto le cuesta a SIFRAH cada producto. Se aplica a las compras nuevas: los pedidos anteriores conservan lo que tenían guardado. Los costos no se muestran a los socios.</p>
      <p v-if="message" :class="['pc-msg', { 'is-error': !message.ok }]" role="status">{{ message.text }}</p>

      <div class="pc-card">
        <h2>Contenido de las promociones</h2>
        <p v-if="!promotions.length" class="pc-empty">{{ loading ? "Cargando productos…" : "No hay promociones en el catálogo. Créalas en Productos y regresa aquí para indicar qué contienen." }}</p>
        <form v-for="p in promotions" :key="p.id" class="pc-pack" @submit.prevent="save(p, { items: p.items.map((i) => ({ id: i.id, quantity: i.quantity })) }, 'Contenido guardado.')">
          <h3>{{ p.name }} <small>{{ p.code }} · {{ money(p.price) }}</small></h3>
          <div v-for="(item, i) in p.items" :key="i" class="pc-item">
            <label>Cantidad <input v-model.number="item.quantity" type="number" min="1" max="999" step="1" required /></label>
            <label>Producto <select v-model="item.id" required><option value="" disabled>Seleccionar</option><option v-for="x in singles" :key="x.id" :value="x.id">{{ x.name }}</option></select></label>
            <button type="button" :aria-label="`Quitar producto ${i + 1} de ${p.name}`" @click="p.items.splice(i, 1)">Quitar</button>
          </div>
          <p v-if="!p.items.length" class="pc-note">Sin contenido registrado: en Despachos se entrega como una sola unidad.</p>
          <div class="pc-actions">
            <span>{{ p.total_cost === null ? "Costo por pack: sin registrar" : `Costo por pack guardado: ${money(p.total_cost)}` }}</span>
            <button type="button" @click="p.items.push({ id: '', quantity: 1 })">Agregar producto</button>
            <button type="submit" class="is-primary" :disabled="!!saving">Guardar contenido</button>
          </div>
        </form>
      </div>

      <div class="pc-card pc-table">
        <h2>Costo por producto</h2>
        <table>
          <thead><tr><th>Producto</th><th>Precio de venta</th><th>Costo unitario (S/)</th><th></th></tr></thead>
          <tbody>
            <tr v-for="p in costable" :key="p.id">
              <td><strong>{{ p.name }}</strong><small>{{ p.code }}{{ p.is_promotion ? " · Promoción sin contenido registrado" : "" }}</small></td>
              <td>{{ money(p.price) }}</td>
              <td><input v-model="p.newCost" type="number" min="0" max="100000" step="0.01" placeholder="Sin registrar" :aria-label="`Costo de ${p.name}`" /></td>
              <td><button type="button" class="is-primary" :disabled="!!saving || String(p.newCost) === (p.cost === null ? '' : String(p.cost))" @click="save(p, { cost: p.newCost }, 'Costo guardado.')">Guardar</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import api from "@/api";
import { money } from "@/orders-format";

export default {
  name: "PacksCosts",
  components: { Layout },
  data() {
    return { products: [], loading: false, saving: "", message: null };
  },
  computed: {
    promotions() { return this.products.filter((p) => p.is_promotion); },
    singles() { return this.products.filter((p) => !p.is_promotion); },
    // El costo de un pack con contenido sale de sus productos
    costable() { return this.products.filter((p) => !p.is_promotion || !p.savedItems); },
  },
  created() { this.load(); },
  methods: {
    money,
    prepare(p) { return { ...p, savedItems: p.items.length, newCost: p.cost === null ? "" : String(p.cost) }; },
    async load() {
      this.loading = true;
      try {
        const { data } = await api.packsCosts.GET();
        if (data.error) throw new Error(data.msg);
        // Lo que se está escribiendo en otras filas no debe perderse al guardar una
        const editing = new Map(this.products.filter((p) => p.id !== this.saving).map((p) => [p.id, p]));
        this.products = data.products.map((p) => {
          const old = editing.get(p.id);
          return old ? { ...this.prepare(p), items: old.items, newCost: old.newCost } : this.prepare(p);
        });
      } catch (e) {
        this.message = { ok: false, text: "No se pudieron cargar los productos." };
      } finally {
        this.loading = false;
      }
    },
    async save(p, changes, done) {
      if (this.saving) return;
      this.saving = p.id;
      this.message = null;
      try {
        const { data } = await api.packsCosts.POST({ id: p.id, ...changes });
        this.message = data.error ? { ok: false, text: data.msg } : { ok: true, text: `${p.name}: ${done}` };
        if (!data.error) await this.load();
      } catch (e) {
        this.message = { ok: false, text: "No se pudo guardar." };
      } finally {
        this.saving = "";
      }
    },
  },
};
</script>

<style scoped>
.pc { max-width: 980px; margin: 0 auto; padding: 24px 20px 48px; color: #17213a; }
.pc-crumb { font-size: 0.82rem; color: #64708a; }
.pc h1 { font-size: 1.6rem; font-weight: 800; }
.pc h2 { font-size: 1.15rem; font-weight: 800; margin-bottom: 12px; }
.pc h3 { font-weight: 800; margin-bottom: 10px; }
.pc-help { margin: 8px 0 18px; max-width: 75ch; color: #45506a; }
.pc small { color: #64708a; font-weight: 400; }
.pc td small { display: block; }
.pc-card { background: #fff; border: 1px solid #e1e6f0; border-radius: 10px; padding: 18px; margin-bottom: 18px; }
.pc-table { overflow-x: auto; }
.pc-pack { border-top: 1px solid #e8ecf3; padding: 16px 0; }
.pc-item { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; margin-bottom: 8px; }
.pc-item label { display: grid; gap: 4px; font-size: 0.78rem; font-weight: 700; color: #45506a; }
.pc-item label:nth-child(2) { flex: 1 1 240px; }
.pc input, .pc select { border: 1px solid #cbd3e2; border-radius: 7px; padding: 8px 10px; font: inherit; font-weight: 400; background: #fff; height: 38px; width: 100%; }
.pc input[type="number"] { width: 130px; }
.pc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.pc-actions span { margin-right: auto; font-size: 0.84rem; color: #64708a; }
.pc-note, .pc-empty { color: #64708a; font-size: 0.86rem; }
.pc button { border: 1px solid #d5dbe8; background: #fff; color: #17213a; border-radius: 7px; padding: 8px 14px; font: inherit; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
.pc button.is-primary { background: #6656c4; border-color: #6656c4; color: #fff; }
.pc button:disabled { opacity: 0.45; cursor: not-allowed; }
.pc button:focus-visible, .pc input:focus-visible, .pc select:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.pc table { width: 100%; font-size: 0.88rem; }
.pc th { text-align: left; font-size: 0.76rem; color: #45506a; padding: 8px 6px; }
.pc td { padding: 9px 6px; border-top: 1px solid #e8ecf3; vertical-align: middle; }
.pc-msg { padding: 11px 14px; border-radius: 8px; background: #d8f3e6; color: #11694a; font-weight: 700; margin-bottom: 14px; }
.pc-msg.is-error { background: #fdeef0; color: #8d1b34; }
</style>
