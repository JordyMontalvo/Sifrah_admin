<template>
  <Layout>
    <section class="ph">
      <header>
        <div>
          <p>Catálogo y ofertas comerciales</p>
          <h1>Historial de promociones</h1>
        </div>
        <button type="button" @click="$refs.report.download()">Descargar Excel (CSV)</button>
      </header>
      <PromotionsReport ref="report" :years="years" @open="open" />
    </section>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import PromotionsReport from "@/components/PromotionsReport";
import { orderRoute } from "@/access";
import { registrationYears } from "@/orders-format";

export default {
  name: "PromotionHistory",
  components: { Layout, PromotionsReport },
  computed: { years: registrationYears },
  methods: {
    open(o) { this.$router.push(orderRoute("comercial", o.kind, o.id)); },
  },
};
</script>

<style scoped>
.ph { min-height: 80vh; padding: 24px 28px 48px; background: #f7f8fc; color: #1f2940; }
.ph header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.ph header p { font-size: 0.82rem; color: #64708a; }
.ph h1 { font-size: 1.5rem; font-weight: 700; line-height: 1.3; }
.ph header button { border: 1px solid #5740bb; background: #5740bb; color: #fff; border-radius: 8px; padding: 9px 14px; font: inherit; font-size: 0.83rem; font-weight: 600; cursor: pointer; }
.ph header button:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
</style>
