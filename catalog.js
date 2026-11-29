// El catálogo siempre viene de la API; una caída del servidor nunca carga datos ficticios.
const RAW_BASE = (import.meta.env?.VITE_API_URL || import.meta.env?.VITE_BACKEND_URL || "").replace(/\/$/, "");
const API_BASE = RAW_BASE.endsWith("/api") ? RAW_BASE : RAW_BASE + "/api";
const SERVER_BASE = API_BASE.replace(/\/api$/, "");

export const apiUrl = (path) => `${API_BASE}/${path.replace(/^\//, "")}`;

export function mediaUrl(value) {
  if (!value || typeof value !== "string") return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/images/")) return `${SERVER_BASE}${value}`;
  return "";
}

const regions = {
  Mexico: "mesoamerica", Guatemala: "mesoamerica", Belize: "mesoamerica",
  "Costa Rica": "centralAmerica", Honduras: "centralAmerica", Nicaragua: "centralAmerica",
  Panama: "centralAmerica", "El Salvador": "centralAmerica",
  Peru: "andes", Bolivia: "andes", Ecuador: "andes",
  Colombia: "northSouth", Brazil: "northSouth",
};

export function normalizePiece(object, lang = "es") {
  const unknown = lang === "en" ? "Not recorded" : "No registrado";
  return {
    id: String(object.id),
    title: object.titulo || unknown,
    culture: object.estilo_cultura || "Desconocida",
    country: object.pais || "Desconocido",
    region: regions[object.pais] || "unknown",
    material: object.material_original || object.material_tecnica || unknown,
    materialText: object.material_tecnica || unknown,
    year: object.year == null || object.year === "" || !Number.isFinite(Number(object.year)) ? null : Number(object.year),
    date: object.fecha || object.yearRaw || (lang === "en" ? "No confirmed date" : "Sin fecha confirmada"),
    place: object.lugar_origen || unknown,
    desc: object.descripcionCompleta || object.descripcion || "",
    size: object.dimensiones || unknown,
    inventory: object.numero_inventario || unknown,
    credits: object.creditos || "",
    author: object.autor || unknown,
    collection: object.coleccion_nombre || "",
    coleccionId: object.coleccion_id ?? null,
    museumUrl: object.urlMuseo || object.url_objeto || "",
    sourceUrl: object.commonsPageUrl || object.url || "",
    image: mediaUrl(object.localImage) || mediaUrl(object.url),
    thumbnail: mediaUrl(object.thumbnail) || mediaUrl(object.localImage) || mediaUrl(object.url),
    coordinates: object.coordinates,
  };
}

export async function loadCollections(lang, signal) {
  const response = await fetch(apiUrl(`colecciones?idioma=${encodeURIComponent(lang)}`), { signal });
  if (!response.ok) throw new Error(`API HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("La API no entregó las colecciones");
  return data;
}

export async function loadCatalog(lang, signal) {
  const response = await fetch(apiUrl(`objects?idioma=${encodeURIComponent(lang)}`), { signal });
  if (!response.ok) throw new Error(`API HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.archivos) || data.total !== data.archivos.length) {
    throw new Error("La API no entregó el catálogo completo");
  }
  return data.archivos.map((object) => normalizePiece(object, lang));
}

export const blockCenturies = {
  origins: ["000"],
  first: ["100", "200", "300", "400"],
  second: ["500", "600", "700", "800", "900"],
  third: ["1000", "1100", "1200"],
  fourth: ["1300", "1400", "1500"],
  undated: ["unknown"],
};

// Posiciones culturales aproximadas sobre la ilustración existente del continente.
const countryPins = {
  Mexico: [39, 35, 0, 0], Guatemala: [47, 39, 22, -25],
  "Costa Rica": [51, 42, -35, 25], Colombia: [61, 45, 35, -8],
  Ecuador: [54, 51, -36, 20], Peru: [57, 58, -16, 50],
  Bolivia: [66, 63, 36, 28], Brazil: [72, 53, 35, 0],
};

export function catalogPins(pieces) {
  return Object.entries(countryPins).flatMap(([country, [x, y, dx, dy]]) => {
    const matches = pieces.filter((p) => p.country === country);
    return matches.length ? [{ x, y, dx, dy, id: matches[0].id, count: matches.length }] : [];
  });
}
