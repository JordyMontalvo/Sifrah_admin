<template>
  <Layout>
    <section class="sa">
      <header>
        <div>
          <p>Gestión de pedidos / Administración</p>
          <h1>Accesos del equipo</h1>
        </div>
        <button v-if="!form" type="button" class="is-primary" @click="edit(null)">Crear cuenta</button>
      </header>
      <p class="sa-help">Cada persona entra al panel con su propio usuario y solo ve las áreas que marques. Las cuentas de equipo no abren el resto del panel. Tu cuenta de administrador mantiene el acceso completo.</p>
      <p v-if="message" :class="['sa-msg', { 'is-error': !message.ok }]" role="status">{{ message.text }}</p>

      <form v-if="form" class="sa-card" autocomplete="off" @submit.prevent="save">
        <h2>{{ form.id ? `Editar cuenta de ${form.name}` : "Nueva cuenta" }}</h2>
        <div class="sa-fields">
          <label>Nombre de la persona <input v-model.trim="form.name" maxlength="120" required /></label>
          <label>Usuario (correo o DNI) <input v-model.trim="form.login" maxlength="80" required :disabled="!!form.id" autocomplete="off" /></label>
          <label>{{ form.id ? "Nueva contraseña (opcional)" : "Contraseña" }} <input v-model="form.password" type="password" minlength="8" maxlength="72" :required="!form.id" autocomplete="new-password" /><small>Mínimo 8 caracteres. La persona puede cambiarla después.</small></label>
        </div>
        <fieldset>
          <legend>Áreas</legend>
          <label v-for="a in areas" :key="a.key" class="sa-check"><input v-model="form.areas" type="checkbox" :value="a.key" /> <span><b>{{ a.label }}</b> {{ a.help }}</span></label>
        </fieldset>
        <fieldset v-if="form.areas.includes('comercial')">
          <legend>Gerencia</legend>
          <label class="sa-check"><input v-model="form.management" type="checkbox" /> <span>Puede ver costo y margen bruto de las promociones</span></label>
        </fieldset>
        <fieldset v-if="form.areas.includes('despachos')">
          <legend>Sedes que puede atender en Despachos</legend>
          <label class="sa-check"><input v-model="allOffices" type="checkbox" /> <span><b>Todas las sedes</b> y los pedidos de delivery</span></label>
          <div v-if="!allOffices" class="sa-offices">
            <label class="sa-check"><input v-model="form.offices" type="checkbox" value="none" /> <span>Delivery y pedidos sin sede</span></label>
            <label v-for="o in offices" :key="o.id" class="sa-check"><input v-model="form.offices" type="checkbox" :value="o.id" /> <span>{{ o.name }}</span></label>
          </div>
        </fieldset>
        <label v-if="form.id" class="sa-check"><input v-model="form.active" type="checkbox" /> <span>Cuenta activa</span></label>
        <small v-if="form.id">Al guardar se cierran las sesiones abiertas de esta persona y deberá volver a ingresar.</small>
        <div class="sa-actions">
          <button type="button" :disabled="saving" @click="form = null">Cancelar</button>
          <button type="submit" class="is-primary" :disabled="saving">{{ saving ? "Guardando…" : "Guardar cuenta" }}</button>
        </div>
      </form>

      <div class="sa-card sa-table">
        <table>
          <thead><tr><th>Persona</th><th>Usuario</th><th>Áreas</th><th>Sedes de despacho</th><th>Costos y margen</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            <tr v-for="a in accounts" :key="a.id">
              <td><strong>{{ a.name }}</strong></td>
              <td>{{ a.login }}</td>
              <td>{{ areas.filter((x) => a.areas.includes(x.key)).map((x) => x.label).join(", ") }}</td>
              <td>{{ officeNames(a) }}</td>
              <td>{{ a.management ? "Sí" : "No" }}</td>
              <td>{{ a.active ? "Activa" : "Desactivada" }}</td>
              <td><button type="button" @click="edit(a)">Editar</button></td>
            </tr>
            <tr v-if="!accounts.length"><td colspan="7" class="sa-empty">{{ loading ? "Cargando cuentas…" : "Todavía no hay cuentas de equipo. Crea una para cada persona de Comercial, Finanzas o Despachos." }}</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import api from "@/api";

export default {
  name: "StaffAccounts",
  components: { Layout },
  data() {
    return {
      areas: [
        { key: "comercial", label: "Comercial", help: "Consulta pedidos y promociones." },
        { key: "finanzas", label: "Finanzas", help: "Valida, corrige y rechaza pagos; solicita anulaciones." },
        { key: "despachos", label: "Despachos", help: "Registra entregas y envíos, y cambia la sede de recojo." },
      ],
      accounts: [],
      offices: [],
      form: null,
      allOffices: false,
      loading: false,
      saving: false,
      message: null,
    };
  },
  created() { this.load(); },
  methods: {
    officeNames(a) {
      if (!a.areas.includes("despachos")) return "—";
      if (a.offices.includes("all")) return "Todas";
      return a.offices.map((id) => (id === "none" ? "Delivery y sin sede" : (this.offices.find((o) => o.id === id) || { name: id }).name)).join(", ");
    },
    edit(a) {
      this.message = null;
      this.form = a
        ? { ...a, areas: [...a.areas], offices: a.offices.filter((o) => o !== "all"), password: "" }
        : { name: "", login: "", password: "", areas: [], offices: [], management: false, active: true };
      this.allOffices = !!a && a.offices.includes("all");
    },
    async load() {
      this.loading = true;
      try {
        const { data } = await api.accounts.GET();
        if (data.error) throw new Error(data.msg);
        this.accounts = data.accounts;
        this.offices = data.offices;
      } catch (e) {
        this.message = { ok: false, text: "No se pudieron cargar las cuentas." };
      } finally {
        this.loading = false;
      }
    },
    async save() {
      if (this.saving) return;
      this.saving = true;
      this.message = null;
      try {
        const { data } = await api.accounts.POST({ ...this.form, offices: this.allOffices ? ["all"] : this.form.offices });
        if (data.error) {
          this.message = { ok: false, text: data.msg };
          return;
        }
        this.form = null;
        this.message = { ok: true, text: "Cuenta guardada." };
        await this.load();
      } catch (e) {
        this.message = { ok: false, text: "No se pudo guardar la cuenta." };
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.sa { max-width: 1180px; margin: 0 auto; padding: 24px 20px 48px; color: #17213a; }
.sa header { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.sa header p { font-size: 0.82rem; color: #64708a; }
.sa h1 { font-size: 1.6rem; font-weight: 800; }
.sa h2 { font-size: 1.15rem; font-weight: 800; margin-bottom: 14px; }
.sa-help { margin: 8px 0 18px; max-width: 75ch; color: #45506a; }
.sa-card { background: #fff; border: 1px solid #e1e6f0; border-radius: 10px; padding: 18px; margin-bottom: 18px; }
.sa-table { padding: 0; overflow-x: auto; }
.sa-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.sa-fields label { display: grid; gap: 5px; align-content: start; font-size: 0.82rem; font-weight: 700; color: #45506a; }
.sa-fields input { border: 1px solid #cbd3e2; border-radius: 7px; padding: 9px 10px; font: inherit; font-weight: 400; background: #fff; }
.sa-fields input:disabled { background: #f1f3f8; }
.sa small { color: #64708a; font-weight: 400; }
.sa fieldset { border: 0; margin: 18px 0 0; padding: 0; }
.sa legend { font-weight: 800; margin-bottom: 6px; }
.sa-check { display: flex; gap: 9px; align-items: baseline; padding: 5px 0; cursor: pointer; }
.sa-offices { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 0 16px; }
.sa-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
.sa button { border: 1px solid #d5dbe8; background: #fff; color: #17213a; border-radius: 7px; padding: 9px 15px; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
.sa button.is-primary { background: #6656c4; border-color: #6656c4; color: #fff; }
.sa button:disabled { opacity: 0.55; cursor: not-allowed; }
.sa button:focus-visible, .sa input:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.sa table { width: 100%; font-size: 0.86rem; }
.sa th { background: #f6f8fc; color: #45506a; font-size: 0.76rem; text-align: left; padding: 11px 12px; }
.sa td { padding: 11px 12px; border-top: 1px solid #e8ecf3; vertical-align: middle; }
.sa-empty { text-align: center; padding: 36px !important; color: #64708a; }
.sa-msg { padding: 11px 14px; border-radius: 8px; background: #d8f3e6; color: #11694a; font-weight: 700; margin-bottom: 14px; }
.sa-msg.is-error { background: #fdeef0; color: #8d1b34; }
</style>
