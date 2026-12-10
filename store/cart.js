
/* =====================================
   RAVEN | CART SYSTEM
===================================== */

let appliedCoupon = null;

// =====================================
// PRICE
// =====================================

function cartItemFinalPrice(item) {
    const discount = item.is_sale
        ? Number(item.discount_percent || 0)
        : 0;

    return Number(
        (Number(item.price) * (1 - discount / 100)).toFixed(2)
    );
}

// =====================================
// RENDER CART
// =====================================

function renderCart() {
    const cart = getCart();

    const container = document.getElementById("cartItems");

    container.innerHTML = "";

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <h2>Your bag is empty.</h2>
                <p>Discover your next statement piece.</p>
                <a href="index.html#products">EXPLORE COLLECTION</a>
            </div>
        `;

        updateSummary();

        return;
    }

    cart.forEach(item => {
        const finalPrice = cartItemFinalPrice(item);

        const itemTotal = finalPrice * item.quantity;

        const row = document.createElement("div");

        row.className = "cart-item";

        const image = document.createElement("img");

        image.className = "cart-item-image";
        image.src = item.image_url;
        image.alt = item.name;

        const info = document.createElement("div");

        info.className = "cart-item-info";

        const title = document.createElement("h3");

        title.textContent = `${item.name} — SIZE: ${item.size || "Not selected"}`;

        const price = document.createElement("p");

        price.className = "cart-item-price";
        price.textContent = `${finalPrice.toFixed(2)} EGP`;

        const controls = document.createElement("div");

        controls.className = "quantity-controls";

        const minus = document.createElement("button");

        minus.textContent = "−";

        minus.onclick = () => {
            changeQuantity(item.id, item.size, -1);
        };

        const quantity = document.createElement("span");

        quantity.textContent = item.quantity;

        const plus = document.createElement("button");

        plus.textContent = "+";

        plus.onclick = () => {
            changeQuantity(item.id, item.size, 1);
        };

        controls.appendChild(minus);
        controls.appendChild(quantity);
        controls.appendChild(plus);

        const remove = document.createElement("button");

        remove.className = "remove-item";
        remove.textContent = "REMOVE";

        remove.onclick = () => {
            removeFromCart(item.id, item.size);
        };

        info.appendChild(title);
        info.appendChild(price);
        info.appendChild(controls);
        info.appendChild(remove);

        const total = document.createElement("div");

        total.className = "cart-item-total";
        total.textContent = `${itemTotal.toFixed(2)} EGP`;

        row.appendChild(image);
        row.appendChild(info);
        row.appendChild(total);

        container.appendChild(row);
    });

    updateSummary();
}

// =====================================
// CHANGE QUANTITY
// =====================================

function changeQuantity(productId, size, change) {
    let cart = getCart();

    const item = cart.find(
        product => product.id === productId && product.size === size
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        cart = cart.filter(
            product => !(product.id === productId && product.size === size)
        );
    }

    saveCart(cart);

    renderCart();
}

// =====================================
// REMOVE PRODUCT
// =====================================

function removeFromCart(productId, size) {
    const cart = getCart().filter(
        item => !(item.id === productId && item.size === size)
    );

    saveCart(cart);

    renderCart();
}

// =====================================
// SUMMARY
// =====================================

function calculateSubtotal() {
    return getCart().reduce((total, item) => {
        return total +
            cartItemFinalPrice(item) * item.quantity;
    }, 0);
}

function updateSummary() {
    const subtotal = calculateSubtotal();

    const discountPercent = appliedCoupon
        ? Number(appliedCoupon.discount_percent)
        : 0;

    const discountAmount =
        subtotal * discountPercent / 100;

    const total = subtotal - discountAmount;

    document.getElementById("subtotal").textContent =
        `${subtotal.toFixed(2)} EGP`;

    document.getElementById("discountAmount").textContent =
        `${discountAmount.toFixed(2)} EGP`;

    document.getElementById("totalAmount").textContent =
        `${total.toFixed(2)} EGP`;
}

// =====================================
// APPLY COUPON
// =====================================

async function applyCoupon() {
    const input = document.getElementById("couponInput");

    const message = document.getElementById("couponMessage");

    const code = input.value.trim().toUpperCase();

    message.textContent = "";

    if (!code) {
        message.textContent = "Please enter a discount code.";
        message.style.color = "#aaa";
        return;
    }

    try {
        const { data: coupon, error } = await db
            .from("coupons")
            .select("*")
            .eq("code", code)
            .eq("is_active", true)
            .maybeSingle();

        if (error) throw error;

        if (!coupon) {
            appliedCoupon = null;
            syncAppliedCouponUI();

            message.textContent = "Invalid or expired coupon.";
            message.style.color = "#ff6666";

            updateSummary();

            return;
        }

        if (
            coupon.coupon_type === "single" &&
            coupon.usage_count >= (coupon.max_uses || 1)
        ) {
            appliedCoupon = null;
            syncAppliedCouponUI();

            message.textContent = "This coupon has already been used.";
            message.style.color = "#ff6666";

            updateSummary();

            return;
        }

        // Only one discount can be active: the latest valid code replaces the prior one.
        appliedCoupon = {
            code: coupon.code,
            discount_percent: coupon.discount_percent,
            coupon_type: coupon.coupon_type
        };

        input.value = coupon.code;
        message.textContent = coupon.discount_percent + "% discount applied. Tap × to remove or enter another code to replace it.";
        message.style.color = "#c5a46d";

        updateSummary();
        syncAppliedCouponUI();

    } catch (error) {
        console.error("Coupon error:", error);

        message.textContent =
            "Unable to validate coupon right now.";

        message.style.color = "#ff6666";
    }
}

// =====================================
// APPLIED COUPON UI / REMOVE
// =====================================
function syncAppliedCouponUI() {
    const bar = document.getElementById("appliedCouponBar");
    const label = document.getElementById("appliedCouponLabel");
    const input = document.getElementById("couponInput");
    if (!bar || !label) return;

    if (appliedCoupon) {
        bar.hidden = false;
        label.textContent = appliedCoupon.code + " — " + appliedCoupon.discount_percent + "% OFF";
        if (input) input.value = appliedCoupon.code;
    } else {
        bar.hidden = true;
        label.textContent = "";
    }
}

function removeAppliedCoupon() {
    appliedCoupon = null;
    localStorage.removeItem("raven_coupon");

    const input = document.getElementById("couponInput");
    const message = document.getElementById("couponMessage");
    if (input) input.value = "";

    if (message) {
        message.textContent = "Discount removed. You can enter a different code.";
        message.style.color = "#aaa";
    }

    syncAppliedCouponUI();
    updateSummary();
}
// =====================================
// CHECKOUT
// =====================================

function goToCheckout() {
    const cart = getCart();

    if (cart.length === 0) {
        alert("Your shopping bag is empty.");
        return;
    }

    if (appliedCoupon) {
        localStorage.setItem(
            "raven_coupon",
            JSON.stringify(appliedCoupon)
        );
    } else {
        localStorage.removeItem("raven_coupon");
    }

    window.location.href = "checkout.html";
}

// =====================================
// INIT
// =====================================

document.addEventListener("DOMContentLoaded", () => {
    renderCart();

    document
        .getElementById("applyCouponBtn")
        .addEventListener("click", applyCoupon);

    document
        .getElementById("checkoutBtn")
        .addEventListener("click", goToCheckout);

    const removeCouponBtn = document.getElementById("removeCouponBtn");
    if (removeCouponBtn) {
        removeCouponBtn.addEventListener("click", removeAppliedCoupon);
    }

    // Restore the previously applied coupon and its UI.
    const savedCoupon = localStorage.getItem("raven_coupon");
    if (savedCoupon) {
        try {
            appliedCoupon = JSON.parse(savedCoupon);
            syncAppliedCouponUI();
            updateSummary();
        } catch {
            localStorage.removeItem("raven_coupon");
        }
    }
});
