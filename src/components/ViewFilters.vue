<template>
  <div class="vf">
    <p>Con los filtros de Gestión de pedidos:</p>
    <span v-for="l in labels" :key="l">{{ l }}</span>
    <router-link :to="`/gestion-pedidos/${filters.area}`">Volver a pedidos</router-link>
    <router-link v-if="full" :to="$route.path">Quitar filtros</router-link>
  </div>
</template>

<script>
import { currentAccess } from "@/access";
import { filterLabels } from "@/orders-format";

export default {
  name: "ViewFilters",
  props: { filters: { type: Object, required: true } },
  computed: {
    labels() { return filterLabels(this.filters); },
    full() { return currentAccess().full; },
  },
};
</script>

<style scoped>
.vf { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 16px; font-size: 0.86rem; color: #45506a; }
.vf span { background: #ece8fb; color: #5443b5; font-weight: 700; border-radius: 6px; padding: 5px 10px; }
.vf a { font-weight: 700; color: #5443b5; text-decoration: underline; }
</style>
