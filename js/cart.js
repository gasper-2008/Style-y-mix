// js/cart.js
import { API_CONFIG } from "./config/api.config.js";

const CART_TOKEN_KEY = "style_mix_cart_token";
const LINKED_CLIENT_KEY = "style_mix_linked_client";
let cartCache = [];

const getCartBaseUrl = () => {
    const base = String(API_CONFIG.BASE_URL || "").replace(/\/+$/, "");
    const endpoint = API_CONFIG.ENDPOINTS?.CARRITO || "/carrito";
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

    if (base.endsWith("/api") && cleanEndpoint.startsWith("/api/")) {
        return `${base}${cleanEndpoint.slice(4)}`;
    }
    return `${base}${cleanEndpoint}`;
};

export const getCartToken = () => {
    let token = sessionStorage.getItem(CART_TOKEN_KEY) || localStorage.getItem(CART_TOKEN_KEY);
    if (!token) {
        token = crypto?.randomUUID?.() || `sm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(CART_TOKEN_KEY, token);
    }
    return token;
};

export const rotateCartToken = () => {
    const nuevoToken =
        crypto?.randomUUID?.() || `sm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CART_TOKEN_KEY, nuevoToken);
    sessionStorage.removeItem(CART_TOKEN_KEY);
    return nuevoToken;
};

export const getLinkedClient = () => {
    try {
        const raw = localStorage.getItem(LINKED_CLIENT_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

export const setLinkedClient = (cliente) => {
    if (cliente?.idCliente) {
        localStorage.setItem(LINKED_CLIENT_KEY, JSON.stringify(cliente));
    } else {
        localStorage.removeItem(LINKED_CLIENT_KEY);
    }
    window.dispatchEvent(new CustomEvent("cart:client-updated", { detail: cliente || null }));
};

const headersWithToken = () => {
    const cliente = getLinkedClient();
    const headers = {
        "Content-Type": "application/json",
        "x-cart-token": getCartToken()
    };
    if (cliente?.idCliente) {
        headers["x-client-id"] = String(cliente.idCliente);
    }
    return headers;
};

const applyServerCart = (data) => {
    cartCache = Array.isArray(data?.items) ? data.items : [];
    if (data?.cliente?.idCliente) {
        setLinkedClient(data.cliente);
    }
    updateCartBadge();
    window.dispatchEvent(new CustomEvent("cart:updated", { detail: data }));
    return cartCache;
};

export const linkCartToAccount = async ({ correo, password }) => {
    const resp = await fetch(`${getCartBaseUrl()}/vincular`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-cart-token": getCartToken()
        },
        body: JSON.stringify({ correo, password })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
        throw new Error(data.error || "No se pudo vincular el carrito");
    }
    if (data.cliente) {
        setLinkedClient(data.cliente);
    }
    applyServerCart(data);
    return data;
};

export const getCart = () => cartCache;

export const syncCartFromServer = async () => {
    try {
        const cliente = getLinkedClient();
        const headers = { "x-cart-token": getCartToken() };
        if (cliente?.idCliente) {
            headers["x-client-id"] = String(cliente.idCliente);
        }
        const resp = await fetch(getCartBaseUrl(), { headers });
        if (!resp.ok) return cartCache;
        const data = await resp.json();
        return applyServerCart(data);
    } catch {
        return cartCache;
    }
};

export const addToCart = async (product) => {
    const idVariante = product.variantId ?? product.idVariante;
    const resp = await fetch(`${getCartBaseUrl()}/items`, {
        method: "POST",
        headers: headersWithToken(),
        body: JSON.stringify({
            idVariante,
            cantidad: product.quantity || 1
        })
    });
    if (resp.ok) {
        const data = await resp.json();
        applyServerCart(data);
    } else {
        const errData = await resp.json().catch(() => ({}));
        console.warn("No se pudo agregar al carrito:", errData.error || resp.status);
    }
};

export const updateQuantity = async (variantKey, delta) => {
    const item = cartCache.find((i) => i.variantKey === variantKey);
    if (!item?.variantId) return;
    const resp = await fetch(`${getCartBaseUrl()}/items/${item.variantId}`, {
        method: "PATCH",
        headers: headersWithToken(),
        body: JSON.stringify({ cantidad: delta, setCantidadExacta: false })
    });
    if (resp.ok) {
        const data = await resp.json();
        applyServerCart(data);
    }
};

export const removeFromCart = async (variantKey) => {
    const item = cartCache.find((i) => i.variantKey === variantKey);
    if (!item?.variantId) return;
    const resp = await fetch(`${getCartBaseUrl()}/items/${item.variantId}`, {
        method: "DELETE",
        headers: headersWithToken()
    });
    if (resp.ok) {
        const data = await resp.json();
        applyServerCart(data);
    }
};

export const clearCart = async () => {
    const resp = await fetch(getCartBaseUrl(), {
        method: "DELETE",
        headers: headersWithToken()
    });
    if (resp.ok) {
        const data = await resp.json();
        applyServerCart(data);
    }
};

export const updateCartBadge = () => {
    const badge = document.getElementById("cart-badge");
    const totalCount = cartCache.reduce((acc, item) => acc + (Number(item.quantity) || 0), 0);
    if (badge) {
        if (totalCount > 0) {
            badge.textContent = totalCount;
            badge.classList.remove("d-none");
        } else {
            badge.classList.add("d-none");
        }
    }
};

syncCartFromServer();