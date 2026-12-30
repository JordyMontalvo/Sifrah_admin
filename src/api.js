import axios from "axios";

// Configuración para diferentes entornos (igual que la app)
const getBaseURL = () => {
    const isDevelopment = process.env.NODE_ENV === "development";
    // En dev usar siempre el proxy de vue.config.js (evita CORS y errores opacos)
    if (isDevelopment) {
        return "/api";
    }
    if (process.env.VUE_APP_SERVER) {
        return process.env.VUE_APP_SERVER + "/api";
    }
    return "https://api.serve-sifrah.xyz/api";
};

axios.defaults.baseURL = getBaseURL();

// --- Admin auth session handling ---
function getAdminSessionValue() {
    return localStorage.getItem("adminSession") || localStorage.getItem("sessionToken") || null;
}

axios.interceptors.request.use((config) => {
    const s = getAdminSessionValue();
    if (s) {
        config.headers = config.headers || {};
        // Estandar: Authorization Bearer
        config.headers.Authorization = `Bearer ${s}`;
    }
    return config;
});

axios.interceptors.response.use(
    (r) => r,
    (err) => {
        const status = err && err.response && err.response.status;
        const code = err && err.response && err.response.data && err.response.data.code;
        // Falta de permiso de una cuenta de equipo: la sesión sigue siendo válida
        if (status === 401 || (status === 403 && code !== "NO_PERMISSION")) {
            // Limpia sesión local para forzar re-login
            try {
                localStorage.removeItem("adminSession");
                localStorage.removeItem("adminAccount");
            } catch (_) {}
            if (window && window.location && window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }
        return Promise.reject(err);
    }
);

/** Evita `account=undefined` en la query (rompe filtros en algunos endpoints). */
function adminAccountQuery(account) {
    if (account === undefined || account === null || account === "") return "";
    return `&account=${encodeURIComponent(account)}`;
}

class API {
    constructor({
        users,
        Affiliations,
        Collects,
        OfficeCollects,
        Activations,
        products,
        kadex,
        closeds,
        promos,
        activationBanners,
        affiliationBanners,
        rankImages,
        promo,
        pay,
        wallet,
        Tree,
        offices,
        stock,
        reports,
        Plans,
        transaction,
        leadershipPredictions,
        aiPredictions,
        aiQualityPredictions,
        mlmApi,
        deliveryManagement,
        paymentMethods,
        paymentValidations,
        Periods,
        flyers,
        materials,
        audios,
        audioCategories,
        books,
        bookCategories,
        savingsCategories,
        rankHistory,
        generalPassword,
        socialLinks,
        adminAuth,
        agenda,
        reactivations,
        savingsRedemptions,
        accounts,
        packsCosts,
        orderCodes,
        notifications,
        operations,
        university,
    }) {
        Object.assign(this, arguments[0] || {});
        this.users = users;
        this.Affiliations = Affiliations;
        this.Collects = Collects;
        this.OfficeCollects = OfficeCollects;
        this.Activations = Activations;
        this.products = products;
        this.kadex = kadex;
        this.closeds = closeds;
        this.promos = promos;
        this.activationBanners = activationBanners;
        this.affiliationBanners = affiliationBanners;
        this.rankImages = rankImages;
        this.promo = promo;
        this.pay = pay;
        this.wallet = wallet;
        this.Tree = Tree;
        this.offices = offices;
        this.stock = stock;
        this.reports = reports;
        this.Plans = Plans;
        this.transaction = transaction;
        this.leadershipPredictions = leadershipPredictions;
        this.aiPredictions = aiPredictions;
        this.aiQualityPredictions = aiQualityPredictions;
        this.mlmApi = mlmApi;
        this.deliveryManagement = deliveryManagement;
        this.paymentMethods = paymentMethods;
        this.paymentValidations = paymentValidations;
        this.Periods = Periods;
        this.flyers = flyers;
        this.materials = materials;
        this.audios = audios;
        this.audioCategories = audioCategories;
        this.books = books;
        this.bookCategories = bookCategories;
        this.savingsCategories = savingsCategories;
        this.rankHistory = rankHistory;
        this.generalPassword = generalPassword;
        this.socialLinks = socialLinks;
        this.adminAuth = adminAuth;
        this.agenda = agenda;
        this.reactivations = reactivations;
        this.savingsRedemptions = savingsRedemptions;
        this.accounts = accounts;
        this.packsCosts = packsCosts;
        this.orderCodes = orderCodes;
        this.notifications = notifications;
        this.operations = operations;
        this.university = university;
    }
}

class Users {
    GET({ filter, page = 1, limit = 10, search, showAvailable, showVirtualBalance }) {
        // Añadir showAvailable y showVirtualBalance como parámetros
        const searchParam = search ? `&search=${search}` : "";
        const availableParam = showAvailable !== undefined
            ? `&showAvailable=${showAvailable}`
            : "";
        const virtualBalanceParam = showVirtualBalance !== undefined
            ? `&showVirtualBalance=${showVirtualBalance}`
            : "";
        return axios.get(
            `/admin/users?filter=${filter}&page=${page}&limit=${limit}${searchParam}${availableParam}${virtualBalanceParam}`
        );
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/users`, { action, id, data });
    }
} // Incluir el nuevo parámetro en la URL

class Affiliations {
    GET({ filter, account, page = 1, limit = 20, search }) {
        const searchParam = search ? `&search=${search}` : "";
        return axios.get(
            `/admin/affiliations?filter=${filter}&page=${page}&limit=${limit}${adminAccountQuery(account)}${searchParam}`
        );
    }
    POST(payload) {
        return axios.post(`/admin/affiliations`, payload);
    }
}

class Collects {
    GET({ filter, account, page = 1, limit = 20 }) {
        return axios.get(
            `/admin/collects?filter=${filter}&page=${page}&limit=${limit}${adminAccountQuery(account)}`
        );
    }
    POST({ action, id }) {
        return axios.post(`/admin/collects`, { action, id });
    }
}

class OfficeCollects {
    GET({ filter, account }) {
        return axios.get(
            `/admin/office-collects?filter=${filter}${adminAccountQuery(account)}`
        );
    }
    POST({ action, id }) {
        return axios.post(`/admin/office-collects`, { action, id });
    }
}

class StoreOrders {
    GET() {
        return axios.get(`/admin/store-orders`);
    }
}

// Libro de Reclamaciones
class Complaints {
    GET() {
        return axios.get(`/admin/complaints`);
    }
    one(id) {
        return axios.get(`/admin/complaints`, { params: { id } });
    }
    // Cambia el estado y guarda la respuesta ({ id, status, response, notify })
    update(payload) {
        return axios.post(`/admin/complaints`, { action: "update", ...payload });
    }
}

class Activations {
    GET({ filter, account, page = 1, limit = 20, search }) {
        const searchParam = search ? `&search=${search}` : "";
        return axios.get(
            `/admin/activations?filter=${filter}&page=${page}&limit=${limit}${adminAccountQuery(account)}${searchParam}`
        );
    }
    POST(payload) {
        return axios.post(`/admin/activations`, payload);
    }
}

class Products {
    GET() {
        return axios.get(`/admin/products`);
    }
    POST(data) {
        return axios.post(`/admin/products`, data);
    }
}

class Kadex {
    GET() {
        return axios.get(`/admin/kadex`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/kadex`, { action, id, data });
    }
}

class Closeds {
    GET() {
        return axios.get(`/admin/closeds`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/closeds`, { action, id, data });
    }
    downloadDatabaseBackup() {
        return axios.get(`/admin/database-backup`, {
            responseType: "blob",
            timeout: 600000,
        });
    }
}

class Promos {
    GET() {
        return axios.get(`/admin/promos`);
    }
    POST({ id, img, pos }) {
        return axios.post(`/admin/promos`, { id, img, pos });
    }
}

class ActivationBanners {
    GET() {
        return axios.get(`/admin/activation-banners`);
    }
    POST({ id, img, position, url }) {
        return axios.post(`/admin/activation-banners`, { id, img, position, url });
    }
}
class AffiliationBanners {
    GET() {
        return axios.get(`/admin/affiliation-banners`);
    }
    POST({ id, img, position }) {
        return axios.post(`/admin/affiliation-banners`, { id, img, position });
    }
}

class CampaignParacas {
    GET() {
        return axios.get(`/admin/campaign-paracas`);
    }
    POST(data) {
        return axios.post(`/admin/campaign-paracas`, data);
    }
    qualified() {
        return axios.get(`/admin/campaign-paracas-qualified`);
    }
}

class RankImages {
    GET() {
        return axios.get(`/admin/rank-images`);
    }
    POST({ id, img, position }) {
        return axios.post(`/admin/rank-images`, { id, img, position });
    }
}
class Promo {
    POST({ type, action, data }) {
        // console.log({ type, action, data })
        return axios.post(`/admin/promo`, { type, action, data });
    }
}

class Pay {
    GET() {
        return axios.get(`/admin/pay`);
    }
    POST({ dni, amount, desc, period_key }) {
        return axios.post(`/admin/pay`, { dni, amount, desc, period_key });
    }
}

class Wallet {
    GET() {
        return axios.get(`/admin/wallet`);
    }
}

class Tree {
    GET() {
        return axios.get(`/admin/tree`);
    }
    POST({ to, from }) {
        return axios.post(`/admin/tree`, { to, from });
    }
}

class Stock {
    GET({ id }) {
        return axios.get(`/admin/stock?id=${id}`);
    }
    POST({ id, amount }) {
        return axios.post(`/admin/stock`, { id, amount });
    }
}

class Offices {
    GET() {
        return axios.get(`/admin/offices`);
    }
    POST({ id, products, office }) {
        return axios.post(`/admin/offices`, { id, products, office });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/offices`, { data: { id } });
    }
    PATCH({ id, action }) {
        return axios.patch(`/admin/offices`, { id, action });
    }
}
class Reports {
    GET({ filter }) {
        return axios.get(`/admin/reports?filter=${filter}`);
    }
    POST({ id, products, office }) {
        return axios.post(`/admin/reports`, { id, products, office });
    }
}

class Plans {
    GET() {
        return axios.get(`/admin/plans`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/plans`, { action, id, data });
    }
}

class Transaction {
    GET(filter, account, page = 1, limit = 20, search) {
        const searchParam = search ? `&search=${search}` : "";
        return axios.get(
            `/admin/trans?filter=${filter}&page=${page}&limit=${limit}${adminAccountQuery(account)}${searchParam}`
        );
    }
    POST({ action, id, data }) {
        return axios.post("/admin/trans", { action, id, data });
    }
}

class LeadershipPredictions {
    GET({ page = 1, limit = 20, filter = 'all', search = '' }) {
        const filterParam = filter !== 'all' ? `&filter=${filter}` : '';
        const searchParam = search ? `&search=${search}` : '';
        return axios.get(
            `/admin/leadership-predictions?page=${page}&limit=${limit}${filterParam}${searchParam}`
        );
    }

    POST({ action, user_id }) {
        return axios.post(`/admin/leadership-predictions-update`, { action, user_id });
    }
}

class AIPredictions {
    GET({ page = 1, limit = 20, filter = 'all', search = '' }) {
        const filterParam = filter !== 'all' ? `&filter=${filter}` : '';
        const searchParam = search ? `&search=${search}` : '';
        return axios.get(
            `/admin/ai-leadership-predictions?page=${page}&limit=${limit}${filterParam}${searchParam}`
        );
    }

    POST({ action, user_id }) {
        return axios.post(`/admin/ai-leadership-predictions-update`, { action, user_id });
    }
}

class MLMApi {
    GET(endpoint, params = {}) {
        const queryString = Object.keys(params).length > 0
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return axios.get(`/mlm-api/${endpoint}${queryString}`);
    }

    POST(endpoint, data = {}) {
        return axios.post(`/mlm-api/${endpoint}`, data);
    }
}

class AIQualityPredictions {
    GET(params = {}) {
        const queryString = Object.keys(params).length > 0
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return axios.get(`/admin/ai-leadership-predictions-quality${queryString}`);
    }

    POST(data = {}) {
        return axios.post(`/admin/ai-leadership-predictions-quality`, data);
    }
}

class DeliveryManagement {
    GET(params = {}) {
        const queryString = Object.keys(params).length > 0
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return axios.get(`/admin/delivery-management${queryString}`);
    }

    POST(data = {}, params = {}) {
        const queryString = Object.keys(params).length > 0
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return axios.post(`/admin/delivery-management${queryString}`, data);
    }

    PUT(data = {}, params = {}) {
        const queryString = Object.keys(params).length > 0
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return axios.put(`/admin/delivery-management${queryString}`, data);
    }

    DELETE(params = {}) {
        const queryString = Object.keys(params).length > 0
            ? '?' + new URLSearchParams(params).toString()
            : '';
        return axios.delete(`/admin/delivery-management${queryString}`);
    }
}

class PaymentMethods {
    GET() {
        return axios.get(`/admin/payment-methods`);
    }

    POST({ paymentMethod }) {
        return axios.post(`/admin/payment-methods`, { paymentMethod });
    }

    PUT({ id, paymentMethod }) {
        return axios.put(`/admin/payment-methods`, { id, paymentMethod });
    }

    PATCH({ id, action }) {
        return axios.patch(`/admin/payment-methods`, { id, action });
    }

    DELETE({ id }) {
        return axios.delete(`/admin/payment-methods`, { data: { id } });
    }
}

class PaymentValidations {
    GET({ filter = "pending", kind = "all" } = {}) {
        // Evita respuestas cacheadas en producción (CDN/proxy) después de aprobar/rechazar
        const ts = Date.now();
        return axios.get(`/admin/payment-validations?filter=${filter}&kind=${kind}&_ts=${ts}`);
    }
    POST({ action, id, kind }) {
        return axios.post(`/admin/payment-validations`, { action, id, kind });
    }
}

class Periods {
    GET() {
        return axios.get(`/admin/periods`);
    }
    POST({ action, key, year, month, createdAt, closedAt }) {
        return axios.post(`/admin/periods`, { action, key, year, month, createdAt, closedAt });
    }
}

class Flyers {
    GET() {
        return axios.get(`/admin/flyers`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/flyers`, { action, id, data });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/flyers`, { data: { id } });
    }
}

class Materials {
    GET() {
        return axios.get(`/admin/materials`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/materials`, { action, id, data });
    }
}

class Audios {
    GET() {
        return axios.get(`/admin/audios`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/audios`, { action, id, data });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/audios`, { data: { id } });
    }
}

class Broadcasts {
    GET() {
        return axios.get(`/admin/broadcasts`);
    }
    // action: 'add' | 'edit' | 'delete' | 'setStatus'
    POST({ action, id, status, data }) {
        return axios.post(`/admin/broadcasts`, { action, id, status, data });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/broadcasts`, { data: { id } });
    }
}

class AudioCategories {
    GET() {
        return axios.get(`/admin/audio-categories`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/audio-categories`, { action, id, data });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/audio-categories`, { data: { id } });
    }
}

class Books {
    GET() {
        return axios.get(`/admin/books`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/books`, { action, id, data });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/books`, { data: { id } });
    }
    GET_CONFIG() {
        return axios.get(`/admin/config`);
    }
    POST_CONFIG(data) {
        return axios.post(`/admin/config`, data);
    }
}

class BookCategories {
    GET() {
        return axios.get(`/admin/book-categories`);
    }
    POST({ action, id, data }) {
        return axios.post(`/admin/book-categories`, { action, id, data });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/book-categories`, { data: { id } });
    }
}

class SavingsCategories {
    GET() {
        return axios.get(`/admin/savings-categories`);
    }
    POST({ action, id, data, active, hidden }) {
        return axios.post(`/admin/savings-categories`, { action, id, data, active, hidden });
    }
    DELETE({ id }) {
        return axios.delete(`/admin/savings-categories`, { data: { id } });
    }
}

class RankHistory {
    GET({ page = 1, limit = 20, search = "" } = {}) {
        const searchParam = search ? `&search=${encodeURIComponent(search)}` : "";
        return axios.get(`/admin/rank-history?page=${page}&limit=${limit}${searchParam}`);
    }
}

class GeneralPassword {
    GET() {
        return axios.get(`/admin/general-password`);
    }
    POST({ newPassword }) {
        return axios.post(`/admin/general-password`, { newPassword });
    }
}

class SocialLinks {
    GET() {
        return axios.get(`/admin/social-links`);
    }
    POST({ facebook, youtube, tiktok, whatsapp }) {
        return axios.post(`/admin/social-links`, { facebook, youtube, tiktok, whatsapp });
    }
}

class NotificationsAPI {
    POST(payload) {
        return axios.post(`/notifications/send`, payload);
    }
}

class AdminAuth {
    login({ emailOrDni, password }) {
        return axios.post(`/admin/auth/login`, { emailOrDni, password });
    }
    me() {
        return axios.get(`/admin/auth/me`);
    }
    logout() {
        return axios.post(`/admin/auth/logout`, {});
    }
    revokeSession({ session }) {
        return axios.post(`/admin/sessions`, { action: "revoke", session });
    }
    revokeSessions({ sessions }) {
        return axios.post(`/admin/sessions`, { action: "revoke_many", sessions });
    }
    changePassword({ oldPassword, newPassword, revokeOthers = true }) {
        return axios.post(`/admin/auth/change-password`, { oldPassword, newPassword, revokeOthers });
    }
    sessions({ limit = 800, kind } = {}) {
        const kindParam = kind ? `&kind=${encodeURIComponent(kind)}` : "";
        // Solo query _ts: evita preflight CORS por cabeceras Cache-Control/Pragma en GET cross-origin.
        const ts = Date.now();
        return axios.get(`/admin/sessions?limit=${encodeURIComponent(limit)}${kindParam}&_ts=${ts}`);
    }
}

class Agenda {
    GET() {
        return axios.get(`/admin/agenda`);
    }
    POST({ action, event, id }) {
        return axios.post(`/admin/agenda`, { action, event, id });
    }
}

class Reactivations {
    GET({ page = 1, limit = 20, status = "pending" } = {}) {
        return axios.get(`/admin/reactivations?page=${page}&limit=${limit}&status=${status}`);
    }
    POST({ action, request_id, admin_id, new_sponsor_code }) {
        return axios.post(`/admin/reactivations`, { action, request_id, admin_id, new_sponsor_code });
    }
}

// Gestión de pedidos: afiliaciones, recompras, canjes y tienda en una sola vista
class Orders {
    GET(params) {
        return axios.get(`/admin/orders`, { params });
    }
    detail(id, kind, area) {
        return axios.get(`/admin/orders`, { params: { id, kind, area } });
    }
    analytics(filters) {
        return axios.get(`/admin/orders`, { params: { ...filters, report: "analytics" } });
    }
    healerLogs(filters) {
        return axios.get(`/admin/orders`, { params: { ...filters, report: "healer" } });
    }
    promotionSales(params) {
        return axios.get(`/admin/orders`, { params: { ...params, area: "comercial", report: "promotion_sales" } });
    }
    promotions(params) {
        return axios.get(`/admin/orders`, { params: { ...params, area: "comercial", report: "promotions" } });
    }
    POST(payload) {
        return axios.post(`/admin/orders`, payload);
    }
}

class Accounts {
    GET() {
        return axios.get(`/admin/accounts`);
    }
    POST(payload) {
        return axios.post(`/admin/accounts`, payload);
    }
}

class PacksCosts {
    GET() {
        return axios.get(`/admin/packs-costs`);
    }
    POST(payload) {
        return axios.post(`/admin/packs-costs`, payload);
    }
}

class OrderCodes {
    GET() {
        return axios.get(`/admin/order-codes`);
    }
    POST(payload) {
        return axios.post(`/admin/order-codes`, payload);
    }
}

class SavingsRedemptions {
    GET({ filter = "all", page = 1, limit = 20, search = "" } = {}) {
        const searchParam = search ? `&search=${encodeURIComponent(search)}` : "";
        return axios.get(
            `/admin/savings-redemptions?filter=${filter}&page=${page}&limit=${limit}${searchParam}`
        );
    }
    POST({ action, id }) {
        return axios.post(`/admin/savings-redemptions`, { action, id });
    }
}

class Operations {
    impersonate({ dni, path = "dashboard", office_id = "central" }) {
        return axios.post(`/admin/operations-impersonate`, { dni, path, office_id });
    }
}

class University {
    GET() {
        return axios.get(`/admin/university`);
    }
    POST(payload) {
        return axios.post(`/admin/university`, payload);
    }
}

class Legal {
    GET() {
        return axios.get(`/admin/legal`);
    }
    POST(payload) {
        return axios.post(`/admin/legal`, payload);
    }
}

class Popups {
    GET() {
        return axios.get(`/admin/popups`);
    }
    POST(payload) {
        return axios.post(`/admin/popups`, payload);
    }
}

export default new API({
    university: new University(),
    campaignParacas: new CampaignParacas(),
    legal: new Legal(),
    popups: new Popups(),
    users: new Users(),
    Affiliations: new Affiliations(),
    Collects: new Collects(),
    OfficeCollects: new OfficeCollects(),
    Activations: new Activations(),
    storeOrders: new StoreOrders(),
    complaints: new Complaints(),
    products: new Products(),
    kadex: new Kadex(),
    closeds: new Closeds(),
    promos: new Promos(),
    activationBanners: new ActivationBanners(),
    affiliationBanners: new AffiliationBanners(),
    rankImages: new RankImages(),
    promo: new Promo(),
    pay: new Pay(),
    wallet: new Wallet(),
    Tree: new Tree(),
    offices: new Offices(),
    stock: new Stock(),
    reports: new Reports(),
    Plans: new Plans(),
    transaction: new Transaction(),
    leadershipPredictions: new LeadershipPredictions(),
    aiPredictions: new AIPredictions(),
    aiQualityPredictions: new AIQualityPredictions(),
    mlmApi: new MLMApi(),
    deliveryManagement: new DeliveryManagement(),
    paymentMethods: new PaymentMethods(),
    paymentValidations: new PaymentValidations(),
    Periods: new Periods(),
    flyers: new Flyers(),
    materials: new Materials(),
    audios: new Audios(),
    broadcasts: new Broadcasts(),
    audioCategories: new AudioCategories(),
    books: new Books(),
    bookCategories: new BookCategories(),
    savingsCategories: new SavingsCategories(),
    rankHistory: new RankHistory(),
    generalPassword: new GeneralPassword(),
    socialLinks: new SocialLinks(),
    adminAuth: new AdminAuth(),
    agenda: new Agenda(),
    reactivations: new Reactivations(),
    savingsRedemptions: new SavingsRedemptions(),
    orders: new Orders(),
    accounts: new Accounts(),
    packsCosts: new PacksCosts(),
    orderCodes: new OrderCodes(),
    operations: new Operations(),
    notifications: new NotificationsAPI(),
});