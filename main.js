// src/main.js
"use strict";

import { menuItems } from "./js/data/menuData.js";
import { updateCartBadge } from "./js/cart.js";

const DOM = {
    rightMenu: document.getElementById("right-menu"),
    mainContent: document.getElementById("main-content"),
    mainFooter: document.getElementById("main-footer"),
    logoMain: document.getElementById("logo-main"),
    menuToggle: document.getElementById("menu-toggle"),
    navLinks: document.getElementById("nav-links")
};

const pageCache = new Map();
const HOME_ROUTE =
    menuItems.find((item) => item.nombre?.toLowerCase() === "inicio") || {
        nombre: "Inicio",
        titulo: "Inicio",
        ruta: "pages/home.html",
        rutaScript: "js/pages/home.js"
    };

const actualizarClaseActiva = (enlaceActivo) => {
    document.querySelectorAll("#right-menu a").forEach((a) => a.classList.remove("active"));
    if (enlaceActivo) enlaceActivo.classList.add("active");
};

// Desde src/main.js, "js/pages/home.js" debe resolverse como "./js/pages/home.js"
const resolverRutaModulo = (rutaScript) => {
    const normalized = String(rutaScript || "").trim().replace(/^\.?\//, "");
    return `./${normalized}`;
};

const ejecutarInicializadorModulo = async (modulo) => {
    if (!modulo) return;

    const candidates = [
        modulo.init,
        modulo.initHome,
        modulo.initProductos,
        modulo.initCarrito,
        modulo.default
    ];

    const fn = candidates.find((item) => typeof item === "function");
    if (fn) {
        await fn();
    }
};

export const cargarPagina = async (rutaHtml, rutaScript) => {
    if (!DOM.mainContent) return;

    try {
        let htmlData = "";

        if (pageCache.has(rutaHtml)) {
            htmlData = pageCache.get(rutaHtml);
        } else {
            const response = await fetch(rutaHtml);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} al cargar ${rutaHtml}`);
            }
            htmlData = await response.text();
            pageCache.set(rutaHtml, htmlData);
        }

        DOM.mainContent.innerHTML = htmlData;

        if (rutaScript) {
            const moduleImportPath = resolverRutaModulo(rutaScript);
            const modulo = await import(moduleImportPath);
            await ejecutarInicializadorModulo(modulo);
        }
    } catch (err) {
        console.error("Error en el ruteador SPA:", err);
        DOM.mainContent.innerHTML = `
            <div class="container py-5 text-center">
                <h2 class="title-dark">Página no encontrada</h2>
                <p class="text-muted">Revisa la consola (F12) para ver el detalle: ${err.message}</p>
            </div>
        `;
    }
};

const irAlInicio = async (event, targetId = null) => {
    if (event) event.preventDefault();

    const homeLink = Array.from(document.querySelectorAll("#right-menu a")).find(
        (a) => a.textContent.trim().toLowerCase() === "inicio"
    );

    actualizarClaseActiva(homeLink);
    await cargarPagina(HOME_ROUTE.ruta, HOME_ROUTE.rutaScript);

    if (targetId) {
        setTimeout(() => {
            const elemento = document.getElementById(targetId);
            if (elemento) {
                elemento.scrollIntoView({ behavior: "smooth" });
            }
        }, 120);
    }
};

const renderMenu = () => {
    if (!DOM.rightMenu || !Array.isArray(menuItems)) return;

    const fragmentRight = document.createDocumentFragment();
    DOM.rightMenu.innerHTML = "";

    menuItems.forEach(({ nombre, titulo, icono, ruta, rutaScript }) => {
        const listItem = document.createElement("li");
        const link = document.createElement("a");

        link.href = "#";
        link.style.cursor = "pointer";
        if (titulo) link.setAttribute("title", titulo);

        if (nombre?.toLowerCase() === "contacto") {
            link.id = "contacto";
        }

        link.innerHTML = icono ? `<i class="${icono} me-1"></i>${nombre}` : nombre;

        link.addEventListener("click", async (e) => {
            e.preventDefault();
            actualizarClaseActiva(link);
            await cargarPagina(ruta, rutaScript);

            if (DOM.navLinks?.classList.contains("active")) {
                DOM.navLinks.classList.remove("active");
            }
        });

        listItem.appendChild(link);
        fragmentRight.appendChild(listItem);
    });

    DOM.rightMenu.appendChild(fragmentRight);
};

const setupFooterEvents = () => {
    if (!DOM.mainFooter) return;

    DOM.mainFooter.addEventListener("click", async (e) => {
        const link = e.target.closest("a");
        if (!link) return;

        const href = (link.getAttribute("href") || "").trim();
        if (!href) return;

        if (href.startsWith("http") || href.startsWith("https") || link.target === "_blank") {
            return;
        }

        e.preventDefault();

        if (href.startsWith("#")) {
            const targetId = href.slice(1);
            await irAlInicio(null, targetId);
            return;
        }

        const lowerHref = href.toLowerCase();
        if (lowerHref.includes("home.html")) {
            await irAlInicio();
        } else if (lowerHref.includes("productos.html")) {
            await cargarPagina("pages/productos.html", "js/pages/productos.js");
        } else if (lowerHref.includes("carrito.html")) {
            await cargarPagina("pages/carrito.html", "js/pages/carrito.js");
        }
    });
};

const initApp = async () => {
    window.cargarPagina = cargarPagina;

    try {
        updateCartBadge();
    } catch (err) {
        console.warn("No se pudo actualizar el badge del carrito:", err);
    }

    renderMenu();
    setupFooterEvents();

    if (DOM.logoMain) {
        DOM.logoMain.addEventListener("click", irAlInicio);
    }

    if (DOM.menuToggle && DOM.navLinks) {
        DOM.menuToggle.addEventListener("click", () => {
            DOM.navLinks.classList.toggle("active");
        });
    }

    await irAlInicio();
};

document.addEventListener("DOMContentLoaded", initApp);