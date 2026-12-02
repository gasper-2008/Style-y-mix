// js/services/products.service.js
import { API_CONFIG } from "../config/api.config.js";

export const parsePrice = (val) => {
    if (typeof val === "number") return Number.isFinite(val) ? val : 0;
    if (!val) return 0;
    const cleaned = String(val).replace(/[^\d.-]/g, "");
    const num = parseFloat(cleaned);
    return Number.isFinite(num) ? num : 0;
};

const getAssetsBaseUrl = () => {
    const explicitAssets = String(API_CONFIG.ASSETS_URL || "").trim();
    if (explicitAssets) {
        return explicitAssets.replace(/\/+$/, "");
    }
    const apiBase = String(API_CONFIG.BASE_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
    return apiBase.endsWith("/api") ? apiBase.slice(0, -4) : apiBase;
};

/**
 * Construye la URL final apuntando al servidor Node.js si viene ruta relativa.
 */
export const resolveImageUrl = (imgPath, fallback = "") => {
    const raw = (imgPath || fallback || "").toString().trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw) || raw.startsWith("data:")) {
        return raw;
    }
    const cleanBase = getAssetsBaseUrl();
    const cleanPath = raw.replace(/^\/+/, "");
    return `${cleanBase}/${cleanPath}`;
};

const parseListField = (val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string" && val.trim()) {
        try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed;
        } catch {
            return val.split(/[\s,]+/).filter(Boolean);
        }
    }
    return [];
};

const mapDbProductToUi = (row) => {
    const price = parsePrice(row.price ?? row.precio ?? row.defaultPrice ?? 0);
    const mainImg = resolveImageUrl(row.image ?? row.imagen ?? row.imagen_url);

    const rawCategories = parseListField(
        row.categories ?? row.categorias ?? row.categoria ?? row.category
    );
    const categories = rawCategories
        .map((c) => String(c).toLowerCase().trim())
        .filter(Boolean);

    const shades = parseListField(row.shades ?? row.tonos).map((s, i) => ({
        id: s.id ?? `shade-${i}`,
        name: s.name ?? s.nombre ?? `Tono ${i + 1}`,
        hex: s.hex ?? s.color_hex ?? "#cccccc",
        img: resolveImageUrl(s.img ?? s.imagen ?? s.image, mainImg),
        price: s.price ?? s.precio ?? price
    }));

    const sizes = parseListField(row.sizes ?? row.modelos ?? row.tamanos).map((m, i) => ({
        id: m.id ?? `size-${i}`,
        name: m.name ?? m.nombre ?? `Modelo ${i + 1}`,
        img: resolveImageUrl(m.img ?? m.imagen ?? m.image, mainImg),
        price: m.price ?? m.precio ?? price
    }));

    return {
        id: String(row.id ?? row.id_producto),
        name: row.name ?? row.nombre ?? "Producto sin nombre",
        brand: row.brand ?? row.marca ?? "STYLE & MIX",
        description: row.description ?? row.descripcion ?? "",
        price,
        defaultPrice: `S/ ${price.toFixed(2)}`,
        oldPrice: row.oldPrice ?? row.precio_anterior ?? "",
        image: mainImg,
        categories,
        badge: row.badge ?? row.etiqueta ?? "",
        featured: Boolean(row.featured ?? row.destacado ?? false),
        shades,
        sizes
    };
};

let productsCache = null;

export async function getProducts({ forceRefresh = false } = {}) {
    if (productsCache && !forceRefresh) {
        return productsCache;
    }

    const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTOS}`;
    const response = await fetch(url, {
        method: "GET",
        headers: { "Accept": "application/json" }
    });

    if (!response.ok) {
        throw new Error(`Error al consultar ${url} (HTTP ${response.status})`);
    }

    const payload = await response.json();
    const rows = Array.isArray(payload)
        ? payload
        : (payload.data ?? payload.productos ?? payload.products ?? []);

    if (!Array.isArray(rows)) {
        throw new Error("La respuesta de Node.js no contiene una lista de productos válida.");
    }

    productsCache = rows.map(mapDbProductToUi);
    return productsCache;
}

export function clearProductsCache() {
    productsCache = null;
}