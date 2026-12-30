<template>
  <div class="modern-table-container">
    <!-- Table Header with Actions -->
    <div class="table-header">
      <div class="header-left">
        <h3 class="table-title">{{ title }}</h3>
        <p class="table-subtitle" v-if="subtitle">{{ subtitle }}</p>
      </div>

      <div class="header-actions">
        <slot name="actions">
          <button
            v-for="action in actions"
            :key="action.key"
            class="action-button"
            :class="action.class"
            @click="handleAction(action)"
          >
            <span class="icon">
              <i :class="action.icon"></i>
            </span>
            <span>{{ action.label }}</span>
          </button>
        </slot>
      </div>
    </div>

    <!-- Search and Filters -->
    <div class="table-filters" v-if="showFilters">
      <div class="search-box">
        <span class="icon">
          <i class="fas fa-search"></i>
        </span>
        <input
          type="text"
          class="search-input"
          :placeholder="searchPlaceholder"
          v-model="searchQuery"
          @input="handleSearch"
        />
      </div>

      <div class="filter-controls">
        <slot name="filters">
          <div class="filter-group" v-for="filter in filters" :key="filter.key">
            <label class="filter-label">{{ filter.label }}</label>
            <select
              class="filter-select"
              v-model="filterValues[filter.key]"
              @change="handleFilter"
            >
              <option
                v-if="filter.placeholder && !filterHasEmptyOption(filter)"
                value=""
              >
                {{ filter.placeholder }}
              </option>
              <option
                v-for="option in filter.options"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </div>
        </slot>
      </div>
    </div>

    <!-- Table -->
    <div class="table-wrapper">
      <table class="modern-table">
        <thead>
          <tr>
            <th
              v-for="column in visibleColumns"
              :key="column.key"
              :class="[
                'table-header-cell',
                { sortable: column.sortable },
                { sorted: sortColumn === column.key },
                `sort-${sortOrder}`,
              ]"
              @click="handleSort(column)"
            >
              <div class="header-content">
                <slot
                  :column="column"
                  :name="`header-${column.key}`"
                >
                  <span class="header-text">{{ column.label }}</span>
                </slot>
                <span v-if="column.sortable" class="sort-icon">
                  <i class="fas fa-sort"></i>
                  <i
                    v-if="sortColumn === column.key"
                    class="fas fa-sort-up"
                  ></i>
                  <i
                    v-if="sortColumn === column.key && sortOrder === 'desc'"
                    class="fas fa-sort-down"
                  ></i>
                </span>
              </div>
            </th>
            <th v-if="showActions" class="table-header-cell actions-header">
              Acciones
            </th>
          </tr>
        </thead>

        <tbody>
          <template v-for="(item, index) in paginatedData">
            <!-- Separator row (Period close) -->
            <tr
              v-if="item && item._rowType === 'separator'"
              :key="item.id || `sep-${index}`"
              class="table-row period-separator-row"
            >
              <td
                class="table-cell period-separator-cell"
                :colspan="visibleColumns.length + (showActions ? 1 : 0)"
              >
                <div class="period-separator-content">
                  <i class="fas fa-calendar-alt"></i>
                  <span>{{ item.message }}</span>
                </div>
              </td>
            </tr>

            <!-- Normal data row -->
            <tr
              v-else
              :key="item.id || index"
              :class="[
                'table-row',
                rowClass ? rowClass(item) : null,
                { 'is-selected': selectedItems.includes(item.id) },
              ]"
            >
              <td
                v-for="column in visibleColumns"
                :key="column.key"
                class="table-cell"
                :class="getCellClass(column, item)"
              >
                <div class="cell-content">
                  <slot
                    :row="item"
                    :column="column"
                    :value="item[column.key]"
                    :name="`cell-${column.key}`"
                  >
                    <!-- Status Badge -->
                    <span
                      v-if="column.type === 'status'"
                      class="status-badge"
                      :class="getStatusClass(item[column.key])"
                    >
                      {{ getStatusText(item[column.key]) }}
                    </span>

                    <!-- Currency -->
                    <span
                      v-else-if="column.type === 'currency'"
                      class="currency-value"
                    >
                      {{ item[column.key] }}
                    </span>

                    <!-- Date -->
                    <span v-else-if="column.type === 'date'" class="date-value">
                      {{ formatDate(item[column.key]) }}
                    </span>

                    <!-- Number -->
                    <span
                      v-else-if="column.type === 'number'"
                      class="number-value"
                    >
                      {{ formatNumber(item[column.key]) }}
                    </span>

                    <!-- Boolean -->
                    <span
                      v-else-if="column.type === 'boolean'"
                      class="boolean-value"
                    >
                      <i
                        :class="
                          item[column.key]
                            ? 'fas fa-check text-success'
                            : 'fas fa-times text-danger'
                        "
                      ></i>
                    </span>

                    <!-- Default -->
                    <span v-else class="text-value">
                      {{ item[column.key] }}
                    </span>
                  </slot>
                </div>
              </td>

              <!-- Actions Column -->
              <td v-if="showActions" class="table-cell actions-cell">
                <div class="actions-menu">
                  <button
                    v-for="action in getItemActions(item)"
                    :key="action.key"
                    class="action-btn"
                    :class="action.class"
                    @click="handleItemAction(action, item)"
                    :title="action.label"
                  >
                    <span class="icon">
                      <i :class="action.icon"></i>
                    </span>
                  </button>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>

      <!-- Empty State -->
      <div v-if="filteredData.length === 0" class="empty-state">
        <div class="empty-icon">
          <i class="fas fa-inbox"></i>
        </div>
        <h4>No hay datos</h4>
        <p>{{ emptyMessage }}</p>
      </div>
    </div>

    <!-- Pagination -->
    <div
      class="table-pagination"
      v-if="showPagination && effectiveTotalPages > 1"
    >
      <div class="pagination-info">
        Mostrando {{ startIndex + 1 }} - {{ endIndex }} de
        {{ effectiveTotalItems }} registros
      </div>

      <div class="pagination-controls">
        <button
          class="pagination-btn"
          :disabled="activePage === 1"
          @click="goToPage(activePage - 1)"
        >
          <span class="icon">
            <i class="fas fa-chevron-left"></i>
          </span>
        </button>

        <div class="page-numbers">
          <button
            v-for="page in visiblePages"
            :key="page"
            class="page-btn"
            :class="{ active: page === activePage }"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
        </div>

        <button
          class="pagination-btn"
          :disabled="activePage === effectiveTotalPages"
          @click="goToPage(activePage + 1)"
        >
          <span class="icon">
            <i class="fas fa-chevron-right"></i>
          </span>
        </button>
      </div>

      <div class="pagination-size">
        <label>Mostrar:</label>
        <select v-model="itemsPerPage" @change="handlePageSizeChange">
          <option v-for="n in pageSizes" :key="n" :value="n">{{ n }}</option>
        </select>
      </div>
    </div>
  </div>
</template>

<script>
import lib from "@/lib";

export default {
  name: "ModernTable",
  props: {
    data: {
      type: Array,
      required: true,
    },
    columns: {
      type: Array,
      required: true,
    },
    title: {
      type: String,
      default: "Tabla de Datos",
    },
    subtitle: {
      type: String,
      default: "",
    },
    actions: {
      type: Array,
      default: () => [],
    },
    itemActions: {
      type: Array,
      default: () => [],
    },
    showFilters: {
      type: Boolean,
      default: true,
    },
    showPagination: {
      type: Boolean,
      default: true,
    },
    showActions: {
      type: Boolean,
      default: true,
    },
    serverPagination: {
      type: Boolean,
      default: false,
    },
    currentPage: {
      type: Number,
      default: 1,
    },
    totalPages: {
      type: Number,
      default: 0,
    },
    totalItems: {
      type: Number,
      default: 0,
    },
    itemsPerPage: {
      type: Number,
      default: 20,
    },
    /** Cantidades que ofrece «Mostrar». */
    pageSizes: {
      type: Array,
      default: () => [10, 20, 50, 100],
    },
    searchPlaceholder: {
      type: String,
      default: "Buscar...",
    },
    filters: {
      type: Array,
      default: () => [],
    },
    emptyMessage: {
      type: String,
      default:
        "No se encontraron registros que coincidan con los criterios de búsqueda.",
    },
    selectable: {
      type: Boolean,
      default: false,
    },
    initialSearch: {
      type: String,
      default: "",
    },
    initialFilters: {
      type: Object,
      default: () => ({}),
    },
    /** (item) => string | null — clases extra en cada <tr> de datos (ej. anulado) */
    rowClass: {
      type: Function,
      default: null,
    },
  },
  created() {
    this.searchQuery = this.initialSearch;
    this.filterValues = { ...this.initialFilters };
    if (!this.serverPagination) {
      const n = Number(this.currentPage);
      if (n >= 1) this.internalPage = n;
    }
  },
  data() {
    return {
      searchQuery: "",
      filterValues: {},
      sortColumn: "",
      sortOrder: "asc",
      selectedItems: [],
      /** Paginación local (`!serverPagination`): la página activa vive aquí si el padre no enlaza `current-page`. */
      internalPage: 1,
    };
  },
  watch: {
    currentPage(val) {
      if (this.serverPagination) return;
      const n = Number(val);
      if (n >= 1 && n !== this.internalPage) {
        this.internalPage = n;
      }
    },
    effectiveTotalPages(val) {
      if (this.serverPagination) return;
      if (this.internalPage > val) {
        this.internalPage = Math.max(1, val);
      }
    },
  },
  computed: {
    /** Página activa: en servidor viene del padre; en cliente usa estado interno sincronizado con el prop. */
    activePage() {
      return this.serverPagination ? this.currentPage : this.internalPage;
    },
    visibleColumns() {
      return this.columns.filter((col) => !col.hidden);
    },
    filteredData() {
      if (this.serverPagination) {
        // Si la paginación y búsqueda es en el servidor, no filtrar localmente
        return this.data;
      }
      let data = [...this.data];

      // Apply search (incluye objetos anidados p. ej. `user: { name, dni }` sin depender de toString)
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        const valueMatches = (value) => {
          if (value == null || value === "") return false;
          if (typeof value === "object" && !Array.isArray(value)) {
            return Object.values(value).some((v) => valueMatches(v));
          }
          return String(value).toLowerCase().includes(query);
        };
        data = data.filter((item) => {
          // searchable: columna oculta que igual sirve para buscar
          return this.columns.some((column) => {
            if (column.hidden && !column.searchable) return false;
            return valueMatches(item[column.key]);
          });
        });
      }

      // Apply filters
      Object.keys(this.filterValues).forEach((key) => {
        const value = this.filterValues[key];
        // Tratar "all"/"todos" como "sin filtro"
        const normalized =
          value == null ? "" : String(value).trim().toLowerCase();
        if (normalized && normalized !== "all" && normalized !== "todos") {
          data = data.filter((item) => {
            const itemVal = item ? item[key] : undefined;
            if (itemVal == null) return false;
            // Comparación flexible (normaliza strings)
            if (typeof itemVal === "string") {
              return itemVal.trim().toLowerCase() === normalized;
            }
            return itemVal === value;
          });
        }
      });

      // Apply sorting
      if (this.sortColumn) {
        data.sort((a, b) => {
          const aVal = a[this.sortColumn];
          const bVal = b[this.sortColumn];

          if (aVal < bVal) return this.sortOrder === "asc" ? -1 : 1;
          if (aVal > bVal) return this.sortOrder === "asc" ? 1 : -1;
          return 0;
        });
      }

      return data;
    },
    paginatedData() {
      if (!this.showPagination) {
        // Si la paginación está desactivada, muestra todos los datos filtrados
        return this.filteredData;
      }
      if (this.serverPagination) {
        return this.filteredData;
      } else {
        return this.filteredData.slice(this.startIndex, this.endIndex);
      }
    },
    effectiveTotalItems() {
      // En paginación local, el total real lo determina `filteredData`.
      return this.serverPagination ? this.totalItems : this.filteredData.length;
    },
    effectiveTotalPages() {
      if (this.serverPagination) return this.totalPages;
      const perPage = Number(this.itemsPerPage) || 20;
      return Math.max(1, Math.ceil(this.effectiveTotalItems / perPage));
    },
    visiblePages() {
      const pages = [];
      const maxVisible = 5;

      if (this.effectiveTotalPages <= maxVisible) {
        for (let i = 1; i <= this.effectiveTotalPages; i++) {
          pages.push(i);
        }
      } else {
        const start = Math.max(1, this.activePage - 2);
        const end = Math.min(
          this.effectiveTotalPages,
          start + maxVisible - 1
        );

        for (let i = start; i <= end; i++) {
          pages.push(i);
        }
      }

      return pages;
    },
    startIndex() {
      return (this.activePage - 1) * this.itemsPerPage;
    },
    endIndex() {
      if (this.serverPagination) {
        return Math.min(this.startIndex + this.itemsPerPage, this.totalItems);
      } else {
        return Math.min(
          this.startIndex + this.itemsPerPage,
          this.effectiveTotalItems
        );
      }
    },
  },
  methods: {
    filterHasEmptyOption(filter) {
      if (!filter || !Array.isArray(filter.options)) return false;
      return filter.options.some((o) => String(o && o.value) === "");
    },
    handleSearch() {
      if (!this.serverPagination) this.internalPage = 1;
      this.$emit("search", this.searchQuery);
    },
    handleFilter() {
      if (!this.serverPagination) this.internalPage = 1;
      this.$emit("filter", this.filterValues);
    },
    handleSort(column) {
      if (!column.sortable) return;

      if (this.sortColumn === column.key) {
        this.sortOrder = this.sortOrder === "asc" ? "desc" : "asc";
      } else {
        this.sortColumn = column.key;
        this.sortOrder = "asc";
      }

      this.$emit("sort", { column: this.sortColumn, order: this.sortOrder });
    },
    handleAction(action) {
      this.$emit("action", action);
    },
    handleItemAction(action, item) {
      console.log("=== ModernTable handleItemAction DEBUG ===");
      console.log("Action:", action);
      console.log("Item:", item);
      console.log("Action key:", action.key);
      console.log("Item keys:", Object.keys(item));
      console.log("Emitting event with:", { action: action.key, item });
      this.$emit("item-action", { action: action.key, item });
      console.log("=== END ModernTable DEBUG ===");
    },
    getItemActions(item) {
      return this.itemActions.filter((action) => {
        if (action.condition) {
          return action.condition(item);
        }
        return true;
      });
    },
    goToPage(page) {
      if (page >= 1 && page <= this.effectiveTotalPages) {
        if (!this.serverPagination) {
          this.internalPage = page;
        }
        this.$emit("page-change", page);
      }
    },
    handlePageSizeChange() {
      if (!this.serverPagination) this.internalPage = 1;
      this.$emit("page-size-change", parseInt(this.itemsPerPage, 10));
    },
    getCellClass(column, item) {
      const classes = [];

      if (column.class) {
        classes.push(column.class);
      }

      if (column.type === "status") {
        classes.push(`status-${item[column.key]}`);
        classes.push("table-cell-status-col");
      }

      return classes;
    },
    getStatusClass(status) {
      const statusClasses = {
        active: "status-active",
        inactive: "status-inactive",
        pending: "status-pending",
        completed: "status-completed",
        approved: "status-approved",
        rejected: "status-rejected",
        cancelled: "status-cancelled",
        activated: "status-approved",
        affiliated: "status-pending",
        active_simple: "status-active",
        registered: "status-inactive",
        blocked: "status-blocked",
        eliminated: "status-eliminated",
      };
      return statusClasses[status] || "status-default";
    },
    getStatusText(status) {
      switch (status) {
        case "activated":
          return "Activado";
        case "affiliated":
          return "Afiliado";
        case "active_simple":
          return "Activo";
        case "registered":
          return "Registrado";
        case "blocked":
          return "🔒 Bloqueado";
        case "eliminated":
          return "✕ Eliminado";
        case "pending":
          return "Pendiente";
        case "approved":
          return "Aprobado";
        case "rejected":
          return "Rechazado";
        case "cancelled":
          return "Anulado";
        default:
          return status;
      }
    },
    formatCurrency(value) {
      if (!value) return "0.00";
      return Number(value).toLocaleString("es-PE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    },
    formatDate(value) {
      if (!value) return "";
      // Si el valor ya es un string formateado (como "22/12/2025"), intentar parsearlo
      const parsedDate = lib.parseDate(value);
      if (isNaN(parsedDate.getTime())) {
        return "Fecha inválida";
      }
      return parsedDate.toLocaleDateString("es-PE");
    },
    formatNumber(value) {
      if (!value) return "0";
      return Number(value).toLocaleString("es-PE");
    },
  },
};
</script>

<style scoped>
.modern-table-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

/* Table Header */
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
}

.header-left .table-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 4px 0;
}

.header-left .table-subtitle {
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.action-button {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-button:hover {
  transform: translateY(-1px);
}

/* Filters */
.table-filters {
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
}

.search-box {
  position: relative;
  margin-bottom: 16px;
}

.search-box .icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #9ca3af;
}

.search-input {
  width: 100%;
  padding: 12px 12px 12px 40px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.875rem;
  transition: border-color 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.filter-controls {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.filter-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: #374151;
}

.filter-select {
  padding: 8px 34px 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.875rem;
  background-color: white;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20' fill='none'%3E%3Cpath d='M6 8l4 4 4-4' stroke='%236b7280' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: calc(100% - 12px) 50%;
  background-size: 18px 18px;
}

.filter-select::-ms-expand {
  display: none;
}

/* Table */
.table-wrapper {
  overflow-x: auto;
}

.modern-table {
  width: 100%;
  border-collapse: collapse;
}

.table-header-cell {
  padding: 16px 12px;
  text-align: left;
  font-weight: 600;
  font-size: 0.875rem;
  color: #374151;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
  cursor: default;
  transition: background-color 0.2s ease;
}

.table-header-cell.sortable {
  cursor: pointer;
}

.table-header-cell.sortable:hover {
  background: #f3f4f6;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sort-icon {
  color: #9ca3af;
  margin-left: 8px;
}

.table-header-cell.sorted .sort-icon {
  color: #3b82f6;
}

.table-row {
  border-bottom: 1px solid #f3f4f6;
  transition: background-color 0.2s ease;
}

.table-row:hover {
  background: #f9fafb;
}

.table-row.is-selected {
  background: #eff6ff;
}

.table-row--cancelled {
  background: #e8eaef;
}
.table-row--cancelled .table-cell {
  background-color: #e8eaef;
}
.table-row--cancelled:hover {
  background: #dde0e7;
}
.table-row--cancelled:hover .table-cell {
  background-color: #dde0e7;
}
.table-row--cancelled.is-selected {
  background: #dbeafe;
}
.table-row--cancelled.is-selected .table-cell {
  background-color: #dbeafe;
}

/* Blocked users — naranja tenue */
.table-row--blocked {
  background: #fff7ed;
}
.table-row--blocked .table-cell {
  background-color: #fff7ed;
}
.table-row--blocked:hover {
  background: #ffedd5;
}
.table-row--blocked:hover .table-cell {
  background-color: #ffedd5;
}

/* Eliminated users — rojo tenue */
.table-row--eliminated {
  background: #fff1f2;
  opacity: 0.82;
}
.table-row--eliminated .table-cell {
  background-color: #fff1f2;
}
.table-row--eliminated:hover {
  background: #ffe4e6;
  opacity: 1;
}
.table-row--eliminated:hover .table-cell {
  background-color: #ffe4e6;
}

.table-cell {
  padding: 16px 12px;
  font-size: 0.875rem;
  color: #374151;
  vertical-align: middle;
}

/* Period separator row */
.period-separator-row:hover {
  background: transparent;
}
.period-separator-cell {
  padding: 10px 12px;
  background: #eef2ff;
  color: #3730a3;
  font-weight: 600;
  border-top: 1px solid #e0e7ff;
  border-bottom: 1px solid #e0e7ff;
}
.period-separator-content {
  display: flex;
  align-items: center;
  gap: 10px;
  justify-content: center;
  text-align: center;
  font-size: 0.9rem;
}

.cell-content {
  display: flex;
  align-items: center;
}

.table-cell-status-col .cell-content {
  justify-content: center;
  width: 100%;
}

/* Status Badges */
.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.status-active {
  background: #d1fae5;
  color: #065f46;
}

.status-inactive {
  background: #fee2e2;
  color: #991b1b;
}

.status-pending {
  background: #fef3c7;
  color: #92400e;
}

.status-completed {
  background: #dbeafe;
  color: #1e40af;
}

.status-approved {
  background: #dcfce7;
  color: #166534;
}

.status-rejected {
  background: #fee2e2;
  color: #991b1b;
}

.status-cancelled {
  background: #e5e7eb;
  color: #4b5563;
}

/* Bloqueado — naranja */
.status-blocked {
  background: #fed7aa;
  color: #9a3412;
  font-weight: 700;
}

/* Eliminado — rojo */
.status-eliminated {
  background: #fecdd3;
  color: #9f1239;
  font-weight: 700;
  text-decoration: line-through;
}

/* Alineado con Lista de Afiliaciones: aprobado/rechazado/anulado sin chip de color */
.status-badge.status-default {
  background: transparent;
  border: none;
  padding: 0;
  border-radius: 0;
  box-shadow: none;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1e293b;
  letter-spacing: 0.02em;
}

/* Actions */
.actions-cell {
  width: auto;
  min-width: 200px;
  white-space: nowrap;
}

.actions-menu {
  display: flex;
  gap: 8px;
  justify-content: center;
}

.action-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:hover {
  background: #f3f4f6;
  color: #374151;
}

/* Empty State */
.empty-state {
  padding: 60px 24px;
  text-align: center;
  color: #6b7280;
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 16px;
  color: #d1d5db;
}

.empty-state h4 {
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #374151;
}

.empty-state p {
  font-size: 0.875rem;
  margin: 0;
}

/* Pagination */
.table-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-top: 1px solid #e5e7eb;
  background: #f9fafb;
}

.pagination-info {
  font-size: 0.875rem;
  color: #6b7280;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-btn {
  width: 36px;
  height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pagination-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-numbers {
  display: flex;
  gap: 4px;
}

.page-btn {
  min-width: 36px;
  height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
}

.page-btn:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.page-btn.active {
  background: #3b82f6;
  border-color: #3b82f6;
  color: white;
}

.pagination-size {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  color: #6b7280;
}

.pagination-size select {
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: white;
}

/* Responsive Design */
@media (max-width: 768px) {
  .table-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .filter-controls {
    flex-direction: column;
  }

  .table-pagination {
    flex-direction: column;
    gap: 16px;
  }

  .pagination-controls {
    order: 1;
  }

  .pagination-info {
    order: 2;
  }

  .pagination-size {
    order: 3;
  }
}

/* Dark Mode Support */
.dark-mode .modern-table-container {
  background: #2d3748;
  color: #e2e8f0;
}

.dark-mode .table-header {
  background: #1a202c;
  border-bottom-color: #4a5568;
}

.dark-mode .table-filters {
  background: #1a202c;
  border-bottom-color: #4a5568;
}

.dark-mode .table-header-cell {
  background: #1a202c;
  color: #e2e8f0;
  border-bottom-color: #4a5568;
}

.dark-mode .table-row:hover {
  background: #2d3748;
}

.dark-mode .table-row--cancelled {
  background: #2d3748;
}
.dark-mode .table-row--cancelled .table-cell {
  background-color: #2d3748;
}
.dark-mode .table-row--cancelled:hover {
  background: #374151;
}
.dark-mode .table-row--cancelled:hover .table-cell {
  background-color: #374151;
}
.dark-mode .table-row--cancelled.is-selected {
  background: #1e3a5f;
}
.dark-mode .table-row--cancelled.is-selected .table-cell {
  background-color: #1e3a5f;
}

.dark-mode .table-pagination {
  background: #1a202c;
  border-top-color: #4a5568;
}
</style>
