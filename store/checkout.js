
/* =====================================
   RAVEN | CHECKOUT SYSTEM
===================================== */

let checkoutCart = [];
let checkoutCoupon = null;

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

    container.innerHTML = "";

    if (checkoutCart.length === 0) {
        container.innerHTML =
            '<p class="loading">YOUR BAG IS EMPTY.</p>';

        document.getElementById("placeOrderBtn").disabled = true;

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

        const price = document.createElement("p");

        price.textContent =
            `${(checkoutItemPrice(item) * item.quantity).toFixed(2)} EGP`;

        info.appendChild(name);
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

    return true;
}

// =====================================
// SUBMIT ORDER
// =====================================

async function submitCheckout(event) {
    event.preventDefault();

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

    const paymentMethod = document
        .querySelector('input[name="paymentMethod"]:checked')
        .value;

    // Send only product IDs and quantities.
    // The server must calculate prices and validate coupons.

    const orderPayload = {
        customer_name: customerName,
        phone: phone,
        address: address,
        payment_method: paymentMethod,

        items: checkoutCart.map(item => ({
            product_id: item.id,
            quantity: item.quantity
        })),

        coupon_code: checkoutCoupon
            ? checkoutCoupon.code
            : null
    };

    button.disabled = true;
    button.textContent = "PROCESSING ORDER...";

    message.textContent = "";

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

        // Clear cart only after server confirms order.
        localStorage.removeItem("raven_cart");
        localStorage.removeItem("raven_coupon");

        message.textContent =
            "Your order has been placed successfully!";

        message.style.color = "#aaaaaa";

        button.textContent = "ORDER PLACED";

        document.getElementById("cartCount").textContent = "0";

        document.getElementById("checkoutForm").reset();

        renderCheckout();

    } catch (error) {
        console.error("Order submission error:", error);

        message.textContent =
            "Unable to place your order. Please try again.";

        message.style.color = "#ff6666";

        button.disabled = false;
        button.innerHTML = 'PLACE ORDER <span>↗</span>';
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

   setTimeout(() => {
    window.location.href = "/";
}, 2000);

    document
        .getElementById("checkoutForm")
        .addEventListener("submit", submitCheckout);
});
