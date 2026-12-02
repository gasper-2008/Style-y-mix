// js/components/productCard.js
import { resolveImageUrl } from "../services/products.service.js";

/**
 * Renderiza una tarjeta de producto para la sección destacada del Home.
 */
export function renderHomeProductCard(product) {
    const hasVariants =
        (Array.isArray(product.shades) && product.shades.length > 0) ||
        (Array.isArray(product.sizes) && product.sizes.length > 0);

    const primaryCategory =
        Array.isArray(product.categories) && product.categories.length > 0
            ? product.categories[0]
            : "todo";

    const categoriesAttr = Array.isArray(product.categories)
        ? product.categories.join(" ")
        : "";

    const priceNum = Number(product.price) || 0;
    const oldPriceNum = Number(product.oldPrice) || 0;
    const imgSrc = resolveImageUrl(product.image);

    const actionBtnHtml = hasVariants
        ? `<button type="button" class="btn-overlay btn-open-modal" data-product-id="${product.id}">
               <i class="fa-solid fa-sliders me-2"></i>VER OPCIONES
           </button>`
        : `<button type="button" class="btn-overlay btn-add-cart" data-id="${product.id}">
               <i class="fa-solid fa-cart-shopping me-2"></i>AGREGAR AL CARRITO
           </button>`;

    return `
        <div class="col-12 col-sm-6 col-lg-3 product-item"
             data-category="${categoriesAttr}"
             data-price="${priceNum}"
             data-name="${String(product.name || "").toLowerCase()}">
            <div class="product-card">
                <div class="card-img-wrapper">
                    ${product.badge ? `<span class="badge-tag bg-accent">${product.badge}</span>` : ""}
                    <img src="${imgSrc}" alt="${product.name}">
                    <div class="card-overlay">
                        <div class="overlay-buttons d-flex flex-column gap-2 w-100">
                            <button type="button" class="btn-overlay btn-quick-view" data-product-id="${product.id}">
                                <i class="fa-solid fa-eye me-2"></i>VISTA RÁPIDA
                            </button>
                            ${actionBtnHtml}
                            <button type="button" class="btn-overlay btn-view-more" data-category="${primaryCategory}">
                                <i class="fa-solid fa-arrow-right me-2"></i>VER MÁS PRODUCTOS
                            </button>
                        </div>
                    </div>
                </div>
                <div class="card-body-content">
                    <span class="brand-subtitle"><span class="dot-indicator bg-purple"></span> ${product.brand || "STYLE & MIX"}</span>
                    <h3 class="product-name">${product.name}</h3>
                    <div class="product-price d-flex align-items-center gap-2">
                        <span class="price-current">S/ ${priceNum.toFixed(2)}</span>
                        ${oldPriceNum > priceNum ? `<small class="text-muted text-decoration-line-through">S/ ${oldPriceNum.toFixed(2)}</small>` : ""}
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renderiza una tarjeta de producto para la grilla del Catálogo (productos.html).
 */
export function renderCatalogProductCard(product) {
    const hasVariants =
        (Array.isArray(product.shades) && product.shades.length > 0) ||
        (Array.isArray(product.sizes) && product.sizes.length > 0);

    const categoriesAttr = Array.isArray(product.categories)
        ? product.categories.join(" ")
        : "";

    const priceNum = Number(product.price) || 0;
    const oldPriceNum = Number(product.oldPrice) || 0;
    const imgSrc = resolveImageUrl(product.image);

    const actionBtnHtml = hasVariants
        ? `<button type="button" class="btn-overlay btn-open-modal" data-product-id="${product.id}">OPCIONES</button>`
        : `<button type="button" class="btn-overlay btn-add-cart" data-id="${product.id}">AGREGAR AL CARRITO</button>`;

    return `
        <div class="col-12 col-sm-6 col-md-4 product-catalog-item"
             data-category="${categoriesAttr}"
             data-price="${priceNum}"
             data-name="${String(product.name || "").toLowerCase()}">
            <div class="product-card">
                <div class="card-img-wrapper position-relative overflow-hidden">
                    ${product.badge ? `<span class="badge-tag bg-accent">${product.badge}</span>` : ""}
                    <img src="${imgSrc}" alt="${product.name}">
                    <div class="card-overlay d-flex align-items-center justify-content-center gap-2">
                        <button type="button" class="btn btn-light rounded-circle shadow-sm btn-open-modal p-2" data-product-id="${product.id}" title="Vista rápida">
                            <i class="bi bi-eye fs-5"></i>
                        </button>
                        ${actionBtnHtml}
                    </div>
                </div>
                <div class="card-body-content">
                    <span class="brand-subtitle"><span class="dot-indicator bg-purple"></span> ${product.brand || "STYLE & MIX"}</span>
                    <h3 class="product-name">${product.name}</h3>
                    <div class="product-price d-flex align-items-center gap-2">
                        <span class="price-current">S/ ${priceNum.toFixed(2)}</span>
                        ${oldPriceNum > priceNum ? `<small class="text-muted text-decoration-line-through">S/ ${oldPriceNum.toFixed(2)}</small>` : ""}
                    </div>
                </div>
            </div>
        </div>
    `;
}