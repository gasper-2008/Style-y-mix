// js/components/variantModal.js
import { addToCart, getLinkedClient, setLinkedClient } from "../cart.js";
import { API_CONFIG } from "../config/api.config.js";
import { parsePrice, resolveImageUrl } from "../services/products.service.js";

export function openProductVariantModal(product, modalElement) {
    if (!product || !modalElement || typeof bootstrap === "undefined") return;

    const modalInstance =
        bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);

    const modalImg = document.getElementById("modal-product-img");
    const modalBrand = document.getElementById("modal-product-brand");
    const modalTitle = document.getElementById("modal-product-title");
    const modalPrice = document.getElementById("modal-product-price");
    const modalOldPrice = document.getElementById("modal-product-old-price");
    const modalDesc = document.getElementById("modal-product-desc");

    const shadesContainer = document.getElementById("modal-shades-container");
    const shadesList = document.getElementById("modal-shades-list");
    const selectedShadeName = document.getElementById("selected-shade-name");

    const sizesContainer = document.getElementById("modal-sizes-container");
    const sizesList = document.getElementById("modal-sizes-list");

    const qtyInput = document.getElementById("modal-qty-input");
    const qtyMinus = document.getElementById("modal-qty-minus");
    const qtyPlus = document.getElementById("modal-qty-plus");
    const btnAddModalCart = document.getElementById("modal-btn-add-cart");

    const reviewsSummary = document.getElementById("modal-reviews-summary");
    const reviewsList = document.getElementById("modal-reviews-list");
    const reviewForm = document.getElementById("modal-review-form");
    const guestFields = document.getElementById("review-guest-fields");
    const reviewFeedback = document.getElementById("review-feedback");

    const productFallbackImg = resolveImageUrl(product.image);
    let currentPrice = parsePrice(product.price ?? product.defaultPrice);
    let currentImg = productFallbackImg;
    let selectedShade = null;
    let selectedSize = null;
    let selectedVariantId = null;

    if (modalBrand) modalBrand.textContent = product.brand || "STYLE & MIX";
    if (modalTitle) modalTitle.textContent = product.name || "";
    if (modalDesc) modalDesc.textContent = product.description || "";
    if (modalPrice) modalPrice.textContent = `S/ ${currentPrice.toFixed(2)}`;
    if (modalOldPrice) {
        const oldPriceNum = parsePrice(product.oldPrice);
        modalOldPrice.textContent = oldPriceNum > currentPrice ? `S/ ${oldPriceNum.toFixed(2)}` : "";
    }
    if (modalImg) modalImg.src = currentImg;
    if (qtyInput) qtyInput.value = 1;

    if (shadesList) shadesList.innerHTML = "";
    if (sizesList) sizesList.innerHTML = "";
    if (shadesContainer) shadesContainer.classList.add("d-none");
    if (sizesContainer) sizesContainer.classList.add("d-none");

    if (qtyMinus && qtyInput && qtyPlus) {
        const newMinus = qtyMinus.cloneNode(true);
        const newPlus = qtyPlus.cloneNode(true);
        qtyMinus.parentNode.replaceChild(newMinus, qtyMinus);
        qtyPlus.parentNode.replaceChild(newPlus, qtyPlus);

        newMinus.addEventListener("click", () => {
            const val = parseInt(qtyInput.value, 10) || 1;
            if (val > 1) qtyInput.value = val - 1;
        });

        newPlus.addEventListener("click", () => {
            const val = parseInt(qtyInput.value, 10) || 1;
            qtyInput.value = val + 1;
        });
    }

    if (Array.isArray(product.shades) && product.shades.length > 0 && shadesContainer && shadesList) {
        shadesContainer.classList.remove("d-none");
        selectedShade = product.shades[0].name;
        selectedVariantId = product.shades[0].id ?? null;
        currentImg = resolveImageUrl(product.shades[0].img) || productFallbackImg || currentImg;
        if (product.shades[0].price !== undefined && product.shades[0].price !== null && product.shades[0].price !== "") {
            currentPrice = parsePrice(product.shades[0].price);
            if (modalPrice) modalPrice.textContent = `S/ ${currentPrice.toFixed(2)}`;
        }
        if (modalImg) modalImg.src = currentImg;
        if (selectedShadeName) selectedShadeName.textContent = selectedShade;

        product.shades.forEach((shade, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `btn-shade-swatch ${idx === 0 ? "active" : ""}`;
            btn.style.backgroundColor = shade.hex || "#cccccc";
            btn.title = shade.name;

            btn.addEventListener("click", () => {
                shadesList.querySelectorAll(".btn-shade-swatch").forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");

                selectedShade = shade.name;
                selectedVariantId = shade.id ?? selectedVariantId;
                if (selectedShadeName) selectedShadeName.textContent = selectedShade;

                const resolved = resolveImageUrl(shade.img) || productFallbackImg;
                if (resolved) {
                    currentImg = resolved;
                    if (modalImg) modalImg.src = currentImg;
                }
                if (shade.price !== undefined && shade.price !== null && shade.price !== "") {
                    currentPrice = parsePrice(shade.price);
                    if (modalPrice) modalPrice.textContent = `S/ ${currentPrice.toFixed(2)}`;
                }
            });

            shadesList.appendChild(btn);
        });
    }

    if (Array.isArray(product.sizes) && product.sizes.length > 0 && sizesContainer && sizesList) {
        sizesContainer.classList.remove("d-none");
        selectedSize = product.sizes[0].name;
        if (!selectedVariantId) {
            selectedVariantId = product.sizes[0].id ?? null;
        }
        if (!selectedShade) {
            currentImg = resolveImageUrl(product.sizes[0].img) || productFallbackImg || currentImg;
            if (modalImg) modalImg.src = currentImg;
        }

        product.sizes.forEach((size, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `btn btn-outline-dark btn-sm ${idx === 0 ? "active" : ""}`;
            btn.textContent = size.name;

            btn.addEventListener("click", () => {
                sizesList.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");

                selectedSize = size.name;
                selectedVariantId = size.id ?? selectedVariantId;

                const resolved = resolveImageUrl(size.img) || productFallbackImg;
                if (resolved) {
                    currentImg = resolved;
                    if (modalImg) modalImg.src = currentImg;
                }
                if (size.price !== undefined && size.price !== null && size.price !== "") {
                    currentPrice = parsePrice(size.price);
                    if (modalPrice) modalPrice.textContent = `S/ ${currentPrice.toFixed(2)}`;
                }
            });

            sizesList.appendChild(btn);
        });
    }

    if (btnAddModalCart) {
        const newBtn = btnAddModalCart.cloneNode(true);
        btnAddModalCart.parentNode.replaceChild(newBtn, btnAddModalCart);

        newBtn.addEventListener("click", async () => {
            const currentQtyInput = document.getElementById("modal-qty-input");
            const quantity = Math.max(1, parseInt(currentQtyInput?.value, 10) || 1);

            await addToCart({
                id: product.id,
                variantId: selectedVariantId,
                name: product.name,
                price: currentPrice,
                image: currentImg,
                shade: selectedShade,
                size: selectedSize,
                quantity
            });

            modalInstance.hide();
        });
    }

    const renderReviewsData = (data) => {
        const list = Array.isArray(data?.valoraciones) ? data.valoraciones : [];
        const avg = Number(data?.promedio || 0);
        const count = Number(data?.total || list.length);

        if (reviewsSummary) {
            reviewsSummary.textContent = count > 0 ? `★ ${avg} (${count} reseñas)` : "Sin reseñas aún";
        }

        if (!reviewsList) return;
        if (list.length === 0) {
            reviewsList.innerHTML = `<p class="text-muted small m-0">Sé el primero en opinar sobre este producto.</p>`;
            return;
        }

        reviewsList.innerHTML = list
            .map((r) => {
                const stars = "★".repeat(Math.min(5, Math.max(1, Number(r.calificacion) || 5)));
                return `
                    <div class="border rounded p-2 bg-white small">
                        <div class="d-flex justify-content-between align-items-center">
                            <strong>${r.autor || "Cliente"}</strong>
                            <span class="text-warning">${stars}</span>
                        </div>
                        <p class="mb-0 mt-1 text-dark">${r.comentario || ""}</p>
                        ${r.respuesta ? `<div class="mt-1 ps-2 border-start text-muted">Respuesta: ${r.respuesta}</div>` : ""}
                    </div>
                `;
            })
            .join("");
    };

    const syncGuestFields = () => {
        const cliente = getLinkedClient();
        if (guestFields) {
            guestFields.classList.toggle("d-none", Boolean(cliente?.idCliente));
        }
    };

    const loadReviews = async () => {
        if (!product.id) return;
        syncGuestFields();
        try {
            const resp = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTOS}/${product.id}/valoraciones`);
            if (resp.ok) {
                const data = await resp.json();
                renderReviewsData(data);
            }
        } catch {
            if (reviewsSummary) reviewsSummary.textContent = "Reseñas no disponibles";
        }
    };

    if (reviewForm) {
        const clonedForm = reviewForm.cloneNode(true);
        reviewForm.parentNode.replaceChild(clonedForm, reviewForm);

        const newGuestFields = clonedForm.querySelector("#review-guest-fields");
        const newFeedback = clonedForm.querySelector("#review-feedback");
        const linked = getLinkedClient();
        if (newGuestFields) {
            newGuestFields.classList.toggle("d-none", Boolean(linked?.idCliente));
        }

        clonedForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const ratingVal = Number(clonedForm.querySelector("#review-rating")?.value || 5);
            const commentVal = (clonedForm.querySelector("#review-comment")?.value || "").trim();
            const emailVal = (clonedForm.querySelector("#review-email")?.value || "").trim();
            const dniVal = (clonedForm.querySelector("#review-dni")?.value || "").replace(/\D/g, "").trim();
            const currentLinked = getLinkedClient();

            if (newFeedback) {
                newFeedback.classList.remove("d-none", "text-danger", "text-success");
            }

            try {
                const resp = await fetch(
                    `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PRODUCTOS}/${product.id}/valoraciones`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            idCliente: currentLinked?.idCliente || null,
                            correo: emailVal || currentLinked?.correo || "",
                            dni: dniVal || currentLinked?.dni || "",
                            nombre: currentLinked?.nombre || "",
                            calificacion: ratingVal,
                            comentario: commentVal
                        })
                    }
                );
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok) {
                    throw new Error(data.error || "No se pudo publicar la valoración");
                }
                if (data.cliente?.idCliente) {
                    setLinkedClient(data.cliente);
                    if (newGuestFields) newGuestFields.classList.add("d-none");
                }
                renderReviewsData(data);
                clonedForm.querySelector("#review-comment").value = "";
                if (newFeedback) {
                    newFeedback.classList.add("text-success");
                    newFeedback.textContent = "¡Gracias! Tu valoración se guardó en la base de datos.";
                }
            } catch (err) {
                if (newFeedback) {
                    newFeedback.classList.add("text-danger");
                    newFeedback.textContent = err.message || "Error al enviar valoración.";
                }
            }
        });
    }

    if (reviewFeedback) {
        reviewFeedback.classList.add("d-none");
        reviewFeedback.textContent = "";
    }

    loadReviews();
    modalInstance.show();
}