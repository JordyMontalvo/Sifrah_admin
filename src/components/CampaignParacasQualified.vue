<template>
  <div>
    <div v-if="loading && !loaded" class="has-text-centered"><i class="fas fa-spinner fa-spin"></i> Calculando calificados…</div>

    <template v-else>
      <p v-if="errorMsg" class="notification is-danger is-light">{{ errorMsg }}</p>

      <template v-if="loaded">
        <div class="cq-counts">
          <div class="box cq-count cq-count--total">
            <strong>{{ qualified.length }}</strong>
            <span>Total de calificados</span>
            <small>de {{ evaluated }} socios evaluados</small>
          </div>
          <div class="box cq-count" v-for="w in ways" :key="w.key">
            <strong>{{ countBy(w.key) }}</strong>
            <span>{{ w.label }}</span>
          </div>
        </div>
        <p class="help mb-4">
          Basta completar una tarjeta para calificar. Quien completa dos aparece en ambas, pero cuenta una sola vez en el total.
        </p>

        <div class="box">
          <div class="cq-toolbar">
            <input class="input" type="search" v-model.trim="search" placeholder="Buscar por nombre, DNI o teléfono" aria-label="Buscar calificados" />
            <button type="button" class="button" :class="{ 'is-loading': loading }" :disabled="loading" @click="load">
              <span class="icon"><i class="fas fa-sync-alt"></i></span>
              <span>Actualizar</span>
            </button>
          </div>

          <p v-if="!qualified.length" class="has-text-centered py-5">Todavía no hay socios calificados.</p>
          <p v-else-if="!rows.length" class="has-text-centered py-5">Ningún calificado coincide con la búsqueda.</p>
          <div v-else class="table-container">
            <table class="table is-fullwidth is-hoverable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Socio</th>
                  <th>DNI</th>
                  <th>Teléfono</th>
                  <th>Calificó por</th>
                  <th>Rango del ciclo</th>
                  <th class="has-text-right">Puntos adicionales</th>
                  <th class="has-text-right">Promociones</th>
                  <th class="has-text-right">Volumen de equipo</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(u, i) in rows" :key="u.id">
                  <td>{{ i + 1 }}</td>
                  <td>{{ u.name }}</td>
                  <td>{{ u.dni }}</td>
                  <td>{{ u.phone }}</td>
                  <td>
                    <div class="tags">
                      <span class="tag is-success is-light" v-for="k in u.qualifiedBy" :key="k">{{ wayLabel(k) }}</span>
                    </div>
                  </td>
                  <td>{{ u.rank }}</td>
                  <td class="has-text-right">{{ num(u.points) }}</td>
                  <td class="has-text-right">{{ num(u.promotions) }}</td>
                  <td class="has-text-right">{{ u.team ? num(u.team.current) + ' / ' + num(u.team.goal) : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<script>
import api from "@/api";

const WAYS = [
  { key: "first_silver", label: "Tu primer Plata" },
  { key: "personal", label: "Compras personales" },
  { key: "team", label: "Volumen de equipo" },
];

const normalize = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export default {
  data() {
    return { ways: WAYS, loading: true, loaded: false, errorMsg: "", search: "", evaluated: 0, qualified: [] };
  },
  computed: {
    rows() {
      const q = normalize(this.search);
      if (!q) return this.qualified;
      return this.qualified.filter((u) => normalize([u.name, u.dni, u.phone].join(" ")).includes(q));
    },
  },
  created() {
    this.load();
  },
  methods: {
    async load() {
      this.loading = true;
      this.errorMsg = "";
      try {
        const { data } = await api.campaignParacas.qualified();
        if (data.error) {
          this.errorMsg = data.msg || "No se pudo cargar la lista de calificados";
          return;
        }
        this.qualified = data.qualified;
        this.evaluated = data.evaluated;
        this.loaded = true;
      } catch (e) {
        this.errorMsg = "No se pudo cargar la lista de calificados";
      } finally {
        this.loading = false;
      }
    },
    countBy(key) {
      return this.qualified.filter((u) => u.qualifiedBy.includes(key)).length;
    },
    wayLabel(key) {
      return WAYS.find((w) => w.key === key).label;
    },
    num(n) {
      return Number(n || 0).toLocaleString("es-PE");
    },
  },
};
</script>

<style scoped>
.cq-counts { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 8px; }
.cq-count { margin: 0; display: flex; flex-direction: column; }
.cq-count strong { font-size: 32px; line-height: 1.1; }
.cq-count--total { border-left: 4px solid #48c774; }
.cq-toolbar { display: flex; gap: 12px; margin-bottom: 16px; }
.cq-toolbar .input { max-width: 360px; }
.table td { vertical-align: middle; }
</style>
