import Vue from "vue";
import Router from "vue-router";

import Login from "./views/Login.vue";
import Sucursal from "./views/Sucursal.vue";
import Logout from "./views/Logout.vue";
import Dashboard from "./views/Dashboard.vue";
import Users from "./views/Users.vue";
import Affiliations from "./views/Affiliations.vue";
import Collects from "./views/Collects.vue";
import OfficeCollects from "./views/OfficeCollects.vue";
import Activations from "./views/Activations.vue";
// import Promos       from './views/Promos.vue'
import Banner from "./views/Banner.vue";
import CampaignParacas from "./views/CampaignParacas.vue";
import Tree from "./views/Tree.vue";
import MLMTree from "./views/MLMTree.vue";
import Stock from "./views/Stock.vue";
import Offices from "./views/Offices.vue";
import Operations from "./views/Operations.vue";
import Pay from "./views/Pay.vue";
import Wallet from "./views/Wallet.vue";
import Products from "./views/Products.vue";
import Plans from "./views/Plans.vue";
import Kadex from "./views/Kadex.vue";
import Closed from "./views/Closed.vue";
import Reports from "./views/Reports.vue";
import Transaction from "./views/Trans.vue";
import LeadershipPredictions from "./views/LeadershipPredictions.vue";
import AIPredictions from "./views/AIPredictions.vue";
import AIQualityPredictions from "./views/AIQualityPredictions.vue";
import DeliveryManagement from "./views/DeliveryManagement.vue";
import PaymentMethods from "./views/PaymentMethods.vue";
import DashboardConfig from "./views/DashboardConfig.vue";
import GeneralPassword from "./views/GeneralPassword.vue";
import SocialLinks from "./views/SocialLinks.vue";
import Flyers from "./views/Flyers.vue";
import Periods from "./views/Periods.vue";
import Materials from "./views/Materials.vue";
import University from "./views/University.vue";
import LegalDocuments from "./views/LegalDocuments.vue";
import LibroReclamaciones from "./views/LibroReclamaciones.vue";
import Popups from "./views/Popups.vue";
import PopupWelcome from "./views/PopupWelcome.vue";
import Audios from "./views/Audios.vue";
import Broadcasts from "./views/Broadcasts.vue";
import Books from "./views/Books.vue";
import RankHistorySummary from "./views/RankHistorySummary.vue";
import ValidacionVouchers from "./views/ValidacionVouchers.vue";
import StoreOrders from "./views/StoreOrders.vue";
import Agenda from "./views/Agenda.vue";
import ChangePassword from "./views/ChangePassword.vue";
import Sessions from "./views/Sessions.vue";
import BonusReports from "./views/BonusReports.vue";
import Reactivations from "./views/Reactivations.vue";
import SavingsRedemptions from "./views/SavingsRedemptions.vue";
import SavingsCategories from "./views/SavingsCategories.vue";
import BlockedEliminated from "./views/BlockedEliminated.vue";
import AutoHealerLogs from "./views/AutoHealerLogs.vue";
import Notifications from "./views/Notifications.vue";
import OrdersManagement from "./views/OrdersManagement.vue";
import StaffAccounts from "./views/StaffAccounts.vue";
import PacksCosts from "./views/PacksCosts.vue";
import PromotionHistory from "./views/PromotionHistory.vue";
import OrderCodes from "./views/OrderCodes.vue";
import { canOpen, currentAccess, forgetFilters } from "./access";
// import Reports      from './views/Reports.vue'

Vue.use(Router);

const routes = [
  {
    path: "*",
    redirect: "/dashboard",
  },
  {
    path: "/",
    redirect: "/dashboard",
  },
  {
    path: "/login",
    component: Login,
    meta: { requiresNoAuth: true },
  },
  {
    path: "/dashboard",
    component: Dashboard,
    meta: { requiresAuth: true },
  },
  {
    path: "/notifications",
    component: Notifications,
    meta: { requiresAuth: true, title: "Notificaciones Push" },
  },
  {
    path: "/trans",
    component: Transaction,
    meta: { requiresAuth: true },
  },
  {
    path: "/sucursal",
    component: Sucursal,
    meta: { requiresNoAuth: true },
  },
  {
    path: "/logout",
    component: Logout,
  },
  {
    path: "/change-password",
    component: ChangePassword,
    meta: { requiresAuth: true, title: "Cambiar contraseña" },
  },
  {
    path: "/sessions",
    component: Sessions,
    meta: { requiresAuth: true, title: "Sesiones" },
  },
  {
    path: "/users/:filter",
    component: Users,
    meta: { requiresAuth: true },
  },
  {
    path: "/blocked-eliminated",
    component: BlockedEliminated,
    meta: { requiresAuth: true, title: "Bloqueados y Eliminados" },
  },
  {
    path: "/reactivations",
    component: Reactivations,
    meta: { requiresAuth: true, title: "Reactivaciones" },
  },
  {
    path: "/affiliations/:filter",
    component: Affiliations,
    meta: { requiresAuth: true },
  },
  {
    path: "/collects/:filter",
    component: Collects,
    meta: { requiresAuth: true },
  },
  {
    path: "/office-collects/:filter",
    component: OfficeCollects,
    meta: { requiresAuth: true },
  },
  {
    path: "/activations/:filter",
    component: Activations,
    meta: { requiresAuth: true },
  },
  {
    path: "/savings-redemptions/:filter?",
    component: SavingsRedemptions,
    meta: { requiresAuth: true, title: "Canjes Bono Ahorro" },
  },
  // {
  //   path: '/promotions/:filter',
  //   path: '/promotions',
  //   component: Promos,
  //   meta: { requiresAuth: true }
  // },
  {
    path: "/campaign-paracas",
    component: CampaignParacas,
    meta: { requiresAuth: true },
  },
  {
    path: "/banner",
    component: Banner,
    meta: { requiresAuth: true },
  },
  {
    path: "/tree",
    component: Tree,
    meta: { requiresAuth: true },
  },
  {
    path: "/mlm-tree",
    component: MLMTree,
    meta: { requiresAuth: true },
  },
  {
    path: "/stock",
    component: Stock,
    meta: { requiresAuth: true },
  },
  {
    path: "/offices",
    component: Offices,
    meta: { requiresAuth: true },
  },

  {
    path: "/operations/:filter?",
    component: Operations,
    meta: { requiresAuth: true },
  },
  {
    path: "/pay",
    component: Pay,
    meta: { requiresAuth: true },
  },
  {
    path: "/wallet",
    component: Wallet,
    meta: { requiresAuth: true },
  },
  {
    path: "/products",
    component: Products,
    meta: { requiresAuth: true },
  },
  {
    path: "/savings-categories",
    component: SavingsCategories,
    meta: { requiresAuth: true },
  },
  {
    path: "/plans",
    component: Plans,
    meta: { requiresAuth: true },
  },
  {
    path: "/kadex",
    component: Kadex,
    meta: { requiresAuth: true },
  },
  {
    path: "/closed",
    component: Closed,
    meta: { requiresAuth: true },
  },
  {
    path: "/reports",
    component: Reports,
    meta: { requiresAuth: true },
  },
  {
    path: "/bonus-reports",
    component: BonusReports,
    meta: { requiresAuth: true },
  },
  {
    path: "/leadership-predictions",
    component: LeadershipPredictions,
    meta: { requiresAuth: true },
  },
  {
    path: "/ai-predictions",
    component: AIPredictions,
    meta: { requiresAuth: true },
  },
  {
    path: "/ai-quality-predictions",
    component: AIQualityPredictions,
    meta: { requiresAuth: true },
  },
  {
    path: "/delivery-management",
    component: DeliveryManagement,
    meta: { requiresAuth: true },
  },
  {
    path: "/payment-methods",
    component: PaymentMethods,
    meta: { requiresAuth: true },
  },
  {
    path: "/periods",
    component: Periods,
    meta: { requiresAuth: true },
  },
  {
    path: "/dashboard-config",
    component: DashboardConfig,
    meta: { requiresAuth: true },
  },
  {
    path: "/general-password",
    component: GeneralPassword,
    meta: { requiresAuth: true, title: "CLAVE MAESTRA" },
  },
  {
    path: "/social-links",
    component: SocialLinks,
    meta: { requiresAuth: true, title: "Redes sociales" },
  },
  {
    path: "/flyers",
    component: Flyers,
    meta: { requiresAuth: true },
  },
  {
    path: "/materials",
    component: Materials,
    meta: { requiresAuth: true },
  },
  {
    path: "/university",
    component: University,
    meta: { requiresAuth: true, title: "Universidad SIFRAH" },
  },
  {
    path: "/legal",
    component: LegalDocuments,
    meta: { requiresAuth: true, title: "Documentos legales" },
  },
  {
    path: "/libro-de-reclamaciones",
    component: LibroReclamaciones,
    meta: { requiresAuth: true, title: "Libro de Reclamaciones" },
  },
  {
    path: "/popups",
    component: Popups,
    meta: { requiresAuth: true, title: "Pop-ups" },
  },
  {
    path: "/popups/welcome",
    component: PopupWelcome,
    meta: { requiresAuth: true, title: "Bienvenida post afiliación" },
  },
  {
    path: "/audios",
    component: Audios,
    meta: { requiresAuth: true },
  },
  {
    path: "/audio-en-vivo",
    component: Broadcasts,
    meta: { requiresAuth: true },
  },
  {
    path: "/books",
    component: Books,
    meta: { requiresAuth: true },
  },
  {
    path: "/rank-history-summary",
    component: RankHistorySummary,
    meta: { requiresAuth: true },
  },
  {
    path: "/gestion-pedidos",
    redirect: "/gestion-pedidos/comercial",
  },
  {
    path: "/gestion-pedidos/accesos",
    component: StaffAccounts,
    meta: { requiresAuth: true, title: "Accesos del equipo" },
  },
  {
    path: "/gestion-pedidos/packs-y-costos",
    component: PacksCosts,
    meta: { requiresAuth: true, title: "Packs y costos" },
  },
  {
    path: "/gestion-pedidos/codigos",
    component: OrderCodes,
    meta: { requiresAuth: true, title: "Códigos de pedido" },
  },
  {
    path: "/catalogo/historial-promociones",
    component: PromotionHistory,
    meta: { requiresAuth: true, title: "Historial de promociones" },
  },
  {
    path: "/gestion-pedidos/:area(comercial|finanzas|despachos)",
    component: OrdersManagement,
    meta: { requiresAuth: true, title: "Gestión de pedidos" },
  },
  {
    path: "/tienda",
    component: StoreOrders,
    meta: { requiresAuth: true, title: "Tienda" },
  },
  {
    path: "/validacion-vouchers",
    component: ValidacionVouchers,
    meta: { requiresAuth: true },
  },
  {
    path: "/agenda",
    component: Agenda,
    meta: { requiresAuth: true },
  },
  {
    path: "/auto-healer-logs",
    component: AutoHealerLogs,
    meta: { requiresAuth: true, title: "Logs del Auto-Sanador" },
  },
];

const router = new Router({
  mode: "history",
  base: process.env.BASE_URL,
  routes,
});

const DEFAULT_DOCUMENT_TITLE = "Sifrah Admin";

router.beforeEach((to, from, next) => {
  const requiresNoAuth = to.matched.some(
    (record) => record.meta.requiresNoAuth
  );
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);

  const session = localStorage.getItem("adminSession");

  if (to.path === "/login" || to.path === "/logout") forgetFilters();

  // Una cuenta de equipo solo abre sus áreas de Gestión de pedidos
  if (session && !canOpen(to)) {
    return next({ path: `/gestion-pedidos/${currentAccess().areas[0]}` });
  }

  if (requiresNoAuth && session) {
    next({ path: "/dashboard" });
  }
  if (requiresAuth && !session) {
    next({ path: "/login" });
  }

  next();
});

router.afterEach((to) => {
  const leaf = to.matched[to.matched.length - 1];
  if (leaf && leaf.meta && leaf.meta.title) {
    document.title = leaf.meta.title;
  } else {
    document.title = DEFAULT_DOCUMENT_TITLE;
  }
});

export default router;
