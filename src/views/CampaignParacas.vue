<template>
  <Layout>
    <div class="cp-admin">
      <div class="cp-head">
        <div>
          <h1 class="title">Viajes · {{ form.title || 'Viaje a Paracas' }}</h1>
          <p class="subtitle">Banner, textos y periodo de calificación que ve el socio en su pestaña.</p>
        </div>
        <span class="tag" :class="statusClass">{{ statusLabel }}</span>
      </div>

      <div class="tabs">
        <ul>
          <li :class="{ 'is-active': tab === 'config' }"><a href="#" @click.prevent="tab = 'config'">Configuración</a></li>
          <li :class="{ 'is-active': tab === 'qualified' }"><a href="#" @click.prevent="tab = 'qualified'">Calificados</a></li>
        </ul>
      </div>

      <CampaignParacasQualified v-if="tab === 'qualified'" />

      <div v-else-if="loading" class="has-text-centered"><i class="fas fa-spinner fa-spin"></i> Cargando…</div>

      <form v-else class="cp-grid" @submit.prevent="save">
        <div class="box">
          <h2 class="subtitle is-5">Banner desktop</h2>
          <div class="cp-preview" :style="previewStyle">
            <div class="cp-preview-text">
              <strong>{{ form.title }}</strong>
              <span>{{ form.description }}</span>
              <small>{{ periodText }}</small>
            </div>
          </div>
          <div class="file is-small mt-3">
            <label class="file-label">
              <input class="file-input" type="file" accept="image/*" @change="onFile" />
              <span class="file-cta">
                <span class="file-icon"><i class="fas fa-upload"></i></span>
                <span class="file-label">{{ form.banner ? 'Reemplazar banner' : 'Cargar banner' }}</span>
              </span>
              <span class="file-name" v-if="file">{{ file.name }}</span>
            </label>
          </div>
          <p class="help">Recomendado: 1600×450 px (horizontal). Se guarda al pulsar «Guardar cambios».</p>

          <h2 class="subtitle is-5 mt-5">Banner móvil</h2>
          <div class="cp-mobile-wrap">
            <div class="cp-preview cp-preview--mobile" :style="previewMobileStyle">
              <div class="cp-preview-text">
                <strong>{{ form.title }}</strong>
                <span>{{ form.description }}</span>
                <small>{{ periodText }}</small>
              </div>
            </div>
            <div>
              <div class="file is-small">
                <label class="file-label">
                  <input class="file-input" type="file" accept="image/*" @change="onFileMobile" />
                  <span class="file-cta">
                    <span class="file-icon"><i class="fas fa-upload"></i></span>
                    <span class="file-label">{{ form.bannerMobile ? 'Reemplazar banner móvil' : 'Cargar banner móvil' }}</span>
                  </span>
                  <span class="file-name" v-if="fileMobile">{{ fileMobile.name }}</span>
                </label>
              </div>
              <p class="help">Recomendado: 800×700 px (casi cuadrado). Deja espacio libre arriba a la izquierda para el texto.</p>
              <p class="help" v-if="!form.bannerMobile && !localPreviewMobile">Si no cargas uno, en móvil se usa el banner desktop recortado.</p>
              <button v-else type="button" class="button is-small is-light mt-2" @click="removeMobile">Quitar banner móvil</button>
            </div>
          </div>
        </div>

        <div class="box">
          <h2 class="subtitle is-5">Contenido y periodo</h2>
          <div class="field">
            <label class="label">Título</label>
            <input class="input" v-model.trim="form.title" maxlength="120" required />
          </div>
          <div class="field">
            <label class="label">Subtítulo</label>
            <input class="input" v-model.trim="form.description" maxlength="300" />
          </div>
          <div class="columns">
            <div class="column field">
              <label class="label">Inicio de calificación</label>
              <input class="input" type="date" v-model="form.startDate" required />
            </div>
            <div class="column field">
              <label class="label">Fin de calificación (inclusive)</label>
              <input class="input" type="date" v-model="form.endDate" :min="form.startDate" required />
            </div>
          </div>
          <p class="help">Fechas en hora de Lima: desde las 00:00 del inicio hasta las 23:59 del fin.</p>

          <h2 class="subtitle is-6 mt-4">Metas</h2>
          <div class="columns is-multiline">
            <div class="column is-half field">
              <label class="label">Puntos adicionales</label>
              <input class="input" type="number" min="0" v-model.number="form.targets.points" />
            </div>
            <div class="column is-half field">
              <label class="label">Promociones del mes</label>
              <input class="input" type="number" min="0" v-model.number="form.targets.promotions" />
              <p class="help">Se exige en las tres tarjetas: Tu primer Plata, Compras personales y Volumen de equipo.</p>
            </div>
            <div class="column is-half field">
              <label class="label">Crecimiento de equipo (%)</label>
              <input class="input" type="number" min="0" v-model.number="form.targets.teamGrowthPercent" />
            </div>
          </div>

          <label class="checkbox">
            <input type="checkbox" v-model="form.enabled" /> Campaña visible para los socios
          </label>

          <p v-if="errorMsg" class="notification is-danger is-light mt-3">{{ errorMsg }}</p>
          <p v-if="okMsg" class="notification is-success is-light mt-3">{{ okMsg }}</p>

          <button class="button is-primary mt-3" type="submit" :class="{ 'is-loading': saving }" :disabled="saving">
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  </Layout>
</template>

<script>
import Layout from "@/views/Layout";
import CampaignParacasQualified from "@/components/CampaignParacasQualified";
import api from "@/api";
import lib from "@/lib";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export default {
  components: { Layout, CampaignParacasQualified },
  data() {
    return {
      tab: "config",
      loading: true,
      saving: false,
      file: null,
      localPreview: "",
      fileMobile: null,
      localPreviewMobile: "",
      status: "",
      errorMsg: "",
      okMsg: "",
      form: {
        title: "",
        description: "",
        banner: "",
        bannerMobile: "",
        startDate: "",
        endDate: "",
        enabled: true,
        targets: { activation: 160, points: 640, promotions: 2, teamGrowthPercent: 20 },
      },
    };
  },
  computed: {
    previewMobileStyle() {
      const src = this.localPreviewMobile || this.form.bannerMobile || this.localPreview || this.form.banner;
      return src ? { backgroundImage: `url("${src}")` } : {};
    },
    previewStyle() {
      const src = this.localPreview || this.form.banner;
      return src ? { backgroundImage: `url("${src}")` } : {};
    },
    periodText() {
      const { startDate, endDate } = this.form;
      if (!startDate || !endDate) return "";
      const [sy, sm, sd] = startDate.split("-").map(Number);
      const [ey, em, ed] = endDate.split("-").map(Number);
      if (sy === ey && sm === em) return `Del ${sd} al ${ed} de ${MONTHS[em - 1]} de ${ey}`;
      return `Del ${sd} de ${MONTHS[sm - 1]} de ${sy} al ${ed} de ${MONTHS[em - 1]} de ${ey}`;
    },
    statusLabel() {
      return { active: "En curso", upcoming: "Próxima", finished: "Finalizada" }[this.status] || "";
    },
    statusClass() {
      return { active: "is-success", upcoming: "is-info", finished: "is-light" }[this.status] || "is-light";
    },
  },
  async created() {
    await this.load();
  },
  methods: {
    apply(data) {
      const c = data.campaign;
      this.status = data.status;
      this.form = {
        title: c.title,
        description: c.description,
        banner: c.banner,
        bannerMobile: c.bannerMobile || "",
        startDate: c.startDate,
        endDate: c.endDate,
        enabled: c.enabled !== false,
        targets: { ...c.targets },
      };
    },
    async load() {
      this.loading = true;
      try {
        const { data } = await api.campaignParacas.GET();
        if (data.error) this.errorMsg = data.msg || "No se pudo cargar la campaña";
        else this.apply(data);
      } catch (e) {
        this.errorMsg = "No se pudo cargar la campaña";
      } finally {
        this.loading = false;
      }
    },
    onFileMobile(e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!f.type.startsWith("image/")) {
        this.errorMsg = "Selecciona un archivo de imagen";
        return;
      }
      this.fileMobile = f;
      this.localPreviewMobile = URL.createObjectURL(f);
    },
    removeMobile() {
      this.fileMobile = null;
      this.localPreviewMobile = "";
      this.form.bannerMobile = "";
    },
    onFile(e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (!f.type.startsWith("image/")) {
        this.errorMsg = "Selecciona un archivo de imagen";
        return;
      }
      this.file = f;
      this.localPreview = URL.createObjectURL(f);
    },
    async save() {
      this.errorMsg = "";
      this.okMsg = "";
      if (this.form.startDate > this.form.endDate) {
        this.errorMsg = "La fecha de inicio debe ser anterior o igual a la fecha de fin";
        return;
      }
      this.saving = true;
      try {
        const payload = { ...this.form, targets: { ...this.form.targets } };
        if (this.file) {
          const url = await lib.upload(this.file, this.file.name, "campaign_banner");
          if (!url || typeof url !== "string") throw new Error("upload failed");
          payload.banner = url;
        }
        if (this.fileMobile) {
          const urlM = await lib.upload(this.fileMobile, this.fileMobile.name, "campaign_banner");
          if (!urlM || typeof urlM !== "string") throw new Error("upload failed");
          payload.bannerMobile = urlM;
        }
        const { data } = await api.campaignParacas.POST(payload);
        if (data.error) {
          this.errorMsg = data.msg || "No se pudo guardar";
          return;
        }
        this.apply(data);
        this.file = null;
        this.localPreview = "";
        this.fileMobile = null;
        this.localPreviewMobile = "";
        this.okMsg = "Cambios guardados. Ya se reflejan en la pestaña del socio.";
      } catch (e) {
        console.error(e);
        this.errorMsg = "No se pudo guardar (revisa la imagen o la conexión)";
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.cp-admin { padding: 24px; max-width: 1200px; }
.cp-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.cp-grid { display: grid; grid-template-columns: 1.1fr 1fr; gap: 20px; align-items: start; }
.cp-preview {
  position: relative; border-radius: 12px; min-height: 200px; background: #0f1621 center/cover no-repeat;
  display: flex; align-items: center; padding: 20px 28px; overflow: hidden;
}
.cp-preview::before { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(10,14,22,.9), rgba(10,14,22,0) 70%); }
.cp-preview-text { position: relative; color: #fff; display: flex; flex-direction: column; gap: 4px; }
.cp-preview-text strong { font-size: 28px; color: #fff; }
.cp-preview-text span { font-size: 18px; }
.cp-mobile-wrap { display: flex; gap: 18px; align-items: flex-start; }
.cp-preview--mobile { flex: none; width: 200px; min-height: 175px; padding: 16px; align-items: flex-start; }
.cp-preview--mobile::before { background: linear-gradient(180deg, rgba(10,14,22,.85), rgba(10,14,22,.3)); }
.cp-preview--mobile .cp-preview-text strong { font-size: 18px; }
.cp-preview--mobile .cp-preview-text span { font-size: 12px; }
.cp-preview--mobile .cp-preview-text small { font-size: 10px; }
@media (max-width: 900px) { .cp-grid { grid-template-columns: 1fr; } }
</style>
