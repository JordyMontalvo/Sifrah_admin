<template>
  <em :class="['ot', `ot-${tone}`]"><slot /></em>
</template>

<script>
/** Etiqueta de estado de Gestión de pedidos. El color acompaña al texto. */
export default {
  name: "OrderTag",
  props: { tone: { type: String, default: "neutral" } },
};
</script>

<style scoped>
.ot { display: inline-block; font-style: normal; font-size: 0.77rem; font-weight: 700; line-height: 1.5; border-radius: 6px; padding: 3px 10px; white-space: nowrap; }
.ot-yellow { background: #f5c338; color: #192538; }
.ot-orange { background: #b45309; color: #fff; }
.ot-green { background: #087c4d; color: #fff; }
.ot-red { background: #b91c1c; color: #fff; }
.ot-blue { background: #1859b8; color: #fff; }
.ot-purple { background: #5740bb; color: #fff; }
.ot-slate { background: #455a75; color: #fff; }
.ot-neutral { background: #e3e8f0; color: #3b4a61; }
</style>
