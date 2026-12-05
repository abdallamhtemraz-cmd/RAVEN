/* =====================================
   RAVEN | CHECKOUT SYSTEM
===================================== */

let checkoutCart = [];
let checkoutCoupon = null;
let isSubmittingOrder = false;

// =====================================
// PRICE DISPLAY
// =====================================

function checkoutItemPrice(item) {
    const discount = item.is_sale
        ? Number(item.discount_percent || 0)
        : 0;

    return Number(
        (Number(item.price) * (1 - discount / 100)).toFixed(2)
    );
}

function checkoutSubtotalValue() {
    return checkoutCart.reduce((sum, item) => {
        return sum + checkoutItemPrice(item) * item.quantity;
    }, 0);
}

function checkoutDiscountValue() {
    const subtotal = checkoutSubtotalValue();

    if (!checkoutCoupon) return 0;

    return subtotal *
        Number(checkoutCoupon.discount_percent) / 100;
}

function checkoutTotalValue() {
    return checkoutSubtotalValue() - checkoutDiscountValue();
}

// =====================================
// DISPLAY ORDER
// =====================================

function renderCheckout() {
    const container = document.getElementById("checkoutItems");

    if (!container) return;

    container.innerHTML = "";

    if (checkoutCart.length === 0) {
        container.innerHTML =
            '<p class="loading">YOUR BAG IS EMPTY.</p>';

        const button = document.getElementById("placeOrderBtn");

        if (button) {
            button.disabled = true;
        }

        return;
    }

    checkoutCart.forEach(item => {
        const row = document.createElement("div");

        row.className = "checkout-item";

        const image = document.createElement("img");

        image.className = "checkout-item-image";
        image.src = item.image_url;
        image.alt = item.name;

        const info = document.createElement("div");

        info.className = "checkout-item-info";

        const name = document.createElement("h3");
        name.textContent = `${item.name} × ${item.quantity}`;

        const sizeLabel = document.createElement("label");
        sizeLabel.textContent = "SIZE: ";
        sizeLabel.style.display = "block";
        sizeLabel.style.marginTop = "8px";

        const sizeSelect = document.createElement("select");
        sizeSelect.setAttribute("aria-label", `Choose size for ${item.name}`);
        sizeSelect.style.padding = "8px";
        sizeSelect.style.background = "#111";
        sizeSelect.style.color = "#fff";
        sizeSelect.style.border = "1px solid #444";
        sizeSelect.style.borderRadius = "6px";

        const sizePlaceholder = document.createElement("option");
        sizePlaceholder.value = "";
        sizePlaceholder.textContent = "Choose size";
        sizeSelect.appendChild(sizePlaceholder);

        ["S", "M", "L"].forEach(size => {
            const option = document.createElement("option");
            option.value = size;
            option.textContent = size;
            sizeSelect.appendChild(option);
        });

        sizeSelect.value = ["S", "M", "L"].includes(item.size) ? item.size : "";
        sizeSelect.addEventListener("change", () => {
            item.size = sizeSelect.value || null;
            saveCart(checkoutCart);
            updatePlaceOrderButton();
            const checkoutMessage = document.getElementById("checkoutMessage");
            if (checkoutMessage) checkoutMessage.textContent = "";
        });

        sizeLabel.appendChild(sizeSelect);

        const price = document.createElement("p");

        price.textContent =
            `${(checkoutItemPrice(item) * item.quantity).toFixed(2)} EGP`;

        info.appendChild(name);
        info.appendChild(sizeLabel);
        info.appendChild(price);

        row.appendChild(image);
        row.appendChild(info);

        container.appendChild(row);
    });

    document.getElementById("checkoutSubtotal").textContent =
        `${checkoutSubtotalValue().toFixed(2)} EGP`;

    document.getElementById("checkoutDiscount").textContent =
        `${checkoutDiscountValue().toFixed(2)} EGP`;

    document.getElementById("checkoutTotal").textContent =
        `${checkoutTotalValue().toFixed(2)} EGP`;
}

// =====================================
// SIZE VALIDATION / SUBMIT BUTTON
// =====================================

function updatePlaceOrderButton() {
    const button = document.getElementById("placeOrderBtn");
    if (!button) return;
    button.disabled = checkoutCart.length === 0 ||
        checkoutCart.some(item => !["S", "M", "L"].includes(item.size));
}

// =====================================
// VALIDATION
// =====================================

function validateCheckout() {
    const name = document
        .getElementById("customerName")
        .value.trim();

    const phone = document
        .getElementById("customerPhone")
        .value.trim();

    const address = document
        .getElementById("customerAddress")
        .value.trim();

    const message = document.getElementById("checkoutMessage");

    const nameParts = name.split(/\s+/).filter(Boolean);

    if (nameParts.length < 4) {
        message.textContent =
            "Please enter your full four-part name.";

        message.style.color = "#ff6666";

        return false;
    }

    if (!/^[0-9+\-\s()]{11,15}$/.test(phone)) {
        message.textContent =
            "Please enter a valid phone number.";

        message.style.color = "#ff6666";

        return false;
    }

    const digits = phone.replace(/\D/g, "");

    if (digits.length < 11 || digits.length > 15) {
        message.textContent =
            "Phone number must contain 11 to 15 digits.";

        message.style.color = "#ff6666";

        return false;
    }

    if (address.length < 10) {
        message.textContent =
            "Please enter your detailed address.";

        message.style.color = "#ff6666";

        return false;
    }

    if (checkoutCart.length === 0) {
        message.textContent =
            "Your shopping bag is empty.";

        message.style.color = "#ff6666";

        return false;
    }

    if (checkoutCart.some(item => !["S", "M", "L"].includes(item.size))) {
        message.textContent =
            "Please choose a size (S, M, or L) for every item.";

        message.style.color = "#ff6666";
        return false;
    }

    return true;
}

// =====================================
// SUBMIT ORDER
// =====================================

async function submitCheckout(event) {
    event.preventDefault();

    if (isSubmittingOrder) {
        return;
    }

    const message = document.getElementById("checkoutMessage");

    const button = document.getElementById("placeOrderBtn");

    if (!validateCheckout()) {
        return;
    }

    const customerName = document
        .getElementById("customerName")
        .value.trim();

    const phone = document
        .getElementById("customerPhone")
        .value.trim();

    const address = document
        .getElementById("customerAddress")
        .value.trim();

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        message.textContent = "Please select a payment method.";
        message.style.color = "#ff6666";
        return;
    }

    const paymentMethod = selectedPayment.value;

    const orderPayload = {
        customer_name: customerName,
        phone: phone,
        address: address,
        payment_method: paymentMethod,

        items: checkoutCart.map(item => ({
            product_id: item.id,
            size: item.size,
            quantity: item.quantity
        })),

        coupon_code: checkoutCoupon
            ? checkoutCoupon.code
            : null
    };

    isSubmittingOrder = true;

    button.disabled = true;
    button.textContent = "PROCESSING ORDER...";

    message.textContent = "";
    message.style.color = "#aaaaaa";

    try {
        const { data, error } = await db.functions.invoke(
            "place-order",
            {
                body: orderPayload
            }
        );

        if (error) {
            throw error;
        }

        if (!data || !data.success) {
            throw new Error(
                data?.message || "Order could not be placed."
            );
        }

        // =====================================
        // ORDER SUCCESS
        // =====================================

        // Clear cart only after confirmed success
        localStorage.removeItem("raven_cart");
        localStorage.removeItem("raven_coupon");

        checkoutCart = [];
        checkoutCoupon = null;

        message.textContent =
            "Your order has been placed successfully! Redirecting to homepage...";

        message.style.color = "#aaaaaa";

        button.textContent = "ORDER PLACED";

        button.disabled = true;

        const cartCount = document.getElementById("cartCount");

        if (cartCount) {
            cartCount.textContent = "0";
        }

        document.getElementById("checkoutForm").reset();

        renderCheckout();

        // Redirect to homepage after success
        setTimeout(() => {
            window.location.href = "index.html";
        }, 2000);

    } catch (error) {
        console.error("Order submission error:", error);

        message.textContent =
            "Unable to place your order. Please try again.";

        message.style.color = "#ff6666";

        button.disabled = false;
        button.innerHTML = 'PLACE ORDER <span>↗</span>';

        isSubmittingOrder = false;
    }
}

// =====================================
// INIT
// =====================================

document.addEventListener("DOMContentLoaded", () => {
    checkoutCart = getCart();

    try {
        checkoutCoupon = JSON.parse(
            localStorage.getItem("raven_coupon")
        );
    } catch {
        checkoutCoupon = null;
    }

    updateCartCount();

    renderCheckout();
    updatePlaceOrderButton();

    const checkoutForm = document.getElementById("checkoutForm");

    if (checkoutForm) {
        checkoutForm.addEventListener(
            "submit",
            submitCheckout
        );
    }
});
