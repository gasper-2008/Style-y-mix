// js/pages/carrito.js
import {
    getCart,
    getCartToken,
    rotateCartToken,
    getLinkedClient,
    setLinkedClient,
    linkCartToAccount,
    syncCartFromServer,
    updateQuantity,
    removeFromCart,
    clearCart,
    updateCartBadge
} from "../cart.js";
import { API_CONFIG } from "../config/api.config.js";
import { resolveImageUrl } from "../services/products.service.js";

export const init = async () => {
    const emptyContainer = document.getElementById("cart-page-empty");
    const contentContainer = document.getElementById("cart-page-content");
    const itemsContainer = document.getElementById("cart-page-items");
    const countLabel = document.getElementById("cart-page-count");

    const subtotalEl = document.getElementById("cart-page-subtotal");
    const discountEl = document.getElementById("cart-page-discount");
    const shippingEl = document.getElementById("cart-page-shipping");
    const totalEl = document.getElementById("cart-page-total");

    const shippingContainer = document.getElementById("shipping-methods-container");
    const couponInput = document.getElementById("coupon-code");
    const btnApplyCoupon = document.getElementById("btn-apply-coupon");
    const couponFeedback = document.getElementById("coupon-feedback");
    const btnClearCart = document.getElementById("btn-page-clear-cart");

    const linkCartForm = document.getElementById("link-cart-form");
    const linkCartActive = document.getElementById("link-cart-active");
    const linkCartStatus = document.getElementById("link-cart-status");
    const linkCartFeedback = document.getElementById("link-cart-feedback");
    const btnLinkCart = document.getElementById("btn-link-cart");
    const btnUnlinkCart = document.getElementById("btn-unlink-cart");
    const contactSection = document.getElementById("checkout-name")?.closest(".mb-4");

    if (!itemsContainer) return;

    let shippingCost = 0;
    let selectedShippingName = "Lima Centro (Gratis)";
    let discountAmount = 0;
    let discountPercent = 0;

    const syncShippingSelection = () => {
        const checkedRadio = shippingContainer?.querySelector('input[name="shipping_method"]:checked');
        if (checkedRadio) {
            shippingCost = parseFloat(checkedRadio.dataset.cost) || 0;
            const titleEl = checkedRadio.closest("label")?.querySelector("strong");
            selectedShippingName = (titleEl?.textContent || checkedRadio.value || "Envío").trim();
        }
    };

    const recalculateTotals = (cart) => {
        syncShippingSelection();

        const rawSubtotal = cart.reduce(
            (acc, item) => acc + (Number(item.price) || 0) * (Number(item.quantity) || 1),
            0
        );

        discountAmount = discountPercent > 0 ? rawSubtotal * discountPercent : 0;
        const appliedDiscount = Math.min(discountAmount, rawSubtotal);
        const finalTotal = Math.max(0, rawSubtotal - appliedDiscount + shippingCost);

        if (subtotalEl) subtotalEl.textContent = `S/ ${rawSubtotal.toFixed(2)}`;
        if (discountEl) discountEl.textContent = `- S/ ${appliedDiscount.toFixed(2)}`;

        const isMotorizado = selectedShippingName.toLowerCase().includes("motorizado");
        if (shippingEl) {
            shippingEl.textContent = isMotorizado ? "Por cotizar" : `S/ ${shippingCost.toFixed(2)}`;
        }
        if (totalEl) {
            totalEl.textContent = `S/ ${finalTotal.toFixed(2)}`;
        }
    };

    const syncContactFormWithClient = () => {
        const cliente = getLinkedClient();
        const nameInput = document.getElementById("checkout-name");
        const emailInput = document.getElementById("checkout-email");
        const dniInput = document.getElementById("checkout-dni");

        if (cliente?.idCliente) {
            if (nameInput) nameInput.value = cliente.nombre || "";
            if (emailInput) emailInput.value = cliente.correo || "";
            if (dniInput) dniInput.value = cliente.dni || "";
            contactSection?.classList.add("d-none");
            linkCartForm?.classList.add("d-none");
            linkCartActive?.classList.remove("d-none");
            if (linkCartStatus) {
                linkCartStatus.textContent = `Carrito vinculado a ${cliente.nombre || cliente.correo} (ID #${cliente.idCliente})`;
            }
        } else {
            contactSection?.classList.remove("d-none");
            linkCartForm?.classList.remove("d-none");
            linkCartActive?.classList.add("d-none");
        }
    };

    const renderPageCart = () => {
        const cart = getCart();
        updateCartBadge();

        const totalUnits = cart.reduce((acc, item) => acc + (Number(item.quantity) || 1), 0);
        if (countLabel) {
            countLabel.textContent = `PRODUCTOS EN EL CARRITO (${totalUnits})`;
        }

        if (!Array.isArray(cart) || cart.length === 0) {
            emptyContainer?.classList.remove("d-none");
            contentContainer?.classList.add("d-none");
            itemsContainer.innerHTML = "";
            recalculateTotals([]);
            return;
        }

        emptyContainer?.classList.add("d-none");
        contentContainer?.classList.remove("d-none");

        itemsContainer.innerHTML = cart
            .map((item) => {
                const qty = Number(item.quantity) || 1;
                const price = Number(item.price) || 0;
                const lineTotal = price * qty;
                const imgSrc = resolveImageUrl(item.image);
                const variantText = [
                    item.shade ? `Tono: ${item.shade}` : "",
                    item.size ? `Tamaño: ${item.size}` : ""
                ]
                    .filter(Boolean)
                    .join(" · ");

                return `
                    <div class="card border-0 shadow-sm p-3" data-variant-key="${item.variantKey}">
                        <div class="row g-3 align-items-center">
                            <div class="col-3 col-sm-2">
                                <img src="${imgSrc}" alt="${item.name || "Producto"}"
                                     class="img-fluid rounded object-fit-cover" style="max-height: 85px;">
                            </div>
                            <div class="col-9 col-sm-5">
                                <h3 class="h6 fw-bold mb-1">${item.name || "Producto"}</h3>
                                ${variantText ? `<p class="text-muted small mb-1">${variantText}</p>` : ""}
                                <span class="small text-secondary">P. Unit: S/ ${price.toFixed(2)}</span>
                            </div>
                            <div class="col-6 col-sm-3">
                                <div class="input-group input-group-sm" style="max-width: 115px;">
                                    <button type="button" class="btn btn-outline-secondary btn-qty-minus">-</button>
                                    <input type="text" class="form-control text-center bg-white" value="${qty}" readonly>
                                    <button type="button" class="btn btn-outline-secondary btn-qty-plus">+</button>
                                </div>
                            </div>
                            <div class="col-6 col-sm-2 text-end">
                                <div class="fw-bold mb-1">S/ ${lineTotal.toFixed(2)}</div>
                                <button type="button" class="btn btn-link btn-sm text-danger p-0 text-decoration-none btn-remove-item">
                                    <i class="bi bi-trash"></i> Quitar
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            })
            .join("");

        recalculateTotals(cart);
        syncContactFormWithClient();
    };

    window.addEventListener("cart:updated", renderPageCart);
    window.addEventListener("cart:client-updated", syncContactFormWithClient);

    btnLinkCart?.addEventListener("click", async () => {
        const emailVal = (document.getElementById("link-cart-email")?.value || "").trim();
        const passVal = (document.getElementById("link-cart-password")?.value || "").trim();

        if (!linkCartFeedback) return;
        linkCartFeedback.classList.remove("d-none", "text-danger", "text-success");

        if (!emailVal || !passVal) {
            linkCartFeedback.classList.add("text-danger");
            linkCartFeedback.textContent = "Ingresa tu correo y contraseña (DNI).";
            return;
        }

        btnLinkCart.disabled = true;
        try {
            const res = await linkCartToAccount({ correo: emailVal, password: passVal });
            linkCartFeedback.classList.add("text-success");
            linkCartFeedback.textContent = `Carrito vinculado a ${res.cliente?.correo || emailVal}.`;
            syncContactFormWithClient();
            renderPageCart();
        } catch (err) {
            linkCartFeedback.classList.add("text-danger");
            linkCartFeedback.textContent = err.message || "No se pudo vincular el carrito.";
        } finally {
            btnLinkCart.disabled = false;
        }
    });

    btnUnlinkCart?.addEventListener("click", async () => {
        setLinkedClient(null);
        rotateCartToken();
        if (linkCartFeedback) {
            linkCartFeedback.classList.add("d-none");
            linkCartFeedback.textContent = "";
        }
        await syncCartFromServer();
        syncContactFormWithClient();
        renderPageCart();
    });

    itemsContainer.addEventListener("click", async (e) => {
        const card = e.target.closest("[data-variant-key]");
        if (!card) return;
        const variantKey = card.getAttribute("data-variant-key");
        if (!variantKey) return;

        if (e.target.closest(".btn-qty-plus")) {
            await updateQuantity(variantKey, 1);
            renderPageCart();
        } else if (e.target.closest(".btn-qty-minus")) {
            await updateQuantity(variantKey, -1);
            renderPageCart();
        } else if (e.target.closest(".btn-remove-item")) {
            await removeFromCart(variantKey);
            renderPageCart();
        }
    });

    btnClearCart?.addEventListener("click", async () => {
        await clearCart();
        renderPageCart();
    });

    shippingContainer?.addEventListener("change", () => {
        recalculateTotals(getCart());
    });

    btnApplyCoupon?.addEventListener("click", () => {
        const code = (couponInput?.value || "").trim().toUpperCase();
        if (!code) {
            discountPercent = 0;
            if (couponFeedback) {
                couponFeedback.className = "d-block mt-1 small text-muted";
                couponFeedback.textContent = "Ingresa un código de descuento.";
            }
            recalculateTotals(getCart());
            return;
        }

        if (code === "BEAUTY10") {
            discountPercent = 0.1;
            if (couponFeedback) {
                couponFeedback.className = "d-block mt-1 small text-success fw-semibold";
                couponFeedback.textContent = "Cupón BEAUTY10 aplicado (10% de descuento).";
            }
        } else {
            discountPercent = 0;
            if (couponFeedback) {
                couponFeedback.className = "d-block mt-1 small text-danger";
                couponFeedback.textContent = "Código de descuento no válido.";
            }
        }
        recalculateTotals(getCart());
    });

    document.getElementById("btn-page-checkout-wsp")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const cart = getCart();
        if (!Array.isArray(cart) || cart.length === 0) return;

        const linkedClient = getLinkedClient();
        const nameInput = document.getElementById("checkout-name");
        const emailInput = document.getElementById("checkout-email");
        const dniInput = document.getElementById("checkout-dni");
        const districtInput = document.getElementById("checkout-district");
        const addressInput = document.getElementById("checkout-address");
        const referenceInput = document.getElementById("checkout-reference");
        const checkoutFeedback = document.getElementById("checkout-feedback");

        const nombreContacto = ((nameInput?.value || "").trim() || linkedClient?.nombre || "").trim();
        const correoContacto = ((emailInput?.value || "").trim() || linkedClient?.correo || "").trim();
        const dniCliente = ((dniInput?.value || "").replace(/\D/g, "").trim() || linkedClient?.dni || "").trim();
        if (dniInput) dniInput.value = dniCliente;

        const distritoVal = (districtInput?.value || "").trim();
        const direccionVal = (addressInput?.value || "").trim();
        const referenciaVal = (referenceInput?.value || "").trim();

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoContacto);
        const dniValido = /^\d{8}$/.test(dniCliente);

        let mensajeError = "";
        let campoEnfocar = null;

        if (!nombreContacto) {
            mensajeError = "Por favor, ingresa tu nombre para registrar el pedido.";
            campoEnfocar = nameInput;
        } else if (!correoContacto || !emailValido) {
            mensajeError = "Por favor, ingresa un correo electrónico válido.";
            campoEnfocar = emailInput;
        } else if (!dniValido) {
            mensajeError = "Por favor, ingresa un DNI válido de 8 dígitos.";
            campoEnfocar = dniInput;
        }

        if (mensajeError) {
            if (checkoutFeedback) {
                checkoutFeedback.classList.remove("d-none");
                checkoutFeedback.textContent = mensajeError;
            }
            campoEnfocar?.focus();
            return;
        }

        if (checkoutFeedback) {
            checkoutFeedback.classList.add("d-none");
            checkoutFeedback.textContent = "";
        }

        syncShippingSelection();
        const couponCode = (couponInput?.value || "").trim().toUpperCase();
        const rawSubtotal = cart.reduce((acc, item) => acc + (Number(item.price) * item.quantity), 0);
        const appliedDiscount = Math.min(discountAmount, rawSubtotal);
        const finalTotal = Math.max(0, rawSubtotal - appliedDiscount + shippingCost);
        const orderCode = `SM-WSP-${Date.now()}`;

        const direccionPayload =
            distritoVal || direccionVal || referenciaVal
                ? {
                      distrito: distritoVal,
                      direccion: direccionVal,
                      referencia: referenciaVal
                  }
                : null;

        const payloadPedido = {
            codigo: orderCode,
            tokenSesion: getCartToken(),
            idCliente: linkedClient?.idCliente || null,
            nombreContacto,
            correoContacto,
            dniCliente,
            direccion: direccionPayload,
            codigoDescuento: couponCode || null,
            metodoEnvio: selectedShippingName,
            subtotal: rawSubtotal,
            montoDescuento: appliedDiscount,
            costoEnvio: shippingCost,
            total: finalTotal,
            metodoPago: "WhatsApp",
            items: cart.map((item) => ({
                idProducto: item.id,
                idVariante: item.variantId || null,
                nombre: item.name,
                shade: item.shade,
                size: item.size,
                cantidad: item.quantity,
                precioUnitario: Number(item.price)
            }))
        };

        const phoneNumber = "51957235849";
        let message = "🛒 *NUEVO PEDIDO DESDE LA WEB*\n\n";
        message += `Código: *${orderCode}*\n`;
        message += `Cliente: *${nombreContacto}*\n`;
        message += `DNI: *${dniCliente}*\n`;
        message += `Correo: *${correoContacto}*\n`;
        if (direccionPayload) {
            message += `Dirección: *${[direccionPayload.direccion, direccionPayload.distrito].filter(Boolean).join(", ")}*\n`;
            if (direccionPayload.referencia) {
                message += `Referencia: *${direccionPayload.referencia}*\n`;
            }
        }
        message += "\n";

        cart.forEach((item, index) => {
            message += `${index + 1}. *${item.name}*\n`;
            if (item.shade) message += `   • Tono: ${item.shade}\n`;
            if (item.size) message += `   • Tamaño: ${item.size}\n`;
            message += `   • Cantidad: ${item.quantity}\n`;
            message += `   • Subtotal: S/ ${(Number(item.price) * item.quantity).toFixed(2)}\n\n`;
        });

        message += "------------------------------\n";
        message += `Subtotal: S/ ${rawSubtotal.toFixed(2)}\n`;
        if (appliedDiscount > 0) message += `Descuento: - S/ ${appliedDiscount.toFixed(2)}\n`;

        const isMotorizado = selectedShippingName.toLowerCase().includes("motorizado");
        message += `🚚 *Método de Envío:* ${selectedShippingName}\n`;

        if (isMotorizado) {
            message += "Costo de Envío: *Por cotizar según dirección*\n\n";
            message += `💰 *TOTAL (sin costo de envío): S/ ${finalTotal.toFixed(2)}*\n\n`;
            message += "Hola, me gustaría cotizar el envío a mi domicilio y confirmar mi pedido.";
        } else {
            message += `Costo de Envío: S/ ${shippingCost.toFixed(2)}\n\n`;
            message += `💰 *TOTAL A PAGAR: S/ ${finalTotal.toFixed(2)}*\n\n`;
            message += "Por favor, confirmen mi pedido para proceder con el pago.";
        }

        const wspUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

        if (btn) btn.disabled = true;
        try {
            const resp = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.PEDIDOS}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payloadPedido)
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                if (checkoutFeedback) {
                    checkoutFeedback.classList.remove("d-none");
                    checkoutFeedback.textContent = data.error || "No se pudo registrar el pedido.";
                }
                return;
            }
            await syncCartFromServer();
            renderPageCart();
        } catch (err) {
            console.warn("No se pudo registrar el pedido en BD antes de abrir WhatsApp:", err);
        } finally {
            if (btn) btn.disabled = false;
        }

        window.open(wspUrl, "_blank", "noopener,noreferrer");
    });

    await syncCartFromServer();
    renderPageCart();
};