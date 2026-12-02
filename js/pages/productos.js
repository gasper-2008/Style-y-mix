// js/pages/productos.js
import { addToCart } from "../cart.js";
import { getProducts } from "../services/products.service.js";
import { renderCatalogProductCard } from "../components/productCard.js";
import { openProductVariantModal } from "../components/variantModal.js";

function resolverVariantePorDefecto(product) {
    const candidatos = [
        ...(Array.isArray(product?.shades) ? product.shades : []),
        ...(Array.isArray(product?.sizes) ? product.sizes : [])
    ];
    if (candidatos.length === 0) return null;

    const conStock = candidatos.find((v) => {
        const estado = String(v.estadoStock || "").toLowerCase();
        const stock = Number(v.stock ?? 0);
        return !estado.includes("agotad") && !estado.includes("descatalog") && stock > 0;
    });

    return conStock || candidatos[0];
}

export const init = async () => {
    const catalogGrid = document.getElementById("catalog-grid");
    const searchInput = document.getElementById("search-input");
    const categoryFiltersContainer = document.getElementById("category-filters");
    const priceRange = document.getElementById("price-range");
    const priceValue = document.getElementById("price-value");
    const sortSelect = document.getElementById("sort-select");
    const btnReset = document.getElementById("reset-filters") || document.getElementById("btn-reset-filters");
    const resultsCount = document.getElementById("results-count");
    const noResults = document.getElementById("no-results");
    const paginationContainer = document.getElementById("pagination-container");
    const modalElement = document.getElementById("productVariantModal");

    if (!catalogGrid) return;

    catalogGrid.innerHTML = `
        <div class="col-12 text-center py-5">
            <span class="text-muted">Cargando catálogo...</span>
        </div>
    `;

    let products = [];
    try {
        products = await getProducts();
    } catch (error) {
        console.error(error);
        catalogGrid.innerHTML = `
            <div class="col-12 text-center py-5 text-danger">
                Error al obtener el catálogo desde Node.js.
            </div>
        `;
        if (resultsCount) resultsCount.textContent = "Mostrando 0 producto(s)";
        return;
    }

    const uniqueCategories = Array.from(
        new Set(
            products.flatMap((p) => (Array.isArray(p.categories) ? p.categories : []))
        )
    ).filter(Boolean);

    if (categoryFiltersContainer) {
        const formatLabel = (cat) => cat.charAt(0).toUpperCase() + cat.slice(1);
        categoryFiltersContainer.innerHTML = `
            <button type="button" class="btn-category-filter active" data-category="todo">
                Todos los productos
            </button>
            ${uniqueCategories
                .map(
                    (cat) => `
                <button type="button" class="btn-category-filter" data-category="${cat}">
                    ${formatLabel(cat)}
                </button>
            `
                )
                .join("")}
        `;
    }

    const categoryBtns = Array.from(document.querySelectorAll(".btn-category-filter"));

    catalogGrid.innerHTML = products.map(renderCatalogProductCard).join("");
    const productCards = Array.from(catalogGrid.querySelectorAll(".product-catalog-item"));

    const savedCategory = sessionStorage.getItem("selectedCategory");
    let currentCategory = savedCategory ? savedCategory.toLowerCase() : "todo";
    if (savedCategory) sessionStorage.removeItem("selectedCategory");

    let currentSearch = "";
    let currentMaxPrice = priceRange ? parseFloat(priceRange.value) || 100 : 100;
    let currentSort = sortSelect ? sortSelect.value : "default";
    let currentPage = 1;
    const itemsPerPage = 6;

    const syncActiveCategoryButton = () => {
        categoryBtns.forEach((btn) => {
            const catAttr = (btn.getAttribute("data-category") || "").toLowerCase();
            btn.classList.toggle("active", catAttr === currentCategory);
        });
    };

    syncActiveCategoryButton();
    if (priceValue) priceValue.textContent = `S/ ${currentMaxPrice.toFixed(2)}`;

    const renderPagination = (totalPages) => {
        if (!paginationContainer) return;
        paginationContainer.innerHTML = "";

        if (totalPages <= 1) {
            paginationContainer.classList.add("d-none");
            return;
        }
        paginationContainer.classList.remove("d-none");

        const makeItem = (label, targetPage, disabled = false, active = false) => {
            const li = document.createElement("li");
            li.className = `page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}`;
            li.innerHTML = `<button type="button" class="page-link">${label}</button>`;
            if (!disabled) {
                li.addEventListener("click", () => {
                    currentPage = targetPage;
                    applyFilters();
                    window.scrollTo({ top: catalogGrid.offsetTop - 100, behavior: "smooth" });
                });
            }
            return li;
        };

        paginationContainer.appendChild(makeItem("&laquo;", currentPage - 1, currentPage === 1));
        for (let i = 1; i <= totalPages; i++) {
            paginationContainer.appendChild(makeItem(String(i), i, false, i === currentPage));
        }
        paginationContainer.appendChild(makeItem("&raquo;", currentPage + 1, currentPage === totalPages));
    };

    const applyFilters = () => {
        const filtered = productCards.filter((card) => {
            const categories = (card.getAttribute("data-category") || "")
                .toLowerCase()
                .split(/\s+/)
                .filter(Boolean);
            const price = parseFloat(card.getAttribute("data-price")) || 0;
            const name = (card.getAttribute("data-name") || "").toLowerCase();

            const matchesCategory =
                currentCategory === "todo" ||
                currentCategory === "todos" ||
                categories.includes(currentCategory);

            return matchesCategory &&
                (!currentSearch || name.includes(currentSearch)) &&
                price <= currentMaxPrice;
        });

        if (currentSort === "price-asc") {
            filtered.sort((a, b) => (parseFloat(a.dataset.price) || 0) - (parseFloat(b.dataset.price) || 0));
        } else if (currentSort === "price-desc") {
            filtered.sort((a, b) => (parseFloat(b.dataset.price) || 0) - (parseFloat(a.dataset.price) || 0));
        } else if (currentSort === "name-asc") {
            filtered.sort((a, b) => (a.dataset.name || "").localeCompare(b.dataset.name || ""));
        }

        const totalFiltered = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalFiltered / itemsPerPage));
        if (currentPage > totalPages) currentPage = totalPages;

        const start = (currentPage - 1) * itemsPerPage;
        const batch = filtered.slice(start, start + itemsPerPage);

        productCards.forEach((c) => c.classList.add("d-none"));
        batch.forEach((c) => {
            c.classList.remove("d-none");
            catalogGrid.appendChild(c);
        });

        if (resultsCount) {
            resultsCount.textContent = `Mostrando ${batch.length} de ${totalFiltered} producto(s)`;
        }
        if (noResults) {
            noResults.classList.toggle("d-none", totalFiltered > 0);
        }

        renderPagination(totalFiltered === 0 ? 0 : totalPages);
    };

    searchInput?.addEventListener("input", (e) => {
        currentSearch = e.target.value.toLowerCase().trim();
        currentPage = 1;
        applyFilters();
    });

    categoryFiltersContainer?.addEventListener("click", (e) => {
        const btn = e.target.closest(".btn-category-filter");
        if (!btn) return;

        currentCategory = (btn.getAttribute("data-category") || "todo").toLowerCase();
        currentPage = 1;
        syncActiveCategoryButton();
        applyFilters();
    });

    priceRange?.addEventListener("input", (e) => {
        currentMaxPrice = parseFloat(e.target.value);
        if (priceValue) priceValue.textContent = `S/ ${currentMaxPrice.toFixed(2)}`;
        currentPage = 1;
        applyFilters();
    });

    sortSelect?.addEventListener("change", (e) => {
        currentSort = e.target.value;
        currentPage = 1;
        applyFilters();
    });

    btnReset?.addEventListener("click", () => {
        currentCategory = "todo";
        currentSearch = "";
        currentMaxPrice = 100;
        currentSort = "default";
        currentPage = 1;

        if (searchInput) searchInput.value = "";
        if (priceRange) priceRange.value = 100;
        if (priceValue) priceValue.textContent = "S/ 100.00";
        if (sortSelect) sortSelect.value = "default";
        syncActiveCategoryButton();

        applyFilters();
    });

    catalogGrid.addEventListener("click", async (e) => {
        const btnModal = e.target.closest(".btn-open-modal");
        if (btnModal) {
            const id = btnModal.getAttribute("data-product-id");
            const product = products.find((p) => String(p.id) === String(id));
            if (product && modalElement) openProductVariantModal(product, modalElement);
            return;
        }

        const btnAddCart = e.target.closest(".btn-add-cart");
        if (btnAddCart) {
            const id = btnAddCart.getAttribute("data-id");
            const product = products.find((p) => String(p.id) === String(id));
            if (!product) return;

            const varianteDefault = resolverVariantePorDefecto(product);
            const variantId = varianteDefault?.idVariante ?? varianteDefault?.id ?? null;

            if (!variantId) {
                console.warn("No se encontró idVariante para el producto:", product.name);
                return;
            }

            await addToCart({
                id: product.id,
                variantId,
                name: product.name,
                price: varianteDefault?.price ?? product.price,
                image: varianteDefault?.img || product.image,
                shade: varianteDefault?.name || null,
                quantity: 1
            });
        }
    });

    applyFilters();
};