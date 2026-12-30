<template>
  <div class="op-overlay" @click.self="$emit('close')">
    <div class="op-panel" role="dialog" aria-modal="true" aria-labelledby="op-title">
      <header class="op-head">
        <div>
          <h2 id="op-title">{{ order ? order.order_code || "Sin código" : "Pedido" }}</h2>
          <p>{{ isFinance ? "Finanzas · Validación de pago" : isDispatch ? "Despachos · Gestión de entrega" : `Detalle de ${kindLabel} · Vista de consulta` }}<template v-if="order && order.order_code_previous"> · Código anterior: {{ order.order_code_previous }}</template></p>
        </div>
        <div class="op-head-actions">
          <button v-if="order && order.order_code" class="op-btn" type="button" @click="$emit('copy', order.order_code)">Copiar</button>
          <button ref="close" class="op-btn" type="button" @click="$emit('close')">Cerrar</button>
        </div>
      </header>

      <p v-if="loading && !order" class="op-empty">Cargando pedido…</p>
      <p v-else-if="loadError" class="op-alert is-red">{{ loadError }}</p>

      <template v-if="order">
        <div class="op-summary">
          <div class="op-card is-purple"><span>Total pedido</span><strong>{{ money(order.total) }}</strong></div>
          <div class="op-card is-green"><span>Pago</span><OrderTag :tone="statusTone(order.status)">{{ statusLabel(order.status) }}</OrderTag></div>
          <div class="op-card is-blue"><span>Entrega</span><OrderTag :tone="deliveryTone(order)">{{ deliveryLabel(order) }}</OrderTag></div>
        </div>

        <nav v-if="isCommercial" class="op-tabs" aria-label="Secciones del pedido">
          <button v-for="t in tabs" :key="t.key" type="button" :class="{ active: tab === t.key }" @click="tab = t.key">{{ t.label }}</button>
        </nav>

        <!-- DESPACHOS -->
        <DispatchSection v-if="isDispatch" :order="order" :kind-label="kindLabel" :address="address" :offices="offices" :saving="saving" @run="run" />

        <!-- FINANZAS: evidencia y datos declarados -->
        <div v-if="isFinance" class="op-split">
          <section class="op-evidence">
            <h3>Comprobante / evidencia</h3>
            <div v-if="!hasExternal" class="op-covered">
              <h4>Sin comprobante externo</h4>
              <p>{{ isPending ? coveredPending : coveredText }}</p>
              <OrderTag tone="green">Sin ingreso externo</OrderTag>
            </div>
            <p v-else-if="extraVoucher" class="op-chip">{{ extraVoucher.channel }} · {{ money(extraVoucher.amount) }} · Pago complementario</p>
            <p v-else-if="order.vouchers.length === 1" class="op-chip">{{ order.channel }} · {{ mainAmount }}</p>
            <div v-if="slides.length > 1" class="op-carousel">
              <button type="button" aria-label="Comprobante anterior" @click="moveSlide(-1)">‹</button>
              <span aria-live="polite">Comprobante {{ slide + 1 }} de {{ slides.length }}</span>
              <button type="button" aria-label="Comprobante siguiente" @click="moveSlide(1)">›</button>
            </div>
            <template v-if="voucherUrl">
              <img v-if="!imageFailed" :src="voucherUrl" alt="Comprobante de pago" @error="imageFailed = true" @click="zoom = true" />
              <p v-else class="op-empty">El comprobante no se puede mostrar como imagen.</p>
              <button v-if="!imageFailed" class="op-btn" type="button" @click="zoom = true">Ampliar comprobante</button>
              <a v-if="imageFailed" class="op-link" :href="voucherUrl" target="_blank" rel="noopener noreferrer">Abrir en otra pestaña</a>
            </template>
            <p v-else-if="hasExternal" class="op-empty">Este pedido no tiene un comprobante adjunto.</p>
            <small v-if="hasExternal">El comprobante no prueba por sí solo el ingreso. Verifica el movimiento, el destino y el importe.</small>
          </section>

          <div>
            <section class="op-section is-indigo">
              <h3>Resumen del pago</h3>
              <dl class="op-grid">
                <div><dt>Socio / cliente</dt><dd>{{ order.customer.name }}</dd></div>
                <div><dt>DNI</dt><dd>{{ order.customer.dni || "—" }}</dd></div>
                <div><dt>Celular</dt><dd>{{ phone(order.customer.phone) || "—" }}</dd></div>
                <div><dt>Tipo de pedido</dt><dd>{{ kindLabel }}</dd></div>
                <div><dt>Total del pedido</dt><dd>{{ money(order.total) }}</dd></div>
                <div><dt>Saldo aplicado</dt><dd>{{ amount(order.payment.balance) }}</dd></div>
                <div><dt>Bono Ahorro aplicado</dt><dd>{{ amount(order.payment.bonus) }}</dd></div>
                <div><dt>Medio de pago</dt><dd><OrderTag :tone="paymentTone(order)">{{ paymentTitle(order) }}</OrderTag></dd></div>
                <div><dt>Estado</dt><dd><OrderTag :tone="statusTone(order.status)">{{ statusLabel(order.status) }}</OrderTag></dd></div>
                <div v-if="order.kind === 'affiliation' && order.sponsor"><dt>Patrocinador</dt><dd>{{ order.sponsor.name }}<small v-if="order.sponsor.dni">DNI: {{ order.sponsor.dni }}</small><OrderTag :tone="sponsorTone(order.sponsor.status)">{{ order.sponsor.label }}</OrderTag></dd></div>
                <div v-if="order.seller"><dt>Vendido por</dt><dd>{{ order.seller.name || "—" }}</dd></div>
              </dl>
              <div v-if="hasExternal" class="op-amount">
                <span>{{ externalLabel }}</span>
                <strong>{{ amount(order.payment.external) }}</strong>
                <small v-if="order.payment.exceptional">Recibido: {{ money(order.payment.received) }}</small>
              </div>
              <div v-else class="op-amount is-none">
                <span>Sin ingreso externo</span>
                <strong>{{ money(0) }}</strong>
                <small>Validación del {{ coveredName }}, sin voucher.</small>
              </div>
            </section>

            <section v-if="hasExternal" class="op-section is-amber">
              <h3>Datos declarados del pago seleccionado</h3>
              <dl v-if="!correcting" class="op-grid">
                <div><dt>Medio declarado</dt><dd>{{ extraVoucher ? extraVoucher.channel : order.channel }}</dd></div>
                <div><dt>Número de operación</dt><dd>{{ (extraVoucher ? extraVoucher.reference : voucher && voucher.number) || "—" }}</dd></div>
                <div v-if="extraVoucher"><dt>Pago complementario</dt><dd>{{ money(extraVoucher.amount) }}</dd></div>
                <div v-else><dt>Importe declarado</dt><dd>{{ order.vouchers.length > 1 ? `${amount(order.payment.external)} entre ${order.vouchers.length} comprobantes` : amount(order.payment.external) }}</dd></div>
                <div v-if="!extraVoucher && order.voucher_date"><dt>Fecha declarada</dt><dd>{{ order.voucher_date }}</dd></div>
                <div v-if="!extraVoucher && order.transaction_id"><dt>ID de transacción</dt><dd>{{ order.transaction_id }}</dd></div>
                <div v-if="!extraVoucher && order.authorization_code"><dt>Autorización</dt><dd>{{ order.authorization_code }}</dd></div>
              </dl>
              <form v-else class="op-form" @submit.prevent="submitCorrection">
                <label>Canal
                  <select v-model="correction.channel">
                    <option v-if="!channels.includes(order.channel)" :value="order.channel">{{ order.channel }}</option>
                    <option v-for="c in channels" :key="c" :value="c">{{ c }}</option>
                  </select>
                </label>
                <label>Número de operación / referencia <input v-model.trim="correction.number" maxlength="60" /></label>
                <label>Motivo de corrección <textarea v-model.trim="correction.reason" maxlength="500" required placeholder="Describe por qué se corrige"></textarea></label>
                <div class="op-actions">
                  <button class="op-btn" type="button" :disabled="saving" @click="correcting = false">Cancelar</button>
                  <button class="op-btn is-primary" type="submit" :disabled="saving">Guardar corrección</button>
                </div>
              </form>
              <div v-if="isPending && !correcting && !extraVoucher" class="op-actions"><button class="op-btn is-amber" type="button" @click="startCorrection">Corregir datos</button></div>
            </section>
          </div>
        </div>

        <div v-if="isFinance && order.duplicates.length" class="op-alert is-amber">
          <strong>Posible número de operación duplicado</strong>
          <span v-for="d in order.duplicates" :key="d.kind + d.id">N° {{ d.number }} también figura en {{ d.order_code || "un pedido sin código" }} ({{ kinds[d.kind] }}, {{ statusLabel(d.status) }}, {{ dateTime(d.date) }}).</span>
        </div>

        <PaymentExceptions
          v-if="isFinance && order.payment.external > 0 && (isPending || order.payment.exceptional)"
          :key="order.kind + order.id"
          :order="order"
          :editable="isPending"
          :channels="channels"
          :offices="offices"
          :saving="saving"
          @run="run"
        />

        <section v-if="isFinance && isPending" class="op-section is-green">
          <h3>{{ hasExternal ? "Validación del pago" : `Validación del ${coveredName}` }}</h3>
          <p v-if="!hasExternal" class="op-check">{{ coveredPending }}</p>
          <p v-if="order.payment.missing > 0" class="op-alert is-red"><strong>No se puede aprobar: faltan {{ money(order.payment.missing) }}</strong><span>Registra el pago complementario en «Casos excepcionales».</span></p>
          <p v-if="order.payment.excess > 0" class="op-alert is-amber"><strong>Excedente de {{ money(order.payment.excess) }} por regularizar</strong><span>Puedes aprobar el pedido por su total. El excedente no suma venta, puntos ni saldo.</span></p>
          <p v-if="hasExternal" class="op-check">Antes de aprobar, coteja los datos de cada comprobante y confirma el movimiento real, el importe y la cuenta de destino.</p>
          <p v-if="order.payment.mode === 'unknown'" class="op-alert is-amber">Este pedido usó saldo, pero no quedó guardado cuánto. Revísalo antes de aprobar.</p>
          <div v-if="step === 'approve'">
            <p class="op-alert is-amber"><strong>Confirmar aprobación</strong>
              <span>{{ hasExternal ? "Al confirmar, declaras que has verificado todos los ingresos externos, los importes y la cuenta de destino." : `Al confirmar, declaras que has verificado el ${coveredName} aplicado. No hay dinero externo.` }} El pedido será liberado para despacho.</span>
            </p>
            <div class="op-actions">
              <button class="op-btn" type="button" :disabled="saving" @click="step = ''">Cancelar</button>
              <button class="op-btn is-green" type="button" :disabled="saving" @click="run({ action: 'approve', confirmed: true }, 'Pago aprobado')">{{ saving ? "Procesando…" : "Confirmar aprobación" }}</button>
            </div>
          </div>
          <form v-else-if="step === 'reject'" class="op-form is-red" @submit.prevent="run({ action: 'reject', reason: rejection.reason, detail: rejection.detail }, 'Pago rechazado')">
            <p><strong>Rechazo de pago</strong> Completa los datos para registrar el rechazo.</p>
            <label>Motivo de rechazo
              <select v-model="rejection.reason" required>
                <option value="" disabled>Seleccionar motivo</option>
                <option v-for="r in rejectReasons" :key="r" :value="r">{{ r }}</option>
              </select>
            </label>
            <label>Detalle del rechazo <input v-model.trim="rejection.detail" maxlength="500" :required="rejection.reason === 'Otro'" placeholder="Indicar el motivo o detalle" /></label>
            <div class="op-actions">
              <button class="op-btn" type="button" :disabled="saving" @click="step = ''">Cancelar</button>
              <button class="op-btn is-red" type="submit" :disabled="saving">{{ saving ? "Procesando…" : "Confirmar rechazo" }}</button>
            </div>
          </form>
          <div v-else class="op-actions">
            <button class="op-btn is-red" type="button" :disabled="correcting" @click="step = 'reject'">{{ reviewVerb("Rechazar") }}</button>
            <button class="op-btn is-green" type="button" :disabled="correcting || order.payment.missing > 0" @click="step = 'approve'">{{ reviewVerb("Aprobar") }}</button>
          </div>
        </section>

        <p v-if="order.reject_reason && (isFinance || tab === 'payment')" class="op-alert is-red"><strong>Motivo del rechazo</strong><span>{{ order.reject_reason }}<template v-if="order.reject_detail">. {{ order.reject_detail }}</template></span></p>

        <!-- PEDIDO -->
        <section v-if="tab === 'order' && isCommercial" class="op-section is-purple">
          <h3>Información comercial</h3>
          <dl class="op-grid">
            <div><dt>Socio / cliente</dt><dd>{{ order.customer.name }}<small v-if="order.customer.dni">DNI: {{ order.customer.dni }}</small><small v-if="order.customer.phone">Cel. {{ phone(order.customer.phone) }}</small></dd></div>
            <div v-if="order.seller"><dt>Vendido por</dt><dd>{{ order.seller.name || "—" }}<small v-if="order.seller.dni">DNI: {{ order.seller.dni }}</small></dd></div>
            <div v-else><dt>Patrocinador</dt><dd v-if="order.sponsor"><OrderTag :tone="sponsorTone(order.sponsor.status)">{{ order.sponsor.label }}</OrderTag><span class="op-name">{{ order.sponsor.name }}</span><small v-if="order.sponsor.dni">DNI: {{ order.sponsor.dni }}</small></dd><dd v-else>—</dd></div>
            <div><dt>Tipo y plan</dt><dd>{{ kindLabel }}{{ order.plan ? ` · ${order.plan}` : "" }}</dd></div>
            <div><dt>Fecha de registro</dt><dd>{{ dateTime(order.date) }}</dd></div>
            <div><dt>Periodo comercial</dt><dd>{{ periodName(order.period_label) }}</dd></div>
            <div><dt>Puntos del pedido</dt><dd>{{ order.points }} pts</dd></div>
          </dl>
        </section>

        <section v-if="(tab === 'order' && isCommercial) || isFinance" class="op-section is-teal">
          <h3>Productos del pedido</h3>
          <details class="op-products">
          <summary>Ver productos · {{ productSummary }}</summary>
          <div class="op-table-wrap">
            <table>
              <thead><tr><th>Producto o promoción</th><th>Cantidad</th><template v-if="order.kind !== 'affiliation'"><th>Precio unitario</th><th>Subtotal</th><th>Puntos unit.</th><th>Puntos totales</th></template></tr></thead>
              <tbody>
                <tr v-for="(p, i) in order.products" :key="i">
                  <td><strong>{{ p.name }}</strong> <em v-if="p.is_promotion" class="op-tag is-promo">Promoción</em><small v-if="p.content && p.content.length" class="op-content">{{ p.content.join(" + ") }}{{ p.units !== p.quantity ? " por pack" : "" }}</small></td><td>{{ p.quantity }}</td>
                  <template v-if="order.kind !== 'affiliation'"><td>{{ money(p.price) }}</td><td>{{ money(p.subtotal) }}</td><td>{{ p.points }}</td><td>{{ p.points_total }}</td></template>
                </tr>
                <tr v-if="!order.products.length"><td :colspan="order.kind === 'affiliation' ? 2 : 6">Sin productos registrados</td></tr>
                <template v-if="order.kind !== 'affiliation'">
                  <tr v-if="deliveryPrice"><td>Delivery</td><td></td><td></td><td>{{ money(deliveryPrice) }}</td><td></td><td></td></tr>
                  <tr v-if="Math.abs(difference) > 0.009"><td>Diferencia con el detalle guardado</td><td></td><td></td><td>{{ money(difference) }}</td><td></td><td></td></tr>
                  <tr class="is-total"><td>Total pedido</td><td></td><td></td><td>{{ money(order.total) }}</td><td></td><td>{{ order.points }} pts</td></tr>
                </template>
              </tbody>
            </table>
          </div>
          <p v-if="order.kind === 'affiliation'" class="op-total">Paquete completo: <strong>{{ money(order.total) }} · {{ order.points }} pts</strong></p>
          <template v-if="hasPacks">
            <h4>Unidades físicas para entrega</h4>
            <div class="op-table-wrap">
              <table>
                <thead><tr><th>Producto</th><th>Pedido</th><th>Entregado</th><th>Pendiente</th></tr></thead>
                <tbody><tr v-for="u in physicalUnits" :key="u.id"><td>{{ u.name }}</td><td>{{ u.quantity }}</td><td>{{ u.picked }}</td><td>{{ u.quantity - u.picked }}</td></tr></tbody>
              </table>
            </div>
          </template>
          </details>
        </section>

        <section v-if="tab === 'order' && isCommercial" class="op-section is-blue">
          <h3>Datos de despacho</h3>
          <dl class="op-grid">
            <div><dt>Modalidad</dt><dd>{{ order.delivery.method === "delivery" ? "Delivery" : "Recojo en sede" }}</dd></div>
            <div v-if="order.office_name || order.delivery.method !== 'delivery'"><dt>Sede de origen / recojo</dt><dd>{{ order.office_name || "Sin sede" }}</dd></div>
            <div v-if="address"><dt>Dirección</dt><dd>{{ address }}</dd></div>
          </dl>
          <p class="op-dispatch"><OrderTag :tone="deliveryTone(order)">{{ deliveryLabel(order) }}</OrderTag><span v-if="order.delivery.state !== 'unavailable'">{{ order.delivery.picked }} de {{ order.delivery.total }} unidades entregadas</span></p>
        </section>

        <!-- PAGO Y DOCUMENTOS -->
        <section v-if="tab === 'payment' && isCommercial" class="op-section is-indigo is-solid">
          <h3>Pago y documentos</h3>
          <dl class="op-inline">
            <div><dt>Medio de pago</dt><dd><OrderTag :tone="paymentTone(order)">{{ paymentTitle(order) }}</OrderTag></dd></div>
            <div><dt>Estado de pago</dt><dd><OrderTag :tone="statusTone(order.status)">{{ statusLabel(order.status) }}</OrderTag></dd></div>
          </dl>
          <p class="op-check">Comprobante: {{ voucherText }} · Saldo aplicado: {{ amount(order.payment.balance) }}</p>
          <dl class="op-amounts">
            <div class="is-total"><dt>Total del pedido</dt><dd>{{ money(order.total) }}</dd></div>
            <div v-if="order.payment.balance > 0 || order.payment.mode === 'unknown'"><dt>Saldo aplicado</dt><dd>{{ amount(order.payment.balance) }}</dd></div>
            <div v-if="order.payment.bonus > 0"><dt>Bono Ahorro aplicado</dt><dd>{{ money(order.payment.bonus) }}</dd></div>
            <div v-if="hasExternal" class="is-external"><dt>{{ externalLabel }}</dt><dd>{{ amount(order.payment.external) }}</dd></div>
          </dl>
          <h4>Datos del pago</h4>
          <ul class="op-methods">
            <template v-if="hasExternal">
              <li v-for="v in order.vouchers" :key="v.index"><strong>{{ order.channel }}</strong><span>N° operación: {{ v.number || "no registrado" }}</span><span v-if="order.vouchers.length === 1">{{ mainAmount }}</span></li>
              <li v-if="!order.vouchers.length"><strong>{{ order.channel }}</strong><span>Sin N° de operación</span><span>{{ mainAmount }}</span></li>
              <li v-for="p in extraPayments" :key="p.id"><strong>{{ p.channel }}</strong><span v-if="p.reference">N° operación: {{ p.reference }}</span><span>{{ money(p.amount) }}</span><span>Pago complementario</span></li>
            </template>
            <li v-else>Sin pago externo: se cubrió con {{ order.payment.mode === "bonus" ? "Bono Ahorro" : "saldo" }}.</li>
          </ul>
          <p v-if="hasExternal && order.vouchers.length > 1" class="op-note">El pedido tiene {{ order.vouchers.length }} comprobantes. El sistema no guarda el importe de cada uno por separado.</p>
          <div v-if="canOpenFinance" class="op-actions"><button class="op-btn is-primary" type="button" @click="$emit('open-finance', order)">Abrir pago en Finanzas</button></div>
        </section>
        <section v-if="(tab === 'payment' && isCommercial) || isFinance" class="op-section is-slate">
          <h3>Comprobantes y documentos</h3>
          <dl class="op-grid">
            <div><dt>Comprobante solicitado</dt><dd>{{ proof.label }}<small v-if="proof.detail">{{ proof.detail }}</small></dd></div>
            <div><dt>Estado</dt><dd>{{ proof.requested ? "Pendiente de emisión" : "—" }}</dd></div>
          </dl>
          <form v-if="step === 'proof'" class="op-form op-proof" @submit.prevent="run({ action: 'set_proof', ...proofForm }, 'Comprobante registrado')">
            <label>Comprobante solicitado
              <select v-model="proofForm.proofType" required>
                <option value="" disabled>Seleccionar</option>
                <option value="boleta">Boleta</option>
                <option value="factura">Factura</option>
                <option value="none">No solicitado</option>
              </select>
            </label>
            <label v-if="proofForm.proofType === 'boleta'">DNI o documento <input v-model.trim="proofForm.proofDocument" maxlength="12" required /></label>
            <template v-if="proofForm.proofType === 'factura'">
              <label>RUC <input v-model.trim="proofForm.proofRUC" maxlength="11" inputmode="numeric" pattern="[0-9]{11}" title="11 dígitos" required /></label>
              <label>Razón social <input v-model.trim="proofForm.proofRazonSocial" maxlength="120" required /></label>
              <label>Dirección fiscal <input v-model.trim="proofForm.proofDireccionFiscal" maxlength="160" placeholder="Opcional" /></label>
            </template>
            <label v-if="proof.requested">Motivo del cambio <textarea v-model.trim="proofForm.reason" maxlength="500" required placeholder="Describe por qué se cambia"></textarea></label>
            <div class="op-actions">
              <button class="op-btn" type="button" :disabled="saving" @click="step = ''">Cancelar</button>
              <button class="op-btn is-primary" type="submit" :disabled="saving">Guardar comprobante</button>
            </div>
          </form>
          <div v-else class="op-actions">
            <button v-if="isFinance && (isPending || order.status === 'approved')" class="op-btn is-amber" type="button" @click="startProof">{{ proof.requested ? "Corregir comprobante" : "Registrar boleta o factura" }}</button>
            <button class="op-btn" type="button" @click="receipt = true">Ver constancia de pedido</button>
          </div>
          <p class="op-note">La constancia de pedido es distinta de una boleta o factura electrónica real. La emisión y consulta fiscal requieren verificación.</p>
        </section>

        <section v-if="isFinance && order.status === 'approved'" class="op-section is-rose">
          <h3>Anulación excepcional</h3>
          <p v-if="order.cancel_request" class="op-alert is-amber"><strong>Solicitud registrada el {{ dateTime(order.cancel_request.date) }}</strong><span>{{ order.cancel_request.reason }}</span></p>
          <p v-else class="op-check">Si se requiere revertir un pedido, solicitar autorización y registrar el motivo. No se elimina el historial ni se reutiliza el código.</p>
          <form v-if="!order.cancel_request && step === 'cancel'" class="op-form" @submit.prevent="run({ action: 'request_cancel', reason: cancelReason }, 'Solicitud registrada')">
            <label>Motivo de solicitud <textarea v-model.trim="cancelReason" maxlength="500" required placeholder="Explicar el motivo"></textarea></label>
            <div class="op-actions">
              <button class="op-btn" type="button" :disabled="saving" @click="step = ''">Cancelar</button>
              <button class="op-btn is-red" type="submit" :disabled="saving">Registrar solicitud de anulación</button>
            </div>
          </form>
          <template v-else-if="!order.cancel_request">
            <p v-if="order.delivery.picked > 0" class="op-note">Este pedido ya registra una entrega: antes de anularlo hay que revisar la devolución de productos, el stock, el saldo, los puntos, las comisiones y los comprobantes.</p>
            <div class="op-actions"><button class="op-btn is-red" type="button" @click="step = 'cancel'">Solicitar anulación</button></div>
          </template>
        </section>

        <!-- HISTORIAL -->
        <section v-if="tab === 'history' || !isCommercial" class="op-section is-purple">
          <h3>{{ isCommercial ? "Historial del pedido" : "Historial de cambios" }}</h3>
          <ol class="op-timeline">
            <li v-for="(e, i) in order.timeline" :key="i">
              <time>{{ dateTime(e.date) }}</time><strong>{{ e.title }}</strong><span v-if="e.detail">{{ e.detail }}</span><small v-if="e.by">{{ e.by }}</small>
            </li>
          </ol>
        </section>
      </template>
    </div>

    <div v-if="receipt && order" class="op-receipt" role="dialog" aria-modal="true" aria-label="Constancia de pedido" @click.self="receipt = false">
      <div class="op-receipt-box">
        <div class="op-actions">
          <button class="op-btn is-primary" type="button" @click="printReceipt">Imprimir o guardar PDF</button>
          <button class="op-btn" type="button" @click="receipt = false">Cerrar</button>
        </div>
        <div ref="receipt" class="op-doc">
          <h1>SIFRAH</h1>
          <h2>Constancia de pedido</h2>
          <p>No válida como comprobante fiscal</p>
          <table>
            <tbody>
              <tr><th>Pedido</th><td>{{ order.order_code || "Sin código" }}</td></tr>
              <tr><th>Fecha de registro</th><td>{{ dateTime(order.date) }}</td></tr>
              <tr><th>Tipo</th><td>{{ kindLabel }}<template v-if="order.plan"> · {{ order.plan }}</template></td></tr>
              <tr><th>Cliente</th><td>{{ order.customer.name }}<template v-if="order.customer.dni"> · DNI {{ order.customer.dni }}</template></td></tr>
              <tr><th>Entrega</th><td>{{ order.delivery.method === "delivery" ? "Delivery" : "Recojo en sede" }}<template v-if="order.office_name"> · {{ order.office_name }}</template></td></tr>
              <tr><th>Estado de pago</th><td>{{ paymentStatus }}</td></tr>
            </tbody>
          </table>
          <table>
            <thead><tr><th>Producto</th><th>Cantidad</th></tr></thead>
            <tbody><tr v-for="(p, n) in order.products" :key="n"><td>{{ p.name }}</td><td>{{ p.quantity }}</td></tr></tbody>
          </table>
          <h3>Total: {{ money(order.total) }}</h3>
        </div>
      </div>
    </div>

    <div v-if="zoom && voucherUrl" class="op-zoom" @click="zoom = false">
      <button class="op-btn" type="button">Cerrar</button>
      <img :src="voucherUrl" alt="Comprobante de pago ampliado" />
    </div>
  </div>
</template>

<script>
import DispatchSection from "@/components/DispatchSection";
import api from "@/api";
import OrderTag from "@/components/OrderTag";
import PaymentExceptions from "@/components/PaymentExceptions";
import {
  KINDS, money, dateTime, statusLabel, statusTone, deliveryLabel, deliveryTone, sponsorTone, externalNames, paymentTitle, paymentTone, periodName, phone,
} from "@/orders-format";

export default {
  name: "OrderDetailPanel",
  components: { DispatchSection, OrderTag, PaymentExceptions },
  props: {
    id: { type: String, required: true },
    kind: { type: String, required: true },
    area: { type: String, required: true },
    channels: { type: Array, default: () => [] },
    rejectReasons: { type: Array, default: () => [] },
    offices: { type: Array, default: () => [] },
    canOpenFinance: { type: Boolean, default: true },
  },
  data() {
    return {
      kinds: KINDS,
      order: null,
      loading: false,
      loadError: "",
      saving: false,
      tab: "order",
      tabs: [
        { key: "order", label: "Pedido" },
        { key: "payment", label: "Pago y documentos" },
        { key: "history", label: "Historial" },
      ],
      voucherIndex: 1,
      extraVoucherId: "",
      imageFailed: false,
      zoom: false,
      receipt: false,
      correcting: false,
      correction: { channel: "", number: "", reason: "" },
      step: "",
      rejection: { reason: "", detail: "" },
      cancelReason: "",
      proofForm: {},
    };
  },
  computed: {
    isFinance() { return this.area === "finanzas"; },
    isDispatch() { return this.area === "despachos"; },
    isCommercial() { return !this.isFinance && !this.isDispatch; },
    isPending() { return this.order.status === "pending"; },
    kindLabel() { return KINDS[this.order ? this.order.kind : this.kind] + (this.order && this.order.is_upgrade ? " (upgrade)" : ""); },
    hasExternal() { return this.order.payment.mode === "unknown" || this.order.payment.external > 0; },
    voucher() { return this.order.vouchers.find((v) => v.index === this.voucherIndex) || null; },
    voucherUrl() {
      const url = this.extraVoucher ? this.extraVoucher.support : (this.voucher && this.voucher.url) || "";
      return /^https?:\/\//i.test(url) ? url : "";
    },
    hasPacks() { return this.order.delivery_lines.some((l) => l.pack); },
    /** El mismo producto puede venir suelto y dentro de un pack: se suma. */
    physicalUnits() {
      const byId = {};
      this.order.delivery_lines.forEach((l) => {
        const u = (byId[l.id] = byId[l.id] || { id: l.id, name: l.name, quantity: 0, picked: 0 });
        u.quantity += l.quantity;
        u.picked += l.picked;
      });
      return Object.values(byId);
    },
    productSummary() {
      const units = this.order.delivery.total;
      const lines = this.order.products.length;
      const count = `${units} ${units === 1 ? "unidad" : "unidades"}`;
      return this.isFinance
        ? `${count} · ${this.order.points} puntos · ${money(this.order.total)}`
        : `${count} · ${lines} ${lines === 1 ? "producto" : "productos distintos"}`;
    },
    deliveryPrice() { return Number(this.order.delivery_info && this.order.delivery_info.delivery_price) || 0; },
    difference() { return this.order.total - this.order.products.reduce((s, p) => s + p.subtotal, 0) - this.deliveryPrice; },
    address() {
      const d = this.order.delivery_info || {};
      const l = d.location || {};
      return this.order.delivery.method === "delivery"
        ? [d.delivery_address, l.district, l.province, l.department].filter(Boolean).join(", ")
        : "";
    },
    paymentStatus() {
      return {
        pending: "Pendiente de validación del pago",
        approved: "Pago aprobado",
        rejected: "Pago rechazado",
        cancelled: "Pedido anulado",
      }[this.order.status] || this.order.status;
    },
    externalLabel() {
      const name = externalNames(this.order);
      return { pending: `${name} por validar`, approved: `Pago validado · ${name}` }[this.order.status] || name;
    },
    /** Pagos complementarios con imagen, y el que se está viendo. */
    extraVouchers() { return this.extraPayments.filter((p) => /^https?:\/\//i.test(p.support || "")); },
    extraVoucher() { return this.extraVouchers.find((p) => p.id === this.extraVoucherId) || null; },
    /** Comprobantes del carrusel: los del pedido y luego los complementarios. */
    slides() {
      return [
        ...this.order.vouchers.map((v) => ({ index: v.index, extraId: "" })),
        ...this.extraVouchers.map((p) => ({ index: this.voucherIndex, extraId: p.id })),
      ];
    },
    slide() {
      const extraId = this.extraVoucher ? this.extraVoucherId : "";
      return Math.max(0, this.slides.findIndex((s) => s.extraId === extraId && s.index === this.voucherIndex));
    },
    extraPayments() { return this.order.payment.parts.filter((p) => p.id); },
    /** Importe del pago declarado; los complementarios van aparte. */
    mainAmount() { return this.order.payment.parts.length ? this.amount(this.order.payment.parts[0].amount) : this.amount(0); },
    voucherText() {
      const n = this.order.vouchers.filter((v) => v.url).length;
      if (!this.hasExternal) return "no requiere";
      return n ? (n === 1 ? "voucher" : `${n} vouchers`) : "sin voucher adjunto";
    },
    coveredName() { return this.order.payment.mode === "bonus" ? "Bono Ahorro" : "saldo"; },
    coveredText() {
      return this.order.payment.mode === "bonus"
        ? "Pedido cubierto con Bono Ahorro. No hay dinero externo por validar."
        : "Pedido cubierto con saldo del socio. No hay voucher por validar.";
    },
    coveredPending() { return `${this.coveredText} Verifica el ${this.coveredName} aplicado antes de aprobar.`; },
    /** Tienda externa lo guarda en `proof`; los canjes, en `delivery_info`. */
    proof() {
      const p = this.order.proof || {};
      const d = this.order.delivery_info || {};
      const type = String(p.type || d.receipt_type || "").toLowerCase();
      if (type === "none") return { requested: false, label: "No solicitado", detail: "" };
      if (type !== "boleta" && type !== "factura") return { requested: false, label: "No registrado", detail: "" };
      const isInvoice = type === "factura";
      const number = isInvoice ? p.ruc || d.proof_ruc : p.document || d.proof_document;
      return {
        requested: true,
        label: isInvoice ? "Factura" : "Boleta",
        detail: [number && `${isInvoice ? "RUC" : "Documento"}: ${number}`, isInvoice && (p.razon_social || d.proof_razon_social)].filter(Boolean).join(" · "),
      };
    },
  },
  watch: {
    // Otra área puede no tener permiso sobre el mismo pedido
    area() { this.resetForms(); this.load(); },
    id() { this.resetForms(); this.load(); },
  },
  mounted() {
    // La lista de atrás no debe moverse mientras el panel está abierto
    this.previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    this.previousFocus = document.activeElement;
    document.addEventListener("keydown", this.onKey);
    this.$refs.close.focus();
    this.load();
  },
  beforeDestroy() {
    document.documentElement.style.overflow = this.previousOverflow;
    document.removeEventListener("keydown", this.onKey);
    if (this.previousFocus && this.previousFocus.focus) this.previousFocus.focus();
  },
  methods: {
    money, dateTime, statusLabel, statusTone, deliveryLabel, deliveryTone, sponsorTone, paymentTitle, paymentTone, periodName, phone,
    reviewVerb(verb) {
      if (this.hasExternal) return `${verb} pago`;
      return `${verb} ${this.order.kind === "savings" ? "canje" : "saldo"}`;
    },
    amount(value) { return this.order.payment.mode === "unknown" ? "Sin detalle" : money(value); },
    onKey(e) {
      if (e.key !== "Escape") return;
      if (this.receipt) this.receipt = false;
      else if (this.zoom) this.zoom = false;
      else if (!this.saving) this.$emit("close");
    },
    resetForms() {
      this.step = "";
      this.correcting = false;
      this.rejection = { reason: "", detail: "" };
      this.cancelReason = "";
    },
    selectVoucher(index, extraId = "") {
      this.voucherIndex = index;
      this.extraVoucherId = extraId;
      this.imageFailed = false;
      this.correcting = false;
    },
    moveSlide(step) {
      const next = this.slides[(this.slide + step + this.slides.length) % this.slides.length];
      this.selectVoucher(next.index, next.extraId);
    },
    async load() {
      if (this.order && (this.order.id !== this.id || this.order.kind !== this.kind)) this.order = null;
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await api.orders.detail(this.id, this.kind, this.area);
        if (data.error) this.loadError = data.msg;
        else {
          this.order = data.order;
          if (!this.voucher && this.order.vouchers.length) this.voucherIndex = this.order.vouchers[0].index;
        }
      } catch (e) {
        this.loadError = "No se pudo cargar el pedido.";
      } finally {
        this.loading = false;
      }
    },
    printReceipt() {
      const win = window.open("", "_blank");
      if (!win) {
        this.$emit("notify", { ok: false, text: "El navegador bloqueó la ventana. Permite ventanas emergentes para imprimir." });
        return;
      }
      win.document.title = `Constancia ${this.order.order_code || "de pedido"}`;
      const style = win.document.createElement("style");
      style.textContent = "body{font-family:Arial,sans-serif;color:#17213a;max-width:720px;margin:32px auto;padding:0 16px}h1,h2,p{text-align:center;margin:4px 0}h3{text-align:right}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:8px;border-bottom:1px solid #ddd}";
      win.document.head.appendChild(style);
      // Contenido ya escapado por Vue
      win.document.body.innerHTML = this.$refs.receipt.innerHTML;
      win.focus();
      win.print();
    },
    startCorrection() {
      this.step = "";
      this.correction = { channel: this.order.channel, number: (this.voucher && this.voucher.number) || "", reason: "" };
      this.correcting = true;
    },
    startProof() {
      const p = this.order.proof || {};
      this.correcting = false;
      this.proofForm = {
        proofType: this.proof.requested ? p.type : "",
        proofDocument: p.document || this.order.customer.dni || "",
        proofRUC: p.ruc || "",
        proofRazonSocial: p.razon_social || "",
        proofDireccionFiscal: p.direccion_fiscal || "",
        reason: "",
      };
      this.step = "proof";
    },
    submitCorrection() {
      this.run({ action: "correct_payment", index: this.voucherIndex, ...this.correction }, "Datos corregidos");
    },
    async run(payload, message) {
      if (this.saving) return;
      this.saving = true;
      let failure = "";
      try {
        const { data } = await api.orders.POST({ id: this.id, kind: this.kind, ...payload });
        if (data.error) failure = data.msg;
      } catch (e) {
        failure = "No se pudo confirmar la operación. Revisa el estado del pedido antes de repetirla.";
      }
      if (!failure) this.resetForms();
      await this.load();
      this.saving = false;
      this.$emit("notify", { ok: !failure, text: failure || message });
      this.$emit("changed");
      // El pedido pasó a una sede que esta cuenta no atiende
      if (!failure && payload.action === "change_office" && this.loadError) this.$emit("close");
    },
  },
};
</script>

<style scoped>
.op-overlay { position: fixed; inset: 0; z-index: 1000; background: rgba(23, 33, 58, 0.45); display: flex; justify-content: flex-end; animation: op-fade 0.2s ease-out; }
.op-panel { width: min(1020px, 100%); height: 100%; overflow-y: auto; overscroll-behavior: contain; background: #fff; padding: 28px 28px 36px; color: #1f2940; box-shadow: -12px 0 40px rgba(23, 33, 58, 0.18); animation: op-slide 0.25s ease-out; }
@keyframes op-slide { from { transform: translateX(100%); } }
@keyframes op-fade { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .op-overlay, .op-panel { animation: none; } }
.op-products summary { cursor: pointer; font-weight: 600; color: #1d6f60; font-size: 0.9rem; }
.op-products summary:focus-visible { outline: 3px solid #a99fe8; outline-offset: 3px; border-radius: 4px; }
.op-products[open] summary { margin-bottom: 12px; }
.op-name { display: block; margin-top: 4px; }
.op-dispatch { display: flex; align-items: center; gap: 10px; margin-top: 16px; font-size: 0.86rem; color: #64708a; }
.op-section.is-blue h3 { background: #1859b8; color: #fff; border-color: #1859b8; font-weight: 700; }
.op-head { display: flex; justify-content: space-between; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid #eff1f7; }
.op-head h2 { font-size: 1.35rem; font-weight: 700; letter-spacing: -0.01em; line-height: 1.3; }
.op-head p { color: #64708a; font-size: 0.85rem; }
.op-head-actions, .op-actions { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; align-items: flex-start; }
.op-actions { margin-top: 14px; }
.op-btn { border: 1px solid #dce1ec; background: #fff; border-radius: 8px; padding: 9px 15px; font: inherit; font-size: 0.85rem; font-weight: 600; color: #3b4663; cursor: pointer; transition: filter 0.15s; }
.op-btn:hover:not(:disabled) { filter: brightness(0.96); }
.op-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.op-btn:focus-visible, .op-tabs button:focus-visible { outline: 3px solid #a99fe8; outline-offset: 1px; }
.op-btn.is-primary { background: #6656c4; border-color: #6656c4; color: #fff; }
.op-btn.is-green { background: #17825d; border-color: #17825d; color: #fff; }
.op-btn.is-amber { background: #fef4e0; border-color: #efd39c; color: #7a4d00; }
.op-btn.is-red { background: #fdf1f3; border-color: #ecc0c9; color: #a61f3c; }
.op-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 20px 0; }
.op-card { border: 1px solid #e8ebf3; border-top: 3px solid; border-radius: 12px; padding: 14px 18px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.op-card span { font-size: 0.8rem; color: #64708a; }
.op-card strong { font-size: 1.35rem; font-weight: 700; line-height: 1.3; color: inherit; font-variant-numeric: tabular-nums; }
.op-card.is-purple { border-top-color: #9c8fdd; background: #fdfcff; }
.op-card.is-green { border-top-color: #6cb99c; background: #fcfffe; }
.op-card.is-blue { border-top-color: #8bb4d6; background: #fbfdff; }
.op-carousel { display: flex; align-items: center; justify-content: center; gap: 14px; margin-bottom: 14px; font-size: 0.86rem; font-weight: 600; color: #45506a; }
.op-carousel button { width: 36px; height: 36px; border: 1px solid #cfd6e4; border-radius: 50%; background: #fff; color: #5740bb; font-size: 1.3rem; line-height: 1; cursor: pointer; }
.op-carousel button:hover { background: #f3f0fd; }
.op-carousel button:focus-visible { outline: 3px solid #a99fe8; outline-offset: 2px; }
.op-tabs { display: flex; gap: 4px; flex-wrap: wrap; background: #f8f7fd; border: 1px solid #ebe7f9; border-radius: 10px; padding: 5px; margin-bottom: 20px; }
.op-tabs button { border: 0; background: none; border-radius: 7px; padding: 8px 15px; font: inherit; font-size: 0.85rem; font-weight: 600; color: #5b6780; cursor: pointer; transition: background 0.15s, color 0.15s; }
.op-tabs button.active { background: #6656c4; color: #fff; }
.op-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.op-evidence { background: #f7f9fd; border: 1px solid #e3e9f5; border-radius: 12px; padding: 18px; margin-bottom: 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.op-evidence h3 { font-weight: 600; color: #45539b; }
.op-evidence img { max-width: 100%; max-height: 460px; border-radius: 8px; cursor: zoom-in; background: #fff; }
.op-evidence small { text-align: center; color: #64708a; }
.op-link { font-size: 0.85rem; color: #5443b5; text-decoration: underline; }
.op-section { border: 1px solid #e8ebf3; border-radius: 12px; padding: 0 20px 20px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(23, 33, 58, 0.04); }
.op-section h3 { margin: 0 -20px 16px; padding: 12px 20px 12px 17px; font-size: 0.95rem; font-weight: 600; border-left: 3px solid; border-radius: 11px 11px 0 0; }
.op-section.is-purple h3 { background: #5740bb; color: #fff; border-color: #5740bb; font-weight: 700; }
.op-section.is-teal h3 { background: #087c4d; color: #fff; border-color: #087c4d; font-weight: 700; }
.op-section.is-indigo h3 { background: #f6f7fd; color: #45539b; border-color: #98a3dd; }
.op-section.is-indigo.is-solid h3 { background: #45539b; color: #fff; border-color: #45539b; font-weight: 700; }
.op-section.is-amber h3 { background: #fef9f0; color: #7a5410; border-color: #dbb673; }
.op-section.is-green h3 { background: #087c4d; color: #fff; border-color: #087c4d; font-weight: 700; }
.op-section.is-slate h3 { background: #455a75; color: #fff; border-color: #455a75; font-weight: 700; }
.op-section.is-rose { background: #fffafa; border-color: #f5e0e0; }
.op-section.is-rose h3 { margin-bottom: 0; border-left: 0; }
.op-section.is-green > .op-actions { border-top: 1px solid #eff1f7; padding-top: 16px; }
.op-section tr.is-total td { font-weight: 600; background: #f8f9fc; }
.op-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
.op-grid dt { margin-bottom: 2px; font-size: 0.78rem; color: #64708a; }
.op-grid dd { font-size: 0.93rem; font-weight: 600; overflow-wrap: anywhere; }
.op-grid dd small { display: block; font-weight: 400; color: #64708a; }
.op-tag { display: inline-block; font-style: normal; font-size: 0.77rem; font-weight: 600; line-height: 1.5; border-radius: 999px; padding: 2px 10px; background: #f0f2f7; color: #55617a; }
.op-amount { margin-top: 18px; padding: 14px 18px; border: 1px solid #d2c9fc; border-left: 5px solid #5740bb; border-radius: 10px; background: #edebff; color: #4a35a8; }
.op-amount span, .op-amount small { display: block; font-size: 0.86rem; font-weight: 600; }
.op-amount strong { display: block; color: inherit; font-size: 1.75rem; font-weight: 700; line-height: 1.3; font-variant-numeric: tabular-nums; }
.op-amount.is-none { border-color: #d3d9e3; background: #f5f7fa; color: #455a75; }
.op-amount.is-none small { font-weight: 400; }
.op-covered { width: 100%; padding: 16px 18px; border: 1px solid #d9e1f0; border-radius: 10px; background: #f3f6fd; }
.op-covered h4 { font-weight: 700; }
.op-covered p { margin: 8px 0 12px; font-size: 0.9rem; }
.op-tag.is-promo { background: #ece8fb; color: #5443b5; }
.op-alert { border: 1px solid; border-radius: 10px; padding: 12px 16px; margin-bottom: 16px; display: flex; flex-direction: column; gap: 3px; font-size: 0.87rem; }
.op-alert.is-amber { background: #fffaf0; border-color: #f2dcb0; color: #6b4600; }
.op-alert.is-red { background: #fef5f6; border-color: #f0ccd3; color: #8d1b34; }
.op-form { display: grid; gap: 12px; }
.op-form.is-red { background: #fdf5f6; border-left: 4px solid #b9405a; border-radius: 8px; padding: 14px; }
.op-form label { font-size: 0.82rem; font-weight: 600; color: #45506a; display: grid; gap: 6px; }
.op-form input, .op-form select, .op-form textarea { border: 1px solid #dce1ec; border-radius: 8px; padding: 9px 12px; font: inherit; font-weight: 400; color: #26314b; background-color: #fff; width: 100%; }
.op-form input:focus, .op-form select:focus, .op-form textarea:focus { outline: 3px solid #e6e1f9; border-color: #8f80d8; }
.op-form textarea { min-height: 76px; }
.op-proof { margin-top: 14px; }
.op-table-wrap { overflow-x: auto; }
.op-section table { width: 100%; font-size: 0.86rem; font-variant-numeric: tabular-nums; }
.op-section th, .op-section td { padding: 11px 12px; text-align: left; border-bottom: 1px solid #eff1f7; }
.op-section th { color: #64708a; background: #fafbfe; font-size: 0.76rem; font-weight: 600; }
.op-table-wrap th:not(:first-child), .op-table-wrap td:not(:first-child) { text-align: right; }
.op-table-wrap .op-tag { margin-left: 6px; }
.op-table-wrap strong { color: inherit; font-weight: 600; }
.op-total { text-align: right; margin-top: 8px; font-size: 0.9rem; }
.op-timeline { list-style: none; margin: 0; border-left: 2px solid #e2dcf6; padding-left: 18px; display: grid; gap: 18px; }
.op-timeline li { position: relative; display: flex; flex-direction: column; font-size: 0.88rem; }
.op-timeline li::before { content: ""; position: absolute; left: -23px; top: 6px; width: 8px; height: 8px; border-radius: 50%; background: #9c8fdd; box-shadow: 0 0 0 3px #fff; }
.op-timeline strong { color: inherit; font-weight: 600; }
.op-timeline time, .op-timeline small { color: #64708a; font-size: 0.78rem; }
.op-chip { align-self: flex-start; background: #f2effc; color: #5443b5; border-radius: 999px; padding: 5px 13px; font-size: 0.83rem; font-weight: 600; }
.op-check { font-size: 0.85rem; color: #55617a; margin-bottom: 12px; }
.op-content { display: block; color: #64708a; }
.op-empty { padding: 24px; text-align: center; color: #64708a; }
.op-inline { display: flex; flex-wrap: wrap; gap: 12px 24px; margin-bottom: 12px; }
.op-inline dt { font-size: 0.78rem; color: #64708a; }
.op-inline dd { font-weight: 600; }
.op-amounts { max-width: 520px; border: 1px solid #e8ebf3; border-radius: 10px; background: #fcfcfe; padding: 10px 16px; margin-bottom: 20px; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
.op-amounts div { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #eff1f7; }
.op-amounts div:last-child { border-bottom: 0; }
.op-amounts dd, .op-amounts .is-total { font-weight: 600; }
.op-amounts .is-external { background: #f3f5fd; color: #45539b; font-weight: 600; border-radius: 8px; margin: 6px -8px 0; padding: 9px 10px; }
.op-section h4 { font-size: 0.92rem; font-weight: 600; padding-bottom: 8px; border-bottom: 1px solid #eff1f7; }
.op-methods { list-style: none; margin: 0; font-size: 0.9rem; }
.op-methods li { display: flex; flex-wrap: wrap; gap: 4px 10px; padding: 10px 8px; }
.op-note { margin-top: 12px; font-size: 0.8rem; color: #64708a; }
.op-receipt { position: fixed; inset: 0; z-index: 1010; background: rgba(12, 17, 32, 0.6); overflow: auto; padding: 24px 12px; }
.op-receipt-box { max-width: 680px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 8px 24px 24px; }
.op-doc h1 { text-align: center; font-size: 1.5rem; font-weight: 800; margin-top: 16px; }
.op-doc h2, .op-doc p { text-align: center; }
.op-doc h2 { font-weight: 700; }
.op-doc p { color: #64708a; font-size: 0.82rem; }
.op-doc h3 { text-align: right; font-weight: 800; margin-top: 14px; }
.op-doc table { width: 100%; margin-top: 18px; font-size: 0.88rem; }
.op-doc th, .op-doc td { text-align: left; padding: 8px; border-bottom: 1px solid #e8ecf3; }
.op-zoom { position: fixed; inset: 0; z-index: 1010; background: rgba(12, 17, 32, 0.9); overflow: auto; padding: 16px; text-align: center; cursor: zoom-out; }
.op-zoom img { display: block; margin: 12px auto; max-width: 100%; background: #fff; }
@media (max-width: 760px) {
  .op-panel { padding: 16px; }
  .op-split, .op-summary { grid-template-columns: 1fr; }
}
</style>
