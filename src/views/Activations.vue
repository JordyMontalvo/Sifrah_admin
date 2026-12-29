<template>
  <Layout>
    <section class="activations-section">
      <!-- Page Header -->
      <div class="page-header">
        <div class="container">
          <div class="header-content">
            <div class="header-left">
              <h1 class="page-title">{{ title }}</h1>
              <p class="page-subtitle">
                Gestiona las activaciones de productos del sistema
              </p>
            </div>

            <div class="header-actions">
              <button class="button is-info" @click="download">
                <span class="icon">
                  <i class="fas fa-download"></i>
                </span>
                <span>Descargar Reporte</span>
              </button>

              <router-link to="/reports" class="button is-primary">
                <span class="icon">
                  <i class="fas fa-chart-line"></i>
                </span>
                <span>Ver Analytics</span>
              </router-link>

              <router-link to="/auto-healer-logs" class="button is-warning">
                <span class="icon">
                  <i class="fas fa-tools"></i>
                </span>
                <span>Logs de Auto-Sanador</span>
              </router-link>
            </div>
          </div>

          <!-- Tabs: Afiliaciones / Activaciones / Vouchers -->
          <div class="section-tabs" role="tablist" aria-label="Navegación Afiliaciones">
            <router-link
              to="/affiliations/all"
              class="section-tab"
              :class="{ 'is-active': $route.path.startsWith('/affiliations') }"
              role="tab"
              :aria-selected="$route.path.startsWith('/affiliations')"
            >
              Afiliaciones
            </router-link>
            <router-link
              to="/activations/all"
              class="section-tab"
              :class="{ 'is-active': $route.path.startsWith('/activations') }"
              role="tab"
              :aria-selected="$route.path.startsWith('/activations')"
            >
              Activaciones
            </router-link>
            <router-link
              to="/tienda"
              class="section-tab"
              :class="{ 'is-active': $route.path.startsWith('/tienda') }"
              role="tab"
              :aria-selected="$route.path.startsWith('/tienda')"
            >
              Tienda
            </router-link>
            <router-link
              to="/validacion-vouchers"
              class="section-tab"
              :class="{ 'is-active': $route.path.startsWith('/validacion-vouchers') }"
              role="tab"
              :aria-selected="$route.path.startsWith('/validacion-vouchers')"
            >
              Vouchers
            </router-link>
          </div>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="container">
        <div class="stats-grid">
          <DashboardCard
            :value="totalActivations"
            label="Total Activaciones"
            icon="fas fa-bolt"
            color="primary"
            :description="`Registradas en el sistema`"
          />

          <DashboardCard
            :value="approvedTotal"
            label="Aprobadas"
            icon="fas fa-check-circle"
            color="success"
            :description="`Activaciones confirmadas`"
          />

          <DashboardCard
            :value="pendingTotal"
            label="Pendientes"
            icon="fas fa-clock"
            color="warning"
            :description="`Esperando aprobación`"
          />

          <DashboardCard
            :value="totalAmount"
            label="Monto Total"
            icon="fas fa-money-bill-wave"
            color="info"
            :show-currency="true"
            :description="`Valor de todas las activaciones`"
          />
        </div>
      </div>

      <!-- Modern Table -->
      <div class="container">
        <ModernTable
          :data="tableData"
          :columns="tableColumns"
          :row-class="tableRowClass"
          title="Lista de Activaciones"
          subtitle="Gestiona y aprueba activaciones de productos"
          :actions="tableActions"
          :item-actions="itemActions"
          :show-filters="true"
          :show-pagination="true"
          :server-pagination="false"
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-items="totalItems"
          :items-per-page="itemsPerPage"
          search-placeholder="Buscar por código de pedido, nombre, DNI u oficina…"
          :filters="tableFilters"
          :initial-filters="initialTableFilters"
          @action="handleTableAction"
          @item-action="handleItemAction"
          @search="handleSearch"
          @filter="handleFilter"
          @page-change="handlePageChange"
          @page-size-change="handlePageSizeChange"
        >
          <template #header-comprobante>
            <div class="comprobante-header">
              <span>Comprobante</span>
              <span class="comprobante-header__right">Entrega</span>
            </div>
          </template>
          <template #cell-order_code="{ row }">
            <OrderCodeCell :code="row.order_code" />
          </template>
          <template #cell-date="{ row }">
            <div style="display:flex; flex-direction:column; gap:4px;">
              <span>{{ formatDateTime(row.date) }}</span>
              <small v-if="row.period" style="color:#6b7280; font-weight:600; font-size:0.85em;">
                Período: {{ row.period }}
              </small>
            </div>
          </template>
          <template #cell-user="{ row }">
            {{ formatUser(row.raw) }}
          </template>
          <template #cell-office="{ row }">
            {{ row.raw.officeName || getOfficeName(row.raw.officeId || row.raw.office) }}
          </template>
          <template #cell-voucher="{ row }">
            <div style="display: flex; gap: 8px; align-items: center;">
              <span v-if="row.voucher.isImage">
                <img
                  :src="row.voucher.url"
                  alt="Voucher"
                  class="voucher-thumb"
                  @click="openImageModal(row.voucher.url)"
                  style="
                    max-width: 60px;
                    max-height: 60px;
                    cursor: pointer;
                    border-radius: 6px;
                    border: 1px solid #eee;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
                  "
                />
              </span>
              <span v-else-if="row.voucher.url">{{ row.voucher.url }}</span>
              <span v-if="row.voucher2 && row.voucher2.isImage">
                <img
                  :src="row.voucher2.url"
                  alt="Voucher 2"
                  class="voucher-thumb"
                  @click="openImageModal(row.voucher2.url)"
                  style="
                    max-width: 60px;
                    max-height: 60px;
                    cursor: pointer;
                    border-radius: 6px;
                    border: 1px solid #eee;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
                  "
                />
              </span>
              <span v-else-if="row.voucher2 && row.voucher2.url">{{ row.voucher2.url }}</span>
            </div>
          </template>
          <template #cell-payment_split="{ row }">
            <div
              v-if="paymentSplitDisplay(row.raw).legacyMissing"
              style="display:flex; flex-direction:column; gap:4px; line-height:1.15;"
            >
              <span class="tag is-warning is-light" style="align-self:flex-start;">Histórico</span>
              <small style="color:#6b7280;">Sin detalle de abono guardado</small>
            </div>
            <div
              v-else
              style="display:flex; flex-direction:column; gap:4px; line-height:1.15;"
            >
              <span
                class="tag is-light"
                style="align-self:flex-start;"
                :class="{
                  'is-info': paymentSplitDisplay(row.raw).mode === 'mixed',
                  'is-success': paymentSplitDisplay(row.raw).mode === 'balance_only',
                  'is-dark': paymentSplitDisplay(row.raw).mode === 'external_only',
                }"
              >{{ paymentSplitDisplay(row.raw).modeLabel }}</span>
              <template v-if="paymentSplitDisplay(row.raw).aggregateBalanceDisplay">
                <small style="color:#374151; font-weight:700;">
                  Saldo disp.: S/
                  {{ paymentSplitDisplay(row.raw).totalInternalPaid.toFixed(2) }}
                </small>
              </template>
              <template v-else>
                <small
                  v-if="paymentSplitDisplay(row.raw).paid_virtual > 0"
                  style="color:#6b7280;"
                >No disp.: S/ {{ paymentSplitDisplay(row.raw).paid_virtual.toFixed(2) }}</small>
                <small style="color:#374151; font-weight:700;">
                  Saldo disp.: S/ {{ paymentSplitDisplay(row.raw).paid_balance.toFixed(2) }}
                </small>
              </template>
              <small style="color:#6b7280;">
                Faltante: S/ {{ paymentSplitDisplay(row.raw).due.toFixed(2) }}
              </small>
            </div>
          </template>
          <template #cell-pay_method="{ row }">
            {{ formatPayMethod(row.raw) }}
          </template>
          <template #cell-comprobante="{ row }">
            <div class="payment-step-stack">
              <div class="payment-step-top-row">
                <div class="payment-step-top-row__fin">
                  <div v-if="checkIsBank(row.raw)" class="payment-step-container">
                    <span
                      v-if="purchaseStatus(row) === 'pending'"
                      class="delivery-badge delivery-pending status-main-badge"
                      style="cursor:pointer;"
                      @click="handleItemAction({ action: 'validate_voucher', item: row })"
                      title="Validar comprobante"
                    >
                      <i class="fas fa-clock"></i>
                      Pendiente
                    </span>
                    <span
                      v-else-if="purchaseStatus(row) === 'in_process' || purchaseStatus(row) === 'finalized'"
                      class="delivery-badge delivery-delivered status-main-badge"
                    >
                      <i class="fas fa-check-circle"></i>
                      Confirmado
                    </span>
                    <span
                      v-else-if="purchaseStatus(row) === 'rejected'"
                      class="delivery-badge delivery-rejected status-main-badge"
                    >
                      <i class="fas fa-times-circle"></i>
                      Rechazado
                    </span>
                    <span
                      v-else-if="purchaseStatus(row) === 'cancelled'"
                      class="delivery-badge delivery-cancelled status-main-badge"
                    >
                      <i class="fas fa-ban"></i>
                      Anulada
                    </span>
                    <span v-else class="delivery-badge delivery-delivered status-main-badge">
                      <i class="fas fa-check-circle"></i>
                      Confirmado
                    </span>
                  </div>
                  <div v-else>
                    <span class="tag is-light is-rounded">No aplica</span>
                  </div>
                </div>
                <div class="payment-step-top-row__del">
                  <span
                    class="delivery-badge status-main-badge"
                    :class="{
                      'delivery-delivered': row.products_delivered,
                      'delivery-pending': !row.products_delivered && isDeliveryEnabled(row),
                      'delivery-disabled': !isDeliveryEnabled(row),
                    }"
                    :title="deliveryBadgeTitle(row)"
                    @click="handleDeliveryBadgeClick(row)"
                  >
                    <i :class="row.products_delivered ? 'fas fa-check-circle' : 'fas fa-clock'"></i>
                    {{ row.products_delivered ? "Entregado" : "Pendiente" }}
                  </span>
                </div>
              </div>
              <div class="payment-step-record-row">
                <span :class="recordTabClass(purchaseStatus(row))" class="record-tab record-tab--full">
                  {{ recordTabLabel(purchaseStatus(row)) }}
                </span>
              </div>
            </div>
          </template>
        </ModernTable>
      </div>
      <!-- End of Modern Table -->
      <!-- Loading Overlay -->
      <div class="loading-overlay" v-if="loading">
        <div class="loading-content">
          <div class="spinner"></div>
          <p>Cargando activaciones...</p>
        </div>
      </div>

      <div
        v-if="showImageModal"
        class="image-modal-overlay"
        @click.self="closeImageModal"
      >
        <div class="image-modal-content">
          <button class="image-modal-close" @click="closeImageModal">
            &times;
          </button>
          <img
            :src="imageModalUrl"
            alt="Voucher grande"
            class="image-modal-img"
          />
        </div>
      </div>

      <!-- Modal: Editar Pago -->
      <div class="modal" :class="{ 'is-active': showEditPaymentModal }">
        <div class="modal-background" @click="showEditPaymentModal = false"></div>
        <div class="modal-card modern-modal-card">
          <header class="modal-card-head modern-modal-head">
            <span class="modal-icon"><i class="fas fa-edit"></i></span>
            <p class="modal-card-title">Editar Detalles de Pago</p>
            <button class="delete" aria-label="close" @click="showEditPaymentModal = false"></button>
          </header>
          <section class="modal-card-body modern-modal-body">
            <div v-if="selectedActivation" class="details-container">
              <div class="field">
                <label class="label">Medio de Pago</label>
                <div class="control">
                  <div class="select is-fullwidth">
                    <select v-model="editPaymentForm.pay_method">
                      <option value="cash">Efectivo</option>
                      <option value="bank">Depósito/Transferencia (Banco)</option>
                      <option value="credit-card">Tarjeta (Izipay)</option>
                      <option value="balance">Billetera Interna / Saldo</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="field">
                <label class="label">Nº de Operación (1)</label>
                <div class="control">
                  <input class="input" type="text" v-model="editPaymentForm.voucher_number" placeholder="Ej. 123456" />
                </div>
              </div>
              <div class="field">
                <label class="label">Nº de Operación (2)</label>
                <div class="control">
                  <input class="input" type="text" v-model="editPaymentForm.voucher_number2" placeholder="Opcional" />
                </div>
              </div>
            </div>
          </section>
          <footer class="modal-card-foot modern-modal-foot">
            <button class="button is-primary" :class="{ 'is-loading': savingPayment }" @click="submitEditPayment">Guardar Cambios</button>
            <button class="button" @click="showEditPaymentModal = false" :disabled="savingPayment">Cancelar</button>
          </footer>
        </div>
      </div>

      <div class="modal" :class="{ 'is-active': showViewModal }">
        <div class="modal-background" @click="showViewModal = false"></div>
        <div class="modal-card modern-modal-card">
          <header class="modal-card-head modern-modal-head">
            <span class="modal-icon"><i class="fas fa-bolt"></i></span>
            <p class="modal-card-title">Detalles de la Activación</p>
            <button
              class="delete"
              aria-label="close"
              @click="showViewModal = false"
            ></button>
          </header>
          <section class="modal-card-body modern-modal-body">
            <div v-if="selectedActivation" class="details-grid">
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-receipt"></i> Código de pedido:</span
                >
                <span class="detail-value"
                  ><OrderCodeCell :code="selectedActivation.order_code"
                /></span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-hashtag"></i> ID:</span
                >
                <span class="detail-value">{{ selectedActivation.id }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-calendar-alt"></i> Fecha:</span
                >
                <span class="detail-value">{{
                  formatDateTime(selectedActivation.date)
                }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-user"></i> Usuario:</span
                >
                <span class="detail-value">{{
                  formatUser(selectedActivation)
                }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-building"></i> Oficina:</span
                >
                <span class="detail-value">{{
                  selectedActivation.officeName || getOfficeName(selectedActivation.officeId || selectedActivation.office)
                }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-box"></i> Productos:</span
                >
                <span class="detail-value">{{
                  formatProducts(selectedActivation)
                }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-money-bill-wave"></i> Precio:</span
                >
                <span class="detail-value">{{ selectedActivation.price }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-star"></i> Puntos:</span
                >
                <span class="detail-value">{{
                  selectedActivation.points
                }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-credit-card"></i> Medio de Pago:</span
                >
                <span class="detail-value">{{
                  formatPayMethod(selectedActivation)
                }}</span>
              </div>
              
              <!-- Información de Izipay -->
              <template v-if="selectedActivation.transaction_id || selectedActivation.authorization_code">
                <div class="detail-item" v-if="selectedActivation.transaction_id">
                  <span class="detail-label"
                    ><i class="fas fa-hashtag"></i> Transaction ID:</span
                  >
                  <span class="detail-value">{{ selectedActivation.transaction_id }}</span>
                </div>
                <div class="detail-item" v-if="selectedActivation.authorization_code">
                  <span class="detail-label"
                    ><i class="fas fa-key"></i> Autorización:</span
                  >
                  <span class="detail-value">{{ selectedActivation.authorization_code }}</span>
                </div>
              </template>
              
              <!-- Información detallada del banco (solo si NO es efectivo) -->
              <template v-if="selectedActivation.pay_method === 'bank' && selectedActivation.bank_info && !isEfectivo(selectedActivation)">
                <div class="detail-item">
                  <span class="detail-label"
                    ><i class="fas fa-university"></i> Cuenta:</span
                  >
                  <span class="detail-value">{{ selectedActivation.bank_info.account || 'N/A' }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label"
                    ><i class="fas fa-user"></i> Titular:</span
                  >
                  <span class="detail-value">{{ selectedActivation.bank_info.holder || 'N/A' }}</span>
                </div>
              </template>
              
              <!-- Número de operación (Comprobante 1) -->
              <div class="detail-item" v-if="selectedActivation.pay_method === 'bank' && selectedActivation.voucher_number">
                <span class="detail-label"
                  ><i class="fas fa-hashtag"></i> Nº de Operación{{ selectedActivation.voucher_number2 ? ' (1)' : '' }}:</span
                >
                <span class="detail-value">{{ selectedActivation.voucher_number }}</span>
              </div>

              <!-- Número de operación (Comprobante 2) -->
              <div class="detail-item" v-if="selectedActivation.pay_method === 'bank' && selectedActivation.voucher_number2">
                <span class="detail-label"
                  ><i class="fas fa-hashtag"></i> Nº de Operación (2):</span
                >
                <span class="detail-value">{{ selectedActivation.voucher_number2 }}</span>
              </div>
              
              <div class="detail-item voucher-thumbnails" v-if="selectedActivation.pay_method === 'bank' && (selectedActivation.voucher || selectedActivation.voucher2)">
                <span class="detail-label"
                  ><i class="fas fa-file-invoice"></i> Comprobante:</span
                >
                <div class="detail-value" style="display: flex; gap: 10px; margin-top: 10px;">
                  <a
                    v-if="selectedActivation.voucher"
                    :href="selectedActivation.voucher"
                    target="_blank"
                    class="voucher-link"
                  >
                    <img v-if="/(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|svg))/i.test(selectedActivation.voucher)" :src="selectedActivation.voucher" alt="Comprobante 1" class="voucher-thumb-detail" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; border: 1px solid #e2e8f0;"/>
                    <span v-else>Ver Comprobante 1</span>
                  </a>
                  <a
                    v-if="selectedActivation.voucher2"
                    :href="selectedActivation.voucher2"
                    target="_blank"
                    class="voucher-link"
                  >
                    <img v-if="/(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|svg))/i.test(selectedActivation.voucher2)" :src="selectedActivation.voucher2" alt="Comprobante 2" class="voucher-thumb-detail" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; border: 1px solid #e2e8f0;"/>
                    <span v-else>Ver Comprobante 2</span>
                  </a>
                </div>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-balance-scale"></i> Saldo:</span
                >
                <span class="detail-value">{{
                  formatBalanceObj(this.formatBalance(selectedActivation))
                }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-info-circle"></i> Estado:</span
                >
                <span class="detail-value">{{
                  selectedActivation.status
                }}</span>
              </div>
              <!-- Periodo y fecha de aprobación -->
              <div class="detail-item" v-if="selectedActivation.period_label">
                <span class="detail-label"><i class="fas fa-calendar-check"></i> Periodo:</span>
                <span class="detail-value" style="font-weight:700; color:#7c3aed;">{{ selectedActivation.period_label }}</span>
              </div>
              <div class="detail-item" v-if="selectedActivation.approved_at">
                <span class="detail-label"><i class="fas fa-check-circle"></i> Aprobado el:</span>
                <span class="detail-value">{{ formatDateTime(selectedActivation.approved_at) }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label"
                  ><i class="fas fa-box-check"></i> Productos Entregados:</span
                >
                <span class="detail-value">
                  {{ selectedActivation.delivered ? "Sí, productos entregados" : "No, productos pendientes" }}
                </span>
              </div>

              <!-- Datos de Delivery -->
              <template v-if="selectedActivation.delivery_info">
                <div class="detail-item">
                  <span class="detail-label"><i class="fas fa-truck"></i> Método de entrega:</span>
                  <span class="detail-value">{{ selectedActivation.delivery_info.method === 'delivery' ? 'Delivery' : 'Recojo en oficina' }}</span>
                </div>

                <!-- Recojo en oficina -->
                <div class="detail-item" v-if="selectedActivation.delivery_info.method === 'pickup'">
                  <span class="detail-label"><i class="fas fa-store"></i> Oficina de recojo:</span>
                  <span class="detail-value">{{ getOfficeName(selectedActivation.office) }}</span>
                </div>

                <!-- Solo si es delivery -->
                <template v-if="selectedActivation.delivery_info.method === 'delivery'">
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-user-check"></i> Receptor:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.recipient_name || '-' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-id-card"></i> Documento:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.recipient_document || '-' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-phone"></i> Celular:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.recipient_phone || '-' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-map-marker-alt"></i> Dirección:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.delivery_address || '-' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-globe"></i> Ubicación:</span>
                    <span class="detail-value">{{ [selectedActivation.delivery_info.department, selectedActivation.delivery_info.province, selectedActivation.delivery_info.district].filter(Boolean).join(', ') || '-' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-tags"></i> Tipo de delivery:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.delivery_type || '-' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label"><i class="fas fa-money-bill"></i> Precio de delivery:</span>
                    <span class="detail-value">{{ (selectedActivation.delivery_info.delivery_price != null) ? `S/. ${Number(selectedActivation.delivery_info.delivery_price).toFixed(2)}` : '-' }}</span>
                  </div>

                  <!-- Zona (para Lima) -->
                  <div class="detail-item" v-if="selectedActivation.delivery_info.zone_info">
                    <span class="detail-label"><i class="fas fa-map"></i> Zona:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.zone_info.zone_name }} ({{ selectedActivation.delivery_info.zone_info.zone_id }}) - S/. {{ Number(selectedActivation.delivery_info.zone_info.zone_price || 0).toFixed(2) }}</span>
                  </div>

                  <!-- Agencia (para envíos nacionales) -->
                  <div class="detail-item" v-if="selectedActivation.delivery_info.agency || selectedActivation.delivery_info.agency_code">
                    <span class="detail-label"><i class="fas fa-building"></i> Agencia:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.agency_name || selectedActivation.delivery_info.agency || selectedActivation.delivery_info.agency_code || '-' }}</span>
                  </div>

                  <!-- Notas -->
                  <div class="detail-item" v-if="selectedActivation.delivery_info.delivery_notes">
                    <span class="detail-label"><i class="fas fa-sticky-note"></i> Notas:</span>
                    <span class="detail-value">{{ selectedActivation.delivery_info.delivery_notes }}</span>
                  </div>
                </template>
              </template>
            </div>
          </section>
          <footer
            class="modal-card-foot modern-modal-foot"
            style="justify-content: flex-end"
          >
            <button class="button is-primary" @click="showViewModal = false">
              <i class="fas fa-times"></i> Cerrar
            </button>
          </footer>
        </div>
      </div>
    </section>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import DashboardCard from "@/components/DashboardCard";
import ModernTable from "@/components/ModernTable";
import OrderCodeCell from "@/components/OrderCodeCell";
import api from "@/api";
import { debounce } from "lodash";
import Swal from "sweetalert2";

const INVOICE_ROOT = process.env.VUE_APP_INVOICE_ROOT;

// Función helper para parsear fechas correctamente
// Las fechas desde MongoDB vienen como objetos Date o strings ISO
// Cuando se muestran en la tabla, se formatean como DD/MM/YYYY
// Esta función maneja ambos casos correctamente
function parseDateDDMMYYYY(dateValue) {
  if (!dateValue) return null;
  
  // Si ya es un objeto Date, retornarlo
  if (dateValue instanceof Date) {
    return isNaN(dateValue.getTime()) ? null : dateValue;
  }
  
  // Si es un string ISO (formato estándar de MongoDB), parsearlo directamente
  // Puede venir como "2025-12-01T14:43:00.000Z" o "2025-12-01T14:43:00.000"
  if (typeof dateValue === 'string') {
    // Primero intentar parsear como ISO string (formato MongoDB)
    if (dateValue.includes('T') || /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
      const parsed = new Date(dateValue);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }
    
    // Si no es ISO, intentar formato DD/MM/YYYY (formato mostrado en tabla)
    const ddmmPattern = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|a\.\s*m\.|p\.\s*m\.)?)?$/i;
    const match = dateValue.match(ddmmPattern);
    
    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1; // Los meses en JS son 0-indexed
      const year = parseInt(match[3], 10);
      let hour = match[4] ? parseInt(match[4], 10) : 0;
      const minute = match[5] ? parseInt(match[5], 10) : 0;
      const second = match[6] ? parseInt(match[6], 10) : 0;
      const ampm = match[7] ? match[7].toLowerCase() : null;
      
      // Convertir AM/PM a 24 horas
      if (ampm) {
        if (ampm.includes('p') && hour !== 12) {
          hour += 12;
        } else if (ampm.includes('a') && hour === 12) {
          hour = 0;
        }
      }
      
      // Validar que el día y mes sean válidos
      if (day >= 1 && day <= 31 && month >= 0 && month <= 11) {
        const parsed = new Date(year, month, day, hour, minute, second);
        // Verificar que la fecha parseada corresponde al día y mes esperados
        // (para detectar si se interpretó incorrectamente)
        if (parsed.getDate() === day && parsed.getMonth() === month) {
          return parsed;
        }
      }
    }
    
    // Como último recurso, intentar parsear como formato estándar
    const parsed = new Date(dateValue);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  
  return null;
}

export default {
  components: {
    Layout,
    DashboardCard,
    ModernTable,
    OrderCodeCell,
  },
  data() {
    return {
      activations: [],
      allActivations: [],
      loading: true,
      title: null,
      search: null,
      allPeriods: [], // Array de todos los períodos para búsqueda por fecha
      INVOICE_ROOT,
      currentPage: 1,
      itemsPerPage: 20,
      totalItems: 0,
      totalPages: 0,
      approvedAmount: 0,
      showImageModal: false,
      imageModalUrl: "",
      showViewModal: false,
      showEditPaymentModal: false,
      savingPayment: false,
      editPaymentForm: { pay_method: "", voucher_number: "", voucher_number2: "" },
      selectedActivation: null,
      officesList: [], // Lista de oficinas cargadas
      periodsByKey: {}, // { [key]: periodDoc }
      initialTableFilters: { status: "", pay_method: "" },

      // Table configuration
      tableColumns: [
        {
          key: "id",
          label: "#",
          sortable: true,
          type: "number",
          hidden: true, // se muestra el código de pedido en su lugar
        },
        {
          key: "order_code",
          label: "Código de pedido",
          sortable: true,
        },
        {
          key: "order_code_previous",
          label: "Código anterior",
          hidden: true,
          searchable: true,
        },
        {
          key: "date",
          label: "Fecha",
          sortable: true,
          type: "date",
        },
        {
          key: "user",
          label: "Usuario",
          sortable: true,
        },
        {
          key: "office",
          label: "Oficina",
          sortable: true,
        },
        {
          key: "products",
          label: "Productos",
          sortable: false,
        },
        {
          key: "points",
          label: "Puntos",
          sortable: true,
          type: "number",
        },
        {
          key: "price",
          label: "Total",
          sortable: true,
          type: "currency",
        },
        {
          key: "pay_method",
          label: "Medio de Pago",
          sortable: true,
        },
        {
          key: "voucher",
          label: "Voucher",
          sortable: false,
        },
        {
          key: "payment_split",
          label: "Monto Faltante",
          sortable: false,
        },
        {
          key: "comprobante",
          label: "Comprobante",
          sortable: false,
        },
      ],
      tableActions: [
        {
          key: "refresh",
          label: "Actualizar",
          icon: "fas fa-sync-alt",
          class: "is-info",
        },
        {
          key: "export",
          label: "Exportar",
          icon: "fas fa-file-excel",
          class: "is-success",
        },
      ],
      itemActions: [
        {
          key: "approve",
          label: "Aprobar",
          icon: "fas fa-check",
          class: "is-success",
          condition: (item) => {
            const isBank = (item.pay_method || "").toLowerCase().includes("bank") || 
                           (item.pay_method || "").toLowerCase().includes("banco");
            // `verified` ya no existe. Para pagos banco/voucher se aprueba desde pendiente.
            if (isBank) return item.status === "pending";
            return item.status === "pending";
          },
        },
        {
          key: "reject",
          label: "Rechazar",
          icon: "fas fa-times",
          class: "is-danger",
          condition: (item) => item.status === "pending",
        },
        {
          key: "edit",
          label: "Editar",
          icon: "fas fa-edit",
          class: "is-info",
        },
        {
          key: "invoice",
          label: "Boleta",
          icon: "fas fa-file-invoice",
          class: "is-warning",
          condition: (item) => item.status === "approved",
        },
        {
          key: "delivery",
          label: "Delivery",
          icon: "fas fa-truck",
          class: "is-link",
          condition: (item) => item.raw && item.raw.delivery_info,
        },
        {
          key: "view",
          label: "Ver Detalles",
          icon: "fas fa-eye",
          class: "is-primary",
        },
        {
          key: "validate_voucher",
          label: "Validar Voucher",
          icon: "fas fa-file-invoice-dollar",
          class: "is-success",
          condition: (item) => (item.pay_method || "").toLowerCase().includes("bank") || (item.pay_method || "").toLowerCase().includes("banco"),
        },
        {
          key: "cancel",
          label: "Anular",
          icon: "fas fa-ban",
          class: "is-danger",
          condition: (item) => item.status !== "cancelled",
        },
      ],
      tableFilters: [
        {
          key: "status",
          label: "Estado",
          type: "select",
          placeholder: "Todos",
          options: [
            { value: "", label: "Todos" },
            { value: "pending", label: "Pendiente" },
            { value: "approved", label: "Aprobada" },
            { value: "rejected", label: "Rechazada" },
            { value: "cancelled", label: "Anulada" },
          ],
        },
        {
          key: "pay_method",
          label: "Medio de Pago",
          type: "select",
          placeholder: "Todos",
          options: [
            { value: "", label: "Todos" },
            { value: "cash", label: "Efectivo" },
            { value: "bank", label: "Banco" },
          ],
        },
      ],
    };
  },
  computed: {
    accounts() {
      return this.$store.state.accounts;
    },
    account() {
      return this.$store.state.account;
    },
    totalActivations() {
      return this.allActivations.length;
    },
    approvedTotal() {
      return this.allActivations.filter(
        (a) => (a.status || "").toLowerCase() === "approved"
      ).length;
    },
    pendingTotal() {
      return this.allActivations.filter(
        (a) => (a.status || "").toLowerCase() === "pending"
      ).length;
    },
    totalAmount() {
      return this.allActivations
        .filter((a) => (a.status || "").toLowerCase() === "approved")
        .reduce((sum, a) => sum + ((a.plan && a.plan.amount) || 0), 0);
    },
    tableData() {
      const sortedActivations = this.activations
        .slice()
        .sort((a, b) => {
          const dateA = parseDateDDMMYYYY(a.date);
          const dateB = parseDateDDMMYYYY(b.date);
          if (!dateA || !dateB) return 0;
          return dateB - dateA;
        });
      const result = [];
      let prevPeriodKey = null;
      const shownSeparators = new Set(); // Para evitar mostrar separadores duplicados

      sortedActivations.forEach((activation, index) => {
        // IMPORTANTE: El periodo se basa en el periodo ABIERTO al momento de la compra,
        // NO en la fecha de la activación. Esto permite que:
        // - Un periodo puede iniciarse en cualquier fecha (ej: 2 de enero)
        // - Ese periodo puede cerrarse en cualquier fecha y hora (ej: 3 de febrero a las 2:05 PM)
        // - Todas las compras entre inicio y cierre pertenecen a ese periodo
        // 
        // SOLO usar period_key guardado en DB (activaciones nuevas).
        // Las activaciones antiguas sin period_key NO mostrarán separador para evitar confusión.
        const storedKey = activation.period_key || activation.periodKey || null;
        const storedLabel = activation.period_label || activation.periodLabel || null;
        const periodKey = storedKey; // Solo usar el guardado en DB, NO derivar de la fecha
        const periodDoc = periodKey ? this.periodsByKey[periodKey] : null;
        // Si no hay período guardado, buscar el período que estaba abierto en esa fecha
        let periodLabel = storedLabel || (periodDoc && periodDoc.label) || null;
        if (!periodLabel && activation.date) {
          const periodByDate = this.findPeriodByDate(activation.date);
          if (periodByDate && periodByDate.label) {
            periodLabel = periodByDate.label;
          } else {
            // Fallback: derivar del mes/año si no se encuentra período
            const derivedPeriod = this.derivePeriodFromDate(activation.date);
            periodLabel = derivedPeriod.label;
          }
        }

        // Parsear fecha de activación correctamente en formato DD/MM/YYYY
        const activationDate = parseDateDDMMYYYY(activation.date);
        if (!activationDate) {
          console.warn('[Separador] Fecha de activación inválida:', activation.date);
        }
        
        // Lógica mejorada: Comparar fecha/hora de activación con horas de cierre de periodos
        // Esto permite mostrar el separador basándose en la hora exacta de cierre
        // El separador aparece ANTES de la primera activación que sea posterior a la hora de cierre
        const allPeriods = Object.values(this.periodsByKey);
        const closedPeriods = allPeriods
          .filter(p => p.status === "closed" && p.closedAt)
          .sort((a, b) => {
            const dateA = parseDateDDMMYYYY(a.closedAt);
            const dateB = parseDateDDMMYYYY(b.closedAt);
            if (!dateA || !dateB) return 0;
            return dateB - dateA; // Más recientes primero
          });
        
        // Primero agregar la activación actual al resultado
        // Luego verificar si debemos insertar un separador DESPUÉS de esta activación
        
        // Agregar la activación al resultado (esto se hace más abajo en el código)
        // Por ahora solo preparamos la lógica del separador
        
        // Buscar periodos cerrados para verificar si debemos mostrar un separador DESPUÉS de esta activación
        // El separador debe aparecer DESPUÉS de la última activación que sea anterior al cierre
        if (activationDate) {
          for (const closedPeriod of closedPeriods) {
            const closedAt = parseDateDDMMYYYY(closedPeriod.closedAt);
            if (!closedAt) {
              console.warn('[Separador] Fecha de cierre inválida:', closedPeriod.closedAt);
              continue;
            }
            const separatorKey = `sep-${closedPeriod.key}`;
            
            // Si ya mostramos este separador, saltar
            if (shownSeparators.has(separatorKey)) {
              continue;
            }
            
            // Verificar si esta activación es posterior al cierre (considerando fecha y hora)
            const isAfterClose = activationDate >= closedAt;
            
            // Si esta activación es posterior al cierre, verificar la activación inmediatamente anterior
            // El separador solo debe aparecer si hay una transición de "antes" a "después" del cierre
            if (isAfterClose) {
              // Verificar la activación inmediatamente anterior (más antigua)
              const prevActivationDate = index < sortedActivations.length - 1 ? 
                parseDateDDMMYYYY(sortedActivations[index + 1].date) : null;
              
              // Solo mostrar separador si hay una activación anterior Y esa anterior es anterior al cierre
              // Si no hay anterior o la anterior también es posterior, NO mostrar separador
              const prevIsBeforeClose = prevActivationDate ? prevActivationDate < closedAt : false;
              
              // Debug para verificar
              if (index < 3) {
                console.log('[Separador Debug - Activaciones]', {
                  activationId: activation.id,
                  activationDateDDMM: activationDate ? `${activationDate.getDate()}/${activationDate.getMonth() + 1}/${activationDate.getFullYear()}` : 'null',
                  prevActivationDateDDMM: prevActivationDate ? `${prevActivationDate.getDate()}/${prevActivationDate.getMonth() + 1}/${prevActivationDate.getFullYear()}` : 'null',
                  closedAtDDMM: closedAt ? `${closedAt.getDate()}/${closedAt.getMonth() + 1}/${closedAt.getFullYear()}` : 'null',
                  prevIsBeforeClose: prevIsBeforeClose,
                  willShow: prevActivationDate && prevIsBeforeClose
                });
              }
              
              // Solo mostrar separador si hay una activación anterior Y esa anterior es anterior al cierre
              if (prevActivationDate && prevIsBeforeClose) {
                // Guardar que debemos mostrar el separador ANTES de agregar esta activación
                activation._showSeparatorBefore = {
                  key: separatorKey,
                  period: closedPeriod,
                  closedAt: closedAt
                };
                shownSeparators.add(separatorKey);
                break; // Solo un separador por activación
              }
            }
          }
        }

        // También verificar si cambió el period_key (para activaciones nuevas)
        if (prevPeriodKey && periodKey && periodKey !== prevPeriodKey) {
          const prevDoc = this.periodsByKey[prevPeriodKey];
          if (prevDoc && prevDoc.status === "closed" && prevDoc.closedAt) {
            const closedAt = parseDateDDMMYYYY(prevDoc.closedAt);
            const separatorKey = `sep-${prevPeriodKey}`;
            
            // Solo mostrar si no se mostró ya por la lógica anterior
            if (activationDate && closedAt && activationDate >= closedAt && !shownSeparators.has(separatorKey)) {
              const closedDate = closedAt.toLocaleDateString("es-PE", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
              });
              const closedTime = closedAt.toLocaleTimeString("es-PE", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              });
              result.push({
                id: separatorKey + "-" + index,
                _rowType: "separator",
                message: `Cierre de periodo ${prevDoc.label} – Cerrado el ${closedDate} a las ${closedTime}`,
              });
              shownSeparators.add(separatorKey);
            }
          }
        }
        
        // Solo actualizar prevPeriodKey si hay periodKey (activaciones nuevas)
        // Esto evita que las activaciones antiguas interfieran con el separador
        if (periodKey) {
          prevPeriodKey = periodKey;
        }

        // Validar price y points
        let price = "-";
        if (
          activation.price !== null &&
          activation.price !== undefined &&
          activation.price !== "" &&
          !isNaN(Number(activation.price))
        ) {
          price = Number(activation.price).toFixed(2);
        }

        let points = "-";
        if (
          activation.points !== null &&
          activation.points !== undefined &&
          activation.points !== "" &&
          !isNaN(Number(activation.points))
        ) {
          points = Number(activation.points).toFixed(2);
        }

        // Usuario
        const userName =
          (activation.name ? activation.name : "") +
          " " +
          (activation.lastName ? activation.lastName : "");
        const user = {
          name: userName.trim() || "N/A",
          dni: activation.dni || "-",
          phone: activation.phone || "-",
        };

        // Oficina - usar el nombre enriquecido o buscar
        const office = activation.officeName || this.getOfficeName(activation.office || activation.officeId) || "N/A";

        // Productos
        let products = "-";
        if (Array.isArray(activation.products)) {
          products = activation.products
            .filter((p) => Number(p.total) > 0)
            .map((p) => `${p.total} ${p.name}`)
            .join(", ");
          if (!products) products = "-";
        }

        // Voucher
        let voucherIsImage = false;
        let voucherUrl = activation.voucher || "";
        if (voucherUrl && typeof voucherUrl === "string") {
          voucherIsImage =
            /(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|svg))/i.test(voucherUrl);
        }
        const voucher = voucherIsImage
          ? { url: voucherUrl, isImage: true }
          : { url: voucherUrl, isImage: false };
        
        // Formatear también voucher2 si existe
        let voucher2 = null;
        if (activation.voucher2) {
          let voucher2IsImage = false;
          let voucher2Url = activation.voucher2 || "";
          if (voucher2Url && typeof voucher2Url === "string") {
            voucher2IsImage =
              /(https?:\/\/.*\.(?:png|jpg|jpeg|gif|webp|svg))/i.test(voucher2Url);
          }
          voucher2 = voucher2IsImage
            ? { url: voucher2Url, isImage: true }
            : { url: voucher2Url, isImage: false };
        }
        
        // Si esta activación tiene marcado que debe mostrar un separador antes, insertarlo primero
        if (activation._showSeparatorBefore) {
          const { period: closedPeriod, closedAt } = activation._showSeparatorBefore;
          const closedDate = closedAt.toLocaleDateString("es-PE", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          });
          const closedTime = closedAt.toLocaleTimeString("es-PE", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });
          result.push({
            id: activation._showSeparatorBefore.key + "-" + index,
            _rowType: "separator",
            message: `Cierre de periodo ${closedPeriod.label} – Cerrado el ${closedDate} a las ${closedTime}`,
          });
        }
        
        const globalIndex = (this.currentPage - 1) * this.itemsPerPage + index;
        result.push({
          id:
            this.allActivations.length > 0
              ? this.allActivations.length - globalIndex
              : index + 1,
          order_code: activation.order_code || "",
          order_code_previous: activation.order_code_previous || "",

          user,
          office,
          products,
          price,
          points,
          pay_method: activation.pay_method || "",
          voucher,
          voucher2,
          comprobante: true,
          status: activation.status || "-",
          products_delivered: activation.delivered || false,
          raw: activation,
          date: activation.date,
          period: periodLabel,
        });
      });
      return result;
    },
  },
  filters: {
    date(val) {
      return new Date(val).toLocaleDateString();
    },
  },
  beforeRouteUpdate(to, from, next) {
    this.GET(to.params.filter);
    next();
  },
  async created() {
    const account = JSON.parse(localStorage.getItem("adminAccount") || "{}");
    this.$store.commit("SET_ACCOUNT", account);

    // Primera vez: filtros en "Todos". Luego recordar lo elegido por el admin.
    try {
      const STORAGE_KEY = "activations_table_filters_v1";
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          this.initialTableFilters = {
            status: parsed.status != null ? parsed.status : "",
            pay_method: parsed.pay_method != null ? parsed.pay_method : "",
          };
        }
      } else {
        this.initialTableFilters = { status: "", pay_method: "" };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.initialTableFilters));
      }
    } catch (e) {
      this.initialTableFilters = { status: "", pay_method: "" };
    }

    await this.loadOffices();
    await this.loadPeriods();
    await this.GET("all");
    await this.fetchStatusTotals();
  },
  methods: {
    isDeliveryEnabled(row) {
      const ps = this.purchaseStatus(row);
      return ps === "in_process" || ps === "finalized";
    },
    deliveryBadgeTitle(row) {
      if (!this.isDeliveryEnabled(row)) return "La entrega se habilita al aprobar el comprobante";
      if (row && row.products_delivered) return "Entregado";
      return "Click para marcar como entregado";
    },
    async handleDeliveryBadgeClick(row) {
      // Reglas UX:
      // - Si no está habilitado (comprobante no aprobado), no hace nada.
      // - Si ya está entregado, no hace nada.
      // - Si está pendiente y habilitado, con un click pasa a entregado (check).
      if (!this.isDeliveryEnabled(row)) return;
      if (row && row.products_delivered) return;
      const activation = row && row.raw ? row.raw : row;
      if (!activation || !activation.id) return;

      // Evitar doble click mientras guarda
      if (activation.savingDelivery) return;
      activation.savingDelivery = true;

      try {
        await api.Activations.POST({ action: "check", id: activation.id });
        // Actualizar en el objeto raw
        activation.delivered = true;
        // Actualizar en la lista local
        const itemInList = this.activations.find((a) => a.id === activation.id);
        if (itemInList) itemInList.delivered = true;
        // Si está abierto en modal, reflejar
        if (this.selectedActivation && this.selectedActivation.id === activation.id) {
          this.selectedActivation.delivered = true;
        }
        this.$toast.success("Productos marcados como entregados");
      } catch (error) {
        console.error("Error marcando como entregado:", error);
        const msg =
          (error && error.response && error.response.data && (error.response.data.msg || error.response.data.error)) ||
          (error && error.message) ||
          "Error al actualizar el estado de entrega";
        this.$toast.error(msg);
      } finally {
        activation.savingDelivery = false;
      }
    },
    purchaseStatus(row) {
      const rawStatus = String((row && row.status) || "").toLowerCase();
      // `verified` ya no existe: tratar como pendiente para que se regularice el flujo.
      const status = rawStatus === "verified" ? "pending" : rawStatus;
      if (status === "cancelled") return "cancelled";
      if (status === "rejected") return "rejected";
      const delivered = !!(row && row.products_delivered);
      if (status === "approved") return delivered ? "finalized" : "in_process";
      return "pending";
    },
    paymentSplitDisplay(activation) {
      const pb = activation && activation.payment_breakdown;
      if (pb && pb.legacy_missing_amounts) {
        return { legacyMissing: true };
      }
      let paid_virtual = 0;
      let paid_balance = 0;
      let due = 0;
      let mode = "external_only";
      if (pb) {
        paid_virtual = Number(pb.paid_virtual || 0);
        paid_balance = Number(pb.paid_balance || 0);
        due = Number(pb.due || 0);
        mode = pb.mode || "external_only";
      } else if (activation && Array.isArray(activation.amounts) && activation.amounts.length >= 3) {
        paid_virtual = Number(activation.amounts[0] || 0);
        paid_balance = Number(activation.amounts[1] || 0);
        due = Number(activation.amounts[2] || 0);
        const usedBalance =
          activation.use_balance === true ||
          activation.check === true ||
          paid_virtual > 0 ||
          paid_balance > 0;
        if (usedBalance) {
          mode = due <= 0.0001 ? "balance_only" : "mixed";
        } else {
          mode = "external_only";
        }
      } else {
        // Fallback: si no hay breakdown, intenta derivar desde price vs paid (si existe)
        due = 0;
      }
      const modeLabel =
        mode === "balance_only"
          ? "Todo con saldo"
          : mode === "mixed"
          ? "Mixto (saldo + voucher)"
          : "Sin saldo (solo voucher/banco)";
      const totalInternal = paid_virtual + paid_balance;
      // Vista única cuando todo el pedido quedó cubierto con saldo interno (evita "No disp 85 / Saldo disp 0")
      const aggregateBalanceDisplay =
        mode === "balance_only" && due <= 0.0001 && totalInternal > 0;
      return {
        legacyMissing: false,
        paid_virtual,
        paid_balance,
        due,
        mode,
        modeLabel,
        aggregateBalanceDisplay,
        totalInternalPaid: totalInternal,
      };
    },
    recordTabLabel(status) {
      if (status == null || status === "" || status === "-") return "—";
      const s = String(status).toLowerCase();
      if (s === "pending") return "Pendiente";
      if (s === "in_process") return "En proceso";
      if (s === "finalized") return "Finalizado";
      if (s === "rejected") return "Rechazado";
      if (s === "cancelled") return "Anulado";
      return String(status);
    },
    recordTabClass(status) {
      const base = ["record-tab"];
      if (status == null || status === "" || status === "-")
        return base.concat(["record-tab--default"]);
      const s = String(status).toLowerCase();
      if (s === "pending") return base.concat(["record-tab--pending"]);
      if (s === "in_process") return base.concat(["record-tab--process"]);
      if (s === "finalized") return base.concat(["record-tab--finalized"]);
      if (s === "rejected") return base.concat(["record-tab--rejected"]);
      if (s === "cancelled") return base.concat(["record-tab--cancelled"]);
      return base.concat(["record-tab--default"]);
    },
    tableRowClass(item) {
      if (!item || item._rowType === "separator") return null;
      if (String(item.status || "").toLowerCase() === "cancelled")
        return "table-row--cancelled";
      return null;
    },
    async loadPeriods() {
      try {
        const { data } = await api.Periods.GET();
        const periods = (data && data.periods) || [];
        const map = {};
        periods.forEach((p) => {
          if (p && p.key) map[p.key] = p;
        });
        this.periodsByKey = map;
        this.allPeriods = periods; // Guardar todos los períodos para búsqueda
      } catch (e) {
        console.warn("No se pudieron cargar periodos:", e);
        this.periodsByKey = {};
        this.allPeriods = [];
      }
    },
    /**
     * Busca el período que estaba abierto en una fecha específica
     * Un período está abierto si: fecha >= createdAt Y (closedAt es null O fecha < closedAt)
     */
    findPeriodByDate(date) {
      if (!date || !this.allPeriods || this.allPeriods.length === 0) {
        return null;
      }
      
      const transactionDate = new Date(date);
      if (isNaN(transactionDate.getTime())) {
        return null;
      }
      
      // Buscar períodos que contengan esta fecha
      const matchingPeriods = this.allPeriods.filter((period) => {
        if (!period.createdAt) return false;
        
        const createdAt = new Date(period.createdAt);
        if (isNaN(createdAt.getTime())) return false;
        
        // La fecha debe ser >= createdAt
        if (transactionDate < createdAt) return false;
        
        // Si el período está cerrado, la fecha debe ser < closedAt
        if (period.status === "closed" && period.closedAt) {
          const closedAt = new Date(period.closedAt);
          if (!isNaN(closedAt.getTime()) && transactionDate >= closedAt) {
            return false;
          }
        }
        
        return true;
      });
      
      // Si hay múltiples períodos que coinciden, usar el más reciente (por createdAt)
      if (matchingPeriods.length > 0) {
        matchingPeriods.sort((a, b) => {
          const dateA = new Date(a.createdAt);
          const dateB = new Date(b.createdAt);
          return dateB - dateA; // Más reciente primero
        });
        return matchingPeriods[0];
      }
      
      return null;
    },
    derivePeriodFromDate(date) {
      const d = new Date(date);
      if (isNaN(d)) return { key: null, label: "Periodo no definido" };
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const mm = String(month).padStart(2, "0");
      const key = `${year}-${mm}`;
      const months = [
        "Enero",
        "Febrero",
        "Marzo",
        "Abril",
        "Mayo",
        "Junio",
        "Julio",
        "Agosto",
        "Septiembre",
        "Octubre",
        "Noviembre",
        "Diciembre",
      ];
      const label = `${months[month - 1] || `Mes ${month}`} ${year}`;
      return { key, label };
    },
    async loadOffices() {
      try {
        const { data } = await api.offices.GET();
        this.officesList = data.offices || [];
        // Actualizar el store con las oficinas
        this.$store.commit("SET_ACCOUNTS", this.officesList);
      } catch (error) {
        console.error("Error loading offices:", error);
        this.officesList = [];
      }
    },

    async GET(filter = "all") {
      this.loading = true;

      try {
        const { data: allData } = await api.Activations.GET({
          filter: filter || "all",
          page: 1,
          limit: 10000,
        });
        this.allActivations = allData.activations || [];
        this.activations = this.allActivations;
        this.totalItems = this.allActivations.length;
        this.totalPages = Math.max(1, Math.ceil(this.totalItems / (Number(this.itemsPerPage) || 20)));

        console.log("Processed activations:", {
          count: this.activations.length,
          totalItems: this.totalItems,
          totalPages: this.totalPages,
        });

        // Enriquecer con información de oficinas
        this.activations.forEach((activation) => {
          // Guardar el ID original antes de enriquecer
          const originalOfficeId = activation.office;
          
          if (!originalOfficeId || originalOfficeId === null) {
            activation.officeName = "N/A";
            activation.officeId = null;
            return;
          }
          
          // Buscar en officesList primero, luego en accounts
          let office = this.officesList.find((x) => String(x.id) === String(originalOfficeId));
          if (!office) {
            office = this.accounts.find((x) => String(x.id) === String(originalOfficeId));
          }
          
          // Guardar el nombre de la oficina, pero mantener el ID original para búsquedas
          activation.officeName = (office && office.name) || "N/A";
          activation.officeId = originalOfficeId; // Mantener el ID original
        });

        if (filter == "all") this.title = "Todas las Activaciones";
        if (filter == "pending") this.title = "Activaciones Pendientes";
      } catch (error) {
        console.error("Error loading activations:", error);
        this.$toast.error("Error al cargar las activaciones");
      } finally {
        this.loading = false;
      }
    },

    formatProducts(activation) {
      if (activation.products) {
        return activation.products
          .filter((p) => p.total > 0)
          .map((p) => `${p.total} ${p.name}`)
          .join(", ");
      }
      return "N/A";
    },

    isEfectivo(activation) {
      // Verificar si el método de pago es efectivo
      if (activation.pay_method === "cash") {
        return true;
      }
      
      if (activation.pay_method === "bank" && activation.bank_info) {
        const methodName = (activation.bank_info.name || '').toLowerCase();
        const methodType = (activation.bank_info.type || '').toLowerCase();
        return methodType.includes('efectivo') || methodName.includes('efectivo');
      }
      
      if (activation.bank) {
        return activation.bank.toLowerCase().includes('efectivo');
      }
      
      return false;
    },

    formatPayMethod(activation) {
      if (activation.pay_method === "credit-card") {
        return "Tarjeta - Izipay";
      }
      
      // Efectivo (legacy)
      if (activation.pay_method === "cash") {
        return "Efectivo";
      }
      
      // Pago con comprobante (transferencia, yape, plin, efectivo, etc.)
      if (activation.pay_method === "bank") {
        // Si existe bank_info, mostrar el nombre y tipo del método de pago
        if (activation.bank_info) {
          const methodName = activation.bank_info.name || activation.bank || '';
          const methodType = activation.bank_info.type || '';
          
          // Si el tipo o nombre contiene "Efectivo", mostrar solo "Efectivo"
          if (methodType.toLowerCase().includes('efectivo') || methodName.toLowerCase().includes('efectivo')) {
            return "Efectivo";
          }
          
          // Para otros métodos, mostrar nombre - tipo
          return `${methodName} - ${methodType || 'Transferencia'}`;
        }
        // Si solo existe bank (ID o nombre), verificar si es efectivo
        if (activation.bank && activation.bank.toLowerCase().includes('efectivo')) {
          return "Efectivo";
        }
        return `Transferencia - ${activation.bank || 'No especificado'}`;
      }
      
      // Otros métodos o sin especificar
      return activation.pay_method || "No especificado";
    },

    formatBalance(activation) {
      if (activation.amounts) {
        return {
          notAvailable: activation.amounts[0],
          available: Number(activation.amounts[1]).toFixed(2),
          toCollect: Number(activation.amounts[2]).toFixed(2),
        };
      }
      return null;
    },

    formatBalanceObj(balance) {
      if (!balance) return "-";
      return `Disponible: S/. ${Number(balance.available).toFixed(
        2
      )}, No disponible: S/. ${Number(balance.notAvailable).toFixed(
        2
      )}, Por cobrar: S/. ${Number(balance.toCollect).toFixed(2)}`;
    },

    async handleTableAction(action) {
      if (action === "refresh") {
        await this.GET(this.$route.params.filter);
      } else if (action === "export") {
        this.download();
      }
    },

    async handleItemAction({ action, item }) {
      const activation = (item && item.raw) || item;
      if (action === "approve") {
        await this.approve(activation);
      } else if (action === "reject") {
        await this.reject(activation);
      } else if (action === "edit" || action === "edit_payment") {
        this.openEditPayment(activation);
      } else if (action === "invoice") {
        window.open(`${this.INVOICE_ROOT}?id=${activation.id}`, "_blank");
      } else if (action === "delivery") {
        this.selectedActivation = activation;
        this.showViewModal = true;
      } else if (action === "view") {
        this.selectedActivation = activation;
        this.showViewModal = true;
      } else if (action === "cancel") {
        await this.cancelActivation(activation);
      } else if (action === "validate_voucher") {
        const vn = activation.voucher_number || "";
        this.$router.push({
          path: "/validacion-vouchers",
          query: { search: vn },
        });
      }
    },

    handleSearch: debounce(function (search) {
      this.search = search;
      this.currentPage = 1;
    }, 300),

    handleFilter(filters) {
      console.log("Filters applied:", filters);
      this.currentPage = 1;

      // Persistir elección del admin
      try {
        const STORAGE_KEY = "activations_table_filters_v1";
        const next = {
          status: filters && filters.status != null ? filters.status : "",
          pay_method: filters && filters.pay_method != null ? filters.pay_method : "",
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {}
    },

    async handlePageChange(page) {
      console.log("Page changed to:", page);
      this.currentPage = page;
    },

    async handlePageSizeChange(pageSize) {
      console.log("Page size changed to:", pageSize);
      this.itemsPerPage = pageSize;
      this.currentPage = 1;
      this.totalPages = Math.max(1, Math.ceil(this.totalItems / (Number(this.itemsPerPage) || 20)));
    },

    async approve(activation) {
      const result = await Swal.fire({
        title: "¿Desea aprobar esta activación?",
        text: "Se procesará el alta y se pagarán las comisiones correspondientes.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "Sí, aprobar",
        cancelButtonText: "Cancelar"
      });

      if (!result.isConfirmed) return;

      activation.sending = true;

      Swal.fire({
        title: "Procesando solicitud...",
        text: "Por favor espere, no cierre la ventana.",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      try {
        const { data } = await api.Activations.POST({
          action: "approve",
          id: activation.id,
        });

        if (data && data.error) {
          const errMsg = data.msg || data.error;
          if (errMsg === "already approved") {
            activation.status = "approved";
            Swal.fire("Información", "La activación ya había sido aprobada.", "info");
          } else {
            Swal.fire("Aviso", errMsg, "warning");
          }
        } else {
          activation.status = "approved";
          Swal.fire("¡Aprobada!", "La activación se procesó exitosamente.", "success");
        }
      } catch (error) {
        console.error("Error approving activation:", error);
        Swal.fire("Error", "Ocurrió un problema de red al aprobar.", "error");
      } finally {
        activation.sending = false;
      }
    },

    async reject(activation) {
      const result = await Swal.fire({
        title: "¿Desea rechazar esta activación?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
        cancelButtonColor: "#3085d6",
        confirmButtonText: "Sí, rechazar",
        cancelButtonText: "Cancelar"
      });

      if (!result.isConfirmed) return;

      activation.sending = true;

      Swal.fire({
        title: "Procesando...",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });

      try {
        const { data } = await api.Activations.POST({
          action: "reject",
          id: activation.id,
        });

        if (data && data.error) {
          Swal.fire("Aviso", data.msg || data.error, "warning");
        } else {
          activation.status = "rejected";
          Swal.fire("Rechazada", "La activación ha sido rechazada.", "success");
        }
      } catch (error) {
        console.error("Error rejecting activation:", error);
        Swal.fire("Error", "Ocurrió un problema al rechazar.", "error");
      } finally {
        activation.sending = false;
      }
    },

    openEditPayment(activation) {
      if (!activation) return;
      this.selectedActivation = activation;
      this.editPaymentForm = {
        pay_method: activation.pay_method || "",
        voucher_number: activation.voucher_number || "",
        voucher_number2: activation.voucher_number2 || "",
      };
      this.showEditPaymentModal = true;
    },

    editVoucher(activation) {
      this.openEditPayment(activation);
    },

    async saveVoucher(activation) {
      try {
        const { data } = await api.Activations.POST({
          action: "update_voucher",
          id: activation.id,
          voucher: activation.newVoucher,
        });

        activation.voucher = activation.newVoucher;
        activation.editing = false;
      } catch (error) {
        console.error("Error updating voucher:", error);
      }
    },

    checkIsBank(activation) {
      if (!activation) return false;
      const method = (activation.pay_method || "").toLowerCase();
      const bank = (activation.bank || "").toLowerCase();
      const hasVoucher = !!(activation.voucher || activation.voucher2);
      if (
        method.includes("bank") ||
        method.includes("banco") ||
        bank.includes("transferencia") ||
        bank.includes("efectivo") ||
        hasVoucher
      ) {
        return true;
      }
      // Cualquier abono interno (virtual / disponible) o modo saldo: misma UI que banco/transferencia/efectivo
      const split = this.paymentSplitDisplay(activation);
      if (!split.legacyMissing) {
        if (
          Number(split.paid_virtual || 0) > 0 ||
          Number(split.paid_balance || 0) > 0
        ) {
          return true;
        }
        if (split.mode === "balance_only" || split.mode === "mixed") {
          return true;
        }
      }
      if (activation.use_balance === true || activation.check === true) {
        return true;
      }
      return false;
    },

    async download() {
      try {
        // Mostrar loading
        Swal.fire({
          title: "Generando reporte...",
          text: "Por favor espera",
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          },
        });

        // Obtener todas las activaciones y productos
        const [activationsResponse, productsResponse] = await Promise.all([
          api.Activations.GET({
            filter: this.$route.params.filter || "all",
            account: this.account.id,
            page: 1,
            limit: 10000, // Obtener todas
            search: this.search,
          }),
          api.products.GET({ all: true }),
        ]);

        const activations = activationsResponse.data.activations || [];
        const allProducts = productsResponse.data.products || [];

        // Crear mapa de productos por ID para búsqueda rápida
        const productsMap = {};
        allProducts.forEach((p) => {
          productsMap[p.id] = p;
        });

        // Enriquecer con información de oficinas
        activations.forEach((activation) => {
          const originalOfficeId = activation.office;
          let office = this.officesList.find((x) => String(x.id) === String(originalOfficeId));
          if (!office) {
            office = this.accounts.find((x) => String(x.id) === String(originalOfficeId));
          }
          activation.office = (office && office.name) || originalOfficeId || "N/A";
        });

        // Preparar datos para Excel - expandir productos en filas individuales
        const excelData = [];
        
        activations.forEach((activation) => {
          // Formatear fecha
          let fecha = "-";
          if (activation.date) {
            const d = new Date(activation.date);
            if (!isNaN(d)) {
              fecha = d.toLocaleDateString("es-PE", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
              });
            }
          }

          // Formatear usuario
          const userName =
            (activation.name || "") + " " + (activation.lastName || "");
          const usuario = userName.trim() || "N/A";
          const dni = activation.dni || "-";
          const telefono = activation.phone || "-";

          // Formatear medio de pago
          const medioPago = this.formatPayMethod(activation) || "-";

          // Formatear voucher
          let voucher = "-";
          if (activation.voucher) {
            if (typeof activation.voucher === "string") {
              voucher = activation.voucher;
            } else if (activation.voucher.url) {
              voucher = activation.voucher.url;
            }
          }

          // Formatear número de operación
          const numeroOperacion = activation.voucher_number || "-";

          // Formatear saldo
          const balance = this.formatBalance(activation);
          const saldo = balance
            ? `Disponible: S/. ${Number(balance.available).toFixed(
                2
              )}, No disponible: S/. ${Number(balance.notAvailable).toFixed(
                2
              )}, Por cobrar: S/. ${Number(balance.toCollect).toFixed(2)}`
            : "-";

          // Formatear estado
          let estado = activation.status || "-";
          if (estado === "approved") estado = "Aprobada";
          if (estado === "pending") estado = "Pendiente";
          if (estado === "rejected") estado = "Rechazada";
          if (estado === "cancelled") estado = "Anulada";

          // Formatear productos entregados
          const productosEntregados = activation.delivered ? "Sí" : "No";

          // Formatear precio total y puntos (para mostrar en cada fila)
          let precioTotal = "-";
          if (
            activation.price !== null &&
            activation.price !== undefined &&
            activation.price !== "" &&
            !isNaN(Number(activation.price))
          ) {
            precioTotal = `S/. ${Number(activation.price).toFixed(2)}`;
          }

          let puntosTotal = "-";
          if (
            activation.points !== null &&
            activation.points !== undefined &&
            activation.points !== "" &&
            !isNaN(Number(activation.points))
          ) {
            puntosTotal = Number(activation.points).toFixed(2);
          }

          // Base de datos común para todas las filas de esta activación
          const baseRow = {
            "Código de pedido": activation.order_code || "-",
            "#": activation.id || "-",
            Fecha: fecha,
            Usuario: usuario,
            DNI: dni,
            Teléfono: telefono,
            Oficina: activation.office || "N/A",
            "Precio Total Activación": precioTotal,
            "Puntos Total Activación": puntosTotal,
            "Medio de Pago": medioPago,
            Voucher: voucher,
            "Nº de Operación": numeroOperacion,
            Saldo: saldo,
            Estado: estado,
            "Productos Entregados": productosEntregados,
          };

          // Expandir productos: una fila por cada tipo de producto con su cantidad
          if (Array.isArray(activation.products) && activation.products.length > 0) {
            activation.products
              .filter((p) => p.total > 0)
              .forEach((product) => {
                // Buscar información completa del producto
                const productInfo = productsMap[product.id] || {};
                const categoria = productInfo.type || product.type || "-";
                const nombreProducto = product.name || productInfo.name || "-";
                const precioProducto = product.price || productInfo.price || 0;
                const puntosProducto = product.points || productInfo.points || 0;
                const cantidad = product.total || 0;
                const precioTotalProducto = precioProducto * cantidad;
                const puntosTotalProducto = puntosProducto * cantidad;

                // Crear una fila por cada tipo de producto con su cantidad
                excelData.push({
                  ...baseRow,
                  Producto: nombreProducto,
                  Cantidad: cantidad,
                  Categoría: categoria,
                  "Precio Unitario": precioProducto > 0 ? `S/. ${Number(precioProducto).toFixed(2)}` : "-",
                  "Puntos Unitarios": puntosProducto > 0 ? Number(puntosProducto).toFixed(2) : "-",
                  "Precio Total Producto": precioTotalProducto > 0 ? `S/. ${Number(precioTotalProducto).toFixed(2)}` : "-",
                  "Puntos Total Producto": puntosTotalProducto > 0 ? Number(puntosTotalProducto).toFixed(2) : "-",
                });
              });
          } else {
            // Si no hay productos, crear una fila sin producto
            excelData.push({
              ...baseRow,
              Producto: "-",
              Cantidad: "-",
              Categoría: "-",
              "Precio Unitario": "-",
              "Puntos Unitarios": "-",
              "Precio Total Producto": "-",
              "Puntos Total Producto": "-",
            });
          }
        });

        // Crear hoja de Excel
        const worksheet = XLSX.utils.json_to_sheet(excelData);

        // Ajustar ancho de columnas
        const columnWidths = [
          { wch: 16 }, // Código de pedido
          { wch: 8 }, // #
          { wch: 12 }, // Fecha
          { wch: 25 }, // Usuario
          { wch: 12 }, // DNI
          { wch: 15 }, // Teléfono
          { wch: 20 }, // Oficina
          { wch: 30 }, // Producto
          { wch: 10 }, // Cantidad
          { wch: 20 }, // Categoría
          { wch: 15 }, // Precio Unitario
          { wch: 15 }, // Puntos Unitarios
          { wch: 18 }, // Precio Total Producto
          { wch: 18 }, // Puntos Total Producto
          { wch: 15 }, // Precio Total Activación
          { wch: 12 }, // Puntos Total Activación
          { wch: 20 }, // Medio de Pago
          { wch: 30 }, // Voucher
          { wch: 18 }, // Nº de Operación
          { wch: 50 }, // Saldo
          { wch: 15 }, // Estado
          { wch: 20 }, // Productos Entregados
        ];
        worksheet["!cols"] = columnWidths;

        // Crear libro de Excel
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Activaciones");

        // Generar nombre de archivo con fecha
        const fechaActual = new Date()
          .toISOString()
          .split("T")[0]
          .replace(/-/g, "");
        const nombreArchivo = `activaciones_${fechaActual}.xlsx`;

        // Descargar archivo
        XLSX.writeFile(workbook, nombreArchivo);

        Swal.close();
        Swal.fire({
          icon: "success",
          title: "¡Éxito!",
          text: `Se exportaron ${excelData.length} activaciones`,
          timer: 2000,
          showConfirmButton: false,
        });
      } catch (error) {
        console.error("Error exporting to Excel:", error);
        Swal.close();
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "No se pudo exportar el reporte. Inténtalo de nuevo.",
          timer: 2000,
          showConfirmButton: false,
        });
      }
    },

    openImageModal(url) {
      this.imageModalUrl = url;
      this.showImageModal = true;
    },
    closeImageModal() {
      this.showImageModal = false;
      this.imageModalUrl = "";
    },

    async fetchStatusTotals() {
      try {
        const { data: approved } = await api.Activations.GET({
          filter: "approved",
          page: 1,
          limit: 99999, // Asegura traer todos si la API lo permite
          account: this.account.id,
        });
        console.log("Aprobadas:", approved);
      } catch (e) {
        console.warn("No se pudo obtener aprobadas", e);
      }
      try {
        const { data: pending } = await api.Activations.GET({
          filter: "pending",
          page: 1,
          limit: 99999,
          account: this.account.id,
        });
        console.log("Pendientes:", pending);
      } catch (e) {
        console.warn("No se pudo obtener pendientes", e);
      }
    },

    getOfficeName(officeId) {
      if (!officeId) return "N/A";
      
      // Buscar en officesList primero
      let officeObj = this.officesList.find(
        (x) => String(x.id) === String(officeId)
      );
      
      // Si no se encuentra, buscar en accounts
      if (!officeObj) {
        officeObj = this.accounts.find(
          (x) => String(x.id) === String(officeId)
        );
      }
      
      if (officeObj && officeObj.name) {
        return officeObj.name;
      } else if (typeof officeId === "string" && officeId && officeId !== "N/A") {
        return officeId.charAt(0).toUpperCase() + officeId.slice(1);
      }
      return "N/A";
    },
    formatUser(activation) {
      const name = [activation.name, activation.lastName]
        .filter(Boolean)
        .join(" ");
      const dni = activation.dni ? `DNI: ${activation.dni}` : "";
      const phone = activation.phone ? `Celular: ${activation.phone}` : "";
      let extra = [dni, phone].filter(Boolean).join(", ");
      return extra ? `${name} (${extra})` : name;
    },
    formatDateTime(date) {
      if (!date) return "-";
      const d = new Date(date);
      if (isNaN(d)) return date;
      return (
        d.toLocaleDateString() +
        " " +
        d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    },
    async submitEditPayment() {
      if (!this.selectedActivation || !this.selectedActivation.id) {
        if (this.$toast) this.$toast.error("No se encontró la activación a editar");
        return;
      }
      try {
        this.savingPayment = true;
        const res = await api.Activations.POST({
          action: "edit_payment",
          id: this.selectedActivation.id,
          item: {
            id: this.selectedActivation.id,
            pay_method: this.editPaymentForm.pay_method,
            voucher_number: this.editPaymentForm.voucher_number,
            voucher_number2: this.editPaymentForm.voucher_number2,
          },
        });

        if (res.data && (res.data.success || res.data.error === false)) {
          if (this.$toast) this.$toast.success("Pago actualizado correctamente");
          this.showEditPaymentModal = false;
          await this.GET(this.$route.params.filter);
        } else {
          const msg = (res.data && (res.data.msg || res.data.message)) || "Error al actualizar pago";
          if (this.$toast) this.$toast.error(msg);
        }
      } catch (err) {
        console.error(err);
        const msg =
          (err.response && err.response.data && (err.response.data.msg || err.response.data.message)) ||
          err.message ||
          "Error al actualizar pago";
        if (this.$toast) this.$toast.error(msg);
      } finally {
        this.savingPayment = false;
      }
    },
    async cancelActivation(activation) {
      const confirmed = await Swal.fire({
        title: "¿Anular activación?",
        html: `¿Seguro que deseas anular la activación de <strong>${activation.name} ${activation.lastName}</strong>?<br><br>
        ${activation.status === 'approved' ? '<span style="color: #e74c3c;">⚠️ Esta activación fue aprobada. Se revertirán los puntos del usuario.</span>' : ''}`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, anular",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#e74c3c",
      });
      if (!confirmed.isConfirmed) return;
      try {
        await api.Activations.POST({
          action: "cancel",
          id: activation.id,
        });
        
        // Actualizar el estado local en lugar de eliminar
        activation.status = "cancelled";
        
        Swal.fire({
          icon: "success",
          title: "Activación anulada",
          text: "La activación ha sido anulada correctamente. Los puntos han sido revertidos.",
          timer: 2000,
          showConfirmButton: false,
        });
        await this.GET(this.$route.params.filter);
        await this.fetchStatusTotals();
      } catch (error) {
        console.error("Error anulando activación:", error);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "No se pudo anular la activación. Inténtalo de nuevo.",
          timer: 2000,
          showConfirmButton: false,
        });
      }
    },

    // toggleDelivery eliminado: ahora se marca desde el badge de tabla con un click.
  },
};
</script>

<style scoped>
.activations-section {
  min-height: 100vh;
  background: #f8f9fa;
}

.page-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem 0;
  margin-bottom: 2rem;
}

.section-tabs {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 14px;
  padding-bottom: 6px;
}

.section-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 14px;
  border-radius: 14px;
  font-weight: 700;
  font-size: 0.95rem;
  color: rgba(255, 255, 255, 0.92);
  text-decoration: none;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  transition: all 0.2s ease;
}

.section-tab:hover {
  background: rgba(255, 255, 255, 0.16);
  transform: translateY(-1px);
}

.section-tab.is-active {
  background: rgba(255, 255, 255, 0.95);
  color: #3b2b5a;
  border-color: rgba(255, 255, 255, 0.95);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.14);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  margin: 0;
}

.page-subtitle {
  margin: 0.5rem 0 0 0;
  opacity: 0.9;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-content {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    text-align: center;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}

.voucher-thumb {
  transition: transform 0.2s;
}
.voucher-thumb:hover {
  transform: scale(1.1);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}
.image-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.image-modal-content {
  position: relative;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  max-width: 90vw;
  max-height: 90vh;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.image-modal-img {
  max-width: 80vw;
  max-height: 70vh;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
}
.image-modal-close {
  position: absolute;
  top: 12px;
  right: 16px;
  background: transparent;
  border: none;
  font-size: 2rem;
  color: #333;
  cursor: pointer;
  z-index: 2;
}
.modern-modal-card {
  max-width: 520px;
  border-radius: 18px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  overflow: hidden;
  background: #fff;
  animation: modalPop 0.25s cubic-bezier(0.4, 2, 0.6, 1) 1;
}
@keyframes modalPop {
  0% {
    transform: scale(0.8);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}
.modern-modal-head {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: none;
}
.modal-icon {
  font-size: 2rem;
  margin-right: 8px;
}
.modern-modal-body {
  padding: 2rem 1.5rem 1.5rem 1.5rem;
  background: #f8f9fa;
}
.details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px 24px;
}
.detail-item {
  background: #fff;
  border-radius: 8px;
  padding: 10px 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
}
.detail-label {
  font-size: 0.95rem;
  color: #667eea;
  font-weight: 600;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.detail-value {
  font-size: 1.08rem;
  color: #222;
  font-weight: 500;
  word-break: break-all;
}
.modern-modal-foot {
  background: #f8f9fa;
  border-top: none;
}

/* Estado financiero + entrega en una columna; tabcito de situación centrado entre ambos */
.payment-step-stack {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  width: 100%;
  min-width: 220px;
}
.payment-step-top-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  width: 100%;
}
.payment-step-top-row__fin {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  justify-content: flex-start;
}
.payment-step-top-row__fin .payment-step-container {
  align-items: flex-start;
  width: auto;
}
.payment-step-top-row__fin .payment-tag {
  width: auto;
  max-width: 100%;
  align-self: flex-start;
}
.payment-step-top-row__del {
  flex: 0 0 auto;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 0;
}
.payment-step-record-row {
  display: flex;
  justify-content: center;
  width: 100%;
}
.record-tab--full {
  width: 100%;
  box-sizing: border-box;
}
.comprobante-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 10px;
}
.comprobante-header__right {
  text-align: right;
}
.record-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
  line-height: 1.2;
}
.record-tab--pending {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
}
.record-tab--process {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
}
.record-tab--finalized {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #6ee7b7;
}
.record-tab--rejected {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.record-tab--cancelled {
  background: #f3f4f6;
  color: #4b5563;
  border: 1px solid #e5e7eb;
  text-decoration: line-through;
  opacity: 0.92;
}
.record-tab--default {
  background: #f9fafb;
  color: #374151;
  border: 1px solid #e5e7eb;
}

/* Delivery Badge */
.delivery-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 11px 12px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 500;
  border: 1px solid transparent;
  box-sizing: border-box;
}

/* Igualar tamaño de estados principales (Pendiente/Confirmado/Entregado) */
.status-main-badge {
  min-width: 150px;
  justify-content: center;
  box-sizing: border-box;
}

.delivery-delivered {
  background: linear-gradient(135deg, #00c9a7 0%, #00b894 100%);
  color: white;
}

.delivery-pending {
  background: linear-gradient(135deg, #ffd32a 0%, #f39c12 100%);
  color: #333;
}

.delivery-disabled {
  background: #f3f4f6;
  color: #6b7280;
  border: 1px solid #e5e7eb;
  opacity: 0.75;
  cursor: not-allowed;
}

.delivery-rejected {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.delivery-cancelled {
  background: #f3f4f6;
  color: #4b5563;
  border: 1px solid #e5e7eb;
}

/* Delivery Checkbox */
.delivery-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.delivery-checkbox input[type="checkbox"] {
  width: 18px;
  height: 18px;
  cursor: pointer;
  accent-color: #667eea;
}

.delivery-checkbox input[type="checkbox"]:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.delivery-checkbox span {
  font-size: 0.95rem;
  color: #222;
}

.payment-step-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.payment-tag {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 700;
  width: 100%;
  text-align: center;
}

.payment-tag.is-pending {
  background: #fffbeb;
  color: #92400e;
  border: 1px solid #fde68a;
}

.payment-tag.is-approved {
  background: #f0fdf4;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.button.is-mini {
  padding: 2px 8px;
  font-size: 0.7rem;
  height: auto;
}

.mt-1 {
  margin-top: 4px;
}
</style>
