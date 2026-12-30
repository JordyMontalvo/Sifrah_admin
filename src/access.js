// Permisos de la cuenta que ingresó. Solo ordenan lo que se muestra: el
// servidor vuelve a comprobar cada consulta y cada acción.

const FULL = { full: true, areas: ["comercial", "finanzas", "despachos"], offices: ["all"], management: true };

export function currentAccess() {
  try {
    const account = JSON.parse(localStorage.getItem("adminAccount") || "null");
    // Una sesión iniciada antes de este cambio es de un administrador completo
    return (account && account.access) || FULL;
  } catch (_) {
    return FULL;
  }
}

/** Páginas que puede abrir una cuenta de equipo. */
export function canOpen(route, access = currentAccess()) {
  if (access.full || route.path === "/logout" || route.path === "/change-password" || route.path === "/login") return true;
  if (route.path === "/catalogo/historial-promociones") return access.areas.includes("comercial");
  const area = route.params.area || route.query.area;
  if (route.path === "/reports" || route.path === "/auto-healer-logs" || route.params.area) return access.areas.includes(area);
  return false;
}

/** Abre un pedido en Gestión de pedidos, en el área donde se realiza la acción. */
export const orderRoute = (area, kind, id) => ({ path: `/gestion-pedidos/${area}`, query: { pedido: id, tipo: kind } });

// Analytics y Logs reciben los filtros de la vista. El texto buscado puede ser
// un nombre o un DNI: se pasa por sessionStorage y no por la dirección.
const SEARCH_KEY = "ordersSearch";

export function viewQuery(area, filters) {
  const { search, ...rest } = filters;
  const query = { area };
  Object.keys(rest).forEach((k) => { if (rest[k]) query[k] = rest[k]; });
  if (search && search.trim()) {
    sessionStorage.setItem(SEARCH_KEY, search.trim());
    query.busqueda = "1";
  }
  return query;
}

/** Filtros de cada área: duran hasta cerrar la pestaña o la sesión. */
const FILTERS_KEY = "ordersFilters";

function savedFilters() {
  try {
    return JSON.parse(sessionStorage.getItem(FILTERS_KEY)) || {};
  } catch (_) {
    return {};
  }
}

export const recallFilters = (view) => savedFilters()[view] || {};
export const rememberFilters = (view, value) => sessionStorage.setItem(FILTERS_KEY, JSON.stringify({ ...savedFilters(), [view]: value }));
/** Pueden incluir un nombre o un DNI: no pasan a la siguiente persona que ingrese. */
export function forgetFilters() {
  sessionStorage.removeItem(FILTERS_KEY);
  sessionStorage.removeItem(SEARCH_KEY);
}

export function viewFilters(query) {
  const { busqueda, ...filters } = query;
  return busqueda ? { ...filters, search: sessionStorage.getItem(SEARCH_KEY) || "" } : filters;
}
