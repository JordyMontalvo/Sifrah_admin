<template>
  <button v-if="code" type="button" class="order-code-cell" :title="`Copiar ${code}`" @click.stop="copy">
    {{ code }} <i :class="copied ? 'fas fa-check' : 'far fa-copy'"></i>
  </button>
  <span v-else>Sin código</span>
</template>

<script>
import { copyText } from "@/copy-text";

export default {
  props: { code: { type: String, default: "" } },
  data: () => ({ copied: false }),
  beforeDestroy() {
    clearTimeout(this.timer);
  },
  methods: {
    async copy() {
      await copyText(this.code);
      this.copied = true;
      this.timer = setTimeout(() => (this.copied = false), 1500);
    },
  },
};
</script>

<style scoped>
.order-code-cell {
  border: 0;
  padding: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.order-code-cell i {
  margin-left: 4px;
  opacity: 0.6;
}
</style>
