// js/pages/home.js
import { addToCart } from "../cart.js";
import { getProducts } from "../services/products.service.js";
import { renderHomeProductCard } from "../components/productCard.js";
import { openProductVariantModal } from "../components/variantModal.js";

export const init = async () => {
    const heroCarouselElement = document.querySelector("#heroCarousel");
    if (heroCarouselElement && typeof bootstrap !== "undefined") {
        new bootstrap.Carousel(heroCarouselElement, {
            interval: 5000,
            ride: "carousel",
            pause: "hover",
            wrap: true
        });
    }

    const productsGrid = document.getElementById("products-grid");
    const modalElement = document.getElementById("productVariantModal");
    if (!productsGrid) return;

    productsGrid.innerHTML = `
        <div class="col-12 text-center py-4">
            <span class="text-muted">Cargando productos...</span>
        </div>
    `;

    try {
        const allProducts = await getProducts();
        const featured = allProducts.filter((p) => p.featured);
        const listToRender = (featured.length > 0 ? featured : allProducts).slice(0, 4);

        if (listToRender.length === 0) {
            productsGrid.innerHTML = `<div class="col-12 text-center py-4 text-muted">No hay productos registrados.</div>`;
            return;
        }

        productsGrid.innerHTML = listToRender.map(renderHomeProductCard).join("");

        productsGrid.addEventListener("click", (e) => {
            const btnQuickView = e.target.closest(".btn-quick-view, .btn-open-modal");
            const btnViewMore = e.target.closest(".btn-view-more");
            const btnAddCart = e.target.closest(".btn-add-cart");

            if (btnQuickView) {
                const id = btnQuickView.getAttribute("data-product-id");
                const product = allProducts.find((p) => String(p.id) === String(id));
                if (product && modalElement) openProductVariantModal(product, modalElement);
            }

            if (btnViewMore) {
                const categoria = btnViewMore.getAttribute("data-category");
                if (categoria) sessionStorage.setItem("selectedCategory", categoria);

                const productosLink = Array.from(document.querySelectorAll("#right-menu a"))
                    .find((a) => a.textContent.trim().toLowerCase() === "productos");

                if (productosLink) {
                    productosLink.click();
                    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
                }
            }

            if (btnAddCart) {
                const id = btnAddCart.getAttribute("data-id");
                const product = allProducts.find((p) => String(p.id) === String(id));
                if (product) {
                    addToCart({
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        image: product.image,
                        quantity: 1
                    });
                }
            }
        });
    } catch (error) {
        console.error(error);
        productsGrid.innerHTML = `
            <div class="col-12 text-center py-4 text-danger">
                No se pudieron cargar los productos desde el servidor. Verifica que Node.js esté activo.
            </div>
        `;
    }
};